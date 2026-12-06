import { FlaskConical } from 'lucide-react'

// Wraps screens that came over from the ui-pantau design but have no backend
// tables yet. They run on built-in sample data, and this banner says so.
export default function PreviewFrame({ children, note }: { children: React.ReactNode; note?: string }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center gap-2 border-b border-amber-400/15 bg-amber-400/[0.06] px-4 py-1.5 text-[11px] text-amber-300/90 md:px-6">
        <FlaskConical className="size-3.5 shrink-0" />
        <span className="font-semibold">Pratinjau</span>
        <span className="text-amber-200/60">
          {note ?? 'Tampilan ini memakai data contoh dan belum terhubung ke database.'}
        </span>
      </div>
      <div className="relative min-h-0 flex-1">{children}</div>
    </div>
  )
}
