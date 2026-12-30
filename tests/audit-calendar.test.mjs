// What the work of the product has every day, week, month and year: a line for each, played or said why not.
import assert from 'node:assert/strict';
import test from 'node:test';
import { audit, bench, calendar, scenario } from './audit-bench.mjs';
import { wordsOf } from '../skills/ux-audit/scripts/lib/words.mjs';

const he = wordsOf('he'), CLOCK = { every: 'month', what: 'תזכורת 30 יום אחרי הקריאה', who: ['מוקדנית'], clock: true };

/** A whole check with people who were dealt: S1 played, and the long person did not. */
function run(t, lines, more = {}, asks = 3) {
  const b = bench(t), at = b.start('full', '--language', 'he'), about = `${at}/run.json`;
  b.files({ 'run.json': { ...b.read(about), asks } }, at);
  b.tool('cast', at);
  const who = b.read(`${at}/cast.json`).people.find((p) => p.id === 'S1').persona;
  const scenarios = [scenario({ persona: who, brought: { what: 'שם', came: 'unused' } }), ...['WORK1', 'WORK1-END'].map((id) => scenario({ id, persona: b.read(`${at}/cast.json`).people.find((p) => p.id === 'WORK1').persona, status: 'untested', why: 'x', ...(id === 'WORK1' ? { period: 'month' } : {}) }))];
  b.fill(at, audit({ scenarios, calendar: lines, ...more }));
  return { b, at, said: () => b.refused('check', at) };
}
const LINES = calendar().map((l) => (l.played ? { ...l, played: ['S1'] } : l));

test('a whole check says what the work has over time', (t) => {
  assert.match(run(t, undefined).said(), /calendar: .*every day.*month.*year.*testers\.md/);
  assert.doesNotMatch(run(t, LINES).said(), /calendar/);
  const { b, at } = run(t, undefined, { work_not: 'אתר של תוכן: אף אחד לא עובד בו' });
  assert.match(b.tool('check', at), /^ok/);
});

test('a line was played by somebody who played, or says why not, and never both', (t) => {
  assert.match(run(t, [...LINES, { every: 'week', what: 'סידור עבודה', who: ['מוקדנית'] }]).said(), /calendar\[3\]: "played".*or "not"/);
  assert.match(run(t, [...LINES, { every: 'week', what: 'סידור עבודה', who: ['מוקדנית'], played: ['WORK1'] }]).said(), /calendar\[3\]\.played: WORK1.*did not play/);
  assert.match(run(t, [...LINES, { every: 'week', what: 'סידור עבודה', who: ['מוקדנית'], played: ['S1'], not: 'חלק' }]).said(), /calendar\[3\]: "played".*or "not"/);
  assert.match(run(t, [...LINES, { every: 'season', what: 'ספירה', who: ['מוקדנית'], not: 'אין' }]).said(), /calendar\[3\]\.every: one of day, week, month, year/);
});

test('a month and a year have a line each, and every role has a part', (t) => {
  assert.match(run(t, [LINES[0]]).said(), /calendar: nothing of a month, a year/);
  const more = { coverage: [{ role: 'מוקדנית', areas: { קריאות: 'played' } }, { role: 'מנהלת', areas: { קריאות: 'seen' } }] };
  assert.match(run(t, LINES, more).said(), /calendar: מנהלת.*in no line/);
  assert.doesNotMatch(run(t, [...LINES, { every: 'month', what: 'לאשר את הסיכום', who: ['מנהלת'], not: 'אין מסך כזה' }], more).said(), /calendar/);
});

test('what only the clock of the server does is never told as checked by itself', (t) => {
  assert.match(run(t, [...LINES, { ...CLOCK, played: ['S1'] }]).said(), /calendar\[3\]\.moved: .*clock/);
  assert.doesNotMatch(run(t, [...LINES, { ...CLOCK, played: ['S1'], moved: 'שרת של עותק 3 הופעל 31 יום קדימה' }]).said(), /calendar/);
});

test('the page says what was played over time and by whom, and what was not; what waits for the clock stands among what was not checked', (t) => {
  const { b, at } = run(t, [...LINES, { ...CLOCK, not: 'השרת החי: אי אפשר להזיז את השעון שלו' }], { work_not: 'דוגמה' });
  b.tool('report', at);
  const html = b.page(at), table = html.split('class="over"')[1].split('</table>')[0], method = html.split('id="method"')[1];
  for (const l of LINES) assert.ok(table.includes(l.what), l.what);
  for (const every of ['day', 'month', 'year']) assert.ok(table.toLowerCase().includes(he.say(`every.${every}`)));
  assert.ok(table.includes('href="#try-S1"') && table.includes('אין דוח שנתי במוצר'));
  assert.ok(method.includes('תזכורת 30 יום אחרי הקריאה: השרת החי: אי אפשר להזיז את השעון שלו'));
});

test('a run from before is not asked for it', (t) => {
  const { b, at } = run(t, undefined, {}, 2);
  assert.match(b.tool('check', at), /^ok/);
});
