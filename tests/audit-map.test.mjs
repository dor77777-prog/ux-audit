// The map of a product: what can be told by reading, what Claude adds to it, and what stays from run to run.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { audit, bench, finding, printOf } from './audit-bench.mjs';
import { partsOf, sizeOf, sweepersFor } from '../skills/ux-audit/scripts/lib/map.mjs';

const made = (t, files) => {
  const b = bench(t);
  b.git('init', '-q', '.');
  b.files(files);
  b.map = (...more) => JSON.parse(b.tool('map', '--json', ...more));
  b.mapFile = () => path.join(b.projectHome(), 'map.json');
  b.parts = (...more) => Object.fromEntries(Object.entries(b.map(...more).parts).map(([name, p]) => [name, p.pages]));
  b.write = (parts) => {
    const map = b.read(b.mapFile());
    for (const [name, more] of Object.entries(parts)) map.parts[name] = { ...map.parts[name], ...more };
    writeFileSync(b.mapFile(), JSON.stringify(map));
  };
  return b;
};
const page = (...paths) => Object.fromEntries(paths.map((p) => [p, 'export default () => 1']));

const WAYS = [
  ['Next.js, by its folders', { 'package.json': { dependencies: { next: '16' } }, ...page('src/app/page.tsx', 'src/app/(staff)/orders/page.tsx', 'src/app/(staff)/orders/[id]/page.tsx', 'src/app/(staff)/orders/table.tsx', 'src/app/api/orders/route.ts', 'src/app/(auth)/login/page.tsx', 'src/app/(auth)/code/page.tsx') },
    { home: ['/'], orders: ['/orders', '/orders/[id]'], auth: ['/code', '/login'] }],
  ['the pages folder', { 'package.json': { dependencies: { next: '14' } }, ...page('pages/index.js', 'pages/_app.js', 'pages/api/x.js', 'pages/orders/index.js', 'pages/orders/[id].js', 'pages/menu.js') },
    { home: ['/'], menu: ['/menu'], orders: ['/orders', '/orders/[id]'] }],
  ['SvelteKit', { 'package.json': { dependencies: { '@sveltejs/kit': '2' } }, ...page('src/routes/+page.svelte', 'src/routes/orders/+page.svelte', 'src/routes/orders/+layout.svelte') }, { home: ['/'], orders: ['/orders'] }],
  ['Remix', { 'package.json': { dependencies: { '@remix-run/react': '2' } }, ...page('app/routes/_index.tsx', 'app/routes/_office.orders.$id.tsx', 'app/routes/menu.tsx') }, { home: ['/'], menu: ['/menu'], orders: ['/orders/$id'] }],
  ['React Router, written in the code', { 'package.json': { dependencies: { react: '19', 'react-router-dom': '7' } }, 'src/main.tsx': 'import { Route } from "react-router-dom"; <Route path="/orders" /><Route path="/orders/:id" /><Route path="*" /><Route index path="/menu" />' }, { menu: ['/menu'], orders: ['/orders', '/orders/:id'] }],
  ['Vue Router', { 'package.json': { dependencies: { vue: '3', 'vue-router': '4' } }, 'src/router.ts': "import { createRouter } from 'vue-router';\nconst routes = [{ path: '/orders', component: A }, { path: '/menu', component: B }]" }, { menu: ['/menu'], orders: ['/orders'] }],
  ['Rails', { Gemfile: "gem 'rails'\n", 'config/routes.rb': "Rails.application.routes.draw do\n  resources :orders\n  get '/menu', to: 'menu#show'\n  namespace :api do\n  end\nend\n" }, { menu: ['/menu'], orders: ['/orders'] }],
  ['Laravel', { 'composer.json': { require: { 'laravel/framework': '^11' } }, 'routes/web.php': "<?php\nRoute::get('/orders/{id}', X::class);\nRoute::resource('menu', Y::class);\nRoute::post('/orders', Z::class);\n" }, { menu: ['/menu'], orders: ['/orders/{id}'] }],
  ['Django', { 'manage.py': '1', 'requirements.txt': 'django\n', 'shop/urls.py': "urlpatterns = [path('orders/', a), path('orders/<int:id>/', b), path('admin/', c), path('api/x/', d)]\n" }, { admin: ['/admin'], orders: ['/orders', '/orders/<int:id>'] }],
  ['Express', { 'package.json': { dependencies: { express: '5' } }, 'server.js': "app.get('/orders', a); app.get('/api/orders', b); app.post('/orders', c); router.get('/menu/:day', d)" }, { menu: ['/menu/:day'], orders: ['/orders'] }],
  ['plain Node, its own addresses', { 'package.json': { scripts: { start: 'node server.js' } }, 'server.js': "createServer(); if (url === '/api/orders') a(); send('/style.css')", 'public/index.html': '<html><script src="/app.js"></script>', 'public/app.js': "fetch('/api/orders'); location.hash = '#/orders'; go('#/menu/3')" }, { menu: ['/menu/3'], orders: ['/orders'] }],
  ['plain pages', { 'index.html': '<html>', 'about.html': '<html>', 'shop/basket.html': '<html>' }, { about: ['/about'], home: ['/'], shop: ['/shop/basket'] }],
  ['a phone app, by its screens', { 'pubspec.yaml': 'name: x\ndependencies:\n  flutter:\n    sdk: flutter\n', 'lib/screens/orders_screen.dart': '1', 'lib/screens/menu_screen.dart': '1' }, { menu: ['menu_screen'], orders: ['orders_screen'] }],
  ['a Shopify theme', { 'layout/theme.liquid': '1', 'config/settings_schema.json': '[]', 'templates/product.json': '{}', 'templates/cart.liquid': '1', 'templates/customers/login.liquid': '1', 'sections/a.liquid': '1' }, { cart: ['/cart'], customers: ['/customers/login'], product: ['/product'] }],
];
for (const [name, files, parts] of WAYS) test(`the parts of a product: ${name}`, (t) => assert.deepEqual(made(t, files).parts(), parts));

test('two apps in one project are told apart, and a panel is divided by what stands in it', (t) => {
  const b = made(t, { 'package.json': {}, 'apps/web/package.json': { dependencies: { next: '16' } }, 'apps/scan/package.json': { dependencies: { next: '16' } }, ...page('apps/web/src/app/admin/orders/page.tsx', 'apps/web/src/app/admin/users/page.tsx', 'apps/web/src/app/admin/page.tsx', 'apps/scan/src/app/page.tsx') });
  assert.deepEqual(Object.keys(b.parts()), ['scan: home', 'web: admin', 'web: admin/orders', 'web: admin/users']);
});

test('the records are read from the tables, and those that no part shows are said', (t) => {
  const b = made(t, {
    'package.json': { dependencies: { next: '16' } }, ...page('app/orders/page.tsx', 'app/customers/page.tsx'),
    'prisma/schema.prisma': 'model Order {\n id Int\n}\nmodel OrderLine {\n id Int\n}\n', 'db/1.sql': 'CREATE TABLE "customer" (id int);\ncreate table if not exists app.credit_note (id int);\n', 'src/schema.ts': "export const x = pgTable('courtesy_car', {})",
  });
  const map = b.map();
  assert.deepEqual(map.records, ['courtesy_car', 'credit_note', 'customer', 'order', 'order_line']);
  assert.deepEqual(map.parts.orders.records, ['order', 'order_line']);
  assert.match(b.tool('map'), /no part shows.*courtesy_car, credit_note/i);
});

const two = { 'package.json': { dependencies: { next: '16' } }, ...page('app/orders/page.tsx', 'app/menu/page.tsx') };

test('what was written into the map stays, what is new is added, and what is gone is said', (t) => {
  const b = made(t, two);
  b.map();
  b.write({ orders: { title: 'הזמנות', for: 'taking an order', who: ['office'], state: 'built' } });
  b.files(page('app/bills/page.tsx', 'app/orders/new/page.tsx'));
  b.git('add', '-A');
  b.git('rm', '-q', '-f', 'app/menu/page.tsx');
  const { parts } = b.map();
  assert.equal(parts.orders.title, 'הזמנות');
  assert.deepEqual(parts.orders.pages, ['/orders', '/orders/new']);
  assert.ok(parts.bills && parts.menu.gone);
  const said = b.tool('map');
  assert.match(said, /not described[^\n]*bills/i);
  assert.match(said, /הזמנות/);
});

test('a part that Claude wrote by hand, dropped, or joined to another stays so', (t) => {
  const b = made(t, two);
  b.map();
  b.write({ menu: { into: 'orders' }, kitchen: { title: 'Kitchen', for: 'what is cooked today', state: 'half' }, orders: { for: 'x', state: 'built' } });
  const { parts } = b.map();
  assert.equal(parts.menu.into, 'orders');
  assert.equal(parts.kitchen.gone, undefined);
  assert.doesNotMatch(b.tool('map'), /not described/i);
});

test('nothing is written into the project, and what is closed is not in the map', (t) => {
  const b = made(t, { ...two, ...page('app/secret-plans/page.tsx') }), before = printOf(b.project);
  assert.deepEqual(Object.keys(b.parts('--avoid', 'app/secret-plans')), ['menu', 'orders']);
  assert.deepEqual(Object.keys(b.parts()), ['menu', 'orders'], 'what was closed once stays closed');
  assert.equal(printOf(b.project), before);
});

const IDLE = { חשבוניות: 'אין עדיין מי שעובד שם' };
const described = (b) => {
  b.map();
  b.write({ orders: { title: 'קריאות', for: 'x', state: 'built', can: {} }, menu: { title: 'חשבוניות', for: 'y', state: 'built', can: {} } });
};

test('start says which parts nobody has played yet, and after a run only what was left', (t) => {
  const b = made(t, two);
  assert.doesNotMatch(b.tool('start', '--mode', 'quick', '--language', 'en'), /not played/i);
  described(b);
  assert.match(b.tool('start', '--mode', 'quick'), /no run has played yet: חשבוניות, קריאות$/m);
  b.whole(audit({ not_played: IDLE, findings: [finding({ area: 'קריאות' })], round: [{ ...audit().round[0], part: 'קריאות' }] }));
  const said = b.tool('start', '--mode', 'full');
  assert.match(said, /no run has played yet: חשבוניות$/m);
  assert.match(b.tool('map'), /קריאות.*20\d\d-\d\d-\d\d/);
});

test('a part that the audit does not mention is shown as not covered, and a name that is not in the map is refused', (t) => {
  const b = made(t, two), data = (areas) => audit({ not_played: IDLE, coverage: [{ role: 'מוקדנית', areas }], findings: [finding({ area: 'קריאות' })], round: [{ ...audit().round[0], part: 'קריאות' }] });
  described(b);
  let run = b.start('full');
  b.fill(run, data({ קריאות: 'played' }));
  assert.match(b.tool('check', run), /^ok/);
  b.tool('report', run);
  const table = /<section id="covered"[^]*?<\/section>/.exec(b.page(run))[0];
  assert.match(table, /חשבוניות/);
  assert.ok(existsSync(path.join(run, 'map.json')), 'the map as it was stays with the run');
  run = b.start('full');
  b.fill(run, data({ קריאות: 'played', 'משהו אחר': 'played' }));
  assert.match(b.refused('check', run), /משהו אחר.*map/);
});

test('a part in which nobody worked is there with the reason, in the check and on the page', (t) => {
  const b = made(t, two), data = (not_played) => audit({ not_played, coverage: [{ role: 'מוקדנית', areas: { קריאות: 'played', חשבוניות: 'seen' } }], findings: [finding({ area: 'קריאות' })], round: [{ ...audit().round[0], part: 'קריאות' }] });
  described(b);
  const run = b.start('full');
  b.fill(run, data(undefined));
  assert.match(b.refused('check', run), /not_played: .*חשבוניות/);
  b.fill(run, data({ חשבוניות: '' }));
  assert.match(b.refused('check', run), /not_played: .*חשבוניות/);
  b.fill(run, data({ חשבוניות: 'אין עדיין', 'משהו אחר': 'x' }));
  assert.match(b.refused('check', run), /not_played: .*משהו אחר.*map/);
  b.fill(run, data({ חשבוניות: 'דורש חשבון של חברת הסליקה' }));
  b.tool('report', run);
  assert.match(/<section id="covered"[^]*?<\/section>/.exec(b.page(run))[0], /<li>חשבוניות<small>דורש חשבון של חברת הסליקה<\/small><\/li>/);
});

test('in a full run with a map every finding says its part, and every part is described', (t) => {
  const b = made(t, two);
  described(b);
  let run = b.start('full');
  b.fill(run, audit({ coverage: [{ role: 'מוקדנית', areas: { קריאות: 'played' } }] }));
  assert.match(b.refused('check', run), /U1\.area/);
  b.files(page('app/bills/page.tsx'));
  b.map();
  assert.match(b.refused('check', run), /map\.json.*bills/);
});

test('a screen that was gone over belongs to a part of the map, and that part does not stand as not covered', (t) => {
  const b = made(t, two), row = (part) => ({ ...audit().round[0], ...(part ? { part } : {}) });
  described(b);
  const run = b.start('full'), said = (round, areas = { קריאות: 'played' }) => { b.fill(run, audit({ round, coverage: [{ role: 'מוקדנית', areas }], findings: [finding({ area: 'קריאות' })] })); return b.refused('check', run); };
  assert.match(said([row()]), /round\[0\]\.part: .*קריאות/);
  assert.match(said([row('משהו אחר')]), /round\[0\]\.part: .*משהו אחר/);
  assert.match(said([row('קריאות'), row('חשבוניות')]), /coverage: .*חשבוניות.*round/);
  b.fill(run, audit({ not_played: IDLE, round: [row('קריאות'), row('חשבוניות')], coverage: [{ role: 'מוקדנית', areas: { קריאות: 'played', חשבוניות: 'seen' } }], findings: [finding({ area: 'קריאות' })] }));
  assert.match(b.tool('check', run), /^ok/);
});

test('without a map everything is as it was', (t) => {
  const b = bench(t);
  b.whole(audit());
});

test('the size of a full run counts as many over the screens as will be sent there: by what can be done, and not by the number of parts', () => {
  const map = (deeds) => ({ roles: [], parts: Object.fromEntries(Array.from({ length: 24 }, (_, i) => [`p${i}`, { title: '', for: 'x', who: [], state: 'built', can: Object.fromEntries(Array.from({ length: deeds }, (_x, n) => [`d${n}`, 'x'])) }])) });
  assert.deepEqual([sweepersFor(partsOf(map(2))), sweepersFor(partsOf(map(12)))], [3, 18]);
  assert.ok(sizeOf(map(12)).agents >= sizeOf(map(2)).agents + 10);
});
test('the size of a full run follows the size of the product', (t) => {
  const b = made(t, two);
  const small = b.tool('map');
  assert.match(small, /a full run here: 12 to 16 scenarios/i);
  assert.doesNotMatch(small, /ask/i, 'what one wave plays is begun without a question');
  const large = made(t, { 'package.json': { dependencies: { next: '16' } }, 'src/roles.ts': "export type Role = 'a1' | 'boss' | 'clerk' | 'nurse' | 'cook' | 'driver'", ...page(...Array.from({ length: 30 }, (_, i) => `app/part${String.fromCharCode(97 + (i % 26))}${i}/page.tsx`)) });
  const said = large.tool('map');
  assert.match(said, /a full run here: about 20 scenarios, in 2 waves, some 40 agents/i);
  assert.match(said, /Say that .* before anybody plays, and ask: everything now, or the parts that matter most now and the rest in the next run/, 'a very large run is dear, and it is the person who decides');
  assert.match(said, /Nobody there to answer: everything/, 'a run that nobody sits beside does not stop at a question');
});

test('a map that is not whole JSON is said, and nothing is lost', (t) => {
  const b = made(t, two);
  b.map();
  writeFileSync(b.mapFile(), '{"parts": {');
  assert.match(b.refused('map'), /map\.json is not whole JSON/);
  assert.equal(readFileSync(b.mapFile(), 'utf8'), '{"parts": {');
});
