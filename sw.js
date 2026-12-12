/*
 * Service worker: makes repeat visits load almost instantly.
 *  - Images, fonts and Three.js come from the cache straight away and refresh quietly in the background.
 *  - Pages, styles and scripts always try the network first, so a new version shows on the next load;
 *    the cached copy is only used when offline.
 * Bump VERSION to clear everything cached by older versions.
 */
const VERSION = 'v1';
const PAGES = `pages-${VERSION}`;
const MEDIA = `media-${VERSION}`;
const WARM = ['vendor/three.module.min.js', 'fonts/MonaSans-latin.woff2', 'assets/img/dennis-hero.webp'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(MEDIA).then((c) => c.addAll(WARM)).catch(() => {}));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (!key.endsWith(VERSION)) await caches.delete(key);
    await self.clients.claim();
  })());
});

const isMedia = (url) => /\.(webp|png|jpe?g|svg|woff2)$/.test(url.pathname) || url.pathname.includes('/vendor/');

async function staleWhileRevalidate(request) {
  const cache = await caches.open(MEDIA);
  const cached = await cache.match(request);
  const fresh = fetch(request).then((res) => {
    if (res.ok) cache.put(request, res.clone());
    return res;
  }).catch(() => cached);
  return cached || fresh;
}

async function networkFirst(request) {
  const cache = await caches.open(PAGES);
  try {
    const res = await fetch(request);
    if (res.ok) cache.put(request, res.clone());
    return res;
  } catch (err) {
    const cached = await cache.match(request, { ignoreSearch: request.mode === 'navigate' });
    if (cached) return cached;
    throw err;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.endsWith('.pdf')) return;
  event.respondWith(isMedia(url) ? staleWhileRevalidate(request) : networkFirst(request));
});
