// On Windows the folder in which a browser worked cannot always go the moment the browser was told to close: something of it still stands in it.
// What the command was asked for is done by then, and stays done. Here a stand-in for the browser tool leaves such a folder behind.
import assert from 'node:assert/strict';
import { chmodSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { bench } from './audit-bench.mjs';

/* it opens nothing: it writes what it is asked to draw, answers with the title of the page, and at "close" leaves a folder that cannot be removed */
const TOOL = `#!/usr/bin/env node
const fs = require('node:fs'), args = process.argv.slice(2);
if (args.includes('--version')) console.log('0.0.1');
else if (args.includes('open')) fs.writeFileSync('address', args.at(-1));
else if (args.includes('run-code')) { for (const s of JSON.parse(/for \\(const s of (\\[.*\\])\\) \\{/.exec(fs.readFileSync('draw.js', 'utf8'))[1])) fs.writeFileSync(s.file, 'drawn'); }
else if (args.includes('eval')) fetch(fs.readFileSync('address', 'utf8')).then((r) => r.text()).then((t) => console.log(/<title>(.*?)</.exec(t)[1]));
else if (args.includes('close')) { fs.mkdirSync('held'); fs.writeFileSync('held/one', ''); fs.chmodSync('held', 0o500); fs.appendFileSync(process.env.TOOL_LOG, process.cwd() + '\\n'); }
`;

/* a folder that is closed for writing holds nobody on Windows, and nobody holds the first user of a computer */
const skip = process.platform === 'win32' || process.getuid?.() === 0;

function stage(t) {
  const b = bench(t), tool = path.join(b.root, 'playwright-cli'), log = path.join(b.root, 'closed');
  writeFileSync(tool, TOOL); chmodSync(tool, 0o700);
  Object.assign(b.env, { UX_AUDIT_PLAYWRIGHT_CLI: tool, TOOL_LOG: log, PATH: `${b.root}${path.delimiter}${process.env.PATH}` });
  const left = () => (existsSync(log) ? readFileSync(log, 'utf8').split('\n').filter(Boolean) : []);
  t.after(() => { for (const dir of left()) { chmodSync(path.join(dir, 'held'), 0o700); rmSync(dir, { recursive: true, force: true }); } });
  return { b, left };
}

test('a paper that was drawn is kept although the folder of the drawing cannot go yet', { skip }, (t) => {
  const { b, left } = stage(t), run = b.start();
  b.tool('paper', 'letter', '--as', 'png');
  assert.equal(left().length, 1, 'the folder was held');
  assert.equal(readFileSync(path.join(run, 'papers', 'letter-1.png'), 'utf8'), 'drawn');
});

test('doctor says that the browser opened although its folder cannot go yet', { skip }, (t) => {
  const { b, left } = stage(t);
  assert.match(b.raw('doctor').stdout, /a browser opened, showed a page and was closed/);
  assert.equal(left().length, 1, 'the folder was held');
});
