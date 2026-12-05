import type { SupabaseClient } from '@supabase/supabase-js'

function esc(t: string) {
  return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

interface StageLite { stage_number: number; stage_name: string }

// Sends the denial message (spec 6.7) to the project's Telegram group.
// Never throws: a Telegram outage must not undo a review decision.
export async function sendTelegramDenial(
  supabase: SupabaseClient,
  submissionId: string,
  reason: string,
  reviewerName: string
): Promise<'sent' | 'skipped' | 'failed'> {
  const token = process.env.TELEGRAM_BOT_TOKEN
  if (!token) return 'skipped'

  try {
    const { data: s } = await supabase
      .from('submissions')
      .select(`
        stage_number,
        submitter:users!submitted_by(full_name),
        subcontractors(name),
        units!inner(id, unit_code, unit_type, project_id, projects!inner(name), spk_templates(stages))
      `)
      .eq('id', submissionId)
      .maybeSingle()
    if (!s) return 'failed'

    const row = s as unknown as {
      stage_number: number
      submitter: { full_name: string } | null
      subcontractors: { name: string } | null
      units: { id: string; unit_code: string; unit_type: string; project_id: string; projects: { name: string }; spk_templates: { stages: StageLite[] } | null }
    }
    const { data: notif } = await supabase
      .from('project_notifications')
      .select('telegram_chat_id, is_active')
      .eq('project_id', row.units.project_id)
      .maybeSingle()
    const chatId = (notif as { telegram_chat_id: string | null; is_active: boolean } | null)
    if (!chatId?.telegram_chat_id || !chatId.is_active) return 'skipped'

    const stageName = row.units.spk_templates?.stages.find(st => st.stage_number === row.stage_number)?.stage_name ?? ''
    const base = process.env.NEXT_PUBLIC_APP_URL ?? 'https://pantau.app'
    const text = [
      `🔴 <b>DENIED — ${esc(row.units.projects.name)}</b>`,
      `Unit: ${esc(row.units.unit_code)} (${esc(row.units.unit_type)})`,
      `Stage: ${row.stage_number}${stageName ? ` — ${esc(stageName)}` : ''}`,
      `Denied by: ${esc(reviewerName)}`,
      `Reason: ${esc(reason)}`,
      `Pengawas: ${esc(row.submitter?.full_name ?? '-')}`,
      `Subcontractor: ${esc(row.subcontractors?.name ?? '-')}`,
      '',
      `View unit: ${base}/u/${row.units.id}`,
    ].join('\n')

    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId.telegram_chat_id, text, parse_mode: 'HTML', disable_web_page_preview: true }),
    })
    if (!res.ok) {
      console.error('[Telegram] sendMessage failed', res.status)
      return 'failed'
    }
    return 'sent'
  } catch (e) {
    console.error('[Telegram] error', e)
    return 'failed'
  }
}
