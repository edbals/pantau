'use client'

import { useState, useEffect, useCallback, useRef, use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { compressImage } from '@/lib/storage/compress'
import MapCanvas, { CanvasUnit, UnitType, GridRect, Tool } from '@/components/map/MapCanvas'
import { MousePointer2, Pencil, Grid3x3, Trash2, FolderOpen, Save, Rocket, Loader2 } from 'lucide-react'
import { mergeDbUnits, DEFAULT_ASPECT } from '@/lib/map/units'
type ConfigTab = 'type' | 'urgency' | 'subcontractor' | 'spk' | 'supervisor'

const UNIT_TYPES: { value: UnitType; label: string; icon: string }[] = [
  { value: 'house', label: 'Rumah', icon: '🏠' },
  { value: 'apartment', label: 'Apartemen', icon: '🏢' },
  { value: 'shophouse', label: 'Ruko', icon: '🏪' },
  { value: 'commercial', label: 'Komersial', icon: '🏬' },
  { value: 'villa', label: 'Vila', icon: '🏡' },
  { value: 'road', label: 'Jalan', icon: '🛣️' },
  { value: 'common_area', label: 'Area Bersama', icon: '🌳' },
  { value: 'parking', label: 'Parkir', icon: '🅿️' },
  { value: 'facility', label: 'Fasilitas', icon: '🏋️' },
  { value: 'drainage', label: 'Drainase', icon: '💧' },
  { value: 'boundary', label: 'Batas', icon: '📏' },
]

const URGENCY_OPTIONS = [
  { value: 'normal', label: 'Normal', color: 'var(--t3)' },
  { value: 'high', label: 'Tinggi', color: 'var(--amber)' },
  { value: 'critical', label: 'Kritis', color: 'var(--red)' },
]

const SUB_COLORS = ['#7C3AED','#3B82F6','#10B981','#F59E0B','#EF4444','#EC4899','#14B8A6','#F97316']

export default function MapPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()

  const [project, setProject] = useState<{ name: string; project_code: string } | null>(null)
  const [units, setUnits] = useState<CanvasUnit[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [tool, setTool] = useState<Tool>('select')
  const [configTab, setConfigTab] = useState<ConfigTab>('type')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [digitizing, setDigitizing] = useState(false)
  const [bgImageUrl, setBgImageUrl] = useState<string | null>(null)
  const [detectCount, setDetectCount] = useState<number | null>(null)
  const [detectError, setDetectError] = useState<string | null>(null)
  const [gridRect, setGridRect] = useState<GridRect | null>(null)
  const [gridRows, setGridRows] = useState('2')
  const [gridCols, setGridCols] = useState('10')
  const [gridPrefix, setGridPrefix] = useState('A')
  const [gridStart, setGridStart] = useState('1')
  const [subName, setSubName] = useState('')
  interface Assignables {
    subcontractors: { id: string; name: string; color_hex: string }[]
    templates: { id: string; name: string; level: string; total_stages: number; total_subtasks: number; applicable_unit_types: string[] }[]
    pengawas: { id: string; full_name: string }[]
  }
  const [assignables, setAssignables] = useState<Assignables>({ subcontractors: [], templates: [], pengawas: [] })
  const [assignError, setAssignError] = useState<string | null>(null)
  const [unitCode, setUnitCode] = useState('')
  const [unitLabel, setUnitLabel] = useState('')
  const [aspect, setAspect] = useState(DEFAULT_ASPECT)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [unitQuery, setUnitQuery] = useState('')
  const [canvasVersion, setCanvasVersion] = useState(0)

  const selected = units.find(u => u.id === selectedId) ?? null

  // Load project
  useEffect(() => {
    Promise.all([
      fetch(`/api/v1/projects/${id}`).then(r => r.json()),
      fetch(`/api/v1/projects/${id}/assignables`).then(r => r.json()).catch(() => null),
    ]).then(([j, a]) => {
      const lists: Assignables | null = a?.data ?? null
      if (lists) setAssignables(lists)
      else setAssignError('Daftar subkon / SPK / pengawas gagal dimuat')
      if (j.data) {
        setProject({ name: j.data.name, project_code: j.data.project_code })
        setCanvasVersion(j.data.canvas_version ?? 0)
        if (j.data.canvas_data?.units) {
          const colors = new Map((lists?.subcontractors ?? []).map(sc => [sc.id, sc.color_hex]))
          setUnits(mergeDbUnits(j.data.canvas_data.units, j.data.units).map(u =>
            u.subcontractor_id && colors.has(u.subcontractor_id) ? { ...u, subcontractor_color: colors.get(u.subcontractor_id) } : u
          ))
        }
        if (j.data.canvas_data?.aspect) setAspect(j.data.canvas_data.aspect)
        if (j.data.site_plan_signed_url) setBgImageUrl(j.data.site_plan_signed_url)
      }
    })
  }, [id])

  // Sync selected unit fields
  useEffect(() => {
    if (selected) {
      setUnitCode(selected.unit_code)
      setUnitLabel(selected.label ?? '')
    }
  }, [selectedId])

  function updateSelected(patch: Partial<CanvasUnit>) {
    if (!selectedId) return
    setUnits(prev => prev.map(u => u.id === selectedId ? { ...u, ...patch } : u))
  }

  const save = useCallback(async (): Promise<boolean> => {
    setSaving(true)
    setSaveError(null)
    try {
      const res = await fetch(`/api/v1/projects/${id}/map/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ canvas_data: { units, aspect }, base_version: canvasVersion }),
      })
      const json = await res.json()
      if (!res.ok) {
        setSaveError(json.error?.message ?? `Gagal menyimpan (${res.status})`)
        return false
      }
      setCanvasVersion(json.data?.canvas_version ?? canvasVersion + 1)
      // Pick up the synced unit rows (ids, progress) so both pages match
      setUnits(prev => mergeDbUnits(prev, json.data?.units))
      if (json.data?.kept_with_history?.length) {
        setSaveError(`Unit ${json.data.kept_with_history.join(', ')} dihapus dari peta, tapi tetap disimpan di database karena sudah punya laporan.`)
      }
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
      return true
    } catch {
      setSaveError('Koneksi gagal — perubahan belum tersimpan')
      return false
    } finally {
      setSaving(false)
    }
  }, [id, units, aspect, canvasVersion])

  // Undo / redo: snapshot the unit list once edits go quiet (so a drag is one step)
  const history = useRef<{ past: CanvasUnit[][]; future: CanvasUnit[][]; committed: CanvasUnit[]; skip: boolean }>(
    { past: [], future: [], committed: [], skip: false })
  useEffect(() => {
    const h = history.current
    if (h.skip) { h.skip = false; h.committed = units; return }
    const t = setTimeout(() => {
      if (h.committed === units) return
      h.past = [...h.past.slice(-49), h.committed]
      h.future = []
      h.committed = units
    }, 350)
    return () => clearTimeout(t)
  }, [units])

  const undo = useCallback(() => {
    const h = history.current
    const prev = h.past.pop()
    if (!prev) return
    h.future.push(h.committed)
    h.skip = true
    setUnits(prev)
    setSelectedId(null)
  }, [])
  const redo = useCallback(() => {
    const h = history.current
    const next = h.future.pop()
    if (!next) return
    h.past.push(h.committed)
    h.skip = true
    setUnits(next)
  }, [])

  // Keyboard shortcuts (ignored while typing in a field)
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target
      if (t instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return
      const mod = e.metaKey || e.ctrlKey
      const k = e.key.toLowerCase()
      if (mod && k === 's') { e.preventDefault(); save(); return }
      if (mod && k === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return }
      if (mod && k === 'y') { e.preventDefault(); redo(); return }
      if (mod && k === 'd' && selectedId) {
        e.preventDefault()
        const src = units.find(u => u.id === selectedId)
        if (!src) return
        const copy: CanvasUnit = {
          ...src, id: `dup_${Date.now()}`, db_id: undefined,
          unit_code: nextCode(src.unit_code, units),
          x: Math.min(1 - src.width, src.x + src.width + 0.004), y: src.y,
        }
        setUnits(prev => [...prev, copy])
        setSelectedId(copy.id)
        return
      }
      if (mod) return
      if (k === 'v') setTool('select')
      if (k === 'r') setTool('draw')
      if (k === 'g') setTool('grid')
      if (k === 'x') setTool('delete')
      if (e.key === 'Escape') setSelectedId(null)
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        setUnits(prev => prev.filter(u => u.id !== selectedId))
        setSelectedId(null)
      }
      if (selectedId && e.key.startsWith('Arrow')) {
        e.preventDefault()
        const step = e.shiftKey ? 0.01 : 0.002
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0
        setUnits(prev => prev.map(u => u.id === selectedId
          ? { ...u, x: Math.max(0, Math.min(1 - u.width, u.x + dx)), y: Math.max(0, Math.min(1 - u.height, u.y + dy)) }
          : u))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [save, selectedId, units, undo, redo])

  async function handleDigitize(file: File) {
    setDigitizing(true)
    setDetectCount(null)
    setDetectError(null)

    // Show the uploaded image as canvas background immediately
    const localUrl = URL.createObjectURL(file)
    setBgImageUrl(localUrl)
    // Match the drawing area to the site plan's shape
    if (file.type.startsWith('image/')) {
      const img = new Image()
      img.onload = () => { if (img.naturalWidth && img.naturalHeight) setAspect(img.naturalWidth / img.naturalHeight) }
      img.src = localUrl
    }

    // Keep the site plan: original + compressed display copy go straight to R2.
    // Best effort and in parallel with the AI call; a failure never blocks drawing.
    persistSitePlan(file).catch(() => setDetectError(e => e ?? 'Denah belum tersimpan di server (hanya tampil sementara).'))

    try {
      const fd = new FormData()
      fd.append('image', file)
      const res = await fetch(`/api/v1/projects/${id}/map/digitize`, { method: 'POST', body: fd })
      const json = await res.json()

      if (!res.ok) {
        setDetectError(json.error?.message ?? `Server error ${res.status}`)
        setDigitizing(false)
        return
      }

      const detected: Array<{
        temp_id: string; suggested_code: string; type: UnitType;
        coordinates: { x: number; y: number; width: number; height: number }
        label_detected: string | null
      }> = json.data?.detected_units ?? []

      if (detected.length > 0) {
        const mapped: CanvasUnit[] = detected.map(d => ({
          id: d.temp_id,
          unit_code: d.suggested_code ?? d.temp_id,
          unit_type: d.type ?? 'house',
          x: d.coordinates.x, y: d.coordinates.y,
          width: d.coordinates.width, height: d.coordinates.height,
          label: d.label_detected ?? undefined,
        }))
        setUnits(mapped)
        setDetectCount(mapped.length)
      } else {
        setDetectCount(0)
      }
    } catch (e) {
      setDetectError('Koneksi gagal — periksa internet dan coba lagi')
    }

    setDigitizing(false)
  }

  async function persistSitePlan(file: File) {
    if (!file.type.startsWith('image/')) return
    const display = await compressImage(file)
    const pre = await fetch(`/api/v1/projects/${id}/map/site-plan`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ original_type: file.type, original_size: file.size }),
    })
    const pj = await pre.json()
    if (!pre.ok) throw new Error(pj.error?.message ?? 'presign failed')
    const put = (url: string, body: Blob, type: string) =>
      fetch(url, { method: 'PUT', headers: { 'Content-Type': type }, body }).then(r => { if (!r.ok) throw new Error('upload failed') })
    await Promise.all([
      put(pj.data.original.upload_url, file, file.type),
      put(pj.data.display.upload_url, display, 'image/jpeg'),
    ])
    const done = await fetch(`/api/v1/projects/${id}/map/site-plan`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ display_key: pj.data.display.key }),
    })
    if (!done.ok) throw new Error('confirm failed')
  }

  function handleGridConfirm() {
    if (!gridRect) return
    const rows = Math.max(1, parseInt(gridRows) || 1)
    const cols = Math.max(1, parseInt(gridCols) || 1)
    const start = parseInt(gridStart) || 1
    const prefix = gridPrefix.trim() || 'U'

    const unitW = gridRect.width / cols
    const unitH = gridRect.height / rows
    const newUnits: CanvasUnit[] = []
    let n = start

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        newUnits.push({
          id: `grid_${Date.now()}_${r}_${c}`,
          unit_code: `${prefix}-${String(n).padStart(2, '0')}`,
          unit_type: 'house',
          x: gridRect.x + c * unitW,
          y: gridRect.y + r * unitH,
          width: unitW,
          height: unitH,
        })
        n++
      }
    }

    setUnits(prev => [...prev, ...newUnits])
    setGridRect(null)
    setTool('select')
  }

  async function addSub() {
    const name = subName.trim()
    if (!name) return
    setAssignError(null)
    const color = SUB_COLORS[assignables.subcontractors.length % SUB_COLORS.length]
    const res = await fetch('/api/v1/subcontractors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, color_hex: color }),
    })
    const j = await res.json().catch(() => null)
    if (!res.ok) { setAssignError(j?.error?.message ?? 'Gagal menambah subkon'); return }
    setAssignables(a => ({ ...a, subcontractors: [...a.subcontractors, j.data] }))
    setSubName('')
  }

  function goLive() {
    save().then(okSaved => {
      if (!okSaved) return
      fetch(`/api/v1/projects/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'active', go_live_at: new Date().toISOString() }),
      }).then(() => router.push(`/projects/${id}`))
    })
  }

  return (
    <div className="h-full flex flex-col overflow-hidden" style={{ background: 'var(--bg-base)' }}>

      {/* Top bar */}
      <div className="min-h-[52px] flex items-center px-3 md:px-4 gap-2 md:gap-3 flex-shrink-0 overflow-x-auto"
        style={{ background: 'var(--bg-1)', borderBottom: '1px solid var(--border)' }}>
        <span className="text-[13px] font-medium truncate min-w-0 max-w-[40%] md:max-w-none" style={{ color: 'var(--t1)' }}>
          {project?.name ?? '...'}
        </span>
        <span className="hidden sm:inline text-[11px] px-2 py-0.5 rounded font-mono"
          style={{ background: 'var(--bg-3)', color: 'var(--t3)' }}>
          {project?.project_code}
        </span>

        <div className="flex-1" />

        {/* Upload site plan */}
        <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium cursor-pointer whitespace-nowrap flex-shrink-0"
          style={{ background: 'var(--bg-3)', color: 'var(--t2)', border: '1px solid var(--border-md)' }}>
          {digitizing ? <><Loader2 className="size-3.5 animate-spin" /> Menganalisis…</> : <><FolderOpen className="size-3.5" /><span className="hidden sm:inline">Upload denah</span></>}
          <input type="file" className="hidden" accept=".jpg,.jpeg,.png,.heic,.pdf"
            onChange={e => e.target.files?.[0] && handleDigitize(e.target.files[0])} />
        </label>

        <button onClick={save} disabled={saving}
          className="px-3 py-1.5 rounded-lg text-[12px] font-medium whitespace-nowrap flex-shrink-0"
          style={{ background: 'var(--bg-3)', color: saving ? 'var(--t3)' : saved ? 'var(--green)' : 'var(--t2)', border: '1px solid var(--border-md)' }}>
          <span className="flex items-center gap-1.5">{saving ? 'Menyimpan…' : saved ? '✓ Tersimpan' : <><Save className="size-3.5" />Simpan</>}</span>
        </button>

        <button onClick={goLive}
          className="px-3 md:px-4 py-1.5 rounded-lg text-[12px] font-semibold text-white whitespace-nowrap flex-shrink-0"
          style={{ background: 'var(--green)' }}>
          <span className="flex items-center gap-1.5"><Rocket className="size-3.5" />Go Live</span>
        </button>
      </div>

      <div className="flex flex-1 flex-col md:flex-row overflow-hidden">

        {/* Left toolbar (a horizontal strip on phones) */}
        <div className="md:w-16 flex flex-row md:flex-col items-center justify-center md:justify-start px-2 py-1.5 md:py-3 gap-1 flex-shrink-0 order-1 md:order-none"
          style={{ background: 'var(--bg-1)', borderRight: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
          {([
            { t: 'select' as Tool, icon: <MousePointer2 className="size-4" />, label: 'Pilih',  tip: 'Pilih & geser (V)' },
            { t: 'draw'   as Tool, icon: <Pencil className="size-4" />, label: 'Gambar', tip: 'Gambar unit (R)' },
            { t: 'grid'   as Tool, icon: <Grid3x3 className="size-4" />, label: 'Grid',   tip: 'Grid blok otomatis (G)' },
            { t: 'delete' as Tool, icon: <Trash2 className="size-4" />, label: 'Hapus',  tip: 'Hapus unit (X)' },
          ]).map(({ t, icon, label, tip }) => (
            <button key={t} onClick={() => setTool(t)} title={tip}
              className="w-14 flex flex-col items-center gap-0.5 py-1.5 rounded-lg transition-all"
              style={{
                background: tool === t ? 'var(--accent-sub)' : 'transparent',
                border: tool === t ? '1px solid rgba(124,58,237,0.3)' : '1px solid transparent',
                color: tool === t ? 'var(--accent-2)' : 'var(--t3)',
              }}>
              {icon}
              <span className="text-[10px] font-medium leading-none">{label}</span>
            </button>
          ))}

          <div className="hidden md:block w-8 h-px my-1" style={{ background: 'var(--border)' }} />

          <div className="text-center px-1">
            <div className="text-[13px] font-bold" style={{ color: 'var(--t1)' }}>{units.length}</div>
            <div className="text-[8px]" style={{ color: 'var(--t3)' }}>unit</div>
          </div>
        </div>

        {/* Canvas */}
        <div className="flex-1 min-h-[280px] overflow-hidden relative order-2 md:order-none">
          <MapCanvas
            units={units} onChange={setUnits}
            selectedId={selectedId} onSelect={setSelectedId}
            tool={tool}
            bgImageUrl={bgImageUrl ?? undefined}
            aspect={aspect}
            onGridRect={rect => { setGridRect(rect); setGridPrefix('A'); setGridRows('2'); setGridCols('10') }}
          />

          {/* Block Grid config panel */}
          {gridRect && (
            <div className="absolute inset-0 flex items-center justify-center"
              style={{ background: 'rgba(8,10,16,0.6)', backdropFilter: 'blur(2px)' }}>
              <div className="rounded-xl p-5 w-72"
                style={{ background: 'var(--bg-1)', border: '1px solid var(--border-md)' }}>
                <h3 className="font-semibold text-sm mb-1" style={{ color: 'var(--t1)' }}>⊞ Buat Grid Blok</h3>
                <p className="text-[11px] mb-4" style={{ color: 'var(--t3)' }}>
                  Isi area yang digambar dengan grid unit berlabel otomatis
                </p>

                <div className="grid grid-cols-2 gap-3 mb-3">
                  <div>
                    <label className="block text-[11px] mb-1" style={{ color: 'var(--t2)' }}>Baris</label>
                    <input type="number" min="1" max="50" value={gridRows}
                      onChange={e => setGridRows(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded text-sm outline-none text-center font-mono"
                      style={{ background: 'var(--bg-2)', border: '1px solid var(--border-md)', color: 'var(--t1)' }} />
                  </div>
                  <div>
                    <label className="block text-[11px] mb-1" style={{ color: 'var(--t2)' }}>Kolom</label>
                    <input type="number" min="1" max="100" value={gridCols}
                      onChange={e => setGridCols(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded text-sm outline-none text-center font-mono"
                      style={{ background: 'var(--bg-2)', border: '1px solid var(--border-md)', color: 'var(--t1)' }} />
                  </div>
                  <div>
                    <label className="block text-[11px] mb-1" style={{ color: 'var(--t2)' }}>Prefiks (cth. F, G)</label>
                    <input type="text" maxLength={5} value={gridPrefix}
                      onChange={e => setGridPrefix(e.target.value.toUpperCase())}
                      className="w-full px-2.5 py-1.5 rounded text-sm outline-none text-center font-mono"
                      style={{ background: 'var(--bg-2)', border: '1px solid var(--border-md)', color: 'var(--t1)' }} />
                  </div>
                  <div>
                    <label className="block text-[11px] mb-1" style={{ color: 'var(--t2)' }}>Mulai dari nomor</label>
                    <input type="number" min="1" value={gridStart}
                      onChange={e => setGridStart(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded text-sm outline-none text-center font-mono"
                      style={{ background: 'var(--bg-2)', border: '1px solid var(--border-md)', color: 'var(--t1)' }} />
                  </div>
                </div>

                <p className="text-[11px] mb-4 text-center" style={{ color: 'var(--accent-2)' }}>
                  → {(parseInt(gridRows)||1) * (parseInt(gridCols)||1)} unit: {gridPrefix}-{String(parseInt(gridStart)||1).padStart(2,'0')} s/d {gridPrefix}-{String((parseInt(gridRows)||1)*(parseInt(gridCols)||1)+(parseInt(gridStart)||1)-1).padStart(2,'0')}
                </p>

                <div className="flex gap-2">
                  <button onClick={() => setGridRect(null)}
                    className="flex-1 py-2 rounded-lg text-xs font-medium"
                    style={{ background: 'var(--bg-3)', color: 'var(--t2)', border: '1px solid var(--border-md)' }}>
                    Batal
                  </button>
                  <button onClick={handleGridConfirm}
                    className="flex-1 py-2 rounded-lg text-xs font-semibold text-white"
                    style={{ background: 'var(--brand)', boxShadow: '0 0 12px var(--accent-glow)' }}>
                    Buat Grid
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Grid tool hint */}
          {tool === 'grid' && !gridRect && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg text-[12px] font-medium pointer-events-none"
              style={{ background: 'rgba(124,58,237,0.2)', border: '1px solid rgba(124,58,237,0.4)', color: 'var(--accent-2)', backdropFilter: 'blur(8px)' }}>
              ▦ Klik dan seret di atas area blok untuk membuat grid unit otomatis
            </div>
          )}

          {/* Gemini loading overlay */}
          {digitizing && (
            <div className="absolute inset-0 flex items-center justify-center"
              style={{ background: 'rgba(8,10,16,0.75)' }}>
              <div className="text-center">
                <div className="text-3xl mb-3 animate-pulse">🤖</div>
                <p className="text-sm font-medium" style={{ color: 'var(--t1)' }}>Gemini sedang menganalisis denah...</p>
                <p className="text-xs mt-1" style={{ color: 'var(--t3)' }}>Biasanya 5–15 detik</p>
              </div>
            </div>
          )}

          {saveError && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg text-[12px] font-medium flex items-center gap-2 max-w-lg"
              style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.4)', color: 'var(--red)', backdropFilter: 'blur(8px)' }}>
              {saveError}
              <button onClick={() => setSaveError(null)} className="ml-2 opacity-60 hover:opacity-100 flex-shrink-0">×</button>
            </div>
          )}

          {/* Detection result / error banner */}
          {(detectCount !== null || detectError) && !digitizing && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 max-w-lg"
              style={{
                background: detectError ? 'rgba(239,68,68,0.15)' : detectCount! > 0 ? 'rgba(16,185,129,0.15)' : 'rgba(245,158,11,0.15)',
                border: `1px solid ${detectError ? 'rgba(239,68,68,0.4)' : detectCount! > 0 ? 'rgba(16,185,129,0.4)' : 'rgba(245,158,11,0.4)'}`,
                color: detectError ? 'var(--red)' : detectCount! > 0 ? 'var(--green)' : 'var(--amber)',
                backdropFilter: 'blur(8px)',
                whiteSpace: 'nowrap',
              }}>
              {detectError
                ? `✕ Error: ${detectError}`
                : detectCount! > 0
                  ? `✓ Gemini mendeteksi ${detectCount} unit — periksa & sesuaikan, lalu simpan`
                  : '⚠ Tidak ada unit terdeteksi — lihat terminal untuk detail, atau gambar manual'}
              <button onClick={() => { setDetectCount(null); setDetectError(null) }}
                className="ml-2 opacity-60 hover:opacity-100 flex-shrink-0">×</button>
            </div>
          )}
        </div>

        {/* Right config panel */}
        <div className="w-full md:w-[280px] h-[38%] md:h-auto flex flex-col flex-shrink-0 overflow-hidden order-3 md:order-none"
          style={{ background: 'var(--bg-1)', borderLeft: '1px solid var(--border)', borderTop: '1px solid var(--border)' }}>

          {/* Config tabs */}
          <div className="flex border-b flex-shrink-0 overflow-x-auto" style={{ borderColor: 'var(--border)' }}>
            {([
              { key: 'type', label: 'Tipe' },
              { key: 'urgency', label: 'Urgensi' },
              { key: 'subcontractor', label: 'Subkon' },
              { key: 'spk', label: 'SPK' },
              { key: 'supervisor', label: 'Pengawas' },
            ] as { key: ConfigTab; label: string }[]).map(tab => (
              <button key={tab.key} onClick={() => setConfigTab(tab.key)}
                className="flex-1 py-2.5 text-[11px] font-medium whitespace-nowrap transition-colors"
                style={{
                  color: configTab === tab.key ? 'var(--accent-2)' : 'var(--t3)',
                  borderBottom: configTab === tab.key ? '2px solid var(--brand)' : '2px solid transparent',
                }}>
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4">

            {/* Selected unit info */}
            {selected && (
              <div className="mb-4 pb-4" style={{ borderBottom: '1px solid var(--border)' }}>
                <p className="text-[10px] font-semibold tracking-widest uppercase mb-2" style={{ color: 'var(--t3)' }}>
                  Unit Dipilih
                </p>
                <div className="flex gap-2 mb-2">
                  <input value={unitCode}
                    onChange={e => setUnitCode(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''))}
                    onBlur={() => unitCode && updateSelected({ unit_code: unitCode })}
                    onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }}
                    placeholder="Kode"
                    className="flex-1 px-2 py-1.5 rounded text-[12px] font-mono outline-none"
                    style={{ background: 'var(--bg-2)', border: '1px solid var(--border-md)', color: 'var(--t1)' }} />
                  <input value={unitLabel}
                    onChange={e => setUnitLabel(e.target.value)}
                    onBlur={() => updateSelected({ label: unitLabel.trim() || undefined })}
                    onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }}
                    placeholder="Nama unit"
                    className="flex-1 px-2 py-1.5 rounded text-[12px] outline-none"
                    style={{ background: 'var(--bg-2)', border: '1px solid var(--border-md)', color: 'var(--t1)' }} />
                </div>
                <button onClick={() => { setUnits(p => p.filter(u => u.id !== selectedId)); setSelectedId(null) }}
                  className="w-full py-1.5 rounded text-[11px] font-medium"
                  style={{ background: 'rgba(239,68,68,0.08)', color: 'var(--red)', border: '1px solid rgba(239,68,68,0.2)' }}>
                  Hapus Unit
                </button>
              </div>
            )}

            {!selected && (
              <div className="mb-4 pb-4" style={{ borderBottom: '1px solid var(--border)' }}>
                <p className="text-[12px] text-center pb-3" style={{ color: 'var(--t3)' }}>
                  Pilih unit di kanvas atau daftar untuk mengkonfigurasi
                </p>
                {units.length > 0 && (
                  <>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-[10px] font-semibold tracking-widest uppercase" style={{ color: 'var(--t3)' }}>
                        Daftar Unit
                      </p>
                      <span className="text-[10px]" style={{ color: 'var(--t3)' }}>
                        {units.filter(u => u.label).length}/{units.length} bernama
                      </span>
                    </div>
                    <input value={unitQuery} onChange={e => setUnitQuery(e.target.value)}
                      placeholder="Cari kode atau nama…"
                      className="w-full mb-2 px-2 py-1.5 rounded text-[12px] outline-none"
                      style={{ background: 'var(--bg-2)', border: '1px solid var(--border-md)', color: 'var(--t1)' }} />
                    <div className="max-h-64 overflow-y-auto rounded" style={{ border: '1px solid var(--border)' }}>
                      {units
                        .filter(u => {
                          const q = unitQuery.trim().toLowerCase()
                          return !q || u.unit_code.toLowerCase().includes(q) || (u.label ?? '').toLowerCase().includes(q)
                        })
                        .map(u => (
                          <button key={u.id} onClick={() => setSelectedId(u.id)}
                            className="w-full flex items-center gap-2 px-2.5 py-1.5 text-left hover:bg-white/[0.04]"
                            style={{ borderBottom: '1px solid var(--border)' }}>
                            <span className="text-[11px] font-mono font-semibold" style={{ color: 'var(--t1)' }}>{u.unit_code}</span>
                            <span className="flex-1 truncate text-[11px]" style={{ color: u.label ? 'var(--t2)' : 'var(--t3)' }}>
                              {u.label ?? 'tanpa nama'}
                            </span>
                          </button>
                        ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Tab: Tipe */}
            {configTab === 'type' && selected && (
              <div className="grid grid-cols-2 gap-2">
                {UNIT_TYPES.map(ut => (
                  <button key={ut.value} onClick={() => updateSelected({ unit_type: ut.value })}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-[11px] text-left"
                    style={{
                      background: selected.unit_type === ut.value ? 'var(--accent-sub)' : 'var(--bg-2)',
                      border: selected.unit_type === ut.value ? '1px solid rgba(124,58,237,0.4)' : '1px solid var(--border)',
                      color: selected.unit_type === ut.value ? 'var(--accent-2)' : 'var(--t2)',
                    }}>
                    <span>{ut.icon}</span><span>{ut.label}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Tab: Urgensi */}
            {configTab === 'urgency' && selected && (
              <div className="space-y-2">
                {URGENCY_OPTIONS.map(opt => (
                  <button key={opt.value} onClick={() => updateSelected({ urgency: opt.value as 'normal' | 'high' | 'critical' })}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium"
                    style={{
                      background: selected.urgency === opt.value ? 'var(--bg-3)' : 'var(--bg-2)',
                      border: `1px solid ${selected.urgency === opt.value ? opt.color : 'var(--border)'}`,
                      color: selected.urgency === opt.value ? opt.color : 'var(--t2)',
                    }}>
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: opt.color }} />
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {/* Tab: Subkontraktor */}
            {configTab === 'subcontractor' && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input value={subName} onChange={e => setSubName(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && addSub()}
                    placeholder="Nama subkon..."
                    className="flex-1 px-2.5 py-1.5 rounded text-[12px] outline-none"
                    style={{ background: 'var(--bg-2)', border: '1px solid var(--border-md)', color: 'var(--t1)' }} />
                  <button onClick={addSub}
                    className="px-3 py-1.5 rounded text-[12px] font-semibold text-white"
                    style={{ background: 'var(--brand)' }}>+</button>
                </div>
                {assignError && <p className="text-[11px]" style={{ color: 'var(--red)' }}>{assignError}</p>}
                {assignables.subcontractors.map(sc => {
                  const on = selected?.subcontractor_id === sc.id
                  return (
                    <button key={sc.id} disabled={!selected}
                      onClick={() => updateSelected({ subcontractor_id: on ? null : sc.id, subcontractor_color: on ? undefined : sc.color_hex })}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[12px] disabled:opacity-50"
                      style={{
                        background: on ? 'var(--bg-3)' : 'var(--bg-2)',
                        border: `1px solid ${on ? sc.color_hex : 'var(--border)'}`,
                        color: 'var(--t1)',
                      }}>
                      <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: sc.color_hex }} />
                      {sc.name}
                    </button>
                  )
                })}
                {assignables.subcontractors.length === 0 ? (
                  <p className="text-[11px] text-center" style={{ color: 'var(--t3)' }}>
                    Tambahkan subkontraktor di atas
                  </p>
                ) : !selected && (
                  <p className="text-[11px] text-center" style={{ color: 'var(--t3)' }}>Pilih unit di kanvas, lalu pilih subkon</p>
                )}
              </div>
            )}

            {/* Tab: SPK */}
            {configTab === 'spk' && (
              <div className="space-y-2">
                {assignables.templates.map(t => {
                  const on = selected?.spk_template_id === t.id
                  const fits = !selected || t.applicable_unit_types.includes(selected.unit_type)
                  return (
                    <button key={t.id} disabled={!selected}
                      onClick={() => updateSelected({ spk_template_id: on ? null : t.id })}
                      className="w-full text-left px-3 py-2 rounded-lg text-[12px] disabled:opacity-50"
                      style={{
                        background: on ? 'var(--bg-3)' : 'var(--bg-2)',
                        border: `1px solid ${on ? 'var(--brand)' : 'var(--border)'}`,
                        color: 'var(--t1)',
                      }}>
                      <span className="block font-medium">{t.name}</span>
                      <span className="block text-[10px]" style={{ color: fits ? 'var(--t3)' : 'var(--amber)' }}>
                        {t.total_stages} tahap · {t.total_subtasks} sub-tugas{fits ? '' : ' · tipe unit tidak cocok'}
                      </span>
                    </button>
                  )
                })}
                {!selected && <p className="text-[11px] text-center" style={{ color: 'var(--t3)' }}>Pilih unit di kanvas, lalu pilih template</p>}
                <p className="text-[10px]" style={{ color: 'var(--t3)' }}>
                  Unit tanpa pilihan otomatis memakai template global sesuai tipenya saat disimpan.
                </p>
                <Link href="/spk"
                  className="block w-full text-center py-2 rounded-lg text-[12px] font-medium"
                  style={{ background: 'var(--accent-sub)', color: 'var(--accent-2)', border: '1px solid rgba(124,58,237,0.3)' }}>
                  Kelola Template SPK →
                </Link>
              </div>
            )}

            {/* Tab: Pengawas */}
            {configTab === 'supervisor' && (
              <div className="space-y-2">
                {assignables.pengawas.map(pg => {
                  const on = selected?.supervisor_id === pg.id
                  return (
                    <button key={pg.id} disabled={!selected}
                      onClick={() => updateSelected({ supervisor_id: on ? null : pg.id })}
                      className="w-full text-left px-3 py-2 rounded-lg text-[12px] disabled:opacity-50"
                      style={{
                        background: on ? 'var(--bg-3)' : 'var(--bg-2)',
                        border: `1px ${on ? 'solid' : 'dotted'} ${on ? 'var(--brand)' : 'var(--border-md)'}`,
                        color: 'var(--t1)',
                      }}>
                      {pg.full_name}
                    </button>
                  )
                })}
                {assignables.pengawas.length === 0 && (
                  <p className="text-[11px] text-center" style={{ color: 'var(--t3)' }}>
                    Belum ada pengguna dengan peran Pengawas di organisasi ini.
                  </p>
                )}
                {assignables.pengawas.length > 0 && !selected && (
                  <p className="text-[11px] text-center" style={{ color: 'var(--t3)' }}>Pilih unit di kanvas, lalu pilih pengawas</p>
                )}
                <p className="text-[10px]" style={{ color: 'var(--t3)' }}>Penugasan disimpan saat menekan Simpan.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/** "A-07" -> next unused "A-08" (keeps the prefix and zero padding). */
function nextCode(code: string, units: CanvasUnit[]) {
  const m = code.match(/^(.*?)(\d+)$/)
  const used = new Set(units.map(u => u.unit_code))
  if (!m) { let i = 2; while (used.has(`${code}-${i}`)) i++; return `${code}-${i}` }
  let n = parseInt(m[2], 10) + 1
  const pad = m[2].length
  while (used.has(`${m[1]}${String(n).padStart(pad, '0')}`)) n++
  return `${m[1]}${String(n).padStart(pad, '0')}`
}
