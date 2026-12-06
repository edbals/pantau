import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { requireAuth, requireRole } from '@/lib/api/auth'
import { ok, err } from '@/lib/api/response'
import { presignRead, r2Configured } from '@/lib/storage/r2'

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAuth()
  if ('error' in ctx) return err(ctx.error, ctx.status)

  const { id } = await params
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('projects')
    .select('*, project_members(user_id, role), units(id, unit_code, custom_label, urgency, status, progress_pct, assigned_subcontractor_id, assigned_supervisor_id, spk_template_id)')
    .eq('id', id)
    .single()

  if (error || !data) return err('Project not found', 404)
  // Site plan images live in R2 under a private key; hand out a short-lived read URL.
  let site_plan_signed_url: string | null = null
  const key = data.site_plan_image_url
  if (key && key.startsWith('site-plans/') && r2Configured()) {
    site_plan_signed_url = await presignRead(key, 60 * 60).catch(() => null)
  }
  return ok({ ...data, site_plan_signed_url })
}

const PROJECT_STATUSES = new Set(['setup', 'active', 'on_hold', 'completed', 'archived'])
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// canvas_data is deliberately NOT patchable here: it must go through
// /map/save, which validates coordinates and keeps the units table in sync.
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAuth()
  if ('error' in ctx) return err(ctx.error, ctx.status)
  if (!requireRole(ctx, ['owner', 'project_manager'])) return err('Forbidden', 403)

  const { id } = await params
  if (!UUID_RE.test(id)) return err('Invalid project id', 400)

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return err('Invalid JSON body', 400)
  }
  if (!body || typeof body !== 'object') return err('Invalid JSON body', 400)

  const update: Record<string, unknown> = {}

  if ('name' in body) {
    const name = typeof body.name === 'string' ? body.name.replace(/<[^>]*>/g, '').trim().slice(0, 120) : ''
    if (!name) return err('name must be a non-empty string', 422)
    update.name = name
  }
  if ('status' in body) {
    if (typeof body.status !== 'string' || !PROJECT_STATUSES.has(body.status)) return err('Invalid status', 422)
    update.status = body.status
  }
  if ('go_live_at' in body) {
    if (body.go_live_at !== null) {
      if (typeof body.go_live_at !== 'string' || Number.isNaN(Date.parse(body.go_live_at))) {
        return err('go_live_at must be an ISO date or null', 422)
      }
    }
    update.go_live_at = body.go_live_at
  }
  if ('site_plan_image_url' in body) {
    const v = body.site_plan_image_url
    if (v !== null) {
      if (typeof v !== 'string' || v.length > 2000) return err('Invalid site_plan_image_url', 422)
      try {
        if (new URL(v).protocol !== 'https:') throw new Error()
      } catch {
        return err('site_plan_image_url must be an https URL', 422)
      }
    }
    update.site_plan_image_url = v
  }

  if (Object.keys(update).length === 0) return err('No updatable fields provided', 400)

  // RLS (is_project_admin) enforces project membership/org on the write; the
  // explicit read first gives a clean 404 for projects the caller cannot see.
  const supabase = await createClient()
  const { data: visible } = await supabase.from('projects').select('id').eq('id', id).maybeSingle()
  if (!visible) return err('Project not found', 404)

  const { data, error } = await supabase
    .from('projects')
    .update(update)
    .eq('id', id)
    .select()
    .maybeSingle()

  if (error) return err(error.message, 422)
  if (!data) return err('Forbidden', 403)

  // Go-live: stamp every unit with the link its printed QR sticker opens.
  if (update.status === 'active') {
    const { data: units } = await supabase.from('units').select('id').eq('project_id', id).is('qr_code_url', null)
    const base = (process.env.NEXT_PUBLIC_APP_URL ?? request.nextUrl.origin).replace(/\/$/, '')
    const rows = (units ?? []) as { id: string }[]
    for (let i = 0; i < rows.length; i += 50) {
      await Promise.all(rows.slice(i, i + 50).map(u => supabase.from('units').update({ qr_code_url: `${base}/u/${u.id}` }).eq('id', u.id)))
    }
  }
  return ok(data)
}
