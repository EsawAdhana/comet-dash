// Run with: node hexlands/test.js [games per setup, default 6]
// Loads the engine and bots straight out of index.html, so it tests what ships.
const fs = require('fs'), path = require('path'), assert = require('assert');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const pick = (mark) => { const s = scripts.find((x) => x.includes(mark)); assert(s, 'missing script: ' + mark); return s; };
const window = {};
new Function('window', 'module', pick('===== Engine'))(window, undefined);
new Function('window', 'module', pick('===== Bot AI'))(window, undefined);
const { Engine: E, AI } = window;
const { sum } = E;
const GAMES = +process.argv[2] || 6;

let passed = 0, failed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { failed++; console.log(`FAIL ${name}\n     ${e.stack.split('\n').slice(0, 3).join('\n     ')}`); } };
const seats = (n) => Array.from({ length: n }, (_, i) => ({ name: 'P' + i, color: '#fff', isBot: true, level: i % 2 ? 'casual' : 'strong' }));
const game = (n = 3, extra = {}) => E.newGame({ seed: 7, players: seats(n), ...extra });
function toRoll(s) { while (s.phase.startsWith('setup')) AI.step(s); return s; }
function hand(s, p, h) { for (let r = 0; r < 5; r++) { s.bank[r] += s.players[p].hand[r] - h[r]; s.players[p].hand[r] = h[r]; } }
function dev(s, p, type) { s.devDeck.splice(s.devDeck.indexOf(type), 1); s.players[p].devs.push({ type, turn: -1 }); }

function invariants(s) {
  for (let r = 0; r < 5; r++) assert.equal(s.bank[r] + sum(s.players.map((P) => P.hand[r])), 19, 'resource ' + r + ' leaked');
  assert(s.bank.every((x) => x >= 0) && s.players.every((P) => P.hand.every((x) => x >= 0)), 'negative cards');
  s.players.forEach((P, p) => {
    const mine = s.verts.filter((v) => v.owner === p);
    assert.equal(P.setts + mine.filter((v) => v.type === 1).length, 5);
    assert.equal(P.cities + mine.filter((v) => v.type === 2).length, 4);
    assert.equal(P.roads + s.edges.filter((e) => e.owner === p).length, 15);
  });
  s.verts.forEach((v) => { if (v.owner >= 0) assert(v.adj.every((a) => s.verts[a].owner < 0), 'settlements touching'); });
}
function playOut(s) {
  let n = 0, short = 0;
  while (s.phase !== 'over') {
    assert(++n < 40000, 'never finished');
    const robber = s.phase === 'robber' ? E.robberHexes(s, s.cur) : null;
    assert(AI.step(s), 'bot stuck in ' + s.phase);
    if (robber) assert(robber.includes(s.robber), 'robber went somewhere illegal');
    invariants(s);
    const ev = s.events && s.events[s.events.length - 1];
    if (ev && ev.short && ev.short.length) short++;
  }
  assert.equal(s.winner, s.cur, 'winner has to win on their own turn');
  assert(E.vp(s, s.winner) >= E.rulesOf(s).target);
  return { rounds: Math.ceil(s.turn / s.players.length), short };
}
function board(s, rules) {
  const adj = (i) => s.hexes.map((h, j) => j).filter((j) => { const a = s.hexes[i], b = s.hexes[j], q = b.q - a.q, r = b.r - a.r; return Math.abs(q) + Math.abs(r) + Math.abs(q + r) === 2; });
  if (rules !== 'random') s.hexes.forEach((h, i) => { if (h.num === 6 || h.num === 8) assert(!adj(i).some((j) => [6, 8].includes(s.hexes[j].num)), 'red numbers touching'); });
  s.hexes.forEach((h) => assert(h.res < 0 ? h.num === 0 : h.num >= 2 && h.num !== 7));
  const vs = s.ports.flatMap((p) => [s.edges[p.edge].a, s.edges[p.edge].b]);
  assert.equal(new Set(vs).size, vs.length, 'ports share a corner');
  const at = s.ports.map((p) => { const e = s.edges[p.edge], h = s.hexes[e.hexes[0]]; const mx = (s.verts[e.a].x + s.verts[e.b].x) / 2, my = (s.verts[e.a].y + s.verts[e.b].y) / 2, L = Math.hypot(mx - h.x, my - h.y); return [mx + (mx - h.x) / L * .72, my + (my - h.y) / L * .72]; });
  at.forEach((a, i) => {
    s.hexes.forEach((h) => assert(Math.hypot(a[0] - h.x, a[1] - h.y) > 1.3, 'port on land'));
    at.forEach((b, j) => i < j && assert(Math.hypot(a[0] - b[0], a[1] - b[1]) > .8, 'ports overlap'));
  });
  assert.deepEqual([0, 1, 2, 3, 4].filter((r) => !s.ports.some((p) => p.res === r)), s.ports.length < 5 ? [0, 1, 2, 3, 4].filter((r) => !s.ports.some((p) => p.res === r)) : [], 'a 2:1 port is missing');
}

// ---- boards ----
const stats = [];
for (const m of E.MAPS) {
  if (m.rows) test(`map ${m.id} is playable`, () => assert.equal(E.mapProblem(m.rows), ''));
  test(`map ${m.id} boards are fair over 60 seeds`, () => { for (let seed = 1; seed <= 60; seed++) board(game(4, { seed, map: m.id })); });
  for (const n of [2, 3, 4]) test(`map ${m.id}, ${n} players: bots finish legal games`, () => {
    const out = [];
    for (let seed = 1; seed <= GAMES; seed++) out.push(playOut(game(n, { seed: seed * 97, map: m.id })));
    stats.push(`${m.id} x${n}: ${(sum(out.map((o) => o.rounds)) / out.length).toFixed(1)} rounds, ${sum(out.map((o) => o.short))} bank shortages`);
  });
}
test('classic keeps the original tile and number set', () => {
  const s = game(4), c = (f) => s.hexes.map(f).sort((a, b) => a - b).join();
  assert.equal(c((h) => h.res), '-1,0,0,0,0,1,1,1,2,2,2,2,3,3,3,3,4,4,4');
  assert.equal(c((h) => h.num), '0,2,3,3,4,4,5,5,6,6,8,8,9,9,10,10,11,11,12');
  assert.equal(s.ports.length, 9);
});
test('every rule combination finishes', () => {
  for (const n of [2, 3, 4]) for (const target of E.targetsFor(n, 19)) for (const limit of [7, 9, 99]) for (const dice of ['random', 'balanced']) for (const friendly of [true, false]) for (const numbers of ['balanced', 'random'])
    playOut(game(n, { seed: target * limit, rules: { target, limit, dice, friendly, numbers, first: 'random' } }));
});
test('random hand-made maps: rejected with a reason, or playable to the end', () => {
  let ok = 0;
  const rnd = (() => { let a = 99; return () => (a = (a * 16807) % 2147483647) / 2147483647; })();
  for (let k = 0; k < 400; k++) {
    const p = 0.25 + rnd() * 0.75, rows = Array.from({ length: E.GRID_H }, () => Array.from({ length: E.GRID_W }, () => (rnd() > p ? '.' : 'ooowbsgmd'[Math.floor(rnd() * 9)])).join(''));
    if (E.mapProblem(rows)) continue;
    ok++;
    const s = game(2 + (k % 3), { seed: k + 1, map: 'custom', rows }); board(s, 'random');
    assert.equal(s.map, 'custom');
    if (ok <= 40) playOut(s);
  }
  assert(ok > 60, 'too few valid maps to mean anything: ' + ok);
});
test('the hardest target offered can still be won on the most cramped map', () => {
  for (const rows of [['.ooo', 'ooo', 'oooo'], ['.oo.', 'ooo', 'oooo', 'ooo', '.oo.'], ['.ooo', 'oooo', 'oo.oo', 'ooo', '.oo']]) for (const n of [2, 3, 4]) {
    const target = Math.max(...E.targetsFor(n, E.parseRows(rows).length));
    for (let seed = 1; seed <= 5; seed++) playOut(game(n, { seed: seed * 31, map: 'custom', rows, rules: { target } }));
  }
});
test('hand-made map checks', () => {
  assert.match(E.mapProblem(['ooo']), /7 more tiles/);
  assert.match(E.mapProblem(['ooooo', 'oooo', '.....', '.....', 'ooooo']), /connect/);
  assert.match(E.mapProblem(['ddddd', 'oooo', 'ooooo'].map((r) => r)), /desert/);
  assert.match(E.mapProblem(['ooooo', 'ooxo', 'ooooo']), /unknown/);
  assert(E.mapProblem(null)); assert(E.mapProblem([]));
  assert.equal(game(3, { map: 'custom', rows: ['oo'] }).map, 'classic', 'a broken map falls back to classic');
});

// ---- rules, one per bug that was fixed ----
test('points gained on another turn win when your turn starts', () => {
  const s = toRoll(game(3)); s.phase = 'main';
  s.players[1].devs = Array.from({ length: 8 }, () => ({ type: 1, turn: 0 }));
  E.endTurn(s); assert.equal(s.winner, 1); assert.equal(s.phase, 'over');
});
test('any development card can be played before rolling, and rolling still comes next', () => {
  for (const [type, play] of [[2, 'playRoadBuilding'], [3, 'playYearOfPlenty'], [4, 'playMonopoly'], [0, 'playKnight']]) {
    const s = toRoll(game(3)); dev(s, 0, type);
    assert.deepEqual(E.playableDevs(s, 0), [type]);
    E[play](s, 0, 0, 1);
    if (type === 2) { assert.equal(s.phase, 'roadBuilding'); E.placeRoad(s, 0, E.legalRoads(s, 0)[0]); E.placeRoad(s, 0, E.legalRoads(s, 0)[0]); }
    if (type === 0) { const h = E.robberHexes(s, 0)[0]; E.moveRobber(s, 0, h); }
    assert.equal(s.phase, 'roll'); invariants(s);
    assert.deepEqual(E.playableDevs(s, 0), []);
  }
});
test('a card that would do nothing is not offered', () => {
  const s = toRoll(game(3)); s.phase = 'main'; dev(s, 0, 2); dev(s, 0, 3);
  s.players[0].roads = 0; s.bank = [0, 0, 0, 0, 0];
  assert.deepEqual(E.playableDevs(s, 0), []);
  assert.throws(() => E.playRoadBuilding(s, 0)); assert.throws(() => E.playYearOfPlenty(s, 0, 0, 1));
  assert.equal(s.players[0].devs.length, 2);
});
test('Year of Plenty copes with a bank holding one card', () => {
  const s = toRoll(game(3)); dev(s, 0, 3); s.bank = [0, 0, 1, 0, 0]; const had = s.players[0].hand[2];
  assert.throws(() => E.playYearOfPlenty(s, 0, 2, 2)); E.playYearOfPlenty(s, 0, 2);
  assert.equal(s.players[0].hand[2], had + 1); assert.equal(s.bank[2], 0);
});
test('nothing can be bought, built or traded outside your own main phase', () => {
  const s = toRoll(game(3)); [0, 1, 2].forEach((p) => hand(s, p, [3, 3, 3, 3, 3]));
  for (const phase of ['roll', 'robber', 'discard', 'over']) {
    s.phase = phase;
    assert.throws(() => E.buyDev(s, 0)); assert.throws(() => E.bankTrade(s, 0, 0, 1)); assert.throws(() => E.playerTrade(s, 0, 1, [1, 0, 0, 0, 0], [0, 1, 0, 0, 0]));
    assert.throws(() => E.buildCity(s, 0, E.legalCities(s, 0)[0])); assert.throws(() => E.placeRoad(s, 0, E.legalRoads(s, 0)[0])); assert.throws(() => E.endTurn(s));
  }
  s.phase = 'main'; assert.throws(() => E.buyDev(s, 1)); assert.throws(() => E.playerTrade(s, 1, 2, [1, 0, 0, 0, 0], [0, 1, 0, 0, 0]));
  assert.throws(() => E.playerTrade(s, 0, 1, [1, 0, 0, 0, 0], [0, 0, 0, 0, 0]), 'no gifts'); assert.throws(() => E.playerTrade(s, 0, 1, [-1, 2, 0, 0, 0], [0, 0, 1, 0, 0]));
  invariants(s);
});
test('discard limit follows the rules', () => {
  for (const [limit, out] of [[7, [0, 1]], [9, [1]], [99, []]]) {
    const s = toRoll(game(3, { rules: { limit } })); hand(s, 0, [4, 4, 0, 0, 0]); hand(s, 1, [4, 4, 2, 0, 0]); hand(s, 2, [1, 0, 0, 0, 0]);
    E.roll(s, 0, [3, 4]); assert.deepEqual(s.pendingDiscard, out);
  }
});
test('friendly robber protects anyone showing 2 points, hidden points excluded', () => {
  const s = toRoll(game(3, { rules: { friendly: true } })); s.phase = 'robber';
  s.players[1].devs.push({ type: 1, turn: 0 });
  const near = (p) => new Set(s.verts.filter((v) => v.owner === p).flatMap((v) => v.hexes));
  assert(E.robberHexes(s, 0).every((h) => !near(1).has(h) && !near(2).has(h)));
  const v = s.verts.find((x) => x.owner === 1); v.type = 2; s.players[1].cities--; s.players[1].setts++;
  assert(E.robberHexes(s, 0).some((h) => near(1).has(h)), '3 points is fair game');
  const bad = [...near(2)].find((h) => h !== s.robber); assert.throws(() => E.moveRobber(s, 0, bad));
});
test('friendly robber always leaves a legal move', () => {
  const s = toRoll(game(4, { map: 'duel', rules: { friendly: true } })); s.phase = 'robber';
  s.verts.forEach((v) => { if (v.owner < 0) { v.owner = 1; v.type = 1; } }); s.players.forEach((P) => { P.setts = 3; P.cities = 4; });
  const hs = E.robberHexes(s, 0); assert(hs.length); E.moveRobber(s, 0, hs[0]); assert.equal(s.phase, 'roll' === s.phase ? 'roll' : 'main');
});
test('balanced dice deal every throw fairly, plain dice stay plain', () => {
  const s = toRoll(game(2, { rules: { dice: 'balanced' } })); const seen = Array(13).fill(0);
  for (let k = 0; k < 24; k++) { s.phase = 'roll'; seen[E.roll(s, 0)]++; }
  assert(seen[7] <= 6 && seen[2] <= 1 && seen[12] <= 1, seen.join());
  const t = toRoll(game(3)); E.roll(t, 0); assert.equal(t.diceDeck, undefined);
});
test('1 v 1 starts from Colonist rules, bigger games from the box rules', () => {
  const a = game(2).rules, b = game(3).rules;
  assert.deepEqual([a.target, a.limit, a.friendly, a.dice], [15, 9, true, 'balanced']); assert.deepEqual([b.target, b.limit, b.friendly, b.dice], [10, 7, false, 'random']);
});
test('a random first player keeps the snake order', () => {
  const starts = new Set();
  for (let seed = 1; seed < 40; seed++) { const s = game(4, { seed, rules: { first: 'random' } }); const o = s.setupOrder; assert.deepEqual(o.slice(0, 4), o.slice(4).reverse()); starts.add(o[0]); toRoll(s); assert.equal(s.cur, o[0]); }
  assert.equal(starts.size, 4);
});
test('the bank running short is reported', () => {
  const s = toRoll(game(4)); const h = s.hexes.findIndex((x, i) => x.res >= 0 && i !== s.robber), H = s.hexes[h];
  s.verts.forEach((v) => { v.owner = -1; v.type = 0; }); [0, 2, 4].forEach((k, i) => { const v = s.verts[H.verts[k]]; v.owner = i; v.type = 2; });
  s.players[3].hand[H.res] += s.bank[H.res] - 1; s.bank[H.res] = 1;
  E.roll(s, 0, [Math.max(1, H.num - 6), H.num - Math.max(1, H.num - 6)]);
  const ev = s.events[s.events.length - 1]; assert(ev.short.includes(H.res)); assert.equal(sum(ev.got.map((g) => g[H.res])), 0);
});
test('a save from before v18 still plays to the end by the old rules', () => {
  const s = JSON.parse(JSON.stringify(toRoll(game(4)))); delete s.rules; delete s.map;
  playOut(s); assert(E.vp(s, s.winner) >= 10);
});
test('a game survives saving and reloading after every step', () => {
  let s = game(3, { map: 'random' }), n = 0;
  while (s.phase !== 'over' && n++ < 5000) { s = JSON.parse(JSON.stringify(s)); AI.step(s); invariants(s); }
  assert.equal(s.phase, 'over');
});

if (process.argv.includes('-v')) console.log(stats.join('\n'));
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
