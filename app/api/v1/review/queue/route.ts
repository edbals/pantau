import { createClient } from '@/lib/supabase/server'
import { requireAuth, requireRole } from '@/lib/api/auth'
import { ok, err } from '@/lib/api/response'
import { presignRead, r2Configured } from '@/lib/storage/r2'

interface TemplateStage {
  stage_number: number
  stage_name: string
  subtasks: { subtask_number: number; description: string; requires_photo: boolean }[]
}

export async function GET() {
  const ctx = await requireAuth()
  if ('error' in ctx) return err(ctx.error, ctx.status)
  if (!requireRole(ctx, ['koordinator', 'project_manager', 'owner'])) return err('Forbidden', 403)

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('submissions')
    .select(`
      id, stage_number, subtasks_checked, notes, submitted_at, flag_reason, flagged_at,
      units!inner(id, unit_code, urgency, project_id,
        projects!inner(name, org_id),
        spk_templates(stages)
      ),
      users!submitted_by(full_name),
      subcontractors(name),
      submission_photos(id, r2_key, public_url, subtask_number, caption)
    `)
    .is('review_decision', null)
    .order('submitted_at', { ascending: true })

  if (error) return err(error.message, 500)

  const signed = r2Configured()
  const mapped = await Promise.all((data ?? []).map(async (s: Record<string, unknown>) => {
    const unit = s.units as Record<string, unknown>
    const project = (unit?.projects ?? {}) as Record<string, unknown>
    const user = s.users as Record<string, unknown>
    const sub = s.subcontractors as Record<string, unknown> | null
    const stages = (((unit?.spk_templates ?? null) as { stages?: TemplateStage[] } | null)?.stages ?? [])
    const stage = stages.find(st => st.stage_number === s.stage_number)
    const checked = (s.subtasks_checked as number[]) ?? []

    const photos = await Promise.all(((s.submission_photos ?? []) as Record<string, unknown>[]).map(async p => ({
      id: p.id as string,
      subtask_number: (p.subtask_number as number | null) ?? null,
      caption: (p.caption as string | null) ?? null,
      url: signed ? await presignRead(p.r2_key as string).catch(() => p.public_url as string) : (p.public_url as string),
    })))

    return {
      id: s.id,
      unit_id: unit?.id,
      unit_code: unit?.unit_code,
      flag_reason: s.flag_reason ?? null,
      urgency: unit?.urgency ?? 'normal',
      project_name: project?.name,
      stage_number: s.stage_number,
      stage_name: stage?.stage_name ?? `Tahap ${s.stage_number}`,
      pengawas_name: user?.full_name ?? 'Pengawas',
      subcontractor_name: sub?.name ?? null,
      submitted_at: s.submitted_at,
      subtasks_checked: checked,
      subtasks: checked.map(n => ({
        subtask_number: n,
        description: stage?.subtasks.find(t => t.subtask_number === n)?.description ?? `Sub-tugas ${n}`,
      })),
      photos,
      notes: s.notes,
    }
  }))

  return ok(mapped)
}
