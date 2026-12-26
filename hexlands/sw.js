// Hexlands offline cache. Always asks the network first (bypassing the browser's HTTP cache) so updates arrive,
// and falls back to the saved copy when offline or the network is very slow.
const C = 'hexlands-v19';
const FILES = ['./', './index.html', './manifest.json', './icon.png', '../link.js', '../mqtt.min.js'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(C).then((c) => Promise.all(FILES.map((f) => fetch(new Request(f, { cache: 'reload' })).then((r) => r.ok && c.put(f, r)).catch(() => {})))));
  self.skipWaiting();
});
// Cache Storage is shared by every game on this site: only delete Hexlands' own old caches.
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('hexlands-') && k !== C).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.pathname.endsWith('version.json')) return; // always straight to the network
  const fromCache = () => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('./index.html'));
  const net = fetch(req, { cache: 'no-store' }).then((res) => { if (res && res.ok) { const cp = res.clone(); caches.open(C).then((c) => c.put(req.mode === 'navigate' ? './index.html' : req, cp)); } return res; });
  const timeout = new Promise((r) => setTimeout(r, 10000)).then(fromCache);
  e.respondWith(Promise.race([net.catch(fromCache), timeout]).then((r) => r || net.catch(fromCache)));
});
