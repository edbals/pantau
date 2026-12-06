import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { requireAuth, requireRole } from '@/lib/api/auth'
import { ok, err } from '@/lib/api/response'

// Everything Map Studio can assign to a unit: subcontractors, SPK templates, pengawas.
// All queries run as the user, so RLS limits them to the caller's own org.
export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAuth()
  if ('error' in ctx) return err(ctx.error, ctx.status)
  if (!requireRole(ctx, ['owner', 'project_manager'])) return err('Forbidden', 403)

  const { id } = await params
  const supabase = await createClient()
  const { data: project } = await supabase.from('projects').select('id, org_id').eq('id', id).maybeSingle()
  if (!project) return err('Project not found', 404)

  const [subs, templates, pengawas] = await Promise.all([
    supabase.from('subcontractors').select('id, name, color_hex').eq('org_id', (project as { org_id: string }).org_id).order('created_at'),
    supabase.from('spk_templates').select('id, name, level, total_stages, total_subtasks, applicable_unit_types').eq('is_archived', false).order('created_at'),
    supabase.from('users').select('id, full_name').eq('org_id', (project as { org_id: string }).org_id).eq('role', 'pengawas').eq('is_active', true).order('full_name'),
  ])
  if (subs.error || templates.error || pengawas.error) return err('Gagal memuat data penugasan', 500)

  return ok({ subcontractors: subs.data, templates: templates.data, pengawas: pengawas.data })
}
