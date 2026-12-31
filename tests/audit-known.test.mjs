// What is known of each part of a product: who looked there, how, when, what changed since, and where to go next.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { audit, auditOfVersion2, bench, finding, scenario } from './audit-bench.mjs';
import { ACTS } from '../skills/ux-audit/scripts/lib/rules.mjs';

const PARTS = ['bills', 'menu', 'orders', 'staff', 'tables'];
const CAN = { bills: { pay: 'לקבל תשלום' }, menu: { look: 'לראות את התפריט' }, orders: { add: 'לרשום הזמנה', note: 'לכתוב הערה' }, staff: {}, tables: { move: 'להזיז שולחן' } };

/** A project with five parts and its map, all in a commit; `ran` writes a run into its home as one that was reported. */
function made(t) {
  const b = bench(t);
  b.git('init', '-q', '.');
  b.files({ 'package.json': { dependencies: { next: '16' } }, ...Object.fromEntries(PARTS.map((p) => [`app/${p}/page.tsx`, 'export default () => 1'])) });
  b.commit();
  b.tool('map');
  const file = path.join(b.projectHome(), 'map.json'), map = b.read(file);
  for (const name of PARTS) Object.assign(map.parts[name], { can: CAN[name], for: 'x', state: 'built' });
  writeFileSync(file, JSON.stringify(map));
  const kept = [], findings = {};
  b.ran = (data, results = {}) => {
    const number = kept.length + 1, run = `2026-12-0${number}-1000-full`, at = path.join(b.projectHome(), 'runs', run);
    b.files({ 'audit.json': data, 'run.json': { number, mode: 'full', at: `2026-12-0${number} 10:00`, commit: b.git('rev-parse', 'HEAD').trim(), dirty: {} }, ...results }, at);
    kept.push({ run, number, mode: 'full', at: `2026-12-0${number} 10:00` });
    for (const f of data.findings ?? []) findings[f.id] = { title: f.title, priority: f.priority, state: 'open', first: run, last: run };
    b.files({ 'ledger.json': { version: 2, findings, runs: kept, taken: {}, counter: number } }, b.projectHome());
    return run;
  };
  b.known = () => JSON.parse(b.tool('known', '--json'));
  return b;
}
const of = (said, name) => said.parts.find((p) => p.name === name);
const data = (more) => audit({ scenarios: [], findings: [], round: [], coverage: [], ...more });
const did = (id, ...deeds) => scenario({ id, status: 'pass', findings: [], did: deeds });
const tried = (part, ...acts) => ({ screen: part, part, role: 'x', did: [], tried: Object.fromEntries(acts.map((a) => [a, 'ok'])) });

test('of each part: how many did a job there, in how many runs, what the round tried, whether an examiner looked, and its findings', (t) => {
  const b = made(t);
  b.ran(data({ scenarios: [did('S1', 'orders.add'), did('S2', 'orders.add'), scenario({ id: 'S3', status: 'untested', did: ['orders.note'] })], findings: [finding({ area: 'orders' })], round: [tried('orders', 'sight', 'empty'), tried('menu', 'sight')] }), { 'results/exam-1.json': { findings: [{ title: 'x', area: 'orders' }] } });
  b.ran(data({ scenarios: [did('S1', 'orders.note')], round: [tried('orders', 'twice')] }), { 'results/needs-1.json': { needs: [{ area: 'tables', line: 'x' }] } });
  const said = b.known(), orders = of(said, 'orders');
  assert.deepEqual([orders.word, orders.people, orders.tried, orders.never, orders.examiner, orders.findings, orders.open, orders.last.number, orders.changed],
    ['some', { jobs: 3, runs: 2 }, ['sight', 'empty', 'twice'], ACTS.filter((a) => !['sight', 'empty', 'twice'].includes(a)), true, ['U1'], ['U1'], 2, false]);
  assert.deepEqual(['menu', 'tables', 'staff', 'bills'].map((n) => of(said, n).word), ['once', 'once', 'never', 'never']);
  assert.equal(said.runs, 2);
  assert.match(b.tool('known'), /orders[^\n]*some[^\n]*3 jobs in 2 runs/);
});

const MOST = ACTS.filter((a) => !['undo', 'two', 'many'].includes(a));

test('well known is a lot: three jobs of people, most of the trials, an examiner, every deed that money hangs on, and nothing changed since', (t) => {
  const word = (jobs, acts, deeds = ['orders.add'], exam = true) => {
    const b = made(t);
    b.ran(data({ scenarios: Array.from({ length: jobs }, (_, i) => did(`S${i + 1}`, ...deeds)), round: [tried('orders', ...acts)] }), exam ? { 'results/exam-1.json': { findings: [{ title: 'x', area: 'orders' }] } } : {});
    return of(b.known(), 'orders').word;
  };
  assert.equal(word(3, MOST, ['orders.add', 'orders.note']), 'well');
  assert.equal(word(1, MOST, ['orders.add', 'orders.note']), 'some', 'one job of one person');
  assert.equal(word(3, ['sight', 'empty'], ['orders.add', 'orders.note']), 'some', 'two trials');
  assert.equal(word(3, MOST, ['orders.add', 'orders.note'], false), 'some', 'nobody examined it');
  assert.equal(word(3, MOST, ['orders.note']), 'some', 'nobody ever wrote an order');
});

test('after one whole check, where to go next says what is thin and what was never tried there, and not that all of it was today', (t) => {
  const b = made(t), acts = (...without) => ACTS.filter((a) => !without.includes(a)), five = Array.from({ length: 12 }, (_, i) => finding({ id: `U${i + 1}`, title: `דבר ${i + 1}`, area: 'bills' }));
  b.ran(data({
    scenarios: [...['S1', 'S2', 'S3'].map((id) => did(id, 'orders.add', 'orders.note', 'bills.pay', 'menu.look')), did('S4', 'tables.move')],
    round: [tried('orders', ...acts('two', 'undo')), ...PARTS.filter((p) => p !== 'orders').map((p) => tried(p, ...ACTS))], findings: five
  }), { 'results/exam-1.json': { findings: PARTS.map((area) => ({ title: 'x', area })) } });
  const said = b.known();
  assert.deepEqual(said.next.map((n) => [n.name, n.kind]), [['staff', 'thin'], ['tables', 'thin'], ['orders', 'untried'], ['bills', 'rich']]);
  assert.match(said.next[1].why, /one person alone/);
  assert.match(said.next[2].why, /never tried there: two, undo|never tried there: undo, two/);
  assert.match(said.next[3].why, /12 findings/);
  assert.doesNotMatch(b.tool('known'), /longest ago/);
});

test('every reason that holds for a part is said, the first of them decides where it stands', (t) => {
  const b = made(t);
  b.ran(data({ scenarios: [did('S1', 'orders.note')], round: [tried('orders', 'sight')] }));
  const [first] = b.known().next.filter((n) => n.name === 'orders');
  assert.equal(first.kind, 'idle');
  assert.match(first.why, /orders\.add[^]*one person alone[^]*never tried there/);
});

test('where to go next: never looked at, changed since, a deed about money that nobody did, called fine by one look, and what is left untried', (t) => {
  const b = made(t);
  b.ran(data({ round: [tried('menu', 'sight'), tried('tables', 'sight')], scenarios: [did('S1', 'menu.look'), did('S2', 'menu.look'), did('S3', 'tables.move')] }));
  b.ran(data({ scenarios: [did('S1', 'orders.note'), did('S2', 'orders.note')], round: [tried('orders', 'sight'), tried('staff', 'sight')] }));
  b.files({ 'app/tables/page.tsx': 'export default () => 2' });
  const said = b.known();
  assert.deepEqual(said.next.map((n) => [n.name, n.kind]), [['bills', 'never'], ['tables', 'changed'], ['orders', 'idle'], ['staff', 'one look'], ['menu', 'untried']]);
  assert.match(said.next[4].why, /not looked at since run 1/);
  assert.match(said.next[2].why, /orders\.add/);
  assert.match(b.tool('known'), /where to go next[^]*1\. bills: no run ever looked there/);
});

test('start prints the first five of it, instead of what was played the longest ago, and what no run has played stays', (t) => {
  const b = made(t);
  b.ran(data({ coverage: [{ role: 'x', areas: { orders: 'played', menu: 'played' } }], scenarios: [did('S1', 'orders.add')] }));
  const said = b.tool('start', '--mode', 'quick', '--language', 'en');
  assert.match(said, /no run has played yet: bills, staff, tables/);
  assert.match(said, /where to go next[^\n]*\n  bills: no run ever looked there/);
  assert.doesNotMatch(said, /longest ago:/);
});

test('a home of the version before is read without a mistake, and what is not there is not made up', (t) => {
  const b = made(t);
  const at = path.join(b.projectHome(), 'runs', '2026-11-01-0900-full');
  b.files({ 'audit.json': { ...auditOfVersion2(), coverage: [{ role: 'x', areas: { orders: 'played' } }] } }, at);
  b.files({ 'ledger.json': { runs: [{ run: '2026-11-01-0900-full' }], findings: { U1: { title: 't', priority: 'P1', state: 'open' } } } }, b.projectHome());
  const said = b.known(), orders = of(said, 'orders');
  assert.deepEqual([orders.word, orders.people, orders.tried, orders.examiner, orders.findings], ['once', null, [], false, []]);
  assert.match(b.tool('known'), /orders[^\n]*once[^\n]*people: not said/);
});

test('where no run stands, every part was never looked at', (t) => {
  const b = made(t);
  const said = b.known();
  assert.deepEqual([said.runs, said.parts.map((p) => p.word)], [0, PARTS.map(() => 'never')]);
  // what was never looked at stands by how much that money or a person hangs on is undone there
  assert.equal(said.next[0].name, 'orders');
});

test('a part that was written by hand, with no pages and no files, is not called well: nothing can tell whether it changed', (t) => {
  const b = made(t);
  const file = path.join(b.projectHome(), 'map.json'), map = b.read(file);
  map.parts.till = { title: 'קופה', for: 'x', state: 'built', can: {} };
  writeFileSync(file, JSON.stringify(map));
  b.ran(data({ scenarios: [did('S1', 'till.count'), did('S2', 'till.count')], round: [tried('till', 'none', 'sight')] }), { 'results/exam-1.json': { findings: [{ title: 'x', area: 'till' }] } });
  const till = of(b.known(), 'till');
  assert.deepEqual([till.word, till.changed], ['some', null]);
  assert.match(b.tool('known'), /till[^\n]*untried: way, empty[^\n]*changes cannot be told: map\.json gives it no files/);
});

test('a part that holds its pages through one that was joined to it can be told', (t) => {
  const b = made(t);
  const file = path.join(b.projectHome(), 'map.json'), map = b.read(file);
  map.parts.till = { title: 'קופה', for: 'x', state: 'built', can: {} };
  map.parts.bills.into = 'till';
  writeFileSync(file, JSON.stringify(map));
  b.ran(data({ round: [tried('till', 'sight')] }));
  b.files({ 'app/bills/page.tsx': 'export default () => 2' });
  assert.equal(of(b.known(), 'till').changed, true);
});

test('one run and one job are not spoken of as many', (t) => {
  const b = made(t);
  b.ran(data({ scenarios: [did('s1', 'orders.add')] }));
  const said = b.tool('known');
  assert.match(said, /^5 parts, 1 run stands here:/);
  assert.match(said, /orders[^\n]*1 job in 1 run;/);
});
