// The places of a product that a person can come to, and the parts they make. By the names of files, and by the addresses written in the code.
import { NEVER, areaOf, isScreen } from '../screens.mjs';

/** Folders of drafts, of letters and of pieces: what lies there is no page of the product. */
const APART = /(^|\/)(designs?|docs?|mock-?ups?|prototypes?|e?mails?|mailers?|layouts?|partials|includes|components?|snippets|sections|shared|errors?)\//i;
const FILE = '\\.(?:tsx|jsx|ts|js|mdx?)$', TEMPLATE = '\\.(?:html\\.erb|html\\.heex|blade\\.php|html?|erb|haml|slim|twig|ejs|hbs|pug|njk|j2|jinja2?|cshtml|php)$';
const own = (words) => words;
/** The flat names of Remix: a dot is a slash, and what begins with a line below is a frame and no part of the address. */
const flat = (name) => name.replace(/\/route$/, '').split(/[./]/).filter((s) => !s.startsWith('_')).join('/');

/** Frameworks in which the place of a file is the address of a page. `$1` is the app that it belongs to, `$2` the address. */
const BY_PLACE = [
  [new RegExp(`^(.*?)(?:^|/)(?:src/)?app/((?:.*/)?)page${FILE}`), own],
  [/^(.*?)(?:^|\/)(?:src\/)?routes\/((?:.*\/)?)\+page\.(?:svelte|svx|md)$/, own],
  [new RegExp(`^(.*?)(?:^|/)app/routes/(.+)${FILE}`), flat],
  [/^(.*?)(?:^|\/)(?:src\/|app\/)?pages\/(.+)\.(?:tsx|jsx|ts|js|vue|astro|svelte|mdx?)$/, own],
];
const SHOPIFY = /^(.*?)(?:^|\/)templates\/(.+?)\.(?:json|liquid)$/;
const VIEWS = new RegExp(`^(.*?)(?:^|/)(?:resources/views|app/views|templates|views)/(.+?)${TEMPLATE}`);

/** Addresses that are written in the code of a router. */
const ROUTER = /react-router|vue-router|@angular\/router|createRouter|createBrowserRouter|RouterModule|go_router|wouter|@tanstack\/[\w-]*router/;
const WRITTEN = [
  [ROUTER, /<Route\b[^>]*?\bpath=\{?["'`]([^"'`\n]{0,120})["'`]/g], [ROUTER, /\bpath\s*:\s*["'`]([^"'`\n]{0,120})["'`]/g],
  [/Rails\.application\.routes/, /^[ \t]*(?:resources?|get)[ \t]+[:"']+\/?([\w/:-]+)/gm],
  [/\bRoute::/, /\bRoute::(?:get|view|resource|match|inertia)\(\s*(?:\[[^\]]*\]\s*,\s*)?["']([^"'\n]{0,120})["']/g],
  [/\burlpatterns\b/, /\b(?:re_)?path\(\s*r?["']([^"'\n]{0,120})["']/g],
];
const SERVER = [
  [/@\w+\.route\(/, /@\w+\.route\(\s*["']([^"'\n]{1,120})["']/g],
  [/\b(?:app|router|server|route)\.(?:get|all|page)\(/, /\b(?:app|router|server|route)\.(?:get|all|page)\(\s*["'`](\/[^"'`\s]*)["'`]/g],
];
/** With no framework at all: whatever looks like an address in the code of the server and of the page. */
const PLAIN = [[/["'`]#\//, /["'`]#(\/[\w\p{L}][\w\p{L}/:.-]*)/gu]];
const BARE = [[/["'`]\//, /["'`](\/[a-z][\w/:-]*)(?=["'`?$])/g]];

const NO_PAGE = /(^|\/)(api|graphql|trpc|rpc|webhooks?|hooks|assets?|static|public|images?|img|css|js|fonts?|health|healthz|favicon[^/]*|robots[^/]*|sitemap[^/]*|sw|manifest[^/]*|auth\/callback|_[^/]*|\*+|:splat|404|500)(\/|$)|\*|\.(css|js|mjs|json|xml|ico|png|svg|jpe?g|webp|txt|map|woff2?)$/i;

const HOLDERS = new Set(['admin', 'dashboard', 'app', 'portal', 'backoffice', 'back-office', 'panel', 'console', 'manage', 'management', 'office', 'staff', 'my']);
/** Folders of Next.js that say what their pages are for, and are not in the address. */
const GROUPS = /^\((auth|sign-?in|login|marketing|site|public|landing|legal|onboarding|console|admin|docs|help)\)$/i;
const LOOSE = /^[[({:<$@.*]|^\d+$/;

/** One way to write an address: no frames, no end, no page called index. */
const tidy = (address) => `/${address.split('/').filter((s) => s && !/^\(.*\)$|^@/.test(s) && !/^\[(locale|lang|lng|language)\]$/.test(s)).join('/')}`.replace(/\/index$/, '').replace(/\/$/, '') || '/';

/** The app of a project of several: the last folder on the way that has a name of its own. */
const appOf = (before) => (before ?? '').split('/').filter((s) => s && !/^(src|apps?|packages|public|www|static|site|web-?root|main|resources|lib|client|frontend|theme|themes)$/i.test(s)).pop() ?? '';

function partOf(address, file) {
  const group = (/\(([^)/]+)\)/.exec(file) ?? [])[0];
  if (group && GROUPS.test(group)) return group.slice(1, -1).toLowerCase();
  const steps = address.split('/').filter((s) => s && !LOOSE.test(s)).map((s) => s.toLowerCase());
  if (!steps.length) return 'home';
  return HOLDERS.has(steps[0]) && steps[1] ? `${steps[0]}/${steps[1]}` : steps[0];
}

export function pagesOf(p) {
  const files = p.names.filter((f) => !NEVER.test(f.replace(/(^|\/)(public|static)\//, '$1x/')) && !APART.test(f));
  const found = [];
  const add = (app, address, file) => {
    const page = tidy(address);
    if (NO_PAGE.test(page)) return;
    const there = found.find((x) => x.app === app && x.page === page);
    if (!there) found.push({ app, page, file, also: [] });
    else if (file !== there.file && !there.also.includes(file)) there.also.push(file);
  };
  const byPlace = (ways, among = files) => {
    for (const [way, of] of ways) for (const file of among) {
      const m = way.exec(file);
      if (m && !/^(_app|_document|_error|404|500)$/.test(m[2])) add(appOf(m[1]), of(m[2] ?? ''), file);
    }
  };
  const byWords = (ways, among) => {
    for (const [sign, way] of ways) for (const file of p.holding(sign, among).slice(0, 80)) for (const m of p.text(file).matchAll(way)) add(appOf(file.split('/').slice(0, -1).filter((s) => !/^(routes?|router|config|server|api)$/.test(s)).slice(0, 2).join('/')), m[1], file);
  };
  const code = p.names.filter((f) => /\.(tsx?|jsx?|mjs|cjs|py|rb|php|dart)$/.test(f) && !/(^|\/)(tests?|__tests__|e2e|node_modules|docs?|designs?)\/|[._-](test|spec)\./.test(f));
  const theme = p.has(/(^|\/)layout\/theme\.liquid$/);
  if (theme) byPlace([[SHOPIFY, (name) => name.replace(/^index$/, '')]], p.names);
  else {
    byPlace(BY_PLACE);
    byWords(WRITTEN, code);
    if (!found.length) byWords(SERVER, code);
    if (!found.length) byWords(PLAIN, code);
    if (!found.length) byPlace([[VIEWS, own]], files.filter((f) => !/(^|\/)_[^/]*$/.test(f)));
    if (!found.length && p.holding(/\bcreateServer\(|\b(Bun|Deno)\.serve\(/, code).length) byWords(BARE, code);
    if (!found.length) for (const file of files) if (/\.html?$/i.test(file)) add('', file.replace(/\.html?$/i, '').split('/').filter((s) => !/^(src|public|static|www|site|html|web)$/i.test(s)).join('/'), file);
    if (!found.length) for (const f of files.filter((x) => isScreen(x) && /(Screen|Page|View|Activity|Fragment)\.\w+$|_(screen|page|view)\.dart$|\.(xaml|storyboard|qml)$|(^|\/)(screens?|pages?|views?)\//.test(x))) found.push({ app: '', page: f.split('/').pop().replace(/\..*$/, ''), file: f, also: [], part: areaOf(f) });
  }
  const apps = new Set(found.map((x) => x.app));
  return found.map((x) => ({ page: x.page, file: x.file, also: x.also, part: `${apps.size > 1 && x.app ? `${x.app}: ` : ''}${x.part ?? partOf(x.page, x.file)}` }));
}
