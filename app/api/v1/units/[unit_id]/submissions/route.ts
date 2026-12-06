import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { requireAuth, requireRole } from '@/lib/api/auth'
import { ok, created, err } from '@/lib/api/response'
import { headObject, publicUrlFor, r2Configured, submissionPhotoKey } from '@/lib/storage/r2'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

interface TemplateStage {
  stage_number: number
  stage_name: string
  subtasks: { subtask_number: number; description: string; requires_photo: boolean }[]
}

export async function GET(_: NextRequest, { params }: { params: Promise<{ unit_id: string }> }) {
  const ctx = await requireAuth()
  if ('error' in ctx) return err(ctx.error, ctx.status)

  const { unit_id } = await params
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('submissions')
    .select('*, submitter:users!submitted_by(full_name), reviewer:users!reviewed_by(full_name), submission_photos(*)')
    .eq('unit_id', unit_id)
    .order('submitted_at', { ascending: false })

  if (error) return err(error.message, 500)
  return ok(data)
}

interface PhotoInput { photo_id: string; subtask_number: number; size?: number; caption?: string }

export async function POST(request: NextRequest, { params }: { params: Promise<{ unit_id: string }> }) {
  const ctx = await requireAuth()
  if ('error' in ctx) return err(ctx.error, ctx.status)
  if (!requireRole(ctx, ['pengawas'])) return err('Hanya pengawas yang dapat mengirim tahapan', 403)

  const { unit_id } = await params
  if (!UUID_RE.test(unit_id)) return err('Invalid unit id', 400)

  let body: { id?: string; stage_number?: unknown; subtasks_checked?: unknown; notes?: unknown; photos?: PhotoInput[] }
  try {
    body = await request.json()
  } catch {
    return err('Invalid JSON body', 400)
  }
  const stageNumber = Number(body.stage_number)
  if (!Number.isInteger(stageNumber) || stageNumber < 1) return err('stage_number is required', 400)
  if (!Array.isArray(body.subtasks_checked) || !body.subtasks_checked.every(n => Number.isInteger(n))) {
    return err('subtasks_checked must be an array of integers', 400)
  }
  const checked = [...new Set(body.subtasks_checked as number[])].sort((a, b) => a - b)
  if (checked.length === 0) return err('Pilih minimal satu sub-tugas', 422)
  const submissionId = body.id && UUID_RE.test(body.id) ? body.id : crypto.randomUUID()
  const photos = Array.isArray(body.photos) ? body.photos : []
  const notes = typeof body.notes === 'string'
    ? body.notes.replace(/<[^>]*>/g, '').trim().slice(0, 2000) || null
    : null

  const supabase = await createClient()

  // Idempotent retry: the offline outbox may re-send a submission whose first attempt actually landed.
  if (body.id && UUID_RE.test(body.id)) {
    const { data: prior } = await supabase
      .from('submissions').select('*').eq('id', body.id).eq('unit_id', unit_id).eq('submitted_by', ctx.user.id).maybeSingle()
    if (prior) return ok(prior)
  }

  const { data: unit } = await supabase
    .from('units')
    .select('id, project_id, spk_template_id, spk_templates(stages), assigned_subcontractor_id')
    .eq('id', unit_id)
    .maybeSingle()
  if (!unit) return err('Unit not found', 404)

  const stages = ((unit as unknown as { spk_templates: { stages: TemplateStage[] } | null }).spk_templates?.stages ?? [])
  const stage = stages.find(s => s.stage_number === stageNumber)
  if (!stage) return err('Unit belum punya template SPK atau tahap tidak ditemukan', 422)

  // Stage order: stage N needs stage N-1 approved; no double submit while pending.
  const { data: existing } = await supabase
    .from('submissions').select('stage_number, review_decision').eq('unit_id', unit_id)
  const rows = (existing ?? []) as { stage_number: number; review_decision: string | null }[]
  if (rows.some(r => r.stage_number === stageNumber && r.review_decision === 'approved')) {
    return err('Tahap ini sudah disetujui', 409)
  }
  if (rows.some(r => r.stage_number === stageNumber && r.review_decision === null)) {
    return err('Tahap ini sedang menunggu review', 409)
  }
  if (stageNumber > 1 && !rows.some(r => r.stage_number === stageNumber - 1 && r.review_decision === 'approved')) {
    return err(`Tahap ${stageNumber - 1} harus disetujui dulu`, 409)
  }

  // Subtasks must belong to the stage; subtasks needing a photo must have one.
  const valid = new Set(stage.subtasks.map(s => s.subtask_number))
  if (!checked.every(n => valid.has(n))) return err('Sub-tugas tidak valid untuk tahap ini', 422)
  const needPhoto = stage.subtasks.filter(s => s.requires_photo && checked.includes(s.subtask_number)).map(s => s.subtask_number)
  const photoFor = new Set(photos.map(p => p.subtask_number))
  const missing = needPhoto.filter(n => !photoFor.has(n))
  if (missing.length) return err(`Foto wajib untuk sub-tugas: ${missing.join(', ')}`, 422)

  // Verify every photo actually landed in R2 before we record it.
  const photoRows: Record<string, unknown>[] = []
  if (photos.length) {
    if (!r2Configured()) return err('Penyimpanan foto (R2) belum dikonfigurasi di server.', 503)
    for (const p of photos) {
      if (!p.photo_id || !UUID_RE.test(p.photo_id) || !valid.has(p.subtask_number)) return err('Data foto tidak valid', 422)
      const key = submissionPhotoKey(unit.project_id, unit_id, submissionId, p.photo_id)
      const size = await headObject(key)
      if (size === null) return err('Salah satu foto belum terunggah. Coba kirim ulang.', 422)
      photoRows.push({
        submission_id: submissionId,
        r2_key: key,
        public_url: publicUrlFor(key),
        subtask_number: p.subtask_number,
        caption: typeof p.caption === 'string' ? p.caption.slice(0, 200) : null,
        file_size_bytes: size,
        taken_at: new Date().toISOString(),
      })
    }
  }

  const { data: submission, error } = await supabase
    .from('submissions')
    .insert({
      id: submissionId,
      unit_id,
      stage_number: stageNumber,
      submitted_by: ctx.user.id,
      subcontractor_id: (unit as { assigned_subcontractor_id: string | null }).assigned_subcontractor_id,
      subtasks_checked: checked,
      notes,
    })
    .select()
    .single()
  if (error) return err(error.message, 422)

  if (photoRows.length) {
    const { error: photoErr } = await supabase.from('submission_photos').insert(photoRows)
    if (photoErr) {
      // Do not leave a photo-less submission behind (it would pass review with no evidence).
      // The pengawas cannot delete under RLS, so surface the problem instead of hiding it.
      return err(`Submisi tersimpan tapi foto gagal dicatat: ${photoErr.message}`, 500)
    }
  }

  // Unit status flips to pending_review in a DB trigger (016_submission_flow.sql).
  return created(submission)
}
