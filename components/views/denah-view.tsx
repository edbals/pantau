"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { AlertTriangle, CheckCircle2, Clock, Image as ImageIcon, X, ChevronRight, User, MessageSquare, MapPin } from "lucide-react"
import { cn } from "@/lib/utils"

// ─── Types ────────────────────────────────────────────────────────────────────

type Stage = "foundation" | "structure" | "roofing" | "walls" | "mep" | "finishing" | "handover"
type IssueLevel = "critical" | "warning" | "info"

interface Issue {
  id: string
  x: number        // % of floor plan width
  y: number        // % of floor plan height
  room: string
  title: string
  detail: string
  level: IssueLevel
  supervisor: string
  date: string
  photo: boolean
}

interface Room {
  id: string
  label: string
  x: number; y: number; w: number; h: number   // grid units
  stage: Stage
  completion: number   // 0–100
  issues: Issue[]
}

interface Milestone {
  stage: Stage
  label: string
  target: string
  done: boolean
  photo?: string
  description: string
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const STAGE_ORDER: Stage[] = ["foundation", "structure", "roofing", "walls", "mep", "finishing", "handover"]

const STAGE_META: Record<Stage, { label: string; color: string; bg: string; border: string }> = {
  foundation: { label: "Pondasi",    color: "text-slate-400",   bg: "bg-slate-800",            border: "border-slate-700"  },
  structure:  { label: "Struktur",   color: "text-blue-400",    bg: "bg-blue-950",             border: "border-blue-800"   },
  roofing:    { label: "Atap",       color: "text-amber-400",   bg: "bg-amber-950",            border: "border-amber-800"  },
  walls:      { label: "Dinding",    color: "text-orange-400",  bg: "bg-orange-950",           border: "border-orange-800" },
  mep:        { label: "MEP",        color: "text-cyan-400",    bg: "bg-cyan-950",             border: "border-cyan-800"   },
  finishing:  { label: "Finishing",  color: "text-emerald-400", bg: "bg-emerald-950",          border: "border-emerald-800"},
  handover:   { label: "Serah Terima",color: "text-primary",   bg: "bg-primary/10",           border: "border-primary/30" },
}

const ISSUE_META: Record<IssueLevel, { color: string; bg: string; icon: React.ElementType }> = {
  critical: { color: "text-red-400",    bg: "bg-red-500",    icon: AlertTriangle  },
  warning:  { color: "text-amber-400",  bg: "bg-amber-500",  icon: Clock          },
  info:     { color: "text-blue-400",   bg: "bg-blue-500",   icon: MessageSquare  },
}

const ROOMS: Room[] = [
  {
    id: "garage",    label: "Garasi",         x: 0,  y: 0,  w: 4,  h: 3,
    stage: "finishing", completion: 90,
    issues: [{ id: "i1", x: 60, y: 40, room: "Garasi", title: "Retak pada lantai",        detail: "Retak hairline sepanjang 40cm di area tengah garasi. Perlu penambalan segera sebelum coating.",  level: "warning",  supervisor: "Rudi H.",   date: "10 Jun", photo: true  }],
  },
  {
    id: "livingroom", label: "Ruang Tamu",    x: 4,  y: 0,  w: 6,  h: 4,
    stage: "finishing", completion: 75,
    issues: [
      { id: "i2", x: 30, y: 55, room: "Ruang Tamu", title: "Cat belum rata",             detail: "Area 1.5m² di dekat jendela barat cat belum rata, tampak blotchy. Perlu pengecatan ulang lapis ke-2.", level: "info",     supervisor: "Andi P.",   date: "11 Jun", photo: true  },
      { id: "i3", x: 75, y: 25, room: "Ruang Tamu", title: "Instalasi AC bocor",         detail: "Tetesan kondensat dari unit indoor AC, jalur drainase tersumbat. CRITICAL — hentikan pekerjaan finishing di bawah unit.", level: "critical", supervisor: "Rudi H.", date: "12 Jun", photo: true  },
    ],
  },
  {
    id: "kitchen",   label: "Dapur",          x: 10, y: 0,  w: 4,  h: 4,
    stage: "mep",    completion: 55,
    issues: [{ id: "i4", x: 50, y: 70, room: "Dapur", title: "Pipa air panas belum terhubung", detail: "Sambungan pipa CPVC belum terpasang di bawah wastafel. Perlu selesai sebelum pasang kabinet.", level: "warning",  supervisor: "Sari W.",   date: "9 Jun",  photo: false }],
  },
  {
    id: "dining",    label: "Ruang Makan",    x: 4,  y: 4,  w: 6,  h: 3,
    stage: "walls",  completion: 40,
    issues: [],
  },
  {
    id: "bed1",      label: "Kamar Utama",    x: 0,  y: 3,  w: 4,  h: 5,
    stage: "mep",    completion: 60,
    issues: [{ id: "i5", x: 80, y: 30, room: "Kamar Utama", title: "Titik lampu geser",  detail: "Posisi titik lampu utama bergeser 30cm dari gambar kerja. Perlu konfirmasi arsitek sebelum plester.", level: "info",     supervisor: "Andi P.",   date: "11 Jun", photo: false }],
  },
  {
    id: "bed2",      label: "Kamar 2",        x: 0,  y: 8,  w: 4,  h: 4,
    stage: "structure", completion: 30,
    issues: [],
  },
  {
    id: "bathroom1", label: "KM Utama",       x: 10, y: 4,  w: 4,  h: 3,
    stage: "mep",    completion: 50,
    issues: [{ id: "i6", x: 45, y: 50, room: "KM Utama", title: "Kemiringan lantai kurang", detail: "Kemiringan lantai ke floor drain hanya 0.3%, minimum 0.5%. Air akan menggenang. Harus dibongkar dan diulang.", level: "critical", supervisor: "Sari W.", date: "12 Jun", photo: true }],
  },
  {
    id: "bathroom2", label: "KM 2",           x: 10, y: 7,  w: 4,  h: 3,
    stage: "walls",  completion: 35,
    issues: [],
  },
  {
    id: "corridor",  label: "Koridor",        x: 4,  y: 7,  w: 6,  h: 2,
    stage: "walls",  completion: 38,
    issues: [],
  },
  {
    id: "backyard",  label: "Teras Belakang", x: 4,  y: 9,  w: 10, h: 3,
    stage: "foundation", completion: 15,
    issues: [{ id: "i7", x: 25, y: 60, room: "Teras Belakang", title: "Sloof retak",     detail: "Retak pada sloof pondasi sepanjang 60cm. Perlu evaluasi struktural sebelum dilanjutkan.", level: "critical", supervisor: "Rudi H.", date: "8 Jun", photo: true }],
  },
]

const MILESTONES: Milestone[] = [
  { stage: "foundation", label: "Pondasi selesai",       target: "15 Apr 2024", done: true,  description: "Pile cap, sloof, dan urug pasir selesai dikerjakan. Dinyatakan lulus uji sondir." },
  { stage: "structure",  label: "Kolom & balok lantai 1",target: "5 Mei 2024",  done: true,  description: "Seluruh kolom dan balok lantai 1 selesai cor. Mutu beton K-300 terkonfirmasi." },
  { stage: "roofing",    label: "Kuda-kuda atap",        target: "20 Mei 2024", done: true,  description: "Rangka atap baja ringan terpasang. Genteng belum. Menunggu material." },
  { stage: "walls",      label: "Pasangan dinding",      target: "10 Jun 2024", done: false, description: "Pasangan bata merah lantai 1 sedang dikerjakan. Progress 38%." },
  { stage: "mep",        label: "Instalasi MEP rough-in", target: "25 Jun 2024", done: false, description: "Pipa air, kabel listrik, dan ducting AC rough-in berjalan bersamaan." },
  { stage: "finishing",  label: "Finishing & cat",       target: "20 Jul 2024", done: false, description: "Plester, acian, pengecatan, dan pemasangan keramik." },
  { stage: "handover",   label: "Serah terima unit",     target: "1 Agu 2024",  done: false, description: "Inspeksi final, pembersihan, dan serah terima dokumen kepada buyer." },
]

const GRID_COLS = 14
const GRID_ROWS = 12
const CELL = 100 / GRID_COLS   // % per column
const ROW  = 100 / GRID_ROWS

// ─── Sub-components ───────────────────────────────────────────────────────────

function IssuePin({ issue, onClick, selected }: { issue: Issue; onClick: () => void; selected: boolean }) {
  const meta = ISSUE_META[issue.level]
  return (
    <button
      onClick={(e) => { e.stopPropagation(); onClick() }}
      style={{ left: `${issue.x}%`, top: `${issue.y}%` }}
      className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
      aria-label={issue.title}
    >
      <motion.div
        animate={selected ? { scale: 1.3 } : { scale: 1 }}
        transition={{ type: "spring", bounce: 0.4, duration: 0.3 }}
        className={cn("relative flex size-5 items-center justify-center rounded-full", meta.bg)}
      >
        <span className="text-[11px] text-white font-bold">!</span>
        {issue.level === "critical" && (
          <span className={cn("absolute inset-0 animate-ping rounded-full opacity-60", meta.bg)} />
        )}
      </motion.div>
    </button>
  )
}

function RoomCell({ room, selected, onClick }: { room: Room; selected: boolean; onClick: () => void }) {
  const meta = STAGE_META[room.stage]
  const issueCount = room.issues.length
  const hasCritical = room.issues.some((i) => i.level === "critical")

  return (
    <button
      onClick={onClick}
      style={{
        left: `${room.x * CELL}%`,
        top:  `${room.y * ROW}%`,
        width: `${room.w * CELL}%`,
        height:`${room.h * ROW}%`,
      }}
      className={cn(
        "absolute border transition-all duration-200 rounded-sm group",
        meta.border,
        selected ? "border-primary/80 bg-primary/10 z-10" : cn(meta.bg, "hover:brightness-125"),
        hasCritical && !selected && "border-red-500/50"
      )}
      aria-label={room.label}
    >
      {/* Room label */}
      <div className="absolute inset-0 flex flex-col items-center justify-center p-1 gap-0.5">
        <span className={cn("text-[11px] font-semibold leading-tight text-center", selected ? "text-primary" : meta.color)}>
          {room.label}
        </span>
        {/* Progress bar */}
        <div className="w-full max-w-[60%] h-0.5 rounded-full bg-white/10">
          <div
            className={cn("h-full rounded-full transition-all", hasCritical ? "bg-red-500" : "bg-primary")}
            style={{ width: `${room.completion}%` }}
          />
        </div>
        <span className="text-[11px] text-white/30">{room.completion}%</span>
        {issueCount > 0 && (
          <span className={cn(
            "absolute top-1 right-1 flex size-3.5 items-center justify-center rounded-full text-[11px] font-bold text-white",
            hasCritical ? "bg-red-500" : "bg-amber-500"
          )}>
            {issueCount}
          </span>
        )}
      </div>
    </button>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function DenahView({ projectId }: { projectId?: string }) {
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null)
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null)
  const [activeStageFilter, setActiveStageFilter] = useState<Stage | "all">("all")
  const [tab, setTab] = useState<"denah" | "timeline">("denah")

  const allIssues = ROOMS.flatMap((r) => r.issues)
  const criticalCount = allIssues.filter((i) => i.level === "critical").length
  const filteredRooms = activeStageFilter === "all" ? ROOMS : ROOMS.filter((r) => r.stage === activeStageFilter)

  function selectRoom(room: Room) {
    if (selectedRoom?.id === room.id) { setSelectedRoom(null); setSelectedIssue(null) }
    else { setSelectedRoom(room); setSelectedIssue(null) }
  }

  const currentStageIndex = MILESTONES.filter((m) => m.done).length

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-[#0d0f14] md:flex-row md:overflow-hidden">

      {/* ── Left panel ─────────────────────────────── */}
      <div className="order-2 flex w-full shrink-0 flex-col border-t border-white/[0.07] md:order-none md:w-72 md:border-r md:border-t-0">

        {/* Tabs */}
        <div className="flex border-b border-white/[0.07]">
          {(["denah", "timeline"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                "flex-1 py-3 text-[12px] font-semibold transition-colors",
                tab === t ? "border-b-2 border-primary text-primary" : "text-slate-500 hover:text-slate-300"
              )}
            >
              {t === "denah" ? "Denah" : "Milestone"}
            </button>
          ))}
        </div>

        {tab === "denah" ? (
          <>
            {/* Stats */}
            <div className="grid grid-cols-3 gap-px border-b border-white/[0.07] bg-white/[0.04]">
              {[
                { label: "Total Ruang", value: ROOMS.length },
                { label: "Issues",      value: allIssues.length, warn: true },
                { label: "Kritis",      value: criticalCount,    crit: true },
              ].map((s) => (
                <div key={s.label} className="flex flex-col items-center justify-center py-3 bg-[#0d0f14]">
                  <span className={cn("text-xl font-bold", s.crit ? "text-red-400" : s.warn ? "text-amber-400" : "text-slate-100")}>
                    {s.value}
                  </span>
                  <span className="text-[11px] text-slate-600">{s.label}</span>
                </div>
              ))}
            </div>

            {/* Stage filter */}
            <div className="flex flex-wrap gap-1.5 border-b border-white/[0.07] p-3">
              <button
                onClick={() => setActiveStageFilter("all")}
                className={cn("rounded px-2 py-1 text-[11px] font-semibold transition-colors",
                  activeStageFilter === "all" ? "bg-primary/20 text-primary" : "bg-white/[0.05] text-slate-500 hover:text-slate-300")}
              >
                Semua
              </button>
              {STAGE_ORDER.map((s) => {
                const m = STAGE_META[s]
                return (
                  <button
                    key={s}
                    onClick={() => setActiveStageFilter(s)}
                    className={cn("rounded px-2 py-1 text-[11px] font-semibold transition-colors",
                      activeStageFilter === s ? cn(m.bg, m.color, "border", m.border) : "bg-white/[0.05] text-slate-500 hover:text-slate-300")}
                  >
                    {m.label}
                  </button>
                )
              })}
            </div>

            {/* Issue list */}
            <div className="flex-1 overflow-y-auto">
              {allIssues.length === 0 ? (
                <div className="flex h-full items-center justify-center">
                  <p className="text-sm text-slate-600">Tidak ada issues</p>
                </div>
              ) : (
                <div className="divide-y divide-white/[0.04]">
                  {allIssues.map((issue) => {
                    const meta = ISSUE_META[issue.level]
                    const Icon = meta.icon
                    return (
                      <button
                        key={issue.id}
                        onClick={() => {
                          const room = ROOMS.find((r) => r.issues.some((i) => i.id === issue.id))!
                          setSelectedRoom(room)
                          setSelectedIssue(issue)
                          setTab("denah")
                        }}
                        className={cn(
                          "w-full px-4 py-3 text-left transition-colors hover:bg-white/[0.04]",
                          selectedIssue?.id === issue.id && "bg-primary/10"
                        )}
                      >
                        <div className="flex items-start gap-2.5">
                          <div className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full", meta.bg)}>
                            <Icon className="size-2.5 text-white" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[12px] font-semibold text-slate-200 leading-snug">{issue.title}</p>
                            <p className="text-[11px] text-slate-500">{issue.room} · {issue.supervisor} · {issue.date}</p>
                            {issue.photo && (
                              <span className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-600">
                                <ImageIcon className="size-2.5" /> Foto terlampir
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </>
        ) : (
          /* Timeline */
          <div className="flex-1 overflow-y-auto p-4">
            <div className="relative">
              {/* Vertical line */}
              <div className="absolute left-3 top-0 bottom-0 w-px bg-white/[0.07]" />
              <div className="space-y-1">
                {MILESTONES.map((m, i) => {
                  const meta = STAGE_META[m.stage]
                  const isCurrent = i === currentStageIndex
                  return (
                    <div key={m.stage} className="relative pl-10">
                      {/* Node */}
                      <div className={cn(
                        "absolute left-1.5 top-3 flex size-4 -translate-x-1/2 items-center justify-center rounded-full border-2 transition-colors",
                        m.done
                          ? "border-primary bg-primary"
                          : isCurrent
                            ? "border-primary bg-[#0d0f14] animate-pulse"
                            : "border-white/10 bg-[#0d0f14]"
                      )}>
                        {m.done && <CheckCircle2 className="size-2.5 text-white" />}
                      </div>

                      <div className={cn(
                        "rounded-lg border p-3 mb-3 transition-colors",
                        m.done ? "border-white/[0.07] bg-white/[0.03]" : isCurrent ? "border-primary/30 bg-primary/5" : "border-white/[0.04] bg-transparent"
                      )}>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className={cn("text-[12px] font-semibold", m.done ? "text-slate-400" : isCurrent ? "text-slate-100" : "text-slate-600")}>
                              {m.label}
                            </p>
                            <p className={cn("text-[11px] mt-0.5", meta.color)}>{meta.label}</p>
                          </div>
                          <span className={cn(
                            "shrink-0 rounded px-1.5 py-0.5 text-[11px] font-semibold",
                            m.done ? "bg-emerald-900/50 text-emerald-400" : isCurrent ? "bg-primary/20 text-primary" : "bg-white/[0.05] text-slate-600"
                          )}>
                            {m.done ? "Selesai" : isCurrent ? "Berjalan" : "Mendatang"}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">{m.description}</p>
                        <p className="mt-1 text-[11px] text-slate-700">Target: {m.target}</p>
                        {m.photo && (
                          <div className="mt-2 flex h-16 w-full items-center justify-center rounded-md bg-white/[0.05] border border-white/[0.07]">
                            <ImageIcon className="size-4 text-slate-700" />
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Floor plan ──────────────────────────────── */}
      <div className="relative order-1 h-[440px] shrink-0 overflow-hidden md:order-none md:h-auto md:flex-1">
        <div className="absolute inset-0 p-3 md:p-6">
          {/* Header */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 md:mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-200">Denah Unit A-01</h2>
              <p className="text-xs text-slate-600">Tipe 60 · Lantai 1 · Klik ruangan untuk detail</p>
            </div>
            <div className="flex items-center gap-2">
              {STAGE_ORDER.slice(0, 4).map((s) => {
                const m = STAGE_META[s]
                return (
                  <div key={s} className="flex items-center gap-1">
                    <div className={cn("size-2 rounded-sm", m.bg, "border", m.border)} />
                    <span className="text-[11px] text-slate-600">{m.label}</span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Blueprint grid */}
          <div
            className="relative w-full rounded-lg border border-white/10 bg-[#0a0c10] overflow-hidden"
            style={{ aspectRatio: `${GRID_COLS} / ${GRID_ROWS}`, maxHeight: "calc(100% - 80px)" }}
          >
            {/* Grid lines */}
            {Array.from({ length: GRID_COLS + 1 }).map((_, i) => (
              <div key={`v${i}`} className="absolute top-0 bottom-0 border-l border-white/[0.03]"
                style={{ left: `${i * CELL}%` }} />
            ))}
            {Array.from({ length: GRID_ROWS + 1 }).map((_, i) => (
              <div key={`h${i}`} className="absolute left-0 right-0 border-t border-white/[0.03]"
                style={{ top: `${i * ROW}%` }} />
            ))}

            {/* Rooms */}
            {filteredRooms.map((room) => (
              <RoomCell
                key={room.id}
                room={room}
                selected={selectedRoom?.id === room.id}
                onClick={() => selectRoom(room)}
              />
            ))}

            {/* Issue pins — only for selected room or all when nothing selected */}
            {(selectedRoom ? selectedRoom.issues : allIssues).map((issue) => {
              const room = ROOMS.find((r) => r.issues.some((i) => i.id === issue.id))!
              // Offset by room position
              const absX = room.x * CELL + (issue.x / 100) * (room.w * CELL)
              const absY = room.y * ROW  + (issue.y / 100) * (room.h * ROW)
              return (
                <IssuePin
                  key={issue.id}
                  issue={{ ...issue, x: absX, y: absY }}
                  selected={selectedIssue?.id === issue.id}
                  onClick={() => setSelectedIssue(selectedIssue?.id === issue.id ? null : issue)}
                />
              )
            })}
          </div>
        </div>

        {/* ── Issue detail panel ───────────────────── */}
        <AnimatePresence>
          {selectedIssue && (
            <motion.div
              key={selectedIssue.id}
              initial={{ x: 32, opacity: 0 }}
              animate={{ x: 0,  opacity: 1 }}
              exit={{   x: 32, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
              className="absolute inset-x-3 bottom-3 z-10 max-h-[85%] overflow-y-auto md:inset-x-auto md:bottom-6 md:right-6 md:w-80 rounded-xl border border-white/[0.1] bg-[#13151c] shadow-2xl"
            >
              <div className="flex items-start justify-between border-b border-white/[0.07] p-4">
                <div>
                  <div className={cn("mb-1 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold",
                    selectedIssue.level === "critical" ? "bg-red-950 text-red-400"
                    : selectedIssue.level === "warning" ? "bg-amber-950 text-amber-400"
                    : "bg-blue-950 text-blue-400"
                  )}>
                    {selectedIssue.level === "critical" ? "Kritis" : selectedIssue.level === "warning" ? "Perhatian" : "Info"}
                  </div>
                  <h3 className="text-sm font-bold text-slate-100">{selectedIssue.title}</h3>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="size-3" /> {selectedIssue.room}
                  </p>
                </div>
                <button onClick={() => setSelectedIssue(null)} className="rounded p-1 text-slate-600 hover:bg-white/[0.06] hover:text-slate-300">
                  <X className="size-4" />
                </button>
              </div>

              <div className="p-4 space-y-3">
                <p className="text-[12px] leading-relaxed text-slate-400">{selectedIssue.detail}</p>

                {selectedIssue.photo && (
                  <div className="flex h-28 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.04]">
                    <div className="text-center">
                      <ImageIcon className="mx-auto size-5 text-slate-700" />
                      <p className="mt-1 text-[11px] text-slate-700">Foto lapangan terlampir</p>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-3 rounded-lg border border-white/[0.07] bg-white/[0.03] p-3">
                  <div className="flex size-8 items-center justify-center rounded-full bg-[oklch(0.34_0.09_280)] text-[11px] font-bold text-white">
                    {selectedIssue.supervisor.split(" ").map((n) => n[0]).join("")}
                  </div>
                  <div>
                    <p className="text-[12px] font-semibold text-slate-200">{selectedIssue.supervisor}</p>
                    <p className="text-[11px] text-slate-600">Supervisor · {selectedIssue.date}</p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-emerald-900/40 py-2 text-[12px] font-semibold text-emerald-400 hover:bg-emerald-900/60 transition-colors active:scale-95">
                    WA Supervisor
                  </button>
                  <button className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-primary/15 py-2 text-[12px] font-semibold text-primary hover:bg-primary/25 transition-colors active:scale-95">
                    Tandai Selesai
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Room detail panel ────────────────────── */}
        <AnimatePresence>
          {selectedRoom && !selectedIssue && (
            <motion.div
              key={selectedRoom.id}
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0,  opacity: 1 }}
              exit={{   y: 16, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
              className="absolute inset-x-3 bottom-3 z-10 max-h-[85%] overflow-y-auto md:inset-x-auto md:bottom-6 md:right-6 md:w-72 rounded-xl border border-white/[0.1] bg-[#13151c]"
            >
              <div className="flex items-center justify-between border-b border-white/[0.07] p-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-100">{selectedRoom.label}</h3>
                  <p className={cn("text-xs", STAGE_META[selectedRoom.stage].color)}>
                    {STAGE_META[selectedRoom.stage].label}
                  </p>
                </div>
                <button onClick={() => setSelectedRoom(null)} className="rounded p-1 text-slate-600 hover:bg-white/[0.06] hover:text-slate-300">
                  <X className="size-4" />
                </button>
              </div>
              <div className="p-4 space-y-3">
                <div>
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-slate-500">Progress</span>
                    <span className="font-semibold text-slate-200">{selectedRoom.completion}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/[0.07]">
                    <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${selectedRoom.completion}%` }} />
                  </div>
                </div>
                {selectedRoom.issues.length > 0 ? (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-slate-400">{selectedRoom.issues.length} issue aktif</p>
                    {selectedRoom.issues.map((issue) => {
                      const meta = ISSUE_META[issue.level]
                      return (
                        <button
                          key={issue.id}
                          onClick={() => setSelectedIssue(issue)}
                          className="flex w-full items-center gap-2 rounded-md border border-white/[0.07] bg-white/[0.03] px-3 py-2 text-left hover:bg-white/[0.06] transition-colors"
                        >
                          <div className={cn("flex size-4 shrink-0 items-center justify-center rounded-full", meta.bg)}>
                            <span className="text-[11px] text-white font-bold">!</span>
                          </div>
                          <span className="flex-1 text-[11px] text-slate-300">{issue.title}</span>
                          <ChevronRight className="size-3 text-slate-700" />
                        </button>
                      )
                    })}
                  </div>
                ) : (
                  <p className="flex items-center gap-1.5 text-[12px] text-slate-600">
                    <CheckCircle2 className="size-3.5 text-emerald-500" />
                    Tidak ada issue aktif
                  </p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
