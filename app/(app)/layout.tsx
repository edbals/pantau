import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { UserRole, ProjectStatus } from '@/lib/types/database'
import AppShell, { type ShellProject } from '@/components/shell/app-shell'

// Authenticated app shell: sidebar + topbar wrapped around every signed-in page.
// Role and project list come from the database (RLS-gated), never from the client.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [profileRes, projectsRes, unitsRes] = await Promise.all([
    supabase.from('users').select('full_name, role').eq('id', user.id).single(),
    supabase.from('projects').select('id, name, project_code, status').order('created_at', { ascending: false }),
    supabase.from('units').select('project_id'),
  ])

  const profile = profileRes.data as { full_name: string; role: UserRole } | null
  const units = (unitsRes.data ?? []) as Array<{ project_id: string }>
  const unitCount = new Map<string, number>()
  for (const u of units) unitCount.set(u.project_id, (unitCount.get(u.project_id) ?? 0) + 1)

  const projects: ShellProject[] = ((projectsRes.data ?? []) as Array<{
    id: string; name: string; project_code: string; status: ProjectStatus
  }>).map(p => ({ ...p, unit_count: unitCount.get(p.id) ?? 0 }))

  return (
    <AppShell
      user={{ name: profile?.full_name ?? user.email ?? 'Pengguna', role: profile?.role ?? 'pengawas' }}
      projects={projects}
    >
      {children}
    </AppShell>
  )
}
