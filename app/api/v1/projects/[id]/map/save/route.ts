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

const clamp01 = (n: unknown) => Math.max(0, Math.min(1, Number(n) || 0))

// Saves the Map Studio canvas AND keeps the `units` table in step with it,
// so Progres Unit, Tugas Saya and the review queue all see the same units.
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAuth()
  if ('error' in ctx) return err(ctx.error, ctx.status)
  if (!requireRole(ctx, ['owner', 'project_manager'])) return err('Forbidden', 403)

  const { id } = await params
  const { canvas_data } = await request.json()
  if (!canvas_data || !Array.isArray(canvas_data.units)) return err('canvas_data.units is required', 400)

  const units = canvas_data.units as CanvasUnit[]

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
  const { error: saveErr } = await supabase.from('projects').update({ canvas_data: stored }).eq('id', id)
  if (saveErr) return err(saveErr.message, 422)

  // ── Sync to the units table ────────────────────────────────────────────────
  const rows = units.map(u => ({
    project_id: id,
    unit_code: u.unit_code,
    custom_label: clean(u.label),
    unit_type: UNIT_TYPES.has(u.unit_type) ? u.unit_type : 'house',
    urgency: URGENCIES.has(u.urgency ?? '') ? u.urgency! : 'normal',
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
    const { data: withHistory } = await supabase
      .from('submissions').select('unit_id').in('unit_id', removed.map(r => r.id))
    const historyIds = new Set(((withHistory ?? []) as Array<{ unit_id: string }>).map(s => s.unit_id))
    const deletable = removed.filter(r => !historyIds.has(r.id)).map(r => r.id)
    kept.push(...removed.filter(r => historyIds.has(r.id)).map(r => r.unit_code))
    if (deletable.length) await supabase.from('units').delete().in('id', deletable)
  }

  const { data: synced } = await supabase
    .from('units')
    .select('id, unit_code, custom_label, urgency, status, progress_pct')
    .eq('project_id', id)

  return ok({ id, canvas_data: stored, units: synced ?? [], kept_with_history: kept })
}
