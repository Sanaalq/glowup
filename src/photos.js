// Minimal IndexedDB wrapper: one store "photos" of { id, tag, date, blob }.
// Optional cloud mirror in Supabase Storage; every cloud call is inert unless configured.
import { configured, uploadPhoto, downloadPhoto, listRemotePhotoIds, removeRemotePhoto } from './cloud.js'

const open = () =>
  new Promise((resolve, reject) => {
    const req = indexedDB.open('glowup', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('photos', { keyPath: 'id', autoIncrement: true })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })

async function tx(mode, fn) {
  const db = await open()
  return new Promise((resolve, reject) => {
    const t = db.transaction('photos', mode)
    const req = fn(t.objectStore('photos'))
    t.oncomplete = () => resolve(req.result)
    t.onerror = () => reject(t.error)
  })
}

export async function addPhoto(tag, blob, date = new Date().toISOString()) {
  const id = await tx('readwrite', (s) => s.add({ tag, date, blob }))
  // fire and forget: a failed upload never blocks saving locally
  if (configured) uploadPhoto(id, blob, { tag, date }).catch(() => {})
  return id
}

// Photos saved before the English UI carry Indonesian tags; map on read instead of migrating IndexedDB.
const OLD_TAGS = { Muka: 'Face', Badan: 'Body' }

// Download cloud photos this device is missing, keeping the cloud id so the two stay in step.
// shortcut: cloud objects are keyed by the local autoincrement id, so two devices that each
// create photos can claim the same number. Move to a per-photo uuid if multi-device photo sync matters.
async function pullMissing(local) {
  try {
    const have = new Set(local.map((p) => p.id))
    for (const r of await listRemotePhotoIds()) {
      if (have.has(r.id)) continue
      const blob = await downloadPhoto(r.id)
      if (!blob) continue
      const date = r.date || new Date().toISOString()
      const tag = r.tag || 'Face'
      await tx('readwrite', (s) => s.put({ id: r.id, tag, date, blob }))
      local.push({ id: r.id, tag, date, blob })
    }
  } catch { /* offline: show the local gallery */ }
}

export const listPhotos = async () => {
  const all = await tx('readonly', (s) => s.getAll())
  if (configured) await pullMissing(all)
  return all
    .map((p) => ({ ...p, tag: OLD_TAGS[p.tag] || p.tag }))
    .sort((a, b) => b.date.localeCompare(a.date))
}

export async function deletePhoto(id) {
  await tx('readwrite', (s) => s.delete(id))
  if (configured) removeRemotePhoto(id) // not awaited: a stale cloud copy must not block the delete
}

export async function clearPhotos() {
  const ids = configured ? await tx('readonly', (s) => s.getAllKeys()) : []
  await tx('readwrite', (s) => s.clear())
  // Reset means gone everywhere: a surviving cloud copy would come back on the next pull.
  if (configured) Promise.all(ids.map((id) => removeRemotePhoto(id)))
}
