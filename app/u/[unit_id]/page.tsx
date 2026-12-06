import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { UserRole } from '@/lib/types/database'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Target of the printed QR sticker on each unit. The proxy sends signed-out
// scanners to /login?next=/u/<id>, so this page only ever runs signed in.
export default async function UnitScanPage({ params }: { params: Promise<{ unit_id: string }> }) {
  const { unit_id } = await params
  if (!UUID_RE.test(unit_id)) notFound()

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect(`/login?next=${encodeURIComponent(`/u/${unit_id}`)}`)

  const [{ data: profile }, { data: unit }] = await Promise.all([
    supabase.from('users').select('role').eq('id', user.id).single(),
    supabase.from('units').select('id, project_id').eq('id', unit_id).maybeSingle(),
  ])
  // RLS hides units outside the user's projects, so "not found" also covers "not yours".
  if (!unit) notFound()

  const role = (profile as { role: UserRole } | null)?.role
  const u = unit as { id: string; project_id: string }
  if (role === 'pengawas') redirect(`/lapangan/unit/${u.id}`)
  if (role === 'koordinator') redirect(`/review?unit=${u.id}`)
  redirect(`/projects/${u.project_id}?unit=${u.id}`)
}
