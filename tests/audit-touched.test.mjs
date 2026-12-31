// What a change touches: `touched`, and what `due` says of a change that is no screen.
import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { bench, finding, placed, scenario } from './audit-bench.mjs';
import { aside, calm, hows, made, names, ran } from './touched-bench.mjs';

const page = (...paths) => Object.fromEntries(paths.map((p) => [p, 'export default () => 1']));
const next = (more) => ({ 'package.json': { dependencies: { next: '16' } }, ...page('app/orders/page.tsx', 'app/menu/page.tsx'), ...more });

test('a changed page is its part, and what map.json says of a file holds before anything else', (t) => {
  const b = made(t, next({ 'lib/pay/a.ts': '1', 'lib/order-mail.ts': '1' }));
  b.map({ menu: { files: ['lib/pay', 'lib/order-*', 'app/orders/page.tsx'] } });
  const said = b.change({ 'lib/pay/a.ts': '2', 'lib/order-mail.ts': '2' });
  assert.deepEqual([names(said), hows(said)], [['menu'], { menu: 'files,files' }]);
  assert.deepEqual(names(b.change({ 'app/orders/page.tsx': '2' })), ['menu']);
  b.map({ menu: { files: [] } });
  assert.deepEqual(hows(b.said()).orders, 'page');
});

const USES = [
  ['import, export from and import(), with and without an ending, and index files', next({
    'app/orders/page.tsx': "import { a } from '../../lib/a';\nexport default () => a", 'lib/a.ts': "export * from './b.js'", 'lib/b.ts': "export const a = () => import('./c')", 'lib/c/index.ts': "export const x = require('../d')", 'lib/d.js': '1' }), 'lib/d.js'],
  ['the short paths of tsconfig, with comments in it', next({
    'tsconfig.json': '{\n // paths\n "compilerOptions": { "baseUrl": ".", "paths": { "@/*": ["./src/*"], }, },\n}', 'app/orders/page.tsx': "import x from '@/money/total';\nexport default x", 'src/money/total.ts': '1' }), 'src/money/total.ts'],
  ['src and href in HTML, and @import in CSS', { 'orders.html': '<link href="css/orders.css" rel="stylesheet">', 'menu.html': '<script src="/js/menu.js"></script>', 'css/orders.css': '@import "./colors.css";', 'css/colors.css': 'a{}', 'js/menu.js': '1' }, 'css/colors.css'],
  ['the sections and the pieces of a Shopify theme', { 'layout/theme.liquid': '1', 'config/settings_schema.json': '[]', 'templates/orders.json': '{"sections":{"main":{"type":"main-orders"}}}', 'templates/menu.liquid': "{% section 'menu-list' %}", 'sections/main-orders.liquid': "{% render 'price' %}", 'sections/menu-list.liquid': '1', 'snippets/price.liquid': '1' }, 'snippets/price.liquid'],
  ['include and extends of templates', { 'manage.py': '1', 'requirements.txt': 'django\n', 'templates/orders/list.html': '{% include "parts/_row.html" %}', 'templates/menu/list.html': '1', 'templates/parts/_row.html': '1' }, 'templates/parts/_row.html'],
  ['include and require of PHP', { 'composer.json': {}, 'templates/orders/list.php': "<?php require_once __DIR__ . '/../../lib/money.php';", 'templates/menu/list.php': '1', 'lib/money.php': '<?php' }, 'lib/money.php'],
  ['import and from of Python', { 'requirements.txt': 'flask\n', 'app.py': "from flask import Flask\nfrom shop.money import total\nimport shop.menu\n\u0040app.route('/orders')\ndef orders():\n    return total()\n\n\u0040app.route('/menu')\ndef menu():\n    return shop.menu.all()\n", 'shop/money.py': 'from . import cents\ndef total():\n    pass\n', 'shop/cents.py': '1', 'shop/menu.py': 'def all():\n    pass\n' }, 'shop/cents.py'],
];
for (const [name, files, changed] of USES) test(`a file that a page uses: ${name}`, (t) => {
  const said = made(t, files).change({ [changed]: '2' });
  assert.deepEqual([names(said), hows(said), said.unplaced], [['orders'], { orders: 'used' }, []]);
});

// ---- an address that a screen asks and a server answers
const plainNode = (more = {}) => ({
  'package.json': { scripts: { start: 'node server.js' } },
  'public/index.html': '<script src="/app.js"></script>',
  'public/app.js': "if (location.hash === '#/orders') import('./orders.js');\nif (location.hash === '#/menu') import('./menu.js');\n",
  'public/orders.js': "export const pay = (id) => fetch(`/api/orders/${id}/pay`, { method: 'POST' });\n",
  'public/menu.js': "export const show = () => fetch('/api/dishes');\n",
  'server.js': "const money = require('./lib/money');\ncreateServer((req, res) => {\n  if (req.method === 'POST' && match(url, '/api/orders/:id/pay')) {\n    return money.charge(req);\n  }\n  if (url === '/api/dishes') {\n    return send(res, dishes);\n  }\n});\n",
  'lib/money.js': 'exports.charge = (req) => {\n  return 1;\n};\n',
  ...more,
});

test('a change in the server is felt where a screen asks the address that the changed lines answer', (t) => {
  const b = made(t, plainNode());
  assert.deepEqual(Object.keys(b.read(path.join(b.projectHome(), 'map.json')).parts), ['menu', 'orders']);
  let said = b.change({ 'server.js': plainNode()['server.js'].replace('money.charge(req)', 'money.charge(req, 2)') });
  assert.deepEqual([names(said), hows(said), said.parts[0].files[0].via], [['orders'], { orders: 'address' }, '/api/orders/*/pay']);
  b.commit();
  // the address stands not in the changed line but in the function around it
  said = b.change({ 'server.js': plainNode()['server.js'].replace('money.charge(req)', 'money.charge(req, 2)').replace('send(res, dishes)', 'send(res, dishes.filter(Boolean))') });
  assert.deepEqual([names(said), hows(said)], [['menu'], { menu: 'address' }]);
});

test('a library of the server is felt where the handler that takes the changed function answers', (t) => {
  const said = made(t, plainNode()).change({ 'lib/money.js': 'exports.charge = (req) => {\n  return 2;\n};\n' });
  assert.deepEqual([names(said), hows(said)], [['orders'], { orders: 'address' }]);
});

test('the routes of Next.js answer by the place of their file', (t) => {
  const b = made(t, next({ 'app/orders/page.tsx': "export default () => fetch('/api/pay/' + id)", 'app/api/pay/[id]/route.ts': 'export const POST = () => 1' }));
  assert.deepEqual(hows(b.change({ 'app/api/pay/[id]/route.ts': 'export const POST = () => 2' })), { orders: 'address' });
});

// ---- one file of many parts, and one file of everybody
const manyInOne = [
  "const total = (o) => {\n  return o.sum;\n};",
  "app.get('/orders', (req, res) => {\n  res.send(total(req));\n});",
  "app.get('/menu', (req, res) => {\n  res.send('menu');\n});",
  "app.get('/staff', (req, res) => {\n  res.send('staff');\n});",
  "app.listen(3000);\n",
].join('\n\n');

test('in a file that holds the screens of many parts, the changed lines and the function around them say which', (t) => {
  const b = made(t, { 'package.json': { dependencies: { express: '5' } }, 'server.js': manyInOne });
  let said = b.change({ 'server.js': manyInOne.replace("'menu')", "'the menu')") });
  assert.deepEqual([names(said), hows(said), said.shared], [['menu'], { menu: 'page' }, []]);
  b.commit();
  // a helper is felt where it is used
  said = b.change({ 'server.js': manyInOne.replace("'menu')", "'the menu')").replace('o.sum', 'o.sum * 2') });
  assert.deepEqual(names(said), ['orders']);
  b.commit();
  said = b.change({ 'server.js': manyInOne.replace("'menu')", "'the menu')").replace('o.sum', 'o.sum * 2').replace('3000', '4000') });
  assert.deepEqual([names(said), said.shared], [[], [{ file: 'server.js', parts: 3 }]]);
});

test('a page that a router brings in belongs to the part of its route', (t) => {
  const b = made(t, {
    'package.json': { dependencies: { react: '19', 'react-router-dom': '7' } },
    'src/main.tsx': "import { Route } from 'react-router-dom';\nimport Orders from './Orders';\nimport Menu from './Menu';\nimport './all.css';\nexport default () => (\n  <Routes>\n    <Route path=\"/orders\" element={<Orders />} />\n    <Route path=\"/menu\" element={<Menu />} />\n  </Routes>\n);\n",
    'src/Orders.tsx': 'export default () => 1', 'src/Menu.tsx': 'export default () => 1', 'src/all.css': 'a{}',
  });
  assert.deepEqual(names(b.change({ 'src/Orders.tsx': 'export default () => 2' })), ['orders']);
  b.commit();
  const said = b.change({ 'src/all.css': 'b{}' });
  assert.deepEqual([names(said).sort(), said.unplaced], [['menu', 'orders'], []]);
});

const NINE = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9'];
const nine = next({
  ...Object.fromEntries(NINE.map((n, i) => [`app/${n}/page.tsx`, `import { db } from '../../lib/db';\n${i < 2 ? "import { money } from '../../lib/format';\nexport default () => money(db)" : "import { day } from '../../lib/format';\nexport default () => day(db)"}`])),
  'lib/db.ts': 'export const db = 1;\n', 'lib/format.ts': 'export const day = (d) => {\n  return d;\n};\n\nexport const money = (m) => {\n  return m;\n};\n',
});

test('a file that very many parts use is told as shared, and none of them as touched', (t) => {
  const said = made(t, nine).change({ 'lib/db.ts': 'export const db = 2;\n' });
  assert.deepEqual([names(said), said.shared, said.unplaced], [[], [{ file: 'lib/db.ts', parts: 9 }], []]);
});

test('of a file that very many use, only those who take the changed function are touched', (t) => {
  const said = made(t, nine).change({ 'lib/format.ts': nine['lib/format.ts'].replace('return m;', 'return m + 1;') });
  assert.deepEqual([names(said), said.shared], [['a1', 'a2'], []]);
});

test('what stands above the whole product is shared by all of it', (t) => {
  const parts = ['one', 'two', 'three', 'four', 'five'];
  const b = made(t, {
    'package.json': { dependencies: { express: '5' } },
    'server.js': "require('./core/app').start();\n",
    'core/app.js': "const layout = require('./layout');\nconst parts = require('../parts');\nexports.start = () => parts.forEach((p) => p(layout));\n",
    'core/layout.js': "module.exports = () => '<nav>';\n",
    'parts/index.js': `module.exports = [${parts.map((p) => `require('./${p}')`).join(', ')}];\n`,
    ...Object.fromEntries(parts.map((p) => [`parts/${p}.js`, `module.exports = (app) => app.get('/${p}', f);\n`])),
  });
  const said = b.change({ 'core/layout.js': "module.exports = () => '<nav></nav>';\n" });
  assert.deepEqual([names(said), said.shared], [[], [{ file: 'core/layout.js', parts: 5 }]]);
});

// ---- what is not placed
test('what nobody sees is counted, the rest that no part is known for is named, and keys are never opened', (t) => {
  const b = made(t, next({ 'app/orders/page.tsx': "export default () => fetch('/api/orders')", '.env': 'A=1', 'lib/night.ts': 'export const run = 1' }));
  const said = b.change({ 'README.md': 'x', 'tests/a.test.ts': "'/api/orders'", '.env': "URL='/api/orders'", 'next.config.js': "'/api/orders'", 'package.json': { dependencies: { next: '17' } }, 'lib/night.ts': 'export const run = 2' });
  assert.deepEqual([said.unplaced, said.unseen, names(said)], [['lib/night.ts'], 5, []]);
});

test('what the person closed is not named anywhere', (t) => {
  const b = made(t, next({ 'private/pay.ts': '1' }));
  b.tool('map', '--avoid', 'private');
  b.commit();
  b.files({ 'private/pay.ts': '2' });
  const out = b.tool('touched', '--since', 'HEAD', '--json') + b.tool('touched', '--since', 'HEAD');
  assert.doesNotMatch(out, /pay\.ts/);
});

test('names with spaces and in Hebrew, and a file that was taken away', (t) => {
  const b = made(t, next({ 'app/orders/page.tsx': "import './דף ההזמנות';\nimport x from './old';", 'app/orders/דף ההזמנות.ts': 'export const a = 1;\n', 'app/orders/old.ts': 'export default 1;\n' }));
  rmSync(path.join(b.project, 'app/orders/old.ts'));
  const said = b.change({ 'app/orders/דף ההזמנות.ts': 'export const a = 2;\n' });
  assert.deepEqual([names(said), said.parts[0].files.map((f) => f.file).sort()], [['orders'], ['app/orders/old.ts', 'app/orders/דף ההזמנות.ts']]);
});

test('the address in the changed line says more than the others of the same function', (t) => {
  const server = "createServer((req, res) => {\n  route(req, {\n    '/api/dishes': dishes,\n    '/api/orders/:id/pay': money.charge,\n  });\n});\n";
  const b = made(t, plainNode({ 'server.js': server }));
  assert.deepEqual(names(b.change({ 'server.js': server.replace('money.charge', 'money.chargeAll') })), ['orders']);
});

test('a file that the frame of the product uses, and one part too, is shared by all', (t) => {
  const parts = ['one', 'two', 'three', 'four', 'five'];
  const b = made(t, {
    'package.json': { dependencies: { express: '5' } },
    'core/app.js': "const { can } = require('./may');\nconst parts = require('../parts');\nexports.start = () => parts.forEach((p) => p(can));\n",
    'core/may.js': 'exports.can = () => true;\n',
    'parts/index.js': `module.exports = [${parts.map((p) => `require('./${p}')`).join(', ')}];\n`,
    ...Object.fromEntries(parts.map((p) => [`parts/${p}.js`, `${p === 'one' ? "const { can } = require('../core/may');\n" : ''}module.exports = (app) => app.get('/${p}', f);\n`])),
  });
  const said = b.change({ 'core/may.js': 'exports.can = () => false;\n' });
  assert.deepEqual([names(said), said.shared], [[], [{ file: 'core/may.js', parts: 5 }]]);
});

// ---- since when, and what is said of each part
test('since the last run by itself, or since a run by its number or name, or since a commit or a branch', (t) => {
  const b = made(t, next({}));
  b.git('branch', 'before');
  const run = aside(b, () => b.whole(calm()));
  b.files({ 'app/menu/page.tsx': '2' });
  for (const since of [[], ['--since', '1'], ['--since', path.basename(run)], ['--since', 'before'], ['--since', 'HEAD']]) {
    assert.deepEqual(names(JSON.parse(b.tool('touched', '--json', ...since))), ['menu'], since.join(' '));
  }
  assert.match(b.refused('touched', '--since', 'nowhere'), /nowhere: no run of this home and no commit/);
  assert.match(b.tool('touched'), /since run 1[^]*menu\n  app\/menu\/page\.tsx: a page of it[^]*no ways are kept/);
  assert.match(b.tool('touched', '--help'), /--since REF\|RUN/);
});

test('where no run was ever made, the point has to be named; and without git it is said in one line', (t) => {
  const b = made(t, next({}));
  assert.match(b.refused('touched'), /--since/);
  const c = bench(t);
  c.files(next({}));
  assert.match(c.tool('touched').trim(), /^this folder is not in git[^\n]*$/);
});

test('of each part: what can be done there, what is open, what was said to be mended, the ways that pass, and who stands beside it', (t) => {
  const b = made(t, next({ 'app/staff/page.tsx': '1', 'app/bills/page.tsx': '1' }));
  b.map({ menu: { title: 'תפריט', can: { add: 'להוסיף מנה' }, records: ['dish'], to: ['orders'] }, orders: { title: 'הזמנות' }, staff: { records: ['dish'] } });
  const run = b.start('full');
  aside(b, () => { b.fill(run, calm({
    scenarios: [scenario({ id: 'S1', status: 'pass', findings: [], did: ['menu.add'] }), scenario({ id: 'S2', status: 'pass', findings: [], did: [] }), scenario({ id: 'S3', status: 'pass', findings: [], did: [] })],
    findings: [finding({ area: 'תפריט' }), finding({ id: 'U2', area: 'תפריט', title: 'ב' }), finding({ id: 'U3', area: 'staff', title: 'ג' })],
    conclusions: [{ title: 'א', says: 'ב', findings: ['U1'] }], next: placed([finding(), finding({ id: 'U2' }), finding({ id: 'U3' })]),
  }));
  b.tool('report', run); });
  b.tool('settle', 'U2', 'fixed', 'תוקן');
  const way = (id, path, chain = id) => ({ id, chain, signedIn: false, steps: [{ act: 'open', path }, { act: 'press', words: 'x' }] });
  b.files({ 'ways/ways.json': { version: 1, findings: [], ways: [way('s1', '/'), way('s2', '/menu'), way('s3', '/bills')] } }, run);
  b.files({ 'app/menu/page.tsx': '2' });
  const said = JSON.parse(b.tool('touched', '--json'));
  const [menu] = said.parts;
  assert.deepEqual([menu.name, menu.title, menu.can, menu.open, menu.mended, menu.ways], ['menu', 'תפריט', { add: 'להוסיף מנה' }, ['U1'], ['U2'], ['s1', 's2']]);
  assert.deepEqual(said.ways, { run: path.basename(run), only: 's1,s2' });
  assert.deepEqual(said.beside.map((p) => p.name), ['orders', 'staff']);
  assert.match(b.tool('touched'), /menu \(תפריט\)[^]*can be done: menu\.add \(להוסיף מנה\)[^]*open findings: U1[^]*beside them:[^]*--only s1,s2/);
});

// ---- due says what lies behind a change that is no screen
const due = (b) => JSON.parse(b.tool('due', '--json'));
const serverParts = () => ({
  'package.json': { dependencies: { express: '5' } },
  'server.js': "const orders = require('./lib/orders');\nconst db = require('./lib/db');\napp.get('/orders', orders);\n\napp.get('/menu', (req, res) => {\n  res.send(1);\n});\n",
  'lib/orders.js': 'module.exports = () => 1;\n', 'lib/db.js': '1;\n', 'lib/idle.js': '1;\n',
});
test('a change of the server alone is said with the parts that it touches, and is worth a quick look', (t) => {
  const b = ran(t, serverParts());
  b.map({ orders: { title: 'הזמנות' } });
  b.files({ 'lib/orders.js': 'module.exports = () => 2;\n' });
  const said = due(b);
  assert.deepEqual([said.recommend, said.areas, said.reason, said.behind, said.changed.others], ['quick', ['הזמנות'], { key: 'behind', n: 1 }, { files: 1, parts: ['הזמנות'], shared: 0 }, 1]);
  assert.match(b.tool('due', '--language', 'en'), /quick[^]*1 file behind the screens is felt in: הזמנות/);
  assert.match(b.tool('due', '--language', 'he'), /קובץ אחד שמאחורי המסכים מורגש בחלקים האלה: הזמנות/);
});

test('a change in what the whole product stands on is not "nothing"', (t) => {
  const b = ran(t, nine);
  b.files({ 'lib/db.ts': 'export const db = 2;\n' });
  const said = due(b);
  assert.deepEqual([said.recommend, said.reason, said.behind], ['quick', { key: 'shared', n: 1 }, { files: 1, parts: [], shared: 1 }]);
  assert.match(b.tool('due', '--language', 'he'), /השתנה קובץ אחד שכל המוצר נשען עליו/);
});

test('a change that nothing is felt by stays as it was', (t) => {
  const b = ran(t, serverParts());
  b.files({ 'lib/idle.js': '2;\n', 'README.md': 'x' });
  const said = due(b);
  assert.deepEqual([said.recommend, said.reason.key, 'behind' in said], ['nothing', 'inside', false]);
});

// ---- screens of many parts in one file of the client, and a server that writes its routes as expressions
const spa = {
  'package.json': { scripts: { start: 'node server.js' } },
  'public/index.html': '<script src="office.js"></script>',
  'public/office.js': [
    "page('#/home', async ({ view }) => {\n  const home = await api('GET', '/api/home');\n  view.innerHTML = `<a href=\"#/pending\">${home.pending}</a>`;\n});",
    "page('#/pending', async () => {\n  await api('GET', '/api/pending');\n});",
    "page('#/students/(\\\\d+)', async ({ args, view }) => {\n  onClick(view, 'end', async id => {\n    await api('POST', `/api/enrolments/${id}/end`);\n    location.hash = '#/home';\n  });\n});\n",
  ].join('\n\n'),
  'server.js': "require('./routes');\ncreateServer(handle);\n",
  'routes.js': "route('GET', '/api/pending', ({ db }) => {\n  return db.pending;\n});\n\nroute('POST', '/api/enrolments/(\\\\d+)/end', ({ db }) => {\n  db.end();\n});\n",
};

test('a screen among many is told by the line that declares it, not by the links that stand on it', (t) => {
  const b = made(t, spa);
  assert.deepEqual(names(b.change({ 'public/office.js': spa['public/office.js'].replace('${home.pending}', '(${home.pending})') })), ['home']);
});

test('an address that only one screen among many asks is that screen alone, also as an expression', (t) => {
  const b = made(t, spa);
  let said = b.change({ 'routes.js': spa['routes.js'].replace('db.end();', 'db.end(1);') });
  assert.deepEqual([names(said), hows(said), said.parts[0].files[0].via], [['students'], { students: 'address' }, '/api/enrolments/*/end']);
  b.commit();
  said = b.change({ 'routes.js': spa['routes.js'].replace('db.end();', 'db.end(1);').replace('db.pending;', 'db.pending || [];') });
  assert.deepEqual(names(said), ['pending']);
});

test('a server that hands out the page by its name is not above the screens: its routes are still told by what they answer', (t) => {
  const more = ["page('#/staff', show);", "page('#/seasons', show);"].join('\n\n');
  const b = made(t, { ...spa, 'public/office.js': `${spa['public/office.js']}\n${more}\n`, 'server.js': "require('./routes');\nfile(res, 'index.html');\n" });
  const said = b.change({ 'routes.js': spa['routes.js'].replace('db.end();', 'db.end(1);') });
  assert.deepEqual([names(said), said.shared], [['students'], []]);
});

test('a stylesheet that the frame links from a text is shared by all', (t) => {
  const parts = ['one', 'two', 'three', 'four', 'five'];
  const b = made(t, {
    'package.json': { dependencies: { express: '5' } },
    'app.js': "const layout = require('./layout');\nconst parts = require('./parts');\nparts.forEach((p) => p(layout));\n",
    'layout.js': 'module.exports = () => `<link rel="stylesheet" href="/static/style.css">`;\n',
    'public/style.css': 'a{}',
    'parts/index.js': `module.exports = [${parts.map((p) => `require('./${p}')`).join(', ')}];\n`,
    ...Object.fromEntries(parts.map((p) => [`parts/${p}.js`, `module.exports = (app) => app.get('/${p}', f);\n`])),
  });
  const said = b.change({ 'public/style.css': 'b{}' });
  assert.deepEqual([said.shared, said.unplaced], [[{ file: 'public/style.css', parts: 5 }], []]);
});

const rooms = {
  'package.json': { dependencies: { next: '16' } },
  'lib/rooms.ts': 'export const free = (r) => {\n  return r.n;\n};\n\nexport const withFree = (all) => {\n  return all.filter(free);\n};\n\nexport const label = (r) => {\n  return r.name;\n};\n\nexport default function capacity(r) {\n  return 2;\n}\n',
  'lib/index.ts': "export * from './rooms';\n",
  'app/rooms/page.tsx': "import { free } from '../../lib/rooms';\nexport default () => free(1)",
  'app/residents/page.tsx': "import { withFree } from '../../lib';\nexport default () => withFree([])",
  'app/search/page.tsx': "import { label } from '../../lib/rooms';\nexport default () => label(1)",
  'app/beds/page.tsx': "import howMany from '../../lib/rooms';\nexport default () => howMany(1)",
};

test('of a file that several parts use, those who take what changed: also through another function of the file and through a file that passes it on', (t) => {
  const b = made(t, rooms);
  assert.deepEqual(names(b.change({ 'lib/rooms.ts': rooms['lib/rooms.ts'].replace('return r.n;', 'return r.n - 1;') })).sort(), ['beds', 'residents', 'rooms'].filter((n) => n !== 'beds'));
  b.commit();
  // what is taken under another name is the file's own default: whoever takes it is touched
  const said = b.change({ 'lib/rooms.ts': rooms['lib/rooms.ts'].replace('return r.n;', 'return r.n - 1;').replace('return 2;', 'return 3;') });
  assert.deepEqual(names(said), ['beds']);
});

test('a helper in the middle passes on only what stands on the changed function', (t) => {
  const b = made(t, next({
    'lib/price.ts': 'export const price = (c) => {\n  return 1;\n};\n',
    'lib/invoice.ts': "import { price } from './price';\nexport const lines = (c) => {\n  return price(c);\n};\nexport const status = (c) => {\n  return 'open';\n};\n",
    'app/bills/page.tsx': "import { lines } from '../../lib/invoice';\nexport default () => lines(1)",
    'app/orders/page.tsx': "import { status } from '../../lib/invoice';\nexport default () => status(1)",
  }));
  assert.deepEqual(names(b.change({ 'lib/price.ts': 'export const price = (c) => {\n  return 2;\n};\n' })), ['bills']);
});

test('a library of the server is followed by the changed function, not by the name of the whole module', (t) => {
  const b = made(t, plainNode({
    'server.js': "const money = require('./lib/money');\ncreateServer((req, res) => {\n  if (match(url, '/api/orders/:id/pay')) {\n    return money.charge(req);\n  }\n  if (url === '/api/dishes') {\n    return money.tip(req);\n  }\n});\n",
    'lib/money.js': 'exports.charge = (req) => {\n  return 1;\n};\n\nexports.tip = (req) => {\n  return 1;\n};\n',
  }));
  assert.deepEqual(names(b.change({ 'lib/money.js': 'exports.charge = (req) => {\n  return 2;\n};\n\nexports.tip = (req) => {\n  return 1;\n};\n' })), ['orders']);
});

test('a name inside a function is its own matter: others take the function', (t) => {
  const b = made(t, next({
    'lib/invoice.ts': 'export const lines = (c) => {\n  const total = c.n;\n  return total;\n};\nexport const status = (c) => {\n  return 1;\n};\n',
    'app/bills/page.tsx': "import { lines } from '../../lib/invoice';\nexport default () => lines(1)",
    'app/orders/page.tsx': "import { status } from '../../lib/invoice';\nexport default () => { const total = status(1); return total; }",
  }));
  assert.deepEqual(names(b.change({ 'lib/invoice.ts': 'export const lines = (c) => {\n  const total = c.n + 1;\n  return total;\n};\nexport const status = (c) => {\n  return 1;\n};\n' })), ['bills']);
});

test('in a Rails project the controller and the views of an address are its part', (t) => {
  const b = made(t, {
    'config/routes.rb': 'Rails.application.routes.draw do\n  resources :orders\n  resources :menu\nend\n',
    'app/controllers/orders_controller.rb': 'class OrdersController\n  def index = 1\nend\n',
    'app/views/menu/index.html.erb': '<h1>1</h1>\n',
  });
  const said = b.change({ 'app/controllers/orders_controller.rb': 'class OrdersController\n  def index = 2\nend\n', 'app/views/menu/index.html.erb': '<h1>2</h1>\n' });
  assert.deepEqual(hows(said), { orders: 'page', menu: 'page' });
});

test('one file and one part are not spoken of as many', (t) => {
  const b = made(t, next());
  b.change({ 'app/orders/page.tsx': 'export default () => 2' });
  assert.match(b.tool('touched', '--since', 'HEAD'), /^1 file changed since .*\. It touches 1 part\./);
});
