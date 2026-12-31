// Who uses whom: what one file of a project takes from another, told by reading its text alone. No package and no run.
import path from 'node:path';

/** Files that are read for what they use. Data and documents are not. */
export const CODE = /\.(tsx?|jsx?|mjs|cjs|vue|svelte|astro|mdx|py|rb|php|liquid|html?|css|scss|sass|less|erb|haml|slim|twig|ejs|hbs|handlebars|pug|njk|j2|jinja2?|cshtml|dart)$/i;
const SCRIPT = /\.(tsx?|jsx?|mjs|cjs|vue|svelte|astro|mdx)$/i, STYLE = /\.(css|scss|sass|less)$/i;
const PAGEISH = /\.(html?|vue|svelte|astro|liquid|php|erb|haml|slim|twig|ejs|hbs|handlebars|pug|njk|j2|jinja2?|cshtml|py|rb|tsx?|jsx?|mjs|cjs)$/i;
const ENDINGS = ['', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.vue', '.svelte', '.astro', '.css', '.scss', '.py', '.php', '.liquid', '.html', '.dart'];

/** The names that a clause of an import brings in: "a, { b as c }" is a and c. */
const brought = (clause) => (clause ?? '').replace(/\btype\s+/g, '').replace(/[\w$]+\s*(?:as|:)\s*(?=[\w$])/g, '').match(/[A-Za-z_$][\w$]*/g)?.filter((w) => w !== 'as') ?? [];

/** JSON as people write it in the settings of a compiler: with comments and with a comma at the end. */
function loose(text) {
  try {
    return JSON.parse(text.replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[^]*?\*\//g, (_, s) => s ?? '').replace(/,(\s*[}\]])/g, '$1'));
  } catch {
    return null;
  }
}

export function usesIn(source, gone = []) {
  const known = new Set([...source.names, ...gone]), memo = new Map();
  const folderOf = (f) => (f.includes('/') ? f.slice(0, f.lastIndexOf('/')) : '');
  const join = (...parts) => {
    const at = path.posix.normalize(path.posix.join(...parts.filter(Boolean)) || '.');
    return at === '.' || at.startsWith('..') ? '' : at;
  };
  const file = (at) => {
    if (!at) return null;
    for (const stem of [at, at.replace(/\.(js|jsx|mjs|cjs)$/, '')]) {
      for (const end of ENDINGS) if (known.has(stem + end)) return stem + end;
      for (const end of ENDINGS.slice(1)) if (known.has(`${stem}/index${end}`)) return `${stem}/index${end}`;
    }
    const partial = join(folderOf(at), `_${at.slice(at.lastIndexOf('/') + 1)}`);
    return ['.scss', '.sass'].map((end) => partial + end).find((f) => known.has(f)) ?? null;
  };
  const above = (folder) => (folder ? [folder, ...above(folderOf(folder))] : ['']);

  const aliases = source.names.filter((f) => /(^|\/)(tsconfig[^/]*|jsconfig)\.json$/.test(f)).flatMap((f) => {
    const options = loose(source.text(f))?.compilerOptions ?? {}, base = join(folderOf(f), options.baseUrl ?? '.');
    const paths = Object.entries(options.paths ?? {}).map(([from, to]) => ({ at: folderOf(f), from, to: [].concat(to).map((t) => join(base, t)) }));
    return options.baseUrl ? [...paths, { at: folderOf(f), from: '*', to: [join(base, '*')] }] : paths;
  });
  const packages = new Map(source.names.filter((f) => /(^|\/)package\.json$/.test(f) && f !== 'package.json').map((f) => [loose(source.text(f))?.name, folderOf(f)]).filter(([name]) => name));

  function module(from, spec) {
    const here = folderOf(from);
    if (spec.startsWith('.')) return file(join(here, spec));
    for (const a of aliases) {
      if (a.at && !from.startsWith(`${a.at}/`)) continue;
      const star = a.from.indexOf('*'), head = star < 0 ? a.from : a.from.slice(0, star), tail = star < 0 ? '' : a.from.slice(star + 1);
      if (star < 0 ? spec !== a.from : !(spec.startsWith(head) && spec.endsWith(tail))) continue;
      const middle = spec.slice(head.length, spec.length - tail.length);
      for (const to of a.to) { const found = file(to.replace('*', middle)); if (found) return found; }
    }
    for (const [name, folder] of packages) {
      if (spec === name) return file(join(folder, 'src/index')) ?? file(join(folder, 'index'));
      if (spec.startsWith(`${name}/`)) return file(join(folder, spec.slice(name.length + 1))) ?? file(join(folder, 'src', spec.slice(name.length + 1)));
    }
    if (/^[@~#]\//.test(spec)) for (const folder of above(here)) for (const src of ['src', '', 'app']) { const found = file(join(folder, src, spec.slice(2))); if (found) return found; }
    return null;
  }

  /** An address of a file as a page writes it: beside the page, from the root of the site, or from a folder of templates. */
  function asset(from, spec) {
    const clean = spec.replace(/[?#].*$/, '');
    if (!clean || /^([a-z]+:|\/\/|#|\{)/i.test(clean)) return null;
    const rest = clean.replace(/^\//, ''), tries = clean.startsWith('/') ? [] : [join(folderOf(from), rest)];
    for (const folder of above(folderOf(from))) for (const src of ['', 'public', 'static', 'web', 'src', 'templates', 'views', 'resources/views', 'assets']) tries.push(join(folder, src, rest), join(folder, src, rest.replace(/^(static|assets|public)\//, '')));
    for (const at of tries) if (at && known.has(at)) return at;
    return null;
  }

  function python(from, dots, dotted, taken) {
    const rest = dotted.replace(/\./g, '/');
    const bases = dots ? [dots === 1 ? folderOf(from) : above(folderOf(from))[dots - 1] ?? ''] : above(folderOf(from));
    const found = [], clause = `{ ${taken.map((t) => t.join(' as ')).join(', ')} }`;
    const under = new Map(taken.map(([name, as]) => [name, as ?? name]));
    taken = [...under.keys()];
    for (const base of bases) {
      const at = join(base, rest);
      for (const name of taken) { const f = [`${join(at, name)}.py`, `${join(at, name)}/__init__.py`].find((x) => known.has(x)); if (f) found.push({ to: f, names: [name], clause: under.get(name) }); }
      const whole = at && [`${at}.py`, `${at}/__init__.py`].find((x) => known.has(x));
      if (whole) found.push({ to: whole, names: taken.length ? taken : [dotted], clause: taken.length ? clause : dotted });
      if (found.length) break;
    }
    return found;
  }

  function read(from) {
    const text = source.text(from), out = [];
    const add = (to, names = [], named, clause) => { if (to && to !== from) out.push({ to, names, ...(named ? { named } : {}), ...(clause ? { clause } : {}) }); };
    const all = (way, act) => { for (const m of text.matchAll(way)) act(m); };
    if (SCRIPT.test(from)) {
      all(/(?:^|[;\n>])[ \t]*(?:import|export)\b([^'";()=]*?)\bfrom\s*["']([^"'\n]+)["']/g, (m) => add(module(from, m[2]), brought(m[1]), false, m[1]));
      all(/(?:^|[;\n>])[ \t]*import\s*["']([^"'\n]+)["']/g, (m) => add(module(from, m[1]) ?? asset(from, m[1])));
      all(/(?:(?:const|let|var)\s+([\w$]+|\{[^}=]*\})\s*=\s*(?:[\w$.]+\(\s*(?:async\s*)?\(\)\s*=>\s*)?(?:await\s+)?)?\b(?:require|import)\(\s*["'`]([^"'`\n$]+)["'`]\s*\)/g, (m) => add(module(from, m[2]), brought(m[1]), false, m[1]));
    }
    if (/\.py$/.test(from)) {
      all(/^[ \t]*from[ \t]+(\.*)([\w.]*)[ \t]+import[ \t]+(\([^)]*\)|[^\n#]+)/gm, (m) => out.push(...python(from, m[1].length, m[2], m[3].replace(/[()]/g, ' ').split(',').map((s) => s.trim().split(/\s+as\s+|\s+/)).filter(([s]) => /^\w+$/.test(s)))));
      all(/^[ \t]*import[ \t]+([\w.]+)/gm, (m) => out.push(...python(from, 0, m[1], [])));
    }
    if (STYLE.test(from)) all(/@(?:import|use|forward)\s+(?:url\()?\s*["']?([^"')\s;]+)/g, (m) => add(asset(from, m[1]) ?? file(join(folderOf(from), m[1]))));
    if (!SCRIPT.test(from) || /\.(vue|svelte|astro)$/.test(from)) all(/\b(?:src|href)\s*=\s*["']([^"'\n]+)["']/g, (m) => add(asset(from, m[1])));
    if (/\.(liquid|json)$/.test(from)) {
      const theme = from.replace(/(^|\/)(layout|templates|sections|snippets|blocks)\/.*$/, '$1');
      all(/\{%-?\s*(?:section|render|include)\s+["']([^"'\n]+)["']/g, (m) => add([`${theme}sections/${m[1]}.liquid`, `${theme}snippets/${m[1]}.liquid`].find((f) => known.has(f))));
      if (/(^|\/)templates\/[^]*\.json$/.test(from)) all(/"type"\s*:\s*"([^"\n]+)"/g, (m) => add([`${theme}sections/${m[1]}.liquid`].find((f) => known.has(f))));
    }
    all(/\{%-?\s*(?:include|extends|import|from)\s+["']([^"'\n]+)["']/g, (m) => add(asset(from, m[1])));
    if (/\.php$/.test(from)) {
      all(/\b(?:include|require)(?:_once)?\b[^;\n]*?["']([^"'\n]+\.php)["']/g, (m) => add(file(join(folderOf(from), m[1])) ?? asset(from, m[1])));
      all(/(?:@include|@extends|@component|\bview\()\s*\(?\s*["']([\w.-]+)["']/g, (m) => add([`resources/views/${m[1].replace(/\./g, '/')}.blade.php`].find((f) => known.has(f))));
      all(/^use\s+App\\([\w\\]+?)(?:\s+as\s+(\w+))?;/gm, (m) => add(file(`app/${m[1].replace(/\\/g, '/')}`), [m[2] ?? m[1].split('\\').pop()]));
    }
    // a page that is written as a text in the code links its sheets and its scripts
    if (SCRIPT.test(from)) all(/\b(?:src|href)=\\?["']([^"'\n$]+\.(?:css|js|mjs))["'?]/g, (m) => add(asset(from, m[1])));
    // a file that is called by its name in a text: render("orders/list.html"), sendFile('page.html')
    if (PAGEISH.test(from)) all(/["'`]([\w@./-]+\.(?:html?|ejs|hbs|pug|twig|j2|njk|liquid|erb|php))["'`]/g, (m) => add(asset(from, m[1]), [], true));
    return out;
  }

  /** What a file takes from others: [{to, names, clause}]. `clause` is how it is written: "{ a as b }". */
  return (from) => {
    if (!memo.has(from)) memo.set(from, CODE.test(from) || /(^|\/)templates\/.*\.json$/.test(from) ? read(from) : []);
    return memo.get(from);
  };
}
