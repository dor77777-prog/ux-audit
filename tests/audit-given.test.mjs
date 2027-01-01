// What a project says beforehand in UX-AUDIT.md: its headings, the names of its lines, and what a run is then asked.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { wordsOf } from '../skills/ux-audit/scripts/lib/words.mjs';
import { audit, bench, finding, printOf } from './audit-bench.mjs';

const EN = `# x

## Decided, and not proposed again
- Refunds are given by the office alone.

## Not built yet
- Invoices by mail.

## Sums that must agree
? Which sums?
<!-- a note -->
- The total of an order is the sum of its lines.
2. The day's takings are the sum of the payments
   of that day.

## States, and who may move them
| state | who |
| --- | --- |
| open to done | the worker |

## Who is told what, and who is not
The office is told of a cancellation; the customer is not.

## Settings that change how it works
- "Deposit required" hides the button.
`;
const HE = `## הוחלט, ולא מציעים שוב
- החזר נותן רק המשרד.
## מה עוד לא נבנה
- חשבוניות במייל.
## סכומים שחייבים להתאים
- סך ההזמנה הוא סכום השורות.
## מצבים ומי מעביר ביניהם
- מפתוח לסגור: העובד.
## מי מקבל הודעה על מה, ומי לא
- המשרד שומע על ביטול.
## הגדרות שמשנות את צורת העבודה
- "חובה מקדמה".
`;

const project = (t, file) => {
  const b = bench(t);
  b.git('init', '-q', '.');
  b.files({ 'package.json': { scripts: { start: 'node server.js' } }, ...(file ? { 'UX-AUDIT.md': file } : {}) });
  return b;
};

test('no heading of the file is taken for another, in either language', () => {
  for (const language of ['en', 'he']) {
    const titles = Object.values(wordsOf(language).get('about.titles')).map((x) => x.toLowerCase());
    for (const a of titles) for (const b of titles) if (a !== b) assert.ok(!(a.startsWith(b) && /^[\s,:(—–-]/.test(a.slice(b.length))), `${language}: "${a}" begins as "${b}"`);
  }
});

test('the printed file has the new headings with a question under each, in both languages', (t) => {
  for (const [language, heading] of [['en', 'Sums that must agree'], ['he', 'סכומים שחייבים להתאים']]) {
    const said = project(t).tool('about', '--language', language);
    assert.match(said, new RegExp(`^## ${heading}\\n\\n\\? `, 'm'));
  }
});

test('given names every line by its heading, in both languages, and writes nothing into the project', (t) => {
  const b = project(t, EN), before = printOf(b.project), said = b.tool('given');
  for (const [name, says] of [['decided-1', 'Refunds are given'], ['not-built-1', 'Invoices by mail'], ['sum-1', 'The total of an order'], ['sum-2', 'takings are the sum of the payments of that day'], ['state-1', 'open to done'], ['told-1', 'The office is told'], ['setting-1', '"Deposit required"']]) {
    assert.match(said, new RegExp(`^  ${name}: .*${says}`, 'm'), said);
  }
  assert.doesNotMatch(said, /Which sums|a note|sum-3|---/);
  assert.equal(printOf(b.project), before);
  const he = project(t, HE).tool('given');
  for (const name of ['decided-1', 'not-built-1', 'sum-1', 'state-1', 'told-1', 'setting-1']) assert.match(he, new RegExp(`^  ${name}: `, 'm'), he);
});

test('a heading that was written without its comma, or with a dash for it, is the same heading', (t) => {
  const said = project(t, '## States and who may move them\n- open to done: the worker\n\n## Who is told what - and who is not\n- the office, of a cancellation\n\n## מי מקבל הודעה על מה ומי לא\n- המשרד\n').tool('given');
  assert.match(said, /state-1: open to done: the worker/);
  assert.match(said, /told-1: the office, of a cancellation/);
  assert.match(said, /told-2: המשרד/);
});

test('the first words of a heading, before its comma, are enough', (t) => {
  const b = project(t, '## Decided\n- refunds by the office\n\n## Known\n- the clock is slow\n\n## ידוע\n- עוד משהו\n\n## Who is told what\n- the office\n\n## Who\n- a stranger\n');
  const said = b.tool('given'), about = b.tool('about');
  assert.match(said, /decided-1: refunds by the office/);
  assert.match(said, /told-1: the office/);
  assert.doesNotMatch(said, /stranger/);
  assert.match(about, /there: Known, or not built yet/);
});

test('a row of a table is a line, and its head is none', (t) => {
  const said = project(t, EN).tool('given');
  assert.match(said, /^ {2}state-1: open to done \| the worker$/m, said);
  assert.doesNotMatch(said, /state-2/);
});

test('a line that looks secret is named by its number alone', (t) => {
  const said = project(t, '## Sums that must agree\n- the key ' + 'sk_live_' + 'a1B2c3D4e5F6g7H8 counts\n').tool('given');
  assert.match(said, /sum-1: .*line 2/);
  assert.doesNotMatch(said, /sk_live/);
});

test('a project with no file, or an older one, is asked nothing', (t) => {
  for (const file of [null, '## Roles\nowner\n\n## Known, or not built yet\nthe export is broken\n']) {
    const b = project(t, file);
    assert.match(b.tool('given'), /says nothing beforehand/);
    const run = b.start('full');
    assert.ok(!existsSync(path.join(run, 'given.json')));
    b.fill(run, audit());
    assert.match(b.tool('check', run), /^ok/);
  }
});

const ANSWERS = ['sum-1', 'sum-2', 'state-1', 'told-1', 'setting-1'].map((line) => ({ line, came: 'holds', where: 'כרטיס הזמנה' }));
const opened = (t, data, mode = 'full') => {
  const b = project(t, EN), run = b.start(mode, ...(mode === 'area' ? ['--area', 'orders'] : []));
  b.fill(run, data);
  return { b, run };
};

test('the names are those of the file as it was when the run was opened', (t) => {
  const b = project(t, EN), run = b.start('full');
  b.files({ 'UX-AUDIT.md': '## Sums that must agree\n- another one first\n' });
  assert.match(b.tool('given', run), /sum-1: The total of an order/);
});

test('a whole check is asked what came of each sum, state, told and setting, and names those that nobody answered', (t) => {
  const none = opened(t, audit());
  assert.match(none.b.refused('check', none.run), /given: nobody answered sum-1, sum-2, state-1, told-1, setting-1/);
  const all = opened(t, audit({ given: ANSWERS }));
  assert.match(all.b.tool('check', all.run), /^ok/);
});

const MANY = ['Sums that must agree', 'States, and who may move them', 'Who is told what, and who is not'].map((title, k) => `## ${title}\n${Array.from({ length: 20 }, (_, i) => `- thing ${k}-${i}`).join('\n')}\n`).join('\n');

test('of a long file a whole check is asked for forty, of each kind some, and the next one for those that waited', (t) => {
  const b = project(t, MANY), first = b.start('full');
  const askedIn = (run) => b.read(`${run}/given.json`).lines.filter((l) => l.asked).map((l) => l.line);
  const one = askedIn(first);
  assert.equal(one.length, 40);
  for (const kind of ['sum', 'state', 'told']) assert.ok(one.filter((l) => l.startsWith(`${kind}-`)).length >= 13, kind);
  assert.match(b.tool('given', first), /^ \* sum-1: thing 0-0$/m);
  assert.match(b.tool('given', first), /40 .*star/);
  b.fill(first, audit());
  assert.doesNotMatch(b.refused('check', first), /sum-20/);
  b.fill(first, audit({ given: one.map((line) => ({ line, came: 'holds', where: 'x' })) }));
  assert.match(b.tool('check', first), /^ok/);
  const two = askedIn(b.start('full')), waited = b.read(`${first}/given.json`).lines.map((l) => l.line).filter((l) => !one.includes(l));
  assert.equal(two.length, 40);
  assert.deepEqual(waited.filter((l) => !two.includes(l)), []);
});

test('a check of one area says of all that is not of it in one row, and a whole check may not', (t) => {
  const rows = [ANSWERS[0], { line: 'rest', came: 'not tried', where: 'not of this area' }];
  const area = opened(t, audit({ mode: 'area', given: rows }), 'area'), said = area.b.raw('check', area.run);
  assert.doesNotMatch(said.stdout + said.stderr, /given/);
  const whole = opened(t, audit({ given: rows })), no = whole.b.refused('check', whole.run);
  assert.match(no, /given\[1\]\.line: rest/);
  assert.match(no, /nobody answered sum-2/);
  const holds = opened(t, audit({ mode: 'area', given: [{ ...rows[1], came: 'holds' }] }), 'area');
  assert.match(holds.b.raw('check', holds.run).stderr + holds.b.raw('check', holds.run).stdout, /given\[0\]\.came: .*not tried/);
});

test('what an answer holds: a word of the three, where, and the findings of what is broken', (t) => {
  const rows = [{ line: 'sum-1', came: 'maybe', where: 'x' }, { line: 'sum-2', came: 'broken', where: 'x' }, { line: 'state-1', came: 'not tried' }, { line: 'told-9', came: 'holds', where: 'x' }, { line: 'told-1', came: 'broken', where: 'x', findings: ['U9'] }, ANSWERS[4]];
  const { b, run } = opened(t, audit({ given: rows })), said = b.refused('check', run);
  for (const part of [/given\[0\]\.came: one of holds, broken, not tried/, /given\[1\]\.findings: /, /given\[2\]\.where: /, /given\[3\]\.line: told-9/, /given\[4\].*U9/]) assert.match(said, part);
});

test('a small check and a run from before are not asked for them', (t) => {
  const quick = opened(t, audit({ mode: 'quick' }), 'quick');
  assert.match(quick.b.tool('check', quick.run), /^ok/);
  const old = opened(t, audit());
  old.b.files({ 'run.json': { ...old.b.read(`${old.run}/run.json`), asks: 7 } }, old.run);
  assert.match(old.b.tool('check', old.run), /^ok/);
});

test('a finding is held against what was decided, and what is left out names its line', (t) => {
  const bad = opened(t, audit({ given: ANSWERS, findings: [finding({ against: 'not-built-1', undecided: 'yes' })], left_out: [{ claims: ['S1:9'], why: 'x', line: 'decided-7' }] }));
  const said = bad.b.refused('check', bad.run);
  assert.match(said, /U1\.against: .*left_out/);
  assert.match(said, /U1\.undecided: true/);
  assert.match(said, /left_out\[0\]\.line: decided-7/);
  const good = opened(t, audit({ given: ANSWERS, findings: [finding({ against: 'decided-1' })] }));
  assert.match(good.b.tool('check', good.run), /^ok/);
});

test('the page shows what was said beforehand and what came of it, and what nobody decided stands with the questions', (t) => {
  const rows = [{ line: 'sum-1', came: 'broken', where: 'כרטיס', findings: ['U1'] }, { line: 'sum-2', came: 'not tried', where: 'אין תשלומים' }, ...ANSWERS.slice(2)];
  const { b, run } = opened(t, audit({ given: rows, findings: [finding({ against: 'decided-1' }), finding({ id: 'U2', title: 'שאלה פתוחה', priority: 'P2', undecided: true })] }));
  b.tool('report', run);
  const page = b.page(run), words = wordsOf('he');
  assert.match(page, /id="given"/);
  assert.match(page, /The total of an order/);
  for (const key of ['holds', 'broken', 'not tried']) assert.ok(page.includes(words.get('report.given_came')[key]), key);
  assert.ok(page.includes(words.say('report.against')) && page.includes('Refunds are given'));
  assert.ok(page.includes(words.say('report.undecided')));
  const asked = /<section id="decide"[^]*?<\/section>/.exec(page)[0];
  assert.match(asked, /href="#U2"/);
});

test('the page says what of it was not looked at in one row', (t) => {
  const { b, run } = opened(t, audit({ mode: 'area', area: 'orders', given: [ANSWERS[0], { line: 'rest', came: 'not tried', where: 'לא באזור הזה' }] }), 'area');
  const made = b.raw('report', run);
  assert.equal(made.status, 0, made.stdout + made.stderr);
  const part = /<section id="given"[^]*?<\/section>/.exec(b.page(run))[0];
  assert.ok(part.includes(wordsOf('he').say('report.given_rest')) && part.includes('לא באזור הזה'));
});

test('a report made again after tidy says the same of what was said beforehand', (t) => {
  const { b, run } = opened(t, audit({ given: ANSWERS, findings: [finding({ against: 'decided-1' })] }));
  b.tool('report', run);
  const before = b.page(run);
  b.tool('tidy');
  assert.ok(existsSync(path.join(run, 'given.json')));
  b.tool('report', run);
  assert.equal(b.page(run), before);
  assert.match(before, /id="given"/);
});
