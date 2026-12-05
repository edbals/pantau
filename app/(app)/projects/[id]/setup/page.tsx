'use client'

import {
  useMemo,
  useState,
  type ComponentType,
  type SVGProps,
} from 'react'
import {
  ArrowRight,
  ArrowUpDown,
  Lock,
  Mail,
  Search,
  UserPlus,
  X,
} from 'lucide-react'

import Link from 'next/link'

import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

/* -------------------------------------------------------------------------- */
/* Types (mirrors §3 of the spec)                                             */
/* -------------------------------------------------------------------------- */

interface Contact {
  id: string
  org_id: string
  name: string
  role: string
  email: string | null
  has_whatsapp: boolean
  has_telegram: boolean
  country_code: string
  phone: string
  custom_attributes: Record<string, unknown>
  created_by: string | null
  created_at: string
  updated_at: string
}

/* -------------------------------------------------------------------------- */
/* Inlined stand-ins for the engineering primitives (§4).                     */
/* In the repo these come from:                                               */
/*   @/components/ui/AutosaveIndicator                                        */
/*   @/components/icons/BrandIcons                                            */
/*   @/components/map/contacts                                                */
/* -------------------------------------------------------------------------- */

type AutosaveStatus = 'idle' | 'saving' | 'saved'

function AutosaveIndicator({ status }: { status: AutosaveStatus }) {
  const label =
    status === 'saving'
      ? 'Menyimpan…'
      : status === 'saved'
        ? 'Perubahan tersimpan'
        : 'Belum ada perubahan'
  return (
    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
      <span
        className={cn(
          'size-1.5 rounded-full',
          status === 'saving'
            ? 'animate-pulse bg-primary'
            : status === 'saved'
              ? 'bg-primary'
              : 'bg-muted-foreground/30',
        )}
      />
      {label}
    </div>
  )
}

type BrandIconProps = SVGProps<SVGSVGElement> & { size?: number; title?: string }

function WhatsAppIcon({ size = 16, title, ...props }: BrandIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden={title ? undefined : true}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.86 9.86 0 0 0 4.79 1.22c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2Zm5.8 14.01c-.25.69-1.43 1.32-1.97 1.4-.53.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.02-1.3-4.99-4.34-5.14-4.54-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.6-.38.8-.38.2 0 .4 0 .57.01.18.01.43-.07.67.51.25.6.85 2.08.92 2.23.07.15.12.33.02.53-.1.2-.15.33-.3.5-.15.18-.31.4-.45.53-.15.15-.3.31-.13.6.17.3.76 1.25 1.63 2.02 1.12.99 2.06 1.3 2.36 1.45.3.15.47.13.65-.08.18-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.71.81 2.01.96.3.15.5.22.57.35.07.13.07.74-.18 1.43Z" />
    </svg>
  )
}

function TelegramIcon({ size = 16, title, ...props }: BrandIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden={title ? undefined : true}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      <path d="M21.94 4.6 18.9 19.04c-.23 1.01-.83 1.26-1.68.79l-4.64-3.42-2.24 2.16c-.25.25-.46.46-.94.46l.33-4.73 8.6-7.77c.37-.33-.08-.52-.58-.19l-10.63 6.7-4.58-1.43c-1-.31-1.01-1 .21-1.48l17.9-6.9c.83-.31 1.56.2 1.29 1.48Z" />
    </svg>
  )
}

const CONTACT_ROLES = ['Subkontraktor', 'Pengawas', 'Field Manager'] as const

const LEADERSHIP_KEYWORDS = [
  'ceo',
  'project manager',
  'direktur',
  'pemilik',
  'pimpinan',
  'owner',
]

function isLeadershipRole(role: string): boolean {
  const r = role.toLowerCase()
  if (r.includes('field manager')) return false
  return LEADERSHIP_KEYWORDS.some((kw) => r.includes(kw))
}

function whatsappUrlFor(c: Contact): string {
  return `https://wa.me/${c.country_code.replace('+', '')}${c.phone}`
}

function telegramUrlFor(c: Contact): string {
  return `https://t.me/${c.country_code.replace('+', '')}${c.phone}`
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

type Group = 'Pimpinan' | 'Pengawas' | 'Subkontraktor' | 'Lainnya'
const GROUP_ORDER: Group[] = [
  'Pimpinan',
  'Pengawas',
  'Subkontraktor',
  'Lainnya',
]

function groupFor(c: Contact): Group {
  if (isLeadershipRole(c.role)) return 'Pimpinan'
  const r = c.role.toLowerCase()
  if (r.includes('pengawas')) return 'Pengawas'
  if (r.includes('subkontraktor') || r.includes('subkon')) return 'Subkontraktor'
  return 'Lainnya'
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

// Deterministic brand-tinted hue from the name for color-hashed avatars.
// Constrained to a violet→magenta band (250–330) so avatars stay in the
// Pantau brand family instead of drifting across the full spectrum.
function avatarStyle(name: string) {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  const hue = 250 + (Math.abs(hash) % 80)
  return {
    backgroundColor: `oklch(0.34 0.08 ${hue})`,
    color: `oklch(0.93 0.04 ${hue})`,
  }
}

type SortKey = 'name' | 'role' | 'recent'

/* -------------------------------------------------------------------------- */
/* Mock roster                                                                */
/* -------------------------------------------------------------------------- */

const NOW = Date.parse('2026-06-12T08:00:00Z')
function mk(
  id: string,
  name: string,
  role: string,
  opts: Partial<Contact> = {},
): Contact {
  return {
    id,
    org_id: 'org_1',
    name,
    role,
    email: `${name.toLowerCase().replace(/\s+/g, '.')}@pantau.id`,
    has_whatsapp: true,
    has_telegram: false,
    country_code: '+62',
    phone: '81234567890',
    custom_attributes: {},
    created_by: 'u_1',
    created_at: new Date(NOW).toISOString(),
    updated_at: new Date(NOW).toISOString(),
    ...opts,
  }
}

const ROSTER: Contact[] = [
  mk('c1', 'Budi Santoso', 'Direktur Utama', { has_telegram: true }),
  mk('c2', 'Siti Rahayu', 'Project Manager', { has_telegram: true }),
  mk('c3', 'Agus Pratama', 'Pengawas Lapangan', { email: null }),
  mk('c4', 'Dewi Lestari', 'Pengawas K3'),
  mk('c5', 'Rudi Hartono', 'Pengawas Struktur', { has_telegram: true }),
  mk('c6', 'Eko Wijaya', 'Pengawas MEP', { has_whatsapp: false }),
  mk('c7', 'Andi Kurniawan', 'Subkontraktor Beton', { has_telegram: true }),
  mk('c8', 'Maya Putri', 'Subkontraktor Baja'),
  mk('c9', 'Joko Susilo', 'Subkontraktor Plumbing', { email: null }),
  mk('c10', 'Rina Wati', 'Field Manager', { has_telegram: true }),
  mk('c11', 'Hendra Gunawan', 'Logistik'),
  mk('c12', 'Lina Marlina', 'Administrasi', { has_whatsapp: false }),
  mk('c13', 'Bambang Sutrisno', 'Pemilik Proyek', { has_telegram: true }),
  mk('c14', 'Fitri Handayani', 'Surveyor'),
]

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function ProjectSetupPage() {
  // Toggle to preview the empty-roster dead end CTA.
  const [roster] = useState<Contact[]>(ROSTER)

  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortKey>('name')
  const [autosave, setAutosave] = useState<AutosaveStatus>('idle')

  // Leadership is auto-selected + locked (reconciled with the Map behaviour).
  const lockedIds = useMemo(
    () => new Set(roster.filter((c) => isLeadershipRole(c.role)).map((c) => c.id)),
    [roster],
  )

  const [selected, setSelected] = useState<Set<string>>(() => new Set(lockedIds))

  function simulateAutosave() {
    setAutosave('saving')
    window.setTimeout(() => setAutosave('saved'), 600)
  }

  function toggle(id: string) {
    if (lockedIds.has(id)) return
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
    simulateAutosave()
  }

  // Filter + sort the roster.
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const rows = roster.filter((c) => {
      if (!q) return true
      return (
        c.name.toLowerCase().includes(q) ||
        c.role.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        (c.email?.toLowerCase().includes(q) ?? false)
      )
    })
    const sorted = [...rows].sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name)
      if (sort === 'role') return a.role.localeCompare(b.role)
      return Date.parse(b.updated_at) - Date.parse(a.updated_at)
    })
    return sorted
  }, [roster, query, sort])

  // Bucket into groups, preserving GROUP_ORDER.
  const grouped = useMemo(() => {
    const map = new Map<Group, Contact[]>()
    for (const g of GROUP_ORDER) map.set(g, [])
    for (const c of filtered) map.get(groupFor(c))!.push(c)
    return GROUP_ORDER.map((g) => ({ group: g, rows: map.get(g)! })).filter(
      (s) => s.rows.length > 0,
    )
  }, [filtered])

  // Summary counts.
  const summary = useMemo(() => {
    const chosen = roster.filter((c) => selected.has(c.id))
    const counts: Record<Group, number> = {
      Pimpinan: 0,
      Pengawas: 0,
      Subkontraktor: 0,
      Lainnya: 0,
    }
    for (const c of chosen) counts[groupFor(c)]++
    return { total: chosen.length, counts }
  }, [roster, selected])

  function groupSelectionState(rows: Contact[]) {
    const selectable = rows.filter((c) => !lockedIds.has(c.id))
    if (selectable.length === 0) return 'locked' as const
    const sel = selectable.filter((c) => selected.has(c.id)).length
    if (sel === 0) return 'none' as const
    if (sel === selectable.length) return 'all' as const
    return 'some' as const
  }

  function toggleGroup(rows: Contact[]) {
    const selectable = rows.filter((c) => !lockedIds.has(c.id))
    const state = groupSelectionState(rows)
    setSelected((prev) => {
      const next = new Set(prev)
      if (state === 'all') {
        for (const c of selectable) next.delete(c.id)
      } else {
        for (const c of selectable) next.add(c.id)
      }
      return next
    })
    simulateAutosave()
  }

  const isEmptyRoster = roster.length === 0

  return (
    <div className="flex min-h-full flex-col bg-background text-foreground">
      {/* ---------------------------------------------------------------- */}
      {/* Sticky header                                                    */}
      {/* ---------------------------------------------------------------- */}
      <header className="sticky top-0 z-20 border-b border-border bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
          {/* Top row: autosave (brand lives in the app sidebar) */}
          <div className="flex h-10 items-center justify-end gap-4">
            <AutosaveIndicator status={autosave} />
          </div>

          <Separator />

          {/* Title + search */}
          <div className="flex flex-col gap-4 py-5">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1.5">
                <h1 className="text-balance text-2xl font-bold leading-tight tracking-tight">
                  Siapa yang ada di tim ini?
                </h1>
                <p className="text-pretty text-[15px] leading-relaxed text-muted-foreground">
                  Pilih orang yang boleh melihat dan mengelola proyek ini.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari nama, peran, telepon, atau email…"
                  aria-label="Cari kontak"
                  className="h-9 pl-9 pr-9"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Hapus pencarian"
                    className="absolute right-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  >
                    <X className="size-3.5" />
                  </button>
                ) : null}
              </div>

              <Select
                value={sort}
                onValueChange={(v) => setSort(v as SortKey)}
              >
                <SelectTrigger
                  aria-label="Urutkan"
                  className="h-9 w-[168px] gap-1.5 text-xs"
                >
                  <ArrowUpDown className="size-3.5 text-muted-foreground" />
                  <SelectValue>
                    {(value: string) =>
                      value === 'role'
                        ? 'Urutkan: Peran'
                        : value === 'recent'
                          ? 'Urutkan: Terbaru'
                          : 'Urutkan: Nama'
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="name" className="text-sm">
                    Nama
                  </SelectItem>
                  <SelectItem value="role" className="text-sm">
                    Peran
                  </SelectItem>
                  <SelectItem value="recent" className="text-sm">
                    Terbaru
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </header>

      {/* ---------------------------------------------------------------- */}
      {/* Body                                                             */}
      {/* ---------------------------------------------------------------- */}
      <main className="flex-1">
        <div className="mx-auto w-full max-w-3xl px-4 pb-28 sm:px-6">
          {!isEmptyRoster && (
            <div className="py-3">
              <SelectionSummary total={summary.total} counts={summary.counts} />
            </div>
          )}
          {isEmptyRoster ? (
            <EmptyRoster />
          ) : grouped.length === 0 ? (
            <NoResults query={query} onClear={() => setQuery('')} />
          ) : (
            <div className="divide-y divide-border">
              {grouped.map(({ group, rows }) => {
                const state = groupSelectionState(rows)
                const locked = group === 'Pimpinan'
                return (
                  <section key={group}>
                    {/* Group header */}
                    <div className="sticky top-[153px] z-10 flex items-center justify-between gap-3 border-b border-border bg-background/95 py-2.5 backdrop-blur">
                      <div className="flex items-center gap-2">
                        <h2 className="text-sm font-semibold text-foreground">
                          {group}
                        </h2>
                        <span className="text-xs text-muted-foreground">
                          {rows.length}
                        </span>
                        {locked ? (
                          <Lock className="size-3 text-muted-foreground" />
                        ) : null}
                      </div>

                      {locked ? (
                        <span className="text-xs text-muted-foreground/70">
                          Selalu disertakan
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => toggleGroup(rows)}
                          className="text-[13px] font-medium text-primary transition-colors hover:underline"
                        >
                          {state === 'all' ? 'Hapus semua' : 'Pilih semua'}
                        </button>
                      )}
                    </div>

                    {/* Rows */}
                    <ul>
                      {rows.map((c) => (
                        <ContactRow
                          key={c.id}
                          contact={c}
                          checked={selected.has(c.id)}
                          locked={lockedIds.has(c.id)}
                          onToggle={() => toggle(c.id)}
                        />
                      ))}
                    </ul>
                  </section>
                )
              })}
            </div>
          )}
        </div>
      </main>

      {/* ---------------------------------------------------------------- */}
      {/* Sticky footer CTA                                                */}
      {/* ---------------------------------------------------------------- */}
      <footer className="sticky bottom-0 z-20 border-t border-border bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <p className="text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">
              {summary.total}
            </span>{' '}
            orang dipilih
          </p>
          <Button
            disabled={summary.total === 0}
            size="lg"
            className="gap-2 font-semibold"
            onClick={() => {
              // In the repo: flush debounced PUT /api/v1/projects/[id]/team,
              // then router.push(`/projects/${id}/map`).
              simulateAutosave()
            }}
          >
            Lanjutkan
            <ArrowRight className="size-4" />
          </Button>
        </div>
      </footer>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Selection summary                                                          */
/* -------------------------------------------------------------------------- */

function SelectionSummary({
  total,
  counts,
}: {
  total: number
  counts: Record<Group, number>
}) {
  const parts = GROUP_ORDER.filter((g) => counts[g] > 0).map(
    (g) => `${counts[g]} ${g}`,
  )
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-muted-foreground">
      <span className="font-semibold text-foreground">
        {total} dipilih
      </span>
      {parts.length > 0 ? (
        <>
          <span className="text-muted-foreground/30">·</span>
          <span>{parts.join(' · ')}</span>
        </>
      ) : null}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Contact row                                                                */
/* -------------------------------------------------------------------------- */

function ChannelChip({
  icon: Icon,
  label,
  href,
}: {
  icon: ComponentType<{ size?: number; className?: string }>
  label: string
  href?: string
}) {
  const content = (
    <span className="flex size-7 items-center justify-center rounded-sm border border-border text-muted-foreground transition-colors hover:border-foreground/30 hover:bg-accent hover:text-foreground">
      <Icon size={14} />
      <span className="sr-only">{label}</span>
    </span>
  )
  if (!href) return content
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      onClick={(e) => e.stopPropagation()}
      aria-label={label}
    >
      {content}
    </a>
  )
}

function ContactRow({
  contact,
  checked,
  locked,
  onToggle,
}: {
  contact: Contact
  checked: boolean
  locked: boolean
  onToggle: () => void
}) {
  const row = (
    <li>
      <div
        role="button"
        tabIndex={locked ? -1 : 0}
        aria-pressed={checked}
        aria-disabled={locked}
        onClick={onToggle}
        onKeyDown={(e) => {
          if (locked) return
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onToggle()
          }
        }}
        className={cn(
          'group flex min-h-[44px] items-center gap-3 px-1 py-2 outline-none transition-colors',
          locked
            ? 'cursor-not-allowed'
            : 'cursor-pointer hover:bg-accent focus-visible:bg-accent',
          checked && !locked && 'bg-accent/40',
        )}
      >
        <Checkbox
          checked={checked}
          disabled={locked}
          tabIndex={-1}
          aria-label={`Pilih ${contact.name}`}
          className="ml-1 shrink-0"
        />

        <Avatar className="size-9 shrink-0 rounded-full">
          <AvatarFallback
            style={avatarStyle(contact.name)}
            className="rounded-full text-[13px] font-semibold"
          >
            {initials(contact.name)}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-semibold leading-snug text-foreground">
              {contact.name}
            </span>
            {locked ? <Lock className="size-3 shrink-0 text-muted-foreground" /> : null}
          </div>
          <span className="block truncate text-xs leading-relaxed text-muted-foreground">
            {contact.role}
            {contact.phone ? (
              <span className="text-muted-foreground/50">
                {' · '}
                {contact.country_code} {contact.phone}
              </span>
            ) : null}
          </span>
        </div>

        {/* Channel chips — revealed on hover/focus on pointer devices */}
        <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 max-sm:opacity-100">
          {contact.has_whatsapp ? (
            <ChannelChip
              icon={WhatsAppIcon}
              label={`WhatsApp ${contact.name}`}
              href={whatsappUrlFor(contact)}
            />
          ) : null}
          {contact.has_telegram ? (
            <ChannelChip
              icon={TelegramIcon}
              label={`Telegram ${contact.name}`}
              href={telegramUrlFor(contact)}
            />
          ) : null}
          {contact.email ? (
            <ChannelChip
              icon={Mail}
              label={`Email ${contact.name}`}
              href={`mailto:${contact.email}`}
            />
          ) : null}
        </div>
      </div>
    </li>
  )

  if (!locked) return row

  // Locked leadership rows explain why they can't be unselected.
  return (
    <Tooltip>
      <TooltipTrigger render={row} />
      <TooltipContent
        side="top"
        className="max-w-[240px] text-xs leading-relaxed"
      >
        Pimpinan selalu punya akses ke proyek ini, jadi tidak bisa dilepas di
        sini.
      </TooltipContent>
    </Tooltip>
  )
}

/* -------------------------------------------------------------------------- */
/* Empty / no-results states                                                  */
/* -------------------------------------------------------------------------- */

function EmptyRoster() {
  return (
    <div className="flex flex-col items-center justify-center gap-5 py-24 text-center">
      <div className="flex size-12 items-center justify-center rounded-lg border border-border bg-card">
        <UserPlus className="size-5 text-muted-foreground" />
      </div>
      <div className="space-y-1.5">
        <h2 className="text-lg font-bold tracking-tight">
          Belum ada orang untuk dipilih
        </h2>
        <p className="mx-auto max-w-sm text-pretty text-[15px] leading-relaxed text-muted-foreground">
          Tambahkan anggota tim ke direktori dulu, lalu kembali ke sini untuk
          menambahkannya ke proyek.
        </p>
      </div>
      <Button
        render={
          <Link href="/dashboard">
            Kembali ke dashboard
            <ArrowRight className="size-4" />
          </Link>
        }
        className="gap-2"
      />
    </div>
  )
}

function NoResults({
  query,
  onClear,
}: {
  query: string
  onClear: () => void
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
      <div className="flex size-12 items-center justify-center rounded-lg border border-border bg-card">
        <Search className="size-5 text-muted-foreground" />
      </div>
      <div className="space-y-1.5">
        <h2 className="text-lg font-bold tracking-tight">
          Tidak ada yang cocok
        </h2>
        <p className="text-[15px] text-muted-foreground">
          Tidak ada orang yang cocok dengan &ldquo;{query}&rdquo;.
        </p>
      </div>
      <Button variant="outline" onClick={onClear} className="gap-2">
        <X className="size-4" />
        Hapus pencarian
      </Button>
    </div>
  )
}
