// Minimal IndexedDB wrapper: one store "photos" of { id, tag, date, blob }.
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

export const addPhoto = (tag, blob, date = new Date().toISOString()) => tx('readwrite', (s) => s.add({ tag, date, blob }))
// Photos saved before the English UI carry Indonesian tags; map on read instead of migrating IndexedDB.
const OLD_TAGS = { Muka: 'Face', Badan: 'Body' }
export const listPhotos = async () => (await tx('readonly', (s) => s.getAll()))
  .map((p) => ({ ...p, tag: OLD_TAGS[p.tag] || p.tag }))
  .sort((a, b) => b.date.localeCompare(a.date))
export const deletePhoto = (id) => tx('readwrite', (s) => s.delete(id))
export const clearPhotos = () => tx('readwrite', (s) => s.clear())
