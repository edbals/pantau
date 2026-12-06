import QRCode from 'qrcode'

export function unitLink(origin: string, unitId: string) {
  const base = (process.env.NEXT_PUBLIC_APP_URL ?? origin).replace(/\/$/, '')
  return `${base}/u/${unitId}`
}

export function qrPng(link: string): Promise<Buffer> {
  return QRCode.toBuffer(link, { type: 'png', width: 600, margin: 2, errorCorrectionLevel: 'M' })
}

export function qrDataUrl(link: string): Promise<string> {
  return QRCode.toDataURL(link, { width: 600, margin: 2, errorCorrectionLevel: 'M' })
}
