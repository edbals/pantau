'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { Clock, Wrench, CheckCircle2, Hourglass, MapPin, ChevronRight, ClipboardList } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Assignment {
  unit_id: string; unit_code: string; unit_type: string;
  project_name: string; project_id: string; urgency: string;
  status: string; progress_pct: number;
}

type UnitStatus = 'not_started' | 'in_progress' | 'pending_review' | 'completed'

const STATUS_META: Record<UnitStatus, { label: string; color: string; bg: string; icon: React.ElementType }> = {
  not_started:    { label: 'Belum Mulai',     color: 'text-slate-400',   bg: 'bg-slate-800',   icon: Clock },
  in_progress:    { label: 'Dikerjakan',      color: 'text-blue-400',    bg: 'bg-blue-950',    icon: Wrench },
  pending_review: { label: 'Menunggu Review', color: 'text-amber-400',   bg: 'bg-amber-950',   icon: Hourglass },
  completed:      { label: 'Selesai',         color: 'text-emerald-400', bg: 'bg-emerald-950', icon: CheckCircle2 },
}

const FILTERS: { key: UnitStatus | 'all'; label: string }[] = [
  { key: 'all', label: 'Semua' },
  { key: 'in_progress', label: 'Dikerjakan' },
  { key: 'not_started', label: 'Belum Mulai' },
  { key: 'pending_review', label: 'Review' },
  { key: 'completed', label: 'Selesai' },
]

export default function LapanganPage() {
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<UnitStatus | 'all'>('all')

  useEffect(() => {
    fetch('/api/v1/lapangan/units')
      .then(r => r.json())
      .then(j => { setAssignments(j.data ?? []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const active = assignments.filter(a => a.status !== 'completed').length
  const pending = assignments.filter(a => a.status === 'pending_review').length
  const urgent = assignments.filter(a => a.urgency !== 'normal' && a.status !== 'completed').length
  const shown = filter === 'all' ? assignments : assignments.filter(a => a.status === filter)

  return (
    <div className="mx-auto flex h-full max-w-2xl flex-col">
      {/* Summary card */}
      <div className="border-b border-white/[0.07] bg-white/[0.02] px-5 py-4">
        <p className="text-[14px] font-bold text-slate-100">Unit Saya</p>
        <p className="text-[11px] text-slate-500">Unit yang ditugaskan kepada Anda</p>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {[
            { label: 'Unit aktif', value: active, warn: false },
            { label: 'Menunggu review', value: pending, warn: false },
            { label: 'Prioritas', value: urgent, warn: urgent > 0 },
          ].map(s => (
            <div key={s.label} className="rounded-lg border border-white/[0.06] bg-white/[0.04] px-3 py-2 text-center">
              <p className={cn('text-xl font-bold', s.warn ? 'text-amber-400' : 'text-slate-100')}>{s.value}</p>
              <p className="text-[11px] text-slate-600">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Filter pills */}
      <div className="flex gap-1.5 overflow-x-auto border-b border-white/[0.07] px-4 py-2.5">
        {FILTERS.map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={cn(
              'shrink-0 rounded px-2.5 py-1 text-[11px] font-semibold transition-colors',
              filter === f.key ? 'bg-primary/20 text-primary' : 'bg-white/[0.05] text-slate-500 hover:text-slate-300',
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Units */}
      <div className="flex-1 space-y-2 p-3">
        {loading ? (
          <div className="py-12 text-center text-[12px] text-slate-600">Memuat…</div>
        ) : assignments.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-white/[0.08] px-6 py-12 text-center">
            <ClipboardList className="size-8 text-slate-700" />
            <p className="text-[13px] font-semibold text-slate-300">Belum ada penugasan</p>
            <p className="text-[11px] text-slate-600">Koordinator akan menugaskan unit kepada Anda</p>
          </div>
        ) : shown.length === 0 ? (
          <p className="py-10 text-center text-[12px] text-slate-600">Tidak ada unit dengan status ini</p>
        ) : (
          <AnimatePresence mode="popLayout">
            {shown.map(a => {
              const meta = STATUS_META[a.status as UnitStatus] ?? STATUS_META.not_started
              const Icon = meta.icon
              const border = a.urgency === 'critical' ? 'border-l-red-500' : a.urgency === 'high' ? 'border-l-amber-500' : 'border-l-slate-700'
              return (
                <motion.div key={a.unit_id} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <Link
                    href={`/lapangan/unit/${a.unit_id}`}
                    className={cn(
                      'group block rounded-lg border border-l-2 border-white/[0.07] bg-white/[0.03] p-4 transition-colors hover:bg-white/[0.06] active:scale-[0.99]',
                      border,
                      a.status === 'completed' && 'opacity-60',
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-bold text-slate-100">{a.unit_code}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                          <span className="flex items-center gap-1"><MapPin className="size-2.5" />{a.project_name}</span>
                          <span className="text-slate-700">·</span>
                          <span className="capitalize">{a.unit_type.replace('_', ' ')}</span>
                          {a.urgency !== 'normal' && (
                            <>
                              <span className="text-slate-700">·</span>
                              <span className={cn('font-semibold', a.urgency === 'critical' ? 'text-red-400' : 'text-amber-400')}>
                                {a.urgency === 'critical' ? 'Kritis' : 'Tinggi'}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className={cn('flex shrink-0 items-center gap-1 rounded-md px-2 py-1', meta.bg)}>
                        <Icon className={cn('size-3', meta.color)} />
                        <span className={cn('text-[11px] font-semibold', meta.color)}>{meta.label}</span>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/[0.08]">
                        <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${a.progress_pct}%` }} />
                      </div>
                      <span className="text-[11px] text-slate-500">{Math.round(a.progress_pct)}%</span>
                      <ChevronRight className="size-3.5 text-slate-700 transition-colors group-hover:text-slate-400" />
                    </div>
                  </Link>
                </motion.div>
              )
            })}
          </AnimatePresence>
        )}
      </div>
    </div>
  )
}
