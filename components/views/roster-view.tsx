"use client"

import { useState } from "react"
import { motion, type Variants } from "framer-motion"
import { Search, Phone, Lock, X, MessageCircle, Users } from "lucide-react"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"

export type RosterGroup = "Pimpinan" | "Koordinator" | "Pengawas" | "Subkontraktor"

export interface RosterMember {
  id: string
  name: string
  group: RosterGroup
  title: string
  phone: string | null
  /** Subcontractor brand colour, if any. */
  color?: string | null
}

const GROUP_ORDER: RosterGroup[] = ["Pimpinan", "Koordinator", "Pengawas", "Subkontraktor"]

const ROLE_COLOR: Record<RosterGroup, string> = {
  Pimpinan:      "oklch(0.34 0.08 300)",
  Koordinator:   "oklch(0.34 0.08 330)",
  Pengawas:      "oklch(0.34 0.08 260)",
  Subkontraktor: "oklch(0.34 0.08 230)",
}

const ROLE_TEXT: Record<RosterGroup, string> = {
  Pimpinan:      "oklch(0.90 0.06 300)",
  Koordinator:   "oklch(0.90 0.06 330)",
  Pengawas:      "oklch(0.90 0.06 260)",
  Subkontraktor: "oklch(0.90 0.06 230)",
}

const rowV: Variants = {
  hidden: { opacity: 0, x: -8 },
  show:   { opacity: 1, x: 0, transition: { duration: 0.2, ease: [0.4, 0, 0.2, 1] } },
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]!.toUpperCase()).join("") || "?"
}

function waLink(phone: string) {
  const digits = phone.replace(/\D/g, "").replace(/^0/, "62")
  return `https://wa.me/${digits}`
}

export default function RosterView({ members }: { members: RosterMember[] }) {
  const [query, setQuery] = useState("")

  const q = query.toLowerCase()
  const filtered = members.filter(m =>
    !q || m.name.toLowerCase().includes(q) || m.title.toLowerCase().includes(q)
  )

  const grouped = GROUP_ORDER.map(group => ({
    group,
    members: filtered.filter(m => m.group === group),
  })).filter(g => g.members.length > 0)

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-white/[0.07] px-4 py-3 md:px-6">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/25" />
          <Input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Cari nama atau peran…"
            className="h-9 pl-9 pr-8 text-sm"
          />
          {query && (
            <button onClick={() => setQuery("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-white/25 hover:text-white/60">
              <X className="size-3.5" />
            </button>
          )}
        </div>
        <span className="ml-auto text-xs text-white/40">{members.length} orang</span>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-4 py-4 md:px-6">
        <div className="mx-auto max-w-2xl space-y-6">
          {members.length === 0 && (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-white/[0.08] px-6 py-14 text-center">
              <Users className="size-8 text-white/20" />
              <p className="text-sm font-semibold text-white/70">Belum ada anggota tim</p>
              <p className="text-xs text-white/35">Tambahkan anggota proyek di Supabase atau lewat Map Studio.</p>
            </div>
          )}
          {grouped.map(({ group, members }) => (
            <div key={group}>
              <div className="mb-2 flex items-center gap-2">
                <h2 className="text-sm font-semibold text-white/80">{group}</h2>
                <span className="text-xs text-white/30">{members.length}</span>
                {group === "Pimpinan" && <Lock className="size-3 text-white/25" />}
              </div>

              <motion.div
                className="divide-y divide-white/[0.05] overflow-hidden rounded-xl border border-white/[0.07]"
                variants={{ show: { transition: { staggerChildren: 0.04 } } }}
                initial="hidden"
                animate="show"
              >
                {members.map(m => (
                  <motion.div
                    key={m.id}
                    variants={rowV}
                    className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-white/[0.03]"
                  >
                    <div
                      className="flex size-9 shrink-0 items-center justify-center rounded-full text-[12px] font-bold"
                      style={{
                        backgroundColor: m.color ?? ROLE_COLOR[m.group],
                        color: m.color ? "#fff" : ROLE_TEXT[m.group],
                      }}
                    >
                      {initials(m.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-white/90">{m.name}</span>
                      <span className="text-xs text-white/40">{m.title}</span>
                    </div>
                    {m.phone && (
                      <div className="flex items-center gap-1 opacity-60 transition-opacity group-hover:opacity-100">
                        <a href={`tel:${m.phone}`} title={m.phone} className="rounded-md p-1.5 text-white/40 hover:bg-white/[0.08] hover:text-white/80">
                          <Phone className="size-3.5" />
                        </a>
                        <a href={waLink(m.phone)} target="_blank" rel="noreferrer" title="WhatsApp" className={cn("rounded-md p-1.5 text-white/40 hover:bg-white/[0.08] hover:text-emerald-300")}>
                          <MessageCircle className="size-3.5" />
                        </a>
                      </div>
                    )}
                  </motion.div>
                ))}
              </motion.div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
