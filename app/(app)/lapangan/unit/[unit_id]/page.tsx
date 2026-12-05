'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { compressImage } from '@/lib/storage/compress'

const STAGE_STATE_LABEL: Record<StageState, string> = {
  approved: 'Disetujui', pending: 'Menunggu review', denied: 'Ditolak, perbaiki', available: 'Siap dikerjakan', locked: 'Terkunci',
}

type StageState = 'approved' | 'pending' | 'denied' | 'available' | 'locked'
interface Stage {
  stage_number: number; stage_name: string; state: StageState; denial_reason: string | null;
  subtasks: { subtask_number: number; description: string; requires_photo: boolean }[]
}

interface UnitDetail {
  id: string; unit_code: string; unit_type: string; urgency: string;
  status: string; progress_pct: number; spk_stages: Stage[]
}

const STATUS_LABEL: Record<string, string> = {
  not_started: 'Belum Mulai', in_progress: 'Sedang Berjalan',
  pending_review: 'Menunggu Review', completed: 'Selesai',
}

export default function UnitDetailPage({ params }: { params: Promise<{ unit_id: string }> }) {
  const { unit_id } = use(params)
  const router = useRouter()
  const [unit, setUnit] = useState<UnitDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeStage, setActiveStage] = useState<number | null>(null)
  const [checked, setChecked] = useState<number[]>([])
  const [notes, setNotes] = useState('')
  const [photos, setPhotos] = useState<Record<number, File[]>>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [stepLabel, setStepLabel] = useState('')

  useEffect(() => {
    fetch(`/api/v1/lapangan/units/${unit_id}`)
      .then(async r => {
        const j = await r.json().catch(() => null)
        if (!r.ok || !j?.data) throw new Error(j?.error?.message ?? 'Unit tidak ditemukan')
        setUnit(j.data)
      })
      .catch(e => setLoadError(e instanceof Error ? e.message : 'Gagal memuat unit'))
      .finally(() => setLoading(false))
  }, [unit_id])

  const stage = unit?.spk_stages.find(s => s.stage_number === activeStage) ?? null
  const missingPhotos = stage
    ? stage.subtasks.filter(st => st.requires_photo && checked.includes(st.subtask_number) && !(photos[st.subtask_number]?.length))
    : []

  async function handleSubmit() {
    if (!activeStage || !stage || checked.length === 0) return
    if (missingPhotos.length) {
      setError(`Foto wajib untuk sub-tugas: ${missingPhotos.map(m => m.subtask_number).join(', ')}`)
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const submissionId = crypto.randomUUID()
      const queued = checked.flatMap(n => (photos[n] ?? []).map(file => ({ subtask_number: n, file, photo_id: crypto.randomUUID() })))

      const uploaded: { photo_id: string; subtask_number: number }[] = []
      if (queued.length) {
        setStepLabel('Mengompres foto...')
        const blobs = await Promise.all(queued.map(q => compressImage(q.file)))

        setStepLabel('Menyiapkan unggahan...')
        const pre = await fetch('/api/v1/uploads/presign', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            unit_id, submission_id: submissionId,
            photos: queued.map((q, i) => ({ photo_id: q.photo_id, content_type: 'image/jpeg', size: blobs[i].size })),
          }),
        })
        const preJson = await pre.json().catch(() => null)
        if (!pre.ok) throw new Error(preJson?.error?.message ?? 'Gagal menyiapkan unggahan foto')
        const urls = new Map<string, string>((preJson.data.uploads as { photo_id: string; upload_url: string }[]).map(u => [u.photo_id, u.upload_url]))

        for (let i = 0; i < queued.length; i++) {
          setStepLabel(`Mengunggah foto ${i + 1}/${queued.length}...`)
          const put = await fetch(urls.get(queued[i].photo_id)!, {
            method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: blobs[i],
          })
          if (!put.ok) throw new Error(`Foto ${i + 1} gagal diunggah (${put.status}). Periksa koneksi lalu coba lagi.`)
          uploaded.push({ photo_id: queued[i].photo_id, subtask_number: queued[i].subtask_number })
        }
      }

      setStepLabel('Mengirim...')
      const res = await fetch(`/api/v1/units/${unit_id}/submissions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: submissionId, stage_number: activeStage, subtasks_checked: checked, notes, photos: uploaded }),
      })
      const j = await res.json().catch(() => null)
      if (!res.ok) throw new Error(j?.error?.message ?? 'Gagal mengirim')
      setSubmitted(true)
      setTimeout(() => router.push('/lapangan'), 1500)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal mengirim')
    } finally {
      setSubmitting(false)
      setStepLabel('')
    }
  }

  if (loading) return (
    <div className="min-h-full flex items-center justify-center" style={{ background: 'var(--bg-base)' }}>
      <p style={{ color: 'var(--t3)' }}>Memuat...</p>
    </div>
  )

  if (!unit) return (
    <div className="min-h-full flex items-center justify-center" style={{ background: 'var(--bg-base)' }}>
      <p style={{ color: 'var(--red)' }}>{loadError ?? 'Unit tidak ditemukan'}</p>
    </div>
  )

  return (
    <div className="min-h-full flex flex-col pb-24" style={{ background: 'var(--bg-base)', maxWidth: 480, margin: '0 auto' }}>
      <div className="h-[52px] flex items-center px-4 gap-3 sticky top-0 z-10"
        style={{ background: 'var(--bg-1)', borderBottom: '1px solid var(--border)' }}>
        <Link href="/lapangan" className="text-xl" style={{ color: 'var(--t2)' }}>←</Link>
        <span className="font-bold text-[15px]" style={{ color: 'var(--t1)' }}>Unit {unit.unit_code}</span>
      </div>

      <main className="flex-1 p-4">
        {/* Progress */}
        <div className="rounded-2xl p-4 mb-4" style={{ background: 'var(--bg-1)', border: '1px solid var(--border)' }}>
          <div className="flex justify-between items-center mb-2">
            <span className="font-semibold" style={{ color: 'var(--t1)' }}>Progres Keseluruhan</span>
            <span className="text-lg font-bold" style={{ color: 'var(--accent-2)' }}>{Math.round(unit.progress_pct)}%</span>
          </div>
          <div className="h-2 rounded-full mb-2" style={{ background: 'var(--bg-3)' }}>
            <div className="h-2 rounded-full" style={{ width: `${unit.progress_pct}%`, background: 'var(--brand)' }} />
          </div>
          <span className="text-[12px]" style={{ color: STATUS_LABEL[unit.status] === 'Menunggu Review' ? 'var(--amber)' : 'var(--t3)' }}>
            {STATUS_LABEL[unit.status] ?? unit.status}
          </span>
        </div>

        {/* Tahapan */}
        <h2 className="text-[13px] font-semibold mb-3 uppercase tracking-wider" style={{ color: 'var(--t3)' }}>
          Tahapan Pekerjaan
        </h2>

        <div className="space-y-2 mb-6">
          {(unit.spk_stages ?? []).map((stage) => {
            const isActive = activeStage === stage.stage_number
            const canSubmit = stage.state === 'available' || stage.state === 'denied'

            return (
              <div key={stage.stage_number} className="rounded-2xl overflow-hidden"
                style={{ background: 'var(--bg-1)', border: `1px solid ${isActive ? 'var(--brand)' : 'var(--border)'}` }}>

                <button onClick={() => { setActiveStage(isActive ? null : stage.stage_number); setChecked([]); setPhotos({}); setNotes(''); setError(null) }}
                  className="w-full flex items-center gap-3 px-4 py-3 text-left"
                  disabled={!canSubmit}>
                  <span className="w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-bold flex-shrink-0"
                    style={{ background: isActive ? 'var(--brand)' : 'var(--bg-3)', color: isActive ? '#fff' : 'var(--t3)' }}>
                    {stage.stage_number}
                  </span>
                  <span className="flex-1 text-sm font-medium" style={{ color: canSubmit ? 'var(--t1)' : 'var(--t3)' }}>
                    {stage.stage_name}
                    <span className="block text-[11px] font-normal" style={{ color: stage.state === 'denied' ? 'var(--red)' : stage.state === 'approved' ? 'var(--green)' : 'var(--t3)' }}>
                      {STAGE_STATE_LABEL[stage.state]}
                    </span>
                  </span>
                  <span style={{ color: 'var(--t3)' }}>{isActive ? '▲' : '▼'}</span>
                </button>

                {isActive && (
                  <div className="px-4 pb-4 space-y-2">
                    {stage.denial_reason && (
                      <p className="text-[12px] p-3 rounded-xl" style={{ background: 'rgba(239,68,68,0.10)', color: 'var(--red)' }}>
                        Ditolak: {stage.denial_reason}
                      </p>
                    )}
                    {stage.subtasks.map(st => (
                      <label key={st.subtask_number}
                        className="flex items-start gap-3 p-3 rounded-xl cursor-pointer"
                        style={{ background: 'var(--bg-2)' }}>
                        <input type="checkbox" className="mt-0.5 flex-shrink-0"
                          checked={checked.includes(st.subtask_number)}
                          onChange={e => setChecked(prev =>
                            e.target.checked ? [...prev, st.subtask_number] : prev.filter(n => n !== st.subtask_number)
                          )} />
                        <div className="flex-1">
                          <p className="text-[13px]" style={{ color: 'var(--t1)' }}>{st.description}</p>
                          {st.requires_photo && (
                            <label className="flex items-center gap-1.5 mt-2 cursor-pointer">
                              <span className="text-[11px]" style={{ color: checked.includes(st.subtask_number) && !photos[st.subtask_number]?.length ? 'var(--red)' : 'var(--t3)' }}>📷 Foto wajib</span>
                              <input type="file" accept="image/*" capture="environment" className="hidden"
                                onChange={e => {
                                  const f = e.target.files?.[0]
                                  if (f) setPhotos(prev => ({ ...prev, [st.subtask_number]: [...(prev[st.subtask_number] ?? []), f] }))
                                  e.target.value = ''
                                }} />
                              <span className="text-[11px] px-2 py-0.5 rounded"
                                style={{ background: 'var(--accent-sub)', color: 'var(--accent-2)' }}>
                                {photos[st.subtask_number]?.length ? `✓ ${photos[st.subtask_number].length} foto` : 'Ambil Foto'}
                              </span>
                            </label>
                          )}
                        </div>
                      </label>
                    ))}

                    <textarea value={notes} onChange={e => setNotes(e.target.value)}
                      placeholder="Catatan tambahan (opsional)..."
                      rows={2}
                      className="w-full px-3 py-2 rounded-xl text-sm outline-none resize-none mt-2"
                      style={{ background: 'var(--bg-2)', border: '1px solid var(--border-md)', color: 'var(--t1)' }} />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </main>

      {/* Submit button — fixed bottom */}
      {activeStage && (
        <div className="sticky bottom-0 w-full p-4"
          style={{ background: 'var(--bg-base)', borderTop: '1px solid var(--border)' }}>
          {submitted ? (
            <div className="w-full py-4 rounded-2xl text-center font-semibold"
              style={{ background: 'rgba(16,185,129,0.15)', color: 'var(--green)', border: '1px solid rgba(16,185,129,0.3)' }}>
              ✓ Berhasil dikirim ke review!
            </div>
          ) : (
            <>
            {error && <p role="alert" className="text-[12px] mb-2 text-center" style={{ color: 'var(--red)' }}>{error}</p>}
            <button onClick={handleSubmit} disabled={submitting || checked.length === 0 || missingPhotos.length > 0}
              className="w-full py-4 rounded-2xl text-base font-semibold text-white disabled:opacity-40"
              style={{ background: 'var(--brand)', boxShadow: '0 0 24px var(--accent-glow)' }}>
              {submitting ? (stepLabel || 'Mengirim...') : missingPhotos.length ? `Tambah foto (${missingPhotos.length} kurang)` : `Kirim ke Review (${checked.length} sub-tugas)`}
            </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
