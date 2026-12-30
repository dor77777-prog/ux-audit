// What `look` says of projects that were invented for it, and what it never says.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { bench, printOf } from './audit-bench.mjs';
import { REACH, SIGN_IN } from '../skills/ux-audit/scripts/lib/look/services.mjs';

const packageFor = (what) => REACH[what].packages.find((p) => /^[a-z-]+$/.test(p));
const look = (b, ...more) => JSON.parse(b.tool('look', '--json', ...more));
const values = (rows) => rows.map((r) => r.value);
const row = (rows, value) => rows.find((r) => (value instanceof RegExp ? value.test(r.value) : r.value === value));
const made = (t, files, git = true) => {
  const b = bench(t);
  if (git) b.git('init', '-q', '.');
  b.files(files);
  return b;
};

const next = () => ({
  'package.json': {
    scripts: { dev: 'next dev -p 3100', build: 'next build', 'db:seed': 'tsx prisma/seed.ts', 'test:e2e': 'playwright test' },
    dependencies: { next: '15', react: '19', 'next-auth': '5', '@prisma/client': '6', [packageFor('payments')]: '1', [packageFor('SMS')]: '1' }, devDependencies: { '@playwright/test': '1', prisma: '6' },
  },
  'prisma/schema.prisma': 'datasource db {\n  provider = "postgresql"\n  url = env("DATABASE_URL")\n}\nenum Role {\n  MANAGER\n  COOK\n  DRIVER\n}\n',
  'prisma/seed.ts': 'await db.user.create({ data: { role: "COOK", password: "opensesame" } })',
  'app/layout.tsx': 'export default () => <html lang="he" dir="rtl"></html>',
  'app/(office)/orders/page.tsx': '1', 'app/(office)/orders/[id]/page.tsx': '1', 'app/(kitchen)/menu/page.tsx': '1', 'app/(auth)/login/page.tsx': '1',
  'messages/he.json': '{}', 'messages/en.json': '{}',
  'playwright.config.ts': 'export default { use: { baseURL: "http://localhost:3100" } }',
  'docs/decisions.md': '# why', 'docs/known-issues.md': '# known', 'CLAUDE.md': '# rules', 'README.md': '# Orders\n\n## Known issues\n\nnone\n', 'CONTRIBUTING.md': 'x',
  'docker-compose.yml': 'services:\n  db:\n    image: postgres:16\n  mail:\n    image: axllent/mailpit\n',
});

test('a Next.js app with roles', (t) => {
  const said = look(made(t, next()));
  assert.deepEqual(row(said.kind, 'web app with people of several roles'), { value: 'web app with people of several roles', file: 'prisma/schema.prisma', line: 5, sure: 'file says' });
  assert.equal(row(said.frameworks, 'Next.js').file, 'package.json');
  assert.deepEqual(row(said.start, 'npm run dev'), { value: 'npm run dev', says: 'next', file: 'package.json', line: 3, sure: 'file says' });
  assert.deepEqual(values(said.port), ['3100']);
  assert.deepEqual(values(said.roles).sort(), ['COOK', 'DRIVER', 'MANAGER']);
  assert.deepEqual(values(said.sign_in), ['NextAuth']);
  assert.ok(row(said.database, 'PostgreSQL') && row(said.database, 'Prisma'));
  assert.ok(row(said.seeds, 'npm run db:seed') && row(said.seeds, 'prisma/seed.ts'));
  assert.equal(row(said.end_to_end, 'Playwright').file, 'playwright.config.ts');
  assert.ok(row(said.languages, 'right to left') && row(said.languages, 'he') && row(said.languages, 'en'));
  assert.deepEqual([...new Set(said.reach.map((r) => r.value))].sort(), ['SMS', 'payments']);
  assert.ok(row(said.stand_ins, /Mailpit/));
  assert.ok(row(said.docs, 'docs/decisions.md') && row(said.rules, 'CLAUDE.md') && row(said.rules, 'CONTRIBUTING.md'));
  assert.equal(row(said.known_issues, 'docs/known-issues.md').sure, 'file says');
  assert.equal(row(said.known_issues, /README\.md/).line, 3);
  assert.equal(said.screens.files, 7);
  assert.deepEqual(said.screens.areas.map((a) => [a.area, a.files]), [['orders', 2], ['words', 2], ['home', 1], ['login', 1], ['menu', 1]]);
});

test('a Shopify theme, and a warning that its development way works in a real shop', (t) => {
  const said = look(made(t, { 'layout/theme.liquid': '<html lang="{{ request.locale.iso_code }}">', 'config/settings_schema.json': '[]', 'sections/main-product.liquid': '1', 'sections/cart-drawer.liquid': '1', 'templates/product.json': '{}', 'locales/he.json': '{}', 'locales/en.default.json': '{}' }));
  assert.deepEqual(values(said.kind), ['Shopify theme', 'online shop']);
  assert.equal(row(said.start, 'shopify theme dev').sure, 'guess');
  assert.match(said.notes.join('\n'), /shop it is connected to/);
  assert.ok(row(said.languages, 'he') && row(said.languages, 'en'));
});

test('a WordPress plugin, and WooCommerce beside it', (t) => {
  const said = look(made(t, { 'catering-orders.php': '<?php\n/**\n * Plugin Name: Catering orders\n * Requires Plugins: woocommerce\n */\nadd_role( \'kitchen\', \'Kitchen\', array() );\n', 'includes/roles.php': "<?php\nadd_role('driver', 'Driver');\n", 'readme.txt': '=== Catering ===', '.wp-env.json': '{"port": 8890}' }));
  assert.deepEqual(values(said.kind), ['WordPress plugin', 'online shop']);
  assert.equal(row(said.kind, 'WordPress plugin').line, 3);
  assert.deepEqual(values(said.roles).sort(), ['driver', 'kitchen']);
  assert.ok(row(said.start, 'npx wp-env start'));
  assert.deepEqual(values(said.port), ['8890']);
});

test('a Django site', (t) => {
  const said = look(made(t, {
    'manage.py': '#!/usr/bin/env python', 'requirements.txt': 'Django==5.1\ndjango-allauth>=0.6\npsycopg2-binary\n', 'site_app/settings.py': "LANGUAGE_CODE = 'he'\nDATABASES = {'default': {'ENGINE': 'django.db.backends.postgresql'}}\nEMAIL_HOST = 'smtp.mail.example.com'\nALLOWED_HOSTS = ['orders.catering-firm.co.il']\n",
    'accounts/models.py': "class Role(models.TextChoices):\n    MANAGER = 'manager', 'Manager'\n    COOK = 'cook', 'Cook'\n", 'orders/templates/orders/list.html': '1', 'templates/base.html': '<html dir="rtl">', 'orders/fixtures/demo.json': '[]',
  }));
  assert.ok(row(said.kind, 'web app with people of several roles'));
  assert.equal(row(said.frameworks, 'Django').file, 'requirements.txt');
  assert.equal(row(said.start, 'python manage.py runserver').file, 'manage.py');
  assert.deepEqual(row(said.port, '8000').sure, 'guess');
  assert.deepEqual(values(said.roles).sort(), ['cook', 'manager']);
  assert.ok(row(said.sign_in, 'django-allauth') && row(said.database, 'PostgreSQL') && row(said.languages, 'he') && row(said.seeds, 'orders/fixtures/demo.json'));
  assert.ok(said.screens.areas.some((a) => a.area === 'orders'));
});

test('an Expo app', (t) => {
  const said = look(made(t, { 'package.json': { scripts: { start: 'expo start', web: 'expo start --web' }, dependencies: { expo: '53', 'react-native': '0.79', 'expo-notifications': '1' } }, 'app.json': { expo: { name: 'x' } }, 'app/(tabs)/route.tsx': '1', 'src/screens/DeliveryScreen.tsx': '1', '.maestro/first.yaml': 'x' }));
  assert.deepEqual(values(said.kind), ['mobile app']);
  assert.ok(row(said.frameworks, 'Expo') && row(said.start, 'npm run web') && row(said.start, 'npm run start') && row(said.end_to_end, 'Maestro'));
  assert.equal(row(said.reach, 'push').how, 'package expo-notifications');
});

test('a command line', (t) => {
  const said = look(made(t, { 'package.json': { bin: { portions: './bin/portions.mjs' }, dependencies: { commander: '12' } }, 'bin/portions.mjs': '1', 'src/commands/add.mjs': '1', 'README.md': '# portions' }));
  assert.deepEqual(values(said.kind), ['command line']);
  assert.equal(row(said.start, 'node ./bin/portions.mjs').sure, 'file says');
  const go = look(made(t, { 'go.mod': 'module example.com/x\n\nrequire github.com/spf13/cobra v1.8.0\n', 'main.go': 'package main', 'cmd/root.go': '1' }));
  assert.deepEqual(values(go.kind), ['command line']);
});

test('a plain static site', (t) => {
  const said = look(made(t, { 'index.html': '<!doctype html><html lang="he" dir="rtl">', 'about.html': '<html>', 'css/style.css': 'a{}' }, false));
  assert.deepEqual(values(said.kind), ['content site']);
  assert.equal(row(said.start, 'open index.html').sure, 'guess');
  assert.ok(row(said.languages, 'right to left'));
  assert.match(said.notes.join('\n'), /not in git/);
});

const KINDS = [
  ['an API without screens', { 'package.json': { scripts: { start: 'node server.js' }, dependencies: { fastify: '5' } }, 'src/routes/orders.ts': '1' }, 'API without screens'],
  ['an API of FastAPI', { 'pyproject.toml': '[project]\ndependencies = [\n  "fastapi>=0.1",\n]\n', 'main.py': '1' }, 'API without screens'],
  ['a library', { 'package.json': { name: 'x', main: 'dist/index.js', exports: './dist/index.js' }, 'src/index.ts': '1' }, 'library'],
  ['a browser extension', { 'manifest.json': { manifest_version: 3, action: { default_popup: 'popup.html' } }, 'popup.html': '1' }, 'browser extension'],
  ['an Electron app', { 'package.json': { main: 'main.js', scripts: { start: 'electron .' }, devDependencies: { electron: '33' } }, 'main.js': '1' }, 'desktop app'],
  ['a Tauri app', { 'package.json': { scripts: { dev: 'vite' }, devDependencies: { vite: '6' } }, 'src-tauri/tauri.conf.json': '{}', 'src-tauri/Cargo.toml': '[dependencies]\ntauri = "2"\n', 'index.html': '1' }, 'desktop app'],
  ['a Flutter app', { 'pubspec.yaml': 'name: x\ndependencies:\n  flutter:\n    sdk: flutter\n', 'lib/main.dart': '1', 'lib/screens/home_screen.dart': '1' }, 'mobile app'],
  ['an app for iPhone', { 'App.xcodeproj/project.pbxproj': '1', 'App/OrdersView.swift': '1' }, 'mobile app'],
  ['an app for Android', { 'app/build.gradle.kts': 'plugins { id("com.android.application") }', 'app/src/main/AndroidManifest.xml': '<manifest/>', 'app/src/main/java/x/OrdersScreen.kt': '1' }, 'mobile app'],
  ['a Shopify app', { 'package.json': { scripts: { dev: 'shopify app dev' } }, 'shopify.app.toml': 'name = "x"\n' }, 'Shopify app'],
  ['a site of content', { 'package.json': { scripts: { dev: 'astro dev' }, dependencies: { astro: '5' } }, 'src/pages/index.astro': '1', 'src/content/blog/a.md': '1' }, 'content site'],
  ['a Laravel app', { 'composer.json': { require: { 'laravel/framework': '^11' } }, artisan: '#!/usr/bin/env php', 'resources/views/orders/index.blade.php': '1' }, 'web app'],
  ['a Rails app', { Gemfile: "gem 'rails', '~> 8'\n", 'bin/rails': '1', 'app/views/orders/index.html.erb': '1' }, 'web app'],
  ['a shop of its own', { 'package.json': { scripts: { dev: 'next dev' }, dependencies: { next: '15' } }, 'app/cart/page.tsx': '1', 'app/checkout/page.tsx': '1', 'app/products/[slug]/page.tsx': '1' }, 'online shop'],
  ['a system on plain Node', { 'package.json': { scripts: { start: 'node server.js' } }, 'server.js': "http.createServer((q, r) => {}).listen(4700)", 'public/index.html': '<html lang="he">', 'public/app.js': "await fetch('/api/orders')" }, 'web app'],
  ['a system on plain Node that writes its own pages', { 'package.json': { scripts: { start: 'node src/main.mjs' } }, 'src/main.mjs': "import http from 'node:http'; http.createServer(answer)", 'src/orders/pages.mjs': 'export const list = () => `<!doctype html><form method="post">`' }, 'web app'],
  ['a shop on plain Node', { 'package.json': { scripts: { start: 'node server.js' } }, 'server.js': "createServer(); if (url === '/api/cart') x(); if (url === '/api/checkout') y();", 'public/index.html': '<html>', 'public/shop.js': "location.hash = '#/checkout'; fetch('/api/cart')" }, 'online shop'],
  ['a WordPress theme', { 'style.css': '/*\nTheme Name: Catering\n*/', 'functions.php': '<?php', 'header.php': '<?php' }, 'WordPress theme'],
];
for (const [name, files, kind] of KINDS) test(`${name} is told to be: ${kind}`, (t) => assert.ok(row(look(made(t, files)).kind, kind), JSON.stringify(look(made(t, files)).kind)));

test('what is found by a name alone is a guess, and what a file says is told so', (t) => {
  const said = look(made(t, { 'package.json': { scripts: { dev: 'vite' }, dependencies: { vite: '6', react: '19' } }, 'src/pages/Cart.tsx': '1', 'src/pages/Checkout.tsx': '1' }));
  assert.equal(row(said.kind, 'online shop').sure, 'guess');
  assert.equal(row(said.port, '5173').sure, 'guess');
  for (const list of Object.values(said)) if (Array.isArray(list)) for (const r of list) if (r.value) assert.ok(['file says', 'guess'].includes(r.sure) && r.file, JSON.stringify(r));
});

test('roles are read from the ways that people write them', (t) => {
  const ways = {
    'src/roles.ts': "export type Role = 'manager' | 'cook';\n", 'src/permissions.ts': "export const ROLES = ['driver', 'waiter'] as const;\n", 'src/auth/role.enum.ts': "export enum UserRole { Owner = 'owner', Guest = 'guest' }\n",
    'db/roles.sql': "create type user_role as enum ('clerk', 'packer');\n", 'db/schema/roles.ts': "pgEnum('member_role', ['auditor'])\n", 'app/models/user.rb': 'enum :role, { chef: 0, host: 1 }\n', 'database/seeders/RoleSeeder.php': "Role::create(['name' => 'florist']);\n",
  };
  const said = look(made(t, ways));
  assert.deepEqual(values(said.roles).sort(), ['auditor', 'chef', 'clerk', 'cook', 'driver', 'florist', 'guest', 'host', 'manager', 'owner', 'packer', 'waiter']);
  const column = look(made(t, { 'db/tables.sql': "alter table m add check (role in ('buyer', 'seller'));\n", 'src/seed.ts': "create({ role: 'washer' })\n" }));
  assert.deepEqual(values(column.roles), ['buyer', 'seller']);
  const alone = look(made(t, { 'prisma/seed.ts': "create({ role: 'washer', password: 'opensesame', name: 'somebody' })\n" }));
  assert.deepEqual(alone.roles.map((r) => [r.value, r.sure]), [['washer', 'guess']]);
});

test('a static site with a small server beside it stays a site', (t) => {
  const said = look(made(t, { 'package.json': { scripts: { start: 'npx serve .' } }, 'index.html': '<html lang="he">', 'about.html': '<html>', 'js/menu.js': 'menu.onclick = open' }));
  assert.deepEqual(values(said.kind), ['content site']);
});

test('the list where the roles are declared wins over every word beside "role"', (t) => {
  const said = look(made(t, {
    'packages/core/src/domain.ts': "/** The roles */\nexport const ROLES = [\n  'claims_clerk',\n  'manager',\n  'painter'\n] as const;\nexport const CONTACT_ROLES = ['driver', 'fleet_officer'] as const;\n",
    'packages/core/src/permissions.ts': "const ACTION_ROLES: Record<Action, readonly Role[]> = {\n  issue_invoice: ['manager'],\n  cancel_case: ['manager']\n};\n",
    'packages/db/src/seed.ts': "add({ name: 'x', role: 'payments' }, { role: 'driver' })\n",
    'tools/guard.mjs': "const refusal = role === 'member' ? a : b;\n",
    'packages/core/test/roles.test.ts': "const ROLES = ['nobody', 'somebody'];\n",
  }));
  assert.deepEqual(values(said.roles), ['claims_clerk', 'manager', 'painter']);
  assert.equal(said.roles[0].file, 'packages/core/src/domain.ts');
});

test('roles are found in a file whose name says nothing, among thousands', (t) => {
  const many = Object.fromEntries(Array.from({ length: 700 }, (_, i) => [`src/access/users/part-${i}.ts`, `export const n = ${i};\n`]));
  const said = look(made(t, { ...many, 'src/zebra/words.ts': "export type StaffRole = 'nurse' | 'doctor';\n" }));
  assert.deepEqual(values(said.roles).sort(), ['doctor', 'nurse']);
});

test('a large project brings the papers of the product, and not every paper that it has', (t) => {
  const papers = {
    'README.md': '# x', 'ROADMAP.md': '1', 'docs/STATUS.md': '1', 'docs/PROJECT.md': '1', 'docs/decisions.md': '1', 'docs/archive/status-2025-11.md': '1', 'docs/requirements/answers.md': '1',
    'design/pictures/SOURCES.md': '1', 'design/pictures/shared.txt': '1', 'design/icons/README.md': '1', 'packages/ui/README.md': '1', 'tools/README.md': '1', '.claude/skills/deploy/SKILL.md': '1',
  };
  for (let i = 1; i < 20; i += 1) papers[`docs/plans/2026-12-${String(i).padStart(2, '0')}-part.md`] = '1';
  for (let i = 1; i < 20; i += 1) papers[`docs/requirements/research-${i}.md`] = '1';
  const said = look(made(t, papers)), docs = values(said.docs);
  assert.deepEqual(docs.slice(0, 5).sort(), ['README.md', 'ROADMAP.md', 'docs/PROJECT.md', 'docs/STATUS.md', 'docs/decisions.md']);
  assert.ok(docs.length <= 10, docs.join('\n'));
  assert.ok(!docs.some((d) => /archive|pictures|icons|tools|skills/.test(d)), docs.join('\n'));
  assert.deepEqual(said.shelves.map((r) => [r.value, r.says, r.file]), [['docs/plans', '19 papers', 'docs/plans/2026-12-19-part.md'], ['docs/requirements', '20 papers', 'docs/requirements/research-9.md']]);
});

// ---- what is never said

const secret = () => `${randomBytes(6).toString('hex')}Zq${randomBytes(9).toString('hex')}7`;

/** A project in which every place that may hold a secret holds one, and the list of all of them. */
function fullOfSecrets() {
  const all = [];
  const s = (before = '') => {
    const one = before + secret();
    all.push(one, one.slice(before.length));
    return one;
  };
  const pay = packageFor('payments');
  const files = {
    '.env': `# ${s()}\nexport DATABASE_URL="postgres://orders:${s()}@db.${s().toLowerCase()}.firm-of-food.net:5432/live"\nPAYMENTS_SECRET_KEY=${s('sk_live_')}\nSMTP_PASSWORD='${s()}'\nSMS_TOKEN=${s()} # ${s()}\nEMPTY=\nMAIL_HOST=localhost\nPLAIN_WORD=hunter-two-words\nPRIVATE_KEY="-----BEGIN ${'PRIVATE'} KEY-----\n${s()}\nFAKE_NAME_${s()}=1\n-----END PRIVATE KEY-----"\nWEBHOOK_URL=https://hooks.firm-of-food.net/${s()}?token=${s()}\nPORT=43117\nHEBREW=סיסמה-בעברית\n`,
    '.env.production': `PAYMENTS_LIVE=true\nWHATSAPP_TOKEN=${s()}\n`, 'apps/web/.env.local': `AUTH_SECRET=${s()}\n`,
    'package.json': { scripts: { dev: `API_KEY=${s()} next dev --token ${s()} -p 3200`, 'seed:demo': `curl -u me:${s()} https://x:${s()}@seed.example.net/${s()}` }, dependencies: { next: '15', [pay]: '1', private: `git+https://${s()}@git.example.net/x.git` } },
    'docker-compose.yml': `services:\n  db:\n    image: postgres:16\n    environment:\n      POSTGRES_PASSWORD: ${s()}\n      - API_TOKEN=${s()}\n    command: serve --password ${s()}\n`,
    'wp-config.php': `<?php\ndefine( 'DB_PASSWORD', '${s()}' );\ndefine('DB_HOST', 'db.${s().toLowerCase()}.firm-of-food.net');\n`,
    'app/settings.py': `SECRET_KEY = '${s()}'\nEMAIL_HOST_PASSWORD = "${s()}"\nAPI = 'https://user:${s()}@api.firm-of-food.net/v1/${s()}?key=${s()}'\n`,
    'app.json': { expo: { extra: { apiKey: s(), url: `https://${s()}@o1.firm-of-food.net/5` } } }, 'shopify.app.toml': `client_id = "${s()}"\napi_secret = "${s()}"\n`,
    'config/production.json': `{"token": "${s()}", broken`, 'config/app.yml': `password: ${s()}\n  : : ${s()}\n`, 'README.md': `# x\n\npassword: ${s()}\n\n## Known issues ${s()}\n`, 'prisma/seed.ts': `create({ role: 'cook', password: '${s()}', token: "${s()}" })`,
    Makefile: `dev:\n\tTOKEN=${s()} ./run\n`, Procfile: `web: TOKEN=${s()} ./run\n`, 'src/roles.ts': `export const ROLES = ['cook']; const key = '${s()}'\n`, 'playwright.config.ts': `use: { baseURL: 'https://me:${s()}@trial.firm-of-food.net/${s()}' }`,
    'vite.config.ts': `server: { port: 5199, proxy: { '/api': 'https://live.firm-of-food.net/${s()}' } }`, 'CLAUDE.md': s(),
  };
  return { files, all: [...new Set(all)] };
}

test('no value of a secret ever comes out, wherever it stood', (t) => {
  const { files, all } = fullOfSecrets();
  for (const git of [true, false]) {
    const b = made(t, files, git);
    if (git) b.files({ '.gitignore': '.env*\n' });
    const before = printOf(b.project);
    const out = [b.raw('look'), b.raw('look', '--json'), b.raw('look', '--avoid', 'docs'), b.raw('start', '--mode', 'quick', '--language', 'en')];
    out.forEach((r) => assert.equal(r.status, 0, r.stderr));
    let said = out.map((r) => r.stdout + r.stderr).join('\n');
    const walk = (at) => readdirSync(at).forEach((n) => (statSync(path.join(at, n)).isDirectory() ? walk(path.join(at, n)) : (said += readFileSync(path.join(at, n), 'utf8'))));
    walk(b.home);
    for (const one of all) assert.ok(!said.toLowerCase().includes(one.toLowerCase()), `a secret came out: …${said.slice(Math.max(0, said.toLowerCase().indexOf(one.toLowerCase()) - 80), said.toLowerCase().indexOf(one.toLowerCase()) + 6)}`);
    for (const plain of ['hunter-two-words', 'סיסמה-בעברית', '43117', 'opensesame', 'FAKE_NAME_']) assert.ok(!said.includes(plain), plain);
    assert.equal(printOf(b.project), before, 'the project was touched');
  }
});

const LOCAL = 'looks local', REAL = 'looks real', TRYING = 'looks like a place for trying, by its name', BY_NAME = 'real, by its name', EMPTY = 'empty';

test('a variable is named, and said to look real or local', (t) => {
  const said = look(made(t, fullOfSecrets().files));
  const of = (name) => said.variables.find((v) => v.value === name);
  assert.equal(of('PAYMENTS_SECRET_KEY').looks, BY_NAME);
  assert.equal(of('DATABASE_URL').looks, REAL);
  assert.equal(of('MAIL_HOST').looks, LOCAL);
  assert.equal(of('EMPTY').looks, EMPTY);
  assert.equal(of('PAYMENTS_LIVE').looks, BY_NAME);
  assert.equal(of('PAYMENTS_SECRET_KEY').file, '.env');
  assert.equal(said.reach.find((r) => r.value === 'payments' && r.how === 'variable PAYMENTS_SECRET_KEY').looks, BY_NAME);
  assert.ok(row(said.addresses, 'live.firm-of-food.net') && row(said.addresses, 'api.firm-of-food.net'));
  assert.ok(row(said.written_in_files, 'DB_PASSWORD') && row(said.written_in_files, 'SECRET_KEY'));
  assert.match(said.notes.join('\n'), /look real/);
});

test('only what is plainly of this computer looks local; all the rest looks real, or says by its name what it is', (t) => {
  const s = secret();
  const wanted = {
    [LOCAL]: ['postgres://a:b@localhost:5432/x', 'postgres://a:b@db:5432/x', 'http://127.0.0.1:3000', 'http://[::1]:3000/x', '0.0.0.0', 'orders.local', 'http://shop.localhost:3000', 'http://host.docker.internal:80', 'mailpit', 'redis:6379', './data/orders.db', 'file:./dev.db', 'sqlite:///data/x.db', 'info', '3000', 'true', 'Asia/Jerusalem'],
    [REAL]: ['postgres://user:pass@db.something.example:5432/x', 'https://api.sms-of-food.net/send', 'smtp.firm-of-food.net', 'smtp.firm-of-food.net:587', `orders${'@'}firm-of-food.net`, 'http://10.0.0.12:8080', 'http://192.168.1.20', 'db.internal', '0500000123', `x${s}`, 'https://example.com/hook'],
    [TRYING]: ['postgres://user:pass@db-staging.something.example:5432/x', 'https://sandbox.pay-of-food.net', 'https://api.test.firm-of-food.net', 'https://dev.firm-of-food.net', 'orders.test', `${'sk_'}test_${s}`],
    [BY_NAME]: ['postgres://user:pass@db-prod.something.example:5432/x', 'https://live.firm-of-food.net', 'https://production.test-kitchen.net', `${'sk_'}live_${s}`],
    [EMPTY]: ['', '""', 'changeme', 'your-key-here', '<fill>', 'xxxx'],
  };
  const lines = [], names = new Map();
  for (const [looks, list] of Object.entries(wanted)) for (const v of list) names.set(`V${String.fromCharCode(65 + Math.floor(names.size / 26))}${String.fromCharCode(65 + (names.size % 26))}`, [looks, v]);
  for (const [name, [, v]] of names) lines.push(`${name}=${v}`);
  const said = look(made(t, { '.env': `${lines.join('\n')}\nAPP_ENV=production\nSEND_REAL_SMS=true\nDB_PASSWORD=postgres\nMAIL_PASSWORD=kT9x2\nSMS_API_URL=https://gateway.of-food.net/v1\n` }));
  const of = (name) => said.variables.find((v) => v.value === name)?.looks;
  for (const [name, [looks, v]] of names) assert.equal(of(name), looks, v);
  assert.deepEqual(['APP_ENV', 'SEND_REAL_SMS', 'DB_PASSWORD', 'MAIL_PASSWORD', 'SMS_API_URL'].map(of), [BY_NAME, BY_NAME, LOCAL, REAL, REAL]);
});

test('an address of this computer in a config file is no real one, also when its port is a variable', (t) => {
  const said = look(made(t, { 'playwright.config.ts': 'const PORT = 3100;\nexport default { use: { baseURL: `http://127.0.0.1:${PORT}` }, webServer: { url: "http://localhost:" + PORT, port: 3100 } }', 'vite.config.ts': "proxy: 'https://api.firm-of-food.net:8443/x'" }));
  assert.deepEqual(values(said.addresses), ['api.firm-of-food.net']);
});

test('a pair of a name and a value is not a key, and a secret in a file has the look of one', (t) => {
  const s = secret();
  const said = look(made(t, {
    'next.config.mjs': "headers: [{ key: 'Content-Security-Policy', value: \"default-src 'self'\" }, { key: 'X-Frame-Options', value: 'DENY' }, { key: 'Permissions-Policy-2026', value: 'x' }],\ntokenName: 'session-id', passwordLabel: 'your password here', authMode: 'cookie2',",
    'config/pay.yml': `api_secret: ${s}\nkey: ${s}\npassword_field: password\ntoken_ttl: 3600\n`,
  }));
  assert.deepEqual(said.written_in_files.map((w) => [w.value, w.file]), [['api_secret', 'config/pay.yml'], ['key', 'config/pay.yml']]);
});

test('what is closed is not opened, and is not named', (t) => {
  const files = { ...next(), 'reports/מסמך סודי.md': 'x', 'docs/reports/roles.ts': "type Role = 'hidden'", 'אפיון של הלקוח.md': 'x', 'private-notes/README.md': 'x', '.env': 'A_TOKEN=x', 'docs/plans/2026-secret.md': 'x', 'docs/Letters.md': 'x' };
  const b = made(t, files), closed = ['--avoid', 'reports,אפיון,private-notes/,.env,docs/plans,docs/*tters.md'], said = b.tool('look', ...closed) + b.tool('look', '--json', ...closed);
  for (const name of ['reports', 'סודי', 'אפיון', 'private-notes', 'hidden', 'A_TOKEN', '2026-secret', 'Letters', 'closed nothing']) assert.ok(!said.includes(name), name);
  assert.match(b.tool('look'), /אפיון/);
});

test('a name closes whatever begins with it, however its letters are written', (t) => {
  const b = made(t, { 'Réponses du client.md': 'x', 'docs/סיכום\u200f שיחה.md': 'x', 'README.md': '# x' });
  const said = b.tool('look', '--avoid', `${'Réponses'.normalize('NFD')},סיכום שיחה`);
  assert.doesNotMatch(said, /ponses|שיחה/);
  assert.match(said, /2 left closed/);
});

test('an item that closes nothing is said, first of all', (t) => {
  const b = made(t, next());
  const words = b.tool('look', '--avoid', 'docs, reprots');
  assert.match(words.split('\n').slice(0, 3).join('\n'), /"reprots" closed nothing\. Is it written as it stands\?/);
  assert.doesNotMatch(words, /"docs" closed nothing/);
  assert.deepEqual(look(b, '--avoid', 'reprots').closed_nothing, ['reprots']);
});

test('a folder that is not in git is walked without what others made, and without going out of it', (t) => {
  const b = bench(t);
  mkdirSync(path.join(b.root, 'far'));
  writeFileSync(path.join(b.root, 'far', 'AGENTS.md'), 'x');
  b.files({ 'package.json': { dependencies: { express: '5' } }, 'node_modules/next/package.json': { dependencies: { next: '15' } }, 'vendor/x/CLAUDE.md': 'x', 'הזמנות/עמוד.html': '1' });
  symlinkSync(path.join(b.root, 'far'), path.join(b.project, 'link'), 'junction');
  symlinkSync(b.project, path.join(b.project, 'loop'), 'junction');
  const said = look(b);
  assert.deepEqual(values(said.frameworks), ['Express']);
  assert.deepEqual(said.rules, []);
  assert.equal(said.screens.files, 1);
});

test('no more than four hundred files are opened, and a heavy one is left closed', (t) => {
  const many = Object.fromEntries(Array.from({ length: 450 }, (_, i) => [`packages/p${i}/package.json`, '{}']));
  const b = made(t, { ...many, 'package.json': { dependencies: { next: '15' } }, 'src/roles.ts': `type Role = 'cook'\n${'// x\n'.repeat(60_000)}` });
  const said = look(b);
  assert.ok(said.read <= 400, String(said.read));
  assert.ok(row(said.frameworks, 'Next.js'));
  assert.deepEqual(said.roles, []);
  assert.match(said.notes.join('\n'), /src\/roles\.ts.*too large/);
});

test('an empty folder is answered too', (t) => {
  const said = look(bench(t));
  assert.deepEqual(said.kind, []);
  assert.match(said.notes.join('\n'), /could not tell/);
});

test('the words for a person say the file beside each line, and how sure it is', (t) => {
  const said = made(t, next()).tool('look');
  assert.match(said, /Next\.js +\[package\.json:\d+, file says\]/);
  assert.match(said, /PAY|payments/i);
  assert.ok(Object.values(SIGN_IN.packages).includes('NextAuth'));
});

test('a file that is all spaces, or all empty lines, does not hold it up', (t) => {
  const spaces = ' '.repeat(190_000), lines = '\n'.repeat(190_000);
  const b = made(t, { 'config/a.yml': spaces, 'docker-compose.yml': lines, 'config/b.yml': `- ${spaces}`, 'app/settings.py': lines, 'src/roles.ts': spaces, 'src/seed.ts': lines, '.env': lines, 'README.md': lines, 'requirements.txt': lines, 'pyproject.toml': spaces, Makefile: lines, 'plugin.php': lines, 'style.css': spaces });
  const from = Date.now();
  look(b);
  assert.ok(Date.now() - from < 8000, `${Date.now() - from} ms`);
});
