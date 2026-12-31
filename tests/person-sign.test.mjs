// The line of a signature, made of the name of whoever signs.
import assert from 'node:assert/strict';
import test from 'node:test';
import { signatureOf } from '../skills/ux-audit/scripts/lib/person/sign.mjs';

const flat = (strokes) => strokes.flat();
/** Two signatures, each as 50 points evenly taken: how far apart they stand in the box, on the average. */
function apart(a, b) {
  const some = (strokes) => { const all = flat(strokes); return Array.from({ length: 50 }, (_, i) => all[Math.floor((i * all.length) / 50)]); };
  const [one, two] = [some(a), some(b)];
  return one.reduce((sum, [x, y], i) => sum + Math.hypot(x - two[i][0], y - two[i][1]), 0) / 50;
}

test('the same name signs the same way, in many small steps inside the box', () => {
  assert.deepEqual(signatureOf('dana'), signatureOf('dana'));
  const all = flat(signatureOf('dana'));
  assert.ok(all.length >= 40 && all.length <= 140, `${all.length} points`);
  assert.ok(all.every(([x, y]) => x >= 0 && x <= 1 && y >= 0 && y <= 1));
  const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  assert.ok(Math.max(...xs) - Math.min(...xs) > 0.6, 'it goes across the box');
  assert.ok(Math.max(...ys) - Math.min(...ys) > 0.3, 'it is no flat line');
});

test('two names differ clearly, also two that differ by one letter', () => {
  const names = ['flow1-a', 'flow1-b', 'dana', 'noa', 'u1', 'u2', 'm', 'n'];
  for (const a of names) for (const b of names) if (a < b) assert.ok(apart(signatureOf(a), signatureOf(b)) > 0.08, `${a} and ${b}: ${apart(signatureOf(a), signatureOf(b))}`);
});
