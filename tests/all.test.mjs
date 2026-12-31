// The runner of every test: how many browsers it opens at once, and what it says when one fell.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

/** A package of its own with six tests that say when they began and when they ended. */
function play(env, falls = '', hangs = '') {
  const home = mkdtempSync(path.join(tmpdir(), 'ux all '));
  try {
    mkdirSync(path.join(home, 'tests'));
    copyFileSync(path.join(here, 'all.mjs'), path.join(home, 'tests', 'all.mjs'));
    const log = path.join(home, 'log.txt');
    for (const name of ['a', 'b', 'c', 'd', 'e', 'f']) writeFileSync(path.join(home, 'tests', `${name}-browser.test.mjs`), `import test from 'node:test'; import { appendFileSync } from 'node:fs';
      test('${name}', async () => { appendFileSync(${JSON.stringify(log)}, '+\\n'); await new Promise((r) => setTimeout(r, 700)); appendFileSync(${JSON.stringify(log)}, '-\\n'); ${name === falls ? "throw new Error('fell');" : ''}${name === hangs ? "(await import('node:http')).createServer().listen(0);" : ''} });\n`);
    const clean = Object.fromEntries(Object.entries({ ...process.env, ...env }).filter(([k]) => k !== 'NODE_TEST_CONTEXT'));
    const out = spawnSync(process.execPath, [path.join(home, 'tests', 'all.mjs')], { cwd: home, encoding: 'utf8', env: clean, timeout: 40_000 });
    let open = 0, most = 0, began = 0;
    if (existsSync(log)) for (const c of readFileSync(log, 'utf8').split('\n')) { if (c === '+') { began++; most = Math.max(most, ++open); } else if (c === '-') open--; }
    return { code: out.status, said: `${out.stdout}${out.stderr}`, most, began };
  } finally { rmSync(home, { recursive: true, force: true }); }
}

test('no more browsers are open at once than was said, and every test is played', () => {
  const got = play({ UX_TEST_AT_ONCE: '2' });
  assert.equal(got.began, 6);
  assert.equal(got.most, 2, `${got.most} at once`);
  assert.equal(got.code, 0, got.said);
});

test('one that fell does not keep the others from being played, and the end says so', () => {
  const got = play({ UX_TEST_AT_ONCE: '2' }, 'a');
  assert.equal(got.began, 6);
  assert.equal(got.code, 1);
  assert.match(got.said, /Some tests failed/);
});

test('one that never ends is stopped, is said by its name with what it did say, and the others are played', () => {
  const got = play({ UX_TEST_AT_ONCE: '2', UX_TEST_MINUTES: '0.08' }, '', 'b');
  assert.equal(got.began, 6);
  assert.equal(got.code, 1, got.said);
  assert.match(got.said, /✔ b |ok \d+ - b\n/);
  assert.match(got.said, /b-browser\.test\.mjs did not end in 0\.08 minutes, and was stopped/);
  assert.match(got.said, /Some tests failed/);
});
