#!/usr/bin/env node
// Every test of the package: what opens no browser first, side by side; then the browsers, in parts, a few at a time. A quarter of an hour and more.
// `npm test`, or by the names of files: node tests/all.mjs audit-map person
// As many browsers at once as the computer can carry (UX_TEST_AT_ONCE says another number): thirty on a small one make each other wait until they fall.
// A file that does not end in 25 minutes is stopped and fails (UX_TEST_MINUTES says another number).
import { spawn, spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PARTS = { 'person-browser.test.mjs': 5, 'real-browser.test.mjs': 8, 'real-ways-browser.test.mjs': 5, 'space-browser.test.mjs': 5, 'space-switch-browser.test.mjs': 6, 'space-moved-browser.test.mjs': 6, 'guard-living-browser.test.mjs': 4, 'sift-browser.test.mjs': 7, 'probe-browser.test.mjs': 5, 'acts-browser.test.mjs': 3, 'drive-browser.test.mjs': 26, 'meet-browser.test.mjs': 10 };
/* what takes longest begins first, so that nothing long is left alone at the end */
const LONG = ['guard-round-browser.test.mjs', 'guard-living-browser.test.mjs', 'guard-browser.test.mjs', 'quick-look-browser.test.mjs'];
const AT_ONCE = Math.max(1, Number(process.env.UX_TEST_AT_ONCE) || Math.max(3, Math.min(8, availableParallelism())));
/* a file that never ends would keep all that the others said to itself: it is stopped, and what it said is shown */
const MINUTES = Number(process.env.UX_TEST_MINUTES) || 25;
const here = path.dirname(fileURLToPath(import.meta.url));
const asked = process.argv.slice(2);
const there = readdirSync(here).filter((f) => f.endsWith('.test.mjs')), nameOf = (f) => f.slice(0, -'.test.mjs'.length);
const files = there.filter((f) => !asked.length || asked.includes(nameOf(f)));
const unknown = asked.filter((name) => !there.map(nameOf).includes(name));
const browser = (f) => f.endsWith('-browser.test.mjs');

/** One process of the test runner. What it said is shown whole when it ends, so that two do not mix. */
const run = (names, part) => new Promise((done) => {
  const env = { ...process.env, ...(part ? { UX_TEST_PART: part } : {}) };
  delete env.NODE_TEST_CONTEXT;
  let said = '';
  const child = spawn(process.execPath, ['--test', ...names.map((f) => path.join(here, f))], { cwd: path.dirname(here), env });
  for (const stream of [child.stdout, child.stderr]) stream.setEncoding('utf8').on('data', (text) => { said += text; });
  let late = false;
  const tell = (fine) => { clearTimeout(limit); process.stdout.write(`${part ? `${names[0]}, part ${part}\n` : ''}${said}${late ? `${names.length > 1 ? 'The tests that open no browser' : names[0]} did not end in ${MINUTES} minutes, and was stopped.\n` : ''}`); done(fine); };
  const limit = setTimeout(() => {
    late = true;
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true }); else child.kill('SIGTERM');
    // a browser that was left open may hold its pipes
    setTimeout(() => { for (const stream of [child.stdout, child.stderr]) stream.destroy(); }, 5000).unref();
  }, MINUTES * 60_000);
  child.on('close', (code) => tell(code === 0 && !late));
});

if (unknown.length) { console.error(`No such test: ${unknown.join(', ')}. There are: ${there.map(nameOf).join(', ')}`); process.exit(1); }
const quiet = files.filter((f) => !browser(f));
const fine = quiet.length ? [await run(quiet)] : [];
const rank = (f) => (LONG.indexOf(f) + 1) || LONG.length + 1;
const jobs = files.filter(browser).sort((a, b) => rank(a) - rank(b)).flatMap((f) => (PARTS[f] ? Array.from({ length: PARTS[f] }, (_, i) => [[f], `${i + 1}/${PARTS[f]}`]) : [[[f]]]));
await Promise.all(Array.from({ length: AT_ONCE }, async () => { while (jobs.length) fine.push(await run(...jobs.shift())); }));
if (fine.includes(false)) { console.error('Some tests failed.'); process.exitCode = 1; }
