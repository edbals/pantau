import { enqueue, listQueue, markFailed, removeFromQueue, type QueuedPhoto, type QueuedSubmission } from './queue'

/** Thrown when the request never reached the server (offline, DNS, timeout) or it answered 5xx. Safe to retry later. */
export class RetryableError extends Error {}
/** The server understood and refused (4xx). Retrying the same payload will not help. */
export class RejectedError extends Error {}

export interface SubmissionPayload {
  submission_id: string
  unit_id: string
  stage_number: number
  subtasks_checked: number[]
  notes: string
  photos: QueuedPhoto[]
}

async function call(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init)
  } catch {
    throw new RetryableError('Tidak ada koneksi')
  }
}

async function failFrom(res: Response, fallback: string): Promise<never> {
  const j = await res.json().catch(() => null)
  const msg = j?.error?.message ?? fallback
  if (res.status >= 500 || res.status === 408 || res.status === 429) throw new RetryableError(msg)
  throw new RejectedError(msg)
}

// presign -> PUT each photo straight to R2 -> create the submission.
// Every step is idempotent for a given submission_id, so a retry after a partial failure is safe.
export async function sendSubmission(p: SubmissionPayload, onStep?: (label: string) => void) {
  const uploaded: { photo_id: string; subtask_number: number }[] = []
  if (p.photos.length) {
    onStep?.('Menyiapkan unggahan...')
    const pre = await call('/api/v1/uploads/presign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        unit_id: p.unit_id, submission_id: p.submission_id,
        photos: p.photos.map(x => ({ photo_id: x.photo_id, content_type: 'image/jpeg', size: x.blob.size })),
      }),
    })
    if (!pre.ok) await failFrom(pre, 'Gagal menyiapkan unggahan foto')
    const urls = new Map<string, string>(
      ((await pre.json()).data.uploads as { photo_id: string; upload_url: string }[]).map(u => [u.photo_id, u.upload_url])
    )
    for (let i = 0; i < p.photos.length; i++) {
      onStep?.(`Mengunggah foto ${i + 1}/${p.photos.length}...`)
      const put = await call(urls.get(p.photos[i].photo_id)!, {
        method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: p.photos[i].blob,
      })
      if (!put.ok) throw new RetryableError(`Foto ${i + 1} gagal diunggah (${put.status})`)
      uploaded.push({ photo_id: p.photos[i].photo_id, subtask_number: p.photos[i].subtask_number })
    }
  }
  onStep?.('Mengirim...')
  const res = await call(`/api/v1/units/${p.unit_id}/submissions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: p.submission_id, stage_number: p.stage_number, subtasks_checked: p.subtasks_checked,
      notes: p.notes, photos: uploaded,
    }),
  })
  if (!res.ok) await failFrom(res, 'Gagal mengirim')
}

let syncing = false

/** Try to send everything in the outbox. Returns how many were sent. */
export async function syncQueue(): Promise<number> {
  if (syncing || typeof indexedDB === 'undefined') return 0
  syncing = true
  let sent = 0
  try {
    for (const item of await listQueue()) {
      if (item.status === 'failed') continue
      try {
        await sendSubmission(item)
        await removeFromQueue(item.submission_id)
        sent++
      } catch (e) {
        if (e instanceof RetryableError) break // still offline / server down: keep the rest queued
        await markFailed(item as QueuedSubmission, e instanceof Error ? e.message : 'Ditolak server')
      }
    }
  } finally {
    syncing = false
  }
  return sent
}

export { enqueue }
