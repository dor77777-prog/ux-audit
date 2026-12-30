// A focus group: the same job by people who are not alike, what each of them said at the end, and what the group agrees on.
import assert from 'node:assert/strict';
import test from 'node:test';
import { audit, bench, finding, scenario } from './audit-bench.mjs';

const after = (more = {}) => ({ ease: 3, again: 'no', tell: 'מסובך, הייתי מתקשרת במקום', missed: [], change: 'שיהיה כתוב מה לעשות', ...more });
const result = (id, end, more = {}) => ({ id, jobs: [{ job: 'fix', end, moves: 12, wrong: 3 }], stops: [], after: after(more) });
const RESULTS = {
  'results/P1-A.json': result('P1-A', 'gaveup', { ease: 1, missed: ['כפתור עזרה'] }),
  'results/P1-B.json': result('p1-b', 'done', { ease: 6, again: 'yes', tell: 'מהיר כשמכירים' }),
  'results/P1-C.json': result('P1-C', 'hard', { again: 'forced' }),
};
const seat = (letter, status, more = {}) => scenario({ id: `P1-${letter}`, status, goal: 'לתקן טלפון', ...(status === 'pass' ? { findings: [] } : {}), ...more });
const PANEL = [seat('A', 'blocked'), seat('B', 'pass'), seat('C', 'friction')];
const GROUP = { agree: [{ says: 'אף אחד לא הבין מה קרה אחרי השמירה', who: ['P1-A', 'P1-C'] }], split: [{ says: 'מי שמכיר את המערכת סיים, ומי שחדש נעצר', who: ['P1-A', 'P1-B'] }] };
const whole = (more = {}) => audit({ mode: 'area', area: 'קריאות', panel_not: undefined, cast_not: 'נכתבו ביד', scenarios: PANEL, group: GROUP, findings: [finding({ from: ['P1-A:missed-1'] })], ...more });

function run(t, data, results = RESULTS) {
  const b = bench(t), at = b.start(data.mode, ...(data.area ? ['--area', data.area] : []));
  b.fill(at, data);
  b.files(results, at);
  return { b, at };
}
const refused = (t, data, results) => { const { b, at } = run(t, data, results); return b.refused('check', at); };

test('one job, three people who are not alike, and what the group says of it', (t) => {
  const { b, at } = run(t, whole());
  assert.match(b.tool('check', at), /^ok/);
});

test('a check in which every job had one person alone is no group, unless it says why', (t) => {
  const alone = refused(t, whole({ scenarios: [seat('A', 'blocked'), seat('B', 'pass')], group: undefined, findings: [finding()] }), {});
  assert.match(alone, /panel: .*three people/);
  const { b, at } = run(t, whole({ scenarios: [seat('A', 'blocked')], group: undefined, findings: [finding()], panel_not: 'אין מי שישחק: בלי סוכנים' }), {});
  assert.match(b.tool('check', at), /^ok/);
});

test('a full run has two such jobs', (t) => {
  assert.match(refused(t, whole({ mode: 'full', area: undefined })), /panel: .*two jobs/);
  const second = ['A', 'B', 'C'].map((l) => seat(l, 'pass', { id: `P2-${l}`, goal: 'לסגור קריאה' }));
  const { b, at } = run(t, whole({ mode: 'full', area: undefined, scenarios: [...PANEL, ...second] }));
  assert.match(b.tool('check', at), /^ok/);
});

test('what the group said is written by whoever heard them, and names people who were there', (t) => {
  assert.match(refused(t, whole({ group: undefined })), /group: .*agree.*split/);
  assert.match(refused(t, whole({ group: { agree: [], split: [] } })), /group: /);
  assert.match(refused(t, whole({ group: { agree: [{ says: '', who: ['P1-A'] }], split: [] } })), /group\.agree\[0\]\.says/);
  assert.match(refused(t, whole({ group: { agree: [{ says: 'x', who: ['P9-Z', 'P1-A'] }], split: [] } })), /P9-Z/);
  assert.match(refused(t, whole({ group: { agree: [{ says: 'x', who: ['P1-A'] }], split: [] } })), /two people/);
});

test('what somebody looked for and did not find is not lost', (t) => {
  assert.match(refused(t, whole({ findings: [finding()] })), /P1-A:missed-1/);
});

test('group lays the answers beside each other: job against person, and who was not asked', (t) => {
  const { b, at } = run(t, whole(), { ...RESULTS, 'results/S7.json': { id: 'S7', jobs: [{ job: 'x', end: 'done', moves: 3, wrong: 0 }], stops: [] }, 'results/sweep-1.json': { round: [], claims: [] } });
  const out = b.tool('group', at);
  assert.match(out, /P1/);
  assert.match(out, /P1-A +fix: gaveup, 12 moves, 3 wrong +1 of 7 +no +"מסובך, הייתי מתקשרת במקום"/);
  assert.match(out, /P1-B .*done.* 6 of 7 +yes +"מהיר כשמכירים"/);
  assert.match(out, /not asked.*S7/);
  assert.doesNotMatch(out, /sweep-1/);
});

test('the page shows the group: how each of them ended, in their words, and that they are not real', (t) => {
  const { b, at } = run(t, whole());
  b.tool('report', at);
  const page = b.page(at), part = /<section id="group"[^]*?<\/section>/.exec(page)[0];
  assert.match(part, /לתקן טלפון/);
  for (const word of ['מסובך, הייתי מתקשרת במקום', 'מהיר כשמכירים', 'אף אחד לא הבין מה קרה אחרי השמירה', 'מי שמכיר את המערכת סיים, ומי שחדש נעצר', '1 מתוך 7', 'נתקע', 'הגיע ליעד']) assert.ok(part.includes(word), word);
  assert.match(part, /href="#try-P1-A"/);
  assert.equal(part.split('מסובך, הייתי מתקשרת במקום').length, 3, 'two of them said it, and each stands there once');
  assert.match(part, /<a href="#try-P1-B">מוקדנית<\/a>/, 'in what the group says people have a name, and not a number');
  assert.equal(part.split('שיהיה כתוב מה לעשות').length, 4, 'what each would change stands beside what they said');
  assert.match(part, /מדומים/);
});

test('a run whose people were not asked has no such part in its page', (t) => {
  const { b, at } = run(t, whole({ scenarios: [seat('A', 'blocked')], group: undefined, findings: [finding()], panel_not: 'אין מי שישחק' }), {});
  b.tool('report', at);
  assert.doesNotMatch(b.page(at), /<section id="group"/);
});

test('a check without a group, or whose people were not dealt, says so among what was not checked', (t) => {
  const { b, at } = run(t, whole({ scenarios: [seat('A', 'blocked')], group: undefined, findings: [finding()], panel_not: 'אפשר ליצור רק רשומה אחת' }), {});
  b.tool('report', at);
  const page = b.page(at).split('<section id="method"')[1].split('</section>')[0];
  assert.match(page, /אפשר ליצור רק רשומה אחת/);
  assert.match(page, /נכתבו ביד/);
});

test('a group in which all were stuck, or nobody at all, sends the lead to the cards before the product', (t) => {
  const three = (end, wrong) => Object.fromEntries(['A', 'B', 'C'].map((l) => [`results/P1-${l}.json`, { ...result(`P1-${l}`, end), jobs: [{ job: 'fix', end, moves: 12, wrong }] }]));
  const said = (results) => { const { b, at } = run(t, whole(), results); return b.tool('group', at); };
  assert.match(said(three('gaveup', 3)), /P1: all of them gave up\. The cards first: .*patience.*fault of the check/);
  assert.match(said(three('done', 0)), /P1: all of them went through with no wrong turn\. The cards first: .*what to press.*fault of the check/);
  for (const fine of [RESULTS, three('done', 1)]) assert.doesNotMatch(said(fine), /The cards first/);
});
