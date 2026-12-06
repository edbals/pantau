import PreviewFrame from '@/components/shell/preview-frame'

export default function SetupLayout({ children }: { children: React.ReactNode }) {
  return (
    <PreviewFrame note="Daftar kontak di bawah adalah data contoh; pilihan tim belum disimpan ke database.">
      <div className="absolute inset-0 overflow-y-auto">{children}</div>
    </PreviewFrame>
  )
}
