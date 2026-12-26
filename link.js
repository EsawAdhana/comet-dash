/* GameLink: everyone plays on their own phone, in one room with a 4-letter code. Shared by the games on this site.
   One phone hosts and is the referee: it holds the real game, checks every move, and sends each friend only what they may see.
   Phones find each other through free public MQTT relays (all of them at once, so any one that works is enough), then switch
   to a direct phone-to-phone WebRTC link where the network allows it, normally on the same Wi-Fi or hotspot. Once linked
   directly the internet can drop and the game carries on; if the direct link drops, the relays take over.
   Nothing here trusts delivery: states are numbered and re-sent until confirmed, moves carry an id and are only applied once. */
(() => {
const Q = new URLSearchParams(location.search);
const BROKERS = Q.get('mq') ? Q.get('mq').split(',') : ['wss://broker.emqx.io:8084/mqtt', 'wss://broker-cn.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://public:public@public.cloud.shiftr.io'];
const RTC = Q.get('p2p') === '0' ? null : window.RTCPeerConnection;
const ICE = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.miwifi.com:3478', 'stun:stun.l.google.com:19302'] }];
const BASE = (document.currentScript && document.currentScript.src || '').replace(/link\.js.*$/, '');
const HB = 2000, GONE = 8500, DEAD = 6500, NS = 'gamenight-ea1';
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3);
const parse = (t) => { try { const d = JSON.parse(t); return d && typeof d === 'object' ? d : null; } catch (e) { return null; } };
let libP = null;
function lib() {
  if (window.mqtt) return Promise.resolve();
  return libP || (libP = new Promise((ok, no) => {
    const sc = document.createElement('script'); sc.src = BASE + 'mqtt.min.js'; sc.onload = ok;
    sc.onerror = () => { sc.remove(); libP = null; no(new Error('mqtt')); }; document.head.append(sc);
  }));
}
const newCode = () => Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
const cleanCode = (t) => String(t || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);

/* opts: app, ver, code, pid, host, info() -> small object about this player
   host:  onHello(pid, info, isNew) -> true, or a refusal reason; body(pid) -> state for that phone (may carry gid); big(gid) -> heavy part
          that is only sent until the phone says it has that gid; onAct(pid, a, x, id); onBye(pid); onStatus()
   guest: onState(body, big, ack); onNo(why, msg); onStatus() */
function open(opts) {
  const base = `${NS}/${opts.app}/${opts.code}`, me = opts.pid, ss = rid(), peers = {}, clients = [];
  let shut = false, hidAt = 0, qn = 0;
  const L = { peers, code: opts.code, host: opts.host, started: Date.now(), got: 0, gid: '', pend: null };
  const mk = (id) => (peers[id] = { id, seen: 0, ss: '', q: 0, ok: 0, g: '', last: '', body: null, at: 0, ack: null, pc: null, dc: null, dcAt: 0, tries: 0, nextTry: 0, sig: '', on: false });
  const HOSTID = 'host';
  if (!opts.host) mk(HOSTID);

  // ---- relays ----
  function connect() {
    lib().then(() => {
      if (shut || clients.length) return;
      for (const url of BROKERS) {
        try {
          const c = mqtt.connect(url, { clientId: 'gn_' + rid(), clean: true, connectTimeout: 8000, reconnectPeriod: 3000, keepalive: 25, queueQoSZero: false });
          clients.push(c);
          c.on('connect', () => { c.subscribe(opts.host ? base + '/h' : base + '/g/' + me); beat(); status(); });
          c.on('close', status); c.on('error', () => {});
          c.on('message', (t, m) => { if (!shut) receive(parse(m.toString()), false); });
        } catch (e) {}
      }
    }).catch(() => { status(); if (!shut) setTimeout(connect, 3000); });
  }
  const online = () => clients.some((c) => c.connected);
  function relay(id, txt) { const t = opts.host ? base + '/g/' + id : base + '/h'; for (const c of clients) if (c.connected) try { c.publish(t, txt); } catch (e) {} }
  const direct = (p) => !!(p && p.dc && p.dc.readyState === 'open');
  function send(p, d, both) {
    d.f = me; d.ss = ss; const txt = JSON.stringify(d);
    if (direct(p) && d.k !== 'sig') { try { p.dc.send(txt); if (!both) return; } catch (e) {} }
    relay(p.id, txt);
  }

  // ---- direct links (the guest starts them) ----
  const gathered = (pc) => new Promise((res) => { if (pc.iceGatheringState === 'complete') return res(); const t = setTimeout(res, 1500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } }); });
  function dropPC(p) { const pc = p.pc; p.pc = p.dc = null; if (pc) try { pc.close(); } catch (e) {} }
  function mkPC(p) { dropPC(p); const pc = new RTC({ iceServers: ICE }); p.pc = pc; p.pcAt = Date.now(); pc.onconnectionstatechange = () => { if (p.pc === pc && /failed|closed/.test(pc.connectionState)) { dropPC(p); status(); } }; return pc; }
  function wire(p, pc, dc) {
    const up = () => { if (p.pc !== pc) return; p.dc = dc; p.dcAt = Date.now(); p.tries = 0; status(); beat(); };
    dc.onopen = up; if (dc.readyState === 'open') up();
    dc.onclose = () => { if (p.pc === pc) { dropPC(p); status(); } };
    dc.onmessage = (e) => { if (p.pc === pc && !shut) { p.dcAt = Date.now(); receive(parse(e.data), true, p); } };
  }
  function dial(p) {
    if (!RTC || p.pc || !online() || !p.on || Date.now() < p.nextTry) return;
    p.nextTry = Date.now() + Math.min(60000, 6000 * 2 ** p.tries++);
    let pc; try { pc = mkPC(p); } catch (e) { return; }
    wire(p, pc, pc.createDataChannel('g'));
    pc.createOffer().then((o) => pc.setLocalDescription(o)).then(() => gathered(pc)).then(() => { if (p.pc === pc) { p.sig = rid(); send(p, { k: 'sig', t: 'o', i: p.sig, sdp: pc.localDescription.sdp }); } }).catch(() => { if (p.pc === pc) dropPC(p); });
  }
  function onSig(p, d) {
    if (!RTC || typeof d.sdp !== 'string' || d.sdp.length > 20000) return;
    if (d.t === 'o' && opts.host && d.i !== p.sig) {
      p.sig = d.i; let pc; try { pc = mkPC(p); } catch (e) { return; }
      pc.ondatachannel = (e) => wire(p, pc, e.channel);
      pc.setRemoteDescription({ type: 'offer', sdp: d.sdp }).then(() => pc.createAnswer()).then((a) => pc.setLocalDescription(a)).then(() => gathered(pc)).then(() => { if (p.pc === pc) send(p, { k: 'sig', t: 'a', i: d.i, sdp: pc.localDescription.sdp }); }).catch(() => { if (p.pc === pc) dropPC(p); });
    } else if (d.t === 'a' && !opts.host && d.i === p.sig && p.pc && p.ans !== d.i) { p.ans = d.i; const pc = p.pc; // every relay delivers its own copy of the answer
     
      pc.setRemoteDescription({ type: 'answer', sdp: d.sdp }).catch(() => { if (p.pc === pc) dropPC(p); }); }
  }

  // ---- messages ----
  function receive(d, viaDc) {
    if (!d || typeof d.f !== 'string' || !d.f || d.f.length > 24) return;
    if (opts.host) fromGuest(d); else fromHost(d, viaDc);
  }
  function seen(p) { p.seen = Date.now(); if (!p.on) { p.on = true; status(); } }
  function fromGuest(d) {
    const id = d.f; let p = peers[id];
    if (d.k === 'bye') { if (p && p.ss === d.ss) { dropPC(p); p.on = false; p.seen = 0; opts.onBye(id, !!d.quit); if (d.quit) delete peers[id]; status(); } return; }
    if (d.k === 'hb') {
      const why = opts.onHello(id, d.i && typeof d.i === 'object' ? d.i : {}, d.v, !p);
      if (why !== true) { const t = p || { id }; send(t, { k: 'no', why, v: opts.ver, ts: d.ss }); if (p) { dropPC(p); delete peers[id]; status(); } return; }
      if (!p) p = mk(id);
      if (p.ss !== d.ss) { if (p.old === d.ss) return; p.old = p.ss; p.ss = d.ss; p.ok = 0; p.g = ''; p.at = 0; dropPC(p); }   // that phone reloaded
      seen(p);
      if (typeof d.g === 'string') p.g = d.g;
      if (typeof d.q === 'number' && d.q > p.ok) p.ok = d.q;
      if (!p.body) L.push(); else if (p.ok < p.q && Date.now() - p.at > 1100) ship(p, true);
      return;
    }
    if (!p || p.ss !== d.ss) return;
    seen(p);
    if (d.k === 'sig') onSig(p, d);
    else if (d.k === 'act' && typeof d.id === 'string') {
      if (p.ack && p.ack.id === d.id) { ship(p, true); return; }
      if (p.busy === d.id) return;
      p.busy = d.id; opts.onAct(id, d.a, Array.isArray(d.x) ? d.x : [], d.id);
    }
  }
  function fromHost(d) {
    const p = peers[HOSTID];
    if (d.k === 'no') { if (d.ts && d.ts !== ss) return; opts.onNo(d.why, d); return; }
    if (p.ss !== d.ss) { if (p.old === d.ss) return; p.old = p.ss; p.ss = d.ss; dropPC(p); p.tries = 0; p.nextTry = 0; }
    if (d.k === 'bye') { dropPC(p); p.seen = 0; p.on = false; status(); return; }
    seen(p);
    if (d.k === 'sig') onSig(p, d);
    else if (d.k === 'st' && typeof d.q === 'number') {
      if (d.q > L.got) {
        if (d.b && d.b.gid && d.b.gid !== L.gid && !d.big) { beat(); return; }   // the heavy part got left out: say so and it is sent again
        L.got = d.q; if (d.b && d.b.gid && d.big) L.gid = d.b.gid;
        if (d.ack && L.pend && d.ack.id === L.pend.id) L.pend.sent = Infinity;
        beat(); opts.onState(d.b, d.big, d.ack);
      } else beat();
      dial(p);
    } else if (d.k === 'hb') { if (d.q > L.got) beat(); dial(p); }
  }
  function ship(p, again) {
    const m = { k: 'st', q: p.q, b: p.body, ack: p.ack };
    if (p.body && p.body.gid && p.g !== p.body.gid) m.big = opts.big(p.body.gid);
    p.at = Date.now(); send(p, m, again);
  }
  // Host: work out what every phone should see now, and send it to the ones whose view changed.
  L.push = () => {
    for (const p of Object.values(peers)) {
      const b = opts.body(p.id); if (!b) continue;
      const txt = JSON.stringify([b, p.ack]);
      if (txt === p.last) continue;
      p.last = txt; p.body = JSON.parse(txt)[0]; p.q = qn = Math.max(qn + 1, Date.now()); ship(p);
    }
  };
  L.ack = (pid, id, ok, r) => { const p = peers[pid]; if (p) p.ack = { id, ok: ok ? 1 : 0, r }; };
  // Guest: ask the host to make a move. cb(ok, result) runs once the resulting state has been shown (see settle).
  L.act = (a, x, cb) => {
    if (L.pend) return false;
    L.pend = { id: rid(), a, x, cb, sent: 0, at: Date.now() }; sendAct(); return true;
  };
  function sendAct(both) { const m = L.pend; if (!m || m.sent === Infinity) return; m.sent = Date.now(); send(peers[HOSTID], { k: 'act', id: m.id, a: m.a, x: m.x }, both); }
  L.settle = (ack) => { const m = L.pend; if (!m || !ack || ack.id !== m.id) return null; L.pend = null; return () => m.cb && m.cb(!!ack.ok, ack.r); };
  function beat() {
    if (shut) return;
    if (opts.host) { for (const p of Object.values(peers)) if (p.on) send(p, { k: 'hb', q: p.q }); } else send(peers[HOSTID], { k: 'hb', v: opts.ver, i: opts.info(), q: L.got, g: L.gid });
  }
  function status() { if (!shut) opts.onStatus(); }
  const timer = setInterval(() => {
    const n = Date.now();
    for (const p of Object.values(peers)) {
      if (p.dc && n - p.dcAt > DEAD) { dropPC(p); status(); }
      if (p.pc && !p.dc && n - p.pcAt > 11000) dropPC(p);
      if (p.on && n - p.seen > GONE) { p.on = false; status(); }
      if (opts.host && p.on && p.ok < p.q && n - p.at > 2500) ship(p, true);
    }
    if (n - (L.beatAt || 0) >= HB) { L.beatAt = n; beat(); }
    if (L.pend && n - L.pend.sent > 1500) sendAct(true);
  }, 500);
  // Phones freeze pages in the background and the old sockets are often dead on return, so start them over.
  function vis() {
    if (document.hidden) { hidAt = Date.now(); return; }
    if (hidAt && Date.now() - hidAt > 4000) again();
    hidAt = 0; wake(); beat();
  }
  function again() { clients.splice(0).forEach((c) => { try { c.end(true); } catch (e) {} }); for (const p of Object.values(peers)) { p.tries = 0; p.nextTry = 0; } connect(); }
  let lock = null;
  function wake() { try { if (!shut && navigator.wakeLock && !document.hidden) navigator.wakeLock.request('screen').then((l) => { if (shut) l.release(); else lock = l; }).catch(() => {}); } catch (e) {} }
  const hide = () => { for (const p of Object.values(peers)) send(p, { k: 'bye' }); };
  document.addEventListener('visibilitychange', vis); addEventListener('pagehide', hide); addEventListener('online', again);
  L.online = online;
  L.isDirect = (id) => direct(peers[id || HOSTID]);
  L.isOn = (id) => { const p = peers[id || HOSTID]; return !!(p && p.on); };
  L.refuse = (id, why) => { const p = peers[id]; if (!p) return; send(p, { k: 'no', why, ts: p.ss }, true); setTimeout(() => dropPC(p), 300); delete peers[id]; };
  L.close = (msg) => {
    if (shut) return; for (const p of Object.values(peers)) send(p, msg || { k: 'bye' }, true);
    shut = true; clearInterval(timer); document.removeEventListener('visibilitychange', vis); removeEventListener('pagehide', hide); removeEventListener('online', again);
    try { if (lock) lock.release(); } catch (e) {}
    setTimeout(() => { for (const p of Object.values(peers)) dropPC(p); clients.forEach((c) => { try { c.end(); } catch (e) {} }); }, 400);
  };
  connect(); wake();
  return L;
}
window.GameLink = { open, newCode, cleanCode };
})();
