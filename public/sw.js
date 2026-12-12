// App shell offline. Navigations hit the network first so a fresh deploy is picked up; static
// assets come from the cache first. Both fall back to the cached shell when offline.
// shortcut: only the HTML is precached at install, the hashed JS/CSS arrive on the first
// controlled load, so offline opening works from the second open on. Use vite-plugin-pwa if
// that ever matters.
const CACHE = 'glowup-v2'
const SHELL = '/'

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.add(SHELL)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return
  if (request.mode === 'navigate') {
    e.respondWith(
      fetch(request)
        .then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(SHELL, copy)); return res })
        .catch(() => caches.match(SHELL)),
    )
    return
  }
  e.respondWith(caches.match(request).then((hit) => hit || fetch(request).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(request, copy)) }
    return res
  })))
})
