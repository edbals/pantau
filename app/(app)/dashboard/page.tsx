import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { UserRole, ProjectStatus } from '@/lib/types/database'
import {
  CommandCenter, type CommandActivity, type CommandProject,
} from '@/components/views/command-center'

const PHASE_LABEL: Record<ProjectStatus, string> = {
  setup: 'Setup', active: 'Pelaksanaan', on_hold: 'Ditahan',
  completed: 'Selesai', archived: 'Diarsip',
}

function timeAgo(iso: string | null): string {
  if (!iso) return ''
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  if (mins < 1) return 'baru saja'
  if (mins < 60) return `${mins} mnt lalu`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs} jam lalu`
  return `${Math.round(hrs / 24)} hari lalu`
}

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profileData } = await supabase.from('users').select('role').eq('id', user.id).single()
  const role = (profileData as { role: UserRole } | null)?.role
  // Field supervisors have their own home screen.
  if (role === 'pengawas') redirect('/lapangan')

  const [projectsRes, unitsRes, membersRes, pendingRes, recentRes] = await Promise.all([
    supabase.from('projects').select('id, name, project_code, status').order('created_at', { ascending: false }),
    supabase.from('units').select('project_id, progress_pct, status, urgency'),
    supabase.from('project_members').select('project_id'),
    supabase.from('submissions').select('id', { count: 'exact', head: true }).is('review_decision', null),
    supabase
      .from('submissions')
      .select(`
        id, stage_number, submitted_at, reviewed_at, review_decision,
        units!inner(unit_code, projects!inner(name)),
        users!submitted_by(full_name)
      `)
      .order('submitted_at', { ascending: false })
      .limit(12),
  ])

  const projects = (projectsRes.data ?? []) as Array<{ id: string; name: string; project_code: string; status: ProjectStatus }>
  const units = (unitsRes.data ?? []) as Array<{ project_id: string; progress_pct: number | null; status: string; urgency: string }>
  const members = (membersRes.data ?? []) as Array<{ project_id: string }>

  const rows: CommandProject[] = projects.map(p => {
    const pu = units.filter(u => u.project_id === p.id)
    const progress = pu.length ? Math.round(pu.reduce((n, u) => n + Number(u.progress_pct ?? 0), 0) / pu.length) : 0
    const risk: CommandProject['risk'] = pu.some(u => u.urgency === 'critical' && u.status !== 'completed')
      ? 'high'
      : pu.some(u => u.urgency === 'high' && u.status !== 'completed') ? 'med' : 'low'
    return {
      id: p.id, name: p.name, code: p.project_code, phase: PHASE_LABEL[p.status],
      team: members.filter(m => m.project_id === p.id).length, units: pu.length, progress, risk,
    }
  })

  const activity: CommandActivity[] = ((recentRes.data ?? []) as Array<Record<string, unknown>>).map(s => {
    const unit = (s.units ?? {}) as Record<string, unknown>
    const project = (unit.projects ?? {}) as Record<string, unknown>
    const who = ((s.users ?? {}) as Record<string, unknown>).full_name as string | undefined
    const decision = s.review_decision as string | null
    return {
      id: s.id as string,
      user: who ?? 'Pengawas',
      action: decision === 'approved'
        ? `— tahap ${s.stage_number} disetujui di`
        : decision === 'denied'
          ? `— tahap ${s.stage_number} ditolak di`
          : `mengirim laporan tahap ${s.stage_number} untuk`,
      target: `Unit ${unit.unit_code as string}`,
      projectName: (project.name as string) ?? '',
      time: timeAgo((s.reviewed_at as string | null) ?? (s.submitted_at as string | null)),
      status: decision === 'denied' ? 'warn' : decision === 'approved' ? 'ok' : 'pending',
    }
  })

  const totalUnits = units.length
  const avgProgress = totalUnits ? Math.round(units.reduce((n, u) => n + Number(u.progress_pct ?? 0), 0) / totalUnits) : 0

  return (
    <CommandCenter
      canCreate={role === 'owner'}
      kpis={{
        activeProjects: projects.filter(p => p.status === 'active').length,
        totalProjects: projects.length,
        totalUnits,
        completedUnits: units.filter(u => u.status === 'completed').length,
        pendingReviews: Math.max(pendingRes.count ?? 0, units.filter(u => u.status === 'pending_review').length),
        avgProgress,
      }}
      activity={activity}
      projects={rows}
    />
  )
}
