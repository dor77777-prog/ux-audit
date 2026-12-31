// The parts of the tester's hands that need no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scripts = fileURLToPath(new URL('../skills/ux-audit/scripts/', import.meta.url));
const lib = (name) => import(new URL(`../skills/ux-audit/scripts/lib/person/${name}.mjs`, import.meta.url));

test('a command line is read, and what is not a command is refused with words', async () => {
  const { parse, UsageError } = await lib('args');
  const open = parse(['open', 'anna', '--run', '/r', '--address', 'http://127.0.0.1:1/', '--device', 'phone', '--also', 'http://a.test', '--also', 'http://b.test', '--zoom', '200', '--dark']);
  assert.equal(open.member, 'anna');
  assert.deepEqual(open.also, ['http://a.test', 'http://b.test']);
  assert.equal(open.zoom, 200);
  assert.equal(open.dark, true);
  assert.equal(parse(['type', 'anna', '--not-a-flag']).text, '--not-a-flag');
  assert.deepEqual(parse(['press', 'anna', '--at', '10,20']).at, { x: 10, y: 20 });
  assert.equal(parse(['press', 'anna', 'Save', '--twice']).twice, true);
  assert.equal(parse(['key', 'anna', 'Tab', '4']).times, 4);
  assert.equal(parse(['press', 'anna', '--at', '1,2', '--twice']).twice, true);
  assert.deepEqual([parse(['type', 'anna', 'new', '--over']).text, parse(['type', 'anna', 'new', '--over']).over], ['new', true]);
  assert.deepEqual([parse(['type', 'anna', '--over']).text, parse(['type', 'anna', '--over']).over], ['--over', undefined]);
  for (const bad of [['goto', 'anna', 'http://x'], ['open', 'Anna'], ['open', '../x'], ['job', 'anna', 'A B'], ['wait', 'anna', '31'], ['press', 'anna'], ['key', 'anna', 'Tab', '11'], ['open', 'anna', '--device', 'watch']]) {
    assert.throws(() => parse(bad), UsageError, bad.join(' '));
  }
});

test('a password comes from the environment, or is made up by the tool for a person of the check: one of the two', async () => {
  const { parse, UsageError } = await lib('args');
  assert.equal(parse(['fill-secret', 'anna', '--from-env', 'PASS']).made, undefined);
  assert.equal(parse(['fill-secret', 'anna', '--made', 'owner']).made, 'owner');
  for (const bad of [['fill-secret', 'anna'], ['fill-secret', 'anna', '--made', 'owner', '--from-env', 'PASS'], ['fill-secret', 'anna', '--made', '../owner'], ['fill-secret', 'anna', '--made', 'Hunter2!x9']]) {
    assert.throws(() => parse(bad), (error) => error instanceof UsageError && !error.message.includes('Hunter2'), bad.join(' '));
  }
});

test('the password made up for a person of the check is the same whenever it is asked for, of nobody else, and good for the rules that products have', async (t) => {
  const { passwordOf } = await lib('passwords');
  const run = mkdtempSync(join(tmpdir(), 'ux run '));
  t.after(() => rmSync(run, { recursive: true, force: true }));
  const names = ['owner', 'worker', 'constructor', ...Array.from({ length: 300 }, (_, i) => `p${i}`)], all = names.map((name) => passwordOf(run, name));
  assert.deepEqual(names.map((name) => passwordOf(run, name)), all);
  assert.equal(new Set(all).size, names.length);
  for (const word of all) {
    assert.match(word, /^[A-Za-z][A-Za-z\d!]{15}$/);
    for (const kind of [/[a-z]/, /[A-Z]/, /\d/, /!/]) assert.match(word, kind);
    assert.doesNotMatch(word, /(.)\1|\d{3}|[lIO01o]/, 'nothing twice in a row, nothing that a hold could read as a number, and nothing that looks like another');
  }
  const file = join(run, 'passwords.json');
  if (process.platform !== 'win32') assert.equal(statSync(file).mode & 0o777, 0o600);
  assert.deepEqual(Object.keys(JSON.parse(readFileSync(file, 'utf8'))).sort(), [...names].sort());
});

test('two who ask at the same moment for the password of one person get the same', async (t) => {
  const run = mkdtempSync(join(tmpdir(), 'ux run '));
  t.after(() => rmSync(run, { recursive: true, force: true }));
  const url = new URL('../skills/ux-audit/scripts/lib/person/passwords.mjs', import.meta.url).href;
  const ask = (name) => new Promise((done, failed) => { execFile(process.execPath, ['--input-type=module', '-e', `import { passwordOf } from ${JSON.stringify(url)}; process.stdout.write(passwordOf(${JSON.stringify(run)}, '${name}'))`], (error, out) => (error ? failed(error) : done(out))); });
  const got = await Promise.all([1, 2, 3, 4, 5, 6].flatMap((n) => [ask('owner'), ask(`p${n}`)]));
  assert.equal(new Set(got.filter((_, i) => i % 2 === 0)).size, 1);
  assert.equal(new Set(got).size, 7);
});

test('every command of a member may say of which check they are, before what a person writes', async () => {
  const { parse, HANDS } = await lib('args');
  for (const command of Object.keys(HANDS).filter((c) => !['open', 'list', 'close'].includes(c))) assert.ok(HANDS[command].flags?.includes('run'), command);
  const typed = parse(['type', '--run', '/r', 'anna', '--run', '--over']);
  assert.deepEqual([typed.run, typed.member, typed.text, typed.over], ['/r', 'anna', '--run', true]);
  assert.equal(parse(['look', 'anna', '--run', '/r']).run, '/r');
});

test('two checks on one computer may have people of the same name: each is found from the folder it plays in, or by its run', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'ux person '));
  const before = process.env.UX_AUDIT_PERSON_HOME;
  process.env.UX_AUDIT_PERSON_HOME = join(dir, 'home');
  t.after(() => { if (before === undefined) delete process.env.UX_AUDIT_PERSON_HOME; else process.env.UX_AUDIT_PERSON_HOME = before; rmSync(dir, { recursive: true, force: true }); });
  const { whose, memberFile, members, writeJson } = await lib('store');
  const { UsageError } = await lib('args');
  const put = (member, run, from) => writeJson(memberFile(member, run), { member, run, from });
  const [one, two] = ['/runs/one', '/runs/two'].map((run) => resolve(run));
  assert.equal(whose('anna', { from: '/shop' }), null);
  put('anna', one, '/shop');
  assert.equal(whose('anna', { from: '/elsewhere' }).run, one, 'alone on the computer, they are found from any folder');
  put('anna', two, '/clinic');
  assert.equal(members().length, 2);
  assert.equal(whose('anna', { from: '/shop' }).run, one);
  assert.equal(whose('anna', { from: '/clinic' }).run, two);
  assert.equal(whose('anna', { from: '/clinic', run: '/runs/one' }).run, one);
  assert.equal(whose('anna', { from: '/clinic', run: '/runs/three' }), null);
  assert.throws(() => whose('anna', { from: '/elsewhere' }), (e) => e instanceof UsageError && /--run/.test(e.message) && e.message.includes(one) && e.message.includes(two));
});

test('on every system the browser tool is run by node with a list, never through a shell', async () => {
  const { commandFor } = await lib('tool');
  const hostile = 'a" & calc.exe & "%PATH% $(x) `y`';
  for (const platform of ['win32', 'darwin', 'linux']) {
    const c = commandFor({ platform, script: '/x y/playwright-cli.js', args: ['-s=a', 'dialog-accept', '--', hostile] });
    assert.equal(c.file, process.execPath);
    assert.equal(c.options.shell, false);
    assert.equal(c.args[0], '/x y/playwright-cli.js');
    assert.equal(c.args.at(-1), hostile);
  }
});

test('a shim of a package manager, which is no JavaScript, is run as it is and not by node', async () => {
  const { commandFor, isNodeScript } = await lib('tool');
  const dir = mkdtempSync(join(tmpdir(), 'ux shim '));
  writeFileSync(join(dir, 'shim'), '#!/bin/sh\nexec x "$@"\n');
  writeFileSync(join(dir, 'entry'), '#!/usr/bin/env node\n');
  assert.equal(isNodeScript(join(dir, 'shim')), false);
  assert.equal(isNodeScript(join(dir, 'entry')), true);
  assert.equal(isNodeScript(join(dir, 'x.js')), true);
  const c = commandFor({ platform: 'linux', script: join(dir, 'shim'), args: ['a b'] });
  assert.deepEqual([c.file, c.args, c.options.shell], [join(dir, 'shim'), ['a b'], false]);
  rmSync(dir, { recursive: true, force: true });
});

test('where only a .cmd is found, the shell gets nothing that a tester could have typed', async () => {
  const { commandFor } = await lib('tool');
  const ok = commandFor({ platform: 'win32', script: 'C:\\Tools\\playwright-cli.cmd', args: ['-s=ux-1-a', '--raw', 'run-code', '--filename=code-1.js'] });
  assert.equal(ok.options.shell, true);
  assert.equal(ok.file, '"C:\\Tools\\playwright-cli.cmd"');
  for (const bad of ['a b', 'x&y', 'x|y', '%PATH%', 'a"b', 'a^b', '(x)', '<', 'é']) {
    assert.throws(() => commandFor({ platform: 'win32', script: 'C:\\p.cmd', args: ['dialog-accept', bad] }), /shell/, bad);
  }
});

test('the folder that says who is in is this user alone, or it is refused', async () => {
  const { trusted } = await lib('store');
  const dir = mkdtempSync(join(tmpdir(), 'ux home '));
  if (process.platform !== 'win32') {
    chmodSync(dir, 0o777);
    trusted(dir);
    assert.equal(statSync(dir).mode & 0o777, 0o700);
    assert.throws(() => trusted(dir, process.getuid() + 1), /another user/);
    symlinkSync(dir, join(dir, 'link'));
    assert.throws(() => trusted(join(dir, 'link')), /link/);
  }
  rmSync(dir, { recursive: true, force: true });
});

test('words are found whole, in Hebrew too, and only where every letter is seen', async () => {
  const { findWords } = await lib('words');
  const group = (text, x, seen = true) => ({ text, boxes: [...text].map((_, i) => (seen ? [x + i * 10, 0, 10, 20] : null)) });
  assert.equal(findWords([group('Save now', 0)], 'save').length, 1);
  assert.equal(findWords([group('Saved', 0)], 'save').length, 0);
  assert.equal(findWords([group('שמור', 0), group('שמור', 200)], 'שמור').length, 2);
  assert.equal(findWords([group('Hidden', 0, false)], 'hidden').length, 0);
});

test('a row of pictures is made without any program', async () => {
  const { encode, decode, row } = await lib('png');
  const flat = (w, h, v) => ({ width: w, height: h, data: Buffer.alloc(w * h * 4, v) });
  const out = decode(encode(row([decode(encode(flat(40, 800, 10))), decode(encode(flat(80, 400, 200)))], 400)));
  assert.equal(out.height, 400);
  assert.equal(out.width, 20 + 12 + 80);
  assert.equal(out.data[0], 10);
  assert.equal(out.data[(20 + 12) * 4], 200);
});

test('the guard of a tester lets the tester commands and pictures through, and nothing else', async () => {
  const { decide } = await lib('guard');
  const run = mkdtempSync(join(tmpdir(), 'ux run '));
  mkdirSync(join(run, 'shots'));
  mkdirSync(join(run, 'results'));
  writeFileSync(join(run, 'shots', 'a-001.png'), 'x');
  writeFileSync(join(run, 'plan.md'), 'x');
  const person = join(scripts, 'person.mjs');
  const bash = (command, more) => decide({ tool_name: 'Bash', tool_input: { command, ...more } }, { runs: [run] });
  const read = (file_path) => decide({ tool_name: 'Read', tool_input: { file_path } }, { runs: [run] });
  assert.equal(bash(`node "${person}" press anna "Send the order"`), null);
  assert.equal(bash(`node "${person}" type anna 'a & b; $(c)'`), null);
  /* whoever plays types the password that was made up for them, and never one from the environment */
  assert.equal(bash(`node "${person}" fill-secret anna --made owner`), null);
  assert.equal(bash(`node "${person}" fill-secret anna --made owner --pad`), null);
  for (const bad of ['fill-secret anna --from-env X --pad', 'fill-secret anna --made owner --pad X', 'fill-secret anna --made --pad', 'fill-secret anna --made owner --from-env X', 'fill-secret anna', 'fill-secret --from-env --made anna', 'state anna --made owner']) assert.notEqual(bash(`node "${person}" ${bad}`), null, bad);
  for (const bad of [`node "${person}" record anna`, `node "${person}" open anna`, `node "${person}" state anna --save x`, `node "${person}" fill-secret anna --from-env X`,
    `node "${person}" look anna; cat x`, `node "${person}" type anna "$(cat x)"`, `node "${person}" look anna > f`, 'playwright-cli -s=a snapshot', 'cat plan.md', `node /tmp/person.mjs look anna`, `node -e 1 "${person}" look anna`]) {
    assert.notEqual(bash(bad), null, bad);
  }
  assert.notEqual(bash(`node "${person}" look anna`, { run_in_background: true }), null);
  assert.equal(read(join(run, 'shots', 'a-001.png')), null);
  assert.notEqual(read(join(run, 'plan.md')), null);
  assert.notEqual(read(join(run, 'shots', '..', 'plan.md')), null);
  assert.equal(decide({ tool_name: 'Write', tool_input: { file_path: join(run, 'results', 'A.json') } }, { runs: [run] }), null);
  assert.notEqual(decide({ tool_name: 'Write', tool_input: { file_path: join(run, 'shots', 'a.png') } }, { runs: [run] }), null);
  assert.notEqual(decide({ tool_name: 'Grep', tool_input: {} }, { runs: [run] }), null);
  /* as a hook: exit 2 refuses, also when what comes in is not understood */
  assert.throws(() => execFileSync(process.execPath, [join(scripts, 'lib', 'person', 'guard.mjs')], { input: 'not json', stdio: ['pipe', 'pipe', 'pipe'] }), (e) => e.status === 2);
  rmSync(run, { recursive: true, force: true });
});

test('fill-secret --pad: a code from the environment or one that was made up, and the tester may press only the made one', async () => {
  const { parse } = await lib('args');
  assert.equal(parse(['fill-secret', 'anna', '--from-env', 'PIN', '--pad']).pad, true);
  assert.equal(parse(['fill-secret', 'anna', '--pad', '--made', 'owner']).pad, true);
});

test('a short secret is hidden as a word of its own, and a long one wherever it stands', async () => {
  const { hideSecret } = await lib('page');
  assert.equal(hideSecret('table 12, total 120, /pin/12', '12'), 'table [hidden], total 120, /pin/[hidden]');
  assert.equal(hideSecret('x2580y and 2580', '2580'), 'x[hidden]y and [hidden]');
  /* one sign cannot be hidden without saying which it is */
  assert.equal(hideSecret('page 4 of 7', '4'), 'page 4 of 7');
});
