"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { Cctv, ArrowRight, MapPin, Users, FileText, Bell, CheckCircle, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"

const FEATURES = [
  {
    icon: MapPin,
    title: "Denah Spasial",
    body: "Kelola kavling langsung dari peta. Klik zona, lihat status, tugaskan tim — semua dalam satu tampilan.",
  },
  {
    icon: Users,
    title: "Manajemen Tim",
    body: "Atur roster, peran, dan akses per proyek. Pimpinan otomatis disertakan, subkontraktor mudah diatur.",
  },
  {
    icon: FileText,
    title: "Log Harian",
    body: "Entri lapangan bergaya Notion. Teks, foto, isu, material — semua terstruktur dan bisa dicari.",
  },
  {
    icon: Bell,
    title: "Notifikasi Cerdas",
    body: "Alert prioritas otomatis. Langsung kirim WhatsApp atau Telegram dari dalam platform.",
  },
]

const STATS = [
  { value: "2,400+", label: "Unit dikelola" },
  { value: "98%",    label: "Uptime" },
  { value: "14 dtk", label: "Rata-rata setup proyek" },
  { value: "3×",     label: "Lebih cepat dari spreadsheet" },
]

const EASE = [0.4, 0, 0.2, 1] as const

const item = {
  hidden: { opacity: 0, y: 20 },
  show:   { opacity: 1, y: 0,  transition: { duration: 0.4, ease: EASE } },
}
const container = {
  hidden: {},
  show:   { transition: { staggerChildren: 0.08 } },
}

export default function LandingPage() {
  const [email, setEmail] = useState("")
  const [submitted, setSubmitted] = useState(false)

  return (
    <div className="min-h-screen bg-[#0d0f14] text-slate-200 selection:bg-primary/30">

      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#0d0f14]/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex size-7 items-center justify-center rounded-md bg-primary text-white">
              <Cctv className="size-4" />
            </span>
            <span className="text-[15px] font-bold tracking-tight text-slate-50">Pantau</span>
          </div>
          <nav className="hidden items-center gap-6 sm:flex">
            {["Fitur", "Cara Kerja", "Harga"].map((n) => (
              <a key={n} href="#" className="text-[13px] text-slate-500 transition-colors hover:text-slate-200">
                {n}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <a href="/login" className="text-[13px] text-slate-500 transition-colors hover:text-slate-200">
              Masuk
            </a>
            <Button size="sm" className="gap-1.5 font-semibold" onClick={() => window.location.href = "/login"}>
              Coba Gratis <ArrowRight className="size-3.5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden px-6 pb-24 pt-24 sm:pt-32">
        {/* glow */}
        <div className="pointer-events-none absolute left-1/2 top-0 -z-0 h-[480px] w-[800px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 blur-[120px]" />

        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="relative z-10 mx-auto max-w-3xl text-center"
        >
          <motion.div variants={item}>
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-[12px] font-medium text-primary">
              <span className="size-1.5 rounded-full bg-primary" />
              Platform Manajemen Konstruksi Generasi Baru
            </span>
          </motion.div>

          <motion.h1
            variants={item}
            className="mt-6 text-balance text-4xl font-bold leading-[1.1] tracking-tight text-slate-50 sm:text-5xl lg:text-6xl"
          >
            Kendalikan proyek dari
            <br />
            <span className="text-primary">peta, bukan formulir.</span>
          </motion.h1>

          <motion.p
            variants={item}
            className="mx-auto mt-6 max-w-xl text-pretty text-[16px] leading-relaxed text-slate-400"
          >
            Pantau adalah platform manajemen proyek spasial untuk developer dan kontraktor. Atur kavling, tim, dan progres langsung dari denah digital — bukan spreadsheet.
          </motion.p>

          <motion.div variants={item} className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" className="gap-2 px-6 font-bold" onClick={() => window.location.href = "/"}>
              Buka Dashboard <ArrowRight className="size-4" />
            </Button>
            <a
              href="/v2"
              className="flex items-center gap-2 rounded-md border border-white/[0.1] px-5 py-2.5 text-[14px] font-semibold text-slate-300 transition-colors hover:border-white/20 hover:text-white"
            >
              Lihat Version 2.0 <ChevronRight className="size-4" />
            </a>
          </motion.div>
        </motion.div>

        {/* Fake app preview */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3, ease: [0.4, 0, 0.2, 1] }}
          className="relative mx-auto mt-20 max-w-4xl"
        >
          <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#0d0f14] shadow-2xl shadow-black/60">
            {/* fake titlebar */}
            <div className="flex h-9 items-center gap-2 border-b border-white/[0.06] bg-white/[0.02] px-4">
              <span className="size-3 rounded-full bg-red-500/60" />
              <span className="size-3 rounded-full bg-yellow-500/60" />
              <span className="size-3 rounded-full bg-green-500/60" />
              <span className="mx-auto text-[11px] text-slate-600">pantau.app — Sentul Tower</span>
            </div>
            {/* fake ui */}
            <div className="flex h-64 overflow-hidden">
              {/* sidebar stub */}
              <div className="w-40 shrink-0 border-r border-white/[0.06] p-3 space-y-1">
                {["Command Center", "Log Harian", "Issues", "Roster", "Peta Proyek"].map((l, i) => (
                  <div key={l} className={`h-8 rounded-sm px-2 flex items-center text-[11px] ${i === 0 ? "bg-primary/15 text-primary font-semibold" : "text-slate-600"}`}>
                    {l}
                  </div>
                ))}
              </div>
              {/* main stub */}
              <div className="flex-1 p-4 space-y-3">
                <div className="grid grid-cols-4 gap-2">
                  {["24 Proyek", "187 Personel", "63 Unit", "8 Issues"].map((s) => (
                    <div key={s} className="rounded-md border border-white/[0.06] bg-white/[0.03] p-2 text-[10px] text-slate-500">{s}</div>
                  ))}
                </div>
                <div className="h-32 rounded-md border border-white/[0.06] bg-white/[0.02] flex items-center justify-center text-[11px] text-slate-700">
                  Peta Proyek — Sentul Tower
                </div>
              </div>
            </div>
          </div>
          {/* glow beneath */}
          <div className="pointer-events-none absolute -bottom-10 left-1/2 -z-10 h-24 w-3/4 -translate-x-1/2 rounded-full bg-primary/20 blur-[60px]" />
        </motion.div>
      </section>

      {/* Stats */}
      <section className="border-y border-white/[0.06] bg-white/[0.02] py-12">
        <motion.div
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          className="mx-auto grid max-w-4xl grid-cols-2 gap-8 px-6 sm:grid-cols-4"
        >
          {STATS.map((s) => (
            <motion.div key={s.label} variants={item} className="text-center">
              <p className="text-3xl font-bold tracking-tight text-slate-50">{s.value}</p>
              <p className="mt-1 text-[13px] text-slate-500">{s.label}</p>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-5xl px-6 py-24">
        <motion.div
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
        >
          <motion.p variants={item} className="text-[12px] font-semibold uppercase tracking-widest text-primary">
            Fitur Utama
          </motion.p>
          <motion.h2 variants={item} className="mt-3 text-balance text-3xl font-bold tracking-tight text-slate-50">
            Semua yang dibutuhkan tim lapangan.
          </motion.h2>

          <div className="mt-12 grid gap-5 sm:grid-cols-2">
            {FEATURES.map((f) => {
              const Icon = f.icon
              return (
                <motion.div
                  key={f.title}
                  variants={item}
                  className="group rounded-xl border border-white/[0.07] bg-white/[0.03] p-6 transition-colors duration-200 hover:border-primary/30 hover:bg-primary/[0.04]"
                >
                  <div className="flex size-9 items-center justify-center rounded-lg bg-primary/15 text-primary">
                    <Icon className="size-4" />
                  </div>
                  <h3 className="mt-4 text-[15px] font-semibold text-slate-100">{f.title}</h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-slate-500">{f.body}</p>
                </motion.div>
              )
            })}
          </div>
        </motion.div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden border-t border-white/[0.06] py-24">
        <div className="pointer-events-none absolute left-1/2 top-1/2 -z-0 h-[400px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 blur-[100px]" />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
          className="relative z-10 mx-auto max-w-xl px-6 text-center"
        >
          <h2 className="text-balance text-3xl font-bold tracking-tight text-slate-50 sm:text-4xl">
            Siap kelola proyek lebih cerdas?
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-slate-400">
            Daftar gratis, setup proyek pertama dalam 14 detik.
          </p>
          {submitted ? (
            <div className="mt-8 flex items-center justify-center gap-2 text-[15px] font-semibold text-primary">
              <CheckCircle className="size-5" />
              Terima kasih! Kami akan segera menghubungi Anda.
            </div>
          ) : (
            <form
              onSubmit={(e) => { e.preventDefault(); setSubmitted(true) }}
              className="mt-8 flex flex-col gap-3 sm:flex-row"
            >
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@perusahaan.com"
                className="h-11 flex-1 rounded-md border border-white/[0.1] bg-white/[0.05] px-4 text-[14px] text-slate-200 placeholder:text-slate-600 outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30 transition-colors"
              />
              <Button type="submit" size="lg" className="gap-2 font-bold shrink-0">
                Mulai Gratis <ArrowRight className="size-4" />
              </Button>
            </form>
          )}
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.06] py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex size-6 items-center justify-center rounded-md bg-primary text-white">
              <Cctv className="size-3.5" />
            </span>
            <span className="text-[13px] font-bold text-slate-400">Pantau</span>
          </div>
          <p className="text-[12px] text-slate-700">© 2025 Pantau. Platform manajemen konstruksi spasial.</p>
          <div className="flex gap-5">
            {["Kebijakan Privasi", "Syarat & Ketentuan"].map((l) => (
              <a key={l} href="#" className="text-[12px] text-slate-700 transition-colors hover:text-slate-400">{l}</a>
            ))}
          </div>
        </div>
      </footer>

    </div>
  )
}
