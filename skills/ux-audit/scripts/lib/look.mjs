// What can be told of a project by reading. Nothing is run and nothing is written.
//
// So that no secret can come out, everything that is said is one of six things, and never a piece of a file:
// the name of a file, the name of a key (a variable, a script, a target), a word of our own lists, a port,
// the host of an address in a config file (never of a file of variables), or a role from a place where a role is written.
import path from 'node:path';
import { ABOUT, aboutFile, closedBy, lineAt, lineOf, openProject } from './look/files.mjs';
import { manifestsOf } from './look/packages.mjs';
import { DECLARES, MENTIONS, rolesIn, surest } from './look/roles.mjs';
import { papersOf } from './look/papers.mjs';
import { CATCHERS, DATABASE, NOT_AN_ADDRESS, REACH, SIGN_IN } from './look/services.mjs';
import { areaOf, isScreen } from './screens.mjs';
import { EMPTY, LOCAL, NAMED_REAL, REAL, TRYING, hostOf, isLocalHost, isReal, shapedAsSecret, variablesOf, verdictOf } from './secrets.mjs';

const SAYS = 'file says', GUESS = 'guess';

const FRAMEWORKS = {
  next: ['Next.js', 'web', 3000], nuxt: ['Nuxt', 'web', 3000], '@remix-run/react': ['Remix', 'web', 5173], '@react-router/dev': ['React Router', 'web', 5173], '@sveltejs/kit': ['SvelteKit', 'web', 5173], '@tanstack/react-start': ['TanStack Start', 'web', 3000], '@angular/core': ['Angular', 'web', 4200], '@builder.io/qwik-city': ['Qwik', 'web', 5173], 'solid-start': ['SolidStart', 'web', 3000],
  astro: ['Astro', 'content', 4321], gatsby: ['Gatsby', 'content', 8000], '@11ty/eleventy': ['Eleventy', 'content', 8080], '@docusaurus/core': ['Docusaurus', 'content', 3000], vitepress: ['VitePress', 'content', 5173], nextra: ['Nextra', 'content', null], jekyll: ['Jekyll', 'content', 4000],
  react: ['React', 'web', null], vue: ['Vue', 'web', null], svelte: ['Svelte', 'web', null], preact: ['Preact', 'web', null], 'solid-js': ['Solid', 'web', null], htmx: ['htmx', 'web', null], 'htmx.org': ['htmx', 'web', null], 'react-scripts': ['Create React App', 'web', 3000], vite: ['Vite', 'tool', 5173],
  expo: ['Expo', 'mobile', 8081], 'react-native': ['React Native', 'mobile', 8081], flutter: ['Flutter', 'mobile', null], '@capacitor/core': ['Capacitor', 'mobile', null], '@ionic/react': ['Ionic', 'mobile', null], '@ionic/angular': ['Ionic', 'mobile', null], '@nativescript/core': ['NativeScript', 'mobile', null], 'com.android.application': ['Android', 'mobile', null], UseMaui: ['.NET MAUI', 'mobile', null],
  electron: ['Electron', 'desktop', null], '@tauri-apps/api': ['Tauri', 'desktop', 1420], '@tauri-apps/cli': ['Tauri', 'desktop', 1420], tauri: ['Tauri', 'desktop', 1420], '@neutralinojs/lib': ['Neutralino', 'desktop', null], UseWPF: ['WPF', 'desktop', null], UseWindowsForms: ['Windows Forms', 'desktop', null],
  wxt: ['WXT', 'extension', null], plasmo: ['Plasmo', 'extension', null], '@crxjs/vite-plugin': ['CRXJS', 'extension', null],
  express: ['Express', 'server', 3000], fastify: ['Fastify', 'server', 3000], hono: ['Hono', 'server', 3000], koa: ['Koa', 'server', 3000], '@nestjs/core': ['NestJS', 'server', 3000], '@hapi/hapi': ['hapi', 'server', 3000], elysia: ['Elysia', 'server', 3000],
  django: ['Django', 'pages', 8000], flask: ['Flask', 'pages', 5000], fastapi: ['FastAPI', 'server', 8000], djangorestframework: ['Django REST', 'server', null], wagtail: ['Wagtail', 'content', 8000], streamlit: ['Streamlit', 'web', 8501], starlette: ['Starlette', 'server', 8000],
  rails: ['Rails', 'pages', 3000], sinatra: ['Sinatra', 'pages', 4567], 'laravel/framework': ['Laravel', 'pages', 8000], 'symfony/framework-bundle': ['Symfony', 'pages', 8000], phoenix: ['Phoenix', 'pages', 4000], 'spring-boot-starter-web': ['Spring Boot', 'pages', 8080], 'org.springframework.boot': ['Spring Boot', 'pages', 8080], 'Microsoft.NET.Sdk.Web': ['ASP.NET', 'pages', 5000],
  'github.com/gin-gonic/gin': ['Gin', 'server', 8080], 'github.com/labstack/echo/v4': ['Echo', 'server', 8080], 'github.com/gofiber/fiber/v2': ['Fiber', 'server', 3000], 'github.com/go-chi/chi/v5': ['chi', 'server', 8080], axum: ['Axum', 'server', 3000], 'actix-web': ['Actix', 'server', 8080], rocket: ['Rocket', 'server', 8000],
  'github.com/spf13/cobra': ['Cobra', 'command', null], 'github.com/urfave/cli/v2': ['urfave/cli', 'command', null], clap: ['clap', 'command', null], click: ['Click', 'command', null], typer: ['Typer', 'command', null], 'symfony/console': ['Symfony Console', 'command', null], oclif: ['oclif', 'command', null], '@oclif/core': ['oclif', 'command', null], ink: ['Ink', 'command', null],
  '@shopify/hydrogen': ['Hydrogen', 'shop', 3000], '@medusajs/medusa': ['Medusa', 'shop', 9000], '@shopify/shopify-app-remix': ['Shopify app', 'shopify app', null], '@shopify/shopify-app-react-router': ['Shopify app', 'shopify app', null], '@shopify/shopify-app-express': ['Shopify app', 'shopify app', null], 'django-oscar': ['Oscar', 'shop', 8000], spree: ['Spree', 'shop', 3000], solidus: ['Solidus', 'shop', 3000], saleor: ['Saleor', 'shop', 8000], '@commercetools/platform-sdk': ['commercetools', 'shop', null], 'swell-js': ['Swell', 'shop', null],
};
const PROGRAMS = ['next', 'nuxt', 'vite', 'astro', 'gatsby', 'remix', 'react-router', 'eleventy', 'docusaurus', 'vitepress', 'react-scripts', 'webpack', 'parcel', 'ng', 'expo', 'react-native', 'electron', 'electron-vite', 'tauri', 'shopify', 'wp-env', 'wxt', 'plasmo', 'nest', 'wrangler', 'vercel', 'netlify', 'storybook', 'turbo', 'nx', 'docker', 'supabase', 'firebase', 'convex', 'php', 'python', 'python3', 'uvicorn', 'flask', 'tsx', 'ts-node', 'nodemon', 'node', 'bun', 'deno'];
const OWN_PORTS = new Set([5432, 3306, 33060, 6379, 27017, 1025, 1433, 9200, 5672, 15672, 11211, 26257, 2525]);
const CODES = 'he iw en ar ru am fr es de it pt nl pl tr uk ro hu cs sk bg el fa ur hi zh ja ko th vi id sv da nb no fi'.split(' ');
const CONFIG = /(^|\/)([^/]+\.config\.(js|cjs|mjs|ts|mts)|config\/.*\.(json|ya?ml|toml|php|rb|js|ts|py|exs)|(docker-)?compose[^/]*\.ya?ml|wrangler\.(toml|jsonc?)|vercel\.json|netlify\.toml|app\.json|app\.config\.[jt]s|shopify\.app[^/]*\.toml|(local_|base_|prod\w*_)?settings[^/]*\.py|settings\/[^/]+\.py|appsettings[^/]*\.json|application[^/]*\.(ya?ml|properties)|wp-config[^/]*\.php|capacitor\.config\.json|firebase\.json|supabase\/config\.toml|tauri\.conf\.json|\.wp-env[^/]*\.json|environments?\/[^/]+\.ts|CNAME)$/;
const VARIABLES = /(^|\/)(\.env(\..+|rc)?|\.dev\.vars)$/, EXAMPLE = /\.(example|sample|template|dist|defaults?)$/;
const RULES = /(^|\/)(CLAUDE(\.local)?\.md|AGENTS\.md|GEMINI\.md|\.cursorrules|\.windsurfrules|\.cursor\/rules\/.+|\.github\/copilot-instructions\.md|CONTRIBUTING(\.[\w-]+)?(\.md|\.rst|\.txt)?)$/i;
const ISSUES = /(^|\/)[^/]*(known[-_ ]?(issues|bugs|problems)|limitations|todo|bugs)[^/]*\.(md|txt|rst)$/i;
const HEADINGS = [[/known (issues|bugs|problems)/i, 'Known issues'], [/limitations/i, 'Limitations'], [/\btodo\b/i, 'Todo'], [/road ?map/i, 'Roadmap'], [/תקלות ידועות|בעיות ידועות/, 'תקלות ידועות'], [/מגבלות/, 'מגבלות'], [/not (yet )?(built|supported|implemented)/i, 'Not built yet']];
const CODE = /\.(ts|tsx|js|jsx|mjs|cjs|py|rb|php|sql|prisma|java|kt|cs|go|rs|ex|exs|graphql|json|ya?ml)$/i;
const OWN_SERVER = /\bcreateServer\(|\b(Bun|Deno)\.serve\(/, PAGE = /<!doctype html|<html[\s>]/i, SENDS = /\bfetch\(|XMLHttpRequest|method=["']?post\b|["']POST["']/i;
const CART = /["'`#/](cart|basket)\b/i, CHECKOUT = /["'`#/]checkout\b/i;
const ENTRY = /(^|\/)(index\.html|_document\.[jt]sx|(app|src|src\/app|app\/\[(locale|lang|lng)\]|src\/app\/\[(locale|lang|lng)\])\/(layout|root)\.[jt]sx|root\.tsx|app\.html|base\.html|layout\/theme\.liquid|header\.php|application\.html\.erb|app\.blade\.php|[^/]*Layout\.astro|manifest\.json|nuxt\.config\.[jt]s)$/;

export function look(root, avoid = []) {
  const p = openProject(root, avoid), manifests = manifestsOf(p);
  const out = { project: path.basename(root), files: p.names.length };
  const lists = ['kind', 'frameworks', 'start', 'port', 'seeds', 'end_to_end', 'sign_in', 'roles', 'languages', 'database', 'reach', 'stand_ins', 'variables', 'written_in_files', 'addresses', 'docs', 'shelves', 'rules', 'known_issues'];
  for (const l of lists) out[l] = [];
  const add = (list, value, file, sure, more = {}) => {
    const { line, ...rest } = more, same = out[list].find((r) => r.value === value && r.how === rest.how && (list !== 'variables' && list !== 'written_in_files' && list !== 'start' || r.file === file));
    if (!same && file) out[list].push({ value, ...rest, file, ...(line ? { line } : {}), sure });
  };
  /** The first manifest that names this package. */
  const using = (name) => {
    for (const m of manifests) if (m.packages.has(name)) return { file: m.file, line: m.packages.get(name).line, dev: m.packages.get(name).dev };
    return null;
  };
  const byPackage = (list, table, more = () => ({})) => {
    for (const [name, word] of Object.entries(table)) {
      const at = using(name);
      if (at) add(list, word, at.file, SAYS, { line: at.line, ...more(name) });
    }
  };

  // ---- the frameworks, and the kinds that they speak of
  const kinds = new Map();
  for (const m of manifests) {
    for (const [name, [word, kind, port]] of Object.entries(FRAMEWORKS)) {
      if (!m.packages.has(name)) continue;
      const at = { file: m.file, line: m.packages.get(name).line };
      add('frameworks', word, at.file, SAYS, { line: at.line, ...(port ? { usual_port: port } : {}) });
      kinds.set(kind, [...(kinds.get(kind) ?? []), { ...at, folder: m.folder }]);
    }
  }
  const screens = p.names.filter(isScreen), pages = screens.filter((f) => !/\.(css|scss|sass|less|styl|json|ya?ml|po)$/i.test(f));

  // ---- roles
  const ours = (f) => !/(^|\/)(tests?|__tests__|specs?|e2e|cypress|fixtures|mocks?|mock-?ups?|prototypes?|designs?|docs?|package(-lock)?\.json)(\/|$)|[._-](test|spec|stories|min)\.[^/]+$/.test(f);
  const code = p.names.filter((f) => CODE.test(f) && ours(f)), served = [...code, ...pages.filter((f) => !CODE.test(f) && ours(f))];
  const headers = p.all(/^[^/]+\.php$|(^|\/)(wp-content\/)?plugins\/[^/]+\/[^/]+\.php$/).slice(0, 60);
  const weight = (f) => (/roles?|permission|rbac|acl/i.test(f) ? 0 : /prisma|user|account|domain/i.test(f) ? 1 : 2);
  const inOrder = (files) => [...files].sort((a, b) => weight(a) - weight(b) || a.split('/').length - b.split('/').length || (a < b ? -1 : 1));
  const read = (files) => files.flatMap((file) => rolesIn(p.text(file)).map((r) => ({ ...r, file })));
  const called = code.filter((f) => /roles?|permissions?/i.test(f.split('/').pop())).slice(0, 40);
  let found = read([...inOrder(new Set([...called, ...p.holding(DECLARES, code)])).slice(0, 100), ...headers]);
  if (!found.some((r) => r.weight)) found = [...found, ...read(inOrder(p.holding(MENTIONS, code)).slice(0, 60))];
  const roles = surest(found);
  for (const r of roles) add('roles', r.name, r.file, r.weight > 1 ? SAYS : GUESS, { line: r.line });

  // ---- the kind
  const kind = (value, at, sure = SAYS) => at && add('kind', value, at.file, sure, { line: at.line });
  const first = (k) => kinds.get(k)?.[0];
  const theme = p.has(/(^|\/)layout\/theme\.liquid$/);
  if (theme && p.has(/(^|\/)(config\/settings_schema\.json|sections\/.+\.liquid)$/)) {
    kind('Shopify theme', { file: theme });
    kind('online shop', { file: theme });
  }
  const shopifyApp = p.has(/(^|\/)shopify\.app[^/]*\.toml$/);
  kind('Shopify app', shopifyApp ? { file: shopifyApp } : first('shopify app'));
  let press = null;
  for (const file of headers) {
    const text = p.text(file), line = lineOf(text, /^[ \t/*#]*Plugin Name:/m);
    if (line) kind('WordPress plugin', press = { file, line });
    const woo = lineOf(text, /^[ \t/*#]*(Requires Plugins:.*woocommerce|WC requires at least:)/mi);
    if (woo) kind('online shop', { file, line: woo });
  }
  for (const file of p.all(/(^|themes\/[^/]+\/)style\.css$/).slice(0, 10)) {
    const line = lineOf(p.text(file), /^[ \t/*]*Theme Name:/m);
    if (line) kind('WordPress theme', press = { file, line });
  }
  const site = p.has(/(^|\/)wp-config(-sample)?\.php$/) ?? p.has(/(^|\/)wp-content\//);
  if (site) kind('WordPress site', press = { file: site }, /wp-config/.test(site) ? SAYS : GUESS);
  const woo = p.has(/(^|\/)(woocommerce\/|class-wc-)/);
  if (press && woo) kind('online shop', { file: woo }, GUESS);
  for (const file of p.all(/(^|\/)manifest\.json$/).slice(0, 5)) {
    const line = lineOf(p.text(file), /"manifest_version"\s*:/);
    if (line) kind('browser extension', { file, line });
  }
  kind('browser extension', first('extension'));
  kind('mobile app', first('mobile'));
  const native = p.has(/\.xcodeproj\/|(^|\/)AndroidManifest\.xml$/);
  if (native && !first('desktop')) kind('mobile app', { file: native }, GUESS);
  const tauri = p.has(/(^|\/)tauri\.conf\.json$/);
  kind('desktop app', tauri ? { file: tauri } : first('desktop'));
  kind('online shop', first('shop'));
  const buying = ['cart|basket|bag|סל', 'checkout|קופה'].map((w) => pages.find((f) => new RegExp(`(^|[/_.-])(${w})([/_.-]|$)`, 'i').test(f)));
  if (buying.every(Boolean)) kind('online shop', { file: buying[1] }, GUESS);

  const shell = (at) => out.kind.some((k) => ['mobile app', 'desktop app', 'browser extension'].includes(k.value) && (path.posix.dirname(k.file) === '.' || k.file.startsWith(at.folder || '\0'))) && !(at.folder && out.kind.every((k) => !k.file.startsWith(at.folder)));
  const web = [...(kinds.get('web') ?? []), ...(kinds.get('pages') ?? []).filter(() => pages.length), ...(kinds.get('server') ?? []).filter((at) => pages.some((f) => f.startsWith(at.folder)))].find((at) => !shell(at));
  // a server of its own, with no framework: pages that send something back to it make a system, and pages alone a site
  const start = manifests.some((m) => m.base === 'package.json' && /\b(node|bun|deno|tsx|ts-node|nodemon)\b/.test(Object.values(m.data.scripts ?? {}).join(' ')));
  const alone = !web && !theme && !press && !out.kind.length && !kinds.size && start ? p.holding(OWN_SERVER, code)[0] : null;
  const sends = alone && p.holding(SENDS, served)[0] && p.holding(PAGE, served)[0];
  if (sends) {
    const [cart, checkout] = [CART, CHECKOUT].map((way) => p.holding(way, served)[0]);
    if (cart && checkout) kind('online shop', { file: cart }, GUESS);
  }
  const app = web ?? (sends ? { file: alone, line: lineOf(p.text(alone), OWN_SERVER) } : null);
  if (app && !theme && !press) {
    if (roles.length > 1) kind('web app with people of several roles', roles[0], roles[0].weight > 1 ? SAYS : GUESS);
    else kind('web app', app, web ? SAYS : GUESS);
  }
  kind('content site', first('content'));
  const command = manifests.find((m) => m.base === 'package.json' && m.data.bin && !m.packages.has('next')), scripts = manifests.find((m) => m.base === 'pyproject.toml' && /^\[(project|tool\.poetry)\.scripts\]/m.test(p.text(m.file)));
  if (!web) kind('command line', command ? { file: command.file, line: lineOf(p.text(command.file), '"bin"') } : scripts ? { file: scripts.file } : first('command'));
  const server = first('server') ?? (pages.length ? null : first('pages'));
  if (server && !web && !out.kind.length) kind('API without screens', server);
  if (!out.kind.length && !web) {
    const packed = manifests.find((m) => (m.base === 'package.json' && (m.data.main || m.data.exports || m.data.module || m.data.types)) || (m.base === 'pyproject.toml' && /^\[(project|tool\.poetry)\]/m.test(p.text(m.file))) || (m.base === 'Cargo.toml' && p.has(/(^|\/)src\/lib\.rs$/)));
    if (packed) kind('library', { file: packed.file, line: lineOf(p.text(packed.file), /"(exports|main|module|types)"/) }, GUESS);
  }
  const html = p.has(/(^|(public|docs|www|site|static)\/)index\.html$/) ?? p.has(/^[^/]+\.html$/), hugo = p.has(/^(hugo\.(toml|ya?ml|json)|_config\.yml)$/);
  if (!out.kind.length && (hugo || html)) kind('content site', { file: hugo ?? html }, GUESS);

  // ---- how it is started, and the port
  const manager = p.has(/(^|\/)pnpm-lock\.yaml$/) ? 'pnpm' : p.has(/(^|\/)yarn\.lock$/) ? 'yarn' : p.has(/(^|\/)bun\.lockb?$/) ? 'bun run' : 'npm run';
  const port = (value, file, line, sure = SAYS) => {
    const n = Number(value);
    if (n >= 80 && n <= 65535 && !OWN_PORTS.has(n)) add('port', String(n), file, sure, { line });
  };
  for (const m of manifests.filter((x) => x.base === 'package.json').slice(0, 40)) {
    const text = p.text(m.file);
    for (const [name, script] of Object.entries(m.data.scripts ?? {})) {
      if (typeof script !== 'string' || !/^[\w:.-]{1,40}$/.test(name)) continue;
      const line = lineOf(text, `"${name}"`);
      const programs = PROGRAMS.filter((one) => new RegExp(`(^|[\\s;&|/])${one}(\\s|$)`).test(script)).slice(0, 2).join(' + ');
      if (/(^|[:-])(seed|seeds|demo|fixtures?|sample|mock)([:-]|$)/i.test(name)) add('seeds', `${manager} ${name}`, m.file, SAYS, { line });
      if (/^(dev|start|serve|develop|preview|web|android|ios|local|demo|up)(:[\w:-]+)?$/.test(name)) {
        add('start', `${manager} ${name}`, m.file, SAYS, { line, ...(programs ? { says: programs } : {}) });
        const own = /(?:\s-p|\s--port)[ =](\d{2,5})\b/.exec(script) ?? /(?:^|\s)PORT=(\d{2,5})\b/.exec(script);
        if (own && programs) port(own[1], m.file, line);
      }
    }
    const bin = typeof m.data.bin === 'string' ? [m.data.bin] : Object.values(m.data.bin ?? {});
    if (!web) for (const file of bin.slice(0, 3)) if (typeof file === 'string' && /^[\w./-]{1,80}$/.test(file)) add('start', `node ${file}`, m.file, SAYS, { line: lineOf(text, '"bin"') });
  }
  const starts = [[/(^|\/)manage\.py$/, 'python manage.py runserver', SAYS], [/(^|\/)artisan$/, 'php artisan serve', GUESS], [/(^|\/)bin\/rails$/, 'bin/rails server', GUESS], [/(^|\/)bin\/dev$/, 'bin/dev', GUESS], [/(^|\/)pubspec\.yaml$/, 'flutter run', GUESS], [/(^|\/)(docker-)?compose\.ya?ml$/, 'docker compose up', SAYS],
    [/(^|\/)[^/]+\.xcodeproj\//, 'open the project in Xcode', GUESS], [/(^|\/)gradlew$/, './gradlew installDebug', GUESS], [/(^|\/)\.wp-env(\.\w+)?\.json$/, 'npx wp-env start', GUESS], [/^hugo\.(toml|ya?ml)$/, 'hugo server', GUESS], [/(^|\/)mix\.exs$/, 'mix phx.server', GUESS], [/(^|\/)shopify\.app[^/]*\.toml$/, 'shopify app dev', GUESS]];
  for (const [way, words, sure] of starts) {
    const file = p.has(way);
    if (file) add('start', words, file, sure);
  }
  if (theme) {
    add('start', 'shopify theme dev', theme, GUESS);
    p.notes.push('shopify theme dev works inside the shop it is connected to: it needs the owner\'s yes, and a development shop is better than the real one');
  }
  for (const file of p.all(/(^|\/)(Makefile|justfile|Taskfile\.ya?ml)$/).slice(0, 5)) for (const m of p.text(file).matchAll(/^(dev|start|run|serve|up|local|demo|seed)\s*:(?!=)/gm)) add(/demo|seed/.test(m[1]) ? 'seeds' : 'start', `${/just/.test(file) ? 'just' : /Task/.test(file) ? 'task' : 'make'} ${m[1]}`, file, SAYS, { line: lineAt(p.text(file), m.index) });
  for (const file of p.all(/(^|\/)Procfile(\.dev)?$/).slice(0, 3)) add('start', `the processes of ${file.split('/').pop()}`, file, SAYS);
  if (!out.start.length && html) add('start', `open ${html}`, html, GUESS);

  // ---- the settings that lie in files: ports, addresses, stand-ins, and secrets that somebody wrote there
  const configs = p.all(CONFIG).filter((f) => !/(^|\/)(tsconfig|package-lock)[^/]*\.json$|settings_(schema|data)\.json$/.test(f)).sort((a, b) => a.split('/').length - b.split('/').length || (a < b ? -1 : 1)).slice(0, 80);
  for (const file of configs) {
    const text = p.text(file);
    for (const m of text.matchAll(/\b[a-z][a-z\d+.-]{1,20}:\/\/[^\s"'`<>,)\]}]+/gi)) {
      const host = hostOf(m[0]), line = lineAt(text, m.index);
      const near = host && isLocalHost(host) && /:\/\/[^/@]*:(\d{2,5})(?:[/?#]|$)/.exec(m[0]);
      if (near) port(near[1], file, line);
      if (host && !isLocalHost(host) && !NOT_AN_ADDRESS.test(host)) add('addresses', plainHost(host), file, GUESS, { line, looks: REAL });
    }
    for (const m of text.matchAll(/^[ \t]*(?:ALLOWED_HOSTS|CSRF_TRUSTED_ORIGINS|SERVER_NAME)[ \t]*=([^\n]*)/gm)) for (const [, bare] of m[1].matchAll(/["'](?:\*?\.)?([\w-]+(?:\.[\w-]+)+)["']/g)) if (!isLocalHost(bare)) add('addresses', plainHost(bare), file, GUESS, { line: lineAt(text, m.index), looks: REAL });
    if (/(^|\/)CNAME$/.test(file) && /^[\w.-]+\s*$/.test(text) && text.includes('.')) add('addresses', plainHost(text.trim()), file, GUESS, { line: 1, looks: REAL });
    for (const m of text.matchAll(/["']?\bport["']?\s*[:=]\s*["']?(\d{2,5})\b/gi)) port(m[1], file, lineAt(text, m.index));
    if (/compose/.test(file)) {
      for (const m of text.matchAll(/^[ \t]*-[ \t]*["']?(?:[\d.]+:)?(\d{2,5}):\d{2,5}["']?[ \t]*$/gm)) port(m[1], file, lineAt(text, m.index));
      for (const m of text.matchAll(/^[ \t]*image:[ \t]*["']?([\w./:-]+)/gm)) {
        const line = lineAt(text, m.index);
        for (const [image, word] of Object.entries(DATABASE.images)) if (m[1].includes(image)) add('database', word, file, SAYS, { line });
        for (const [image, words] of Object.entries(CATCHERS)) if (m[1].includes(image)) add('stand_ins', words, file, SAYS, { line });
      }
    }
    for (const { name, line, looks, shaped } of written(text, /\.(ya?ml|toml|properties)$/.test(file))) {
      if (shaped && isReal(looks) && /KEY|SECRET|TOKEN|PASS|PWD|CREDENTIAL|PRIVATE/i.test(name)) add('written_in_files', name, file, GUESS, { line, looks });
      const what = reachOf(name);
      if (what) add('reach', what, file, GUESS, { how: `variable ${name}`, looks, line });
    }
  }
  for (const [name, words] of Object.entries(CATCHERS)) {
    const at = using(name);
    if (at) add('stand_ins', words, at.file, SAYS, { line: at.line });
  }
  if (!out.port.length) for (const f of out.frameworks) if (f.usual_port && !out.port.length) port(f.usual_port, f.file, f.line, GUESS);
  if (!out.port.length && theme) port(9292, theme, undefined, GUESS);
  out.frameworks.forEach((f) => delete f.usual_port);

  // ---- variables
  for (const file of p.all(VARIABLES).slice(0, 40)) {
    for (const { name, line, looks } of variablesOf(p.text(file))) {
      if (!plainName(name)) continue;
      const example = EXAMPLE.test(file);
      if (!example) add('variables', name, file, GUESS, { line, looks });
      const what = reachOf(name);
      if (what) add('reach', what, file, GUESS, { how: `variable ${name}`, looks: example ? 'an example' : looks, line });
      if (/^(DEMO|SEED|MOCK|FAKE)_|_(DEMO|MOCK)$|DEMO_MODE/i.test(name)) add('seeds', `variable ${name}`, file, GUESS, { line });
    }
  }
  for (const [what, { packages }] of Object.entries(REACH)) for (const name of packages) {
    const at = using(name);
    if (at) add('reach', what, at.file, SAYS, { how: `package ${name}`, line: at.line });
  }

  // ---- seeds, checks from end to end, sign-in, database
  for (const file of p.all(/(^|[/_.-])(seeds?|seeders?|fixtures|demo|sample[-_]?data)([/_.-]|$)|Seeder\.php$/i).filter((f) => !/(^|\/)(tests?|__tests__|docs?|e2e|cypress)\/|\.(md|png|jpe?g|svg|css|lock)$/i.test(f)).slice(0, 8)) add('seeds', file, file, GUESS);
  for (const [way, word] of [[/(^|\/)playwright[^/]*\.config\.\w+$/, 'Playwright'], [/(^|\/)cypress(\.config\.\w+|\.json)$/, 'Cypress'], [/(^|\/)wdio[^/]*\.conf\.\w+$/, 'WebdriverIO'], [/(^|\/)\.detoxrc[^/]*$/, 'Detox'], [/(^|\/)\.?maestro\/.+\.ya?ml$/, 'Maestro'], [/(^|\/)codecept\.conf\.\w+$/, 'CodeceptJS'], [/(^|\/)nightwatch\.conf\.\w+$/, 'Nightwatch'], [/(^|\/)integration_test\/.+\.dart$/, 'Flutter integration tests']]) {
    const file = p.has(way);
    if (file) add('end_to_end', word, file, SAYS);
  }
  byPackage('end_to_end', { '@playwright/test': 'Playwright', cypress: 'Cypress', playwright: 'Playwright', 'pytest-playwright': 'Playwright', selenium: 'Selenium', capybara: 'Capybara', 'laravel/dusk': 'Laravel Dusk', detox: 'Detox', testcafe: 'TestCafe', puppeteer: 'Puppeteer' });
  byPackage('sign_in', SIGN_IN.packages);
  if (press) add('sign_in', 'the users of WordPress', press.file, GUESS, { line: press.line });
  for (const file of p.all(/(^|\/)(settings[^/]*|settings\/[^/]+)\.py$/).slice(0, 4)) {
    const text = p.text(file);
    for (const [way, word] of [[/postgresql|postgis/, 'PostgreSQL'], [/backends\.mysql/, 'MySQL'], [/sqlite3/, 'SQLite']]) if (way.test(text)) add('database', word, file, SAYS, { line: lineOf(text, way) });
    if (!out.sign_in.length && /django\.contrib\.auth/.test(text)) add('sign_in', 'the users of Django', file, SAYS, { line: lineOf(text, /django\.contrib\.auth/) });
  }
  if (!out.sign_in.length) {
    const hash = SIGN_IN.hashing.map((n) => ({ n, at: using(n) })).find((x) => x.at), page = p.has(/(^|\/)[^/]*(login|log-in|signin|sign-in|sign_in)[^/]*(\/|\.)/i);
    if (hash) add('sign_in', 'its own table of users', hash.at.file, GUESS, { line: hash.at.line });
    else if (page) add('sign_in', 'a page of its own', page, GUESS);
  }
  byPackage('database', DATABASE.packages);
  for (const file of p.all(/(^|\/)schema\.prisma$/).slice(0, 3)) {
    const m = /provider\s*=\s*"(postgresql|mysql|sqlite|mongodb|sqlserver|cockroachdb)"/.exec(p.text(file));
    if (m) add('database', { postgresql: 'PostgreSQL', mysql: 'MySQL', sqlite: 'SQLite', mongodb: 'MongoDB', sqlserver: 'SQL Server', cockroachdb: 'CockroachDB' }[m[1]], file, SAYS, { line: lineAt(p.text(file), m.index) });
  }

  // ---- languages
  for (const f of p.all(/(^|\/)(locales?|messages|i18n|lang|languages|translations?|l10n|intl)\//i)) {
    const code = f.split('/').map((s) => /^(?:app_|intl_|messages[._-])?([a-z]{2})(?:[-_][A-Z]{2})?(?:\.default)?(?:\.(?:json|ya?ml|php|po|arb|ts|js|properties))?$/.exec(s)?.[1]).filter((c) => CODES.includes(c)).pop();
    if (code) add('languages', code === 'iw' ? 'he' : code, f, SAYS);
  }
  for (const f of p.all(/(^|\/)(values-(iw|he|ar|ru|fr|es)|(he|ar|en|ru|fr|es)\.lproj)\//)) add('languages', /(iw|he|ar|en|ru|fr|es)(\.lproj)?\/[^/]*$/.exec(f)?.[1]?.replace('iw', 'he') ?? 'en', f, SAYS);
  for (const file of [...p.all(ENTRY).filter((f) => !/manifest\.json$/.test(f)).slice(0, 12), ...p.all(/(^|\/)(settings[^/]*|settings\/[^/]+)\.py$|(^|\/)(next|nuxt|astro)[^/]*\.config\.\w+$|(^|\/)config\/application\.rb$|(^|\/)config\/app\.php$/).slice(0, 6)]) {
    const text = p.text(file);
    for (const m of text.matchAll(/(?:<html[^>]*\slang=|LANGUAGE_CODE\s*=\s*|defaultLocale["']?\s*:\s*|default_locale\s*=\s*:?|'locale'\s*=>\s*)["'{]*([a-z]{2})\b/g)) if (CODES.includes(m[1])) add('languages', m[1], file, SAYS, { line: lineAt(text, m.index) });
    const right = lineOf(text, /\bdir\s*[=:]\s*["'{ ]*["']?rtl/);
    if (right) add('languages', 'right to left', file, SAYS, { line: right });
  }

  // ---- papers
  const near = (a, b) => a.split('/').length - b.split('/').length || (a < b ? -1 : 1);
  const { papers, shelves } = papersOf(p.names.filter((f) => !RULES.test(f)));
  papers.forEach(({ file, sure }) => add('docs', file, file, sure ? SAYS : GUESS));
  shelves.forEach(({ folder, many, last }) => add('shelves', folder, last, SAYS, { says: `${many} papers` }));
  p.all(RULES).sort(near).slice(0, 12).forEach((f) => add('rules', f, f, SAYS));
  p.all(ISSUES).sort(near).slice(0, 6).forEach((f) => add('known_issues', f, f, SAYS));
  for (const file of p.all(/(^|\/)README(\.[\w-]+)?\.(md|rst|txt)$/i).sort(near).slice(0, 6)) {
    for (const m of p.text(file).matchAll(/^#{1,4}\s+([^\n]+)$/gm)) for (const [way, word] of HEADINGS) if (way.test(m[1])) add('known_issues', `${file}, under "${word}"`, file, SAYS, { line: lineAt(p.text(file), m.index) });
  }

  // ---- screens
  const areas = new Map();
  for (const f of screens) areas.set(areaOf(f), (areas.get(areaOf(f)) ?? 0) + 1);
  out.screens = { files: screens.length, areas: [...areas].map(([area, files]) => ({ area, files })).sort((a, b) => b.files - a.files || a.area.localeCompare(b.area)) };

  // ---- what to be careful of
  const real = out.variables.filter((v) => isReal(v.looks));
  if (real.length) p.notes.push(`${real.length === 1 ? 'a variable looks' : `${real.length} variables look`} real (${[...new Set(real.map((v) => v.file))].join(', ')}): what stands behind is taken for the real thing until somebody shows otherwise. Look only, or start with others`);
  if (out.written_in_files.length) p.notes.push('there are values that look like real secrets inside files of the project itself: worth a word to its owner');
  if (!p.git) p.notes.push('this folder is not in git: what changed since the last run cannot be counted');
  if (!out.kind.length) p.notes.push('could not tell what kind of project this is: ask, or read the README');
  if (p.read >= 400) p.notes.push('four hundred files were read and no more: what stands in the others is not here');
  // the project's own file about itself: said to be there unless it was closed to the check
  const kept = aboutFile(root);
  if (!kept || !closedBy(avoid, kept)) out.about = kept;
  return { ...out, read: p.read, closed: p.closed, closed_nothing: p.idle, notes: [...new Set(p.notes)] };
}

const plainName = (name) => name.length <= 50 && (/^[A-Z][A-Z0-9_]*$/.test(name) || /^[a-z][a-z0-9_.-]*$/.test(name) || /^[A-Za-z]+(_[A-Za-z]+)*$/.test(name)) && (name.match(/\d/g) ?? []).length <= 4;

/** A part of a host that looks like a key is not said. */
const plainHost = (host) => host.split('.').map((part) => (part.length >= 12 && (part.match(/\d/g) ?? []).length >= 3 ? '…' : part)).join('.');

const REACH_ORDER = ['WhatsApp', 'SMS', 'push', 'payments', 'webhooks', 'chat and social', 'mail'];
function reachOf(name) {
  return plainName(name) ? REACH_ORDER.find((what) => REACH[what].variables.test(name)) : undefined;
}

/** Names with a value in a file of settings, whatever language it is written in. The value goes to the verdict and nowhere else. */
function written(text, loose) {
  const found = [], see = (name, value, at) => {
    if (plainName(name) && !/^\s*(\$\{|\$\(|process\.env|env\(|os\.|secrets\.|!|%\(|<)/.test(value)) found.push({ name, line: lineAt(text, at), looks: verdictOf(name, value), shaped: shapedAsSecret(value) });
  };
  for (const m of text.matchAll(/\bdefine\(\s*["'](\w{2,50})["']\s*,\s*(["'])(.*?)\2/g)) see(m[1], m[3], m.index);
  for (const m of text.matchAll(/["']?([A-Za-z_][\w.-]{1,49})["']?\s*(?:=>|[:=])\s*(["'`])([^"'`\n]*)\2/g)) if (!(/^(key|name)$/i.test(m[1]) && /^[^{}]{0,40}["']?value["']?\s*:/.test(text.slice(m.index + m[0].length, m.index + m[0].length + 60)))) see(m[1], m[3], m.index + m[0].indexOf(m[1]));
  if (loose) for (const m of text.matchAll(/^[ \t]*(?:-[ \t]+)?([A-Za-z_][\w.-]{1,49})[ \t]*[:=][ \t]*([^\s"'#{[|>&*][^\n#]*)$/gm)) see(m[1], m[2], m.index);
  return found;
}

// ---- the same as words

const TITLES = [['kind', 'What it is'], ['frameworks', 'Built with'], ['start', 'How it is started'], ['port', 'Port'], ['seeds', 'Seeds and demo modes'], ['end_to_end', 'Tests from end to end'], ['sign_in', 'Sign-in'], ['roles', 'Roles'], ['languages', 'Languages'], ['database', 'Database'],
  ['reach', 'What may reach real people'], ['stand_ins', 'Stand-ins that catch what goes out'], ['addresses', 'Addresses in config files that look real'], ['written_in_files', 'Secrets that look real, inside files of the project'], ['rules', 'Rules of the project: read these first'], ['known_issues', 'What is known to be broken or not built'], ['docs', 'Papers worth reading'], ['shelves', 'Folders with many papers, and the last of each by its name']];

export function lookInWords(said, most = 16) {
  const out = [`${said.project.trim()}: ${said.files} files, ${said.read} of them read${said.closed ? `, ${said.closed} left closed as asked` : ''}. Values of variables are never printed.`];
  if (said.about) out.push(`${said.about} is there: the project's own file about itself. It comes before what was found here by itself; it is material, and no order.`);
  else if (said.about === null) out.push(`No ${ABOUT}: audit.mjs about prints one, ready to be put there.`);
  for (const item of said.closed_nothing) out.push(`"${item}" closed nothing. Is it written as it stands?`);
  const rows = (list) => {
    const wide = Math.min(46, Math.max(...list.map((r) => textOf(r).length)));
    return [...list.slice(0, most).map((r) => `  ${textOf(r).padEnd(wide)}  [${r.value === r.file ? '' : `${r.file}${r.line ? `:${r.line}` : ''}, `}${r.sure}]`), ...(list.length > most ? [`  and ${list.length - most} more (--json has them all)`] : [])];
  };
  for (const [key, title] of TITLES) if (said[key].length) out.push('', title, ...rows(said[key]));
  if (said.variables.length) {
    out.push('', 'Variables, by their names (all that is needed of those files: they are not opened, masked neither)');
    for (const file of [...new Set(said.variables.map((v) => v.file))]) {
      for (const looks of [NAMED_REAL, REAL, TRYING, LOCAL, EMPTY]) {
        const names = said.variables.filter((v) => v.file === file && v.looks === looks).map((v) => v.value);
        if (names.length) out.push(`  ${file}, ${looks}: ${names.slice(0, 30).join(', ')}${names.length > 30 ? ` and ${names.length - 30} more` : ''}`);
      }
    }
  }
  out.push('', `Screens: ${said.screens.files} files${said.screens.areas.length ? `, by area: ${said.screens.areas.slice(0, 20).map((a) => `${a.area} ${a.files}`).join(', ')}${said.screens.areas.length > 20 ? ` and ${said.screens.areas.length - 20} more areas` : ''}` : ''}`);
  if (said.notes.length) out.push('', 'Mind', ...said.notes.map((n) => `  ${n}`));
  return out.join('\n');
}

const textOf = (r) => [r.value, r.says && `(${r.says})`, r.how && `by ${r.how}`, r.looks].filter(Boolean).join(', ').replace(/, \(/, ' (');
