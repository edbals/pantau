import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { requireAuth, requireRole } from '@/lib/api/auth'
import { ok, err } from '@/lib/api/response'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
// Telegram group ids are negative integers (supergroups start with -100); @channelname also works.
const CHAT_RE = /^(-?\d{5,20}|@[A-Za-z][A-Za-z0-9_]{4,31})$/

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAuth()
  if ('error' in ctx) return err(ctx.error, ctx.status)
  if (!requireRole(ctx, ['owner', 'project_manager'])) return err('Forbidden', 403)
  const { id } = await params
  if (!UUID_RE.test(id)) return err('Invalid project id', 400)
  const supabase = await createClient()
  const { data } = await supabase.from('project_notifications').select('telegram_chat_id, is_active').eq('project_id', id).maybeSingle()
  return ok(data ?? { telegram_chat_id: null, is_active: true })
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAuth()
  if ('error' in ctx) return err(ctx.error, ctx.status)
  if (!requireRole(ctx, ['owner', 'project_manager'])) return err('Forbidden', 403)
  const { id } = await params
  if (!UUID_RE.test(id)) return err('Invalid project id', 400)

  let body: { telegram_chat_id?: unknown; is_active?: unknown }
  try {
    body = await request.json()
  } catch {
    return err('Invalid JSON body', 400)
  }
  const chat = typeof body.telegram_chat_id === 'string' ? body.telegram_chat_id.trim() : ''
  if (chat && !CHAT_RE.test(chat)) return err('Chat ID Telegram tidak valid (contoh: -1001234567890)', 422)

  const supabase = await createClient()
  const { data: visible } = await supabase.from('projects').select('id').eq('id', id).maybeSingle()
  if (!visible) return err('Project not found', 404)

  const { data, error } = await supabase
    .from('project_notifications')
    .upsert({ project_id: id, telegram_chat_id: chat || null, is_active: body.is_active !== false }, { onConflict: 'project_id' })
    .select('telegram_chat_id, is_active')
    .single()
  if (error) return err(error.message, 422)
  return ok(data)
}
