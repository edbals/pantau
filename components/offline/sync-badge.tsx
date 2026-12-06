'use client'

import { useCallback, useEffect, useState } from 'react'
import { CloudOff, RefreshCw, AlertTriangle } from 'lucide-react'
import { listQueue, removeFromQueue, QUEUE_EVENT, type QueuedSubmission } from '@/lib/offline/queue'
import { syncQueue } from '@/lib/offline/submit'

// Shows the state of the offline outbox and syncs it when the connection returns.
export default function SyncBadge() {
  const [items, setItems] = useState<QueuedSubmission[]>([])
  const [syncing, setSyncing] = useState(false)
  const [open, setOpen] = useState(false)

  const refresh = useCallback(() => {
    listQueue().then(setItems).catch(() => {})
  }, [])

  const run = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return
    setSyncing(true)
    try {
      await syncQueue()
    } finally {
      setSyncing(false)
      refresh()
    }
  }, [refresh])

  useEffect(() => {
    // Deferred so the first read/sync is not a synchronous setState inside the effect.
    const t = setTimeout(() => { refresh(); run() }, 0)
    const onChange = () => refresh()
    const onOnline = () => run()
    window.addEventListener(QUEUE_EVENT, onChange)
    window.addEventListener('online', onOnline)
    const iv = setInterval(run, 60_000)
    return () => {
      clearTimeout(t); clearInterval(iv)
      window.removeEventListener(QUEUE_EVENT, onChange)
      window.removeEventListener('online', onOnline)
    }
  }, [refresh, run])

  if (items.length === 0) return null
  const failed = items.filter(i => i.status === 'failed')
  const waiting = items.length - failed.length

  return (
    <div className="relative">
      <button onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.05] px-2.5 py-1 text-[11px] font-medium text-amber-300">
        {failed.length > 0 ? <AlertTriangle className="size-3" /> : syncing ? <RefreshCw className="size-3 animate-spin" /> : <CloudOff className="size-3" />}
        {syncing ? 'Syncing...' : failed.length > 0 ? `${failed.length} gagal` : `${waiting} menunggu`}
      </button>
      {open && (
        <div className="absolute right-0 top-full z-40 mt-2 w-72 rounded-lg border border-white/[0.1] bg-[#12141b] p-3 text-[12px] shadow-xl">
          {items.map(i => (
            <div key={i.submission_id} className="mb-2 border-b border-white/[0.06] pb-2 last:mb-0 last:border-0 last:pb-0">
              <p className="font-semibold text-slate-200">Unit {i.unit_code} · Tahap {i.stage_number}</p>
              <p className="text-slate-500">{i.photos.length} foto · {new Date(i.created_at).toLocaleString('id-ID')}</p>
              {i.status === 'failed' ? (
                <>
                  <p className="text-red-400">{i.error}</p>
                  <button onClick={() => removeFromQueue(i.submission_id)} className="mt-1 text-slate-400 underline">Hapus</button>
                </>
              ) : (
                <p className="text-amber-300">Menunggu koneksi, akan dikirim otomatis</p>
              )}
            </div>
          ))}
          {waiting > 0 && (
            <button onClick={run} disabled={syncing} className="mt-2 w-full rounded bg-primary py-1.5 text-[12px] font-semibold text-white disabled:opacity-50">
              Kirim sekarang
            </button>
          )}
        </div>
      )}
    </div>
  )
}
