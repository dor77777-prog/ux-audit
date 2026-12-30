// `stop`: what a run opened is closed. The only processes that are signalled here are those that the test itself started.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, readFileSync, utimesSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { bench } from './audit-bench.mjs';
import { placeOf } from '../skills/ux-audit/scripts/lib/person/store.mjs';
import { numbersOf, planOf, stillThere, tableOfPs, tableOfWindows } from '../skills/ux-audit/scripts/lib/stop.mjs';

const WAIT = 'setInterval(() => {}, 1000); console.log("ready")';
const STUBBORN = `process.on("SIGTERM", () => {}); ${WAIT}`;
const PARENT = `const c = require("child_process").spawn(process.execPath, ["-e", ${JSON.stringify(WAIT)}], { stdio: ["ignore", "pipe", "ignore"] }); c.stdout.once("data", () => console.log(c.pid)); setInterval(() => {}, 1000)`;

/** A program of the test's own: its first line says that it stands. It goes when the test ends. */
async function program(t, code) {
  const child = spawn(process.execPath, ['-e', code], { stdio: ['ignore', 'pipe', 'ignore'] });
  const ended = once(child, 'exit');
  t.after(() => child.kill('SIGKILL'));
  const [said] = await once(child.stdout, 'data');
  return { pid: child.pid, said: String(said).trim(), ended, child, running: () => child.exitCode === null && child.signalCode === null };
}
const there = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };

function opened(t) {
  const b = bench(t);
  b.env.UX_AUDIT_PERSON_HOME = path.join(b.root, 'person');
  const run = b.start('quick');
  return { b, run, pids: (...rows) => writeFileSync(path.join(run, 'pids'), `${rows.join('\n')}\n`) };
}
const stop = async (b, ...more) => {
  const r = await b.beside('stop', ...more);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return r.stdout;
};

test('a server that the run started is stopped, and the children of it go too; one that is gone is said to be gone', async (t) => {
  const { b, run, pids } = opened(t), server = await program(t, PARENT), over = await program(t, WAIT);
  const childOfServer = Number(server.said);
  t.after(() => there(childOfServer) && process.kill(childOfServer, 'SIGKILL'));
  over.child.kill();
  await over.ended;
  pids(server.pid, over.pid);
  const said = await stop(b, run);
  await server.ended;
  assert.match(said, new RegExp(`stopped: ${server.pid}\\b.*${childOfServer}`));
  assert.match(said, new RegExp(`gone already: ${over.pid}\\b`));
  assert.ok(!there(childOfServer), 'the child of the server is still there');
});

test('one that does not go when asked is stopped firmly, and that is said', { skip: process.platform === 'win32' && 'a signal cannot be refused there' }, async (t) => {
  const { b, pids } = opened(t), server = await program(t, STUBBORN);
  pids(server.pid);
  const said = await stop(b); // no run named: the one that is open
  await server.ended;
  assert.equal(server.child.signalCode, 'SIGKILL');
  assert.match(said, new RegExp(`stopped: ${server.pid}\\b.*firmly`));
});

test('a program that began before the run was opened, or after the last number was written, is left alone', async (t) => {
  const { b, run, pids } = opened(t), other = await program(t, WAIT), about = b.read(path.join(run, 'run.json'));
  pids(other.pid);
  const minutes = (n) => new Date(Date.now() + n * 60_000);
  writeFileSync(path.join(run, 'run.json'), JSON.stringify({ ...about, opened: minutes(1).toISOString() }));
  utimesSync(path.join(run, 'pids'), minutes(2), minutes(2));
  assert.match(await stop(b, run), new RegExp(`left alone: ${other.pid}\\b.*before this run was opened`));
  writeFileSync(path.join(run, 'run.json'), JSON.stringify({ ...about, opened: minutes(-3).toISOString() }));
  utimesSync(path.join(run, 'pids'), minutes(-2), minutes(-2));
  assert.match(await stop(b, run), new RegExp(`left alone: ${other.pid}\\b.*after the last number was written`));
  assert.ok(other.running());
});

test('the people of the run are closed, and a run with no server is said to have none', async (t) => {
  const { b, run } = opened(t), door = await program(t, WAIT), members = path.join(b.env.UX_AUDIT_PERSON_HOME, 'members');
  mkdirSync(members, { recursive: true, mode: 0o700 });
  const file = path.join(members, `${placeOf('flow1-a', run)}.json`);
  writeFileSync(file, JSON.stringify({ member: 'flow1-a', run, from: b.project, doorPid: door.pid }));
  const said = await stop(b, run);
  await door.ended;
  assert.match(said, /closed: flow1-a/);
  assert.ok(!existsSync(file));
  assert.match(said, /no server/);
});

test('only whole numbers above 1 are read from pids, and the rest is named as it is', () => {
  assert.deepEqual(numbersOf('12 13\n0\n-5\n1\nabc\n\n13\r\n007\n'), { numbers: [12, 13], junk: ['0', '-5', '1', 'abc', '007'] });
});

test('neither this command nor what runs it is ever stopped, nor a child that is older than its parent', () => {
  const table = new Map([[500, { ppid: 1, started: 100 }], [600, { ppid: 500, started: 101 }], [700, { ppid: 600, started: 102 }], [800, { ppid: 1, started: 100 }], [801, { ppid: 800, started: 50 }], [802, { ppid: 800, started: 100 }], [900, { ppid: 1, started: null }]]);
  const plan = planOf([500, 600, 700, 800, 900], table, { from: 100, to: 200, own: 700 });
  assert.deepEqual(plan.stop.map((s) => [s.pid, s.children.map((c) => c.pid)]), [[800, [802]]]);
  assert.deepEqual(plan.left.map((l) => [l.pid, l.why]), [[500, 'own'], [600, 'own'], [700, 'own'], [900, 'unknown']]);
});

test('what ps says is read in the C locale and UTC, and what PowerShell says on Windows', () => {
  const ps = tableOfPs('  1     0 Ss   Wed Dec 30 09:05:07 2026\n 42     1 Z    Thu Jan  7 00:00:00 2027\nnonsense\n');
  assert.deepEqual([...ps], [[1, { ppid: 0, started: Date.UTC(2026, 11, 30, 9, 5, 7) / 1000, ended: false }], [42, { ppid: 1, started: Date.UTC(2027, 0, 7) / 1000, ended: true }]]);
  const win = tableOfWindows('4 0 \r\n52 4 2026-12-30T09:05:07.1234567Z\r\n');
  assert.deepEqual([...win], [[4, { ppid: 0, started: null, ended: false }], [52, { ppid: 4, started: Date.UTC(2026, 11, 30, 9, 5, 7) / 1000, ended: false }]]);
});

test('a run keeps the moment it was opened, to the second', (t) => {
  const { b, run } = opened(t);
  assert.ok(Math.abs(Date.parse(b.read(path.join(run, 'run.json')).opened) - Date.now()) < 60_000);
});

test('a program is the same one also when the system says its beginning a second apart, and another one otherwise', () => {
  const table = new Map([[2, { ppid: 1, started: 101, ended: false }], [3, { ppid: 1, started: 140, ended: false }], [4, { ppid: 1, started: 100, ended: true }]]);
  assert.deepEqual(stillThere([{ pid: 2, started: 100 }, { pid: 3, started: 100 }, { pid: 4, started: 100 }, { pid: 5, started: 100 }], table).map((m) => m.pid), [2]);
});

test('a run of an earlier version, which kept the minute alone, can be stopped too', async (t) => {
  const { b, run, pids } = opened(t), server = await program(t, WAIT), { opened: _, ...about } = b.read(path.join(run, 'run.json'));
  writeFileSync(path.join(run, 'run.json'), JSON.stringify(about));
  pids(server.pid);
  assert.match(await stop(b, run), new RegExp(`stopped: ${server.pid}\\b`));
  await server.ended;
});
