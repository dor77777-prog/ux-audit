// What was not real in the place that was checked stands at the head of the report: silence about it is not "it works".
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { audit, bench } from './audit-bench.mjs';
import { wordsOf } from '../skills/ux-audit/scripts/lib/words.mjs';

const he = wordsOf('he'), PRETENDED = ['הכניסה: לוחצים על שם, בלי קוד', 'ההודעות: נכתבות לתיקייה ולא יוצאות'];

function run(t, more, asks = 3) {
  const b = bench(t), at = b.start('full'), about = `${at}/run.json`;
  b.files({ 'run.json': { ...b.read(about), asks } }, at);
  b.fill(at, audit(more));
  return { b, at };
}

test('a report says what was not real, or that everything was', (t) => {
  const none = run(t, { pretended: undefined });
  assert.match(none.b.refused('check', none.at), /pretended: .*a list.*\[\]/);
  const empty = run(t, { pretended: [] }), said = run(t, { pretended: PRETENDED });
  assert.match(empty.b.tool('check', empty.at), /^ok/);
  assert.match(said.b.tool('check', said.at), /^ok/);
  const long = run(t, { pretended: Array.from({ length: 6 }, (_, i) => `דבר ${i}`) });
  assert.match(long.b.refused('check', long.at), /pretended: 6 .*5 at most/);
});

test('a report from before is not asked for it', (t) => {
  const { b, at } = run(t, { pretended: undefined }, 2);
  assert.match(b.tool('check', at), /^ok/);
});

test('it stands at the head, before the numbers', (t) => {
  const { b, at } = run(t, { pretended: PRETENDED });
  b.tool('report', at);
  const html = b.page(at), short = html.slice(html.indexOf('id="short"')).split('</section>')[0];
  for (const line of [...PRETENDED, he.say('report.pretended'), he.say('report.pretended_so')]) assert.ok(short.split('class="counts"')[0].includes(line), line);
  const bare = run(t, { pretended: [] });
  bare.b.tool('report', bare.at);
  assert.ok(!bare.b.page(bare.at).includes(he.say('report.pretended')));
});

test('whoever reads the report over reads it too', (t) => {
  const { b, at } = run(t, { pretended: PRETENDED });
  b.files({ 'results/S1.json': { id: 'S1', jobs: [], stops: [] } }, at);
  const sheet = b.tool('sheet', at).trim().split('\n')[0];
  assert.match(readFileSync(sheet, 'utf8'), /pretended\[1\].*ההודעות: נכתבות לתיקייה/);
});
