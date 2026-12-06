import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { requireAuth, requireRole } from '@/lib/api/auth'
import { ok, err } from '@/lib/api/response'
import { presignUpload, r2Configured, submissionPhotoKey } from '@/lib/storage/r2'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const MAX_BYTES = 20 * 1024 * 1024
const MAX_PHOTOS_PER_REQUEST = 20

// POST { unit_id, submission_id, photos: [{ photo_id, content_type, size }] }
// Returns a 15-minute pre-signed PUT URL per photo. The browser uploads the
// compressed JPEG straight to R2; the file never passes through this server.
export async function POST(request: NextRequest) {
  const ctx = await requireAuth()
  if ('error' in ctx) return err(ctx.error, ctx.status)
  if (!requireRole(ctx, ['pengawas'])) return err('Forbidden', 403)

  if (!r2Configured()) return err('Penyimpanan foto (R2) belum dikonfigurasi di server.', 503)

  let body: { unit_id?: string; submission_id?: string; photos?: { photo_id?: string; content_type?: string; size?: number }[] }
  try {
    body = await request.json()
  } catch {
    return err('Invalid JSON body', 400)
  }
  const { unit_id, submission_id, photos } = body
  if (!unit_id || !UUID_RE.test(unit_id) || !submission_id || !UUID_RE.test(submission_id)) {
    return err('unit_id and submission_id must be UUIDs', 400)
  }
  if (!Array.isArray(photos) || photos.length === 0 || photos.length > MAX_PHOTOS_PER_REQUEST) {
    return err(`photos must contain 1-${MAX_PHOTOS_PER_REQUEST} items`, 400)
  }

  // RLS: the caller can only see units of their own projects.
  const supabase = await createClient()
  const { data: unit } = await supabase.from('units').select('id, project_id').eq('id', unit_id).maybeSingle()
  if (!unit) return err('Unit not found', 404)

  if (ctx.profile.role === 'pengawas') {
    const { data: assigned } = await supabase
      .from('unit_assignments').select('id').eq('unit_id', unit_id).eq('user_id', ctx.user.id).maybeSingle()
    if (!assigned) return err('Unit ini bukan tugas Anda', 403)
  }

  const out: { photo_id: string; r2_key: string; upload_url: string }[] = []
  for (const p of photos) {
    if (!p.photo_id || !UUID_RE.test(p.photo_id)) return err('photo_id must be a UUID', 400)
    if (p.content_type !== 'image/jpeg') return err('Only image/jpeg is accepted (photos are compressed client-side)', 415)
    if (!Number.isFinite(p.size) || (p.size ?? 0) <= 0 || (p.size ?? 0) > MAX_BYTES) return err('Photo too large (max 20MB)', 413)
    const key = submissionPhotoKey(unit.project_id, unit_id, submission_id, p.photo_id)
    out.push({ photo_id: p.photo_id, r2_key: key, upload_url: await presignUpload(key, 'image/jpeg') })
  }
  return ok({ uploads: out, expires_in: 900 })
}
