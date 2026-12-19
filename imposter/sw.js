// Imposter offline cache: network-first (3s timeout) so updates arrive, cache fallback when offline.
const C = 'imposter-v1';
const FILES = ['./', './index.html', './manifest.json', './icon.png', '../fonts/fredoka-500.woff2', '../fonts/fredoka-600.woff2', '../fonts/fredoka-700.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(C).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('imposter-') && k !== C).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const fromCache = () => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('./index.html'));
  const net = fetch(e.request).then((res) => { if (res && res.ok) { const cp = res.clone(); caches.open(C).then((c) => c.put(e.request, cp)); } return res; });
  const timeout = new Promise((res) => setTimeout(res, 3000)).then(fromCache);
  e.respondWith(Promise.race([net.catch(fromCache), timeout]).then((r) => r || net.catch(fromCache)));
});
