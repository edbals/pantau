"use client"

import { useState } from "react"
import { motion, AnimatePresence, type Variants } from "framer-motion"
import { AlertTriangle, CheckCircle2, Clock, MapPin, User, Plus, X, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

type Priority = "critical" | "high" | "medium" | "low"
type Status   = "open" | "in-progress" | "resolved"

interface Issue {
  id: string
  title: string
  zone: string
  priority: Priority
  status: Status
  assignee: string
  initials: string
  opened: string
  description: string
}

const ISSUES: Issue[] = [
  { id: "ISS-041", title: "Retakan kolom C-12 pasca pengecoran", zone: "Zona A — Fondasi", priority: "critical", status: "open",        assignee: "Bambang S.", initials: "BS", opened: "2 jam lalu",   description: "Retakan longitudinal ~4mm ditemukan di kolom C-12 setelah pembongkaran bekisting. Perlu evaluasi struktural sebelum melanjutkan." },
  { id: "ISS-040", title: "Bekisting kolom B-07 tidak rata",     zone: "Zona B — Struktur", priority: "high",    status: "in-progress", assignee: "Agus P.",    initials: "AP", opened: "5 jam lalu",   description: "Penyimpangan >5mm dari level. Tim sudah diperintahkan untuk perbaikan sebelum pengecoran besok pagi." },
  { id: "ISS-039", title: "Kebocoran pipa air lantai 3",         zone: "Zona C — MEP",     priority: "high",    status: "in-progress", assignee: "Rini W.",    initials: "RW", opened: "1 hari lalu",  description: "Kebocoran ditemukan di sambungan pipa air bersih lantai 3. Aliran air sementara dihentikan." },
  { id: "ISS-038", title: "Material besi tulang tidak sesuai",   zone: "Zona B — Struktur", priority: "medium",  status: "open",        assignee: "Dedi K.",    initials: "DK", opened: "1 hari lalu",  description: "Diameter besi yang dikirim 10mm, spek meminta 12mm. Sudah dikomunikasikan ke supplier." },
  { id: "ISS-037", title: "Akses crane terhalang material",      zone: "Zona A — Fondasi", priority: "medium",  status: "resolved",    assignee: "Hendra M.",  initials: "HM", opened: "2 hari lalu",  description: "Tumpukan material menghalangi radius swing crane. Material dipindah, akses sudah clear." },
  { id: "ISS-036", title: "Kekurangan APD untuk tim malam",      zone: "Zona D — Finishing", priority: "low",   status: "resolved",    assignee: "Siti R.",    initials: "SR", opened: "3 hari lalu",  description: "Stok helm dan rompi untuk shift malam kurang. Sudah diorder, tiba esok hari." },
]

const PRIORITY_CONFIG: Record<Priority, { label: string; color: string; dot: string }> = {
  critical: { label: "Kritis",   color: "bg-red-500/15 text-red-400 border-red-500/20",    dot: "bg-red-500"    },
  high:     { label: "Tinggi",   color: "bg-orange-500/15 text-orange-400 border-orange-500/20", dot: "bg-orange-400" },
  medium:   { label: "Sedang",   color: "bg-amber-500/15 text-amber-400 border-amber-500/20",    dot: "bg-amber-400"  },
  low:      { label: "Rendah",   color: "bg-white/[0.06] text-white/40 border-white/[0.08]",     dot: "bg-white/30"   },
}

const STATUS_CONFIG: Record<Status, { label: string; icon: React.ElementType; color: string }> = {
  "open":        { label: "Terbuka",      icon: AlertTriangle, color: "text-red-400"     },
  "in-progress": { label: "Ditangani",    icon: Clock,         color: "text-amber-400"   },
  "resolved":    { label: "Selesai",      icon: CheckCircle2,  color: "text-emerald-400" },
}

const FILTERS: { key: Status | "all"; label: string }[] = [
  { key: "all",         label: "Semua"     },
  { key: "open",        label: "Terbuka"   },
  { key: "in-progress", label: "Ditangani" },
  { key: "resolved",    label: "Selesai"   },
]

const rowVariant: Variants = {
  hidden: { opacity: 0, x: -6 },
  show:   { opacity: 1, x: 0, transition: { duration: 0.2, ease: [0.4, 0, 0.2, 1] } },
}

function IssueDetail({ issue, onClose }: { issue: Issue; onClose: () => void }) {
  const p = PRIORITY_CONFIG[issue.priority]
  const s = STATUS_CONFIG[issue.status]
  const StatusIcon = s.icon
  return (
    <motion.div
      initial={{ x: 24, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 24, opacity: 0 }}
      transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
      className="flex h-full w-80 shrink-0 flex-col border-l border-white/[0.07] bg-white/[0.02]"
    >
      <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
        <span className="text-xs font-semibold text-white/40">{issue.id}</span>
        <button onClick={onClose} className="rounded p-1 text-white/30 hover:bg-white/[0.06] hover:text-white/60">
          <X className="size-4" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div>
          <h2 className="text-base font-bold leading-snug text-white/90">{issue.title}</h2>
          <p className="mt-1 text-xs text-white/40">{issue.opened}</p>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-sm">
            <span className="w-20 shrink-0 text-xs text-white/30">Prioritas</span>
            <span className={cn("flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium", p.color)}>
              <span className={cn("size-1.5 rounded-full", p.dot)} />
              {p.label}
            </span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="w-20 shrink-0 text-xs text-white/30">Status</span>
            <span className={cn("flex items-center gap-1.5 text-xs font-medium", s.color)}>
              <StatusIcon className="size-3.5" />
              {s.label}
            </span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="w-20 shrink-0 text-xs text-white/30">Zona</span>
            <span className="flex items-center gap-1 text-xs text-white/60">
              <MapPin className="size-3" />
              {issue.zone}
            </span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="w-20 shrink-0 text-xs text-white/30">Penanggung</span>
            <span className="flex items-center gap-1.5 text-xs text-white/60">
              <div className="flex size-5 items-center justify-center rounded-full text-[11px] font-bold" style={{ background: "oklch(0.34 0.08 290)", color: "oklch(0.93 0.04 290)" }}>
                {issue.initials}
              </div>
              {issue.assignee}
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-white/[0.06] bg-white/[0.03] p-3">
          <p className="text-sm leading-relaxed text-white/60">{issue.description}</p>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-white/30">Ubah Status</p>
          <div className="flex flex-col gap-1">
            {(["open", "in-progress", "resolved"] as Status[]).map(st => {
              const cfg = STATUS_CONFIG[st]
              const Icon = cfg.icon
              const active = issue.status === st
              return (
                <button key={st} className={cn("flex items-center gap-2 rounded-md px-3 py-2 text-left text-xs transition-colors", active ? "bg-white/[0.08] text-white/80" : "text-white/30 hover:bg-white/[0.05] hover:text-white/60")}>
                  <Icon className={cn("size-3.5", active ? cfg.color : "text-white/20")} />
                  {cfg.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>
      <div className="border-t border-white/[0.07] p-4">
        <Button size="sm" className="w-full gap-1.5 text-xs">
          <CheckCircle2 className="size-3.5" />
          Tandai Selesai
        </Button>
      </div>
    </motion.div>
  )
}

export default function IssuesView({ projectId }: { projectId: string }) {
  const [filter, setFilter] = useState<Status | "all">("all")
  const [selected, setSelected] = useState<Issue | null>(ISSUES[0])

  const visible = filter === "all" ? ISSUES : ISSUES.filter(i => i.status === filter)

  const counts = {
    open:        ISSUES.filter(i => i.status === "open").length,
    "in-progress": ISSUES.filter(i => i.status === "in-progress").length,
    resolved:    ISSUES.filter(i => i.status === "resolved").length,
  }

  return (
    <div className="flex h-full overflow-hidden">
      {/* List */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Filters */}
        <div className="flex items-center justify-between border-b border-white/[0.07] px-6 py-3">
          <div className="flex gap-1">
            {FILTERS.map(f => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  filter === f.key
                    ? "bg-white/[0.08] text-white/80"
                    : "text-white/40 hover:bg-white/[0.05] hover:text-white/60"
                )}
              >
                {f.label}
                {f.key !== "all" && (
                  <span className="rounded-full bg-white/[0.06] px-1.5 py-0.5 text-[11px] tabular-nums">
                    {counts[f.key as Status] ?? 0}
                  </span>
                )}
              </button>
            ))}
          </div>
          <Button size="sm" className="gap-1.5 text-xs">
            <Plus className="size-3.5" />
            Issue Baru
          </Button>
        </div>

        {/* Issue rows */}
        <div className="flex-1 overflow-y-auto">
          <motion.div
            className="divide-y divide-white/[0.05]"
            variants={{ show: { transition: { staggerChildren: 0.04 } } }}
            initial="hidden"
            animate="show"
            key={filter}
          >
            {visible.map(issue => {
              const p = PRIORITY_CONFIG[issue.priority]
              const s = STATUS_CONFIG[issue.status]
              const StatusIcon = s.icon
              const isSelected = selected?.id === issue.id
              return (
                <motion.button
                  key={issue.id}
                  variants={rowVariant}
                  onClick={() => setSelected(isSelected ? null : issue)}
                  className={cn(
                    "flex w-full items-start gap-4 px-6 py-3.5 text-left transition-colors hover:bg-white/[0.03]",
                    isSelected && "bg-white/[0.04]"
                  )}
                >
                  <span className={cn("mt-0.5 size-1.5 shrink-0 rounded-full", p.dot)} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-white/30">{issue.id}</span>
                      <span className={cn("flex items-center gap-1 text-[11px] font-medium", s.color)}>
                        <StatusIcon className="size-3" />
                        {s.label}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm font-medium text-white/80">{issue.title}</p>
                    <div className="mt-1 flex items-center gap-3 text-[11px] text-white/30">
                      <span className="flex items-center gap-1"><MapPin className="size-3" />{issue.zone}</span>
                      <span className="flex items-center gap-1"><User className="size-3" />{issue.assignee}</span>
                      <span>{issue.opened}</span>
                    </div>
                  </div>
                  <ChevronRight className={cn("mt-1 size-4 shrink-0 text-white/20 transition-transform", isSelected && "rotate-90 text-primary")} />
                </motion.button>
              )
            })}
          </motion.div>
        </div>
      </div>

      {/* Detail panel */}
      <AnimatePresence>
        {selected && <IssueDetail issue={selected} onClose={() => setSelected(null)} />}
      </AnimatePresence>
    </div>
  )
}
