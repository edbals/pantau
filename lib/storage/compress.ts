// Client-side photo compression (spec 6.3 / 7): Canvas API, JPEG quality 0.75,
// longest edge capped, then re-encoded smaller until it is under ~1MB.
const MAX_BYTES = 1_000_000

export async function compressImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  let maxEdge = 1920
  let quality = 0.75
  for (let attempt = 0; attempt < 4; attempt++) {
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height))
    const w = Math.round(bitmap.width * scale)
    const h = Math.round(bitmap.height * scale)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const c2d = canvas.getContext('2d')
    if (!c2d) throw new Error('Canvas tidak tersedia')
    c2d.drawImage(bitmap, 0, 0, w, h)
    const blob = await new Promise<Blob | null>(res => canvas.toBlob(res, 'image/jpeg', quality))
    if (!blob) throw new Error('Gagal mengompres foto')
    if (blob.size <= MAX_BYTES) {
      bitmap.close()
      return blob
    }
    maxEdge = Math.round(maxEdge * 0.8)
    quality = Math.max(0.5, quality - 0.05)
  }
  bitmap.close()
  throw new Error('Foto terlalu besar setelah kompresi')
}
