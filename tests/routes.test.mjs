// The dealing of routes: recipes in, routes out, with no browser. What can follow what is not told to it: it learns that from what was walked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { bench } from './audit-bench.mjs';
import { dealRoutes, walkedInto, idOf } from '../skills/ux-audit/scripts/lib/routes.mjs';

const ACTS = [
  { name: 'book', kind: 'make', roles: ['desk'] },
  { name: 'note', kind: 'move', roles: ['desk', 'boss'] },
  { name: 'approve', kind: 'answer', roles: ['boss'] },
  { name: 'price', kind: 'money', amount: true, roles: ['desk'] },
  { name: 'finish', kind: 'end', roles: ['worker'] },
  { name: 'cancel', kind: 'end', roles: ['desk'] },
  { name: 'reopen', kind: 'undo', roles: ['boss'] },
];
/** A product of three roles, as the walk would meet it: after the end nothing but a note and the way back is open. */
function play(routes) {
  const can = (s, act) => ({ note: true, approve: s === 'waiting', price: s !== 'cancelled' && s !== 'done', finish: s === 'approved', cancel: s === 'waiting' || s === 'approved', reopen: s === 'cancelled' })[act] ?? false;
  const to = { book: 'waiting', approve: 'approved', finish: 'done', cancel: 'cancelled', reopen: 'waiting' };
  const all = ACTS.filter((a) => a.kind !== 'make').flatMap((a) => a.roles.map((by) => ({ act: a.name, by })));
  return routes.map((r) => {
    const at = {};
    return { n: r.n, steps: r.steps.map((s) => {
      const of = s.of ?? 1, make = s.act === 'book', did = make || can(at[of], s.act);
      if (did) at[of] = to[s.act] ?? at[of];
      return { ...s, did, offers: all.filter((x) => can(at[of], x.act)).map(idOf), shut: all.filter((x) => !can(at[of], x.act)).map(idOf) };
    }) };
  });
}
const pairsOf = (walked) => new Set(walked.flatMap((w) => { const done = w.steps.filter((s) => s.did && (s.of ?? 1) === 1).map(idOf); return done.slice(1).map((id, i) => `${done[i]}>${id}`); }));
/** Every pair that this product lets follow each other. */
function every() {
  const ids = ACTS.filter((a) => a.kind !== 'make').flatMap((a) => a.roles.map((by) => idOf({ act: a.name, by }))), states = ['waiting', 'approved', 'done', 'cancelled'], out = new Set();
  const can = (s, id) => play([{ n: 1, steps: [] }]) && ({ note: true, approve: s === 'waiting', price: s === 'waiting' || s === 'approved', finish: s === 'approved', cancel: s === 'waiting' || s === 'approved', reopen: s === 'cancelled' })[id.split('@')[0]];
  const to = { approve: 'approved', finish: 'done', cancel: 'cancelled', reopen: 'waiting' };
  for (const a of ids) for (const s of states) if (can(s, a)) for (const b of ids) if (a !== b && can(to[a.split('@')[0]] ?? s, b)) out.add(`${a}>${b}`);
  return out;
}

test('each route begins with an act that makes a record, and goes on in the hands of all the roles', () => {
  const { routes } = dealRoutes({ acts: ACTS, most: 20 });
  assert.equal(routes.length, 20);
  for (const r of routes) { assert.equal(r.steps[0].act, 'book', JSON.stringify(r)); assert.ok(r.steps.length > 1); }
  assert.deepEqual(new Set(routes.flatMap((r) => r.steps.map((s) => s.by))), new Set(['desk', 'boss', 'worker']));
  assert.deepEqual(routes.map((r) => r.n), routes.map((_, i) => i + 1));
});

test('the same seed deals the same routes, and another one deals others', () => {
  const deal = (seed) => JSON.stringify(dealRoutes({ acts: ACTS, most: 30, seed }).routes);
  assert.equal(deal(7), deal(7));
  assert.notEqual(deal(7), deal(8));
  /* also where the recipes were written in another order */
  assert.equal(JSON.stringify(dealRoutes({ acts: [...ACTS].reverse(), most: 30, seed: 7 }).routes), deal(7));
});

test('dealt, walked and dealt again, every pair that can follow each other is walked, in few routes', () => {
  let book = {}, all = [];
  for (let n = 0; n < 6; n += 1) {
    const { routes } = dealRoutes({ acts: ACTS, book, most: 12, seed: 3 }), walked = play(routes);
    all = [...all, ...walked];
    book = walkedInto(book, walked);
    if ([...every()].every((p) => pairsOf(all).has(p))) break;
  }
  assert.deepEqual([...every()].filter((p) => !pairsOf(all).has(p)), []);
  /* 33 pairs or so, five and more in a route */
  assert.ok(all.length <= 36, `${all.length} routes for ${every().size} pairs`);
});

test('an order that does not exist is met once, and never dealt again', () => {
  const met = new Map();
  let book = {};
  for (let n = 0; n < 5; n += 1) {
    const { routes } = dealRoutes({ acts: ACTS, book, most: 10, seed: n });
    const walked = play(routes);
    for (const w of walked) { let last = null; for (const s of w.steps) { if (!s.did) met.set(`${last}>${idOf(s)}`, [...met.get(`${last}>${idOf(s)}`) ?? [], n]); else last = idOf(s); } }
    book = walkedInto(book, walked);
  }
  for (const [pair, rounds] of met) assert.equal(new Set(rounds).size, 1, `${pair} was dealt in the rounds ${rounds}`);
});

test('that one act could not be done because a value was not taken teaches nothing of the order', () => {
  const book = walkedInto({}, [{ n: 1, steps: [{ act: 'book', by: 'desk', did: true }, { act: 'price', by: 'desk', did: false, rule: true }] }]);
  assert.ok(dealRoutes({ acts: ACTS, book, most: 40 }).routes.some((r) => r.steps[1].act === 'price'));
});

test('what was walked before is not dealt again: the next dealing goes on to what is left', () => {
  const first = dealRoutes({ acts: ACTS, most: 12, seed: 3 }), book = walkedInto({}, play(first.routes)), did = pairsOf(play(first.routes));
  const next = dealRoutes({ acts: ACTS, book, most: 6, seed: 3, from: 13 }).routes;
  assert.equal(next[0].n, 13);
  for (const r of next.filter((x) => x.why === 'pairs')) assert.ok([...pairsOf(play([r]))].some((p) => !did.has(p)), `route ${r.n} has nothing new`);
});

test('two routes begin with the same two acts the other way round, so that their ends can be held against each other', () => {
  const { routes } = dealRoutes({ acts: ACTS, most: 30, seed: 5 });
  const starts = routes.filter((r) => r.why === 'pairs' && r.steps.length > 2).map((r) => r.steps.slice(1, 3).map(idOf)), turned = starts.filter(([a, b]) => starts.some(([c, d]) => a === d && b === c));
  assert.ok(turned.length >= starts.length / 2, `${turned.length} of ${starts.length}`);
});

test('beside the pairs come threes, less and more and nothing for an amount, the same act twice, and two records side by side', () => {
  let book = {};
  const met = { why: new Set(), amounts: new Set() };
  for (let n = 0; n < 3; n += 1) {
    const { routes } = dealRoutes({ acts: ACTS, book, most: 40, seed: 2 });
    for (const r of routes) { met.why.add(r.why); for (const s of r.steps) if (s.amount) { met.amounts.add(s.amount); assert.equal(s.act, 'price'); } }
    for (const r of routes.filter((x) => x.why === 'twice')) assert.ok(r.steps.some((s, i) => i && idOf(s) === idOf(r.steps[i - 1])), JSON.stringify(r));
    for (const r of routes.filter((x) => x.why === 'side')) assert.deepEqual([r.steps.filter((s) => s.act === 'book').length, new Set(r.steps.map((s) => s.of ?? 1)).size], [2, 2]);
    book = walkedInto(book, play(routes));
  }
  assert.deepEqual([...met.why].sort(), ['amount', 'back', 'pairs', 'side', 'threes', 'twice']);
  assert.deepEqual([...met.amounts].sort(), ['less', 'more', 'nothing']);
});

test('what was kept of an earlier dealing leaves room for the rest: pairs never take all of it', () => {
  const many = [...ACTS, ...Array.from({ length: 12 }, (_, i) => ({ name: `step${i}`, kind: 'move', roles: ['desk'] }))];
  const { routes, left } = dealRoutes({ acts: many, most: 40 });
  assert.ok(routes.filter((r) => r.why !== 'pairs').length >= 8, JSON.stringify(routes.map((r) => r.why)));
  assert.ok(left.pairs > 0);
});

test('the clock is moved between two acts only where it can be moved', () => {
  assert.ok(!dealRoutes({ acts: ACTS, most: 60 }).routes.some((r) => r.steps.some((s) => s.days)));
  const { routes } = dealRoutes({ acts: ACTS, most: 60, clock: true }), moved = routes.filter((r) => r.why === 'clock');
  assert.ok(moved.length > 0);
  for (const r of moved) assert.ok(r.steps.slice(1).some((s) => s.days > 0));
});

test('what an act was learned after is known from the first dealing: it is dealt after that and not before', () => {
  const acts = ACTS.map((a) => ({ ...a, after: { finish: ['approve'], reopen: ['cancel'] }[a.name] }));
  for (const r of dealRoutes({ acts, most: 30 }).routes) for (const [i, s] of r.steps.entries()) for (const [act, needs] of [['finish', 'approve'], ['reopen', 'cancel']]) if (s.act === act) assert.ok(r.steps.slice(0, i).some((x) => x.act === needs && (x.of ?? 1) === (s.of ?? 1)), JSON.stringify(r));
  /* a page that offers it at once knows better than the one who taught it */
  const book = walkedInto({}, [{ steps: [{ act: 'book', by: 'desk', did: true, offers: ['finish@worker'], shut: [] }] }]);
  assert.ok(dealRoutes({ acts, book, most: 30 }).routes.some((r) => r.steps[1].act === 'finish'));
});

test('before something is undone, everything that can be lost by it was written', () => {
  const acts = ACTS.map((a) => ({ ...a, after: { finish: ['approve'], reopen: ['cancel'] }[a.name] })), { routes } = dealRoutes({ acts, most: 30 }), back = routes.filter((r) => r.why === 'back');
  const written = new Set(back.flatMap((r) => r.steps.slice(1, r.steps.findIndex((s) => s.act === 'reopen')).map(idOf)));
  for (const id of ['price@desk', 'note@desk', 'note@boss', 'approve@boss']) assert.ok(written.has(id), id);
  assert.ok(back.length <= 3, String(back.length));
});

test('with nothing that makes a record, or nothing to do with it, it says what is missing', () => {
  assert.throws(() => dealRoutes({ acts: ACTS.slice(1) }), /makes a record/);
  assert.throws(() => dealRoutes({ acts: ACTS.slice(0, 1) }), /nothing .* done with/);
});

const learned = { acts: ACTS.map((a) => ({ name: a.name, kind: a.kind, ...(a.amount ? { amount: true } : {}), by: Object.fromEntries(a.roles.map((r) => [r, { member: r }])) })) };

test('audit.mjs routes deals out of what was learned, writes it, and goes on after what was walked', (t) => {
  const b = bench(t), run = b.start('full');
  assert.match(b.refused('routes', run), /nothing was learned yet.*learn/s);
  b.files({ 'acts.json': learned }, run);
  const said = b.tool('routes', run, '--most', '12', '--seed', '4'), read = () => JSON.parse(readFileSync(path.join(run, 'routes.json'), 'utf8'));
  assert.match(said, /12 routes/);
  assert.match(said, /1 +pairs +book desk, /);
  assert.match(said, /walk .*--routes 1-12/);
  const first = read();
  assert.equal(first.routes.length, 12);
  /* the walk writes what came of each into the same file */
  first.routes.slice(0, 5).forEach((r) => { r.walked = play([r])[0].steps; });
  b.files({ 'routes.json': first }, run);
  const again = b.tool('routes', run, '--most', '6', '--seed', '4'), next = read();
  assert.deepEqual(next.routes.map((r) => r.n), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.ok(next.routes.slice(0, 5).every((r) => r.walked), again);
  /* days pass only where a server goes by the clock of the run, and somebody said that they may */
  assert.match(b.refused('routes', run, '--most', '40', '--days'), /no server of this run goes by its clock.*audit\.mjs clock/s);
  writeFileSync(path.join(run, 'clock.json.seen'), `${JSON.stringify({ pid: process.pid, what: 'node', at: 'x' })}\n`);
  assert.match(b.tool('routes', run, '--most', '60', '--seed', '4', '--days'), /days pass .*\(after \d days?\)/);
  assert.doesNotMatch(b.tool('routes', run, '--most', '60', '--seed', '4'), /days pass/);
  /* the next run of the project begins where this one ended */
  const later = b.start('full');
  b.files({ 'acts.json': learned }, later);
  b.tool('routes', later, '--most', '6', '--seed', '4');
  const did = pairsOf(first.routes.slice(0, 5).map((r) => ({ steps: r.walked })));
  for (const r of JSON.parse(readFileSync(path.join(later, 'routes.json'), 'utf8')).routes.filter((x) => x.why === 'pairs')) assert.ok([...pairsOf(play([r]))].some((p) => !did.has(p)), JSON.stringify(r));
});

test('what could not be done because something stood in the way is dealt again when somebody says so, and only then', (t) => {
  const b = bench(t), run = b.start('full'), read = () => JSON.parse(readFileSync(path.join(run, 'routes.json'), 'utf8'));
  b.files({ 'acts.json': learned }, run);
  b.tool('routes', run, '--most', '12', '--seed', '4');
  /* nothing after the first act was ever done */
  const first = read(), hands = first.routes.flatMap((r) => r.steps.slice(1).map(idOf));
  for (const r of first.routes) r.walked = r.steps.map((s, i) => ({ ...s, did: i === 0, offers: [], shut: i === 0 ? [...new Set(hands)] : [] }));
  b.files({ 'routes.json': first }, run);
  assert.match(b.tool('routes', run, '--most', '12', '--seed', '4'), /everything that can be dealt.*could not be done.*--again/s);
  const said = b.tool('routes', run, '--most', '12', '--seed', '4', '--again');
  assert.match(said, /12 routes/);
  const now = read().routes.filter((r) => !r.walked);
  assert.equal(now.length, 12);
  assert.equal(read().again, now[0].n, 'from where on a walk is judged');
  b.tool('routes', run, '--most', '6', '--seed', '4');
  assert.equal(read().again, now[0].n, 'another dealing after it changes nothing of that');
  assert.ok(now.every((r) => r.steps.length > 1 && r.n > 12), JSON.stringify(now[0]));
  /* what is known to come after something else stays known */
  const kept = JSON.parse(readFileSync(path.join(path.dirname(path.dirname(run)), 'walked.json'), 'utf8'));
  assert.ok(Object.values(kept.after).every((of) => Object.values(of).every((x) => x.opens || x.stays)), JSON.stringify(kept.after));
});
