"use client"

import { useState } from "react"
import { Cctv, Check, ChevronRight, Copy, AlertTriangle, Info, CheckCircle, Lock, Search, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"

// ─── Helpers ──────────────────────────────────────────────────────────────────

function useClipboard() {
  const [copied, setCopied] = useState<string | null>(null)
  const copy = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopied(text)
    setTimeout(() => setCopied(null), 1800)
  }
  return { copy, copied }
}

function CodeBlock({ code, className }: { code: string; className?: string }) {
  const { copy, copied } = useClipboard()
  return (
    <div className={cn("group relative rounded-sm border border-white/[0.07] bg-[#0a0c10] font-mono text-xs", className)}>
      <pre className="overflow-x-auto p-4 text-slate-300">{code.trim()}</pre>
      <button
        onClick={() => copy(code.trim())}
        className="absolute right-3 top-3 flex items-center gap-1.5 rounded-sm border border-white/[0.08] bg-[#0d0f14] px-2 py-1 text-[11px] text-slate-500 opacity-0 transition-all duration-150 group-hover:opacity-100 hover:text-slate-300"
      >
        {copied === code.trim() ? <Check className="size-3 text-primary" /> : <Copy className="size-3" />}
        {copied === code.trim() ? "Copied" : "Copy"}
      </button>
    </div>
  )
}

function SectionHeading({ label, description }: { label: string; description?: string }) {
  return (
    <div className="mb-8">
      <div className="flex items-center gap-3">
        <h2 className="text-xl font-bold tracking-tight text-slate-50">{label}</h2>
        <div className="h-px flex-1 bg-white/[0.06]" />
      </div>
      {description && (
        <p className="mt-2 text-sm text-slate-500">{description}</p>
      )}
    </div>
  )
}

function Token({ name, value, swatch }: { name: string; value: string; swatch?: string }) {
  const { copy, copied } = useClipboard()
  return (
    <button
      onClick={() => copy(name)}
      className="group flex w-full items-center gap-3 rounded-sm border border-white/[0.06] bg-card px-3 py-2.5 text-left transition-colors hover:border-white/[0.12] hover:bg-white/[0.03]"
    >
      {swatch && (
        <span
          className="size-6 shrink-0 rounded-sm border border-white/[0.1]"
          style={{ background: swatch }}
        />
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate font-mono text-[12px] text-slate-300">{name}</p>
        <p className="truncate text-[11px] text-slate-600">{value}</p>
      </div>
      <span className="text-[10px] text-slate-700 opacity-0 transition-opacity group-hover:opacity-100">
        {copied === name ? "Copied" : "Click to copy"}
      </span>
    </button>
  )
}

// ─── Nav (sidebar) ────────────────────────────────────────────────────────────

const SECTIONS = [
  "Brand",
  "Color Tokens",
  "Typography",
  "Spacing & Radius",
  "Components",
  "Patterns",
  "Copywriting",
  "Do / Don't",
]

function DSNav({ active, onSelect }: { active: string; onSelect: (s: string) => void }) {
  return (
    <aside className="sticky top-0 hidden h-screen w-52 shrink-0 flex-col border-r border-white/[0.07] pt-8 lg:flex">
      <div className="flex items-center gap-2 px-5 pb-6">
        <span className="flex size-6 items-center justify-center rounded-sm bg-primary text-white">
          <Cctv className="size-3.5" />
        </span>
        <span className="text-sm font-bold text-slate-50">Design System</span>
      </div>
      <nav className="flex flex-col gap-0.5 px-3">
        {SECTIONS.map((s) => (
          <button
            key={s}
            onClick={() => onSelect(s)}
            className={cn(
              "flex items-center gap-2 rounded-sm px-3 py-2 text-left text-[13px] transition-colors",
              active === s
                ? "bg-primary/15 font-semibold text-primary"
                : "text-slate-500 hover:bg-white/[0.04] hover:text-slate-300"
            )}
          >
            <ChevronRight className={cn("size-3 shrink-0 transition-transform", active === s && "rotate-90 text-primary")} />
            {s}
          </button>
        ))}
      </nav>
      <div className="mt-auto border-t border-white/[0.07] px-5 py-4">
        <p className="text-[10px] uppercase tracking-wider text-slate-700">Version</p>
        <p className="text-xs text-slate-500">Pantau DS v1.0</p>
      </div>
    </aside>
  )
}

// ─── Section wrappers ─────────────────────────────────────────────────────────

function Section({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <section id={id.toLowerCase().replace(/[\s/&]+/g, "-")} className="scroll-mt-8 py-14">
      {children}
      <Separator className="mt-14 bg-white/[0.06]" />
    </section>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function DesignSystemPage() {
  const [activeSection, setActiveSection] = useState("Brand")

  return (
    <div className="flex min-h-screen bg-[#0d0f14] text-foreground">
      <DSNav active={activeSection} onSelect={setActiveSection} />

      <main className="min-w-0 flex-1 px-8 py-8 lg:px-16">

        {/* Header */}
        <div className="mb-16 border-b border-white/[0.07] pb-12">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-md bg-primary text-white shadow-lg shadow-primary/30">
              <Cctv className="size-5" />
            </span>
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-50">Pantau Design System</h1>
              <p className="text-sm text-slate-500">The source of truth for all Pantau UI decisions</p>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: "Dark-only", desc: "No light mode" },
              { label: "Geist Sans", desc: "Primary typeface" },
              { label: "Electric Violet", desc: "Brand primary" },
              { label: "Tailwind v4", desc: "Utility layer" },
            ].map((d) => (
              <div key={d.label} className="rounded-sm border border-white/[0.07] bg-card px-4 py-3">
                <p className="text-sm font-semibold text-slate-200">{d.label}</p>
                <p className="text-xs text-slate-600">{d.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── BRAND ─────────────────────────────────────────────────────── */}
        <Section id="Brand">
          <SectionHeading
            label="Brand"
            description="Core brand identity. Never alter the logo shape, color, or proportions."
          />
          <div className="grid gap-6 sm:grid-cols-2">
            {/* Logo lockup */}
            <div className="flex flex-col gap-4 rounded-sm border border-white/[0.07] bg-card p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">Primary Lockup</p>
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-md bg-primary text-white">
                  <Cctv className="size-5" />
                </span>
                <span className="text-2xl font-bold tracking-tight text-slate-50">Pantau</span>
              </div>
              <p className="text-xs text-slate-600">
                Icon on <code className="text-primary">bg-primary</code> rounded-md + wordmark in
                {" "}<code className="text-primary">font-bold tracking-tight text-slate-50</code>
              </p>
            </div>
            {/* Icon only */}
            <div className="flex flex-col gap-4 rounded-sm border border-white/[0.07] bg-card p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">Icon Only</p>
              <div className="flex items-center gap-4">
                <span className="flex size-10 items-center justify-center rounded-md bg-primary text-white shadow-lg shadow-primary/40">
                  <Cctv className="size-5" />
                </span>
                <span className="flex size-8 items-center justify-center rounded-md bg-primary text-white">
                  <Cctv className="size-4" />
                </span>
                <span className="flex size-6 items-center justify-center rounded-sm bg-primary text-white">
                  <Cctv className="size-3.5" />
                </span>
              </div>
              <p className="text-xs text-slate-600">
                Sizes: 40px (hero), 32px (sidebar), 24px (inline). Always on{" "}
                <code className="text-primary">bg-primary</code>.
              </p>
            </div>
          </div>
        </Section>

        {/* ── COLOR TOKENS ──────────────────────────────────────────────── */}
        <Section id="Color Tokens">
          <SectionHeading
            label="Color Tokens"
            description="All colors are defined as CSS custom properties in globals.css using OKLCH. Never use raw hex values in components — always reference a token."
          />

          <div className="mb-6 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">Surface & Text</p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              <Token name="bg-background" value="oklch(0.155 0.012 295)" swatch="oklch(0.155 0.012 295)" />
              <Token name="bg-card" value="oklch(0.205 0.014 295)" swatch="oklch(0.205 0.014 295)" />
              <Token name="bg-muted" value="oklch(0.265 0.016 295)" swatch="oklch(0.265 0.016 295)" />
              <Token name="text-foreground" value="oklch(0.97 0.004 295)" swatch="oklch(0.97 0.004 295)" />
              <Token name="text-muted-foreground" value="oklch(0.72 0.02 295)" swatch="oklch(0.72 0.02 295)" />
              <Token name="border-border" value="oklch(1 0 0 / 10%)" swatch="rgba(255,255,255,0.10)" />
            </div>
          </div>

          <div className="mb-6 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">Brand & Interactive</p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              <Token name="bg-primary" value="oklch(0.58 0.27 300) — Electric Violet" swatch="oklch(0.58 0.27 300)" />
              <Token name="text-primary-foreground" value="oklch(0.99 0.003 300)" swatch="oklch(0.99 0.003 300)" />
              <Token name="bg-accent" value="oklch(0.32 0.07 300)" swatch="oklch(0.32 0.07 300)" />
              <Token name="ring" value="oklch(0.58 0.27 300)" swatch="oklch(0.58 0.27 300)" />
              <Token name="bg-destructive" value="oklch(0.704 0.191 22)" swatch="oklch(0.704 0.191 22)" />
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">Status / Semantic</p>
            <div className="flex flex-wrap gap-3">
              {[
                { label: "Active", bg: "bg-emerald-500/15", text: "text-emerald-400", dot: "bg-emerald-400" },
                { label: "Warning", bg: "bg-amber-500/15", text: "text-amber-400", dot: "bg-amber-400" },
                { label: "Critical", bg: "bg-destructive/15", text: "text-destructive", dot: "bg-destructive" },
                { label: "Idle", bg: "bg-slate-500/15", text: "text-slate-400", dot: "bg-slate-400" },
                { label: "Info", bg: "bg-primary/15", text: "text-primary", dot: "bg-primary" },
              ].map((s) => (
                <div key={s.label} className={cn("flex items-center gap-2 rounded-sm px-3 py-1.5", s.bg)}>
                  <span className={cn("size-2 rounded-full", s.dot)} />
                  <span className={cn("text-xs font-semibold", s.text)}>{s.label}</span>
                </div>
              ))}
            </div>
            <CodeBlock
              className="mt-4"
              code={`{/* Status badge pattern */}
<div className="flex items-center gap-2 rounded-sm bg-emerald-500/15 px-3 py-1.5">
  <span className="size-2 rounded-full bg-emerald-400" />
  <span className="text-xs font-semibold text-emerald-400">Active</span>
</div>`}
            />
          </div>
        </Section>

        {/* ── TYPOGRAPHY ────────────────────────────────────────────────── */}
        <Section id="Typography">
          <SectionHeading
            label="Typography"
            description="Two typefaces only. Geist Sans for all prose, labels, and UI copy. Geist Mono retired — use Geist Sans for everything."
          />

          <div className="space-y-8">
            {/* Scale */}
            <div className="rounded-sm border border-white/[0.07] bg-card p-6">
              <p className="mb-6 text-xs font-semibold uppercase tracking-wider text-slate-600">Type Scale</p>
              <div className="space-y-6">
                {[
                  { label: "Page Title", size: "text-3xl", weight: "font-bold", tracking: "tracking-tight", preview: "Sentul Tower Phase 2", token: "text-3xl font-bold tracking-tight text-slate-50" },
                  { label: "Section Heading", size: "text-xl", weight: "font-bold", tracking: "tracking-tight", preview: "Command Center", token: "text-xl font-bold tracking-tight text-slate-50" },
                  { label: "Card Title", size: "text-sm", weight: "font-semibold", tracking: "", preview: "Progress Mingguan", token: "text-sm font-semibold text-foreground" },
                  { label: "Body", size: "text-sm", weight: "font-normal", tracking: "", preview: "Pilih orang yang boleh melihat dan mengelola proyek ini.", token: "text-sm text-foreground" },
                  { label: "Supporting", size: "text-xs", weight: "font-normal", tracking: "", preview: "Pimpinan selalu punya akses ke proyek ini.", token: "text-xs text-muted-foreground" },
                  { label: "Label / Tag", size: "text-[10px]", weight: "font-semibold", tracking: "uppercase tracking-wider", preview: "PROYEK AKTIF", token: "text-[10px] font-semibold uppercase tracking-wider text-slate-600" },
                ].map((t) => (
                  <div key={t.label} className="grid grid-cols-[180px_1fr] items-baseline gap-6 border-b border-white/[0.05] pb-6 last:border-0 last:pb-0">
                    <div>
                      <p className="text-xs font-semibold text-slate-400">{t.label}</p>
                      <code className="text-[10px] text-slate-700">{t.token}</code>
                    </div>
                    <p className={cn(t.size, t.weight, t.tracking, "text-slate-50")}>{t.preview}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Rules */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-sm border border-white/[0.07] bg-card p-5">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Line Heights</p>
                <ul className="space-y-2 text-sm text-slate-400">
                  <li><code className="text-primary">leading-tight</code> — headings, titles</li>
                  <li><code className="text-primary">leading-snug</code> — card labels, names</li>
                  <li><code className="text-primary">leading-relaxed</code> — body copy, descriptions</li>
                </ul>
              </div>
              <div className="rounded-sm border border-white/[0.07] bg-card p-5">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Weights in use</p>
                <ul className="space-y-2 text-sm text-slate-400">
                  <li><span className="font-bold text-slate-200">font-bold</span> — page titles, section headers</li>
                  <li><span className="font-semibold text-slate-200">font-semibold</span> — card titles, names, primary labels</li>
                  <li><span className="font-medium text-slate-200">font-medium</span> — interactive elements, CTAs</li>
                  <li><span className="font-normal text-slate-400">font-normal</span> — body, descriptions</li>
                </ul>
              </div>
            </div>
          </div>
        </Section>

        {/* ── SPACING & RADIUS ──────────────────────────────────────────── */}
        <Section id="Spacing & Radius">
          <SectionHeading
            label="Spacing & Radius"
            description="Use the Tailwind spacing scale. Never use arbitrary values like p-[13px]. Radius is defined via --radius token."
          />
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="rounded-sm border border-white/[0.07] bg-card p-5">
              <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-600">Spacing Reference</p>
              <div className="space-y-3">
                {[
                  { label: "Component internal padding", token: "px-3 py-2 / px-4 py-3" },
                  { label: "Section gap", token: "gap-4 / gap-6" },
                  { label: "Page content padding", token: "px-6 py-6 / px-8 py-8" },
                  { label: "Touch target min-height", token: "h-9 (36px) / h-10 (40px)" },
                  { label: "Icon sizes", token: "size-3.5 / size-4 / size-5" },
                ].map((s) => (
                  <div key={s.label} className="flex items-center justify-between gap-4 border-b border-white/[0.05] pb-3 last:border-0 last:pb-0">
                    <p className="text-xs text-slate-500">{s.label}</p>
                    <code className="shrink-0 rounded-sm bg-[#0a0c10] px-2 py-0.5 text-[11px] text-primary">{s.token}</code>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-sm border border-white/[0.07] bg-card p-5">
              <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-600">Border Radius</p>
              <div className="space-y-4">
                {[
                  { label: "rounded-sm", px: "4px", desc: "Buttons, inputs, tags" },
                  { label: "rounded-md", px: "8px", desc: "Cards, modals, popovers" },
                  { label: "rounded-lg", px: "10px", desc: "Brand icon containers" },
                  { label: "rounded-full", px: "9999px", desc: "Avatars, status dots" },
                ].map((r) => (
                  <div key={r.label} className="flex items-center gap-4">
                    <div
                      className="h-8 w-14 shrink-0 bg-primary/20 border border-primary/30"
                      style={{ borderRadius: r.px }}
                    />
                    <div>
                      <p className="text-xs font-semibold text-slate-300">{r.label} — {r.px}</p>
                      <p className="text-[11px] text-slate-600">{r.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Section>

        {/* ── COMPONENTS ────────────────────────────────────────────────── */}
        <Section id="Components">
          <SectionHeading
            label="Components"
            description="All UI primitives from shadcn/ui (Base UI under the hood). Copy the usage pattern — never hardcode colors into components."
          />

          <div className="space-y-10">

            {/* Buttons */}
            <div>
              <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-600">Buttons</p>
              <div className="rounded-sm border border-white/[0.07] bg-card p-6">
                <div className="flex flex-wrap items-center gap-3">
                  <Button>Lanjutkan</Button>
                  <Button variant="outline">Batal</Button>
                  <Button variant="ghost">Lihat Detail</Button>
                  <Button variant="destructive">Hapus</Button>
                  <Button disabled>Tidak tersedia</Button>
                  <Button size="sm">Kecil</Button>
                  <Button size="lg" className="gap-2">
                    Buat Proyek <ArrowRight className="size-4" />
                  </Button>
                </div>
                <CodeBlock
                  className="mt-5"
                  code={`<Button>Lanjutkan</Button>
<Button variant="outline">Batal</Button>
<Button variant="ghost">Lihat Detail</Button>
<Button variant="destructive">Hapus</Button>
<Button disabled>Tidak tersedia</Button>
<Button size="lg" className="gap-2">
  Buat Proyek <ArrowRight className="size-4" />
</Button>`}
                />
              </div>
            </div>

            {/* Inputs */}
            <div>
              <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-600">Inputs</p>
              <div className="rounded-sm border border-white/[0.07] bg-card p-6">
                <div className="flex max-w-sm flex-col gap-3">
                  <Input placeholder="Nama proyek…" />
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input className="pl-9" placeholder="Cari nama, peran, telepon…" />
                  </div>
                  <Input disabled placeholder="Dinonaktifkan" />
                </div>
                <CodeBlock
                  className="mt-5"
                  code={`<Input placeholder="Nama proyek…" />

{/* With icon */}
<div className="relative">
  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
  <Input className="pl-9" placeholder="Cari nama, peran, telepon…" />
</div>`}
                />
              </div>
            </div>

            {/* Badges */}
            <div>
              <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-600">Badges</p>
              <div className="rounded-sm border border-white/[0.07] bg-card p-6">
                <div className="flex flex-wrap items-center gap-3">
                  <Badge>Default</Badge>
                  <Badge variant="outline">Outline</Badge>
                  <Badge variant="secondary">Secondary</Badge>
                  <Badge className="gap-1 bg-emerald-500/15 text-emerald-400">
                    <span className="size-1.5 rounded-full bg-emerald-400" />
                    Aktif
                  </Badge>
                  <Badge className="gap-1 bg-amber-500/15 text-amber-400">
                    <span className="size-1.5 rounded-full bg-amber-400" />
                    Pending
                  </Badge>
                  <Badge className="gap-1 bg-destructive/15 text-destructive">
                    <span className="size-1.5 rounded-full bg-destructive" />
                    Kritis
                  </Badge>
                </div>
                <CodeBlock
                  className="mt-5"
                  code={`{/* Status badge */}
<Badge className="gap-1 bg-emerald-500/15 text-emerald-400">
  <span className="size-1.5 rounded-full bg-emerald-400" />
  Aktif
</Badge>`}
                />
              </div>
            </div>

            {/* Avatars */}
            <div>
              <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-600">Avatars</p>
              <div className="rounded-sm border border-white/[0.07] bg-card p-6">
                <div className="flex items-center gap-4">
                  {[
                    { initials: "BS", hue: 270 },
                    { initials: "SR", hue: 300 },
                    { initials: "AG", hue: 255 },
                    { initials: "DK", hue: 315 },
                  ].map((a) => (
                    <Avatar key={a.initials} className="size-9 rounded-full">
                      <AvatarFallback
                        style={{
                          backgroundColor: `oklch(0.34 0.08 ${a.hue})`,
                          color: `oklch(0.93 0.04 ${a.hue})`,
                        }}
                        className="rounded-full text-[13px] font-semibold"
                      >
                        {a.initials}
                      </AvatarFallback>
                    </Avatar>
                  ))}
                  {/* Cluster */}
                  <div className="flex -space-x-2">
                    {[270, 300, 255].map((hue, i) => (
                      <Avatar key={i} className="size-7 rounded-full ring-2 ring-card">
                        <AvatarFallback
                          style={{ backgroundColor: `oklch(0.34 0.08 ${hue})`, color: `oklch(0.93 0.04 ${hue})` }}
                          className="rounded-full text-[10px] font-semibold"
                        >
                          {["BS", "SR", "AG"][i]}
                        </AvatarFallback>
                      </Avatar>
                    ))}
                    <div className="flex size-7 items-center justify-center rounded-full bg-muted ring-2 ring-card">
                      <span className="text-[10px] font-semibold text-muted-foreground">+4</span>
                    </div>
                  </div>
                </div>
                <CodeBlock
                  className="mt-5"
                  code={`{/* Color-hashed avatar — hue constrained to 250–330 (violet→magenta band) */}
function avatarStyle(name: string) {
  let hash = 0
  for (let i = 0; i < name.length; i++)
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  const hue = 250 + (Math.abs(hash) % 80)
  return {
    backgroundColor: \`oklch(0.34 0.08 \${hue})\`,
    color: \`oklch(0.93 0.04 \${hue})\`,
  }
}

<Avatar className="size-9 rounded-full">
  <AvatarFallback style={avatarStyle(contact.name)} className="rounded-full text-[13px] font-semibold">
    {initials(contact.name)}
  </AvatarFallback>
</Avatar>`}
                />
              </div>
            </div>

            {/* Alerts */}
            <div>
              <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-600">Alert / Callout</p>
              <div className="rounded-sm border border-white/[0.07] bg-card p-6">
                <div className="flex flex-col gap-3 max-w-xl">
                  {[
                    { icon: Info, bg: "bg-primary/10", border: "border-primary/20", iconColor: "text-primary", textColor: "text-primary", label: "Info", body: "Pimpinan selalu punya akses ke proyek ini." },
                    { icon: CheckCircle, bg: "bg-emerald-500/10", border: "border-emerald-500/20", iconColor: "text-emerald-400", textColor: "text-emerald-400", label: "Berhasil", body: "Perubahan berhasil disimpan." },
                    { icon: AlertTriangle, bg: "bg-amber-500/10", border: "border-amber-500/20", iconColor: "text-amber-400", textColor: "text-amber-400", label: "Peringatan", body: "Anggaran hampir habis." },
                    { icon: AlertTriangle, bg: "bg-destructive/10", border: "border-destructive/20", iconColor: "text-destructive", textColor: "text-destructive", label: "Error", body: "Gagal menyimpan perubahan." },
                  ].map((a) => {
                    const Icon = a.icon
                    return (
                      <div key={a.label} className={cn("flex items-start gap-3 rounded-sm border p-3", a.bg, a.border)}>
                        <Icon className={cn("mt-0.5 size-4 shrink-0", a.iconColor)} />
                        <div>
                          <p className={cn("text-xs font-semibold", a.textColor)}>{a.label}</p>
                          <p className="text-xs text-muted-foreground">{a.body}</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Locked row */}
            <div>
              <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-600">Roster Row</p>
              <div className="rounded-sm border border-white/[0.07] bg-card p-6">
                <div className="flex max-w-lg flex-col divide-y divide-white/[0.06]">
                  {[
                    { name: "Bambang Sutrisno", role: "Pemilik Proyek", locked: true, selected: true },
                    { name: "Agus Pratama", role: "Pengawas Lapangan", locked: false, selected: true },
                    { name: "Dewi Kartika", role: "Subkontraktor", locked: false, selected: false },
                  ].map((r) => (
                    <div
                      key={r.name}
                      className={cn(
                        "flex items-center gap-3 py-3",
                        r.selected && !r.locked && "opacity-100",
                        !r.selected && "opacity-60"
                      )}
                    >
                      <div className={cn(
                        "flex size-5 shrink-0 items-center justify-center rounded-sm border transition-colors",
                        r.selected ? "border-primary bg-primary" : "border-white/20 bg-transparent",
                        r.locked && "opacity-50 cursor-not-allowed"
                      )}>
                        {r.selected && <Check className="size-3 text-white" />}
                      </div>
                      <Avatar className="size-8 rounded-full">
                        <AvatarFallback
                          style={{ backgroundColor: `oklch(0.34 0.08 ${270 + r.name.length % 80})`, color: `oklch(0.93 0.04 ${270})` }}
                          className="rounded-full text-[11px] font-semibold"
                        >
                          {r.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-slate-200">
                          {r.name}
                          {r.locked && <Lock className="size-3 text-slate-600" />}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">{r.role}</p>
                      </div>
                      {r.locked && (
                        <span className="text-[10px] font-medium text-slate-700">Selalu disertakan</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Section>

        {/* ── PATTERNS ──────────────────────────────────────────────────── */}
        <Section id="Patterns">
          <SectionHeading
            label="Patterns"
            description="Repeating structural patterns used throughout the app. Copy these exactly."
          />
          <div className="space-y-8">

            {/* Sticky header */}
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Sticky Header / Footer</p>
              <CodeBlock code={`{/* Sticky frosted header */}
<header className="sticky top-0 z-20 border-b border-white/[0.07] bg-background/80 backdrop-blur">
  {/* content */}
</header>

{/* Sticky footer CTA */}
<footer className="sticky bottom-0 z-20 border-t border-white/[0.07] bg-background/90 backdrop-blur">
  {/* content */}
</footer>`} />
            </div>

            {/* Empty state */}
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Empty State</p>
              <div className="mb-4 flex max-w-sm flex-col items-center gap-4 rounded-sm border border-white/[0.07] bg-card py-12 text-center">
                <div className="flex size-10 items-center justify-center rounded-md bg-muted text-muted-foreground">
                  <Users className="size-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-slate-200">Belum ada orang untuk dipilih</p>
                  <p className="text-xs text-muted-foreground">Tambahkan anggota tim ke direktori dulu.</p>
                </div>
                <Button variant="outline" size="sm" className="gap-2">
                  Buka Direktori <ArrowRight className="size-3.5" />
                </Button>
              </div>
              <CodeBlock code={`<div className="flex flex-col items-center gap-4 py-12 text-center">
  <div className="flex size-10 items-center justify-center rounded-md bg-muted text-muted-foreground">
    <SomeIcon className="size-5" />
  </div>
  <div className="space-y-1">
    <p className="text-sm font-bold text-slate-200">State title</p>
    <p className="text-xs text-muted-foreground">Supporting explanation.</p>
  </div>
  <Button variant="outline" size="sm">Primary action</Button>
</div>`} />
            </div>

            {/* KPI card */}
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-600">KPI Card</p>
              <div className="mb-4 grid max-w-sm grid-cols-2 gap-3">
                {[
                  { label: "Progress", value: "68%", delta: "+3% minggu ini", positive: true },
                  { label: "Issues Terbuka", value: "12", delta: "+2 baru", positive: false },
                ].map((k) => (
                  <div key={k.label} className="rounded-sm border border-white/[0.07] bg-card p-4">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">{k.label}</p>
                    <p className="mt-1 text-2xl font-bold tracking-tight text-slate-50">{k.value}</p>
                    <p className={cn("mt-1 text-[11px] font-medium", k.positive ? "text-emerald-400" : "text-amber-400")}>
                      {k.delta}
                    </p>
                  </div>
                ))}
              </div>
              <CodeBlock code={`<div className="rounded-sm border border-white/[0.07] bg-card p-4">
  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
    {label}
  </p>
  <p className="mt-1 text-2xl font-bold tracking-tight text-slate-50">{value}</p>
  <p className="mt-1 text-[11px] font-medium text-emerald-400">{delta}</p>
</div>`} />
            </div>

            {/* Section sub-header */}
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Group / Section Sub-header</p>
              <CodeBlock code={`{/* Sticky group sub-header inside a scrollable list */}
<div className="sticky top-[153px] z-10 flex items-center justify-between gap-3
     border-b border-border bg-background/95 py-2.5 backdrop-blur">
  <div className="flex items-center gap-2">
    <h2 className="text-sm font-semibold text-foreground">{groupName}</h2>
    <span className="text-xs text-muted-foreground">{count}</span>
  </div>
  <button className="text-[13px] font-medium text-primary hover:underline">
    Pilih semua
  </button>
</div>`} />
            </div>
          </div>
        </Section>

        {/* ── COPYWRITING ───────────────────────────────────────────────── */}
        <Section id="Copywriting">
          <SectionHeading
            label="Copywriting"
            description="Voice and tone rules for all in-app copy. Indonesian language primary. Plain, direct, human."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                rule: "Titles are questions or direct actions",
                good: "Siapa yang ada di tim ini?",
                bad: "Pilih Tim Proyek",
                note: "Questions orient the user. Noun phrases feel like form labels."
              },
              {
                rule: "Empty states explain what to do next",
                good: "Tambahkan anggota tim ke direktori dulu, lalu kembali ke sini.",
                bad: "Tidak ada data.",
                note: "Always tell the user their next move."
              },
              {
                rule: "CTAs are verbs, not nouns",
                good: "Lanjutkan · Buat Proyek · Hapus pencarian",
                bad: "Lanjut · Proyek Baru · Pencarian",
                note: "Verbs tell you what happens. Nouns don't."
              },
              {
                rule: "Status labels are lowercase except proper nouns",
                good: "Aktif · Perubahan tersimpan · Selalu disertakan",
                bad: "AKTIF · TERSIMPAN OTOMATIS · OTOMATIS",
                note: "Uppercase shouting reads as system noise, not human writing."
              },
              {
                rule: "Numbers get context",
                good: "3 orang dipilih · 12 issues terbuka",
                bad: "3 · 12",
                note: "A number alone is ambiguous. Always add the unit."
              },
              {
                rule: "Errors speak plainly",
                good: "Gagal menyimpan. Coba lagi.",
                bad: "Error 500: Internal Server Error",
                note: "Users don't need to know the error code. They need to know what to do."
              },
            ].map((r) => (
              <div key={r.rule} className="rounded-sm border border-white/[0.07] bg-card p-5">
                <p className="mb-3 text-xs font-bold text-slate-300">{r.rule}</p>
                <div className="space-y-2">
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 size-3.5 shrink-0 rounded-full bg-emerald-500/20 text-center text-[9px] leading-[14px] text-emerald-400">✓</span>
                    <p className="text-xs text-emerald-400">{r.good}</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 size-3.5 shrink-0 rounded-full bg-red-500/20 text-center text-[9px] leading-[14px] text-red-400">✗</span>
                    <p className="text-xs text-red-400/70 line-through">{r.bad}</p>
                  </div>
                </div>
                <p className="mt-3 text-[11px] text-slate-600">{r.note}</p>
              </div>
            ))}
          </div>
        </Section>

        {/* ── DO / DON'T ────────────────────────────────────────────────── */}
        <Section id="Do / Don't">
          <SectionHeading
            label="Do / Don't"
            description="Hard rules. These are not preferences — they are constraints that keep the system coherent."
          />
          <div className="space-y-3">
            {[
              { do: "Always use semantic color tokens (bg-primary, text-muted-foreground)", dont: "Hardcode hex/rgb values in component className" },
              { do: "Use oklch() for any custom color values", dont: "Use hex, rgb, or hsl — they do not interpolate correctly with OKLCH tokens" },
              { do: "Constrain avatar hues to 250–330 (violet→magenta band)", dont: "Let avatar hues span the full 0–360 range — it fights the brand" },
              { do: "Use rounded-sm for interactive elements, rounded-md for cards", dont: "Mix arbitrary border-radius values (rounded-[6px] etc.)" },
              { do: "Keep the sidebar background as #0d0f14 (one step darker than bg-card)", dont: "Use bg-card or bg-background for the sidebar — loses depth" },
              { do: "Geist Sans for all text", dont: "Geist Mono, monospace, or any system font stack in component code" },
              { do: "Dark-only. Force <html className='dark'>", dont: "Add light mode tokens or a theme toggle" },
              { do: "Framer Motion for view transitions (AnimatePresence + motion.div)", dont: "CSS transitions or keyframes for page-level animations" },
            ].map((r, i) => (
              <div key={i} className="grid grid-cols-2 gap-3">
                <div className="flex items-start gap-3 rounded-sm border border-emerald-500/20 bg-emerald-500/[0.05] p-4">
                  <Check className="mt-0.5 size-4 shrink-0 text-emerald-400" />
                  <p className="text-sm text-slate-300">{r.do}</p>
                </div>
                <div className="flex items-start gap-3 rounded-sm border border-red-500/20 bg-red-500/[0.05] p-4">
                  <span className="mt-0.5 shrink-0 text-sm text-red-400">✗</span>
                  <p className="text-sm text-slate-500">{r.dont}</p>
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* Footer */}
        <div className="py-12 text-center">
          <div className="flex items-center justify-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-sm bg-primary text-white">
              <Cctv className="size-3.5" />
            </span>
            <span className="text-sm font-bold text-slate-500">Pantau Design System v1.0</span>
          </div>
          <p className="mt-2 text-xs text-slate-700">Built with shadcn/ui · Tailwind CSS v4 · Geist · Framer Motion</p>
        </div>

      </main>
    </div>
  )
}

// needed for empty-state pattern example in Patterns section
function Users({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z" />
    </svg>
  )
}
