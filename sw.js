// Game Night offline cache for the whole site (scope /comet-dash/).
// Network-first with a 3s timeout so updates arrive when online; cache fallback when offline.
// Cache Storage is shared by every page on esawadhana.github.io, so only ever delete caches
// that start with this file's own prefix ('games-').
const C = 'games-v30';
const FILES = [
  './games/', './games/manifest.json', './games/icon.png', './games/comet.png',
  './', './mqtt.min.js', './link.js',
  './tycoon/', './tycoon/manifest.json', './tycoon/icon.png',
  './holdem/', './holdem/manifest.json', './holdem/icon.png',
  './yacht/', './yacht/manifest.json', './yacht/icon.png',
  './liars/', './liars/manifest.json', './liars/icon.png',
  './four/', './four/manifest.json', './four/icon.png',
  './lastcard/', './lastcard/manifest.json', './lastcard/icon.png',
  './spymaster/', './spymaster/manifest.json', './spymaster/icon.png',
  './hearts/', './hearts/manifest.json', './hearts/icon.png',
  './spades/', './spades/manifest.json', './spades/icon.png',
  './dots/', './dots/manifest.json', './dots/icon.png',
  './blackjack/', './blackjack/manifest.json', './blackjack/icon.png',
  './battle/', './battle/manifest.json', './battle/icon.png',
  './reversi/', './reversi/manifest.json', './reversi/icon.png',
  './mancala/', './mancala/manifest.json', './mancala/icon.png',
  './farkle/', './farkle/manifest.json', './farkle/icon.png',
  './chess/', './chess/manifest.json', './chess/icon.png',
  './checkers/', './checkers/manifest.json', './checkers/icon.png',
  './hexlands/', './hexlands/manifest.json', './hexlands/icon.png',
  './imposter/', './imposter/manifest.json', './imposter/icon.png',
  './headsup/', './headsup/manifest.json', './headsup/icon.png',
  './mafia/', './mafia/manifest.json', './mafia/icon.png',
  './sudoku/', './sudoku/manifest.json', './sudoku/icon.png',
  './mines/', './mines/manifest.json', './mines/icon.png',
  './2048/', './2048/manifest.json', './2048/icon.png',
  './fonts/fredoka-500.woff2', './fonts/fredoka-600.woff2', './fonts/fredoka-700.woff2',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(C).then((c) => Promise.all(FILES.map((f) => c.add(new Request(f, { cache: 'reload' })).catch(() => {})))));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('games-') && k !== C).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
// The hub asks for 'status' while it is open. If anything is missing (for example another page on this
// origin cleared Cache Storage), fetch it again so offline play heals itself whenever the hub is opened online.
let refill = null;
self.addEventListener('message', (e) => {
  if (e.data !== 'status' || !e.source) return;
  const src = e.source;
  e.waitUntil(caches.open(C).then(async (c) => {
    const rs = await Promise.all(FILES.map((f) => c.match(f, { ignoreSearch: true })));
    const missing = FILES.filter((f, i) => !rs[i]);
    src.postMessage({ type: 'status', have: FILES.length - missing.length, total: FILES.length });
    if (missing.length && !refill) {
      refill = Promise.all(missing.map((f) => c.add(new Request(f, { cache: 'reload' })).catch(() => {}))).finally(() => { refill = null; });
      await refill;
    }
  }));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  const fromCache = () => caches.match(req, { ignoreSearch: true }).then((r) => r || (req.mode === 'navigate' ? caches.match(new URL('./', url).href) : undefined));
  // one saved copy per page (keyed without the query string), not one per invite link
  const net = fetch(req).then((res) => {
    if (res && res.ok && res.type === 'basic') { const cp = res.clone(); caches.open(C).then((c) => c.put(url.origin + url.pathname, cp)); }
    return res;
  });
  const timeout = new Promise((res) => setTimeout(res, 3000)).then(fromCache);
  e.respondWith(Promise.race([net.catch(fromCache), timeout]).then((r) => r || net.catch(fromCache)).then((r) => r || new Response('Offline, and this page has not been saved yet.', { status: 503, headers: { 'Content-Type': 'text/plain' } })));
});
