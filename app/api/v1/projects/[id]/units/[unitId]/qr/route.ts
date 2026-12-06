import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { requireAuth, requireRole } from '@/lib/api/auth'
import { err } from '@/lib/api/response'
import { qrPng, unitLink } from '@/lib/qr'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string; unitId: string }> }) {
  const ctx = await requireAuth()
  if ('error' in ctx) return err(ctx.error, ctx.status)
  if (!requireRole(ctx, ['owner', 'project_manager', 'koordinator'])) return err('Forbidden', 403)

  const { id, unitId } = await params
  const supabase = await createClient()
  const { data: unit } = await supabase.from('units').select('id').eq('id', unitId).eq('project_id', id).maybeSingle()
  if (!unit) return err('Unit not found', 404)

  const png = await qrPng(unitLink(request.nextUrl.origin, unitId))
  return new NextResponse(new Uint8Array(png), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'private, max-age=3600' } })
}
