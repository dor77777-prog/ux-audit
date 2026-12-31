// One order over everything that was found: what to do first, what after it, and what is small. Whoever reads 68 findings has to know what the fourth step is.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { audit, bench, finding } from './audit-bench.mjs';

const step = (more = {}) => ({ title: 'לכבות את הכפתור עד שבאה תשובה', why: 'נרשמות שתי קריאות, והתיקון קטן', effort: 'S', findings: ['U1'], ...more });
const many = (...rows) => rows.map(([priority, more], i) => finding({ id: `U${i + 1}`, title: `דבר ${i + 1}`, priority, ...more }));
const FOUR = () => many(['P1'], ['P2'], ['P2'], ['P3']);
/** A run that holds these findings in this order. `asks` is of a run that was opened before. */
function run(t, findings, next, { asks } = {}) {
  const b = bench(t), at = b.start();
  if (asks) {
    const file = path.join(at, 'run.json');
    writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, 'utf8')), asks }));
  }
  b.fill(at, audit({ findings, next }));
  return { b, at };
}

test('the draft of a run opens with an empty order, and with no other list of what to do', (t) => {
  const b = bench(t), at = b.start();
  assert.deepEqual(b.read(path.join(at, 'audit.json')).next, { order: [], small: [] });
});

test('every finding that is open stands once: in one step, or among the small ones', (t) => {
  const { b, at } = run(t, FOUR(), { order: [step(), step({ title: 'להציג מי מטפל', why: 'כל בוקר שואלים על זה בטלפון', findings: ['U2', 'U3'] })], small: ['U4'] });
  assert.match(b.tool('check', at), /^ok/);
  b.fill(at, audit({ findings: FOUR(), next: { order: [step()], small: [] } }));
  assert.match(b.refused('check', at), /next: 3 open findings stand in no step and not among the small ones: P2 U2, U3 · P3 U4\./);
  b.fill(at, audit({ findings: FOUR(), next: { order: [step(), step({ why: 'אחר', findings: ['U2', 'U3', 'U1'] })], small: ['U4'] } }));
  assert.match(b.refused('check', at), /next: U1 stands twice/);
  b.fill(at, audit({ findings: FOUR(), next: { order: [step(), step({ why: 'אחר', findings: ['U2', 'U3', 'U9'] })], small: ['U4'] } }));
  assert.match(b.refused('check', at), /next\.order\[1\]: U9 is not among the findings/);
});

test('what was mended already has no place in the order, and a check in which nothing is left has none at all', (t) => {
  const b = bench(t);
  b.whole(audit({ findings: many(['P1']) }));
  const at = b.start('retest'), mended = finding({ state: 'fixed' });
  b.fill(at, audit({ mode: 'retest', findings: [mended], next: { order: [], small: [] } }));
  assert.match(b.tool('check', at), /^ok/);
  b.fill(at, audit({ mode: 'retest', findings: [mended], next: { order: [step()], small: [] } }));
  assert.match(b.refused('check', at), /next\.order\[0\]: U1 is mended/);
});

test('small is polish alone, and a step holds something heavier than that', (t) => {
  const { b, at } = run(t, FOUR(), { order: [step(), step({ why: 'אחר', findings: ['U2'] })], small: ['U3', 'U4'] });
  assert.match(b.refused('check', at), /next\.small: U3 is P2/);
  b.fill(at, audit({ findings: FOUR(), next: { order: [step(), step({ why: 'אחר', findings: ['U2', 'U3'] }), step({ why: 'עוד', findings: ['U4'] })], small: [] } }));
  assert.match(b.refused('check', at), /next\.order\[2\]: holds nothing heavier than P3/);
  b.fill(at, audit({ findings: FOUR(), next: { order: [step(), step({ why: 'אחר', findings: ['U2', 'U3', 'U4'] })], small: [] } }));
  assert.match(b.tool('check', at), /^ok/, 'a small one that the same mend settles goes along');
  b.fill(at, audit({ findings: many(['P3']), next: { order: [], small: ['U1'] } }));
  assert.match(b.tool('check', at), /^ok/);
});

test('what loses data comes before whatever loses none, and the rest is the choice of whoever writes, with a reason', (t) => {
  const rows = many(['P2'], ['P0'], ['P1']), at = (...ids) => ({ order: ids.map((id, i) => step({ title: `צעד ${i}`, why: `סיבה ${i}`, findings: [id] })), small: [] });
  const { b, at: folder } = run(t, rows, at('U1', 'U2', 'U3'));
  assert.match(b.refused('check', folder), /next\.order\[1\]: U2 is P0 and stands behind a step that has none/);
  b.fill(folder, audit({ findings: rows, next: at('U2', 'U1', 'U3') }));
  assert.match(b.tool('check', folder), /^ok/);
});

test('a step says what to do, why it stands there and how much work it is, and its reason is its own', (t) => {
  const { b, at } = run(t, FOUR(), { order: [step({ why: '', effort: 'huge' }), step({ title: ' ', findings: ['U2'] }), step({ findings: ['U3'] }), step({ findings: [] })], small: ['U4'] });
  const said = b.refused('check', at);
  for (const line of [/next\.order\[0\]\.why: is not written/, /next\.order\[0\]\.effort: one of S, M, L/, /next\.order\[1\]\.title: is not written/, /next\.order\[2\]\.why: the same words as in next\.order\[1\]/, /next\.order\[3\]\.findings: /]) assert.match(said, line);
});

test('one step is one mend: a dozen findings in one is a subject', (t) => {
  const rows = many(...Array.from({ length: 11 }, () => ['P2']));
  const { b, at } = run(t, rows, { order: [step({ findings: rows.map((f) => f.id) })], small: [] });
  assert.match(b.refused('check', at), /next\.order\[0\]: 11 findings in one step/);
});

test('ten things are for now, and whoever puts more in the order says why the rest can wait', (t) => {
  const rows = many(...Array.from({ length: 12 }, () => ['P2'])), order = (n) => rows.slice(0, n).map((f, i) => step({ title: `צעד ${i}`, why: `סיבה ${i}`, findings: [f.id] }));
  const { b, at } = run(t, rows, { order: order(12), small: [] });
  assert.match(b.refused('check', at), /next\.until: 12 steps, and ten are for now\./);
  b.fill(at, audit({ findings: rows, next: { order: order(12), small: [], until: 'אחרי אלה אף קריאה לא הולכת לאיבוד. מה שנשאר מאט, ולא עוצר.' } }));
  assert.match(b.tool('check', at), /^ok/);
  b.fill(at, audit({ findings: rows, next: { order: order(12), small: [], until: 'סיבה 3' } }));
  assert.match(b.refused('check', at), /next\.until: the same words as in next\.order\[3\]\.why/);
  b.fill(at, audit({ findings: rows.slice(0, 10), next: { order: order(10), small: [], until: 'השאר יכול לחכות' } }));
  assert.match(b.refused('check', at), /next\.until: nothing waits after ten steps/);
});

test('a run that was opened before the ten is not asked why the rest can wait', (t) => {
  const rows = many(...Array.from({ length: 12 }, () => ['P2']));
  const { b, at } = run(t, rows, { order: rows.map((f, i) => step({ title: `צעד ${i}`, why: `סיבה ${i}`, findings: [f.id] })), small: [] }, { asks: 3 });
  assert.match(b.tool('check', at), /^ok/);
});

test('the lists that the order took the place of are not written beside it', (t) => {
  const { b, at } = run(t, FOUR(), { order: [step(), step({ why: 'אחר', findings: ['U2', 'U3'] })], small: ['U4'], now: ['U1: לתקן'], later: [] });
  assert.match(b.refused('check', at), /next\.now: /);
  b.fill(at, audit({ findings: FOUR(), next: { now: ['U1: לתקן'], decide: [], later: [] } }));
  assert.match(b.refused('check', at), /next: \{"order": \[\{"title", "why", "effort", "findings"\}\], "small": \["U9"\]\}/);
});

test('a run that was opened before there was an order is held to what it was asked for', (t) => {
  const { b, at } = run(t, FOUR(), { now: ['U1: לתקן'], decide: [], later: [] }, { asks: 2 });
  assert.match(b.tool('check', at), /^ok/);
  assert.match(b.tool('report', at), /report\.html/);
  b.fill(at, audit({ findings: FOUR(), next: { now: 'U1' } }));
  assert.match(b.refused('check', at), /next\.now: a list of sentences/);
  // begun before and written after: the new form is as good
  b.fill(at, audit({ findings: FOUR(), next: { order: [step()], small: [] } }));
  assert.match(b.refused('check', at), /3 open findings stand in no step/);
});

test('whoever wrote it hears how much was joined', (t) => {
  const { b, at } = run(t, FOUR(), { order: [step(), step({ why: 'אחר', findings: ['U2', 'U3'] })], small: ['U4'] });
  assert.match(b.tool('check', at), /order: 2 steps over 3 findings, 1 of them for one finding alone, and 1 small apart/);
});

test('the end of the report brings the first steps with their reasons, for the message', (t) => {
  const rows = many(['P1'], ['P2'], ['P2'], ['P2'], ['P2'], ['P3']), order = rows.slice(0, 5).map((f, i) => step({ title: `צעד מספר ${i + 1}`, why: `סיבה מספר ${i + 1}`, findings: [f.id] }));
  const { b, at } = run(t, rows, { order, small: ['U6'] });
  const said = b.tool('report', at);
  assert.match(said, /1\. צעד מספר 1\. סיבה מספר 1\n2\. צעד מספר 2\. סיבה מספר 2\n3\. צעד מספר 3\. סיבה מספר 3\n/);
  assert.doesNotMatch(said, /צעד מספר 4/);
  assert.match(said, /ועוד שני שלבים/);
});

test('whoever reads the report against its sources gets every step, and which findings it says that it settles', (t) => {
  const { b, at } = run(t, FOUR(), { order: [step(), step({ title: 'להציג מי מטפל', why: 'אחר', findings: ['U2', 'U3'] })], small: ['U4'] });
  b.tool('sheet', at);
  const sheet = readFileSync(path.join(at, 'reading.md'), 'utf8');
  assert.match(sheet, /- next\.order\[1\]\.title: להציג מי מטפל\n- next\.order\[1\]\.why: אחר\n {2}\(this one mend is said to settle U2, U3\)/);
});
