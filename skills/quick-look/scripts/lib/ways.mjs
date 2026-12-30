// The ways to screens that stand in the code. By the place of files and the words of a router, as the check reads them, and by whatever
// is put after a `#`. `*` stands where the code puts a number.
import { openProject } from '../../../ux-audit/scripts/lib/look/files.mjs';
import { pagesOf } from '../../../ux-audit/scripts/lib/look/pages.mjs';

const CODE = /\.(tsx?|jsx?|mjs|cjs|vue|svelte|astro|html?|php|erb|twig|liquid|ejs|hbs|njk)$/i, APART = /(^|\/)(tests?|__tests__|e2e|node_modules|docs?|designs?|vendor|dist|build)\/|[._-](test|spec|min)\./;
const STEP = '[\\p{L}\\p{N}_.-]+';
/** `#/event/` and what follows it: with a slash it is a way wherever it is written. */
const SLASHED = new RegExp(`["'\`]#(/${STEP}(?:/${STEP})*/?)(\\$\\{|["'\`]\\s*\\+)?`, 'gu');
/** Without a slash it may be a colour or a name in the page, so only where the code goes there. */
const NAMED = new RegExp(`(?:\\blocation(?:\\.hash)?\\s*=\\s*["'\`]|<a\\b[^>]{0,200}?\\bhref=\\\\?["'])#(\\p{L}[\\p{L}\\p{N}_-]*(?:/${STEP})*/?)(\\$\\{|["'\`]\\s*\\+)?`, 'gu');
const HOLE = /^(\[.*\]|:.+|\{.*\}|<.*>|\$.+|\(\?.*)$/;

const withHoles = (page) => page.split('/').map((s) => (HOLE.test(s) ? '*' : s)).join('/');

export function waysInCode(root, avoid = []) {
  const p = openProject(root, avoid), found = new Map();
  const add = (way, file) => { if (!found.has(way)) found.set(way, file); };
  for (const file of p.names.filter((f) => CODE.test(f) && !APART.test(f))) {
    const text = p.text(file);
    for (const way of [SLASHED, NAMED]) for (const [, route, hole] of text.matchAll(way)) add(`#${route.replace(/\/$/, '')}${hole ? (route.endsWith('/') ? '/*' : '*') : ''}`, file);
  }
  const hashes = new Set([...found.keys()].map((way) => way.slice(1).replace(/\/?\*$/, '')));
  for (const { page, file } of pagesOf(p)) if (/^\//.test(page) && !hashes.has(page)) add(withHoles(page), file);
  for (const file of p.names) {
    const page = /^(?:.*\/)?(?:public|static|www|wwwroot|html|site)\/((?:[^/]+\/)*[^/]+\.html?)$/i.exec(file) ?? /^([^/]+\.html?)$/i.exec(file);
    if (page && !APART.test(file)) add(`/${page[1]}`.replace(/\/index\.html?$/, '/'), file);
  }
  return [...found].filter(([way]) => !/\*[^/]/.test(way) && !/[^/]\*/.test(way)).map(([way, file]) => ({ way, file }));
}

/** One of a kind: calls and call, categories and category. */
const one = (word) => word.toLowerCase().replace(/ies$/, 'y').replace(/(ss|sh|ch|x)es$/, '$1').replace(/([^s])s$/, '$1');
const wordsOf = (text) => text.replace(/([a-z\d])([A-Z])/g, '$1 $2').split(/[^\p{L}\d]+/u).filter(Boolean).map(one);
const spread = (list, most) => (list.length <= most ? list : Array.from({ length: most }, (_, i) => list[Math.round((i * (list.length - 1)) / (most - 1))]));

/** A way with its holes filled from the lists that the role itself was given: the first, the middle and the last of them. No list of that name, no guess. */
export function fillWays(way, answers, address, most = 3) {
  const at = way[0] === '#' ? `/${way}` : way;
  const found = [];
  const fill = (route) => {
    const hole = route.indexOf('*');
    if (hole < 0) { found.push(new URL(route, address).href); return; }
    const of = wordsOf(route.slice(0, hole).split('/').filter((s) => s && s !== '#').at(-1) ?? '').at(-1);
    const lists = answers.filter((a) => of && a.ids.length && [a.key ?? '', a.path.split('/').filter((s) => s && !/^\d+$/.test(s)).at(-1) ?? ''].some((name) => wordsOf(name).at(-1) === of));
    for (const id of spread([...new Set(lists.flatMap((a) => a.ids.map(String)))], most)) if (found.length < most) fill(route.slice(0, hole) + encodeURIComponent(id) + route.slice(hole + 1));
  };
  fill(at);
  return found;
}
