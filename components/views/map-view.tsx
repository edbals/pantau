"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { ZoomIn, ZoomOut, Layers, X, AlertTriangle, Users, CheckCircle2, Compass } from "lucide-react"
import { cn } from "@/lib/utils"

interface Zone {
  id: string
  label: string
  x: number
  y: number
  w: number
  h: number
  progress: number
  team: number
  issues: number
  status: "on-track" | "at-risk" | "delayed"
  workers: { name: string; initials: string }[]
}

const ZONES: Zone[] = [
  { id: "za", label: "Zona A\nFondasi",     x: 6,  y: 10, w: 28, h: 35, progress: 88, team: 14, issues: 1, status: "on-track", workers: [{ name: "Agus P.",   initials: "AP" }, { name: "Hendra M.", initials: "HM" }, { name: "Rudi S.", initials: "RS" }] },
  { id: "zb", label: "Zona B\nStruktur",    x: 38, y: 10, w: 28, h: 35, progress: 61, team: 18, issues: 2, status: "at-risk",  workers: [{ name: "Rini W.",   initials: "RW" }, { name: "Dedi K.",   initials: "DK" }] },
  { id: "zc", label: "Zona C\nMEP",         x: 6,  y: 50, w: 28, h: 30, progress: 42, team: 9,  issues: 1, status: "at-risk",  workers: [{ name: "Siti R.",   initials: "SR" }] },
  { id: "zd", label: "Zona D\nFinishing",   x: 38, y: 50, w: 28, h: 30, progress: 15, team: 6,  issues: 0, status: "delayed",  workers: [{ name: "Budi S.",   initials: "BS" }] },
  { id: "ze", label: "Zona E\nLandscaping", x: 70, y: 10, w: 24, h: 70, progress: 5,  team: 3,  issues: 0, status: "on-track", workers: [{ name: "Eko P.",    initials: "EP" }] },
]

const STATUS_FILL: Record<string, string>   = { "on-track": "rgba(16,185,129,0.10)", "at-risk": "rgba(245,158,11,0.12)", "delayed": "rgba(239,68,68,0.12)" }
const STATUS_STROKE: Record<string, string> = { "on-track": "rgba(16,185,129,0.5)",  "at-risk": "rgba(245,158,11,0.5)",  "delayed": "rgba(239,68,68,0.5)"  }
const STATUS_LABEL: Record<string, string>  = { "on-track": "Lancar", "at-risk": "Perlu Perhatian", "delayed": "Terlambat" }
const STATUS_TEXT: Record<string, string>   = { "on-track": "text-emerald-400", "at-risk": "text-amber-400", "delayed": "text-red-400" }

function ZoneCard({ zone, onClose }: { zone: Zone; onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
      className="absolute right-4 top-4 w-64 overflow-hidden rounded-xl border border-white/[0.1] bg-[oklch(0.16_0.015_295)]/95 shadow-2xl backdrop-blur-md"
    >
      <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
        <div>
          <p className="text-sm font-bold text-white/90">{zone.label.replace("\n", " — ")}</p>
          <p className={cn("text-xs", STATUS_TEXT[zone.status])}>{STATUS_LABEL[zone.status]}</p>
        </div>
        <button onClick={onClose} className="rounded p-1 text-white/30 hover:bg-white/[0.08] hover:text-white/70">
          <X className="size-4" />
        </button>
      </div>
      <div className="p-4 space-y-4">
        {/* Progress */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="text-white/40">Progress</span>
            <span className="font-semibold text-white/80">{zone.progress}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${zone.progress}%` }}
            />
          </div>
        </div>
        {/* Stats */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { icon: Users,         val: zone.team,   label: "Tim"    },
            { icon: AlertTriangle, val: zone.issues, label: "Issues" },
            { icon: CheckCircle2,  val: `${zone.progress}%`, label: "Selesai" },
          ].map(({ icon: Icon, val, label }) => (
            <div key={label} className="rounded-lg border border-white/[0.06] bg-white/[0.03] px-2 py-2 text-center">
              <Icon className="mx-auto size-3.5 text-white/30" />
              <p className="mt-1 text-sm font-bold text-white/80">{val}</p>
              <p className="text-[10px] text-white/30">{label}</p>
            </div>
          ))}
        </div>
        {/* Workers */}
        <div>
          <p className="mb-2 text-xs text-white/30">Tim di zona ini</p>
          <div className="space-y-1.5">
            {zone.workers.map(w => (
              <div key={w.name} className="flex items-center gap-2">
                <div className="flex size-6 items-center justify-center rounded-full text-[10px] font-bold" style={{ background: "oklch(0.34 0.08 290)", color: "oklch(0.93 0.04 290)" }}>
                  {w.initials}
                </div>
                <span className="text-xs text-white/60">{w.name}</span>
              </div>
            ))}
            {zone.team > zone.workers.length && (
              <p className="text-[11px] text-white/25">+{zone.team - zone.workers.length} lainnya</p>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export default function MapView({ projectId }: { projectId: string }) {
  const [selected, setSelected] = useState<Zone | null>(null)
  const [showLegend, setShowLegend] = useState(true)

  return (
    <div className="relative h-full w-full overflow-hidden bg-[oklch(0.12_0.01_270)]">

      {/* Topo grid background */}
      <svg className="absolute inset-0 h-full w-full opacity-[0.04]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="white" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
      </svg>

      {/* Map canvas */}
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        {ZONES.map(z => (
          <g key={z.id} onClick={() => setSelected(s => s?.id === z.id ? null : z)} style={{ cursor: "pointer" }}>
            <rect
              x={z.x} y={z.y} width={z.w} height={z.h}
              fill={STATUS_FILL[z.status]}
              stroke={selected?.id === z.id ? "rgba(157,0,255,0.8)" : STATUS_STROKE[z.status]}
              strokeWidth={selected?.id === z.id ? "0.6" : "0.4"}
              rx="0.8"
            />
            {/* Progress fill overlay */}
            <rect
              x={z.x} y={z.y + z.h * (1 - z.progress / 100)}
              width={z.w} height={z.h * (z.progress / 100)}
              fill="rgba(157,0,255,0.08)"
              rx="0.8"
            />
          </g>
        ))}
      </svg>

      {/* Zone labels — absolute positioned */}
      {ZONES.map(z => {
        // Convert SVG 0-100 viewBox to percentage positions
        const cx = z.x + z.w / 2
        const cy = z.y + z.h / 2
        return (
          <button
            key={z.id}
            onClick={() => setSelected(s => s?.id === z.id ? null : z)}
            className="absolute -translate-x-1/2 -translate-y-1/2 text-center"
            style={{ left: `${cx}%`, top: `${cy}%` }}
          >
            <p className="whitespace-pre text-[11px] font-semibold leading-tight text-white/60">
              {z.label}
            </p>
            <div className="mt-1 flex items-center justify-center gap-1">
              <div className="h-1 w-12 overflow-hidden rounded-full bg-white/[0.12]">
                <div className="h-full rounded-full bg-primary/70" style={{ width: `${z.progress}%` }} />
              </div>
            </div>
            {z.issues > 0 && (
              <span className="mt-1 inline-flex items-center gap-0.5 rounded-full bg-red-500/20 px-1.5 py-0.5 text-[10px] font-medium text-red-400">
                <AlertTriangle className="size-2.5" />
                {z.issues}
              </span>
            )}
          </button>
        )
      })}

      {/* Toolbar */}
      <div className="absolute left-4 top-4 flex flex-col gap-1">
        {[ZoomIn, ZoomOut, Compass].map((Icon, i) => (
          <button key={i} className="flex size-8 items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.06] text-white/50 backdrop-blur transition-colors hover:bg-white/[0.12] hover:text-white/80">
            <Icon className="size-4" />
          </button>
        ))}
        <button
          onClick={() => setShowLegend(l => !l)}
          className={cn("flex size-8 items-center justify-center rounded-lg border border-white/[0.1] backdrop-blur transition-colors hover:text-white/80",
            showLegend ? "bg-primary/20 text-primary border-primary/30" : "bg-white/[0.06] text-white/50 hover:bg-white/[0.12]")}
        >
          <Layers className="size-4" />
        </button>
      </div>

      {/* Legend */}
      <AnimatePresence>
        {showLegend && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.15 }}
            className="absolute bottom-4 left-4 rounded-xl border border-white/[0.08] bg-[oklch(0.16_0.015_295)]/90 px-4 py-3 backdrop-blur"
          >
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-white/30">Status Zona</p>
            <div className="space-y-1.5">
              {(["on-track", "at-risk", "delayed"] as const).map(s => (
                <div key={s} className="flex items-center gap-2 text-xs">
                  <span className="size-2 rounded-sm" style={{ background: STATUS_STROKE[s] }} />
                  <span className="text-white/50">{STATUS_LABEL[s]}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Detail card */}
      <AnimatePresence>
        {selected && <ZoneCard zone={selected} onClose={() => setSelected(null)} />}
      </AnimatePresence>
    </div>
  )
}
