import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { requireAuth, requireRole } from '@/lib/api/auth'
import { ok, err } from '@/lib/api/response'
import { headObject, presignRead, presignUpload, r2Configured, sitePlanKey } from '@/lib/storage/r2'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const ORIGINAL_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/heic': 'heic', 'image/webp': 'webp',
}

async function authorise(params: Promise<{ id: string }>) {
  const ctx = await requireAuth()
  if ('error' in ctx) return { res: err(ctx.error, ctx.status) }
  if (!requireRole(ctx, ['owner', 'project_manager'])) return { res: err('Forbidden', 403) }
  const { id } = await params
  if (!UUID_RE.test(id)) return { res: err('Invalid project id', 400) }
  if (!r2Configured()) return { res: err('Penyimpanan (R2) belum dikonfigurasi di server.', 503) }
  const supabase = await createClient()
  const { data: visible } = await supabase.from('projects').select('id').eq('id', id).maybeSingle()
  if (!visible) return { res: err('Project not found', 404) }
  return { id, supabase }
}

// Step 1: ask for two 15-minute upload URLs (the untouched original and a
// compressed display copy). The browser PUTs straight to R2.
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const a = await authorise(params)
  if ('res' in a) return a.res
  let body: { original_type?: string; original_size?: number }
  try { body = await request.json() } catch { return err('Invalid JSON body', 400) }
  const ext = body.original_type ? ORIGINAL_TYPES[body.original_type] : undefined
  if (!ext) return err('Unsupported file type. Use JPG, PNG, HEIC or WebP.', 415)
  if (!Number.isFinite(body.original_size) || (body.original_size ?? 0) <= 0 || (body.original_size ?? 0) > 20 * 1024 * 1024) {
    return err('Image too large (max 20MB)', 413)
  }
  const originalKey = sitePlanKey(a.id, 'original', ext)
  const displayKey = sitePlanKey(a.id, 'display', 'jpg')
  return ok({
    original: { key: originalKey, upload_url: await presignUpload(originalKey, body.original_type!) },
    display: { key: displayKey, upload_url: await presignUpload(displayKey, 'image/jpeg') },
    expires_in: 900,
  })
}

// Step 2: after the uploads, confirm the display copy exists and point the project at it.
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const a = await authorise(params)
  if ('res' in a) return a.res
  let body: { display_key?: string }
  try { body = await request.json() } catch { return err('Invalid JSON body', 400) }
  const key = body.display_key
  if (!key || !key.startsWith(`site-plans/${a.id}/display/`) || key.includes('..')) return err('Invalid display_key', 422)
  if ((await headObject(key)) === null) return err('Gambar belum terunggah ke penyimpanan', 409)
  const { error } = await a.supabase.from('projects').update({ site_plan_image_url: key }).eq('id', a.id)
  if (error) return err(error.message, 500)
  return ok({ site_plan_image_url: key, signed_url: await presignRead(key, 60 * 60) })
}
