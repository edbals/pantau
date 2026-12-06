import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/api/auth'
import { ok, err } from '@/lib/api/response'

export async function GET() {
  const ctx = await requireAuth()
  if ('error' in ctx) return err(ctx.error, ctx.status)
  return ok({
    id: ctx.user.id, email: ctx.user.email, role: ctx.profile.role,
    full_name: ctx.profile.full_name, phone: ctx.profile.phone,
  })
}

// Profile fields only. Role and org are never editable from here (RLS also blocks it).
export async function PATCH(request: NextRequest) {
  const ctx = await requireAuth()
  if ('error' in ctx) return err(ctx.error, ctx.status)

  let body: { full_name?: unknown; phone?: unknown }
  try {
    body = await request.json()
  } catch {
    return err('Invalid JSON body', 400)
  }
  const update: Record<string, string | null> = {}
  if ('full_name' in body) {
    const name = typeof body.full_name === 'string' ? body.full_name.replace(/<[^>]*>/g, '').trim().slice(0, 100) : ''
    if (!name) return err('Nama tidak boleh kosong', 422)
    update.full_name = name
  }
  if ('phone' in body) {
    const phone = typeof body.phone === 'string' ? body.phone.replace(/[^0-9+\- ]/g, '').trim().slice(0, 20) : ''
    update.phone = phone || null
  }
  if (!Object.keys(update).length) return err('Nothing to update', 400)

  const supabase = await createClient()
  const { data, error } = await supabase.from('users').update(update).eq('id', ctx.user.id).select('full_name, phone').single()
  if (error) return err(error.message, 422)
  return ok(data)
}
