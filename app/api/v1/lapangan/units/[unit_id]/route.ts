import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/api/auth'
import { ok, err } from '@/lib/api/response'

type StageState = 'approved' | 'pending' | 'denied' | 'available' | 'locked'

export async function GET(_: NextRequest, { params }: { params: Promise<{ unit_id: string }> }) {
  const ctx = await requireAuth()
  if ('error' in ctx) return err(ctx.error, ctx.status)

  const { unit_id } = await params
  const supabase = await createClient()

  const { data: unit, error } = await supabase
    .from('units')
    .select('id, unit_code, unit_type, urgency, status, progress_pct, spk_template_id, spk_templates(stages)')
    .eq('id', unit_id)
    .single()

  if (error || !unit) return err('Unit not found', 404)

  const template = (unit as Record<string, unknown>).spk_templates as { stages?: { stage_number: number }[] } | null
  const stages = (template?.stages ?? []) as { stage_number: number }[]

  // Latest submission per stage decides the stage's state; a denied stage re-opens.
  const { data: subs } = await supabase
    .from('submissions')
    .select('stage_number, review_decision, review_reason, submitted_at')
    .eq('unit_id', unit_id)
    .order('submitted_at', { ascending: false })
  const latest = new Map<number, { review_decision: string | null; review_reason: string | null }>()
  for (const s of (subs ?? []) as { stage_number: number; review_decision: string | null; review_reason: string | null }[]) {
    if (!latest.has(s.stage_number)) latest.set(s.stage_number, s)
  }
  const approved = new Set<number>(
    ((subs ?? []) as { stage_number: number; review_decision: string | null }[])
      .filter(s => s.review_decision === 'approved').map(s => s.stage_number)
  )

  const withState = stages.map(st => {
    const l = latest.get(st.stage_number)
    let state: StageState
    if (approved.has(st.stage_number)) state = 'approved'
    else if (l && l.review_decision === null) state = 'pending'
    else if (st.stage_number === 1 || approved.has(st.stage_number - 1)) state = l?.review_decision === 'denied' ? 'denied' : 'available'
    else state = 'locked'
    return { ...st, state, denial_reason: state === 'denied' ? l?.review_reason ?? null : null }
  })

  return ok({ ...(unit as Record<string, unknown>), spk_templates: undefined, spk_stages: withState })
}
