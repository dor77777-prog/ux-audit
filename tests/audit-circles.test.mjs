// Whole circles and their papers: what the map proposes, the few circles, what the check asks for, and the report.
import assert from 'node:assert/strict';
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { ACTS } from '../skills/ux-audit/scripts/lib/rules.mjs';
import { audit, bench, finding, scenario } from './audit-bench.mjs';
import { large } from './sample/make/large.mjs';
import { choose } from '../skills/ux-audit/scripts/lib/circles.mjs';

// ---- E1: the papers of the map

const CLINIC = {
  'package.json': { scripts: { start: 'node server.js' } },
  'public/index.html': '<script src="/app.js"></script>',
  'public/app.js': "if (location.hash === '#/intake') import('./intake.js');\nif (location.hash === '#/visits') import('./visits.js');\nif (location.hash === '#/menu') import('./menu.js');\n",
  'public/intake.js': "export const form = `<input type=\"file\" name=\"referral\">`;\n// the signature of the patient\nexport const pad = `<canvas id=\"sig\"></canvas>`;\nexport const save = () => fetch('/api/intake');\n",
  'public/visits.js': "export const summary = (id) => fetch(`/api/visits/${id}/summary`);\n",
  'public/menu.js': "export const show = () => fetch('/api/menu');\n",
  'server.js': "createServer((req, res) => {\n  if (match(url, '/api/visits/:id/summary')) {\n    res.setHeader('Content-Type', 'application/pdf');\n    return send(res, pdf);\n  }\n  if (url === '/api/menu') {\n    return send(res, []);\n  }\n});\n",
};

/** A project with its map, and a way to write into the map what somebody who looked would write. */
function mapped(t, files = CLINIC) {
  const b = bench(t);
  b.files(files);
  b.said = b.tool('map');
  b.map = (more) => {
    const file = path.join(b.projectHome(), 'map.json'), map = b.read(file);
    for (const [name, part] of Object.entries(more)) map.parts[name] = { ...map.parts[name], ...part };
    writeFileSync(file, JSON.stringify(map));
  };
  return b;
}
const seems = (said) => said.split('\n').filter((l) => / seems to /.test(l)).map((l) => l.trim()).sort();

test('the map says which parts seem to take a file, to be signed and to make a file, and where it stands', (t) => {
  assert.deepEqual(seems(mapped(t).said), [
    'intake: seems to be signed (public/intake.js:2)',
    'intake: seems to take a file (public/intake.js:1)',
    'visits: seems to make a file or to print (server.js:3)',
  ]);
});

test('a print and a library of PDF are seen, and a field that only accepts a PDF makes nothing', (t) => {
  const said = mapped(t, { 'receipt.html': '<button onclick="window.print()">Print</button>', 'orders.html': '<input type="file" accept="application/pdf">', 'report.html': '<script src="r.js"></script>', 'r.js': "import { jsPDF } from 'jspdf';\n" }).said;
  assert.deepEqual(seems(said), ['orders: seems to take a file (orders.html:1)', 'receipt: seems to make a file or to print (receipt.html:1)', 'report: seems to make a file or to print (r.js:1)']);
});

test('a part of which somebody wrote what it has, also nothing, is not proposed again', (t) => {
  const b = mapped(t);
  b.map({ intake: { papers: { consent: { says: 'Consent', is: ['sign'] } } }, visits: { papers: {} } });
  assert.deepEqual(seems(b.tool('map')), []);
});

test('a project with nothing of the kind hears nothing of papers', (t) => {
  const said = mapped(t, { 'menu.html': '<a href="/menu.html">Menu</a>' }).said;
  assert.doesNotMatch(said, /seems|papers/);
});

// ---- E2: the fewest circles

const vary = (spec) => Object.fromEntries(Object.entries(spec).map(([name, values]) => [name, { says: name, values: Object.fromEntries(values.map((v) => [v, v])), from: 'docs/PAYING.md, line 1' }]));
/** Every pair and every value that stands in the circles, told by another way than the code tells it. */
function pairsIn(circles) {
  const out = new Set();
  for (const c of circles) {
    const all = Object.entries(c.with);
    for (const [a, x] of all) {
      out.add(`${a}=${x}`);
      for (const [b, y] of all) if (a !== b) out.add(`${a}=${x}&${b}=${y}`);
    }
  }
  return out;
}
const everyPair = (names) => names.flatMap((a, i) => names.slice(i + 1).map((b) => [a, b]));

test('three things of two values, each pair together: four circles, which is the fewest there can be', () => {
  const said = choose({ vary: vary({ a: ['1', '2'], b: ['1', '2'], c: ['1', '2'] }), together: everyPair(['a', 'b', 'c']), never: [] });
  assert.equal(said.circles.length, 4);
  assert.equal(pairsIn(said.circles).size, 6 + 3 * 4 * 2);
  assert.deepEqual(said.left, []);
});

test('a pair of 3 and 2, and a thing of four values that goes with nobody: six circles', () => {
  const said = choose({ vary: vary({ payer: ['self', 'fund', 'firm'], kind: ['repair', 'check'], hours: ['a', 'b', 'c', 'd'] }), together: [['payer', 'kind']], never: [] });
  assert.equal(said.circles.length, 6);
  const has = pairsIn(said.circles);
  for (const p of ['self', 'fund', 'firm']) for (const k of ['repair', 'check']) assert.ok(has.has(`payer=${p}&kind=${k}`), `${p} ${k}`);
  for (const h of ['a', 'b', 'c', 'd']) assert.ok(has.has(`hours=${h}`), h);
});

/* the time of the processor and not of the clock: on a full computer the clock says how busy the others are. Trying everything would take hours, so five seconds tell the two apart */
test('six things of four values, every pair: all of them met, fast', () => {
  const names = ['a', 'b', 'c', 'd', 'e', 'f'], values = ['1', '2', '3', '4'];
  const input = { vary: vary(Object.fromEntries(names.map((n) => [n, values]))), together: everyPair(names), never: [] };
  const began = process.cpuUsage(), said = choose(input), used = process.cpuUsage(began), took = (used.user + used.system) / 1000;
  assert.ok(took < 5000, `${took} ms`);
  const has = pairsIn(said.circles);
  for (const [a, b] of everyPair(names)) for (const x of values) for (const y of values) assert.ok(has.has(`${a}=${x}&${b}=${y}`), `${a}=${x} ${b}=${y}`);
  assert.ok(said.circles.length >= 16 && said.circles.length <= 30, `${said.circles.length}`);
});

test('the same input gives the same circles, in whatever order it was written', () => {
  const one = { vary: vary({ payer: ['self', 'fund'], kind: ['x', 'y', 'z'], who: ['1', '2', '3'] }), together: [['payer', 'kind'], ['kind', 'who']], never: [{ payer: 'fund', kind: 'z', why: 'w', from: 'f' }] };
  const turned = {
    never: [{ from: 'f', why: 'w', kind: 'z', payer: 'fund' }], together: [['who', 'kind'], ['kind', 'payer']],
    vary: Object.fromEntries(Object.entries(one.vary).reverse().map(([n, v]) => [n, { ...v, values: Object.fromEntries(Object.entries(v.values).reverse()) }])),
  };
  assert.deepEqual(choose(one), choose(turned));
  assert.deepEqual(choose(one), choose(one));
  assert.deepEqual(choose(one).circles.map((c) => c.id), choose(one).circles.map((_, i) => `C${i + 1}`));
});

test('what cannot be together is in no circle, also where the pair is of nobody; and what cannot be at all is said', () => {
  const said = choose({ vary: vary({ payer: ['self', 'fund'], kind: ['walk-in', 'booked'], extra: ['yes', 'no'] }), together: [['payer', 'kind']], never: [{ payer: 'fund', extra: 'yes', why: 'no extra for a fund', from: 'f' }, { kind: 'walk-in', extra: 'no', why: 'x', from: 'f' }] });
  for (const c of said.circles) assert.ok(!(c.with.payer === 'fund' && c.with.extra === 'yes') && !(c.with.kind === 'walk-in' && c.with.extra === 'no'), JSON.stringify(c.with));
  // fund and walk-in: extra can be neither yes nor no
  assert.deepEqual(said.left.map((l) => l.what), [{ kind: 'walk-in', payer: 'fund' }]);
  const none = choose({ vary: vary({ a: ['1', '2'], b: ['1'] }), together: [], never: [{ a: '2', b: '1', why: 'w', from: 'f' }] });
  assert.deepEqual([none.circles.map((c) => c.with), none.left.map((l) => l.what)], [[{ a: '1', b: '1' }], [{ a: '2' }]]);
});

test('circles that are there keep their names and what they are, and only what is missing is added', () => {
  const before = choose({ vary: vary({ payer: ['self', 'fund'], kind: ['x'] }), together: [], never: [] });
  const said = choose({ vary: vary({ payer: ['self', 'fund', 'firm'], kind: ['x'] }), together: [], never: [] }, before.circles.map((c) => ({ ...c, expected: 'e' })));
  assert.deepEqual(said.circles.slice(0, 2).map((c) => [c.id, c.expected]), [['C1', 'e'], ['C2', 'e']]);
  assert.deepEqual([said.circles.length, said.circles[2].id, said.circles[2].with.payer], [3, 'C3', 'firm']);
});

// ---- E2: T circles

const TABLE = () => ({
  vary: {
    payer: { says: 'Who pays', values: { self: 'The customer', fund: 'A fund' }, from: 'docs/PAYING.md, line 1' },
    kind: { says: 'What kind of visit', values: { booked: 'Booked ahead', 'walk-in': 'Off the street' }, from: 'docs/PAYING.md:1' },
  },
  together: [['payer', 'kind']],
  never: [{ payer: 'fund', kind: 'walk-in', why: 'a fund asks for a booking', from: 'docs/PAYING.md' }],
});

/** A run with a circles.json, and what stands in it now. */
function circled(t, table = TABLE(), files = { 'docs/PAYING.md': 'A fund pays only for what was booked.' }) {
  const b = bench(t);
  b.files(files);
  b.at = b.start('full');
  b.files({ 'circles.json': table }, b.at);
  b.circles = () => b.read(path.join(b.at, 'circles.json'));
  return b;
}
/** Somebody of the run did a job, at this hour. */
const played = (b, member, at = new Date().toISOString()) => b.files({ [`people/${member}/record.json`]: { member, run: b.at, sessions: [], between: [], jobs: [{ name: 'job', startedAt: at, entries: [] }] } }, b.at);
const scenarios = (b, rows, more = {}) => {
  const file = path.join(b.at, 'audit.json');
  writeFileSync(file, JSON.stringify({ ...b.read(file), scenarios: rows, ...more }));
};

test('T circles chooses, names them, keeps them, and says which pair has none and why', (t) => {
  const b = circled(t), said = b.tool('circles', b.at);
  assert.match(said, /^3 circles/);
  assert.match(said, /C1 {2}Who pays: A fund · What kind of visit: Booked ahead/);
  assert.match(said, /payer=fund \+ kind=walk-in: a fund asks for a booking/);
  assert.match(said, /7 of the 8 values and pairs/);
  assert.deepEqual(b.circles().circles.map((c) => c.id), ['C1', 'C2', 'C3']);
  assert.deepEqual(b.circles().circles[0], { id: 'C1', with: { kind: 'booked', payer: 'fund' }, expected: '' });
  const first = readFileSync(path.join(b.at, 'circles.json'), 'utf8');
  b.tool('circles', b.at);
  assert.equal(readFileSync(path.join(b.at, 'circles.json'), 'utf8'), first);
});

test('a file that is not there, and a table that is not one, are refused by their names', (t) => {
  const table = TABLE();
  table.vary.payer.from = 'docs/GONE.md, line 3';
  table.vary.kind.values = {};
  table.together.push(['payer', 'weight']);
  table.never.push({ payer: 'nobody', why: '', from: 'docs/PAYING.md' });
  const b = circled(t, table), said = b.refused('circles', b.at);
  for (const part of [/vary\.payer\.from: docs\/GONE\.md, line 3/, /vary\.kind\.values/, /together\[1\]/, /never\[1\]\.payer/, /never\[1\]\.why/]) assert.match(said, part);
  assert.equal(b.circles().circles, undefined, 'nothing is written');
  const none = bench(t);
  const run = none.start('full');
  assert.match(none.refused('circles', run), /circles\.json[^]*"vary"/);
});

test('a name with spaces and in Hebrew of a file in "from" is found, with a line after it', (t) => {
  const table = TABLE();
  table.vary.payer.from = 'מסמכים/כללי תשלום.md, שורה 4';
  table.vary.kind.from = 'docs/PAYING.md, lines 3-9';
  const b = circled(t, table, { 'docs/PAYING.md': 'x', 'מסמכים/כללי תשלום.md': 'x' });
  assert.match(b.tool('circles', b.at), /^3 circles/);
});

test('above twelve circles it says so, with how many the values alone need', (t) => {
  const values = Object.fromEntries(['a', 'b', 'c', 'd'].map((v) => [v, v]));
  const table = { vary: Object.fromEntries(['one', 'two', 'six'].map((n) => [n, { says: n, values, from: 'docs/PAYING.md' }])), together: [['one', 'two'], ['one', 'six'], ['two', 'six']] };
  const b = circled(t, table), said = b.tool('circles', b.at);
  assert.match(said, /more than 12[^]*values alone need 4/i);
  assert.match(said, /64/);
});

test('what is expected is written with its hour and a mark of the text, and refused where it cannot be', (t) => {
  const b = circled(t);
  b.tool('circles', b.at, '--expect', 'C1', 'The fund approves; the bill is made. docs/PAYING.md, line 1');
  const [c] = b.circles().circles;
  assert.equal(c.expected, 'The fund approves; the bill is made. docs/PAYING.md, line 1');
  assert.ok(Date.parse(c.at) > Date.now() - 60_000);
  assert.match(c.mark, /^[0-9a-f]{64}$/);
  assert.match(b.refused('circles', b.at, '--expect', 'C9', 'x'), /C9[^]*C1, C2, C3/);
  assert.match(b.refused('circles', b.at, '--expect', 'C1'), /--expect C1 "/);
  assert.match(b.refused('circles', b.at, 'words alone'), /--expect/);
  assert.match(b.refused('circles', '--expect', 'C1', 'x'), /holds no audit\.json|needs RUN/);
  // the table changes: what was expected stays with its circle, and the rest is chosen again
  const table = b.circles();
  table.vary.payer.values.firm = 'A firm';
  b.files({ 'circles.json': table }, b.at);
  assert.match(b.tool('circles', b.at), /^5 circles/);
  assert.equal(b.circles().circles.find((x) => x.id === 'C1').expected, c.expected);
});

const WRITTEN = 'The fund approves. docs/PAYING.md, line 1';
const fileOfCircles = (b) => readFileSync(path.join(b.at, 'circles.json'), 'utf8');
/** `--expect` that has to be refused with exit 1, and leaves circles.json as it was. */
function kept(b, id, words) {
  const before = fileOfCircles(b), r = b.raw('circles', b.at, '--expect', id, words);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.equal(fileOfCircles(b), before);
  return r.stdout + r.stderr;
}

test('before anybody plays a second --expect replaces the first; once a member of the circle began it is refused and the old words stay', (t) => {
  const b = circled(t);
  b.tool('circles', b.at, '--expect', 'C1', 'first');
  b.tool('circles', b.at, '--expect', 'C1', WRITTEN);
  assert.equal(b.circles().circles[0].expected, WRITTEN);
  scenarios(b, [{ id: 'S1', circle: 'C1' }, { id: 'S2', circle: 'C2' }]);
  // somebody of another circle began, and this circle has members of its own
  played(b, 's2');
  b.tool('circles', b.at, '--expect', 'C1', WRITTEN);
  played(b, 's1');
  const said = kept(b, 'C1', 'it came out otherwise');
  assert.match(said, /C1[^]*not changed[^]*what came out otherwise is a finding/);
  assert.match(kept(b, 'C1', WRITTEN), /not changed/);
});

test('where audit.json names nobody of a circle, the first job of anybody locks what was written', (t) => {
  const b = circled(t);
  b.tool('circles', b.at, '--expect', 'C1', WRITTEN);
  played(b, 's7');
  assert.match(kept(b, 'C1', 'another'), /what came out otherwise is a finding/);
});

test('a first --expect that comes late is written with its true hour and marked late; the check accepts it and the page says so', (t) => {
  const b = checkedRun(t, { expect: false, began: -60_000 });
  const said = b.tool('circles', b.at, '--expect', 'C1', 'הקופה מאשרת');
  assert.match(said, /C1 [^\n]*expected written LATE, after people had begun; /);
  const [c] = b.read(path.join(b.at, 'circles.json')).circles;
  assert.equal(c.late, true);
  assert.ok(Date.parse(c.at) > Date.now() - 60_000);
  assert.match(check(b), /^ok/);
  assert.match(textOf(partOf(reported(b), 'circles')), /הציפייה נכתבה אחרי שהבדיקה כבר התחילה/);
  assert.match(kept(b, 'C1', 'אחר'), /finding/);
});

test('one that was written late by nobody saying so becomes clean by the same words alone, which mark it late; no hour changes', (t) => {
  const b = checkedRun(t, { began: -60_000 }), before = b.read(path.join(b.at, 'circles.json')).circles[0];
  assert.match(refused(b), /C1: what was expected was written after its first job began[^\n]*--expect C1[^\n]*same words/);
  kept(b, 'C1', 'אחר');
  b.tool('circles', b.at, '--expect', 'C1', before.expected);
  assert.deepEqual(b.read(path.join(b.at, 'circles.json')).circles[0], { ...before, late: true });
  assert.match(check(b), /^ok/);
});

test('words that a hand put into circles.json were never written by the tool: after people began, --expect writes them late', (t) => {
  const b = circled(t);
  b.tool('circles', b.at);
  const table = b.circles();
  table.circles[0].expected = 'put here by hand';
  b.files({ 'circles.json': table }, b.at);
  played(b, 's1');
  b.tool('circles', b.at, '--expect', 'C1', WRITTEN);
  const [c] = b.circles().circles;
  assert.deepEqual([c.expected, c.late, typeof c.mark], [WRITTEN, true, 'string']);
});

test('words that were changed by hand are put back by writing those that stood, with the hour that they had', (t) => {
  const b = checkedRun(t), file = path.join(b.at, 'circles.json'), table = b.read(file), before = structuredClone(table.circles[0]);
  table.circles[0].expected = 'משהו אחר';
  b.files({ 'circles.json': table }, b.at);
  assert.match(refused(b), /C1: what was expected was changed after it was written/);
  b.tool('circles', b.at, '--expect', 'C1', before.expected);
  assert.deepEqual(b.read(file).circles[0], before);
  assert.match(check(b), /^ok/);
});

test('later it says of each circle whether it is expected, begun, through or stopped', (t) => {
  const b = circled(t);
  b.tool('circles', b.at, '--expect', 'C1', 'paid');
  const rows = () => b.tool('circles', b.at).split('\n').filter((l) => /^C\d/.test(l));
  assert.match(rows()[0], /expected written; not begun$/);
  assert.match(rows()[1], /expected NOT written; not begun$/);
  scenarios(b, [{ id: 'S1', circle: 'C1' }, { id: 'S2', circle: 'C2' }]);
  played(b, 's1');
  assert.match(rows()[0], /; begun$/);
  assert.match(rows()[1], /; not begun$/);
  scenarios(b, [{ id: 'S1', circle: 'C1' }], { circles: [{ id: 'C1', ended: 'whole' }, { id: 'C2', ended: 'stopped' }, { id: 'C3', ended: 'held' }] });
  assert.deepEqual(rows().map((l) => l.split('; ')[1]), ['through', 'stopped', 'held']);
});

// ---- the next run

/** A run that walked C1 to its end, stopped in C2 and never came to C3. */
function leftBehind(t) {
  const b = circled(t);
  b.tool('circles', b.at, '--expect', 'C1', 'what was expected of the first');
  scenarios(b, [{ id: 'S1', circle: 'C1' }], { circles: [{ id: 'C1', ended: 'whole' }, { id: 'C2', ended: 'stopped', stopped: 'no screen takes the payment' }], not_done: { C3: 'no_time', 'calls.cancel': 'held' } });
  b.first = b.at;
  return b;
}
const startedAgain = (b) => b.tool('start', '--mode', 'full');

test('the next start names the circles that nobody walked and those that stopped, each by what it is; and nothing where there are none', (t) => {
  const b = leftBehind(t);
  // a run that says nothing of circles comes between, and takes nothing away
  b.start('quick');
  const said = startedAgain(b);
  assert.match(said, /circles that nobody walked, or that stopped \(run [^)\n]*full\):\n {2}C2 {2}Who pays: [^\n]*\(stopped: no screen takes the payment\)\n {2}C3 {2}Who pays: [^\n]*\(no_time\)\n/);
  assert.doesNotMatch(said, /^ {2}C1 /m);
  const clean = circled(t);
  scenarios(clean, [], { circles: ['C1', 'C2', 'C3'].map((id) => ({ id, ended: 'whole' })) });
  clean.tool('circles', clean.at);
  assert.doesNotMatch(startedAgain(clean), /nobody walked/);
  const none = bench(t);
  none.start('full');
  assert.doesNotMatch(startedAgain(none), /nobody walked/);
});

test('a new run with no circles.json begins from the table of the last run that had one, without what was expected or played, and says from which', (t) => {
  const b = leftBehind(t);
  b.start('quick');
  const run = b.start('full'), said = b.tool('circles', run);
  assert.ok(said.includes(`run ${path.basename(b.first)}`), said);
  assert.match(said, /vary, together and never[^\n]*look whether it still holds/);
  assert.match(said, /^3 circles/m);
  const now = b.read(path.join(run, 'circles.json'));
  assert.deepEqual([now.vary, now.together, now.never], [TABLE().vary, TABLE().together, TABLE().never]);
  assert.deepEqual(now.circles.map((c) => [c.id, c.expected, c.late, c.at]), [['C1', '', undefined, undefined], ['C2', '', undefined, undefined], ['C3', '', undefined, undefined]]);
  // once there, it is its own and nothing is said of where it came from
  assert.doesNotMatch(b.tool('circles', run), /look whether it still holds/);
});

test('where the table that is taken no longer holds, it stands in the new run to be mended there, and the words say where it came from', (t) => {
  const b = leftBehind(t);
  rmSync(path.join(b.project, 'docs/PAYING.md'));
  const run = b.start('full'), said = b.refused('circles', run);
  assert.match(said, /look whether it still holds/);
  assert.match(said, /vary\.payer\.from/);
  assert.ok(existsSync(path.join(run, 'circles.json')));
});

test('T known counts a circle that nobody walked among where to go next', (t) => {
  const b = leftBehind(t), said = b.tool('known');
  const next = said.slice(said.indexOf('where to go next:'));
  assert.match(next, /\d+\. circle C2 \(Who pays: [^\n]*\): stopped on the way in run [^\n]*no screen takes the payment/);
  assert.match(next, /\d+\. circle C3 \(Who pays: [^\n]*\): nobody walked it in run [^\n]*\(no_time\)/);
  assert.deepEqual(JSON.parse(b.tool('known', '--json')).circles.map((c) => c.id), ['C2', 'C3']);
});

// ---- E3: what the check holds

const MAP = (papers = {}) => ({
  roles: [], records: [], parts: {
    calls: { title: 'קריאות', for: 'לפתוח ולסגור', who: ['מוקדנית'], state: 'built', can: { open: 'לפתוח קריאה', cancel: 'לבטל קריאה' }, papers: { report: { says: 'סיכום ביקור', is: ['out'] }, consent: { says: 'טופס הסכמה', is: ['sign', 'out'] } }, ...papers },
    invoices: { title: 'חשבוניות', for: 'לגבות', who: ['מוקדנית'], state: 'built', can: {} },
  },
});
const ROW = (more = {}) => ({ id: 'C1', stations: [{ who: 'S1', did: 'פתחה קריאה' }], ended: 'whole', stopped: '', after: '', papers: [{ paper: 'calls.report', file: 'files/s1-1.pdf', looked: 'ok' }], as_expected: 'ok', findings: [], ...more });
const DONE = () => audit({
  scenarios: [scenario({ circle: 'C1', did: ['calls.open'], papers: { 'calls.report': 'whole' } })], findings: [finding({ area: 'קריאות' })],
  round: [{ screen: 'כרטיס קריאה', part: 'קריאות', role: 'מוקדנית', tried: Object.fromEntries(ACTS.map((a) => [a, 'ok'])), did: [] }],
  not_played: { חשבוניות: 'אין עדיין מה לגבות' }, circles: [ROW()], not_done: { 'calls.cancel': 'no_time', 'calls.consent': 'outside' },
});
const PAYERS = (values) => ({ vary: { payer: { says: 'מי משלם', values, from: 'docs/PAYING.md, line 1' } } });

/** A run that played one circle, with everything as it has to be; `change` makes one thing otherwise. */
function checkedRun(t, { map = MAP(), data = DONE(), table = PAYERS({ self: 'הלקוח' }), mode, asks, expect = true, began = 1000, file = true } = {}) {
  const b = bench(t);
  b.files({ 'docs/PAYING.md': 'x' });
  b.files({ 'map.json': map }, b.projectHome());
  const run = b.start(mode ?? data.mode);
  b.fill(run, mode ? { ...data, mode } : data);
  if (table) {
    b.files({ 'circles.json': table }, run);
    b.tool('circles', run);
    if (expect) for (const { id } of b.read(path.join(run, 'circles.json')).circles) b.tool('circles', run, '--expect', id, 'הקופה מאשרת, ונוצר סיכום');
  }
  b.at = run;
  if (began !== null) played(b, 's1', new Date(Date.now() + began).toISOString());
  if (file) b.files({ 'files/s1-1.pdf': '%PDF-1.4 x' }, run);
  if (asks) b.files({ 'run.json': { ...b.read(path.join(run, 'run.json')), asks } }, run);
  return b;
}
const check = (b) => b.tool('check', b.at);
const refused = (b) => b.refused('check', b.at);
const without = (more) => ({ ...DONE(), ...more });

test('a whole circle with its paper passes the check', (t) => {
  assert.match(check(checkedRun(t)), /^ok/);
});

test('a run that was tidied keeps the table and the papers that its report names, and the report is made again', (t) => {
  const b = checkedRun(t);
  b.files({ 'files/s1-2.pdf': 'a paper that nothing names' }, b.at);
  b.tool('report', b.at);
  b.tool('tidy', b.at);
  assert.deepEqual([existsSync(path.join(b.at, 'circles.json')), readdirSync(path.join(b.at, 'files'))], [true, ['s1-1.pdf']]);
  b.tool('report', b.at);
});

test('every circle of circles.json stands in audit.json, or in not_done by its name', (t) => {
  const table = PAYERS({ self: 'הלקוח', fund: 'קופה' }), data = DONE();
  data.scenarios[0].circle = 'C1';
  assert.match(refused(checkedRun(t, { table, data })), /C2[^\n]*not_done/);
  data.not_done.C2 = 'no_time';
  assert.match(check(checkedRun(t, { table, data })), /^ok/);
});

test('what was expected was written before the first job, and not changed after it; the check says when and changes nothing', (t) => {
  const late = checkedRun(t, { began: -60_000 }), before = readFileSync(path.join(late.at, 'circles.json'), 'utf8');
  assert.match(refused(late), /C1: what was expected was written after its first job began \(written \d{4}-\d\d-\d\d \d\d:\d\d, began \d{4}-\d\d-\d\d \d\d:\d\d\)/);
  assert.equal(readFileSync(path.join(late.at, 'circles.json'), 'utf8'), before);
  const changed = checkedRun(t);
  const table = changed.read(path.join(changed.at, 'circles.json'));
  table.circles[0].expected = 'משהו אחר';
  changed.files({ 'circles.json': table }, changed.at);
  assert.match(refused(changed), /C1: what was expected was changed after it was written/);
  assert.match(refused(checkedRun(t, { expect: false })), /C1: nothing was written of what is expected/);
  // the records went with a tidy: nothing can be said of the hour, and nothing is
  assert.match(check(checkedRun(t, { began: null })), /^ok/);
});

test('a paper that is whole has its file in the run, or the picture where the product shows it, and somebody looked', (t) => {
  const row = (paper) => without({ circles: [ROW({ papers: paper === null ? [] : [{ paper: 'calls.report', ...paper }] })] });
  assert.match(refused(checkedRun(t, { data: row(null) })), /calls\.report[^\n]*whole[^\n]*circles/);
  assert.match(refused(checkedRun(t, { data: row({ file: 'files/s1-2.pdf', looked: 'ok' }) })), /files\/s1-2\.pdf is missing/);
  assert.match(refused(checkedRun(t, { data: row({ looked: 'ok' }) })), /calls\.report[^\n]*file/);
  assert.match(refused(checkedRun(t, { data: row({ file: '../x.pdf', looked: 'ok' }) })), /files\//);
  assert.match(refused(checkedRun(t, { data: row({ file: 'files/s1-1.pdf' }) })), /looked/);
  assert.match(refused(checkedRun(t, { data: row({ file: 'files/s1-1.pdf', looked: ['U9'] }) })), /U9/);
  assert.match(check(checkedRun(t, { data: row({ file: 'shots/S1-01.png', looked: ['U1'] }), file: false })), /^ok/);
});

test('every circle has its own proof: a paper that a scenario of C2 calls whole needs its row under C2, and one line says all that C2 misses', (t) => {
  const table = PAYERS({ self: 'הלקוח', fund: 'קופה' }), data = DONE();
  data.scenarios.push(scenario({ id: 'S2', circle: 'C2', status: 'pass', did: [], papers: { 'calls.report': 'whole', 'calls.consent': 'whole' }, findings: [] }));
  data.circles.push(ROW({ id: 'C2', stations: [{ who: 'S2', did: 'פתחה קריאה' }], papers: [] }));
  delete data.not_done['calls.consent'];
  data.circles[0].papers.push({ paper: 'calls.consent', file: 'files/s1-1.pdf', looked: 'ok' });
  const said = refused(checkedRun(t, { table, data })).split('\n').filter((l) => /whole/.test(l));
  assert.equal(said.length, 1, said.join('\n'));
  assert.match(said[0], /C2[^\n]*calls\.report, calls\.consent[^\n]*whole[^\n]*circles[^\n]*C2/);
  data.circles[1].papers = structuredClone(data.circles[0].papers);
  assert.match(check(checkedRun(t, { table, data })), /^ok/);
});

test('a paper that is whole in a scenario of no circle is proved by a row of any circle', (t) => {
  const data = DONE();
  data.scenarios.push(scenario({ id: 'S2', findings: [], status: 'pass', did: [], papers: { 'calls.report': 'whole' } }));
  assert.match(check(checkedRun(t, { data })), /^ok/);
});

test('in a full run a deed or a paper that nobody brought to its end has its reason, and one line says all that have none', (t) => {
  const data = without({ not_done: {} });
  const said = refused(checkedRun(t, { data })).split('\n').filter((l) => /not_done/.test(l));
  assert.equal(said.length, 1);
  assert.match(said[0], /calls\.cancel, calls\.consent/);
  assert.match(check(checkedRun(t, { data: { ...data, mode: 'quick' } })), /^ok/);
  assert.match(refused(checkedRun(t, { data: without({ not_done: { 'calls.cancel': 'later', 'calls.consent': 'held' } }) })), /calls\.cancel[^\n]*not_built, no_screen, held, outside, no_time/);
  assert.match(refused(checkedRun(t, { data: without({ not_done: { 'calls.cancel': 'held', 'calls.consent': 'held', 'calls.report': 'held', 'calls.nothing': 'held' } }) })), /calls\.report[^\n]*brought to its end[^]*calls\.nothing|calls\.nothing[^]*calls\.report[^\n]*brought to its end/);
});

test('names that are not known, and rows that are not whole, are refused by their places', (t) => {
  const data = without({ circles: [ROW({ ended: 'done', stations: [{ who: 'S9' }], as_expected: 'yes', findings: ['U8'] })] });
  data.scenarios[0].papers = { 'calls.report': 'made', 'calls.other': 'seen' };
  data.scenarios[0].circle = 'C7';
  const said = refused(checkedRun(t, { data }));
  for (const part of [/S1\.circle: C7/, /S1\.papers\.calls\.report[^\n]*whole, begun, seen/, /S1\.papers: calls\.other/, /circles\[0\]\.ended[^\n]*whole, held, stopped/, /circles\[0\]\.stations\[0\]\.who: S9/, /circles\[0\]\.stations\[0\]\.did/, /circles\[0\]\.as_expected/, /circles\[0\][^\n]*U8/]) assert.match(said, part);
  assert.match(refused(checkedRun(t, { data: without({ circles: [ROW({ ended: 'stopped' })] }) })), /circles\[0\]\.stopped/);
});

test('a paper with no words, or with another "is", is refused', (t) => {
  const map = MAP({ papers: { report: { says: '', is: ['out'] }, consent: { says: 'טופס', is: ['print'] } } });
  const said = refused(checkedRun(t, { map }));
  assert.match(said, /calls\.papers\.report\.says/);
  assert.match(said, /calls\.papers\.consent\.is[^\n]*in[^\n]*out[^\n]*sign/);
});

test('a run that was opened before is asked for nothing of it', (t) => {
  const data = without({ not_done: {}, circles: [ROW({ papers: [] })] });
  assert.match(check(checkedRun(t, { data, expect: false, asks: 4 })), /^ok/);
});

// ---- E4: the report

const bodyOf = (html) => html.replace(/<script[^]*?<\/script>/g, '').replace(/<style[^]*?<\/style>/g, '');
const textOf = (html) => bodyOf(html).replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ');
const partOf = (html, id) => { const at = html.indexOf(`<section id="${id}"`); return at < 0 ? '' : html.slice(at).split('</section>')[0]; };
const reported = (b) => { b.tool('report', b.at); return b.page(b.at); };

const TWO = { vary: { payer: { says: 'מי משלם', values: { self: 'הלקוח', fund: 'קופה' }, from: 'docs/PAYING.md' }, hours: { says: 'מתי', values: { day: 'ביום' }, from: 'docs/PAYING.md' } } };
const twoPlayed = () => { const data = DONE(); data.scenarios[0].circle = 'C2'; data.circles = [ROW({ id: 'C2', papers: [{ paper: 'calls.report', file: 'files/s1-1.pdf', looked: ['U1'] }], as_expected: ['U1'], ended: 'held', after: 'הקופה אישרה פחות' })]; data.not_done = { 'calls.cancel': 'no_time', 'calls.consent': 'outside', C1: 'no_time' }; return data; };

test('the whole picture says how many of the deeds and papers that can be reached were brought to their end', (t) => {
  const html = reported(checkedRun(t, { table: TWO, data: twoPlayed() }));
  const short = textOf(partOf(html, 'short'));
  // open, report were done; cancel was not; consent is outside and is not among them
  assert.match(short, /2 מתוך 3/);
  assert.match(short, /עוד דבר אחד[^.]*לא נספר/);
});

test('a part of its own, closed: a row for each circle, what is different, how far, what came of its papers, the papers, and what was left', (t) => {
  const html = reported(checkedRun(t, { table: TWO, data: twoPlayed() }));
  const part = partOf(html, 'circles'), said = textOf(part);
  assert.match(part, /class="fold"/);
  assert.equal((part.match(/<tbody[^]*?<\/tbody>/)[0].match(/<tr /g) ?? []).length, 2);
  // the thing that is the same in both says nothing of a row
  assert.doesNotMatch(part.match(/<tbody[^]*?<\/tbody>/)[0], /מתי/);
  for (const words of [/מי משלם: קופה/, /מי משלם: הלקוח/, /נעצר לפני שיצא/, /הקופה אישרה פחות/, /סיכום ביקור/, /טופס הסכמה/, /לא הספקנו/, /מחוץ למוצר/, /לבטל קריאה/, /קריאות/]) assert.match(said, words);
  assert.match(part, /href="#U1"/);
  // nobody is called by a code of the check
  assert.doesNotMatch(said, /\bS1\b|\bC[12]\b/);
});

test('each circle says what was expected of it, in the words that were written, closed under one press beside what came out', (t) => {
  const b = checkedRun(t, { table: TWO, data: twoPlayed() });
  const rows = partOf(reported(b), 'circles').match(/<tbody[^]*?<\/tbody>/)[0];
  const came = [...rows.matchAll(/<td[^>]*data-label="מה יצא מזה"[^>]*>([^]*?)<\/td>/g)].map((m) => m[1]);
  // the circle that was played, and the one that nobody played
  assert.equal(came.length, 2);
  for (const cell of came) assert.match(cell, /<details class="expected"><summary>מה ציפו שיקרה<svg[^]*?<\/summary><p[^>]*dir="auto"[^>]*>הקופה מאשרת, ונוצר סיכום<\/p><\/details>/);
});

test('in a row each thing stands on its own line, each paper starts with what came of it, and a finding is named once', (t) => {
  const data = twoPlayed();
  data.circles[0].findings = ['U1'];
  const part = partOf(reported(checkedRun(t, { table: TWO, data })), 'circles'), rows = part.match(/<tbody[^]*?<\/tbody>/)[0];
  assert.doesNotMatch(rows, /<\/(span|small|a)><small>/);
  assert.match(rows, /<p><span[^>]*class="tag[^]*?סיכום ביקור/);
  const came = [...rows.matchAll(/<td[^>]*data-label="מה יצא מזה"[^>]*>([^]*?)<\/td>/g)].map((m) => m[1]).join('');
  assert.equal(came.match(/href="#U1"/g).length, 1);
});

test('what was left of one part stands in one line, so that a long list stays short', (t) => {
  const data = DONE();
  data.not_done = { 'calls.cancel': 'no_time', 'calls.consent': 'no_time' };
  const items = partOf(reported(checkedRun(t, { data })), 'circles').match(/<li>[^]*?<\/li>/g);
  assert.equal(items.length, 1);
  // a reason is a heading under the heading of what was left
  assert.match(partOf(reported(checkedRun(t, { data })), 'circles'), /<h4>[^<]*<small>2<\/small><\/h4>/);
  assert.match(textOf(items[0]), /קריאות: לבטל קריאה · טופס הסכמה/);
});

test('where the map has no papers and the run no circles, the report has none of it', (t) => {
  const html = reported(bench_run(t));
  assert.equal(partOf(html, 'circles'), '');
  assert.doesNotMatch(textOf(html), /מעגל/);
});

test('a small check is not held against the whole product: it counts nothing that it was not sent to, and shows the papers that somebody opened', (t) => {
  const none = DONE(); none.circles = []; none.not_done = {}; delete none.scenarios[0].circle; none.scenarios[0].papers = {};
  const untouched = reported(checkedRun(t, { table: null, data: none, mode: 'quick' }));
  assert.equal(partOf(untouched, 'circles'), '');
  assert.doesNotMatch(textOf(partOf(untouched, 'short')), /מתוך 3|מתוך 4/);
  const one = reported(checkedRun(t, { table: PAYERS({ self: 'הלקוח' }), data: without({ not_done: {} }), mode: 'quick' })), said = textOf(partOf(one, 'circles'));
  assert.doesNotMatch(textOf(one), /2 מתוך 3/);
  assert.match(said, /סיכום ביקור/);
  assert.doesNotMatch(said, /טופס הסכמה/);
});
function bench_run(t) {
  const data = audit();
  const b = bench(t);
  b.at = b.start(data.mode);
  b.fill(b.at, data);
  return b;
}

// ---- E5: the circle to play after a change

function changed(t, circles) {
  const b = bench(t);
  b.git('init', '-q', '.');
  b.files({ 'package.json': { dependencies: { next: '16' } }, 'app/orders/page.tsx': '1', 'app/menu/page.tsx': '1', 'app/bills/page.tsx': '1' });
  b.commit();
  b.tool('map');
  b.at = b.start('full');
  const file = path.join(b.at, 'audit.json');
  const who = (id, persona, did, papers) => scenario({ id, persona, did, papers });
  writeFileSync(file, JSON.stringify({ ...b.read(file), scenarios: [who('S1', 'דנה, קופאית', ['orders.open']), who('S2', 'רון, מלצר', ['menu.open', 'bills.open'], { 'bills.bill': 'whole' }), who('S3', 'מיכל, טבחית', ['orders.open', 'menu.open'])], ...(circles ? { circles } : {}) }));
  b.files({ 'circles.json': { vary: { payer: { says: 'Who pays', values: { a: 'The guest', b: 'A firm' }, from: 'x' } }, circles: [{ id: 'C1', with: { payer: 'a' } }, { id: 'C2', with: { payer: 'b' } }] } }, b.at);
  b.change = (tree) => { b.files(tree); return JSON.parse(b.tool('touched', '--since', 'HEAD', '--json')); };
  return b;
}
const CIRCLES = [{ id: 'C1', stations: [{ who: 'S1', did: 'x' }], papers: [] }, { id: 'C2', stations: [{ who: 'S2', did: 'x' }, { who: 'S3', did: 'x' }], papers: [{ paper: 'bills.bill' }] }];

test('after a change one circle is named: the one that passes the most of what is touched, with its people and papers', (t) => {
  const b = changed(t, CIRCLES);
  const said = b.change({ 'app/bills/page.tsx': '2', 'app/menu/page.tsx': '2' });
  assert.deepEqual(said.circle, { id: 'C2', says: 'Who pays: A firm', parts: ['bills', 'menu'], people: [{ id: 'S2', persona: 'רון, מלצר' }, { id: 'S3', persona: 'מיכל, טבחית' }], papers: ['bills.bill'] });
  assert.match(b.tool('touched', '--since', 'HEAD'), /one circle to play: C2 \(Who pays: A firm\)[^\n]*bills, menu[^]*S2 \(רון, מלצר\), S3[^]*bills\.bill/);
  b.files({ 'app/bills/page.tsx': '1', 'app/menu/page.tsx': '1' });
  assert.equal(b.change({ 'app/orders/page.tsx': '2' }).circle.id, 'C1');
});

test('where the last run had no circles, nothing of them is said', (t) => {
  const b = changed(t, null);
  const said = b.change({ 'app/menu/page.tsx': '2' });
  assert.equal('circle' in said, false);
  assert.doesNotMatch(b.tool('touched', '--since', 'HEAD'), /circle/);
});

// ---- nothing of it where a run has none

test('the sample report and a very large one are the same, letter for letter, where there are no circles and no papers', (t) => {
  /** The page of one folder, made again after `more` was put into it. */
  const twice = (b, run, more) => {
    b.tool('report', run);
    const before = b.page(run);
    more();
    b.tool('report', run);
    assert.equal(b.page(run), before);
    assert.doesNotMatch(before, /id="circles"|href="#circles"/);
  };
  const nothing = (b, run) => () => {
    const about = b.read(path.join(run, 'run.json'));
    // a run of the version before; one that is older stays as it was
    if (about.asks > 4) writeFileSync(path.join(run, 'run.json'), JSON.stringify({ ...about, asks: 4 }));
    // the sample has no map at all
    const file = path.join(run, 'map.json');
    if (existsSync(file)) {
      const map = b.read(file);
      for (const part of Object.values(map.parts)) part.papers = {};
      writeFileSync(file, JSON.stringify(map));
    }
    const data = b.read(path.join(run, 'audit.json'));
    for (const s of data.scenarios) Object.assign(s, { circle: 'C1', papers: { 'calls.report': 'whole' } });
    writeFileSync(path.join(run, 'audit.json'), JSON.stringify({ ...data, circles: [{ id: 'C1' }], not_done: { 'calls.open': 'held' } }));
  };
  for (const language of ['he', 'en']) {
    const b = bench(t), home = path.join(b.root, 'sample');
    cpSync(fileURLToPath(new URL(`sample/${language}`, import.meta.url)), home, { recursive: true });
    const run = path.join(home, 'runs', readdirSync(path.join(home, 'runs')).filter((n) => n.endsWith('full')).pop());
    b.tool('report', run);
    twice(b, run, nothing(b, run));
  }
  const b = bench(t), { data, map } = large(), run = b.start('full', '--language', 'he');
  b.files({ 'map.json': map }, b.projectHome());
  b.fill(run, data);
  b.tool('report', run);
  twice(b, run, nothing(b, run));
  // and as a run opened today, of a map where somebody looked and found no papers
  const today = b.read(path.join(run, 'run.json'));
  writeFileSync(path.join(run, 'run.json'), JSON.stringify({ ...today, asks: 5 }));
  b.tool('report', run);
  const page = b.page(run);
  assert.doesNotMatch(page, /id="circles"|href="#circles"/);
  writeFileSync(path.join(run, 'run.json'), JSON.stringify({ ...today, asks: 4 }));
  b.tool('report', run);
  assert.equal(b.page(run), page);
});
