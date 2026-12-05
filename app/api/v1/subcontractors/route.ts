import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { requireAuth, requireRole } from '@/lib/api/auth'
import { created, err } from '@/lib/api/response'

const COLOR_RE = /^#[0-9A-Fa-f]{6}$/

export async function POST(request: NextRequest) {
  const ctx = await requireAuth()
  if ('error' in ctx) return err(ctx.error, ctx.status)
  if (!requireRole(ctx, ['owner', 'project_manager'])) return err('Forbidden', 403)
  if (!ctx.profile.org_id) return err('User has no organisation', 422)

  let body: { name?: unknown; color_hex?: unknown; contact_phone?: unknown }
  try {
    body = await request.json()
  } catch {
    return err('Invalid JSON body', 400)
  }
  const name = typeof body.name === 'string' ? body.name.replace(/<[^>]*>/g, '').trim().slice(0, 80) : ''
  if (!name) return err('name is required', 400)
  const color = typeof body.color_hex === 'string' && COLOR_RE.test(body.color_hex) ? body.color_hex : '#6B7280'
  const phone = typeof body.contact_phone === 'string' ? body.contact_phone.replace(/[^0-9+\- ]/g, '').slice(0, 20) || null : null

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('subcontractors')
    .insert({ org_id: ctx.profile.org_id, name, color_hex: color, contact_phone: phone })
    .select('id, name, color_hex')
    .single()
  if (error) return err(error.message, 422)
  return created(data)
}
