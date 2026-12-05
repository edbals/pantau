import type { CanvasUnit } from '@/components/map/MapCanvas'

// Map geometry lives in projects.canvas_data (drawn in Map Studio).
// Live progress lives in the `units` table (updated by reviews).
// Both pages merge the two by unit_code so they always show the same map.

export interface DbUnitRow {
  id: string
  unit_code: string
  custom_label: string | null
  urgency: 'normal' | 'high' | 'critical'
  status: 'not_started' | 'in_progress' | 'pending_review' | 'completed'
  progress_pct: number | string | null
  assigned_subcontractor_id?: string | null
  assigned_supervisor_id?: string | null
  spk_template_id?: string | null
}

export interface CanvasData {
  units: CanvasUnit[]
  /** Width ÷ height of the drawing area. Shared by Map Studio and Progres Unit. */
  aspect?: number
}

export const DEFAULT_ASPECT = 16 / 10

export function mergeDbUnits(canvas: CanvasUnit[], rows: DbUnitRow[] | null | undefined): CanvasUnit[] {
  const byCode = new Map((rows ?? []).map(r => [r.unit_code, r]))
  return canvas.map(u => {
    const r = byCode.get(u.unit_code)
    if (!r) return { ...u, db_id: undefined, progress_pct: 0, status: 'not_started' }
    return {
      ...u,
      db_id: r.id,
      label: u.label ?? r.custom_label ?? undefined,
      urgency: r.urgency ?? u.urgency,
      status: r.status,
      progress_pct: Number(r.progress_pct ?? 0),
      subcontractor_id: r.assigned_subcontractor_id ?? u.subcontractor_id ?? null,
      supervisor_id: r.assigned_supervisor_id ?? u.supervisor_id ?? null,
      spk_template_id: r.spk_template_id ?? u.spk_template_id ?? null,
    }
  })
}

/** Drop live/derived fields before writing canvas_data back. */
export function toStoredUnit(u: CanvasUnit): CanvasUnit {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { db_id, progress_pct, status, ...rest } = u
  return rest
}
