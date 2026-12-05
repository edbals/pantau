import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { requireAuth, requireRole } from '@/lib/api/auth'
import { ok, err } from '@/lib/api/response'
import { sendTelegramDenial } from '@/lib/notifications/telegram'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAuth()
  if ('error' in ctx) return err(ctx.error, ctx.status)
  if (!requireRole(ctx, ['koordinator', 'project_manager', 'owner'])) return err('Forbidden', 403)

  const { id } = await params
  if (!UUID_RE.test(id)) return err('Invalid submission id', 400)

  let body: { review_decision?: string; review_reason?: unknown }
  try {
    body = await request.json()
  } catch {
    return err('Invalid JSON body', 400)
  }
  const { review_decision } = body
  const reason = typeof body.review_reason === 'string' ? body.review_reason.replace(/<[^>]*>/g, '').trim().slice(0, 1000) : ''

  if (review_decision !== 'approved' && review_decision !== 'denied') {
    return err('review_decision must be approved or denied', 400)
  }
  if (review_decision === 'denied' && !reason) return err('review_reason is required when denying', 400)

  const supabase = await createClient()
  // Only an unreviewed submission can be reviewed (prevents double review races).
  const { data, error } = await supabase
    .from('submissions')
    .update({
      review_decision,
      review_reason: reason || null,
      reviewed_by: ctx.user.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', id)
    .is('review_decision', null)
    .select()
    .maybeSingle()

  if (error) return err(error.message, 422)
  if (!data) return err('Submisi tidak ditemukan atau sudah diulas', 409)

  // Progress, unit status and re-opening the stage on denial are handled by the
  // submissions_progress_update trigger (013/016): denied submissions never count.
  let telegram: 'sent' | 'skipped' | 'failed' | undefined
  if (review_decision === 'denied') {
    telegram = await sendTelegramDenial(supabase, id, reason, ctx.profile.full_name)
  }

  return ok({ ...data, telegram })
}
