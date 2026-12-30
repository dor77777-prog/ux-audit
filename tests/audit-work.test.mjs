// The work of a period by one person, a day or a month one job after the other, and its end: what a short job never shows.
import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { audit, bench, calendar, scenario } from './audit-bench.mjs';
import { wordsOf } from '../skills/ux-audit/scripts/lib/words.mjs';

const he = wordsOf('he'), job = (name, end = 'done', moves = 6, wrong = 0) => ({ job: name, end, told: '', moves, wrong, steps: ['x'] });
/** Twelve jobs: seven of one kind and five of another, with a cut in the middle. */
const JOBS = [job('new-call-1', 'done', 11, 2), job('close-1', 'done', 9, 1), job('new-call-2'), job('new-call-3'), job('close-2', 'cut', 3), job('new-call-4'), job('close-3'), job('new-call-5'), job('close-4'), job('new-call-6', 'done', 7), job('close-5', 'hard', 14, 3), job('new-call-7', 'done', 8)];
const WORK = { id: 'WORK1', jobs: JOBS, stops: [], paper: ['להתקשר לגברת בקומה 2'], forgotten: [{ where: 'קריאה 114', got: 'נשארה חצי סגורה, ושום מסך לא אמר' }], piled: ['שלוש קריאות בלי טכנאי'], slow: ['לבחור טכנאי, כל פעם מחדש'], after: { ease: 3, again: 'forced', tell: 'יום ארוך', missed: [], change: '' } };
/** What the screen says of the month, beside what they themselves put in: the second does not fit. */
const SUMS = [{ where: 'דוחות, קריאות בנובמבר', shown: '7', mine: '7' }, { where: 'דוחות, הוצאות', shown: '1,790 ש״ח', mine: '2140' }, { where: 'שעות', shown: '1,250.00', mine: '1250' }];
const END = { id: 'WORK1-END', jobs: [job('left'), job('overnight'), job('asks', 'gaveup', 20, 4)], stops: [], forgotten: ['הבטחתי לחזור אליה ולא היה כתוב'], piled: [], slow: [], sums: SUMS };
const KINDS = { 'new-call': 'לפתוח קריאה', close: 'לסגור קריאה', left: 'מה נשאר מאתמול', overnight: 'מה הגיע בלילה', asks: 'דיירת שואלת על אתמול' };
const NOTES = ['WORK1:forgot-1', 'WORK1:pile-1', 'WORK1:slow-1', 'WORK1-END:forgot-1', 'WORK1-END:sum-2'];

function run(t, more = {}, files = { WORK1: WORK, 'WORK1-END': END }, { asks = 3, dealt = true } = {}) {
  const b = bench(t), at = b.start('full', '--language', 'he'), about = path.join(at, 'run.json');
  b.files({ 'run.json': { ...b.read(about), asks } }, at);
  if (dealt) b.tool('cast', at);
  const people = dealt ? b.read(path.join(at, 'cast.json')).people : [], who = people.find((p) => p.id === 'WORK1')?.persona ?? 'דנה, 40', brought = { what: 'שם', came: 'unused' };
  const seat = (id, moves, extra = {}) => scenario({ id, persona: who, goal: 'חודש במוקד', ...(id === 'WORK1' ? { period: 'month' } : {}), status: 'friction', observed: 'גמרה את היום.', findings: ['U1'], moves, ...extra });
  const s1 = scenario({ persona: people.find((p) => p.id === 'S1')?.persona ?? 'מוקדנית', brought });
  b.fill(at, audit({ scenarios: [s1, seat('WORK1', 91, { kinds: KINDS }), seat('WORK1-END', 32)], left_out: [{ claims: NOTES, why: 'ידוע: README' }], calendar: calendar(), ...more }));
  b.files(Object.fromEntries(Object.entries(files).map(([name, v]) => [`results/${name}.json`, v])), at);
  return { b, at, refused: () => b.refused('check', at), ok: () => assert.match(b.tool('check', at), /^ok/), s1, seat };
}

test('a whole check has the work of a period, or says why not', (t) => {
  run(t).ok();
  const none = run(t, { scenarios: [scenario()] }, {});
  assert.match(none.refused(), /work: one person does the work of a period \(WORK1\) and what its end asks for \(WORK1-END\).*WORK1, WORK1-END.*work_not/);
  const { b, at, s1 } = run(t, {}, {});
  b.fill(at, audit({ scenarios: [s1], work_not: 'חנות: אף אחד לא עובד בה כל יום' }));
  assert.match(b.tool('check', at), /^ok/);
  b.fill(at, audit({ scenarios: [s1], work_not: ' ' }));
  assert.match(b.refused('check', at), /work_not/);
});

test('why nobody played it stands on the page, under what was not checked', (t) => {
  const { b, at, s1 } = run(t, {}, {});
  b.fill(at, audit({ scenarios: [s1], work_not: 'אף אחד לא עובד בה כל יום' }));
  b.tool('report', at);
  assert.ok(b.page(at).includes(he.say('report.work_not', { why: 'אף אחד לא עובד בה כל יום' })));
});

test('it is fifteen jobs at least, the end among them', (t) => {
  assert.match(run(t, {}, { WORK1: { ...WORK, jobs: JOBS.slice(0, 9) }, 'WORK1-END': END }).refused(), /work: 12 jobs in WORK1 and WORK1-END together, and 15 is the least/);
  run(t, { work_not: 'במוצר יש רק עשר עבודות' }, { WORK1: { ...WORK, jobs: JOBS.slice(0, 9) }, 'WORK1-END': END }).ok();
});

test('at the end it is the same person', (t) => {
  const { b, at, s1, seat } = run(t);
  b.fill(at, audit({ scenarios: [s1, seat('WORK1', 91, { kinds: KINDS }), seat('WORK1-END', 32, { persona: 'מישהי אחרת, 30' })], left_out: [{ claims: NOTES, why: 'ידוע: README' }], calendar: calendar() }));
  assert.match(b.refused('check', at), /WORK1-END\.persona/);
});

test('what was forgotten, what piled up and what takes too long are notes like all the others', (t) => {
  const { b, at, refused } = run(t, { left_out: [] });
  const said = refused();
  assert.match(said, /5 things that were noted/);
  for (const id of NOTES) assert.ok(said.includes(id), id);
  assert.match(b.tool('claims', at), /WORK1:forgot-1 +קריאה 114 · נשארה חצי סגורה/);
});

test('whoever plans sees the first time of a job beside the last', (t) => {
  const { b, at } = run(t), said = b.tool('group', at);
  assert.match(said, /WORK1, the work of a period: 12 jobs, and 3 at its end/);
  assert.match(said, /new-call: 7 times, 11 moves the first time, 8 the last/);
  assert.match(said, /close: 5 times, 9 moves the first time, 14 the last/);
  assert.match(said, /cut off in: close-2/);
});

test('the page shows it: every job in its order, where it was cut, the end, and the first time beside the last', (t) => {
  const { b, at } = run(t);
  b.tool('report', at);
  const html = b.page(at), part = html.slice(html.indexOf('class="work"')).split('</section>')[0], text = part.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.equal([...part.matchAll(/<li class="job /g)].length, 15);
  assert.ok(text.includes(he.say('report.work.cut')) && text.includes(he.say('report.work.end.month')));
  assert.ok(text.includes('לפתוח קריאה') && !text.includes('new-call'));
  assert.ok(text.includes(`לפתוח קריאה 7 ${he.say('moves', { n: 11 })}, ${he.say('report.wrong', { n: 2 })} ${he.say('moves', { n: 8 })}`), text);
});

test('a kind of job that came again has words that a person reads', (t) => {
  const { b, at, s1, seat } = run(t);
  b.fill(at, audit({ scenarios: [s1, seat('WORK1', 91, { kinds: { close: 'לסגור' } }), seat('WORK1-END', 32)], left_out: [{ claims: NOTES, why: 'ידוע: README' }], calendar: calendar() }));
  assert.match(b.refused('check', at), /WORK1\.kinds: .*"new-call"/);
});

test('long work beside short jobs does not make them all look like nothing', (t) => {
  const { b, at } = run(t);
  b.tool('report', at);
  const [bar] = b.page(at).split('id="try-S1"')[1].match(/class="rest" style="flex-grow:(\d+)/).slice(1);
  assert.equal(bar, '0', 'the longest of the short ones fills its line');
});

test('a run from before, and one in which nobody was dealt, are not asked for it', (t) => {
  const before = run(t, {}, {}, { asks: 2 });
  before.b.fill(before.at, audit({ scenarios: [before.s1] }));
  before.ok();
  run(t, { scenarios: [scenario()], left_out: [], cast_not: 'בלי חלוקה', calendar: undefined }, {}, { dealt: false }).ok();
});

test('a total that the screen shows is held against what they put in, and one that parts is a note like all the others', (t) => {
  const { b, at } = run(t, { left_out: [] }), claims = b.tool('claims', at);
  assert.match(claims, /WORK1-END:sum-2 +דוחות, הוצאות · the screen: 1,790 ש״ח, what they put in: 2140/);
  assert.doesNotMatch(claims, /sum-1|sum-3/, 'what fits is no question, however it is written');
  assert.match(b.tool('group', at), /3 totals were held against what was put in, 1 does not fit: דוחות, הוצאות/);
  const { b: c, at: there } = run(t);
  c.tool('report', there);
  const table = c.page(there).split('class="sums"')[1].split('</table>')[0];
  assert.equal([...table.matchAll(/2140|1,790/g)].length, 2);
  assert.ok(table.includes(he.say('report.work.parts')) && table.includes(he.say('report.work.fits')));
});

test('the period stands on the page in words, and nothing there sounds as if somebody waited', (t) => {
  const { b, at, s1, seat } = run(t);
  b.tool('report', at);
  assert.ok(b.page(at).includes(he.say('report.work.title.month')));
  b.fill(at, audit({ scenarios: [s1, seat('WORK1', 91, { kinds: KINDS, period: undefined }), seat('WORK1-END', 32)], left_out: [{ claims: NOTES, why: 'ידוע: README' }], calendar: calendar() }));
  assert.match(b.refused('check', at), /WORK1\.period: one of day, week, month, year/);
});
