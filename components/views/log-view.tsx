"use client"

import { useState } from "react"
import { motion, AnimatePresence, type Variants } from "framer-motion"
import {
  Plus, Image, AlertTriangle, Package, FileText,
  ChevronDown, X, Camera, Send,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

// ── Types ─────────────────────────────────────────────────────────────────────

type BlockType = "text" | "photo" | "issue" | "material"

interface Block {
  id: string
  type: BlockType
  content: string
}

interface Entry {
  id: string
  author: string
  initials: string
  zone: string
  date: string
  time: string
  blocks: Block[]
  open?: boolean
}

// ── Data ──────────────────────────────────────────────────────────────────────

const INITIAL_ENTRIES: Entry[] = [
  {
    id: "e1",
    author: "Agus Pratama",
    initials: "AP",
    zone: "Zona A — Fondasi",
    date: "Hari ini",
    time: "08:41",
    open: true,
    blocks: [
      { id: "b1", type: "text",     content: "Pekerjaan berjalan normal. Cuaca cerah, tidak ada hambatan berarti." },
      { id: "b2", type: "photo",    content: "Foto progress bekisting kolom C-12" },
      { id: "b3", type: "material", content: "Beton ready-mix 30m³ — sudah diterima dari PT Holcim" },
    ],
  },
  {
    id: "e2",
    author: "Rini Wulandari",
    initials: "RW",
    zone: "Zona B — Struktur",
    date: "Hari ini",
    time: "07:15",
    blocks: [
      { id: "b4", type: "text",  content: "Pemasangan besi tulang lantai 5 selesai 70%. Tim tambahan dibutuhkan besok." },
      { id: "b5", type: "issue", content: "Bekisting kolom B-07 tidak rata — perlu perbaikan sebelum pengecoran" },
    ],
  },
  {
    id: "e3",
    author: "Dedi Kurniawan",
    initials: "DK",
    zone: "Zona C — MEP",
    date: "Kemarin",
    time: "16:30",
    blocks: [
      { id: "b6", type: "text",     content: "Instalasi pipa air bersih lantai 2 selesai. Siap untuk inspeksi." },
      { id: "b7", type: "material", content: "Pipa PVC 4 inci — 200 batang. Stok cukup untuk 2 minggu." },
    ],
  },
  {
    id: "e4",
    author: "Hendra Maulana",
    initials: "HM",
    zone: "Zona A — Fondasi",
    date: "Kemarin",
    time: "09:00",
    blocks: [
      { id: "b8", type: "text",  content: "Inspeksi mutu beton lantai dasar. Hasil uji slump 10cm — OK." },
      { id: "b9", type: "photo", content: "Dokumentasi uji slump beton lantai dasar" },
    ],
  },
]

const BLOCK_ICONS: Record<BlockType, React.ElementType> = {
  text:     FileText,
  photo:    Camera,
  issue:    AlertTriangle,
  material: Package,
}

const BLOCK_STYLE: Record<BlockType, string> = {
  text:     "border-white/[0.06] bg-transparent",
  photo:    "border-white/[0.06] bg-white/[0.03]",
  issue:    "border-red-500/30 bg-red-500/5",
  material: "border-primary/30 bg-primary/5",
}

const BLOCK_ICON_STYLE: Record<BlockType, string> = {
  text:     "text-white/20",
  photo:    "text-white/30",
  issue:    "text-red-400",
  material: "text-primary",
}

const SLASH_COMMANDS: { type: BlockType; label: string; desc: string; icon: React.ElementType }[] = [
  { type: "text",     label: "Teks",     desc: "Catatan bebas",           icon: FileText    },
  { type: "photo",    label: "Foto",     desc: "Unggah dokumentasi",      icon: Image       },
  { type: "issue",    label: "Issue",    desc: "Catat masalah lapangan",  icon: AlertTriangle },
  { type: "material", label: "Material", desc: "Catat penerimaan barang", icon: Package     },
]

const row: Variants = {
  hidden: { opacity: 0, y: 10 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.22, ease: [0.4, 0, 0.2, 1] } },
}

// ── Components ────────────────────────────────────────────────────────────────

function BlockRow({ block }: { block: Block }) {
  const Icon = BLOCK_ICONS[block.type]
  return (
    <div className={cn("flex items-start gap-2.5 rounded-md border px-3 py-2.5", BLOCK_STYLE[block.type])}>
      <Icon className={cn("mt-0.5 size-3.5 shrink-0", BLOCK_ICON_STYLE[block.type])} />
      <p className="text-sm leading-relaxed text-white/70">{block.content}</p>
    </div>
  )
}

function EntryCard({ entry }: { entry: Entry }) {
  const [open, setOpen] = useState(entry.open ?? false)
  return (
    <motion.div variants={row} className="rounded-xl border border-white/[0.07] bg-white/[0.025]">
      {/* Header */}
      <button
        onClick={() => setOpen(o => !o)}
        className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.03]"
      >
        <div
          className="flex size-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
          style={{ background: "oklch(0.34 0.08 290)", color: "oklch(0.93 0.04 290)" }}
        >
          {entry.initials}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-white/90">{entry.author}</span>
            <span className="rounded-full bg-white/[0.07] px-2 py-0.5 text-[11px] text-white/40">
              {entry.zone}
            </span>
          </div>
          <p className="text-xs text-white/30">{entry.date} · {entry.time}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-white/30">{entry.blocks.length} blok</span>
          <ChevronDown className={cn("size-4 text-white/30 transition-transform", open && "rotate-180")} />
        </div>
      </button>

      {/* Blocks */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="space-y-2 px-4 pb-4">
              {entry.blocks.map(b => <BlockRow key={b.id} block={b} />)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

// ── Compose panel ─────────────────────────────────────────────────────────────

function ComposePanel({ onClose }: { onClose: () => void }) {
  const [blocks, setBlocks] = useState<Block[]>([
    { id: "new-1", type: "text", content: "" },
  ])
  const [showSlash, setShowSlash] = useState(false)

  function addBlock(type: BlockType) {
    setBlocks(bs => [...bs, { id: `new-${Date.now()}`, type, content: "" }])
    setShowSlash(false)
  }
  function removeBlock(id: string) {
    setBlocks(bs => bs.filter(b => b.id !== id))
  }
  function updateBlock(id: string, content: string) {
    setBlocks(bs => bs.map(b => b.id === id ? { ...b, content } : b))
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.2 }}
      className="rounded-xl border border-primary/40 bg-white/[0.04] shadow-lg shadow-primary/10"
    >
      <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
        <p className="text-sm font-semibold">Entri Baru</p>
        <button onClick={onClose} className="rounded p-1 text-white/30 hover:bg-white/[0.06] hover:text-white/70">
          <X className="size-4" />
        </button>
      </div>

      <div className="space-y-2 p-4">
        {blocks.map(b => {
          const Icon = BLOCK_ICONS[b.type]
          return (
            <div key={b.id} className={cn("flex items-start gap-2.5 rounded-md border px-3 py-2", BLOCK_STYLE[b.type])}>
              <Icon className={cn("mt-2 size-3.5 shrink-0", BLOCK_ICON_STYLE[b.type])} />
              <textarea
                value={b.content}
                onChange={e => updateBlock(b.id, e.target.value)}
                placeholder={b.type === "text" ? "Tulis catatan…" : b.type === "photo" ? "Deskripsi foto…" : b.type === "issue" ? "Deskripsikan masalah…" : "Deskripsi material…"}
                rows={2}
                className="flex-1 resize-none bg-transparent text-sm leading-relaxed text-white/80 placeholder:text-white/20 focus:outline-none"
              />
              {blocks.length > 1 && (
                <button onClick={() => removeBlock(b.id)} className="mt-1 text-white/20 hover:text-white/50">
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          )
        })}

        {/* Slash commands */}
        <div className="relative">
          <button
            onClick={() => setShowSlash(s => !s)}
            className="flex items-center gap-2 rounded-md border border-dashed border-white/[0.1] px-3 py-2 text-xs text-white/30 transition-colors hover:border-white/20 hover:text-white/50"
          >
            <Plus className="size-3.5" />
            Tambah blok
          </button>
          <AnimatePresence>
            {showSlash && (
              <motion.div
                initial={{ opacity: 0, y: 4, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 2, scale: 0.97 }}
                transition={{ duration: 0.15 }}
                className="absolute left-0 top-9 z-20 w-56 overflow-hidden rounded-lg border border-white/[0.1] bg-[oklch(0.17_0.015_295)] shadow-xl"
              >
                {SLASH_COMMANDS.map(cmd => (
                  <button
                    key={cmd.type}
                    onClick={() => addBlock(cmd.type)}
                    className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-white/[0.06]"
                  >
                    <cmd.icon className="size-3.5 text-white/40" />
                    <div>
                      <p className="text-sm font-medium text-white/80">{cmd.label}</p>
                      <p className="text-[11px] text-white/30">{cmd.desc}</p>
                    </div>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-white/[0.07] px-4 py-3">
        <Button variant="ghost" size="sm" onClick={onClose} className="text-white/40 hover:text-white/70">
          Batal
        </Button>
        <Button size="sm" className="gap-1.5">
          <Send className="size-3.5" />
          Kirim
        </Button>
      </div>
    </motion.div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────

export default function LogView({ projectId }: { projectId: string }) {
  const [composing, setComposing] = useState(false)

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center justify-between border-b border-white/[0.07] px-6 py-3">
        <div className="flex gap-1">
          {["Semua", "Log", "Issue", "Material"].map((f, i) => (
            <button
              key={f}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                i === 0
                  ? "bg-white/[0.08] text-white/80"
                  : "text-white/40 hover:bg-white/[0.05] hover:text-white/60"
              )}
            >
              {f}
            </button>
          ))}
        </div>
        <Button size="sm" className="gap-1.5 text-xs" onClick={() => setComposing(c => !c)}>
          <Plus className="size-3.5" />
          Entri Baru
        </Button>
      </div>

      {/* Entries */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        <div className="mx-auto max-w-2xl space-y-3">
          <AnimatePresence>
            {composing && (
              <ComposePanel onClose={() => setComposing(false)} />
            )}
          </AnimatePresence>

          <motion.div
            className="space-y-3"
            variants={{ show: { transition: { staggerChildren: 0.06 } } }}
            initial="hidden"
            animate="show"
          >
            {INITIAL_ENTRIES.map(e => (
              <EntryCard key={e.id} entry={e} />
            ))}
          </motion.div>
        </div>
      </div>
    </div>
  )
}
