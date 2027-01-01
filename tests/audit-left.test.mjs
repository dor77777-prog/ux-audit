// What whoever goes over the screens did not get to: another takes it up, or the report names it as not tried. It is never lost in a file.
import assert from 'node:assert/strict';
import test from 'node:test';
import { audit, bench, finding } from './audit-bench.mjs';

const FIRST = { round: [], claims: [], not_reached: ['תפריט: מקלדת, הרשת נופלת', 'צוות: שניים יחד', ''] };
const why = 'לא היה מי שימשיך', left_out = [];

function run(t, data, files, asks = 3) {
  const b = bench(t), at = b.start(data.mode, ...(data.mode === 'area' ? ['--area', data.area] : [])), about = `${at}/run.json`;
  b.files({ 'run.json': { ...b.read(about), asks } }, at);
  b.fill(at, data);
  b.files(Object.fromEntries(Object.entries(files).map(([name, v]) => [`results/${name}.json`, v])), at);
  return { b, at, refused: () => b.refused('check', at), ok: () => assert.match(b.tool('check', at), /^ok/) };
}

test('what was left stands in the list of what was noted, by a name of its own', (t) => {
  const { b, at } = run(t, audit(), { 'sweep-1': FIRST }), said = b.tool('claims', at);
  assert.match(said, /2 of 2 places that a sweeper left/);
  assert.match(said, /sweep-1:left-1 +תפריט: מקלדת, הרשת נופלת/);
  assert.match(said, /sweep-1:left-2 +צוות: שניים יחד/);
  const { b: c, at: there } = run(t, audit(), { 'sweep-1': FIRST, 'sweep-2': { round: [], claims: [], took: ['sweep-1:left-1'] } }), after = c.tool('claims', there);
  assert.match(after, /1 of 2 places that a sweeper left/);
  assert.doesNotMatch(after, /left-1 /);
});

test('nobody took it and nobody says so: the report is refused, and it says who takes it', (t) => {
  const { refused } = run(t, audit(), { 'sweep-1': FIRST });
  assert.match(refused(), /2 places that a sweeper left were taken up by nobody.*sweep-1:left-1, sweep-1:left-2.*fresh ux-sweeper.*"took".*not_tried/);
});

test('taken up by another, or named with a reason: then it stands', (t) => {
  run(t, audit({ not_tried: [{ left: ['sweep-1:left-2'], what: 'שניים שמשנים את הצוות יחד', why }] }), { 'sweep-1': FIRST, 'sweep-2': { round: [], claims: [], took: ['sweep-1:left-1'], not_reached: [] } }).ok();
  // what the second one left is asked for in the same way
  assert.match(run(t, audit(), { 'sweep-1': FIRST, 'sweep-2': { round: [], claims: [], took: ['sweep-1:left-1', 'sweep-1:left-2'], not_reached: ['לוח: זום 200'] } }).refused(), /1 place that a sweeper left was taken up by nobody.*sweep-2:left-1/);
});

test('a name that nobody left is refused, and so is a row with no words of its own', (t) => {
  const said = run(t, audit({ not_tried: [{ left: ['sweep-1:left-1', 'sweep-1:left-2', 'sweep-9:left-4'], what: '', why }] }), { 'sweep-1': FIRST }).refused();
  assert.match(said, /not_tried\[0\]\.what: is not written/);
  assert.match(said, /not_tried\[0\]: sweep-9:left-4 is written nowhere/);
  assert.match(run(t, audit({ not_tried: 'הכול' }), {}).refused(), /not_tried: a list/);
});

test('the page names what was not tried, among what the check did not do', (t) => {
  const { b, at } = run(t, audit({ not_tried: [{ left: ['sweep-1:left-1', 'sweep-1:left-2'], what: 'המקלדת בתפריט ובצוות', why }] }), { 'sweep-1': FIRST });
  b.tool('report', at);
  const html = b.page(at).replace(/<[^>]+>/g, '');
  assert.match(html, /המקלדת בתפריט ובצוות: לא היה מי שימשיך/);
  assert.doesNotMatch(html, /left-1/);
});

test('words of a programmer in it are pointed at', (t) => {
  const { b, at } = run(t, audit({ findings: [finding()], not_tried: [{ left: ['sweep-1:left-1', 'sweep-1:left-2'], what: 'ה-API של התפריט', why }] }), { 'sweep-1': FIRST });
  assert.match(b.tool('check', at), /not_tried\[0\]\.what: API/);
  b.fill(at, audit({ not_tried: [{ left: ['sweep-1:left-1', 'sweep-1:left-2'], what: 'מה שנשאר ב-left-1', why }] }));
  assert.match(b.tool('check', at), /not_tried\[0\]\.what: left-1/, 'the names of the check itself too');
});

test('a run from before, and a check of what changed alone, are not asked', (t) => {
  run(t, audit(), { 'sweep-1': FIRST }, 2).ok();
  run(t, audit({ mode: 'quick' }), { 'sweep-1': FIRST }).ok();
  assert.match(run(t, audit({ mode: 'quick', not_tried: 'הכול' }), {}).refused(), /not_tried: a list/);
});

/* "Fine" that says against what: half of what a check misses was looked at, and called fine */
const LISTS = { round: [
  { screen: 'הזמנות', role: 'מוקדנית', tried: { sight: 'ok', list: 'ok' } },
  { screen: 'לקוחות', role: 'מוקדנית', tried: { list: 'ok', again: 'ok' }, held: [{ what: 'הלקוחות של דנה', against: 'שלושה מתוך השמונה שרשמתי', same: true }] },
  { screen: 'חשבונות', role: 'מנהל', tried: { list: ['U1'], again: 'ok' }, held: [{ what: 'הסכום', against: '' }] },
  { screen: 'תפריט', role: 'מנהל', tried: { sight: 'ok', empty: 'ok' } },
], claims: [], not_reached: [] };

test('a list or a saved thing that is called fine says against what it was held; the one that does not is taken up by another', (t) => {
  const { b, at, refused } = run(t, audit(), { 'sweep-1': LISTS }, 5), said = b.tool('claims', at);
  assert.match(said, /2 of 2 places that a sweeper left/);
  assert.match(said, /sweep-1:bare-1 +הזמנות: list is "ok", and "held" does not say against what/);
  assert.match(said, /sweep-1:bare-3 +חשבונות: again is "ok", and "held" does not say against what/);
  assert.match(refused(), /2 places that a sweeper left were taken up by nobody: sweep-1:bare-1, sweep-1:bare-3/);
  run(t, audit(), { 'sweep-1': LISTS, 'sweep-2': { round: [], claims: [], took: ['sweep-1:bare-1', 'sweep-1:bare-3'] } }, 5).ok();
});

test('what walk held in every place after each act is held for a saved thing, and for no list', (t) => {
  const rows = { round: [{ screen: 'חשבונות', role: 'מנהל', tried: { list: 'ok', again: 'ok' }, tables: ['walk-desk-1'] }], claims: [], not_reached: [] };
  const { b, at } = run(t, audit(), { 'sweep-1': rows, '../tables/walk-desk-1': { command: 'walk', member: 'desk', differs: [], look: [], tried: [] } }, 5);
  assert.match(b.tool('claims', at), /sweep-1:bare-1 +חשבונות: list is "ok", and "held"/);
});

test('a run that was opened before is not asked against what', (t) => { run(t, audit(), { 'sweep-1': LISTS }, 4).ok(); });

/* What the hands saw and nobody did (lib/acts.mjs): the heavier lines are given to somebody, or are named */
const did = { mouse: 1 }, act = (words, used) => ({ kind: 'act', words, place: 'main', ...(used ? { used } : {}) });
const STORE = { member: 'desk', role: 'desk', screens: {
  '/orders/#': { controls: { a: act('Pin', did), b: act('Close order'), c: { kind: 'field', words: 'Note', name: 'note', place: 'form' }, d: { kind: 'tick', words: 'Urgent', place: 'form' }, e: { kind: 'field', words: 'Price', name: 'price', place: 'form' } } },
  '/staff': { controls: { a: act('Add') } } } };
const seen = (t, data, files = {}, asks = 6) => {
  const it = run(t, data, files, asks);
  it.b.files({ 'acts/desk.json': STORE }, it.at);
  return it;
};

test('what can be done and nobody did is asked for in one line, the heavier kinds alone', (t) => {
  const { b, at, refused } = seen(t, audit()), said = refused(), lines = said.split('\n').filter((l) => /acts:/.test(l));
  assert.equal(lines.length, 1);
  assert.match(lines[0], /3 lines of what nobody did on 2 screens were given to nobody: acts:1, acts:2, acts:3\. .*"audit\.mjs acts".*"took".*"not".*not_tried/);
  assert.match(b.tool('acts', at), /acts:4 +never chosen or ticked: Urgent/, 'a tick is told and not asked for');
  assert.match(b.tool('claims', at), /3 lines of what nobody did[^\n]*audit\.mjs acts/);
});

test('taken by a sweeper who did a part of it, answered by one, or named in the report, also many in one name: then it stands', (t) => {
  const { b, at } = seen(t, audit());
  b.tool('acts', at);
  /* of the two fields one got its value, and the other is as it was */
  const later = structuredClone(STORE);
  later.screens['/orders/#'].controls.c.used = { odd: 1 };
  b.files({ 'acts/desk.json': later, 'results/sweep-1.json': { round: [], claims: [], took: ['acts:2'], not: { 'acts:1': 'it is closed to this role' } }, 'results/sweep-2.json': { round: [], claims: [], not: { 'acts:3': 'one more in the staff would be a real person' } } }, at);
  assert.match(b.tool('check', at), /^ok/);
  seen(t, audit({ not_tried: [{ left: ['acts:1-3'], what: 'סגירה של הזמנה, הערה חריגה והוספה לצוות', why }] })).ok();
  assert.match(seen(t, audit({ not_tried: [{ left: ['acts:1-2', 'acts:77'], what: 'סגירה של הזמנה', why }] })).refused(), /not_tried\[0\]: acts:77 is written nowhere[\s\S]*1 line of what nobody did on 1 screen was given to nobody: acts:3/);
});

test('a line that a sweeper says to have taken, and nothing of it was done, is still open: the hands know', (t) => {
  const { b, at } = seen(t, audit({ not_tried: [{ left: ['acts:2-3'], what: 'הערה חריגה והוספה לצוות', why }] }), { 'sweep-1': { round: [], claims: [], took: ['acts:1'] } });
  assert.match(b.refused('check', at), /1 line of what nobody did on 1 screen was given to nobody: acts:1 \(sweep-1 took it, and nothing of it was done\)/);
  assert.match(b.tool('acts', at), /acts:1 .*\(sweep-1 took it, and nothing of it was done\)/);
});

test('a check of one part is not asked for screens where nobody did anything; an older run, a quick one and one with no hands are not asked at all', (t) => {
  const area = seen(t, audit({ mode: 'area', area: 'הזמנות' })).refused();
  assert.match(area, /2 lines of what nobody did on 1 screen were given to nobody: acts:1, acts:2\./);
  seen(t, audit(), {}, 5).ok();
  seen(t, audit({ mode: 'quick' })).ok();
  run(t, audit(), {}, 6).ok();
});
