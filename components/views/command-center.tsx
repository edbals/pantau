"use client"

import Link from "next/link"
import { motion, type Variants } from "framer-motion"
import { Activity, AlertTriangle, CheckCircle2, ClipboardCheck, Gauge, Building2, Zap, XCircle, ChevronRight } from "lucide-react"

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
}
const item: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.4, 0, 0.2, 1] } },
}

export interface CommandKpis {
  activeProjects: number
  totalProjects: number
  totalUnits: number
  completedUnits: number
  pendingReviews: number
  avgProgress: number
}

export interface CommandActivity {
  id: string
  user: string
  action: string
  target: string
  projectName: string
  time: string
  status: "ok" | "warn" | "pending"
}

export interface CommandProject {
  id: string
  name: string
  code: string
  phase: string
  team: number
  units: number
  progress: number
  risk: "low" | "med" | "high"
}

const riskColor: Record<CommandProject["risk"], string> = {
  low: "bg-emerald-500",
  med: "bg-amber-400",
  high: "bg-red-500",
}
const riskLabel: Record<CommandProject["risk"], string> = {
  low: "Normal",
  med: "Ada unit prioritas tinggi",
  high: "Ada unit kritis",
}

export function CommandCenter({
  kpis, activity, projects, canCreate,
}: {
  kpis: CommandKpis
  activity: CommandActivity[]
  projects: CommandProject[]
  canCreate: boolean
}) {
  const cards = [
    { label: "Proyek Aktif", value: String(kpis.activeProjects), sub: `dari ${kpis.totalProjects} proyek`, icon: Zap },
    { label: "Total Unit", value: String(kpis.totalUnits), sub: `${kpis.completedUnits} selesai`, icon: Building2 },
    { label: "Menunggu Review", value: String(kpis.pendingReviews), sub: kpis.pendingReviews > 0 ? "perlu tindakan" : "antrian kosong", icon: ClipboardCheck, warn: kpis.pendingReviews > 0 },
    { label: "Rata-rata Progres", value: `${kpis.avgProgress}%`, sub: "semua unit", icon: Gauge },
  ]

  return (
    <motion.div
      className="flex min-h-full flex-col gap-4 p-4 md:p-6"
      variants={container}
      initial="hidden"
      animate="show"
    >
      {/* KPI row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((k) => {
          const Icon = k.icon
          return (
            <motion.div
              key={k.label}
              variants={item}
              className="group relative overflow-hidden rounded-sm border border-white/[0.07] bg-white/[0.03] p-4 transition-colors duration-200 hover:bg-white/[0.06]"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500">{k.label}</span>
                <Icon className="size-3.5 text-slate-600" />
              </div>
              <div className="text-2xl font-semibold tracking-tight text-slate-50">{k.value}</div>
              <div className={`mt-1 text-[11px] font-medium ${k.warn ? "text-amber-400" : "text-slate-500"}`}>{k.sub}</div>
              <div className="pointer-events-none absolute inset-0 opacity-0 ring-1 ring-inset ring-primary/30 transition-opacity duration-200 group-hover:opacity-100" />
            </motion.div>
          )
        })}
      </div>

      {/* Main grid */}
      <div className="grid flex-1 grid-cols-1 gap-3 lg:grid-cols-5">
        {/* Activity feed */}
        <motion.div variants={item} className="flex min-h-[320px] flex-col rounded-sm border border-white/[0.07] bg-white/[0.03] lg:col-span-2">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
            <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500">Aktivitas Terbaru</span>
            <span className="flex items-center gap-1.5 text-[10px] text-emerald-400">
              <span className="size-1.5 animate-pulse rounded-full bg-emerald-400" />
              Live
            </span>
          </div>
          <div className="flex-1 divide-y divide-white/[0.04] overflow-y-auto">
            {activity.length === 0 && (
              <p className="px-4 py-10 text-center text-[12px] text-slate-600">Belum ada laporan dari lapangan</p>
            )}
            {activity.map((a) => (
              <div key={a.id} className="flex items-start gap-3 px-4 py-3 transition-colors duration-150 hover:bg-white/[0.04]">
                <div className={`mt-1 size-1.5 shrink-0 rounded-full ${a.status === "warn" ? "bg-red-400" : a.status === "pending" ? "bg-amber-400" : "bg-primary"}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] leading-snug text-slate-300">
                    <span className="font-semibold text-slate-50">{a.user}</span>{" "}
                    {a.action}{" "}
                    <span className="text-primary">{a.target}</span>
                  </p>
                  <p className="mt-0.5 text-[10px] text-slate-600">{a.projectName} · {a.time}</p>
                </div>
                {a.status === "warn" && <XCircle className="mt-0.5 size-3 shrink-0 text-red-400" />}
                {a.status === "ok" && <CheckCircle2 className="mt-0.5 size-3 shrink-0 text-emerald-400" />}
              </div>
            ))}
          </div>
        </motion.div>

        {/* Projects table */}
        <motion.div variants={item} className="flex flex-col rounded-sm border border-white/[0.07] bg-white/[0.03] lg:col-span-3">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
            <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500">Semua Proyek</span>
            <Activity className="size-3.5 text-slate-600" />
          </div>
          <div className="flex-1 overflow-x-auto overflow-y-auto">
            {projects.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
                <Building2 className="size-8 text-slate-700" />
                <p className="text-[13px] font-semibold text-slate-300">Belum ada proyek</p>
                {canCreate ? (
                  <Link href="/projects/new" className="mt-2 rounded-sm bg-primary px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-primary/90">
                    + Buat Proyek
                  </Link>
                ) : (
                  <p className="text-[11px] text-slate-600">Anda belum ditugaskan ke proyek manapun</p>
                )}
              </div>
            ) : (
              <table className="w-full min-w-[420px] text-[12px]">
                <thead>
                  <tr className="border-b border-white/[0.05]">
                    {["Nama", "Fase", "Tim", "Unit", "Progres", "Risiko", ""].map((h) => (
                      <th key={h} className={`${h === "Fase" || h === "Tim" ? "hidden md:table-cell " : ""}px-3 md:px-4 py-2.5 text-left whitespace-nowrap text-[10px] font-medium uppercase tracking-wider text-slate-600`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {projects.map((p) => (
                    <tr key={p.id} className="group relative cursor-pointer transition-colors duration-150 hover:bg-white/[0.04]">
                      <td className="min-w-[8.5rem] px-3 py-3 md:px-4">
                        <Link href={`/projects/${p.id}`} className="font-medium text-slate-100 after:absolute after:inset-0">
                          {p.name}
                        </Link>
                        <p className="text-[10px] tracking-wider text-slate-600">{p.code}</p>
                      </td>
                      <td className="hidden px-4 py-3 text-slate-400 md:table-cell">{p.phase}</td>
                      <td className="hidden px-4 py-3 text-slate-400 md:table-cell">{p.team}</td>
                      <td className="px-3 py-3 text-slate-400 md:px-4">{p.units}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-1 w-14 overflow-hidden rounded-full md:w-20 bg-white/[0.08]">
                            <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${p.progress}%` }} />
                          </div>
                          <span className="text-[11px] text-slate-500">{p.progress}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span title={riskLabel[p.risk]} className={`inline-block size-2 rounded-full ${riskColor[p.risk]}`} />
                      </td>
                      <td className="px-4 py-3">
                        <ChevronRight className="size-3.5 text-slate-600 opacity-0 transition-opacity group-hover:opacity-100" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          {kpis.pendingReviews > 0 && (
            <Link href="/review" className="flex items-center gap-2 border-t border-white/[0.07] px-4 py-2.5 text-[11px] font-semibold text-amber-400 hover:bg-white/[0.03]">
              <AlertTriangle className="size-3" />
              {kpis.pendingReviews} laporan menunggu review
              <ChevronRight className="ml-auto size-3.5" />
            </Link>
          )}
        </motion.div>
      </div>
    </motion.div>
  )
}
