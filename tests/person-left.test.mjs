// What a command of the hands leaves behind when somebody stops it: no file with what it was told, and no password in the environment of what lives on.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const PERSON = fileURLToPath(new URL('../skills/ux-audit/scripts/person.mjs', import.meta.url));
/** Stands where the browser tool is: opens a "browser" that only sleeps, writes down what it was given, and never answers a code. */
const TOOL = `const { appendFileSync, readFileSync, existsSync } = require('node:fs'), { spawn } = require('node:child_process');
const args = process.argv.slice(2), file = args.find((a) => a.startsWith('--filename='))?.slice(11);
appendFileSync(process.env.TOOL_LOG, JSON.stringify({ act: args.find((a) => !a.startsWith('-')), gate: process.env.UX_GATE ?? null, other: process.env.UX_OTHER ?? null, code: file && existsSync(file) ? readFileSync(file, 'utf8') : '' }) + '\\n');
if (args.includes('open')) { const child = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 60000)'], { detached: true, stdio: 'ignore' }); child.unref(); console.log('opened with pid ' + child.pid); }
else if (args.includes('run-code')) setTimeout(() => {}, 60000);`;

function stage(t) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'ux-left-'))), log = join(root, 'log'), tool = join(root, 'tool.js'), home = join(root, 'home');
  writeFileSync(tool, TOOL); chmodSync(tool, 0o700); writeFileSync(log, '');
  const env = { ...process.env, UX_AUDIT_PLAYWRIGHT_CLI: tool, UX_AUDIT_PERSON_HOME: home, TOOL_LOG: log, UX_GATE: 'dana:tango-77', UX_OTHER: 'stays' };
  const begun = [], went = () => readFileSync(log, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const person = (...args) => { const child = spawn(process.execPath, [PERSON, ...args], { cwd: root, env, stdio: 'ignore' }); begun.push(child); return { child, over: new Promise((done) => { child.once('exit', done); }) }; };
  t.after(async () => {
    const over = person('close', 'dana', '--run', join(root, 'run')); await over.over;
    for (const c of begun) c.kill('SIGKILL');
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

test('a command that is told to stop takes its file with it', async (t) => {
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
