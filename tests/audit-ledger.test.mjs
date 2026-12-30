// What a report leaves in the memory of the project, and what two sessions at once do to it.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, utimesSync, writeFileSync } from 'node:fs';
import { hostname } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { audit, bench, finding, scenario } from './audit-bench.mjs';

const kept = (b) => b.read(path.join(b.projectHome(), 'ledger.json'));

test('a report can be made again, and a run is counted once', (t) => {
  const b = bench(t), run = b.whole(audit());
  b.tool('report', run);
  assert.equal(kept(b).runs.length, 1);
  assert.equal(b.tool('status').match(/U1/g).length, 1);
  assert.deepEqual(kept(b).runs[0].results, { pass: 0, friction: 0, partial: 0, blocked: 1, untested: 0 });
});

test('what a second run saw mended is closed', (t) => {
  const b = bench(t);
  b.whole(audit());
  b.whole(audit({ mode: 'retest', scenarios: [scenario({ status: 'pass', findings: [] })], findings: [finding({ state: 'fixed' })] }));
  assert.doesNotMatch(b.tool('status'), /U1/);
});

test('what was said to be fixed waits until a run looks at it', (t) => {
  const b = bench(t);
  b.whole(audit());
  b.tool('settle', 'U1', 'fixed', 'תוקן אתמול');
  assert.match(b.tool('status'), /not looked at again[^\n]*U1/);
  b.whole(audit({ mode: 'retest', scenarios: [scenario({ status: 'pass', findings: [] })], findings: [finding({ state: 'fixed' })] }));
  assert.doesNotMatch(b.tool('status'), /U1/);
});

test('what was fixed and came back is open again, without the old reason', (t) => {
  const b = bench(t);
  b.whole(audit());
  b.tool('settle', 'U1', 'fixed', 'תוקן אתמול');
  b.whole(audit({ findings: [finding({ state: 'back' })] }));
  assert.match(b.tool('status'), /U1 P1/);
  assert.equal(kept(b).findings.U1.why, undefined);
});

test('a decision of the person outlives a report that is made again, and a run that sees the same', (t) => {
  const b = bench(t), run = b.whole(audit());
  b.tool('settle', 'U1', 'fixed', 'תוקן');
  b.tool('report', run);
  assert.equal(kept(b).findings.U1.state, 'fixed');
  b.tool('settle', 'U1', 'refused', 'ככה סוכם');
  b.whole(audit({ findings: [finding({ state: 'open' })] }));
  assert.equal(kept(b).findings.U1.state, 'refused');
  assert.equal(kept(b).findings.U1.why, 'ככה סוכם');
});

test('an old report that is made again does not undo what a newer run saw', (t) => {
  const b = bench(t), first = b.whole(audit());
  const second = b.whole(audit({ mode: 'retest', scenarios: [scenario({ status: 'pass', findings: [] })], findings: [finding({ state: 'fixed' })] }));
  b.tool('report', first);
  assert.equal(kept(b).findings.U1.state, 'fixed');
  assert.equal(kept(b).findings.U1.last, path.basename(second));
  assert.deepEqual(kept(b).runs.map((r) => r.number), [1, 2]);
});

test('what the audit learned about itself goes into project.md, under its own heading, once', (t) => {
  const b = bench(t), data = audit({ lessons: ['להתחיל עם רשומה מהשבוע שעבר', 'לבדוק גם בלי רשת'] });
  const file = path.join(b.projectHome(), 'project.md');
  b.start('full', '--language', 'he');
  writeFileSync(file, `${readFileSync(file, 'utf8').trimEnd()}\nשורה שלי\n`);
  const run = b.whole(data);
  b.tool('report', run);
  b.whole(audit({ mode: 'quick', findings: [], scenarios: [scenario({ status: 'pass', findings: [] })], conclusions: [], proposals: [], lessons: ['לבדוק גם בלי רשת'] }));
  const text = readFileSync(file, 'utf8');
  assert.match(text, /שורה שלי/);
  assert.equal(text.match(/## מה הבדיקה הבאה תעשה אחרת/g).length, 1);
  assert.equal(text.match(/להתחיל עם רשומה מהשבוע שעבר/g).length, 1);
  assert.equal(text.match(/לבדוק גם בלי רשת/g).length, 1);
});

test('lessons are added under their heading also when something else was written after it', (t) => {
  const b = bench(t), file = path.join(b.projectHome(), 'project.md');
  b.whole(audit({ lessons: ['ראשון'] }));
  writeFileSync(file, `${readFileSync(file, 'utf8')}\n## עוד משהו\n\nסוף\n`);
  b.whole(audit({ mode: 'quick', findings: [], scenarios: [scenario({ status: 'pass', findings: [] })], conclusions: [], proposals: [], lessons: ['שני'] }));
  const text = readFileSync(file, 'utf8');
  assert.ok(text.indexOf('ראשון') < text.indexOf('שני') && text.indexOf('שני') < text.indexOf('## עוד משהו'), text);
});

test('sixteen that ask for a number at once get sixteen numbers', async (t) => {
  const b = bench(t), run = b.start();
  const said = await Promise.all(Array.from({ length: 16 }, () => b.beside('id', run)));
  assert.deepEqual(said.map((r) => r.stderr).filter(Boolean), []);
  const ids = said.map((r) => r.stdout.trim());
  assert.equal(new Set(ids).size, 16);
  assert.deepEqual(Object.keys(kept(b).taken).sort(), [...ids].sort());
  assert.ok(!readdirSync(b.projectHome()).some((f) => f.startsWith('.lock') || f.endsWith('.new')));
});

test('two parts that are checked in two sessions keep both their findings', async (t) => {
  const b = bench(t);
  const first = b.start('area', '--area', 'הזמנות'), second = b.start('area', '--area', 'תפריט');
  const [a] = b.tool('id', first).trim().split(' '), [c, d] = b.tool('id', second, '--many', '2').trim().split(' ');
  assert.deepEqual([a, c, d], ['U1', 'U2', 'U3']);
  const of = (id, area) => audit({ mode: 'area', area, findings: [finding({ id, title: area })], scenarios: [scenario({ findings: [id] })], conclusions: [], proposals: [] });
  b.fill(first, of('U1', 'הזמנות'));
  b.fill(second, of('U1', 'תפריט'));
  assert.match(b.refused('check', second), /U1: this number was given to another run/);
  b.fill(second, of('U2', 'תפריט'));
  const said = await Promise.all([b.beside('report', first), b.beside('report', second)]);
  assert.deepEqual(said.map((r) => r.status), [0, 0], said.map((r) => r.stderr).join());
  assert.deepEqual(Object.keys(kept(b).findings).sort(), ['U1', 'U2']);
  assert.equal(kept(b).runs.length, 2);
});

test('a number that nobody asked for is kept by check for the run that uses it', (t) => {
  const b = bench(t), first = b.start('quick'), second = b.start('quick');
  b.fill(first, audit({ mode: 'quick' }));
  b.fill(second, audit({ mode: 'quick' }));
  b.tool('check', first);
  assert.match(b.refused('check', second), /U1: this number was given to another run/);
  assert.equal(b.tool('id', second).trim(), 'U2');
});

test('the lock of a session that died is taken over, and that of one that lives is waited for', async (t) => {
  const b = bench(t), run = b.start(), lock = path.join(b.projectHome(), '.lock');
  writeFileSync(lock, JSON.stringify({ pid: 2 ** 22 + 12345, host: hostname(), at: Date.now(), word: 'a' }));
  assert.equal(b.tool('id', run).trim(), 'U1');
  assert.ok(!existsSync(lock));
  // eight that find the same dead holder at the same moment still get eight numbers
  writeFileSync(lock, JSON.stringify({ pid: 2 ** 22 + 12345, host: hostname(), at: Date.now(), word: 'b' }));
  const said = await Promise.all(Array.from({ length: 8 }, () => b.beside('id', run)));
  assert.equal(new Set(said.map((r) => r.stdout.trim())).size, 8, said.map((r) => r.stderr).join());

  writeFileSync(lock, JSON.stringify({ pid: process.pid, host: hostname(), at: Date.now(), word: 'c' }));
  const waiting = b.beside('id', run);
  await new Promise((r) => setTimeout(r, 400));
  assert.ok(existsSync(lock), 'the lock of a living holder was taken');
  writeFileSync(lock, JSON.stringify({ pid: process.pid, host: 'another computer', at: 0, word: 'd' }));
  utimesSync(lock, new Date(Date.now() - 120_000), new Date(Date.now() - 120_000));
  assert.equal((await waiting).status, 0);
});

test('whoever saw a dead holder removes that lock only, and not the one that somebody made since', async (t) => {
  const { clear } = await import('../skills/ux-audit/scripts/lib/lock.mjs');
  const b = bench(t), lock = path.join(b.root, '.lock');
  writeFileSync(lock, 'of somebody who lives');
  clear(lock, 'of somebody who died');
  assert.equal(readFileSync(lock, 'utf8'), 'of somebody who lives');
  clear(lock, 'of somebody who lives');
  assert.deepEqual(readdirSync(b.root).filter((f) => f.startsWith('.lock')), []);
});
