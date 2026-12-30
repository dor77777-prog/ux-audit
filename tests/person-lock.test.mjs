// The lock of the hands: many commands at once over one thing, each alone, and none of them falls because another one is just letting go.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const STORE = new URL('../skills/ux-audit/scripts/lib/person/store.mjs', import.meta.url).href;
const MANY = 6, TIMES = 150;

test('a lock is given back whole: whoever waits for it never meets a half of it, and two never hold it', async () => {
  const home = mkdtempSync(join(tmpdir(), 'ux lock מנעול ')), count = join(home, 'count'), one = join(home, 'one.mjs');
  writeFileSync(count, '0');
  writeFileSync(one, `import { readFileSync, writeFileSync } from 'node:fs';
import { withLock } from ${JSON.stringify(STORE)};
for (let i = 0; i < ${TIMES}; i += 1) await withLock('places', () => { const n = Number(readFileSync(${JSON.stringify(count)}, 'utf8')); writeFileSync(${JSON.stringify(count)}, String(n + 1)); }, () => 60_000);
`);
  const said = await Promise.all(Array.from({ length: MANY }, () => new Promise((done) => {
    execFile(process.execPath, [one], { env: { ...process.env, UX_AUDIT_PERSON_HOME: join(home, 'home') }, timeout: 60_000 }, (error, stdout, stderr) => done(error ? stderr.match(/Error: .*/)?.[0] ?? String(error) : 'ok'));
  })));
  const counted = Number(readFileSync(count, 'utf8'));
  rmSync(home, { recursive: true, force: true, maxRetries: 5 });
  assert.deepEqual(said, Array(MANY).fill('ok'));
  assert.equal(counted, MANY * TIMES);
});
