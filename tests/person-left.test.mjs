// What a command of the hands leaves behind when somebody stops it: no file with what it was told, and no password in the environment of what lives on.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const PERSON = fileURLToPath(new URL('../skills/ux-audit/scripts/person.mjs', import.meta.url));
/** Stands where the browser tool is: opens a "browser" that only sleeps, writes down what it was given, and never answers a code. */
const TOOL = `const { appendFileSync, readFileSync, existsSync } = require('node:fs'), { spawn } = require('node:child_process');
const args = process.argv.slice(2), file = args.find((a) => a.startsWith('--filename='))?.slice(11);
/* only who sleeps is written down: the number of a call that ended at once may be another program's by the time the test ends */
const pids = args.includes('run-code') ? [process.pid] : [];
if (args.includes('open')) { const child = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 60000)'], { detached: true, stdio: 'ignore' }); child.unref(); pids.push(child.pid); console.log('opened with pid ' + child.pid); }
appendFileSync(process.env.TOOL_LOG, JSON.stringify({ pids, act: args.find((a) => !a.startsWith('-')), gate: process.env.UX_GATE ?? null, other: process.env.UX_OTHER ?? null, code: file && existsSync(file) ? readFileSync(file, 'utf8') : '' }) + '\\n');
if (args.includes('run-code')) setTimeout(() => {}, 60000);`;

function stage(t) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'ux-left-'))), log = join(root, 'log'), tool = join(root, 'tool.js'), home = join(root, 'home');
  writeFileSync(tool, TOOL); chmodSync(tool, 0o700); writeFileSync(log, '');
  mkdirSync(join(root, 'run')); writeFileSync(join(root, 'run', 'run.json'), '{}');
  const env = { ...process.env, UX_AUDIT_PLAYWRIGHT_CLI: tool, UX_AUDIT_PERSON_HOME: home, TOOL_LOG: log, UX_GATE: 'dana:tango-77', UX_OTHER: 'stays' };
  const stand = () => went().flatMap((w) => w.pids);
  const begun = [], went = () => readFileSync(log, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const person = (...args) => { const child = spawn(process.execPath, [PERSON, ...args], { cwd: root, env, stdio: 'ignore' }); begun.push(child); return { child, over: new Promise((done) => { child.once('exit', done); }) }; };
  t.after(async () => {
    const over = person('close', 'dana', '--run', join(root, 'run')); await over.over;
    for (const c of begun) c.kill('SIGKILL');
    const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
    /* the stand-in has no browser to close, and its pid is not in the member's file yet when an opening is cut off: whatever it started is ended here */
    for (const pid of stand().filter(alive)) try { process.kill(pid, 'SIGKILL'); } catch { /* it just ended */ }
    for (let i = 0; i < 40 && stand().some(alive); i += 1) await new Promise((r) => { setTimeout(r, 50); });
    // on Windows a folder in which a program stands cannot be removed: nothing that was started here is left
    assert.deepEqual(stand().filter(alive), [], 'stand-ins still run');
    rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  });
  const codes = () => { const work = join(home, 'work'); return existsSync(work) ? readdirSync(work).flatMap((d) => readdirSync(join(work, d)).filter((f) => /^code-/.test(f))) : []; };
  const until = async (is) => { for (let i = 0; i < 300 && !is(); i += 1) await new Promise((r) => { setTimeout(r, 50); }); assert.ok(is(), 'it did not come so far'); };
  return { person, went, codes, until, open: () => person('open', 'dana', '--run', join(root, 'run'), '--address', 'http://127.0.0.1:9/', '--device', 'phone', '--gate-from-env', 'UX_GATE'), look: () => person('look', 'dana', '--run', join(root, 'run')) };
}

test('the password of a gate is not in the environment of anything that is started after it was read', async (t) => {
  const { went, until, open } = stage(t);
  open();
  await until(() => went().some((w) => w.act === 'run-code'));
  assert.ok(went().find((w) => w.act === 'run-code').code.includes('tango-77'), 'the code that opens the gate holds it, in a file of this user alone');
  assert.deepEqual(went().map((w) => [w.gate, w.other]), went().map(() => [null, 'stays']));
});

// on Windows no program can be told to stop: it is ended at once and says nothing any more. There the next command takes the file, as the next test holds
test('a command that is told to stop takes its file with it', { skip: process.platform === 'win32' && 'Windows ends a program at once, and it says nothing any more' }, async (t) => {
  const { until, codes, open } = stage(t), { child, over } = open();
  await until(() => codes().length);
  child.kill('SIGTERM');
  await over;
  assert.deepEqual(codes(), []);
});

test('what a command left that was killed is removed by the next one, whoever it is of', async (t) => {
  const { until, codes, open, look } = stage(t), { child, over } = open();
  await until(() => codes().length);
  child.kill('SIGKILL');
  await over;
  assert.equal(codes().length, 1);
  await look().over;
  assert.deepEqual(codes(), []);
});
