'use client'

import { useEffect, useState } from 'react'

interface Me { id: string; email: string; role: string; full_name: string; phone: string | null }
interface Proj { id: string; name: string; project_code: string }

const ROLE_LABEL: Record<string, string> = {
  owner: 'Pemilik', project_manager: 'Manajer Proyek', koordinator: 'Koordinator', pengawas: 'Pengawas',
}

const card = { background: 'var(--bg-1)', border: '1px solid var(--border)' }
const input = { background: 'var(--bg-2)', border: '1px solid var(--border-md)', color: 'var(--t1)' }

function ProjectTelegram({ project }: { project: Proj }) {
  const [chat, setChat] = useState('')
  const [active, setActive] = useState(true)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    fetch(`/api/v1/projects/${project.id}/notifications`)
      .then(r => r.json())
      .then(j => { setChat(j.data?.telegram_chat_id ?? ''); setActive(j.data?.is_active ?? true) })
      .catch(() => setMsg({ ok: false, text: 'Gagal memuat' }))
  }, [project.id])

  async function save() {
    setBusy(true)
    setMsg(null)
    try {
      const res = await fetch(`/api/v1/projects/${project.id}/notifications`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ telegram_chat_id: chat, is_active: active }),
      })
      const j = await res.json().catch(() => null)
      if (!res.ok) throw new Error(j?.error?.message ?? 'Gagal menyimpan')
      setMsg({ ok: true, text: 'Tersimpan' })
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : 'Gagal menyimpan' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="p-3 rounded-xl space-y-2" style={{ background: 'var(--bg-2)' }}>
      <p className="text-[13px] font-medium" style={{ color: 'var(--t1)' }}>
        {project.name} <span className="text-[11px] font-mono" style={{ color: 'var(--t3)' }}>{project.project_code}</span>
      </p>
      <input value={chat} onChange={e => setChat(e.target.value)} placeholder="Chat ID grup Telegram, cth. -1001234567890"
        className="w-full px-3 py-2 rounded-lg text-sm outline-none" style={input} />
      <label className="flex items-center gap-2 text-[12px]" style={{ color: 'var(--t2)' }}>
        <input type="checkbox" checked={active} onChange={e => setActive(e.target.checked)} /> Kirim notifikasi penolakan
      </label>
      <div className="flex items-center gap-3">
        <button onClick={save} disabled={busy} className="px-3 py-1.5 rounded-lg text-[12px] font-semibold text-white disabled:opacity-50"
          style={{ background: 'var(--brand)' }}>{busy ? 'Menyimpan...' : 'Simpan'}</button>
        {msg && <span role="status" className="text-[12px]" style={{ color: msg.ok ? 'var(--green)' : 'var(--red)' }}>{msg.text}</span>}
      </div>
    </div>
  )
}

export default function PengaturanPage() {
  const [me, setMe] = useState<Me | null>(null)
  const [projects, setProjects] = useState<Proj[]>([])
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/v1/me')
      .then(async r => {
        const j = await r.json().catch(() => null)
        if (!r.ok || !j?.data) throw new Error(j?.error?.message ?? 'Gagal memuat profil')
        setMe(j.data)
        setName(j.data.full_name)
        setPhone(j.data.phone ?? '')
        if (j.data.role === 'owner' || j.data.role === 'project_manager') {
          const p = await fetch('/api/v1/projects').then(x => x.json()).catch(() => null)
          setProjects(p?.data ?? [])
        }
      })
      .catch(e => setLoadError(e instanceof Error ? e.message : 'Gagal memuat'))
  }, [])

  async function saveProfile() {
    setBusy(true)
    setMsg(null)
    try {
      const res = await fetch('/api/v1/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ full_name: name, phone }),
      })
      const j = await res.json().catch(() => null)
      if (!res.ok) throw new Error(j?.error?.message ?? 'Gagal menyimpan')
      setMsg({ ok: true, text: 'Profil tersimpan' })
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : 'Gagal menyimpan' })
    } finally {
      setBusy(false)
    }
  }

  if (loadError) return <p className="p-6" style={{ color: 'var(--red)' }}>{loadError}</p>
  if (!me) return <p className="p-6" style={{ color: 'var(--t3)' }}>Memuat...</p>

  return (
    <div className="max-w-xl mx-auto p-4 md:p-6 space-y-5" style={{ background: 'var(--bg-base)' }}>
      <section className="rounded-2xl p-4 space-y-3" style={card}>
        <h2 className="text-[13px] font-semibold uppercase tracking-wider" style={{ color: 'var(--t3)' }}>Profil</h2>
        <div>
          <label className="block text-[11px] mb-1" style={{ color: 'var(--t3)' }}>Email</label>
          <p className="text-sm" style={{ color: 'var(--t2)' }}>{me.email} · {ROLE_LABEL[me.role] ?? me.role}</p>
        </div>
        <div>
          <label htmlFor="pn" className="block text-[11px] mb-1" style={{ color: 'var(--t3)' }}>Nama lengkap</label>
          <input id="pn" value={name} onChange={e => setName(e.target.value)} maxLength={100}
            className="w-full px-3 py-2 rounded-lg text-sm outline-none" style={input} />
        </div>
        <div>
          <label htmlFor="pp" className="block text-[11px] mb-1" style={{ color: 'var(--t3)' }}>Nomor telepon</label>
          <input id="pp" value={phone} onChange={e => setPhone(e.target.value)} inputMode="tel" maxLength={20}
            className="w-full px-3 py-2 rounded-lg text-sm outline-none" style={input} />
        </div>
        <div className="flex items-center gap-3">
          <button onClick={saveProfile} disabled={busy || !name.trim()}
            className="px-4 py-2 rounded-lg text-[13px] font-semibold text-white disabled:opacity-50" style={{ background: 'var(--brand)' }}>
            {busy ? 'Menyimpan...' : 'Simpan Profil'}
          </button>
          {msg && <span role="status" className="text-[12px]" style={{ color: msg.ok ? 'var(--green)' : 'var(--red)' }}>{msg.text}</span>}
        </div>
      </section>

      {projects.length > 0 && (
        <section className="rounded-2xl p-4 space-y-3" style={card}>
          <h2 className="text-[13px] font-semibold uppercase tracking-wider" style={{ color: 'var(--t3)' }}>Notifikasi Telegram</h2>
          <p className="text-[12px]" style={{ color: 'var(--t3)' }}>
            Tambahkan bot Pantau ke grup Telegram proyek, lalu isi Chat ID grup. Setiap penolakan dikirim ke grup ini.
          </p>
          {projects.map(p => <ProjectTelegram key={p.id} project={p} />)}
        </section>
      )}
    </div>
  )
}
