// A finding that goes against something that the project itself says is mended. One that goes against nothing is a suggestion, and it is asked first.
import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { audit, bench, finding } from './audit-bench.mjs';
import { wordsOf } from '../skills/ux-audit/scripts/lib/words.mjs';

const he = wordsOf('he'), RULE = 'README, "מילים": כל סירוב בא עם סיבה';
const textOf = (html) => html.replace(/<style[^]*?<\/style>|<script[^]*?<\/script>/g, '').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"');
const row = (html, id) => textOf(html.slice(html.indexOf(`<details id="${id}"`)).split('</details>')[0]);
const four = () => [
  finding(), // heavy: what stops people needs no rule
  finding({ id: 'U2', title: 'אין סיבה לסירוב', kind: 'missing', priority: 'P2', rule: RULE }),
  finding({ id: 'U3', title: 'אין טלפון ליד השם', kind: 'missing', priority: 'P2' }),
  finding({ id: 'U4', title: 'הסכום מעוגל לא נכון', kind: 'fault', priority: 'P2' }),
];

test('the rule that a finding goes against says where it stands', (t) => {
  const b = bench(t), run = b.start();
  for (const rule of [RULE, 'docs/decisions.md, 12', 'המסך עצמו כותב "נשמר"', 'DECISIONS 14']) {
    b.fill(run, audit({ findings: [finding({ rule })] }));
    assert.match(b.tool('check', run), /^ok/, rule);
  }
  for (const rule of ['לא מקובל', ' ', 7]) {
    b.fill(run, audit({ findings: [finding({ rule })] }));
    assert.match(b.refused('check', run), /U1\.rule: where does it stand/, String(rule));
  }
});

test('whoever wrote the report hears which findings go out as suggestions', (t) => {
  const b = bench(t), run = b.start();
  b.fill(run, audit({ findings: four() }));
  assert.match(b.tool('check', run), /suggestions, because no rule of the project is named: U3\. /);
  b.fill(run, audit());
  assert.doesNotMatch(b.tool('check', run), /suggestions/);
});

test('the page tells the two apart, on the finding and in the order', (t) => {
  const b = bench(t), run = b.whole(audit({ findings: four() })), html = b.page(run), word = he.say('report.suggestion');
  assert.ok(row(html, 'U3').includes(word));
  for (const id of ['U1', 'U2', 'U4']) assert.ok(!row(html, id).includes(word), id);
  assert.ok(row(html, 'U2').includes(he.say('report.rule')) && row(html, 'U2').includes(RULE));
  const steps = [...html.matchAll(/<details class="step [^]*?<\/summary>/g)].map((m) => textOf(m[0]));
  assert.deepEqual(steps.map((s) => s.includes(he.say('report.asked'))), [false, false, true, false]);
});

test('a step that mends one thing for sure is no suggestion as a whole', (t) => {
  const b = bench(t), one = { title: 'יחד', why: 'אותו מסך', effort: 'S', findings: ['U1', 'U2', 'U3', 'U4'] }, run = b.whole(audit({ findings: four(), next: { order: [one], small: [] } }));
  assert.ok(!textOf(b.page(run)).includes(he.say('report.asked')));
});

test('whoever mends by audit.json finds it there, and it goes when a rule was found', (t) => {
  const b = bench(t), run = b.start(), marks = () => b.read(path.join(run, 'audit.json')).findings.map((f) => f.suggestion === true);
  b.fill(run, audit({ findings: four() }));
  b.tool('report', run);
  assert.deepEqual(marks(), [false, false, true, false]);
  b.fill(run, audit({ findings: four().map((f) => ({ ...f, rule: RULE, suggestion: true })) }));
  b.tool('report', run);
  assert.deepEqual(marks(), [false, false, false, false]);
});

test('what the project knows already is no suggestion, and neither is what was mended', (t) => {
  const b = bench(t), said = { kind: 'missing', priority: 'P2' };
  b.whole(audit({ findings: [finding(said)] }));
  const run = b.start();
  b.fill(run, audit({ findings: [finding({ ...said, state: 'fixed' }), finding({ id: 'U2', title: 'ידוע', ...said, state: 'known', known_ref: 'README' })] }));
  assert.doesNotMatch(b.tool('check', run), /suggestions/);
});

test('a run that was opened before anybody was asked for a rule calls nothing a suggestion', (t) => {
  const b = bench(t), run = b.start(), about = path.join(run, 'run.json');
  b.files({ 'run.json': { ...b.read(about), asks: 2 } }, run);
  b.fill(run, audit({ findings: four() }));
  assert.doesNotMatch(b.tool('check', run), /suggestions/);
  b.tool('report', run);
  assert.ok(!textOf(b.page(run)).includes(he.say('report.asked')));
});

test('the message at the end says of a first step that it is asked', (t) => {
  const b = bench(t), run = b.start();
  b.fill(run, audit({ findings: four() }));
  const said = b.tool('report', run).split('\n');
  assert.ok(said.find((l) => l.startsWith('3. ')).includes(he.say('report.asked')));
  assert.ok(!said.find((l) => l.startsWith('1. ')).includes(he.say('report.asked')));
});
