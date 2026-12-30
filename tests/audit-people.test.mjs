// The register of the test people, and `doctor`.
import assert from 'node:assert/strict';
import { chmodSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { bench } from './audit-bench.mjs';

const noa = ['people', 'add', 'נועה', '--role', 'טבחית', '--via', 'הקישור שבקובץ outbox, ואז קוד מהיומן של השרת', '--remove', 'מסך הצוות, הסרה', '--made', 'מסך ההזמנה'];

test('a test person is written, listed, found by the next run, and gone when removed', (t) => {
  const b = bench(t);
  assert.match(b.tool(...noa), /T1 נועה · טבחית/);
  assert.match(b.tool('people', 'add', 'Dan', '--role', 'driver', '--via', 'seed', '--remove', 'npm run reset'), /T2 Dan/);
  let all = JSON.parse(b.tool('people', 'list', '--json'));
  assert.deepEqual(all.map((p) => [p.id, p.name, p.role]), [['T1', 'נועה', 'טבחית'], ['T2', 'Dan', 'driver']]);
  assert.match(all[0].made, /^מסך ההזמנה \(\d{4}-\d\d-\d\d\)$/);
  b.tool('people', 'gone', 'נועה');
  assert.doesNotMatch(b.tool('people', 'list'), /נועה/);
  assert.match(b.tool('people', 'list', '--all'), /נועה[^]*removed/);
  b.tool('people', 'gone', 'T2');
  assert.match(b.tool('people', 'list'), /no test people/);
  assert.match(b.refused('people', 'gone', 'T2'), /T2/);
  assert.match(b.tool(...noa), /T3/, 'a number is not given twice');
});

test('the same name twice is refused, and what is missing is asked for', (t) => {
  const b = bench(t);
  b.tool(...noa);
  assert.match(b.refused(...noa), /in the list already/);
  assert.match(b.refused('people', 'add', 'Dan', '--role', 'driver'), /--via/);
  assert.match(b.refused('people'), /add, list, gone/);
});

test('a password, a code or a key is refused, and is not repeated in the refusal', (t) => {
  const b = bench(t);
  for (const via of ['password: opensesame', 'הסיסמה היא Zq81kfa', 'קוד 482913', 'https://noa:zebra77@trial.example.com', `token=${'ab12CD'.repeat(6)}`]) {
    const said = b.refused('people', 'add', 'Dan', '--role', 'driver', '--via', via, '--remove', 'x');
    assert.match(said, /--via: this looks like a password/, via);
    for (const word of ['opensesame', 'Zq81kfa', '482913', 'zebra77', 'ab12CD']) assert.ok(!said.includes(word));
  }
  for (const [i, via] of ['the password stands in .env.local', 'the code arrives in the folder outbox', 'סיסמה: בקובץ ההגדרות המקומי', 'הטלפון 050-0000101, והקוד מופיע ביומן השרת', 'sign-in page, mail noa+cook@example.com'].entries()) b.tool('people', 'add', `Person ${i}`, '--role', 'driver', '--via', via, '--remove', 'x');
});

test('the register is readable by this user alone', { skip: process.platform === 'win32' && 'Windows has no such mode' }, (t) => {
  const b = bench(t), file = path.join(b.projectHome(), 'people.json');
  b.tool(...noa);
  assert.equal(statSync(file).mode & 0o777, 0o600);
  chmodSync(file, 0o644);
  b.tool('people', 'gone', 'T1');
  assert.equal(statSync(file).mode & 0o777, 0o600);
});

// ---- doctor, with a browser tool of our own in place of the real one

const windows = process.platform === 'win32' && 'the stand-in is a script for a shell of Unix';
function withTool(b, body) {
  const bin = path.join(b.root, 'bin');
  mkdirSync(bin, { recursive: true });
  if (body) {
    writeFileSync(path.join(bin, 'playwright-cli'), `#!${process.execPath}\nconst words = process.argv.slice(2), fs = require('fs');\nfs.appendFileSync(${JSON.stringify(path.join(b.root, 'calls'))}, words.join(' ') + '\\n');\n${body}`);
    chmodSync(path.join(bin, 'playwright-cli'), 0o755);
  }
  return { env: { PATH: `${bin}${path.delimiter}/usr/bin${path.delimiter}/bin` } };
}
const GOOD = `const at = words.find((w) => /^http/.test(w));
if (words.includes('--version')) console.log('0.1.99');
else if (at) fetch(at).then((r) => r.text()).then((t) => fs.writeFileSync(${'__STATE__'}, t));
else if (words.includes('eval')) console.log(JSON.stringify(/<title>([^<]*)/.exec(fs.readFileSync(${'__STATE__'}, 'utf8'))[1]));`;

test('a computer that has everything is told so, line by line, and the browser is closed again', { skip: windows }, (t) => {
  const b = bench(t), at = withTool(b, GOOD.replaceAll('__STATE__', JSON.stringify(path.join(b.root, 'state'))));
  const said = JSON.parse(b.tool('doctor', '--json', at));
  assert.deepEqual(said.lines.map((l) => [l.what, l.ok]).filter(([w]) => w !== 'pictures'), [['node', true], ['tool', true], ['browser', true], ['home', true]]);
  assert.equal(said.ok, true);
  const calls = readFileSync(path.join(b.root, 'calls'), 'utf8').trim().split('\n');
  const session = /-s=(\S+)/.exec(calls.find((c) => c.includes('open')))[1];
  assert.match(calls[calls.length - 1], new RegExp(`-s=${session} close`));
  assert.ok(!calls.some((c) => /close-all|kill-all|delete/.test(c)));
});

test('the browser that is tried is the one that the testers use: the Chromium that was downloaded, and not a Chrome that may not be there', { skip: windows }, (t) => {
  const b = bench(t), shell = path.join(b.root, 'browsers', 'chromium_headless_shell-1200', 'mac', 'chrome-headless-shell');
  b.files({ 'chromium_headless_shell-1200/mac/chrome-headless-shell': 'x' }, path.join(b.root, 'browsers'));
  const at = withTool(b, `if (words.includes('open')) fs.writeFileSync(${JSON.stringify(path.join(b.root, 'config'))}, fs.readFileSync(words.find((w) => w.startsWith('--config=')).slice(9)));\n${GOOD.replaceAll('__STATE__', JSON.stringify(path.join(b.root, 'state')))}`);
  at.env.PLAYWRIGHT_BROWSERS_PATH = path.join(b.root, 'browsers');
  assert.equal(JSON.parse(b.tool('doctor', '--json', at)).ok, true);
  const { browser } = JSON.parse(readFileSync(path.join(b.root, 'config'), 'utf8'));
  assert.equal(browser.browserName, 'chromium');
  assert.equal(browser.launchOptions.executablePath, shell);
});

test('a browser tool that is missing is one line to install, and nothing is installed', { skip: windows }, (t) => {
  const b = bench(t), r = b.raw('doctor', '--language', 'en', withTool(b, null));
  assert.equal(r.status, 1);
  assert.match(r.stdout, /npm install -g @playwright\/cli/);
});

test('a tool whose browser does not open says what to do, and the tool is not called fine', { skip: windows }, (t) => {
  const b = bench(t), at = withTool(b, "if (words.includes('--version')) console.log('0.1.99'); else { console.error('Chromium distribution is not found'); process.exit(1); }");
  const r = b.raw('doctor', '--language', 'en', at);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /playwright-cli install-browser chromium/);
  assert.match(b.tool('doctor', '--no-browser', '--language', 'he', at), /לא נבדק/);
});

test('an older copy that stands beside the plugin under the same name is said, with the line that moves it aside; and one of the two alone is not', { skip: windows }, (t) => {
  const b = bench(t), at = withTool(b, GOOD), own = path.join(b.root, 'config of claude'), told = () => JSON.parse(b.tool('doctor', '--no-browser', '--json', '--language', 'en', at));
  at.env.CLAUDE_CONFIG_DIR = own;
  b.files({ 'skills/ux-audit/SKILL.md': '---\nname: ux-audit\n---\n' }, own);
  assert.ok(!told().lines.some((l) => l.what === 'copy'), 'a copy alone is the package itself');
  b.files({ 'plugins/installed_plugins.json': JSON.stringify({ version: 2, plugins: { 'ux-audit@ux-audit': [{ version: '3.1.1' }] } }) }, own);
  const said = told(), line = said.lines.find((l) => l.what === 'copy');
  assert.equal(line.ok, null, 'something to know, and the check may go on');
  assert.ok(line.says.includes(path.join(own, 'skills', 'ux-audit')) && line.says.includes('npx --yes github:dor77777-prog/ux-audit'), line.says);
  assert.equal(said.ok, true);
});

test('a home that cannot be written is said', { skip: windows || process.getuid?.() === 0 }, (t) => {
  const b = bench(t);
  mkdirSync(b.home);
  chmodSync(b.home, 0o500);
  const r = b.raw('doctor', '--no-browser', '--language', 'en', withTool(b, GOOD));
  chmodSync(b.home, 0o700);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /home --set/);
});
