// IndexedDB outbox for pengawas submissions made without a connection.
// Photos are stored already compressed, so a queued item is small and self-contained.

export interface QueuedPhoto { photo_id: string; subtask_number: number; blob: Blob }
export interface QueuedSubmission {
  submission_id: string
  unit_id: string
  unit_code: string
  stage_number: number
  subtasks_checked: number[]
  notes: string
  photos: QueuedPhoto[]
  created_at: number
  status: 'pending' | 'failed'
  error?: string
}

const DB = 'pantau-offline'
const STORE = 'submissions'
export const QUEUE_EVENT = 'pantau-queue-changed'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'submission_id' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode)
    const req = fn(t.objectStore(STORE))
    t.oncomplete = () => { db.close(); resolve(req.result) }
    t.onerror = () => { db.close(); reject(t.error) }
    t.onabort = () => { db.close(); reject(t.error) }
  })
}

function changed() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(QUEUE_EVENT))
}

export async function enqueue(item: QueuedSubmission) {
  await tx('readwrite', s => s.put(item))
  changed()
}
export async function listQueue(): Promise<QueuedSubmission[]> {
  const all = await tx('readonly', s => s.getAll() as IDBRequest<QueuedSubmission[]>)
  return all.sort((a, b) => a.created_at - b.created_at)
}
export async function removeFromQueue(id: string) {
  await tx('readwrite', s => s.delete(id))
  changed()
}
export async function markFailed(item: QueuedSubmission, error: string) {
  await tx('readwrite', s => s.put({ ...item, status: 'failed', error }))
  changed()
}
