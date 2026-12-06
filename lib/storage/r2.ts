import { S3Client, PutObjectCommand, HeadObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

// Server-side only. R2 credentials never reach the client.
export function r2Configured(): boolean {
  return !!(
    process.env.CLOUDFLARE_R2_ACCOUNT_ID &&
    process.env.CLOUDFLARE_R2_ACCESS_KEY_ID &&
    process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY &&
    process.env.CLOUDFLARE_R2_BUCKET_NAME
  )
}

let client: S3Client | null = null
function r2(): S3Client {
  if (!client) {
    client = new S3Client({
      region: 'auto',
      endpoint: `https://${process.env.CLOUDFLARE_R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY_ID!,
        secretAccessKey: process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY!,
      },
    })
  }
  return client
}

const bucket = () => process.env.CLOUDFLARE_R2_BUCKET_NAME!

/** Pre-signed PUT URL, 15 minute expiry (spec section 7). */
export function presignUpload(key: string, contentType: string) {
  return getSignedUrl(r2(), new PutObjectCommand({ Bucket: bucket(), Key: key, ContentType: contentType }), {
    expiresIn: 15 * 60,
  })
}

/** Signed read URL for viewing a stored object. */
export function presignRead(key: string, expiresIn = 60 * 60) {
  return getSignedUrl(r2(), new GetObjectCommand({ Bucket: bucket(), Key: key }), { expiresIn })
}

/** Returns the stored size in bytes, or null if the object does not exist. */
export async function headObject(key: string): Promise<number | null> {
  try {
    const res = await r2().send(new HeadObjectCommand({ Bucket: bucket(), Key: key }))
    return res.ContentLength ?? 0
  } catch {
    return null
  }
}

export function publicUrlFor(key: string): string {
  const base = (process.env.CLOUDFLARE_R2_PUBLIC_URL ?? '').replace(/\/$/, '')
  return base ? `${base}/${key}` : key
}

export function submissionPhotoKey(projectId: string, unitId: string, submissionId: string, photoId: string) {
  return `submissions/${projectId}/${unitId}/${submissionId}/${photoId}.jpg`
}

export function sitePlanKey(projectId: string, kind: 'original' | 'display', ext: string) {
  return `site-plans/${projectId}/${kind}/plan-${Date.now()}.${ext}`
}
