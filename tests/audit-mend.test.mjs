// What makes a finding mendable without asking: the role and the state before, what was expected, what is kept, who is harmed; right in part; one cause, one finding.
import assert from 'node:assert/strict';
import test from 'node:test';
import { wordsOf } from '../skills/ux-audit/scripts/lib/words.mjs';
import { audit, bench, finding } from './audit-bench.mjs';

const BARE = { before: undefined, expected: undefined, kept: undefined, harm: undefined, rule: undefined };

function run(t, findings, { results = {}, asks, ...more } = {}) {
  const b = bench(t), data = audit({ findings, ...more }), at = b.start(data.mode);
  b.fill(at, data);
  b.files(results, at);
  if (asks) b.files({ 'run.json': { ...b.read(`${at}/run.json`), asks } }, at);
  return { b, at };
}
const two = (a, c) => [finding({ apart: undefined, ...a }), finding({ id: 'U2', apart: undefined, fix: 'תיקון אחר לגמרי', ...c })];

test('a finding of P0 to P2 says what was before, what was expected, what is kept and who is harmed', (t) => {
  const bare = run(t, [finding(BARE)]), said = bare.b.refused('check', bare.at);
  for (const field of ['before', 'expected', 'kept', 'harm', 'rule']) assert.match(said, new RegExp(`U1\\.${field}: `), field);
  assert.match(said, /stored, shown, both/);
  const odd = run(t, [finding({ kept: 'somewhere' })]);
  assert.match(odd.b.refused('check', odd.at), /U1\.kept: one of stored, shown, both/);
});

test('polish, what was mended and a run from before are not asked for them; a suggestion names no rule', (t) => {
  for (const [findings, more] of [[[finding({ ...BARE, priority: 'P3' })]], [[finding(BARE)], { asks: 7 }], [[finding({ priority: 'P2', kind: 'load', rule: undefined })]]]) {
    const r = run(t, findings, more);
    assert.match(r.b.tool('check', r.at), /^ok/);
  }
});

const checked = (claim) => ({ results: { 'results/pictures.json': { pictures: [{ id: 'U1', picture: 'shots/S1-01.png', says: 'shows' }] }, 'results/sweep-1.json': { claims: [{ id: 'W1', title: 'x' }] }, 'results/check-1.json': { claims: [{ id: 'C1', of: ['sweep-1:W1'], again: '2/2', what: 'product', ...claim }] } } });

test('what a checker found right in part has to be told, and what does not hold at all is no finding', (t) => {
  const part = run(t, [finding({ from: ['sweep-1:W1'] })], checked({ holds: 'part', not_so: 'the number is kept after a refresh' }));
  assert.match(part.b.refused('check', part.at), /U1\.not_so: .*check-1:C1.*the number is kept after a refresh/);
  const told = run(t, [finding({ from: ['sweep-1:W1'], not_so: 'אחרי רענון המספר כן נשמר' })], checked({ holds: 'part', not_so: 'x' }));
  assert.match(told.b.tool('check', told.at), /^ok/);
  const none = run(t, [finding({ from: ['sweep-1:W1'] })], checked({ holds: 'no' }));
  assert.match(none.b.refused('check', none.at), /U1: .*left_out/);
});

test('two findings of one cause or one mend are named in one line, and told what to do', (t) => {
  const cause = run(t, two({ cause: 'It is stored late (public/app.js:40, save)' }, { cause: 'public/app.js:40 does not wait' }));
  const said = cause.b.refused('check', cause.at);
  assert.match(said, /U1, U2: the same cause \(public\/app\.js:40\).*"cases".*"apart"/);
  const words = run(t, two({ cause: 'The save does not wait.' }, { cause: '  the save does NOT wait ' }));
  assert.match(words.b.refused('check', words.at), /U1, U2: the same cause/);
  const fix = run(t, two({ fix: 'להראות שהשמירה נכשלה.' }, { fix: 'להראות: שהשמירה נכשלה' }));
  assert.match(fix.b.refused('check', fix.at), /U1, U2: the same fix/);
});

test('it does not guess: another line of a file, a mended one, a reason to keep them two, or an old run', (t) => {
  for (const [findings, more] of [
    [two({ cause: 'public/app.js:40' }, { cause: 'public/app.js:41' })],
    [two({ cause: 'public/app.js:40' }, { cause: 'public/app.js:40', apart: 'שני מסכים, ושני תיקונים' })],
    [two({ cause: 'public/app.js:40' }, { cause: 'public/app.js:40', state: 'fixed' }), { ledger: true }],
    [two({ cause: 'public/app.js:40' }, { cause: 'public/app.js:40' }), { asks: 7 }],
  ]) {
    const r = run(t, findings, { asks: more?.asks });
    const out = r.b.raw('check', r.at);
    assert.doesNotMatch(out.stdout + out.stderr, /the same (cause|fix)/);
  }
});

test('the page shows them in a small table under what happened, and says right in part in words', (t) => {
  for (const language of ['he', 'en']) {
    const b = bench(t), english = language === 'en' ? { summary: 'One save misleads.', scope: 'all of it' } : {}, data = audit({ language, ...english, findings: [finding({ ...(language === 'en' ? { happened: 'It says saved and keeps the old number.' } : {}), before: 'B-role before', expected: 'B-expected', kept: 'both', harm: 'B-harm daily', not_so: 'B-not-so' })] }), at = b.start(data.mode, '--language', language);
    b.fill(at, data);
    const out = b.raw('report', at);
    assert.equal(out.status, 0, out.stdout + out.stderr);
    const page = b.page(at), words = wordsOf(language);
    const table = /<table class="mending">[^]*?<\/table>/.exec(page)?.[0] ?? '';
    for (const value of ['B-role before', 'B-expected', 'B-harm daily', words.get('report.kept_of').both, words.say('report.expected'), words.say('report.harm')]) assert.ok(table.includes(value), `${language}: ${value}`);
    assert.ok(page.indexOf('class="happened"') < page.indexOf('<table class="mending">'));
    assert.ok(page.includes(words.say('report.right_in_part')) && page.includes('B-not-so'));
  }
});
