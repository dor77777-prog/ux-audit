#!/usr/bin/env node
// Every test of the package, in about two minutes: what opens no browser first, side by side; then the browsers, in parts that run at once.
// `npm test`, or by the names of files: node tests/all.mjs audit-map person
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PARTS = { 'person-browser.test.mjs': 5 };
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
  child.on('close', (code) => { process.stdout.write(`${part ? `${names[0]}, part ${part}\n` : ''}${said}`); done(code === 0); });
});

if (unknown.length) { console.error(`No such test: ${unknown.join(', ')}. There are: ${there.map(nameOf).join(', ')}`); process.exit(1); }
const quiet = files.filter((f) => !browser(f));
const fine = quiet.length ? [await run(quiet)] : [];
fine.push(...await Promise.all(files.filter(browser).flatMap((f) => (PARTS[f] ? Array.from({ length: PARTS[f] }, (_, i) => run([f], `${i + 1}/${PARTS[f]}`)) : [run([f])]))));
if (fine.includes(false)) { console.error('Some tests failed.'); process.exitCode = 1; }
