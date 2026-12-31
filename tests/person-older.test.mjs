// Somebody who came in before an update of the package, or before the computer was started again: no act on a page that this version did not prepare, and no program that only got the same number is stopped.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PERSON = fileURLToPath(new URL('../skills/ux-audit/scripts/person.mjs', import.meta.url));
const base = mkdtempSync(join(tmpdir(), 'ux older קודם ')), home = join(base, 'home'), run = join(base, 'run');
process.env.UX_AUDIT_PERSON_HOME = home;
const { memberFile, peopleDir, alive } = await import('../skills/ux-audit/scripts/lib/person/store.mjs');
const tool = (...args) => new Promise((done) => { execFile(process.execPath, [PERSON, ...args], { env: process.env, cwd: base, timeout: 30000 }, (error, stdout, stderr) => done({ code: error ? error.code ?? 1 : 0, out: `${stdout}${stderr}` })); });
const other = () => { const child = spawn(process.execPath, ['-e', 'setInterval(()=>{},1000)'], { stdio: 'ignore' }); return child; };
test.after(() => rmSync(base, { recursive: true, force: true }));

/** Somebody who is in by what stands on the disk, whose numbers belong to `child`, a program that the check did not start. */
function member(name, child, more = {}) {
  mkdirSync(run, { recursive: true }); peopleDir(run, name); mkdirSync(join(home, 'in'), { recursive: true });
  const file = memberFile(name, run);
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, JSON.stringify({ member: name, run, from: base, session: `ux-none-${name}`, origins: ['http://localhost:9'], open: [], doorPid: child.pid, browserPid: child.pid, ...more }));
  return file;
}

test('a browser that an older version opened is not driven by this one: it is said before anything is pressed', async () => {
  const child = other();
  try {
    member('old', child);
    const said = await tool('press', 'old', 'Save', '--run', run);
    assert.notEqual(said.code, 0);
    assert.match(said.out, /older version.*nothing was done.*close old.*open/is);
  } finally { child.kill('SIGKILL'); }
});

test('whoever came in before the computer was started has no program any more: what holds their numbers now is left alone', async () => {
  const child = other();
  try {
    const file = member('before', child, { since: '2020-01-01T00:00:00.000Z' });
    await tool('close', 'before', '--run', run);
    assert.equal(alive(child.pid), true, 'a program that is not of the check was stopped');
    assert.equal(existsSync(file), false);
  } finally { child.kill('SIGKILL'); }
});
