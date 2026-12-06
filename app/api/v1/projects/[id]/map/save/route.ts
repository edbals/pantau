import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { requireAuth, requireRole } from '@/lib/api/auth'
import { ok, err } from '@/lib/api/response'
import type { CanvasUnit } from '@/components/map/MapCanvas'
import { toStoredUnit } from '@/lib/map/units'

const UNIT_CODE_RE = /^[A-Za-z0-9_-]{1,40}$/
const UNIT_TYPES = new Set([
  'house', 'apartment', 'shophouse', 'commercial', 'villa',
  'road', 'common_area', 'parking', 'facility', 'drainage', 'boundary',
])
const URGENCIES = new Set(['normal', 'high', 'critical'])

function clean(text: unknown, max = 80): string | null {
  if (typeof text !== 'string') return null
  const t = text.replace(/<[^>]*>/g, '').trim().slice(0, max)
  return t || null
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const uuidOrNull = (v: unknown) => (typeof v === 'string' && UUID_RE.test(v) ? v : null)

const clamp01 = (n: unknown) => Math.max(0, Math.min(1, Number(n) || 0))

// Saves the Map Studio canvas AND keeps the `units` table in step with it,
// so Progres Unit, Tugas Saya and the review queue all see the same units.
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAuth()
  if ('error' in ctx) return err(ctx.error, ctx.status)
  if (!requireRole(ctx, ['owner', 'project_manager'])) return err('Forbidden', 403)

  const { id } = await params
  const { canvas_data, base_version } = await request.json()
  if (!Number.isInteger(base_version) || base_version < 0) return err('base_version is required', 400)
  if (!canvas_data || !Array.isArray(canvas_data.units)) return err('canvas_data.units is required', 400)

  const units = canvas_data.units as CanvasUnit[]
  if (units.length > 2000) return err('Terlalu banyak unit (maks 2000)', 422)

  // Validate codes before touching the database.
  const bad = units.filter(u => !UNIT_CODE_RE.test(u.unit_code ?? '')).map(u => u.unit_code || '(kosong)')
  if (bad.length) return err(`Kode unit tidak valid: ${bad.slice(0, 5).join(', ')}. Pakai huruf, angka, - atau _.`, 422)
  const seen = new Set<string>()
  const dupes = new Set<string>()
  for (const u of units) (seen.has(u.unit_code) ? dupes : seen).add(u.unit_code)
  if (dupes.size) return err(`Kode unit dobel: ${[...dupes].slice(0, 5).join(', ')}. Setiap unit butuh kode unik.`, 422)

  const aspect = Number(canvas_data.aspect)
  const stored = {
    units: units.map(u => toStoredUnit({ ...u, label: clean(u.label) ?? undefined })),
    ...(aspect > 0.2 && aspect < 5 ? { aspect } : {}),
  }

  const supabase = await createClient()
  const { data: visible } = await supabase.from('projects').select('id').eq('id', id).maybeSingle()
  if (!visible) return err('Project not found', 404)

  // Only accept assignment ids the caller can actually see (RLS scopes these to their org).
  const wantedSubs = [...new Set(units.map(u => uuidOrNull(u.subcontractor_id)).filter(Boolean))] as string[]
  const wantedTpls = [...new Set(units.map(u => uuidOrNull(u.spk_template_id)).filter(Boolean))] as string[]
  const wantedSups = [...new Set(units.map(u => uuidOrNull(u.supervisor_id)).filter(Boolean))] as string[]
  const [subsOk, tplsOk, supsOk, globals] = await Promise.all([
    wantedSubs.length ? supabase.from('subcontractors').select('id').in('id', wantedSubs) : Promise.resolve({ data: [] }),
    wantedTpls.length ? supabase.from('spk_templates').select('id').in('id', wantedTpls) : Promise.resolve({ data: [] }),
    wantedSups.length ? supabase.from('users').select('id').in('id', wantedSups).eq('role', 'pengawas') : Promise.resolve({ data: [] }),
    supabase.from('spk_templates').select('id, applicable_unit_types').eq('level', 'global').eq('is_archived', false).order('created_at', { ascending: true }),
  ])
  const idSet = (r: { data: unknown }) => new Set(((r.data ?? []) as { id: string }[]).map(x => x.id))
  const okSubs = idSet(subsOk), okTpls = idSet(tplsOk), okSups = idSet(supsOk)
  const defaultTemplateFor = (type: string): string | null =>
    ((globals.data ?? []) as { id: string; applicable_unit_types: string[] }[]).find(t => t.applicable_unit_types.includes(type))?.id ?? null

  // Compare-and-swap on canvas_version: a second editor holding an older copy gets 409.
  const { data: swapped, error: saveErr } = await supabase
    .from('projects')
    .update({ canvas_data: stored, canvas_version: base_version + 1 })
    .eq('id', id)
    .eq('canvas_version', base_version)
    .select('canvas_version')
    .maybeSingle()
  if (saveErr) return err(saveErr.message, 422)
  if (!swapped) {
    return err('Peta ini sudah diubah orang lain sejak Anda membukanya. Muat ulang halaman untuk melihat versi terbaru (perubahan Anda belum tersimpan).', 409)
  }

  // ── Sync to the units table ────────────────────────────────────────────────
  const rows = units.map(u => ({
    project_id: id,
    unit_code: u.unit_code,
    custom_label: clean(u.label),
    unit_type: UNIT_TYPES.has(u.unit_type) ? u.unit_type : 'house',
    urgency: URGENCIES.has(u.urgency ?? '') ? u.urgency! : 'normal',
    assigned_subcontractor_id: okSubs.has(u.subcontractor_id ?? '') ? u.subcontractor_id! : null,
    assigned_supervisor_id: okSups.has(u.supervisor_id ?? '') ? u.supervisor_id! : null,
    // Unassigned buildable units fall back to the matching global SPK template.
    spk_template_id: okTpls.has(u.spk_template_id ?? '')
      ? u.spk_template_id!
      : (['road', 'common_area', 'parking', 'facility', 'drainage', 'boundary'].includes(u.unit_type) ? null : defaultTemplateFor(UNIT_TYPES.has(u.unit_type) ? u.unit_type : 'house')),
    canvas_position: {
      x: clamp01(u.x), y: clamp01(u.y), width: clamp01(u.width), height: clamp01(u.height), rotation: 0,
    },
  }))

  if (rows.length) {
    const { error: upErr } = await supabase.from('units').upsert(rows, { onConflict: 'project_id,unit_code' })
    if (upErr) return err(`Peta tersimpan, tapi sinkron unit gagal: ${upErr.message}`, 422)
  }

  // Units removed from the map: delete them unless they already have field
  // submissions — those are kept so no photo/review history is lost.
  const { data: existing } = await supabase.from('units').select('id, unit_code').eq('project_id', id)
  const removed = ((existing ?? []) as Array<{ id: string; unit_code: string }>).filter(r => !seen.has(r.unit_code))
  const kept: string[] = []
  if (removed.length) {
    const removedIds = removed.map(r => r.id)
    const [{ data: withHistory }, { data: withAssign }] = await Promise.all([
      supabase.from('submissions').select('unit_id').in('unit_id', removedIds),
      supabase.from('unit_assignments').select('unit_id').in('unit_id', removedIds),
    ])
    // Units with submissions OR pengawas assignments are kept (assignments cascade-delete).
    const historyIds = new Set([
      ...((withHistory ?? []) as Array<{ unit_id: string }>).map(s => s.unit_id),
      ...((withAssign ?? []) as Array<{ unit_id: string }>).map(s => s.unit_id),
    ])
    const deletable = removed.filter(r => !historyIds.has(r.id)).map(r => r.id)
    kept.push(...removed.filter(r => historyIds.has(r.id)).map(r => r.unit_code))
    if (deletable.length) {
      const { error: delErr } = await supabase.from('units').delete().in('id', deletable)
      if (delErr) return err(`Peta tersimpan, tapi gagal menghapus unit lama: ${delErr.message}`, 422)
    }
  }

  // ── Pengawas assignments: unit_assignments + project_members mirror the map ──
  const { data: dbUnits } = await supabase
    .from('units').select('id, unit_code, assigned_supervisor_id').eq('project_id', id)
  const dbRows = (dbUnits ?? []) as Array<{ id: string; unit_code: string; assigned_supervisor_id: string | null }>
  const wanted = dbRows.filter(r => r.assigned_supervisor_id)
  if (dbRows.length) {
    const ids = dbRows.map(r => r.id)
    const { data: cur } = await supabase.from('unit_assignments').select('id, unit_id, user_id').in('unit_id', ids)
    const stale = ((cur ?? []) as Array<{ id: string; unit_id: string; user_id: string }>).filter(a => {
      const w = wanted.find(r => r.id === a.unit_id)
      return !w || w.assigned_supervisor_id !== a.user_id
    })
    if (stale.length) await supabase.from('unit_assignments').delete().in('id', stale.map(a => a.id))
  }
  if (wanted.length) {
    const { error: aErr } = await supabase.from('unit_assignments').upsert(
      wanted.map(r => ({ unit_id: r.id, user_id: r.assigned_supervisor_id!, assigned_by: ctx.user.id })),
      { onConflict: 'unit_id,user_id' }
    )
    if (aErr) return err(`Peta tersimpan, tapi penugasan pengawas gagal: ${aErr.message}`, 422)
    const memberIds = [...new Set(wanted.map(r => r.assigned_supervisor_id!))]
    const { error: mErr } = await supabase.from('project_members').upsert(
      memberIds.map(uid => ({ project_id: id, user_id: uid, role: 'pengawas' })),
      { onConflict: 'project_id,user_id', ignoreDuplicates: true }
    )
    if (mErr) return err(`Peta tersimpan, tapi keanggotaan proyek gagal: ${mErr.message}`, 422)
  }

  const { data: synced } = await supabase
    .from('units')
    .select('id, unit_code, custom_label, urgency, status, progress_pct, assigned_subcontractor_id, assigned_supervisor_id, spk_template_id')
    .eq('project_id', id)

  return ok({ id, canvas_version: base_version + 1, canvas_data: stored, units: synced ?? [], kept_with_history: kept })
}
