// How far a changed line is felt: from a function to whoever calls it, from there to the addresses that a server answers, from
// an address to whoever asks it, and so on to the screens. All of it by reading; what cannot be read is left out, and said so.
import { byPlace, plain, telling } from './addresses.mjs';
import { around, indent } from './blocks.mjs';
import { boundBy, codeOf, esc, givenBy, hidden, memberIn, speaksOf } from './code.mjs';
import { asksAt, declares, meets } from './heads.mjs';
import { brings, headOf, isFunction, memberOf, unitsIn } from './units.mjs';
import { CODE } from './uses.mjs';

/** More parts than this and a file is told as shared by all of them, and not one of them as touched. */
export const MOST_PARTS = 8;
const MOST_STEPS = 6000;
/** The name of what a file gives whole and without a name. */
const WHOLE = '\0whole';
const ASKED = '\0asked';
const SCRIPT = /\.(tsx?|jsx?|mjs|cjs|vue|svelte|astro|py|rb|php|dart)$/i, HTML = /\.html?$/i;
const MODULE = /^\s*(import\b(?!\s*\()|export\b)|\brequire\(|\bmodule\.exports\b|^\s*exports\./m;
const FETCHES = /(?<![\w$.])(?:window\.)?(fetch|axios(?:\.\w+)?|ky(?:\.\w+)?|got(?:\.\w+)?|request)\s*\(\s*/;
/** A line that says only under which address others stand. */
const STANDS = /\b(?:url_)?prefix\s*[=:]\s*["'`]|\b(?:include_router|register_blueprint)\s*\(|\.(?:use|mount|register)\s*\(\s*["'`]/;
const wordy = (s) => String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

export function reacher({ source, parts, holds, rows, uses, importersOf, ownersAll, unseen }) {
  const files = new Map(), total = parts.size;
  const read = (file) => {
    if (!files.has(file)) {
      const text = source.text(file), lines = text.split('\n');
      files.set(file, { file, text, lines, code: codeOf(file, text), units: unitsIn(lines), heads: new Map() });
    }
    return files.get(file);
  };
  const scripts = source.names.filter((f) => CODE.test(f) && !unseen(f) && !/\.(css|scss|sass|less)$/i.test(f));

  // ---- which functions only pass a question on to a server
  let asking = null;
  /** name → [{file, prefix, index, method, byData}] */
  function wrappers() {
    if (asking) return asking;
    asking = new Map();
    const look = (file, i, start) => {
      const f = read(file), blocks = around(f.lines, i);
      const block = [...blocks].reverse().find((b) => { const g = givenBy(f.code[headOf(f.lines, b)], f.lines[headOf(f.lines, b)])[0] ?? memberOf(f.code[headOf(f.lines, b)]); return g && isFunction(f.code[headOf(f.lines, b)]); });
      if (!block) return;
      const head = f.code[headOf(f.lines, block)], called = givenBy(head)[0]?.name ?? memberOf(head);
      const params = (/\(([^()]*)\)\s*(?::[^={]+)?(?:=>|\{)/.exec(head)?.[1] ?? /([\w$]+)\s*=>/.exec(head)?.[1] ?? /\(([^()]*)\)/.exec(head)?.[1] ?? '').split(',').map((p) => /[\w$]+/.exec(p)?.[0]).filter(Boolean);
      const rest = f.lines[i].slice(start), code = f.code[i].slice(start);
      const m = /^(["'`])([^"'`]*?)(?:\1\s*\+\s*|\$\{)\s*([\w$]+)/.exec(rest) ?? /^()()([\w$]+)(?:\s*\+\s*([\w$]+))?/.exec(code);
      let prefix = m?.[2] ?? '', given = m?.[3];
      if (m && !m[1] && m[4]) { prefix = new RegExp(`\\b${esc(m[3])}\\s*=\\s*[^"'\`]*["'\`]([^"'\`]*)["'\`]`).exec(f.text)?.[1]?.replace(/^\w+:\/\/[^/]*/, '') ?? ''; given = m[4]; }
      const index = params.indexOf(given);
      if (index < 0) return;
      const body = f.lines.slice(block.from, block.to + 1).join('\n'), fixed = /\bmethod\s*:\s*["'](\w+)["']/.exec(body)?.[1]?.toUpperCase() ?? null;
      const byData = Boolean(fixed) && fixed !== 'GET' && /\?|\bif\b/.test(body.slice(0, body.indexOf(fixed)));
      if (!asking.has(called)) asking.set(called, []);
      asking.get(called).push({ file, prefix, index, byData, method: byData ? null : fixed });
    };
    for (const file of scripts) if (SCRIPT.test(file) && /\b(fetch|axios|ky|got|request)\b/.test(source.text(file))) read(file).code.forEach((line, i) => { const m = FETCHES.exec(line); if (m) look(file, i, m.index + m[0].length); });
    return asking;
  }
  const isAsker = (name) => wrappers().has(name.split('.').pop());
  /** The one of this name that this file knows; where several files have one, its own. */
  const wrapperOf = (file) => (name) => { const all = wrappers().get(name); return all && (all.find((w) => w.file === file) ?? all[0]); };

  // ---- what is declared where
  /** The keys under which a product may write a part: its name, and the last step and the whole of each of its addresses. */
  const keys = new Map();
  const key = (word, name) => { const k = wordy(word); if (k) keys.set(k, (keys.get(k) ?? new Set()).add(name)); };
  for (const [name, p] of parts) { key(name, name); for (const page of [].concat(p.pages ?? [])) if (typeof page === 'string') key(plain(page).split('/').filter((s) => s && s !== '*').pop() ?? 'home', name); }
  for (const { page, part, names } of rows) for (const name of names) { key(part, name); key(plain(page).split('/').filter((s) => s && s !== '*').pop() ?? 'home', name); }

  /** The word by which a head may name a screen, and with what others of its kind it stands: "views.cart = ", "cart() {", "case 'cart':", "function renderCart". */
  function wordOf(f, block) {
    const at = headOf(f.lines, block), line = f.lines[at], code = f.code[at];
    const given = givenBy(code, line)[0];
    if (given?.of && (isFunction(code) || /=\s*[A-Z][\w$]*\s*;?\s*$/.test(code))) return { group: `${given.of}.`, word: given.name };
    const one = /^\s*(?:\}\s*)?(?:else\s+)?(?:if|elif|case|when)\b.*?["'`]#?\/?([\w-]+)["'`]/.exec(line);
    if (one) { const said = /\bcase\b/.test(code) ? 'case' : /([\w$.]+(?:\[\d\])?)\s*={2,3}/.exec(line)?.[1]; return said ? { group: `${said} ${said === 'case' ? indent(line) : ''}`, word: one[1] } : null; }
    const member = memberOf(line);
    if (member) { const holder = f.units.unitOf(at).inside ?? around(f.lines, at)[1]; return holder ? { group: `in ${holder.from}`, word: member } : null; }
    const fn = given && isFunction(code) && /^(?:render|show|draw|open|view|page|screen|load)([A-Z][\w$]*)$|^([a-zA-Z][\w$]*?)(?:Page|Screen|View|Tab)$/.exec(given.name);
    return fn ? { group: fn[1] ? /^[a-z]+/.exec(given.name)[0] : /(Page|Screen|View|Tab)$/.exec(given.name)[0], word: fn[1] ?? fn[2] } : null;
  }
  const inClient = new Map();
  /** Whether a file is of the screens at all: a page, or what a page uses. */
  const isClient = (file) => {
    if (!inClient.size) {
      const queue = source.names.filter((f) => HTML.test(f));
      queue.forEach((f) => inClient.set(f, true));
      while (queue.length) for (const e of uses(queue.shift())) if (!inClient.has(e.to)) { inClient.set(e.to, true); queue.push(e.to); }
      inClient.set('', false);
    }
    if (!inClient.has(file)) inClient.set(file, holds.has(file) || ownersAll(file).size > 0);
    return inClient.get(file);
  };
  const grouped = new Map();
  /** Of a file, the groups of heads whose words are, most of them, parts of the product: group → word → parts. */
  function groupsOf(file) {
    if (!grouped.has(file)) {
      const f = read(file), found = new Map();
      if (isClient(file)) f.lines.forEach((line, i) => {
        if (!f.code[i].trim() || !/[=({:]/.test(f.code[i])) return;
        const w = wordOf(f, { from: i, to: i });
        if (!w) return;
        if (!found.has(w.group)) found.set(w.group, new Map());
        found.get(w.group).set(w.word, keys.get(wordy(w.word)) ?? new Set());
      });
      for (const [group, words] of found) { const known = [...words.values()].filter((s) => s.size); if (known.length < 2 || known.length * 2 <= words.size || new Set(known.flatMap((s) => [...s])).size < 2) found.delete(group); }
      grouped.set(file, found);
    }
    return grouped.get(file);
  }
  const headAt = (file, block) => {
    const f = read(file);
    if (!f.heads.has(block.from)) f.heads.set(block.from, declares(f, block, isAsker));
    return f.heads.get(block.from);
  };

  const bare = (a) => a.replace(/(\/\*)+$/, '') || '/';
  /** The parts whose page a file holds at one of these addresses: the very page, or else the nearest that it stands under. */
  function pagesAt(file, addresses) {
    const levels = [new Set(), new Set()];
    let above = new Set(), deep = 1;
    for (const [name, pages] of holds.get(file) ?? []) for (const page of pages) {
      const p = plain(page), b = bare(p);
      if (addresses.includes(p)) levels[0].add(name);
      else if (addresses.some((a) => bare(a) === b)) levels[1].add(name);
      else if (b !== '/' && b.length >= deep && addresses.some((a) => a.startsWith(`${b}/`))) { if (b.length > deep) above = new Set(); deep = b.length; above.add(name); }
    }
    return levels.find((l) => l.size) ?? above;
  }
  /** The screen that a line stands in: a Set of parts, empty where it is a screen that no part of the map is; or null. */
  function screenAt(file, i) {
    const f = read(file), blocks = around(f.lines, i), groups = groupsOf(file);
    let known = null;
    for (const block of blocks) {
      const head = headAt(file, block);
      if (head?.addresses.length && holds.has(file)) { const found = pagesAt(file, head.addresses); if (found.size && found.size < holds.get(file).size) return { parts: found, block, changes: head.methods.length > 0 && !head.methods.includes('GET') }; }
      const w = wordOf(f, block), of = w && groups.get(w.group)?.get(w.word);
      if (of?.size) return { parts: of, block };
      if (of) known = { parts: of, block };
    }
    return known;
  }

  const under = new Map();
  /** The addresses that a file of routes stands under: "app.use('/orders', orders)" in the file that brings it in. */
  function mounts(file) {
    if (!under.has(file)) {
      under.set(file, ['']);
      const found = new Set();
      for (const { from, names } of importersOf(file)) {
        const f = read(from), stem = file.slice(file.lastIndexOf('/') + 1).replace(/\.\w+$/, '');
        f.lines.forEach((line, i) => {
          if (!/\b(use|route|register|mount|include_router|register_blueprint|include)\s*\(/.test(line) || brings(line)) return;
          if (!names.some((n) => speaksOf(n, f.code[i])) && !line.includes(`${stem}'`) && !line.includes(`${stem}"`)) return;
          const at = /["'`](\/[\w/:-]+)["'`]/.exec(line)?.[1];
          if (at) for (const over of mounts(from)) found.add(over + plain(at));
        });
      }
      const own = /\b(?:Blueprint|APIRouter|Router)\([^)]*\b(?:url_prefix|prefix)\s*[=:]\s*["']([^"']+)["']/.exec(source.text(file))?.[1];
      if (own) found.add(plain(own));
      if (found.size) under.set(file, [...found]);
    }
    return under.get(file);
  }

  /** The address that a line answers with all that stands around it: {addresses, methods, not}, or null. */
  function routeAt(file, i) {
    const f = read(file), blocks = around(f.lines, i);
    let methods = [], not = [], rest = null, found = null;
    for (const block of blocks) {
      const head = headAt(file, block);
      if (!head) continue;
      if (!methods.length) methods = head.methods;
      not = [...not, ...head.not];
      rest ??= head.rest;
      const real = head.addresses.flatMap((a) => mounts(file).map((m) => (a === '/' && m ? m : m + a))).filter((a) => telling(a.replace(/\/\*\*$/, '')) && !/^\/api\/\*\*$/.test(a));
      if (real.length) { found = { addresses: real, from: block.from, to: block.to }; break; }
    }
    if (!found) {
      const place = byPlace(file);
      if (!place) return null;
      const name = f.units.unitOf(i).name;
      return { addresses: [place], methods: /^(GET|POST|PUT|PATCH|DELETE)$/.test(name ?? '') ? [name] : [], not: [] };
    }
    if (rest) { const open = found.addresses.filter((a) => a.endsWith('/*')), deep = Math.max(...open.map((a) => a.split('/').length)); if (open.length) found.addresses = open.filter((a) => a.split('/').length === deep).map((a) => a.replace(/\*$/, rest)); }
    // a second "if" on the same address is what the first one left
    const mine = headAt(file, { from: found.from, to: found.to })?.addresses ?? [];
    if (!methods.length) for (const [at, other] of f.heads) if (other && at < found.from && other.methods.length && other.addresses.some((a) => mine.includes(a))) not.push(...other.methods);
    return { addresses: found.addresses, methods, not, from: found.from };
  }

  // ---- who asks what
  let asked = null, answered = null;
  function index() {
    if (asked) return;
    asked = [];
    answered = [];
    for (const file of scripts) {
      const f = read(file), known = wrapperOf(file);
      f.lines.forEach((line, i) => {
        if (!line.trim()) return;
        const own = around(f.lines, i)[0], head = own.from <= i ? headAt(file, own) : null;
        if (head?.addresses.length || head?.rest) { const route = routeAt(file, i); if (route) answered.push({ file, ...route }); }
        if (!/["'`]/.test(line) || STANDS.test(line)) return;
        // what a line declares it does not ask
        for (const ask of asksAt(f, i, known)) if (!head?.addresses.some((a) => ask.addresses.includes(a))) asked.push({ file, line: i, ...ask });
      });
    }
    for (const file of source.names) { const at = byPlace(file); if (at) answered.push({ file, addresses: [at], methods: [], not: [] }); }
  }
  /** How an address that is asked fits one that is answered: 'exact', 'loose' (one of them says only that something stands there), or null. */
  function fit(ask, answer) {
    if (answer.endsWith('/**')) return ask.startsWith(answer.slice(0, -2)) ? 'exact' : null;
    const a = ask.split('/').slice(1), b = answer.split('/').slice(1), over = a.length - b.length;
    if (over && !(over <= 2 && /^\/(api|v\d+)(\/v\d+)?$/.test(`/${a.slice(0, over).join('/')}`))) return null;
    let how = 'exact', same = 0;
    for (let n = 0; n < b.length; n += 1) {
      const x = a[n + over], y = b[n];
      if (x === y) same += x !== '*';
      else if (x === '*' || y === '*') how = 'loose';
      else return null;
    }
    return same ? how : null;
  }
  /** The words that an asking screen puts where its address only says that something stands. */
  function fills(ask, answer) {
    const a = ask.addresses.map((x) => x.split('/').slice(1)), f = read(ask.file), screen = screenAt(ask.file, ask.line)?.block ?? f.units.unitOf(ask.line);
    const text = f.lines.slice(screen.from, screen.to + 1).join('\n'), b = answer.split('/').slice(1);
    return a.some((steps) => { const over = steps.length - b.length; return b.every((y, n) => { const x = steps[n + over]; return x === y || x !== '*' || y === '*' || new RegExp(`["'\`]${esc(y)}\\\\?["'\`]`, 'i').test(text); }); });
  }
  const COMMON = /^(api|v\d+)$/, stepsOf = (address) => address.split('/').filter((x) => x && !/^\*+$/.test(x));
  let words = null, exactly = null;
  /** The questions by the words of their addresses, and the answers by their whole address: a large product has thousands of both. */
  function sort() {
    index();
    words = new Map([['*', []]]);
    exactly = new Map();
    const put = (map, k, v) => { if (!map.has(k)) map.set(k, []); if (map.get(k).at(-1) !== v) map.get(k).push(v); };
    for (const ask of asked) for (const x of ask.addresses) { if (x.includes('*')) put(words, '*', ask); for (const w of stepsOf(x)) put(words, w, ask); }
    for (const o of answered) for (const y of o.addresses) put(exactly, y.endsWith('/**') ? '**' : y, o);
  }
  /** Every question that may fit these addresses: they share a word with it, or it leaves a step open. */
  function mayAsk(addresses) {
    const found = new Set();
    for (const answer of addresses) {
      const all = stepsOf(answer), own = all.filter((w) => !COMMON.test(w));
      for (const w of own.length ? [...own, '*'] : all.length ? all : words.keys()) for (const ask of words.get(w) ?? []) found.add(ask);
    }
    return found;
  }
  /** Whether somebody answers an address by its full name. */
  const answers = (x, method) => {
    const names = [x];
    for (let y = x; COMMON.test(y.split('/')[1]) && names.length < 3;) names.push(y = y.replace(/^\/[^/]+/, ''));
    return names.some((n) => (exactly.get(n) ?? []).some((o) => meets(method, o) && o.addresses.some((y) => fit(x, y) === 'exact'))) || (exactly.get('**') ?? []).some((o) => meets(method, o) && o.addresses.some((y) => fit(x, y) === 'exact'));
  };
  const told = new Map();
  function askers(route) {
    const k = JSON.stringify([route.addresses, route.methods, route.not]);
    if (told.has(k)) return told.get(k);
    if (!words) sort();
    const page = (route.methods.length ? route.methods.every((m) => m !== 'GET') : route.not.includes('GET')) && route.addresses.some((a) => (exactly.get(a) ?? []).some((o) => (o.methods.includes('GET') || !o.methods.length) && isClient(o.file)));
    const may = [...mayAsk(route.addresses)];
    const who = (byMethod) => may.filter((ask) => {
      if (byMethod ? !meets(ask.method, route) || (page && ask.method === null) : ask.method === 'LINK' || page) return false;
      return route.addresses.some((answer) => {
        const how = ask.addresses.map((x) => fit(x, answer));
        if (how.includes('exact')) return true;
        // what is asked by its full name goes to who answers this name, where there is one
        return how.includes('loose') && !ask.addresses.some((x) => answers(x, ask.method)) && fills(ask, answer);
      });
    });
    // a method that was read wrongly is no reason to say that nobody asks
    const found = who(true);
    told.set(k, found.length ? found : who(false));
    return told.get(k);
  }

  // ---- who uses a name
  const sets = new Map();
  /** The scripts that one page loads beside this one, with the page itself: they share their names where none is a module. */
  function beside(file) {
    if (!sets.has(file)) {
      const found = new Set();
      if (/\.[cm]?jsx?$/.test(file) && !MODULE.test(source.text(file))) for (const page of source.names.filter((f) => HTML.test(f))) {
        const all = uses(page).map((e) => e.to).filter((f) => /\.[cm]?jsx?$/.test(f));
        if (all.includes(file)) for (const f of [page, ...all]) if (f !== file && (f === page || !MODULE.test(source.text(f)))) found.add(f);
      }
      sets.set(file, [...found]);
    }
    return sets.get(file);
  }
  const isWhole = (f, name) => f.code.some((l) => new RegExp(`^\\s*(?:export\\s+default\\b[^\\n]*?|module\\.exports\\s*=\\s*(?:async\\s+)?(?:function\\s+|new\\s+)?)(?<![\\w$])${esc(name)}(?![\\w$])`).test(l) && !/\{[^}]*$/.test(l.slice(0, l.indexOf(name))));
  /** Under which names others know what a file calls by this one. */
  function givenAs(f, name) {
    const out = new Set([name]);
    for (const line of f.code) {
      const list = /^\s*(?:module\.exports\s*=|export)\s*\{([^}]*)\}/.exec(line)?.[1];
      if (list) for (const one of list.split(',')) { const m = /([\w$]+)\s*(?:(:)|\bas\b)\s*([\w$]+)/.exec(one); if (m) { if (m[2] && m[3] === name) out.add(m[1]); if (!m[2] && m[1] === name) out.add(m[3]); } }
      const one = /^\s*(?:module\.)?exports\.([\w$]+)\s*=\s*([\w$]+)\s*;?\s*$/.exec(line);
      if (one?.[2] === name) out.add(one[1]);
    }
    return out;
  }
  const using = new Map();
  /** The lines of code that use what a file gives this name to. `from` and `to` are where it stands itself. */
  function usesOf(file, given, from, to) {
    const k = [file, given.of ?? '', given.name, from, to].join('\0');
    if (!using.has(k)) using.set(k, linesWith(file, given, from, to));
    return using.get(k);
  }
  function linesWith(file, { name, of }, from, to) {
    const f = read(file), out = [], whole = name === WHOLE || (!of && isWhole(f, name));
    const holder = of ?? null;
    f.code.forEach((line, i) => {
      if ((i >= from && i <= to) || !line.includes(name) || brings(f.lines[i]) || /^\s*(module\.exports|exports\.[\w$]+)\s*=\s*(\{|[\w$]+\s*;?\s*$)/.test(line)) return;
      const top = around(f.lines, i).at(-1);
      if (top.from !== i && /^\s*(module\.exports\s*=|export)\s*(default\s*)?\{\s*$/.test(f.code[top.from]) && new RegExp(`^\\s*(${esc(name)}\\s*,?\\s*)+$|[,{]\\s*${esc(name)}\\s*[,}]|^\\s*${esc(name)}\\s*,|^\\s*[\\w$]+\\s*:\\s*${esc(name)}\\s*,?\\s*$`).test(line)) return;
      if (holder ? memberIn(name, line, holder) : (speaksOf(name, line) || new RegExp(`(?<![\\w$])(?:exports|window|this|self)\\.${esc(name)}(?![\\w$])`).test(line)) && !hidden(f.code, i, name, from)) out.push({ file, line: i });
    });
    if (holder && !/^(module|exports)$/.test(holder)) {
      // a member of what others bring in whole
      for (const edge of importersOf(file)) read(edge.from).code.forEach((line, i) => { if (memberIn(name, line)) out.push({ file: edge.from, line: i }); });
    }
    for (const near of beside(file)) {
      const n = read(near);
      if (HTML.test(near) || !n.code.some((l) => indent(l) === 0 && givenBy(l).some((g) => g.name === name && !g.of))) n.code.forEach((line, i) => { if (line.includes(name) && (holder ? memberIn(name, line, holder) : speaksOf(name, line)) && (HTML.test(near) || !hidden(n.code, i, name, -1))) out.push({ file: near, line: i }); });
    }
    if (holder && !/^(module|exports)$/.test(holder)) return out;
    const known = givenAs(f, name);
    for (const edge of importersOf(file)) {
      const g = read(edge.from), here = new Set(), wholes = new Set(), stem = file.slice(file.lastIndexOf('/') + 1).replace(/\.\w+$/, '');
      for (const clause of edge.clauses ?? []) {
        const { by, whole: all } = boundBy(clause);
        for (const [was, is] of by) if (known.has(was) || (was === 'default' && whole)) here.add(is);
        all.forEach((w) => wholes.add(w));
      }
      if (!edge.clauses) for (const n of edge.names) if (known.has(n)) here.add(n); else wholes.add(n);
      const passes = new RegExp(`^\\s*export\\s+(\\*|\\{[^}]*(?<![\\w$])(?:${[...known].map(esc).join('|')})(?![\\w$])[^}]*\\})\\s*from\\s*["'][^"']*${esc(stem)}`, 'm').test(g.text);
      if (passes) out.push(...usesOf(edge.from, { name, of: null }, -1, -1));
      g.code.forEach((line, i) => {
        if (brings(g.lines[i]) && !/^\s*(module\.exports|exports\.)/.test(line) && !(whole || [...known].some((k) => line.includes(`.${k}`)))) return;
        const named = [...here].some((n) => speaksOf(n, line) && !hidden(g.code, i, n, -1)) || [...wholes].some((w) => [...known].some((k) => new RegExp(`(?<![\\w$.])${esc(w)}\\??\\.${esc(k)}(?![\\w$])`).test(line)));
        const called = whole && [...wholes].some((w) => speaksOf(w, line) && !hidden(g.code, i, w, -1));
        const straight = /\brequire\(|\bimport\(/.test(line) && new RegExp(`["'\`][^"'\`]*${esc(stem)}(\\.\\w+)?["'\`]\\s*\\)\\s*\\)?\\s*(${whole ? '\\(|' : ''}\\.(?:${[...known].map(esc).join('|')})(?![\\w$]))`).test(g.lines[i]);
        if (brings(g.lines[i]) ? straight : named || called || straight) out.push({ file: edge.from, line: i });
      });
    }
    return out;
  }

  let spoken = null;
  /** The lines that call a file by its name: a template, a file of data. */
  function callsOf(file) {
    if (!spoken) {
      spoken = new Map();
      for (const from of scripts) read(from).lines.forEach((line, i) => { for (const m of line.matchAll(/["'`/]([\w@.-]+\.[a-z]\w{1,5})["'`]/gi)) { if (!spoken.has(m[1])) spoken.set(m[1], []); spoken.get(m[1]).push({ file: from, line: i }); } });
    }
    return (spoken.get(file.slice(file.lastIndexOf('/') + 1)) ?? []).filter((x) => x.file !== file);
  }

  // ---- the way itself
  /** From the changed place to the parts: {parts: Map(name → {how, via, trail}), wide, weak: true where only the file ties them}. */
  function reach(file, place) {
    const out = { parts: new Map(), wide: 0 }, weak = new Map(), seen = new Set(), queue = [], followed = new Set();
    let now = null;
    const go = (at, line, way, by = null) => { const k = `${at}:${line}`; if (!seen.has(k)) { seen.add(k); queue.push({ file: at, line, way, by, prev: now, asked: by === ASKED || Boolean(now?.asked) }); } };
    const pageOf = (name) => [...holds].find(([, of]) => of.has(name))?.[0];
    const arrive = (names, at, way, into = out.parts) => { for (const name of names) if (!into.has(name)) into.set(name, { ...(way.via ? { how: 'address', via: way.via } : at === file && holds.has(at) ? { how: 'page' } : { how: 'used', via: holds.has(at) ? at : pageOf(name) }), trail: now }); };
    const follow = (at, given, from, to, way) => {
      const k = `${at}\0${given.of ?? ''}.${given.name}`;
      if (followed.has(k)) return 1;
      followed.add(k);
      const all = usesOf(at, given, from, to);
      for (const u of all) go(u.file, u.line, way, given.name);
      return all.length;
    };
    /** Code that runs when its file is loaded, and code that nobody is seen to use: it is of all that stand on the file. */
    const margin = (at, way) => {
      if (holds.has(at)) { out.wide = Math.max(out.wide, new Set([...holds.get(at).keys(), ...[...groupsOf(at).values()].flatMap((g) => [...g.values()].flatMap((s) => [...s]))]).size); return; }
      const of = ownersAll(at);
      // what only one part stands on is its own
      if (of.size <= MOST_PARTS) arrive(of, at, way, of.size === 1 ? out.parts : weak); else out.wide = Math.max(out.wide, of.size);
    };
    const ask = (route, way) => { for (const a of askers(route)) go(a.file, a.line, way.via ? way : { via: route.addresses.find((x) => a.addresses.some((y) => fit(y, x))) ?? route.addresses[0] }, ASKED); };

    function step({ file: at, line: i, way, by }) {
      const f = read(at), held = holds.get(at), unit = f.units.unitOf(i);
      if (held?.size === 1 && !groupsOf(at).size) {
        arrive(held.keys(), at, way);
        // what a page gives to others is felt there too
        if (unit.name && !unit.inside) for (const g of givenBy(f.code[unit.head], f.lines[unit.head])) for (const u of usesOf(at, g, unit.from, unit.to)) if (u.file !== at) go(u.file, u.line, way);
        return;
      }
      const screen = screenAt(at, i);
      const route = !screen || screen.changes ? routeAt(at, i) : null;
      if (screen) arrive(screen.parts, at, way);
      if (route) ask(route, way);
      if (screen || route) return;
      // a line that gives a value to what others read of this file is felt there
      let moved = 0;
      for (const m of f.code[i].matchAll(/(?<![\w$.])([\w$]+)\s*=(?![=>])([^;]*)/g)) if (unit.name !== m[1]) {
        const then = /\.then\(\s*(?:async\s*)?\(?\s*([\w$]+)/.exec(f.code[i])?.[1];
        // only where it is what came here that is given: "me = null" beside a call says nothing of the call
        if (by !== null && !speaksOf(by, m[2]) && !(by === ASKED && (/\bawait\b|\(/.test(m[2]) || (then && speaksOf(then, m[2]))))) continue;
        const own = f.code.findIndex((l) => indent(l) === 0 && givenBy(l).some((g) => g.name === m[1] && !g.of));
        if (own >= 0 && own !== i) moved += follow(at, { name: m[1], of: null }, -1, -1, way);
      }
      const head = f.code[unit.head] ?? '', given = givenBy(head, f.lines[unit.head]);
      const member = unit.inside && memberOf(f.lines[unit.head]), holder = unit.inside && f.code[headOf(f.lines, unit.inside)];
      const inExports = holder && /^\s*(module\.exports\s*=|export\s+default)\s*\{/.test(holder);
      const own = member ? [{ name: member, of: inExports ? null : (holder && (givenBy(holder)[0]?.name ?? /\bclass\s+([\w$]+)/.exec(holder)?.[1])) || 'exports' }] : given.length ? given
        : /^\s*(export\s+default\b|module\.exports\s*=)/.test(head) ? [{ name: WHOLE, of: null }] : [];
      for (const g of own) moved += follow(at, g, unit.from, unit.to, way);
      // in a function that has no name, what the line itself gives a name to
      if (!own.length) for (const g of givenBy(f.code[i], f.lines[i])) if (!g.of) moved += follow(at, g, i, i, way);
      // nobody is seen to use it: the parts that stand on its file are all that is known
      if (!moved && !(own.length && held)) margin(at, way);
    }
    for (const i of place.lines) if (read(file).lines[i]?.trim()) go(file, i, {});
    for (const line of place.gone ?? []) if (!place.lines.length || (indent(line) === 0 && !brings(line))) for (const g of givenBy(line)) if (!read(file).code.some((l) => givenBy(l).some((x) => x.name === g.name))) follow(file, g, -1, -1, {});
    if (!place.lines.length) {
      // what was taken away whole says itself which address it answered
      const lines = place.gone ?? [], head = declares({ lines, code: lines }, { from: 0, to: lines.length - 1 }, isAsker);
      const found = head?.addresses.length ? pagesAt(file, head.addresses) : null;
      if (found?.size) arrive(found, file, {});
      else if (head?.addresses.length) ask({ ...head, addresses: head.addresses.filter(telling) }, {});
    }
    if (!CODE.test(file) || /\.(html?|ejs|hbs|handlebars|pug|twig|j2|jinja2?|njk|liquid|erb|haml|slim|cshtml|php)$/i.test(file)) for (const c of callsOf(file)) go(c.file, c.line, {});
    for (let n = 0; queue.length && n < MOST_STEPS; n += 1) step(now = queue.shift());
    if (!out.parts.size) { out.parts = weak; out.weak = true; }
    return out;
  }
  return { reach, read, screenAt, usesOf, isClient, scripts };
}
