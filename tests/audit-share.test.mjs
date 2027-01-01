// The parts of the map, dealt among those who go over the screens: how many go out is the product's to say, and what nobody went over is told.
import assert from 'node:assert/strict';
import { rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { audit, bench } from './audit-bench.mjs';

const deeds = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`d${i + 1}`, `Deed ${i + 1}`]));
const part = (n, more = {}) => ({ title: '', for: 'x', who: [], state: 'built', can: deeds(n), ...more });
const SEVEN = { orders: part(20), calls: part(12), bills: part(9), team: part(8), stock: part(6), menu: part(4), home: part(3) };

function dealt(t, parts) {
  const b = bench(t), run = b.start('full');
  b.map = (next) => writeFileSync(path.join(b.projectHome(), 'map.json'), JSON.stringify({ roles: [], records: [], parts: next }));
  b.map(parts);
  b.run = run;
  b.share = (...more) => JSON.parse(b.tool('share', run, '--json', ...more));
  b.said = (...more) => b.tool('share', run, ...more);
  return b;
}
const inShares = (said) => said.shares.map((s) => s.parts.map((p) => p.name));
const names = (said) => said.shares.map((s) => s.name);

test('62 deeds in seven parts go to four, every part once, the heaviest first and each to the lightest so far', (t) => {
  const said = dealt(t, SEVEN).share();
  assert.deepEqual(names(said), ['sweep-1', 'sweep-2', 'sweep-3', 'sweep-4']);
  assert.deepEqual(inShares(said), [['orders'], ['calls', 'home'], ['bills', 'menu'], ['team', 'stock']]);
  assert.deepEqual(said.shares.map((s) => s.deeds), [20, 15, 13, 14]);
});

test('the same map gives the same shares, in whatever order it was written', (t) => {
  const parts = { a: part(5), b: part(5), c: part(5), d: part(5), e: part(5), f: part(5), g: part(5), h: part(5) };
  const b = dealt(t, parts), first = b.share();
  b.map(Object.fromEntries(Object.entries(parts).reverse()));
  rmSync(path.join(b.run, 'share.json'));
  assert.deepEqual(b.share(), first);
});

test('a heavy part stays whole', (t) => {
  assert.deepEqual(inShares(dealt(t, { big: part(40), a: part(2), b: part(2), c: part(2) }).share()), [['big'], ['a', 'c'], ['b']]);
});

test('never fewer than two where there are two parts, and never more than there are parts', (t) => {
  assert.equal(dealt(t, { a: part(1), b: part(1) }).share().shares.length, 2);
  assert.equal(dealt(t, { a: part(90) }).share().shares.length, 1);
  assert.equal(dealt(t, { a: part(90), b: part(90) }).share().shares.length, 2);
});

test('a part where one only looks is dealt; a dropped, a planned, a gone one and one that belongs to another are not', (t) => {
  const said = dealt(t, { looks: part(0), unsaid: part(0, { can: null }), dropped: part(3, { drop: 'no part' }), planned: part(3, { state: 'planned' }), joined: part(3, { into: 'looks' }), gone: part(3, { gone: true }) }).share();
  assert.deepEqual(inShares(said).flat().sort(), ['looks', 'unsaid']);
  assert.deepEqual(said.shares.map((s) => s.deeds), [0, 0]);
});

test('a line for each sweeper with its parts by title and id, that all go out first, and the three of the second look by their acts', (t) => {
  const b = dealt(t, { orders: part(20, { title: 'הזמנות' }), calls: part(1) }), said = b.said();
  assert.match(said, /^sweep-1 .*הזמנות \(orders\).*20 deeds$/m);
  assert.match(said, /^sweep-2 .*calls.*1 deed$/m);
  assert.match(said, /All 2 go out in the first minutes, together, before the second look\./);
  assert.match(said, /^The second look.*sweep-3 \(list, two\).*sweep-4 \(both, left, undo\).*sweep-5 \(again, wrong, address\)/m);
});

test('what was dealt is kept with the run, and asked again before anybody wrote it has the same names', (t) => {
  const b = dealt(t, SEVEN), first = b.share();
  const { shares, second } = first;
  assert.deepEqual(b.read(path.join(b.run, 'share.json')), { shares, second });
  assert.deepEqual(b.share(), { ...first, before: true });
});

test('a part that was dealt keeps its share: asked again after a later wave, or after a file stands, the names are the same', (t) => {
  const b = dealt(t, SEVEN), one = b.share('--parts', 'orders,calls');
  b.share('--parts', 'bills,team');
  assert.deepEqual(b.share('--parts', 'orders,calls').shares, one.shares);
  const all = b.share();
  b.files({ 'results/sweep-1.json': {} }, b.run);
  assert.deepEqual(b.share(), all);
  assert.deepEqual(inShares(all).flat().sort(), Object.keys(SEVEN).sort());
});

test('--parts deals these alone, by id or title, and a name that is no part is refused', (t) => {
  const b = dealt(t, { ...SEVEN, calls: part(12, { title: 'קריאות' }), later: part(2, { state: 'planned' }) });
  assert.deepEqual(inShares(b.share('--parts', 'orders,קריאות')), [['orders'], ['calls']]);
  assert.match(b.refused('share', b.run, '--parts', 'orders,nothing'), /nothing/);
  assert.match(b.refused('share', b.run, '--parts', 'later'), /later/);
});

test('a later wave counts on after the files of the run, and keeps the second look that was named', (t) => {
  const b = dealt(t, SEVEN), one = b.share('--parts', 'orders,calls');
  assert.deepEqual(names(one), ['sweep-1', 'sweep-2']);
  const early = b.share('--parts', 'bills,team');
  assert.deepEqual(names(early), ['sweep-6', 'sweep-7'], 'nobody wrote yet, and the names that were given are taken');
  b.files({ 'results/sweep-1.json': {}, 'results/sweep-9.json': {} }, b.run);
  const two = b.share('--parts', 'stock,menu');
  assert.deepEqual(names(two), ['sweep-10', 'sweep-11']);
  assert.deepEqual(two.second, one.second);
  assert.match(b.said('--parts', 'home'), /The second look was named before: sweep-3/);
  assert.deepEqual(b.read(path.join(b.run, 'share.json')).shares.flatMap((s) => s.parts.map((p) => p.name)).sort(), Object.keys(SEVEN).sort());
});

test('without a map, or with nothing to deal, it says so', (t) => {
  const b = bench(t), run = b.start('full');
  assert.match(b.refused('share', run), /audit\.mjs map/);
});

/* what "check" says of it */
const TWO = { calls: part(1, { title: 'קריאות' }), bills: part(0, { title: 'חשבוניות' }) };
const row = (screen, more = {}) => ({ screen, role: 'מוקדנית', did: [], tried: { sight: 'ok' }, ...more });
const wrote = (...rows) => ({ round: rows, claims: [] });
const CALLS = row('מסך קריאות', { did: ['calls.d1'] }), BILLS = row('מסך חשבונות');

function checked(t, files, { data = {}, share = true, asks, mode = 'area', parts = TWO } = {}) {
  const b = dealt(t, parts), of = audit({ mode, ...(mode === 'area' ? { area: 'הכול' } : {}), round: [DONE], ...data }), at = b.start(mode, ...(mode === 'area' ? ['--area', 'הכול'] : []));
  b.fill(at, of);
  if (share) b.tool('share', at);
  b.files(files, at);
  if (asks) b.files({ 'run.json': { ...b.read(path.join(at, 'run.json')), asks } }, at);
  return { b, at, said: () => b.raw('check', at), text: () => { const r = b.raw('check', at); return r.stdout + r.stderr; } };
}
const DONE = { ...audit().round[0], did: ['calls.d1'] };
const NO_ROW = /no row from whoever went over the screens/;

test('a dealt part with no row is told, with who had it and what to do about it', (t) => {
  const run = checked(t, { 'results/sweep-1.json': wrote(CALLS) });
  const said = run.text();
  assert.match(said, /1 part .*no row from whoever went over the screens: חשבוניות \(sweep-1\)/);
  assert.match(said, /fresh ux-sweeper.*not_tried.*part:bills/);
  assert.equal(said.match(/no row from whoever/g).length, 1);
});

test('a row counts by the deeds in it, by its part, or by the part that audit.json gives its screen', (t) => {
  const byDeed = checked(t, { 'results/sweep-1.json': wrote(CALLS), 'results/sweep-2.json': wrote(row('מסך', { part: 'חשבוניות' })) });
  assert.match(byDeed.text(), /^ok/);
  const byReport = checked(t, { 'results/sweep-1.json': wrote(CALLS, BILLS) }, { data: { round: [row('מסך חשבונות', { part: 'חשבוניות' }), DONE] } });
  assert.doesNotMatch(byReport.text(), NO_ROW);
});

test('a row of the second look alone does not count, and nothing is said before anybody wrote', (t) => {
  const second = { 'results/sweep-1.json': wrote(CALLS), 'results/sweep-3.json': { acts: ['list', 'two'], round: [row('חשבוניות')], claims: [] } };
  assert.match(checked(t, second).text(), NO_ROW);
  assert.doesNotMatch(checked(t, {}).text(), NO_ROW);
});

test('what stays is named in not_tried, and then it stands', (t) => {
  const run = checked(t, { 'results/sweep-1.json': wrote(CALLS) }, { data: { not_tried: [{ left: ['part:bills'], what: 'מסך החשבונות', why: 'לא היה מי שימשיך' }] } });
  assert.match(run.text(), /^ok/);
});

test('where nobody dealt the parts, that is said alone, and a run from before is left alone', (t) => {
  const files = { 'results/sweep-1.json': wrote(CALLS) };
  assert.match(checked(t, files, { share: false }).text(), /nobody dealt.*audit\.mjs share/);
  assert.match(checked(t, files, { share: false, asks: 8 }).text(), /^ok/);
  assert.match(checked(t, files, { asks: 8 }).text(), /^ok/);
  const all = checked(t, { 'results/sweep-1.json': wrote(CALLS), 'results/sweep-2.json': wrote(row('חשבוניות')) }, { share: false }).text();
  assert.match(all, /nobody dealt/, 'also where every part has a row');
  assert.doesNotMatch(all, NO_ROW);
});

test('in a whole check a part that nobody dealt and nobody went over is told, and one that was left for the next run is not', (t) => {
  const parts = { ...TWO, stock: part(2, { title: 'מלאי' }) };
  const full = (data) => {
    const b = dealt(t, parts), at = b.start('full');
    b.fill(at, audit(data));
    b.tool('share', at, '--parts', 'calls,bills');
    b.files({ 'results/sweep-1.json': wrote(CALLS), 'results/sweep-2.json': wrote(row('חשבוניות')) }, at);
    const r = b.raw('check', at);
    return r.stdout + r.stderr;
  };
  assert.match(full({}), /no row from whoever went over the screens: מלאי \(dealt to nobody\)/);
  assert.doesNotMatch(full({ not_played: { מלאי: 'left for the next run, by decision' } }), NO_ROW);
});
