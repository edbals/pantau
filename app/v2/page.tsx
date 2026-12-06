"use client"

import { useState, useCallback } from "react"
import Link from "next/link"
import { motion, AnimatePresence } from "framer-motion"
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BellRing,
  Check,
  ChevronRight,
  Clock,
  Layers,
  LayoutDashboard,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Phone,
  Pin,
  Send,
  TrendingUp,
  Users,
  X,
  Zap,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

// ─── Shared types ─────────────────────────────────────────────────────────────

type Phase = "foundation" | "framing" | "finishing" | "ready" | "blocked"
type Priority = "critical" | "high" | "medium" | "low"
type NavSection = "map" | "command" | "notifications"

interface Unit {
  id: string
  label: string
  x: number
  y: number
  w: number
  h: number
  phase: Phase
  progress: number
  subkon: string
  supervisor: string
  issues: number
}

interface Issue {
  id: string
  unitId: string
  title: string
  priority: Priority
  assignee: string
  createdAt: string
  pinX: number
  pinY: number
  room: string
  photo?: boolean
  resolved: boolean
}

interface Notif {
  id: string
  priority: Priority
  title: string
  body: string
  unitId: string
  subkon: string
  phone: string
  ts: string
  read: boolean
}

// ─── Static data ──────────────────────────────────────────────────────────────

const UNITS: Unit[] = [
  { id:"A-01", label:"A-01", x:4,   y:4,   w:60,  h:50,  phase:"ready",      progress:100, subkon:"Subkon Maju",    supervisor:"Rina",    issues:0 },
  { id:"A-02", label:"A-02", x:68,  y:4,   w:60,  h:50,  phase:"ready",      progress:100, subkon:"Subkon Maju",    supervisor:"Rina",    issues:0 },
  { id:"A-03", label:"A-03", x:132, y:4,   w:60,  h:50,  phase:"finishing",  progress:78,  subkon:"Subkon Cepat",   supervisor:"Dodi",    issues:1 },
  { id:"A-04", label:"A-04", x:196, y:4,   w:60,  h:50,  phase:"finishing",  progress:65,  subkon:"Subkon Cepat",   supervisor:"Dodi",    issues:2 },
  { id:"A-05", label:"A-05", x:260, y:4,   w:60,  h:50,  phase:"framing",    progress:42,  subkon:"Subkon Bangun",  supervisor:"Hendra",  issues:1 },
  { id:"A-06", label:"A-06", x:324, y:4,   w:60,  h:50,  phase:"framing",    progress:38,  subkon:"Subkon Bangun",  supervisor:"Hendra",  issues:0 },
  { id:"B-01", label:"B-01", x:4,   y:62,  w:60,  h:50,  phase:"finishing",  progress:71,  subkon:"Subkon Maju",    supervisor:"Rina",    issues:0 },
  { id:"B-02", label:"B-02", x:68,  y:62,  w:60,  h:50,  phase:"framing",    progress:55,  subkon:"Subkon Cepat",   supervisor:"Dodi",    issues:3 },
  { id:"B-03", label:"B-03", x:132, y:62,  w:60,  h:50,  phase:"blocked",    progress:30,  subkon:"Subkon Bangun",  supervisor:"Hendra",  issues:5 },
  { id:"B-04", label:"B-04", x:196, y:62,  w:60,  h:50,  phase:"foundation", progress:15,  subkon:"Subkon Baru",    supervisor:"Eko",     issues:0 },
  { id:"B-05", label:"B-05", x:260, y:62,  w:60,  h:50,  phase:"foundation", progress:12,  subkon:"Subkon Baru",    supervisor:"Eko",     issues:0 },
  { id:"B-06", label:"B-06", x:324, y:62,  w:60,  h:50,  phase:"foundation", progress:8,   subkon:"Subkon Baru",    supervisor:"Eko",     issues:0 },
  { id:"C-01", label:"C-01", x:4,   y:120, w:60,  h:50,  phase:"framing",    progress:48,  subkon:"Subkon Cepat",   supervisor:"Dodi",    issues:1 },
  { id:"C-02", label:"C-02", x:68,  y:120, w:60,  h:50,  phase:"framing",    progress:44,  subkon:"Subkon Maju",    supervisor:"Rina",    issues:0 },
  { id:"C-03", label:"C-03", x:132, y:120, w:60,  h:50,  phase:"foundation", progress:20,  subkon:"Subkon Bangun",  supervisor:"Hendra",  issues:0 },
  { id:"C-04", label:"C-04", x:196, y:120, w:60,  h:50,  phase:"foundation", progress:18,  subkon:"Subkon Baru",    supervisor:"Eko",     issues:0 },
]

const ISSUES: Issue[] = [
  { id:"ISS-001", unitId:"B-03", title:"Kebocoran pipa di kamar mandi utama", priority:"critical", assignee:"Hendra", createdAt:"2 jam lalu", pinX:68, pinY:42, room:"Kamar Mandi Utama", photo:true, resolved:false },
  { id:"ISS-002", unitId:"A-04", title:"Retak pada dinding ruang tamu",       priority:"high",     assignee:"Dodi",   createdAt:"5 jam lalu", pinX:30, pinY:55, room:"Ruang Tamu",        photo:true, resolved:false },
  { id:"ISS-003", unitId:"B-02", title:"Pengecatan tidak merata – kamar 2",   priority:"medium",   assignee:"Dodi",   createdAt:"1 hari lalu", pinX:75, pinY:30, room:"Kamar 2",           photo:false, resolved:false },
  { id:"ISS-004", unitId:"A-03", title:"Pasangan keramik tidak presisi",      priority:"low",      assignee:"Dodi",   createdAt:"2 hari lalu", pinX:50, pinY:70, room:"Dapur",             photo:false, resolved:false },
  { id:"ISS-005", unitId:"B-03", title:"Sambungan listrik belum ditutup",     priority:"high",     assignee:"Hendra", createdAt:"6 jam lalu", pinX:45, pinY:25, room:"Ruang Keluarga",    photo:false, resolved:false },
]

const NOTIFS: Notif[] = [
  { id:"N1", priority:"critical", title:"Masalah kritis dilaporkan",       body:"ISS-001 — Kebocoran pipa di B-03. Perlu tindakan segera.",            unitId:"B-03", subkon:"Subkon Bangun", phone:"081234567890", ts:"2 min lalu",  read:false },
  { id:"N2", priority:"high",     title:"3 issues terbuka di B-02",        body:"Subkon Cepat memiliki 3 isu aktif di unit B-02.",                       unitId:"B-02", subkon:"Subkon Cepat",  phone:"081234567891", ts:"18 min lalu", read:false },
  { id:"N3", priority:"high",     title:"Progress B-03 terhenti",          body:"Unit B-03 tidak ada progress selama 48 jam. Cek lapangan.",             unitId:"B-03", subkon:"Subkon Bangun", phone:"081234567890", ts:"1 jam lalu",  read:false },
  { id:"N4", priority:"medium",   title:"Subkon Baru beban kerja tinggi",  body:"Subkon Baru menangani 3 unit sekaligus. Pertimbangkan redistribusi.",  unitId:"B-04", subkon:"Subkon Baru",   phone:"081234567892", ts:"3 jam lalu",  read:true  },
  { id:"N5", priority:"low",      title:"Unit A-01 & A-02 selesai 100%",   body:"Kedua unit siap handover. Jadwalkan inspeksi akhir.",                  unitId:"A-01", subkon:"Subkon Maju",   phone:"081234567893", ts:"1 hari lalu", read:true  },
]

const MILESTONES = ["Pondasi","Rangka","Dinding","Atap","Plester","Keramik","Cat","Finishing","Listrik","Serah Terima"]

const PHASE_META: Record<Phase, { label: string; fill: string; text: string }> = {
  foundation: { label:"Pondasi",   fill:"bg-slate-600",   text:"text-slate-300" },
  framing:    { label:"Rangka",    fill:"bg-blue-700",    text:"text-blue-200"  },
  finishing:  { label:"Finishing", fill:"bg-violet-700",  text:"text-violet-200"},
  ready:      { label:"Selesai",   fill:"bg-emerald-700", text:"text-emerald-200"},
  blocked:    { label:"Terhenti",  fill:"bg-red-800",     text:"text-red-200"   },
}

const PRIORITY_META: Record<Priority, { label: string; color: string; dot: string }> = {
  critical: { label:"Kritis", color:"text-red-400",    dot:"bg-red-500"    },
  high:     { label:"Tinggi", color:"text-orange-400", dot:"bg-orange-500" },
  medium:   { label:"Sedang", color:"text-yellow-400", dot:"bg-yellow-500" },
  low:      { label:"Rendah", color:"text-slate-400",  dot:"bg-slate-500"  },
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function initials(name: string) {
  return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0,2)
}

function avatarStyle(name: string) {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
  const hue = 250 + (Math.abs(hash) % 80)
  return { backgroundColor: `oklch(0.34 0.08 ${hue})`, color: `oklch(0.93 0.04 ${hue})` }
}

// ─── Section: Spatial Issue Tracking ─────────────────────────────────────────

function SpatialIssues() {
  const [selectedUnit, setSelectedUnit] = useState<Unit | null>(null)
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null)
  const [droppingPin, setDroppingPin] = useState(false)
  const [newPin, setNewPin] = useState<{x:number;y:number}|null>(null)
  const [filterUnit, setFilterUnit] = useState<string|null>(null)

  const unitIssues = selectedUnit
    ? ISSUES.filter(i => i.unitId === selectedUnit.id)
    : ISSUES

  const handleFloorplanClick = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    if (!droppingPin) return
    const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect()
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100)
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100)
    setNewPin({ x, y })
    setDroppingPin(false)
  }, [droppingPin])

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
      {/* Left: master site plan */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Denah Kavling — Blok A, B, C</h3>
            <p className="text-xs text-muted-foreground">Klik unit untuk drill-down ke denah rumah</p>
          </div>
          <div className="flex items-center gap-2">
            {(["foundation","framing","finishing","ready","blocked"] as Phase[]).map(p => (
              <span key={p} className="flex items-center gap-1 text-[11px] text-muted-foreground">
                <span className={cn("size-2 rounded-sm", PHASE_META[p].fill)} />
                {PHASE_META[p].label}
              </span>
            ))}
          </div>
        </div>

        {/* Site map SVG */}
        <div className="relative overflow-hidden rounded-xl border border-border bg-card">
          <svg viewBox="0 0 388 178" className="w-full" style={{ height: 260 }}>
            {/* Roads */}
            <rect x="0" y="56" width="388" height="8" fill="oklch(0.22 0.012 295)" />
            <rect x="0" y="114" width="388" height="8" fill="oklch(0.22 0.012 295)" />
            <rect x="0" y="0" width="2" height="178" fill="oklch(0.22 0.012 295)" />
            <rect x="386" y="0" width="2" height="178" fill="oklch(0.22 0.012 295)" />
            {/* Units */}
            {UNITS.map(u => {
              const meta = PHASE_META[u.phase]
              const isSelected = selectedUnit?.id === u.id
              const issueCount = ISSUES.filter(i => i.unitId === u.id && !i.resolved).length
              return (
                <g key={u.id} onClick={() => setSelectedUnit(isSelected ? null : u)} style={{ cursor:"pointer" }}>
                  <rect
                    x={u.x} y={u.y} width={u.w} height={u.h} rx={3}
                    className={cn(
                      "transition-all",
                      meta.fill.replace("bg-","fill-"),
                      isSelected && "stroke-primary stroke-2"
                    )}
                    fill={isSelected ? "oklch(0.34 0.08 300)" : undefined}
                    stroke={isSelected ? "oklch(0.58 0.27 300)" : "oklch(0.28 0.015 295)"}
                    strokeWidth={isSelected ? 2 : 0.5}
                  />
                  <text x={u.x + u.w/2} y={u.y + u.h/2 - 4} textAnchor="middle" fontSize="7" fill="white" fontWeight="600" fontFamily="inherit">{u.label}</text>
                  <text x={u.x + u.w/2} y={u.y + u.h/2 + 8} textAnchor="middle" fontSize="6" fill="rgba(255,255,255,0.6)" fontFamily="inherit">{u.progress}%</text>
                  {issueCount > 0 && (
                    <circle cx={u.x + u.w - 6} cy={u.y + 6} r={5} fill={issueCount >= 3 ? "oklch(0.6 0.22 27)" : "oklch(0.65 0.2 50)"} />
                  )}
                  {issueCount > 0 && (
                    <text x={u.x + u.w - 6} y={u.y + 9} textAnchor="middle" fontSize="5.5" fill="white" fontWeight="bold" fontFamily="inherit">{issueCount}</text>
                  )}
                </g>
              )
            })}
          </svg>
        </div>

        {/* Drill-down: floorplan */}
        <AnimatePresence>
          {selectedUnit && (
            <motion.div
              initial={{ opacity:0, y:12 }}
              animate={{ opacity:1, y:0 }}
              exit={{ opacity:0, y:12 }}
              transition={{ duration:0.22 }}
              className="rounded-xl border border-primary/30 bg-card p-4"
            >
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ChevronRight className="size-3.5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Denah Rumah</span>
                  <span className="text-sm font-semibold text-foreground">Unit {selectedUnit.id}</span>
                  <Badge variant="outline" className={cn("text-[11px]", PHASE_META[selectedUnit.phase].text)}>
                    {PHASE_META[selectedUnit.phase].label}
                  </Badge>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant={droppingPin ? "default" : "outline"}
                    className="h-7 gap-1.5 text-xs"
                    onClick={() => { setDroppingPin(d => !d); setNewPin(null) }}
                  >
                    <Pin className="size-3" />
                    {droppingPin ? "Klik pada denah…" : "Tandai Isu"}
                  </Button>
                  <button onClick={() => { setSelectedUnit(null); setNewPin(null) }} className="text-muted-foreground hover:text-foreground">
                    <X className="size-4" />
                  </button>
                </div>
              </div>

              {/* Floorplan SVG with issue pins */}
              <div className={cn("relative overflow-hidden rounded-lg border border-border", droppingPin && "cursor-crosshair ring-1 ring-primary")}>
                <svg
                  viewBox="0 0 100 80"
                  className="w-full"
                  style={{ height:200 }}
                  onClick={handleFloorplanClick}
                >
                  {/* Rooms */}
                  <rect x="2"  y="2"  width="45" height="38" rx="1" fill="oklch(0.22 0.014 295)" stroke="oklch(0.32 0.018 295)" strokeWidth="0.5"/>
                  <rect x="49" y="2"  width="49" height="22" rx="1" fill="oklch(0.22 0.014 295)" stroke="oklch(0.32 0.018 295)" strokeWidth="0.5"/>
                  <rect x="49" y="26" width="25" height="14" rx="1" fill="oklch(0.20 0.014 295)" stroke="oklch(0.32 0.018 295)" strokeWidth="0.5"/>
                  <rect x="76" y="26" width="22" height="14" rx="1" fill="oklch(0.20 0.014 295)" stroke="oklch(0.32 0.018 295)" strokeWidth="0.5"/>
                  <rect x="2"  y="42" width="96" height="36" rx="1" fill="oklch(0.22 0.014 295)" stroke="oklch(0.32 0.018 295)" strokeWidth="0.5"/>
                  {/* Room labels */}
                  {([
                    [24.5, 21,   "Ruang Tamu"],
                    [73.5, 13,   "Dapur"],
                    [61.5, 33,   "KM Utama"],
                    [87,   33,   "KM"],
                    [50,   60,   "Ruang Keluarga"],
                  ] as [number,number,string][]).map(([x,y,l]) => (
                    <text key={l} x={x} y={y} textAnchor="middle" fontSize="4.5" fill="rgba(255,255,255,0.35)" fontFamily="inherit">{l}</text>
                  ))}
                  {/* Existing issue pins */}
                  {unitIssues.map(iss => (
                    <g key={iss.id} onClick={e => { e.stopPropagation(); setSelectedIssue(iss) }} style={{ cursor:"pointer" }}>
                      <circle cx={iss.pinX} cy={iss.pinY} r={4} fill={PRIORITY_META[iss.priority].dot.replace("bg-","oklch(0.55 0.22 ")} />
                      <circle cx={iss.pinX} cy={iss.pinY} r={4}
                        fill={iss.priority==="critical" ? "oklch(0.55 0.22 27)" : iss.priority==="high" ? "oklch(0.6 0.18 50)" : "oklch(0.6 0.15 100)"}
                      />
                      <text x={iss.pinX} y={iss.pinY+1.5} textAnchor="middle" fontSize="4" fill="white" fontWeight="bold" fontFamily="inherit">!</text>
                    </g>
                  ))}
                  {/* New pin preview */}
                  {newPin && (
                    <g>
                      <circle cx={newPin.x} cy={newPin.y} r={5} fill="oklch(0.58 0.27 300)" opacity={0.9}/>
                      <text x={newPin.x} y={newPin.y+1.8} textAnchor="middle" fontSize="5" fill="white" fontWeight="bold" fontFamily="inherit">+</text>
                    </g>
                  )}
                </svg>
                {droppingPin && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <span className="rounded-full bg-primary/20 px-3 py-1 text-xs font-medium text-primary backdrop-blur">
                      Klik untuk tandai lokasi isu
                    </span>
                  </div>
                )}
              </div>

              {newPin && (
                <motion.div initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} className="mt-3 flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2">
                  <Pin className="size-3.5 shrink-0 text-primary" />
                  <p className="text-xs text-foreground">Pin dijatuhkan di ({newPin.x}%, {newPin.y}%). Isi detail isu untuk menyimpan.</p>
                  <Button size="sm" className="ml-auto h-6 text-xs">Buat Tiket</Button>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Right: issue list */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">
            {selectedUnit ? `Isu — Unit ${selectedUnit.id}` : "Semua Isu Aktif"}
          </h3>
          <span className="text-xs text-muted-foreground">{unitIssues.length} terbuka</span>
        </div>

        <div className="flex flex-col gap-2">
          {unitIssues.length === 0 ? (
            <div className="flex h-24 items-center justify-center rounded-xl border border-border text-xs text-muted-foreground">
              Tidak ada isu untuk unit ini
            </div>
          ) : (
            unitIssues.map(iss => (
              <motion.button
                key={iss.id}
                layout
                onClick={() => setSelectedIssue(iss)}
                className={cn(
                  "group w-full rounded-xl border bg-card p-3 text-left transition-colors hover:border-primary/30 hover:bg-accent/30",
                  selectedIssue?.id === iss.id ? "border-primary/40 bg-accent/40" : "border-border"
                )}
              >
                <div className="flex items-start gap-2.5">
                  <span className={cn("mt-1 size-2 shrink-0 rounded-full", PRIORITY_META[iss.priority].dot)} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{iss.title}</p>
                    <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="rounded bg-muted px-1.5 py-0.5">{iss.unitId}</span>
                      <span>{iss.room}</span>
                      <span>{iss.createdAt}</span>
                    </div>
                  </div>
                  <Badge variant="outline" className={cn("shrink-0 text-[11px]", PRIORITY_META[iss.priority].color)}>
                    {PRIORITY_META[iss.priority].label}
                  </Badge>
                </div>
              </motion.button>
            ))
          )}
        </div>

        {/* Issue detail */}
        <AnimatePresence>
          {selectedIssue && (
            <motion.div
              initial={{ opacity:0, y:8 }}
              animate={{ opacity:1, y:0 }}
              exit={{ opacity:0, y:8 }}
              className="rounded-xl border border-primary/30 bg-card p-4"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-primary">{selectedIssue.id}</span>
                <button onClick={() => setSelectedIssue(null)}><X className="size-3.5 text-muted-foreground" /></button>
              </div>
              <p className="mb-3 text-sm font-semibold leading-snug text-foreground">{selectedIssue.title}</p>
              <div className="mb-4 grid grid-cols-2 gap-2 text-xs">
                <div className="flex flex-col gap-0.5">
                  <span className="text-muted-foreground">Unit</span>
                  <span className="font-medium text-foreground">{selectedIssue.unitId}</span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-muted-foreground">Ruangan</span>
                  <span className="font-medium text-foreground">{selectedIssue.room}</span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-muted-foreground">Dilaporkan</span>
                  <span className="font-medium text-foreground">{selectedIssue.createdAt}</span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-muted-foreground">PIC</span>
                  <div className="flex items-center gap-1.5">
                    <Avatar className="size-4">
                      <AvatarFallback style={avatarStyle(selectedIssue.assignee)} className="text-[8px] font-bold">
                        {initials(selectedIssue.assignee)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="font-medium text-foreground">{selectedIssue.assignee}</span>
                  </div>
                </div>
              </div>
              {selectedIssue.photo && (
                <div className="mb-3 flex h-20 items-center justify-center rounded-lg border border-border bg-muted text-xs text-muted-foreground">
                  Foto lapangan terlampir
                </div>
              )}
              <div className="flex gap-2">
                <Button size="sm" variant="outline" className="h-7 flex-1 gap-1 text-xs">
                  <MessageCircle className="size-3" /> WhatsApp
                </Button>
                <Button size="sm" className="h-7 flex-1 gap-1 text-xs">
                  <Check className="size-3" /> Tandai Selesai
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

// ─── Section: Unit Lifecycle + Progress ──────────────────────────────────────

function UnitLifecycle() {
  const [selectedUnit, setSelectedUnit] = useState<Unit>(UNITS[8])
  const [overlay, setOverlay] = useState<Phase | "all">("all")

  const milestoneDone = Math.round((selectedUnit.progress / 100) * MILESTONES.length)

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
      {/* Left: map with overlay */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Heatmap Progress</h3>
            <p className="text-xs text-muted-foreground">Filter berdasarkan fase konstruksi</p>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setOverlay("all")}
              className={cn("rounded-md px-2.5 py-1 text-xs transition-colors", overlay==="all" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
            >Semua</button>
            {(["foundation","framing","finishing","ready","blocked"] as Phase[]).map(p => (
              <button
                key={p}
                onClick={() => setOverlay(p)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs transition-colors",
                  overlay===p ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {PHASE_META[p].label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <svg viewBox="0 0 388 178" className="w-full" style={{ height:280 }}>
            <rect x="0" y="56" width="388" height="8" fill="oklch(0.22 0.012 295)"/>
            <rect x="0" y="114" width="388" height="8" fill="oklch(0.22 0.012 295)"/>
            {UNITS.map(u => {
              const meta = PHASE_META[u.phase]
              const dimmed = overlay !== "all" && u.phase !== overlay
              const isSelected = selectedUnit?.id === u.id
              return (
                <g key={u.id} onClick={() => setSelectedUnit(u)} style={{ cursor:"pointer" }}>
                  <rect
                    x={u.x} y={u.y} width={u.w} height={u.h} rx={3}
                    fill={dimmed ? "oklch(0.20 0.01 295)" : isSelected ? "oklch(0.40 0.12 300)" : undefined}
                    className={!dimmed && !isSelected ? cn(meta.fill.replace("bg-","fill-")) : undefined}
                    stroke={isSelected ? "oklch(0.58 0.27 300)" : "oklch(0.28 0.015 295)"}
                    strokeWidth={isSelected ? 2 : 0.5}
                    opacity={dimmed ? 0.3 : 1}
                  />
                  {!dimmed && (
                    <>
                      <text x={u.x+u.w/2} y={u.y+u.h/2-4} textAnchor="middle" fontSize="7" fill="white" fontWeight="600" fontFamily="inherit">{u.label}</text>
                      <text x={u.x+u.w/2} y={u.y+u.h/2+8} textAnchor="middle" fontSize="6" fill="rgba(255,255,255,0.6)" fontFamily="inherit">{u.progress}%</text>
                      {/* Progress bar inside unit */}
                      <rect x={u.x+4} y={u.y+u.h-8} width={u.w-8} height={3} rx={1.5} fill="rgba(0,0,0,0.3)"/>
                      <rect x={u.x+4} y={u.y+u.h-8} width={(u.w-8)*(u.progress/100)} height={3} rx={1.5} fill="rgba(255,255,255,0.6)"/>
                    </>
                  )}
                </g>
              )
            })}
          </svg>
        </div>

        {/* Phase legend + summary */}
        <div className="grid grid-cols-5 gap-2">
          {(["foundation","framing","finishing","ready","blocked"] as Phase[]).map(p => {
            const count = UNITS.filter(u => u.phase===p).length
            return (
              <div key={p} className="flex flex-col gap-1 rounded-lg border border-border bg-card p-2.5">
                <span className={cn("text-[11px] font-medium", PHASE_META[p].text)}>{PHASE_META[p].label}</span>
                <span className="text-lg font-bold text-foreground">{count}</span>
                <span className="text-[10px] text-muted-foreground">unit</span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Right: unit detail drawer */}
      <AnimatePresence mode="wait">
        <motion.div
          key={selectedUnit.id}
          initial={{ opacity:0, x:16 }}
          animate={{ opacity:1, x:0 }}
          exit={{ opacity:0, x:16 }}
          transition={{ duration:0.2 }}
          className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Unit</p>
              <h3 className="text-2xl font-bold text-foreground">{selectedUnit.id}</h3>
            </div>
            <Badge variant="outline" className={cn("mt-1", PHASE_META[selectedUnit.phase].text)}>
              {PHASE_META[selectedUnit.phase].label}
            </Badge>
          </div>

          {/* Big progress */}
          <div className="flex flex-col gap-2">
            <div className="flex items-end justify-between">
              <span className="text-xs text-muted-foreground">Progress keseluruhan</span>
              <span className="text-2xl font-bold text-foreground">{selectedUnit.progress}<span className="text-sm font-normal text-muted-foreground">%</span></span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-muted">
              <motion.div
                key={selectedUnit.id + "-bar"}
                initial={{ width:0 }}
                animate={{ width:`${selectedUnit.progress}%` }}
                transition={{ duration:0.5, ease:[0.4,0,0.2,1] }}
                className="h-full rounded-full bg-primary"
              />
            </div>
          </div>

          {/* Milestone checklist */}
          <div className="flex flex-col gap-1">
            <p className="mb-1 text-xs font-semibold text-muted-foreground">Milestone Konstruksi</p>
            {MILESTONES.map((m, i) => (
              <div key={m} className={cn(
                "flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors",
                i < milestoneDone ? "text-foreground" : "text-muted-foreground/50"
              )}>
                <div className={cn(
                  "flex size-4 shrink-0 items-center justify-center rounded-full",
                  i < milestoneDone ? "bg-primary" : i === milestoneDone ? "border border-primary/50" : "border border-border"
                )}>
                  {i < milestoneDone && <Check className="size-2.5 text-primary-foreground" />}
                </div>
                {m}
                {i === milestoneDone - 1 && <span className="ml-auto text-[10px] text-primary">Terakhir</span>}
              </div>
            ))}
          </div>

          {/* Team info */}
          <div className="grid grid-cols-2 gap-3 border-t border-border pt-3">
            <div className="flex flex-col gap-1">
              <p className="text-[11px] text-muted-foreground">Subkontraktor</p>
              <div className="flex items-center gap-1.5">
                <Avatar className="size-5">
                  <AvatarFallback style={avatarStyle(selectedUnit.subkon)} className="text-[8px] font-bold">
                    {initials(selectedUnit.subkon)}
                  </AvatarFallback>
                </Avatar>
                <span className="text-xs font-medium text-foreground">{selectedUnit.subkon}</span>
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-[11px] text-muted-foreground">Supervisor</p>
              <div className="flex items-center gap-1.5">
                <Avatar className="size-5">
                  <AvatarFallback style={avatarStyle(selectedUnit.supervisor)} className="text-[8px] font-bold">
                    {initials(selectedUnit.supervisor)}
                  </AvatarFallback>
                </Avatar>
                <span className="text-xs font-medium text-foreground">{selectedUnit.supervisor}</span>
              </div>
            </div>
          </div>

          {selectedUnit.issues > 0 && (
            <div className="flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
              <AlertTriangle className="size-3.5 shrink-0" />
              {selectedUnit.issues} isu aktif pada unit ini
            </div>
          )}

          <Button size="sm" className="w-full gap-1.5 text-xs" variant="outline">
            <MessageCircle className="size-3.5" />
            Hubungi Subkontraktor via WhatsApp
          </Button>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

// ─── Section: Command Center ──────────────────────────────────────────────────

function CommandCenter2() {
  const done    = UNITS.filter(u => u.phase==="ready").length
  const blocked = UNITS.filter(u => u.phase==="blocked").length
  const total   = UNITS.length
  const openIssues = ISSUES.filter(i => !i.resolved).length
  const avgProgress = Math.round(UNITS.reduce((s,u) => s+u.progress, 0) / total)

  const subkonLoad: Record<string, { units:number; issues:number }> = {}
  UNITS.forEach(u => {
    if (!subkonLoad[u.subkon]) subkonLoad[u.subkon] = { units:0, issues:0 }
    subkonLoad[u.subkon].units++
  })
  ISSUES.forEach(i => {
    const u = UNITS.find(u => u.id===i.unitId)
    if (u && subkonLoad[u.subkon]) subkonLoad[u.subkon].issues++
  })

  const kpis = [
    { label:"Total Unit",       value:total,       sub:"keseluruhan kavling",  icon:Layers,     color:"text-foreground" },
    { label:"Selesai",          value:done,         sub:`${Math.round(done/total*100)}% dari total`, icon:Check, color:"text-emerald-400" },
    { label:"Terhenti",         value:blocked,      sub:"perlu perhatian",      icon:AlertTriangle, color:"text-red-400" },
    { label:"Isu Aktif",        value:openIssues,   sub:"di semua unit",        icon:Pin,        color:"text-orange-400" },
    { label:"Avg Progress",     value:`${avgProgress}%`, sub:"seluruh proyek", icon:TrendingUp, color:"text-primary" },
  ]

  // Velocity: fake weekly completions
  const velocity = [1,0,2,1,0,2,0]
  const days = ["Sen","Sel","Rab","Kam","Jum","Sab","Min"]

  return (
    <div className="flex flex-col gap-6">
      {/* KPI row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {kpis.map((k, i) => (
          <motion.div
            key={k.label}
            initial={{ opacity:0, y:12 }}
            animate={{ opacity:1, y:0 }}
            transition={{ delay: i*0.05 }}
            className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{k.label}</span>
              <k.icon className={cn("size-3.5", k.color)} />
            </div>
            <span className={cn("text-3xl font-bold leading-none", k.color)}>{k.value}</span>
            <span className="text-[11px] text-muted-foreground">{k.sub}</span>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_300px]">
        {/* Velocity chart */}
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Velocity — Unit Selesai / Minggu</h3>
              <p className="text-xs text-muted-foreground">7 hari terakhir</p>
            </div>
            <div className="flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1">
              <Zap className="size-3 text-primary" />
              <span className="text-xs font-medium text-primary">6 unit / 7 hari</span>
            </div>
          </div>
          <div className="flex h-32 items-end gap-2">
            {velocity.map((v, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                <motion.div
                  initial={{ height:0 }}
                  animate={{ height: v===0 ? 4 : `${(v/2)*100}%` }}
                  transition={{ delay: i*0.06, duration:0.4, ease:[0.4,0,0.2,1] }}
                  className={cn("w-full rounded-t-md", v>0 ? "bg-primary" : "bg-muted")}
                />
                <span className="text-[10px] text-muted-foreground">{days[i]}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Subkon workload */}
        <div className="rounded-xl border border-border bg-card p-5">
          <h3 className="mb-4 text-sm font-semibold text-foreground">Beban Subkontraktor</h3>
          <div className="flex flex-col gap-3">
            {Object.entries(subkonLoad).map(([name, data]) => {
              const overloaded = data.units >= 3
              return (
                <div key={name} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Avatar className="size-5">
                        <AvatarFallback style={avatarStyle(name)} className="text-[8px] font-bold">{initials(name)}</AvatarFallback>
                      </Avatar>
                      <span className="text-xs font-medium text-foreground">{name}</span>
                      {overloaded && <Badge variant="outline" className="border-orange-500/30 bg-orange-500/10 text-[10px] text-orange-400">Overload</Badge>}
                    </div>
                    <span className="text-xs text-muted-foreground">{data.units} unit · {data.issues} isu</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn("h-full rounded-full transition-all", overloaded ? "bg-orange-500" : "bg-primary")}
                      style={{ width:`${(data.units/4)*100}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Bottleneck heatmap — units sorted by issue count */}
      <div className="rounded-xl border border-border bg-card p-5">
        <h3 className="mb-1 text-sm font-semibold text-foreground">Bottleneck Map</h3>
        <p className="mb-4 text-xs text-muted-foreground">Unit diurutkan berdasarkan jumlah isu aktif</p>
        <div className="flex flex-wrap gap-2">
          {[...UNITS].sort((a,b) => b.issues-a.issues).map(u => (
            <div
              key={u.id}
              className={cn(
                "flex flex-col items-center gap-1 rounded-lg border p-2.5 text-center transition-colors",
                u.issues===0 ? "border-border bg-card" :
                u.issues>=4  ? "border-red-500/30 bg-red-500/10" :
                u.issues>=2  ? "border-orange-500/30 bg-orange-500/10" :
                               "border-yellow-500/30 bg-yellow-500/10"
              )}
            >
              <span className="text-[11px] font-semibold text-foreground">{u.id}</span>
              <span className={cn(
                "text-lg font-bold leading-none",
                u.issues===0 ? "text-muted-foreground" :
                u.issues>=4  ? "text-red-400" :
                u.issues>=2  ? "text-orange-400" :
                               "text-yellow-400"
              )}>{u.issues}</span>
              <span className="text-[9px] text-muted-foreground">isu</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── Section: Notification Engine ────────────────────────────────────────────

function NotificationEngine() {
  const [notifs, setNotifs] = useState(NOTIFS)
  const [selected, setSelected] = useState<Notif | null>(null)
  const [filter, setFilter] = useState<Priority | "all">("all")

  const filtered = notifs.filter(n => filter==="all" || n.priority===filter)
  const unread = notifs.filter(n => !n.read).length

  function markRead(id: string) {
    setNotifs(ns => ns.map(n => n.id===id ? {...n, read:true} : n))
  }

  function markAllRead() {
    setNotifs(ns => ns.map(n => ({...n, read:true})))
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_1fr]">
      {/* Left: notification list */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BellRing className="size-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Notifikasi</h3>
            {unread > 0 && (
              <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                {unread}
              </span>
            )}
          </div>
          {unread > 0 && (
            <button onClick={markAllRead} className="text-xs text-primary hover:underline">
              Tandai semua dibaca
            </button>
          )}
        </div>

        {/* Filter pills */}
        <div className="flex flex-wrap gap-1.5">
          {(["all","critical","high","medium","low"] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-full px-2.5 py-1 text-xs transition-colors",
                filter===f ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"
              )}
            >
              {f==="all" ? "Semua" : PRIORITY_META[f].label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2">
          <AnimatePresence initial={false}>
            {filtered.map(n => (
              <motion.button
                key={n.id}
                layout
                initial={{ opacity:0, x:-8 }}
                animate={{ opacity:1, x:0 }}
                exit={{ opacity:0, x:-8 }}
                onClick={() => { setSelected(n); markRead(n.id) }}
                className={cn(
                  "group relative w-full overflow-hidden rounded-xl border p-3 text-left transition-all hover:border-primary/30",
                  !n.read ? "border-primary/20 bg-primary/5" : "border-border bg-card",
                  selected?.id===n.id && "border-primary/40 bg-accent/30"
                )}
              >
                {!n.read && (
                  <span className="absolute right-3 top-3 size-1.5 rounded-full bg-primary" />
                )}
                <div className="flex items-start gap-2.5">
                  <span className={cn("mt-1 size-2 shrink-0 rounded-full", PRIORITY_META[n.priority].dot)} />
                  <div className="min-w-0 flex-1 pr-3">
                    <p className={cn("text-sm leading-snug", !n.read ? "font-semibold text-foreground" : "font-medium text-foreground/80")}>
                      {n.title}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{n.body}</p>
                    <div className="mt-1.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                      <span className="rounded bg-muted px-1.5 py-0.5">{n.unitId}</span>
                      <Clock className="size-2.5" />{n.ts}
                    </div>
                  </div>
                </div>
              </motion.button>
            ))}
          </AnimatePresence>
        </div>
      </div>

      {/* Right: action panel */}
      <div className="flex flex-col gap-4">
        <AnimatePresence mode="wait">
          {selected ? (
            <motion.div
              key={selected.id}
              initial={{ opacity:0, y:10 }}
              animate={{ opacity:1, y:0 }}
              exit={{ opacity:0, y:10 }}
              className="flex flex-col gap-5 rounded-xl border border-primary/30 bg-card p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span className={cn("size-2.5 rounded-full", PRIORITY_META[selected.priority].dot)} />
                    <Badge variant="outline" className={cn("text-xs", PRIORITY_META[selected.priority].color)}>
                      {PRIORITY_META[selected.priority].label}
                    </Badge>
                  </div>
                  <h3 className="text-lg font-bold leading-snug text-foreground">{selected.title}</h3>
                  <p className="text-sm text-muted-foreground">{selected.body}</p>
                </div>
                <button onClick={() => setSelected(null)}><X className="size-4 text-muted-foreground" /></button>
              </div>

              {/* Jump to unit */}
              <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/50 p-3">
                <MapPin className="size-5 shrink-0 text-primary" />
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground">Lokasi terdampak</p>
                  <p className="text-sm font-semibold text-foreground">Unit {selected.unitId}</p>
                </div>
                <Button size="sm" variant="outline" className="h-7 gap-1.5 text-xs">
                  Lihat di Peta <ArrowRight className="size-3" />
                </Button>
              </div>

              {/* Subkon contact */}
              <div className="flex flex-col gap-3">
                <p className="text-xs font-semibold text-muted-foreground">Subkontraktor Terkait</p>
                <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
                  <Avatar className="size-9">
                    <AvatarFallback style={avatarStyle(selected.subkon)} className="text-xs font-bold">
                      {initials(selected.subkon)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-foreground">{selected.subkon}</p>
                    <p className="text-xs text-muted-foreground">{selected.phone}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs">
                      <Phone className="size-3" /> Telepon
                    </Button>
                    <Button size="sm" className="h-8 gap-1.5 text-xs bg-[#25D366] hover:bg-[#1ebe5d] text-white">
                      <Send className="size-3" /> WhatsApp
                    </Button>
                  </div>
                </div>
              </div>

              {/* Quick actions */}
              <div className="grid grid-cols-2 gap-2 border-t border-border pt-4">
                <Button variant="outline" size="sm" className="h-8 text-xs">Buat tiket isu</Button>
                <Button variant="outline" size="sm" className="h-8 text-xs">Tandai ditangani</Button>
                <Button variant="outline" size="sm" className="h-8 text-xs">Eskalasi ke PM</Button>
                <Button size="sm" className="h-8 text-xs">Resolusi selesai</Button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              initial={{ opacity:0 }}
              animate={{ opacity:1 }}
              className="flex h-full min-h-[280px] items-center justify-center rounded-xl border border-dashed border-border"
            >
              <div className="text-center">
                <Bell className="mx-auto mb-3 size-8 text-muted-foreground/40" />
                <p className="text-sm font-medium text-muted-foreground">Pilih notifikasi untuk melihat detail</p>
                <p className="mt-1 text-xs text-muted-foreground/60">Aksi cepat dan kontak subkontraktor tersedia di sini</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

// ─── Nav ──────────────────────────────────────────────────────────────────────

const SECTIONS: { id: NavSection; label: string; desc: string; icon: React.ElementType }[] = [
  { id:"map",           label:"Spatial Issues",       desc:"Pin-Drop QA System",          icon:MapPin        },
  { id:"command",       label:"Command Center",        desc:"Analytics & Bottlenecks",      icon:LayoutDashboard},
  { id:"notifications", label:"Notification Engine",  desc:"Smart Routing & Actions",      icon:Bell          },
]

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function V2Page() {
  const [activeSection, setActiveSection] = useState<NavSection>("map")

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex size-7 items-center justify-center rounded-md bg-primary">
              <LayoutDashboard className="size-3.5 text-primary-foreground" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold text-foreground leading-none">Pantau</span>
              <span className="text-[11px] text-muted-foreground leading-none mt-0.5">Version 2.0 — Feature Preview</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 rounded-full border border-border bg-card px-1 py-1">
            {SECTIONS.map(s => (
              <button
                key={s.id}
                onClick={() => setActiveSection(s.id)}
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                  activeSection===s.id
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <s.icon className="size-3" />
                <span className="hidden sm:inline">{s.label}</span>
              </button>
            ))}
          </div>
          <Link href="/dashboard" className="text-xs text-muted-foreground hover:text-foreground transition-colors">
            ← Dashboard
          </Link>
        </div>
      </header>

      {/* Hero band */}
      <div className="border-b border-border bg-card/50">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          {SECTIONS.filter(s => s.id===activeSection).map(s => (
            <motion.div
              key={s.id}
              initial={{ opacity:0, y:6 }}
              animate={{ opacity:1, y:0 }}
              className="flex items-start gap-4"
            >
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/30 bg-primary/10">
                <s.icon className="size-5 text-primary" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">{s.label}</h1>
                <p className="mt-0.5 text-sm text-muted-foreground">{s.desc}</p>
              </div>
              <div className="ml-auto hidden items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 sm:flex">
                <span className="size-1.5 rounded-full bg-primary animate-pulse" />
                <span className="text-xs font-medium text-primary">Prototype Interaktif</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Feature 4: Unit lifecycle is always shown below spatial */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <AnimatePresence mode="wait">
          {activeSection==="map" && (
            <motion.div key="map" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="flex flex-col gap-12">
              <SpatialIssues />
              <div>
                <div className="mb-6 flex items-center gap-3">
                  <div className="flex size-8 items-center justify-center rounded-lg border border-primary/20 bg-primary/10">
                    <Layers className="size-4 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-foreground">Unit Lifecycle & Progress</h2>
                    <p className="text-xs text-muted-foreground">Heatmap fase + drawer detail per unit</p>
                  </div>
                </div>
                <UnitLifecycle />
              </div>
            </motion.div>
          )}
          {activeSection==="command" && (
            <motion.div key="command" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}>
              <CommandCenter2 />
            </motion.div>
          )}
          {activeSection==="notifications" && (
            <motion.div key="notifications" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}>
              <NotificationEngine />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  )
}
