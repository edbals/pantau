import { createClient } from '@/lib/supabase/server'
import RosterView, { type RosterMember, type RosterGroup } from '@/components/views/roster-view'

const TITLE: Record<string, string> = {
  owner: 'Pemilik', project_manager: 'Manajer Proyek',
  koordinator: 'Koordinator QC', pengawas: 'Pengawas Lapangan',
}
const GROUP: Record<string, RosterGroup> = {
  owner: 'Pimpinan', project_manager: 'Pimpinan',
  koordinator: 'Koordinator', pengawas: 'Pengawas',
}

export default async function RosterPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const [projectRes, membersRes, unitsRes] = await Promise.all([
    supabase.from('projects').select('org_id').eq('id', id).single(),
    supabase.from('project_members').select('user_id, role, users!user_id(full_name, phone)').eq('project_id', id),
    supabase.from('units').select('assigned_subcontractor_id').eq('project_id', id).not('assigned_subcontractor_id', 'is', null),
  ])

  const orgId = (projectRes.data as { org_id: string } | null)?.org_id
  const subIds = [...new Set(((unitsRes.data ?? []) as Array<{ assigned_subcontractor_id: string }>).map(u => u.assigned_subcontractor_id))]

  const [ownersRes, subsRes] = await Promise.all([
    orgId
      ? supabase.from('users').select('id, full_name, phone').eq('org_id', orgId).eq('role', 'owner').eq('is_active', true)
      : Promise.resolve({ data: [] }),
    subIds.length
      ? supabase.from('subcontractors').select('id, name, contact_phone, color_hex').in('id', subIds)
      : Promise.resolve({ data: [] }),
  ])

  const members: RosterMember[] = []
  const seen = new Set<string>()

  for (const o of (ownersRes.data ?? []) as Array<{ id: string; full_name: string; phone: string | null }>) {
    seen.add(o.id)
    members.push({ id: o.id, name: o.full_name, group: 'Pimpinan', title: TITLE.owner, phone: o.phone })
  }
  for (const m of (membersRes.data ?? []) as Array<Record<string, unknown>>) {
    const uid = m.user_id as string
    if (seen.has(uid)) continue
    seen.add(uid)
    const u = (m.users ?? {}) as { full_name?: string; phone?: string | null }
    const role = m.role as string
    members.push({
      id: uid, name: u.full_name ?? 'Anggota', group: GROUP[role] ?? 'Pengawas',
      title: TITLE[role] ?? role, phone: u.phone ?? null,
    })
  }
  for (const s of (subsRes.data ?? []) as Array<{ id: string; name: string; contact_phone: string | null; color_hex: string | null }>) {
    members.push({ id: s.id, name: s.name, group: 'Subkontraktor', title: 'Subkontraktor', phone: s.contact_phone, color: s.color_hex })
  }

  return <RosterView members={members} />
}
