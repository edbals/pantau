import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { requireAuth, requireRole } from '@/lib/api/auth'
import { ok, err } from '@/lib/api/response'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// PM / owner: flag a submission, even after approval, and send it back to the review queue.
// Koordinator: escalate to the PM with a note (flag only, the decision is not reopened).
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAuth()
  if ('error' in ctx) return err(ctx.error, ctx.status)
  if (!requireRole(ctx, ['project_manager', 'owner', 'koordinator'])) return err('Forbidden', 403)

  const { id } = await params
  if (!UUID_RE.test(id)) return err('Invalid submission id', 400)

  let body: { reason?: unknown }
  try {
    body = await request.json()
  } catch {
    return err('Invalid JSON body', 400)
  }
  const reason = typeof body.reason === 'string' ? body.reason.replace(/<[^>]*>/g, '').trim().slice(0, 1000) : ''
  if (!reason) return err('Alasan wajib diisi', 400)

  const supabase = await createClient()
  const { data: current } = await supabase
    .from('submissions').select('id, review_decision, reviewed_by, review_reason').eq('id', id).maybeSingle()
  if (!current) return err('Submisi tidak ditemukan', 404)

  const reopen = ctx.profile.role !== 'koordinator'
  const cur = current as { review_decision: string | null; review_reason: string | null }
  const update: Record<string, unknown> = {
    flagged_by: ctx.user.id,
    flag_reason: reason,
    flagged_at: new Date().toISOString(),
  }
  if (reopen && cur.review_decision) {
    // Back to "unreviewed": the progress trigger drops its subtasks from the total and the unit returns to pending_review.
    update.review_decision = null
    update.reviewed_by = null
    update.reviewed_at = null
    update.review_reason = cur.review_reason ? `[sebelumnya ${cur.review_decision}] ${cur.review_reason}` : `[sebelumnya ${cur.review_decision}]`
  }

  const { data, error } = await supabase.from('submissions').update(update).eq('id', id).select().maybeSingle()
  if (error) return err(error.message, 422)
  if (!data) return err('Forbidden', 403)
  return ok({ ...data, reopened: reopen && !!cur.review_decision })
}
