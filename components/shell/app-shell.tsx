'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  Cctv, LayoutDashboard, ClipboardCheck, FileStack, Map, PenTool, Building2,
  BookOpen, AlertTriangle, Users, Layers, Home, Palette, HardHat, LogOut,
  Menu, X, ChevronsUpDown, Contact, Plus, Settings,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import SyncBadge from '@/components/offline/sync-badge'
import type { UserRole, ProjectStatus } from '@/lib/types/database'

export interface ShellProject {
  id: string
  name: string
  project_code: string
  status: ProjectStatus
  unit_count: number
}

interface NavItem {
  href: string
  label: string
  sublabel: string
  icon: React.ElementType
  /** Marks views that still run on sample data (no backend yet). */
  preview?: boolean
}

const ROLE_LABELS: Record<UserRole, string> = {
  owner: 'Pemilik',
  project_manager: 'Manajer Proyek',
  koordinator: 'Koordinator',
  pengawas: 'Pengawas',
}

const SETTINGS_NAV: NavItem = { href: '/pengaturan', label: 'Pengaturan', sublabel: 'Profil & notifikasi', icon: Settings }

function globalNav(role: UserRole): NavItem[] {
  return [...baseGlobalNav(role), SETTINGS_NAV]
}

function baseGlobalNav(role: UserRole): NavItem[] {
  switch (role) {
    case 'owner':
    case 'project_manager':
      return [
        { href: '/dashboard', label: 'Command Center', sublabel: 'KPI & aktivitas', icon: LayoutDashboard },
        { href: '/review', label: 'Antrian Review', sublabel: 'Approve & deny', icon: ClipboardCheck },
        { href: '/spk', label: 'Template SPK', sublabel: 'Tahap & subtask', icon: FileStack },
      ]
    case 'koordinator':
      return [
        { href: '/dashboard', label: 'Command Center', sublabel: 'KPI & aktivitas', icon: LayoutDashboard },
        { href: '/review', label: 'Antrian Review', sublabel: 'Approve & deny', icon: ClipboardCheck },
      ]
    case 'pengawas':
      return [
        { href: '/lapangan', label: 'Tugas Saya', sublabel: 'Unit & laporan', icon: HardHat },
      ]
  }
}

function projectNav(role: UserRole, id: string): NavItem[] {
  const base = `/projects/${id}`
  const progress: NavItem = { href: base, label: 'Progres Unit', sublabel: 'Peta & detail unit', icon: Map }
  const studio: NavItem = { href: `${base}/map`, label: 'Map Studio', sublabel: 'Edit denah lokasi', icon: PenTool }
  const roster: NavItem = { href: `${base}/roster`, label: 'Roster', sublabel: 'Personel & akses', icon: Users }
  const denah: NavItem = { href: `${base}/denah`, label: 'Denah Unit', sublabel: 'Blueprint & issues', icon: Building2, preview: true }
  const log: NavItem = { href: `${base}/log`, label: 'Log Harian', sublabel: 'Entri & laporan', icon: BookOpen, preview: true }
  const issues: NavItem = { href: `${base}/issues`, label: 'Issues', sublabel: 'Masalah lapangan', icon: AlertTriangle, preview: true }
  const zones: NavItem = { href: `${base}/zones`, label: 'Peta Zona', sublabel: 'Zona & progress', icon: Layers, preview: true }
  const setup: NavItem = { href: `${base}/setup`, label: 'Kontak Tim', sublabel: 'WhatsApp & Telegram', icon: Contact, preview: true }

  switch (role) {
    case 'owner':
    case 'project_manager':
      return [progress, studio, roster, denah, log, issues, zones, setup]
    case 'koordinator':
      // Sample-data (Contoh) pages are only shown to owner / PM.
      return [progress, roster]
    case 'pengawas':
      // Pengawas work from "Tugas Saya" (/lapangan), which is in the global nav.
      return []
  }
}

const PLAYGROUND: NavItem[] = [
  { href: '/landing', label: 'Landing Page', sublabel: 'Marketing', icon: Home },
  { href: '/v2', label: 'Version 2.0', sublabel: 'Spatial beta', icon: Layers },
  { href: '/design-system', label: 'Design System', sublabel: 'Tokens & docs', icon: Palette },
]

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]!.toUpperCase()).join('') || '?'
}

function isActive(pathname: string, href: string, exactOnly: boolean) {
  if (exactOnly) return pathname === href
  return pathname === href || pathname.startsWith(href + '/')
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────

function NavLink({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate?: () => void }) {
  const Icon = item.icon
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={cn(
        'group relative flex w-full items-center gap-3 rounded-sm px-3 py-2 text-left transition-colors duration-150 active:scale-[0.98]',
        active ? 'text-primary' : 'text-slate-500 hover:bg-white/[0.04] hover:text-slate-300',
      )}
    >
      {active && (
        <motion.div
          layoutId="sidebar-active"
          className="absolute inset-0 rounded-sm bg-primary/15"
          transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
        />
      )}
      <Icon className={cn('relative size-4 shrink-0', active ? 'text-primary' : 'text-slate-600 group-hover:text-slate-400')} />
      <div className="relative min-w-0 flex-1">
        <p className={cn('flex items-center gap-1.5 text-[13px] font-semibold', active ? 'text-primary' : 'text-slate-300')}>
          {item.label}
          {item.preview && (
            <span className="rounded-sm bg-white/[0.06] px-1 py-px text-[8px] font-bold uppercase tracking-wider text-slate-500">
              Contoh
            </span>
          )}
        </p>
        <p className="text-[10px] text-slate-600">{item.sublabel}</p>
      </div>
      {active && <div className="relative ml-auto size-1.5 rounded-full bg-primary" />}
    </Link>
  )
}

function Sidebar({
  user, projects, currentProject, onNavigate,
}: {
  user: { name: string; role: UserRole }
  projects: ShellProject[]
  currentProject: ShellProject | null
  onNavigate?: () => void
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [pickerOpen, setPickerOpen] = useState(false)
  const isLeader = user.role === 'owner' || user.role === 'project_manager'

  const global = globalNav(user.role)
  const projectItems = currentProject ? projectNav(user.role, currentProject.id) : []
  const activeCount = projects.filter(p => p.status === 'active').length
  const totalUnits = projects.reduce((n, p) => n + p.unit_count, 0)

  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <aside className="flex h-full w-60 shrink-0 flex-col border-r border-white/[0.07] bg-[#0d0f14]">
      {/* Brand */}
      <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-white/[0.07] px-4">
        <span className="flex size-7 items-center justify-center rounded-md bg-primary text-white">
          <Cctv className="size-4" />
        </span>
        <span className="text-[15px] font-bold tracking-tight text-slate-50">Pantau</span>
        <span className="ml-auto flex size-2 animate-pulse rounded-full bg-emerald-400" />
      </div>

      {/* Project context */}
      <div className="relative shrink-0 border-b border-white/[0.07] px-4 py-4">
        <p className="text-[10px] font-medium uppercase tracking-wider text-slate-600">Proyek Aktif</p>
        {currentProject ? (
          <button
            onClick={() => setPickerOpen(o => !o)}
            className="mt-1 flex w-full items-center gap-2 rounded-sm text-left hover:text-slate-50"
          >
            <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-slate-200">{currentProject.name}</span>
            <ChevronsUpDown className="size-3.5 shrink-0 text-slate-600" />
          </button>
        ) : (
          <p className="mt-1 text-[13px] text-slate-500">Belum ada proyek</p>
        )}
        <div className="mt-3 flex gap-4">
          {[
            { label: 'Aktif', value: activeCount },
            { label: 'Proyek', value: projects.length },
            { label: 'Unit', value: totalUnits },
          ].map(s => (
            <div key={s.label}>
              <p className="text-[16px] font-bold tracking-tight text-slate-50">{s.value}</p>
              <p className="text-[9px] uppercase tracking-wider text-slate-600">{s.label}</p>
            </div>
          ))}
        </div>

        {pickerOpen && projects.length > 0 && (
          <div className="absolute left-2 right-2 top-full z-30 mt-1 max-h-72 overflow-y-auto rounded-md border border-white/[0.08] bg-[#12141b] p-1 shadow-xl">
            {projects.map(p => (
              <Link
                key={p.id}
                href={user.role === 'pengawas' ? '/lapangan' : `/projects/${p.id}`}
                onClick={() => { setPickerOpen(false); onNavigate?.() }}
                className={cn(
                  'flex items-center gap-2 rounded-sm px-2.5 py-2 text-[12px] hover:bg-white/[0.05]',
                  p.id === currentProject?.id ? 'text-primary' : 'text-slate-300',
                )}
              >
                <span className="rounded bg-white/[0.06] px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-slate-500">
                  {p.project_code}
                </span>
                <span className="truncate">{p.name}</span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-2 py-3">
        <p className="mb-1 px-2 text-[10px] font-medium uppercase tracking-wider text-slate-700">Tampilan</p>
        {global.map(item => (
          <NavLink key={item.href} item={item} active={isActive(pathname, item.href, false)} onNavigate={onNavigate} />
        ))}

        {projectItems.length > 0 && (
          <>
            <p className="mb-1 mt-4 px-2 text-[10px] font-medium uppercase tracking-wider text-slate-700">Proyek</p>
            {projectItems.filter(i => !i.preview).map(item => (
              <NavLink
                key={item.href}
                item={item}
                // The project root would otherwise match every project sub-page.
                active={isActive(pathname, item.href, item.href === `/projects/${currentProject!.id}`)}
                onNavigate={onNavigate}
              />
            ))}
          </>
        )}

        {projectItems.some(i => i.preview) && (
          <>
            <p className="mb-1 mt-4 px-2 text-[10px] font-medium uppercase tracking-wider text-slate-700">Contoh · data sample</p>
            {projectItems.filter(i => i.preview).map(item => (
              <NavLink
                key={item.href}
                item={item}
                active={isActive(pathname, item.href, false)}
                onNavigate={onNavigate}
              />
            ))}
          </>
        )}

        {isLeader && (
          <>
            <p className="mb-1 mt-4 px-2 text-[10px] font-medium uppercase tracking-wider text-slate-700">Playground</p>
            {PLAYGROUND.map(item => (
              <NavLink key={item.href} item={item} active={false} onNavigate={onNavigate} />
            ))}
          </>
        )}
      </nav>

      {/* User */}
      <div className="shrink-0 border-t border-white/[0.07] px-2 py-3">
        <div className="flex items-center gap-2.5 px-3 py-1.5">
          <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[oklch(0.34_0.09_280)] text-[11px] font-bold text-white">
            {initials(user.name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-semibold text-slate-300">{user.name}</p>
            <p className="text-[10px] text-slate-600">{ROLE_LABELS[user.role]}</p>
          </div>
          <button
            onClick={signOut}
            title="Keluar"
            className="rounded p-1.5 text-slate-600 transition-colors hover:bg-white/[0.06] hover:text-slate-300"
          >
            <LogOut className="size-3.5" />
          </button>
        </div>
      </div>
    </aside>
  )
}

// ─── Topbar ───────────────────────────────────────────────────────────────────

function pageTitle(pathname: string): string {
  if (pathname === '/dashboard') return 'Command Center'
  if (pathname.startsWith('/review')) return 'Antrian Review'
  if (pathname === '/spk/new') return 'Template SPK Baru'
  if (pathname.startsWith('/spk')) return 'Template SPK'
  if (pathname.startsWith('/lapangan/unit')) return 'Laporan Unit'
  if (pathname.startsWith('/lapangan')) return 'Tugas Saya'
  if (pathname === '/projects/new') return 'Proyek Baru'
  if (pathname.startsWith('/pengaturan')) return 'Pengaturan'
  const sub = pathname.match(/^\/projects\/[^/]+\/?([^/]*)/)?.[1] ?? ''
  const map: Record<string, string> = {
    '': 'Progres Unit', map: 'Map Studio', roster: 'Roster', denah: 'Denah Unit',
    log: 'Log Harian', issues: 'Issues', zones: 'Peta Zona', setup: 'Kontak Tim',
  }
  return map[sub] ?? 'Pantau'
}

function Topbar({
  pathname, projectName, canCreate, isPengawas, onMenu,
}: { pathname: string; projectName: string | null; canCreate: boolean; isPengawas: boolean; onMenu: () => void }) {
  return (
    <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-white/[0.07] bg-[#0d0f14]/80 px-4 backdrop-blur md:px-6">
      <div className="flex min-w-0 items-center gap-2">
        <button onClick={onMenu} className="-ml-1 rounded p-1.5 text-slate-400 hover:bg-white/[0.06] md:hidden" aria-label="Menu">
          <Menu className="size-4" />
        </button>
        <span className="hidden text-[10px] font-medium uppercase tracking-wider text-slate-600 sm:inline">Pantau</span>
        {projectName && pathname.startsWith('/projects/') && pathname !== '/projects/new' && (
          <>
            <span className="hidden text-slate-700 sm:inline">/</span>
            <span className="hidden truncate text-[12px] text-slate-400 sm:inline">{projectName}</span>
          </>
        )}
        <span className="hidden text-slate-700 sm:inline">/</span>
        <span className="truncate text-[13px] font-semibold text-slate-200">{pageTitle(pathname)}</span>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {isPengawas && <SyncBadge />}
        <span className="hidden items-center gap-1.5 text-[11px] text-slate-600 sm:flex">
          <span className="size-1.5 animate-pulse rounded-full bg-emerald-400" />
          Realtime aktif
        </span>
        {canCreate && (
          <Link
            href="/projects/new"
            className="flex items-center gap-1 rounded-sm border border-white/[0.08] bg-primary px-3 py-1.5 text-[12px] font-semibold text-white transition-colors duration-150 hover:bg-primary/90 active:scale-95"
          >
            <Plus className="size-3.5" />
            <span className="hidden sm:inline">Proyek Baru</span>
          </Link>
        )}
      </div>
    </div>
  )
}

// ─── Shell ────────────────────────────────────────────────────────────────────

export default function AppShell({
  user, projects, children,
}: {
  user: { name: string; role: UserRole }
  projects: ShellProject[]
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)

  const routeProjectId = pathname.match(/^\/projects\/([^/]+)/)?.[1]
  const currentProject =
    projects.find(p => p.id === routeProjectId) ?? projects[0] ?? null

  return (
    <div className="flex h-dvh overflow-hidden bg-[#0d0f14] text-foreground">
      {/* Desktop sidebar */}
      <div className="hidden md:flex">
        <Sidebar user={user} projects={projects} currentProject={currentProject} />
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <Sidebar user={user} projects={projects} currentProject={currentProject} onNavigate={() => setMobileOpen(false)} />
          <button className="flex-1 bg-black/60" onClick={() => setMobileOpen(false)} aria-label="Tutup menu">
            <X className="ml-auto mr-4 mt-4 size-5 text-slate-300" />
          </button>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          pathname={pathname}
          projectName={currentProject?.name ?? null}
          canCreate={user.role === 'owner'}
          isPengawas={user.role === 'pengawas'}
          onMenu={() => setMobileOpen(true)}
        />
        <main className="relative min-h-0 flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  )
}
