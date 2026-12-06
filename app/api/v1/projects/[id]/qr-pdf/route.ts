import { NextRequest, NextResponse } from 'next/server'
import { jsPDF } from 'jspdf'
import { createClient } from '@/lib/supabase/server'
import { requireAuth, requireRole } from '@/lib/api/auth'
import { err } from '@/lib/api/response'
import { qrDataUrl, unitLink } from '@/lib/qr'

const NON_UNIT = new Set(['road', 'common_area', 'parking', 'facility', 'drainage', 'boundary'])

// All unit QR stickers as an A4 PDF, 6 per page (2 columns x 3 rows), each labelled with its unit code.
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAuth()
  if ('error' in ctx) return err(ctx.error, ctx.status)
  if (!requireRole(ctx, ['owner', 'project_manager'])) return err('Forbidden', 403)

  const { id } = await params
  const supabase = await createClient()
  const { data: project } = await supabase.from('projects').select('id, name').eq('id', id).maybeSingle()
  if (!project) return err('Project not found', 404)

  const { data, error } = await supabase
    .from('units').select('id, unit_code, custom_label, unit_type').eq('project_id', id).order('unit_code')
  if (error) return err(error.message, 500)
  const units = ((data ?? []) as { id: string; unit_code: string; custom_label: string | null; unit_type: string }[])
    .filter(u => !NON_UNIT.has(u.unit_type))
  if (units.length === 0) return err('Belum ada unit tersimpan. Simpan peta di Map Studio dulu.', 404)
  if (units.length > 600) return err('Terlalu banyak unit untuk satu PDF (maks 600)', 422)

  const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
  const W = 210, H = 297, cols = 2, rows = 3
  const cellW = W / cols, cellH = H / rows
  const size = 70
  const safe = (t: string) => t.replace(/[^\x20-\x7E]/g, '?') // built-in PDF fonts are Latin only

  for (let i = 0; i < units.length; i++) {
    const slot = i % (cols * rows)
    if (i > 0 && slot === 0) pdf.addPage()
    const cx = (slot % cols) * cellW + cellW / 2
    const top = Math.floor(slot / cols) * cellH
    const u = units[i]
    pdf.setDrawColor(200)
    pdf.rect((slot % cols) * cellW + 5, top + 5, cellW - 10, cellH - 10)
    pdf.addImage(await qrDataUrl(unitLink(request.nextUrl.origin, u.id)), 'PNG', cx - size / 2, top + 10, size, size)
    pdf.setFontSize(20)
    pdf.setFont('helvetica', 'bold')
    pdf.text(safe(u.unit_code), cx, top + 10 + size + 11, { align: 'center' })
    pdf.setFontSize(9)
    pdf.setFont('helvetica', 'normal')
    pdf.text(safe(`${(project as { name: string }).name}${u.custom_label ? ' - ' + u.custom_label : ''}`).slice(0, 60), cx, top + 10 + size + 18, { align: 'center' })
  }

  const buf = Buffer.from(pdf.output('arraybuffer'))
  return new NextResponse(new Uint8Array(buf), {
    headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="qr-unit.pdf"' },
  })
}
