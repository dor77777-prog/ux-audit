// What whoever goes over the screens did not get to: another takes it up, or the report names it as not tried. It is never lost in a file.
import assert from 'node:assert/strict';
import test from 'node:test';
import { audit, bench, finding } from './audit-bench.mjs';

const FIRST = { round: [], claims: [], not_reached: ['תפריט: מקלדת, הרשת נופלת', 'צוות: שניים יחד', ''] };
const why = 'לא היה מי שימשיך', left_out = [];

function run(t, data, files, asks = 3) {
  const b = bench(t), at = b.start(data.mode), about = `${at}/run.json`;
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

test('a run that was opened before is not asked against what', (t) => { run(t, audit(), { 'sweep-1': LISTS }, 4).ok(); });
