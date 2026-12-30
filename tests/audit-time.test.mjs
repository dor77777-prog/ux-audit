// What changes between runs: `due`, `compare`, and the parts of a product that files belong to.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { audit, auditOfVersion2, bench, finding, printOf, scenario } from './audit-bench.mjs';
import { areaOf, isScreen } from '../skills/ux-audit/scripts/lib/screens.mjs';

const due = (b, ...more) => JSON.parse(b.tool('due', '--json', ...more));
const calm = (more = {}) => audit({ findings: [], scenarios: [scenario({ status: 'pass', findings: [] })], proposals: [], conclusions: [{ title: 'א', says: 'ב', findings: [] }], ...more });
const inGit = (t, files = { 'app/orders/page.tsx': '1', 'app/menu/page.tsx': '1', 'lib/db.ts': '1' }) => {
  const b = bench(t);
  b.git('init', '-q', '.');
  b.files(files);
  b.commit();
  return b;
};

test('files of screens are told from the rest by their names', () => {
  for (const f of ['app/orders/page.tsx', 'src/views/Menu.vue', 'sections/cart.liquid', 'templates/orders/list.html', 'lib/screens/home_screen.dart', 'App/OrdersView.swift', 'app/src/main/java/x/OrdersScreen.kt', 'public/app.js', 'resources/views/orders/index.blade.php', 'locales/he.json', 'src/index.css', 'cmd/add.go', 'app/src/main/res/layout/main.xml'])
    assert.ok(isScreen(f), f);
  for (const f of ['lib/db.ts', 'app/orders/page.test.tsx', 'tests/orders/page.html', 'node_modules/x/a.tsx', 'dist/index.html', 'src/server/orders.ts', 'README.md', 'package.json', 'stories/Button.stories.tsx', 'prisma/migrations/1.sql', 'types/a.d.ts'])
    assert.ok(!isScreen(f), f);
});

test('a file belongs to a part of the product, by the ways that people arrange folders', () => {
  const same = { 'app/(office)/orders/page.tsx': 'orders', 'app/[lang]/orders/[id]/edit/page.tsx': 'orders', 'src/features/kitchen-board/Board.tsx': 'kitchen-board', 'pages/index.tsx': 'home', 'src/pages/Invoices.tsx': 'invoices', 'src/screens/DeliveryScreen.tsx': 'delivery', 'sections/cart-drawer.liquid': 'cart',
    'orders/templates/orders/list.html': 'orders', 'apps/web/app/menu/page.tsx': 'web: menu', 'packages/ui/src/Button.tsx': 'ui: button', 'messages/he.json': 'words', 'src/index.css': 'look', 'App/OrdersView.swift': 'orders', 'about.html': 'about' };
  for (const [file, area] of Object.entries(same)) assert.equal(areaOf(file), area, file);
  assert.equal(areaOf('app/orders/page.tsx', { הזמנות: ['app/orders', 'components/order*'] }), 'הזמנות');
  assert.equal(areaOf('components/order-row.tsx', { הזמנות: ['app/orders', 'components/order*'] }), 'הזמנות');
  assert.equal(areaOf('app/orders-old/page.tsx', { הזמנות: ['app/orders'] }), 'orders-old');
});

// ---- due

test('where nothing was ever checked, the whole is', (t) => {
  const said = due(inGit(t));
  assert.equal(said.recommend, 'full');
  assert.equal(said.since, null);
});

test('where nothing changed, nothing is', (t) => {
  const b = inGit(t);
  b.whole(calm());
  const said = due(b);
  assert.equal(said.recommend, 'nothing');
  assert.deepEqual([said.since.commits, said.changed.screens], [0, []]);
});

test('one screen that changed asks for a quick look at it, committed or not', (t) => {
  const b = inGit(t);
  b.whole(calm());
  b.files({ 'app/menu/page.tsx': '2', 'lib/db.ts': '2' });
  let said = due(b);
  assert.deepEqual([said.recommend, said.areas, said.changed.screens, said.changed.others, said.since.commits], ['quick', ['menu'], ['app/menu/page.tsx'], 1, 0]);
  b.commit();
  said = due(b);
  assert.deepEqual([said.recommend, said.areas, said.since.commits], ['quick', ['menu'], 1]);
});

test('what was already changed when the run opened, and stayed so, did not change since', (t) => {
  const b = inGit(t);
  b.files({ 'app/menu/page.tsx': 'not in a commit' });
  b.whole(calm());
  assert.equal(due(b).recommend, 'nothing');
  b.commit();
  assert.equal(due(b).recommend, 'nothing');
  b.files({ 'app/menu/page.tsx': 'and again' });
  assert.equal(due(b).recommend, 'quick');
});

test('many screens of one part ask for that part, and the numbers it was decided by are said', (t) => {
  const b = inGit(t);
  b.whole(calm());
  b.files(Object.fromEntries(['a', 'b', 'c', 'd', 'e'].map((n) => [`app/kitchen/${n}.tsx`, '1'])));
  b.files({ 'app/menu/page.tsx': '2' });
  const said = due(b);
  assert.deepEqual([said.recommend, said.areas], ['area', ['kitchen']]);
  assert.equal(said.decided_by.area_after_files, 5);
  assert.match(b.tool('due', '--language', 'en'), /kitchen[^]*area_after_files: 5/);
});

test('what was said to be mended is looked at before anything new', (t) => {
  const b = inGit(t);
  b.whole(audit());
  b.tool('settle', 'U1', 'fixed', 'תוקן');
  b.files({ 'app/menu/page.tsx': '2' });
  const said = due(b);
  assert.deepEqual([said.recommend, said.waits], ['retest', ['U1']]);
});

test('many parts that changed, many commits, or a month with changes ask for the whole', (t) => {
  const b = inGit(t);
  b.whole(calm());
  b.files(Object.fromEntries(['kitchen', 'drivers', 'invoices', 'staff'].map((n) => [`app/${n}/page.tsx`, '1'])));
  assert.equal(due(b).recommend, 'full');

  const c = inGit(t);
  c.whole(calm());
  writeFileSync(path.join(c.projectHome(), 'settings.json'), JSON.stringify({ full_after_commits: 2 }));
  c.files({ 'app/menu/page.tsx': '2' });
  c.commit();
  assert.equal(due(c).recommend, 'quick');
  c.commit();
  assert.deepEqual([due(c).recommend, due(c).decided_by.full_after_commits], ['full', 2]);

  const d = inGit(t), run = d.whole(calm()), ledger = path.join(d.projectHome(), 'ledger.json');
  const kept = d.read(ledger);
  kept.runs[0].at = '2026-01-05 10:00';
  writeFileSync(ledger, JSON.stringify(kept));
  assert.equal(due(d).recommend, 'nothing', 'a clock alone is no reason');
  d.files({ 'app/menu/page.tsx': '2' });
  assert.equal(due(d).recommend, 'full');
  assert.ok(due(d).last_full.days > 30 && due(d).last_full.run === path.basename(run));
});

test('a quick run is not a full one: the days and the parts are counted from the last full', (t) => {
  const b = inGit(t);
  b.whole(calm());
  for (const n of ['kitchen', 'drivers', 'invoices']) {
    b.files({ [`app/${n}/page.tsx`]: '1' });
    b.commit();
    b.whole(calm({ mode: 'quick' }));
  }
  b.files({ 'app/staff/page.tsx': '1' });
  assert.equal(due(b).recommend, 'full');
});

test('after three quick runs in a row the part is looked at whole', (t) => {
  const b = inGit(t);
  for (const n of [2, 3, 4]) {
    b.files({ 'app/menu/page.tsx': String(n) });
    assert.notEqual(due(b).recommend, 'area');
    b.whole(calm({ mode: 'quick' }));
  }
  b.files({ 'app/menu/page.tsx': '5' });
  assert.deepEqual([due(b).recommend, due(b).areas], ['area', ['menu']]);
});

test('what is open and heavy is said, and is no reason for another run', (t) => {
  const b = inGit(t);
  b.whole(audit());
  const said = due(b);
  assert.deepEqual([said.recommend, said.open], ['nothing', { P0: 0, P1: 1, all: 1 }]);
  assert.match(b.tool('due', '--language', 'he'), /ממצא חוסם אחד/);
});

test('a folder without git is judged by days alone, and it says so', (t) => {
  const b = bench(t);
  b.whole(calm());
  const said = due(b);
  assert.deepEqual([said.recommend, said.since.by], ['nothing', 'days']);
  assert.match(b.tool('due', '--language', 'en'), /not in git/);
  const ledger = path.join(b.projectHome(), 'ledger.json'), kept = b.read(ledger);
  kept.runs[0].at = '2026-01-05 10:00';
  writeFileSync(ledger, JSON.stringify(kept));
  assert.equal(due(b).recommend, 'full');
});

test('a commit that is gone is replaced by the date, and it says so', (t) => {
  const b = inGit(t);
  b.whole(calm());
  const ledger = path.join(b.projectHome(), 'ledger.json'), kept = b.read(ledger);
  kept.runs[0].commit = 'f'.repeat(40);
  kept.runs[0].at = '2026-12-01 10:00';
  writeFileSync(ledger, JSON.stringify(kept));
  b.files({ 'app/menu/page.tsx': '2' });
  b.commit();
  const said = due(b);
  assert.equal(said.since.by, 'date');
  assert.ok(said.changed.screens.includes('app/menu/page.tsx'));
});

test('due writes nothing, not in the project and not in the home', (t) => {
  const b = inGit(t);
  b.whole(calm());
  b.files({ 'app/menu/page.tsx': '2' });
  const before = [printOf(b.project), printOf(b.home)];
  b.tool('due');
  b.tool('compare');
  b.tool('status');
  assert.deepEqual([printOf(b.project), printOf(b.home)], before);
});

// ---- compare

const compare = (b, ...more) => JSON.parse(b.tool('compare', '--json', ...more));
const cell = (said, id, run) => said.findings.find((f) => f.id === id).cells[path.basename(run)];

test('every finding in every run: new, open, fixed, back, refused, not looked at', (t) => {
  const b = bench(t);
  const one = b.whole(audit({ findings: [finding(), finding({ id: 'U2', title: 'שני', priority: 'P2' })], scenarios: [scenario({ findings: ['U1', 'U2'] })] }));
  b.tool('settle', 'U2', 'refused', 'ככה סוכם');
  const two = b.whole(audit({ findings: [finding({ state: 'fixed' })], scenarios: [scenario({ status: 'pass', findings: [] })] }));
  const three = b.whole(audit({ findings: [finding({ state: 'back' }), finding({ id: 'U3', title: 'שלישי', priority: 'P3' })], scenarios: [scenario({ findings: ['U1', 'U3'] })] }));
  const four = b.whole(calm({ mode: 'quick' }));
  const said = compare(b);
  assert.deepEqual(said.runs.map((r) => r.number), [1, 2, 3, 4]);
  assert.deepEqual([one, two, three, four].map((r) => cell(said, 'U1', r)), ['new', 'fixed', 'back', 'unseen']);
  assert.deepEqual([one, two, three, four].map((r) => cell(said, 'U2', r)), ['new', 'refused', 'refused', 'refused']);
  assert.deepEqual([one, two, three, four].map((r) => cell(said, 'U3', r)), ['', '', 'new', 'unseen']);
  assert.deepEqual(said.stands_out.filter((s) => s.kind === 'back').map((s) => s.id), ['U1']);
});

test('what is open in three runs that looked at it stands out', (t) => {
  const b = bench(t);
  b.whole(audit());
  b.whole(audit({ findings: [finding({ state: 'open' })] }));
  assert.deepEqual(compare(b).stands_out.filter((s) => s.kind === 'long'), []);
  b.whole(calm({ mode: 'quick' }));
  b.whole(audit({ findings: [finding({ state: 'open' })] }));
  assert.deepEqual(compare(b).stands_out.filter((s) => s.kind === 'long').map((s) => [s.id, s.runs]), [['U1', 3]]);
});

test('a scenario that got worse stands out, by its result or by its moves, and only when it is the same scenario', (t) => {
  const b = bench(t);
  const s = (id, more) => scenario({ id, status: 'pass', findings: [], moves: 10, wrong: 0, ...more });
  const stuck = { conclusions: [{ title: 'א', says: 'ב', findings: ['U1'] }] };
  const first = b.whole(calm({ ...stuck, scenarios: [s('S1'), s('S2'), s('S3'), s('S4', { status: 'blocked', findings: ['U1'] }), s('S5')], findings: [finding()] }));
  const second = b.whole(calm({ ...stuck, mode: 'retest', scenarios: [s('S1', { status: 'friction', findings: ['U1'] }), s('S2', { moves: 16 }), s('S3', { goal: 'משהו אחר לגמרי', status: 'blocked', findings: ['U1'] }), s('S4'), s('S5', { moves: 11 })], findings: [finding({ state: 'open' })] }));
  const said = compare(b);
  assert.deepEqual(said.stands_out.filter((x) => x.kind === 'worse').map((x) => x.id), ['S1', 'S2']);
  assert.deepEqual(said.stands_out.filter((x) => x.kind === 'better').map((x) => x.id), ['S4']);
  const s1 = said.scenarios.find((x) => x.id === 'S1');
  assert.deepEqual(s1.cells[path.basename(first)], { status: 'pass', moves: 10, wrong: 0 });
  assert.deepEqual(s1.cells[path.basename(second)], { status: 'friction', moves: 10, wrong: 0 });
  assert.equal(said.scenarios.filter((x) => x.id === 'S3').length, 2, 'another job under the same number is a row of its own');
});

test('a finding that weighs more than it did stands out', (t) => {
  const b = bench(t);
  b.whole(audit({ findings: [finding({ priority: 'P2' })] }));
  b.whole(audit({ findings: [finding({ state: 'open', priority: 'P0' })] }));
  assert.deepEqual(compare(b).stands_out.map((s) => [s.kind, s.id, s.from, s.to]), [['heavier', 'U1', 'P2', 'P0']]);
});

test('runs of the version before are read beside new ones, without inventing their moves', (t) => {
  const b = bench(t), old = b.start();
  b.fill(old, auditOfVersion2());
  const ledger = path.join(b.projectHome(), 'ledger.json');
  writeFileSync(ledger, JSON.stringify({ version: 1, findings: { U1: { title: 'כתוב נשמר ולא נשמר', priority: 'P1', state: 'open', first: path.basename(old), last: path.basename(old) } }, runs: [{ run: path.basename(old), build: '0.4', results: { blocked: 1 } }] }));
  const now = b.whole(audit({ findings: [finding({ state: 'open' })] }));
  const said = compare(b);
  assert.deepEqual(said.runs.map((r) => r.version), [2, 3]);
  assert.equal(cell(said, 'U1', old), 'new');
  assert.equal(said.scenarios[0].cells[path.basename(old)].moves, null);
  assert.equal(said.scenarios[0].cells[path.basename(now)].moves, 9);
});

test('chosen runs are compared by name, and one that cannot be read is said and left out', (t) => {
  const b = bench(t), one = b.whole(audit()), two = b.whole(audit({ findings: [finding({ state: 'open' })] })), three = b.whole(audit({ findings: [finding({ state: 'open' })] }));
  assert.deepEqual(compare(b, path.basename(one), three).runs.map((r) => r.run), [one, three].map((r) => path.basename(r)));
  writeFileSync(path.join(two, 'audit.json'), '{');
  const said = b.tool('compare', '--language', 'en');
  assert.match(said, new RegExp(`${path.basename(two)}.*cannot be read`));
  assert.match(b.refused('compare', 'nothing-like-this'), /nothing-like-this/);
  assert.match(bench(t).refused('compare'), /no run/);
});

test('the comparison is said to a person in the language of the audit', (t) => {
  const b = bench(t);
  b.start('quick', '--language', 'he');
  b.whole(audit());
  b.whole(audit({ mode: 'retest', findings: [finding({ state: 'fixed' })], scenarios: [scenario({ status: 'pass', findings: [] })] }));
  const said = b.tool('compare');
  assert.match(said, /U1[^\n]*כתוב נשמר ולא נשמר/);
  assert.match(said, /תוקן/);
  assert.match(said, /השתפר/);
});
