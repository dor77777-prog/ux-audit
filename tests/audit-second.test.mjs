// The second look: beside those who go screen by screen, others go act by act over all the places, and do not know what the first ones saw.
import assert from 'node:assert/strict';
import test from 'node:test';
import { audit, bench } from './audit-bench.mjs';

const first = { round: [{ screen: 'קריאות', role: 'מוקדנית', did: [], tried: { sight: 'ok' } }], claims: [] };
const by = (...acts) => ({ acts, round: [{ screen: 'קריאות', role: 'מוקדנית', did: [], tried: Object.fromEntries(acts.map((act) => [act, 'ok'])), held: [{ what: 'השורות', against: 'מה שכתבתי', same: true }] }], claims: [] });
const ALL = { 'results/sweep-1.json': first, 'results/sweep-2.json': by('list', 'two'), 'results/sweep-3.json': by('both', 'left', 'undo'), 'results/sweep-4.json': by('again', 'wrong', 'address') };

function run(t, results, more = {}) {
  const b = bench(t), data = audit({ second_not: undefined, ...more }), at = b.start(data.mode);
  b.fill(at, data);
  b.files(results, at);
  return { b, at };
}

test('a whole check has a second look: somebody goes act by act over all the places, beside those who go screen by screen', (t) => {
  const { b, at } = run(t, { 'results/sweep-1.json': first });
  assert.match(b.refused('check', at), /nobody went over all the places with one act alone: list, two, both, left, undo, again, wrong, address/);
  const some = run(t, { ...ALL, 'results/sweep-3.json': first });
  assert.match(some.b.refused('check', some.at), /with one act alone: both, left, undo\b(?!,)/);
  const all = run(t, ALL);
  assert.match(all.b.tool('check', all.at), /^ok/);
});

test('why there was none is said in words, and a file that names an act that is none is told', (t) => {
  const { b, at } = run(t, { 'results/sweep-1.json': first }, { second_not: 'מוצר של מסך אחד' });
  assert.match(b.tool('check', at), /^ok/);
  const odd = run(t, { ...ALL, 'results/sweep-4.json': by('again', 'wrong', 'address', 'roam') });
  assert.match(odd.b.refused('check', odd.at), /sweep-4\.json: acts names roam/);
});

test('a small check, a run from before and one with no sweepers are not asked for it', (t) => {
  const quick = run(t, { 'results/sweep-1.json': first }, { mode: 'quick' });
  assert.doesNotMatch(quick.b.tool('check', quick.at), /one act alone/);
  const old = run(t, { 'results/sweep-1.json': first });
  old.b.files({ 'run.json': { ...old.b.read(`${old.at}/run.json`), asks: 6 } }, old.at);
  assert.match(old.b.tool('check', old.at), /^ok/);
  const alone = run(t, {});
  assert.match(alone.b.tool('check', alone.at), /^ok/);
});
