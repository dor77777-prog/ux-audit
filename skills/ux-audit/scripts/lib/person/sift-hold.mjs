// `sift`, what is thought and not seen: which choices of a list are of one kind, what is looked at next, and what is held against what.
// No browser and no file here: readings of a list go in, lines come out. A line `differs` only where the two sides cannot both be right in any product;
// all that hangs on what the product means by a word is `look`. A false `differs` costs ten looks of whoever reads it.

/* What is kept of a reading: { steps, anew, url, pages: [[key]], whole, on: [choice], counts: {choice: n}, around: [{where, text, numbers}], values, says, gone, sent } */
export const idOf = ({ steps, anew }) => steps.join('>') + (anew ? '!' : '');
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const flat = (r) => r.pages.flat();
export const flatOf = flat;
const cut = (text, n) => (text.length > n ? `${text.slice(0, n - 1)}…` : text);

/* Rows. */

const partsOf = (link) => { const [path, query = ''] = link.split('?'); return { path, query: new URLSearchParams(query) }; };
/** Every shape that an address may be one of: numbers in it are any numbers, and its end is any word. */
function shapesOf(path) {
  const parts = path.split('/').map((p) => (/\d/.test(p) ? '#' : p));
  return [...new Set([parts.join('/'), [...parts.slice(0, -1), '*'].join('/')])];
}
/* what a link carries of the page that it stands on says nothing of the row */
const WAY_BACK = /^(back|return|return_?to|return_?url|next|from|ref|referr?er|redirect|redirect_?to|page|p|q|sort|tab)$/i;
/* a part that is "#" is any number, and one that is "*" any word */
const fits = (path, shape) => { const parts = path.split('/'), own = shape.split('/'); return parts.length === own.length && own.every((p, i) => p === '*' || (p === '#' ? /\d/.test(parts[i]) : p === parts[i])); };
/** The same shape in any place: `/yards/north/orders/#` is also `/yards/*\/orders/#`. One word of it stays, or it would be every address of that length. */
function wider(shape) {
  const parts = shape.split('/'), words = parts.map((p, i) => (p && !['#', '*'].includes(p) ? i : -1)).filter((i) => i >= 0), out = [];
  if (!shape.includes('#')) return out;
  const free = (list) => { if (list.length && list.length < words.length) out.push(parts.map((p, i) => (list.includes(i) ? '*' : p)).join('/')); };
  for (const i of words) free([i]);
  for (let n = 2; n < words.length; n += 1) free(words.slice(0, n));
  return [...new Set(out)];
}

/** What a row is known by: the shape of the link that differs from row to row, or its words. */
export function keyRule(rows) {
  const shapes = new Map();
  rows.forEach((row, i) => {
    const seen = new Set();
    for (const link of row.links ?? []) {
      const { path, query } = partsOf(link);
      for (const shape of shapesOf(path)) for (const name of [null, ...[...query.keys()].filter((k) => !WAY_BACK.test(k) && !/[/?=&]/.test(query.get(k)))]) {
        const id = JSON.stringify([shape, name]);
        if (seen.has(id)) continue;
        seen.add(id);
        const value = name === null ? path : `${path}?${name}=${query.get(name)}`;
        shapes.set(id, [...(shapes.get(id) ?? []), [i, value]]);
      }
    }
  });
  let best = null;
  /* a list over several places: the wider shape is taken where it knows more rows, and calls none of those that were known by another name */
  const wide = new Map();
  for (const id of shapes.keys()) { const [shape, name] = JSON.parse(id); if (name === null) for (const w of wider(shape)) wide.set(w, null); }
  for (const w of wide.keys()) {
    const found = rows.flatMap((row, i) => { const link = (row.links ?? []).map((l) => partsOf(l).path).find((path) => fits(path, w)); return link ? [[i, link]] : []; });
    shapes.set(JSON.stringify([w, null]), found);
  }
  for (const [id, found] of shapes) {
    const [shape, name] = JSON.parse(id), different = new Set(found.map(([, v]) => v)).size;
    /* nearly every row has it, and nearly every row has its own: a row that stands there twice is no reason to know rows by their words */
    if (found.length < rows.length * 0.8 || different < found.length * 0.85 || (rows.length > 1 && different < 2)) continue;
    const score = [name === null ? 1 : 0, different, shape.includes('*') ? 0 : 1, -shape.split('*').length];
    if (!best || score.map((v, i) => v - best.score[i]).find((d) => d) > 0) best = { shape, name, score };
  }
  if (best) return { by: 'link', shape: best.shape, ...(best.name === null ? {} : { name: best.name }) };
  const numbers = rows.map(numberOf).filter(Boolean);
  return numbers.length > 2 && numbers.length >= rows.length - 1 && new Set(numbers).size >= numbers.length * 0.85 ? { by: 'number' } : { by: 'words' };
}
/* the number that a row begins with, as lists of orders, bills and calls do */
const numberOf = (row) => /^(?:#|no\.? ?|מס['׳]? ?)?(\d{3,})(?![\d:.,/%-])(?=\s|$)/i.exec(row.words)?.[1] ?? null;
/** The keys of rows, in their order. Where rows are known by a link, one that has none is no row but a sum or a heading; of rows with the same words the second is another one. */
export function keysOf(rows, rule) {
  if (rule.by === 'link') {
    return rows.map((row) => {
      const link = (row.links ?? []).map(partsOf).find(({ path, query }) => fits(path, rule.shape) && (!rule.name || query.has(rule.name)));
      return link ? link.path + (rule.name ? `?${rule.name}=${link.query.get(rule.name)}` : '') : null;
    }).filter(Boolean);
  }
  if (rule.by === 'number') return rows.map(numberOf).filter(Boolean);
  const times = new Map();
  return rows.map(({ words }) => { const n = (times.get(words) ?? 0) + 1; times.set(words, n); return n > 1 ? `${words} (${n})` : words; });
}
const TWIN = / \(\d+\)$/;

/** A reading as it came from the page, with keys in place of rows. The words of each row are kept once, in the table. */
export function settle(table, raw) {
  const all = raw.pages.flat();
  table.rule ??= keyRule(all);
  table.rows ??= {};
  /* by their words two alike on two pages are twins too, so the pages are taken together */
  const keys = table.rule.by === 'words' ? keysOf(all, table.rule) : null;
  let at = 0;
  const values = [], pages = raw.pages.map((rows) => rows.flatMap((row) => {
    const key = keys ? keys[at++] : keysOf([row], table.rule)[0];
    if (!key) return [];
    table.rows[key] ??= cut(row.words, 200);
    if (row.value !== undefined) values.push(row.value);
    return [key];
  }));
  const { pages: _, ...rest } = raw;
  return { ...rest, pages, ...(values.length ? { values } : {}) };
}

/* Choices and their kinds. */

const ALL = /^(show )?(all|any|every|everything|everyone|הכל|הכול|כל|כולם|כולן|alle|alles|tous|toutes|tout|todos|todas|todo|tutti|tutte|все|全部|すべて)(?![\p{L}])/iu;
const ORDER_NAME = /^(sort|order|order_?by|sort_?by|sort_?order|ordering|sort_?dir|dir|direction|sc|sd|asc|desc)$/i;
const ORDER_LABEL = /(?<![\p{L}])(sort|sorted|order(ed)? by|מיון|מיין|למיין|ממוין|סדר לפי|סידור|sortieren|trier|ordenar|ordina)(?![\p{L}])/iu;
const SIZE_NAME = /^(limit|per_?page|page_?size|size|show|results|rows|count)$/i;
const SIZE_LABEL = /per page|rows|results|בעמוד|שורות|תוצאות/i;
const PAGE_NAME = /^(p|page|pg|offset|start|skip|cursor|after|before|from)$/i;

/** The kinds of what was found beside a list, each choice with an id. `search`: the word that is to be searched for, where a field was found. */
export function kindsOf(found, url, search) {
  const kinds = new Map(), choices = [], here = partsOf(url.replace(/#.*$/, ''));
  const queryOf = (to) => { const [plain, hash = ''] = to.split('#'), q = partsOf(plain).query; if (hash) for (const [k, v] of hash.includes('=') ? partsOf(hash.includes('?') ? hash : `?${hash}`).query : [['#', hash]]) q.set(k.includes('=') || k === '#' ? '#' : `#${k}`, v); return q; };
  const now = url.includes('#') ? queryOf(url) : here.query;
  const changed = (to) => { const q = queryOf(to); return [...new Set([...q.keys(), ...now.keys()])].filter((k) => !PAGE_NAME.test(k.replace(/^#/, '')) && q.getAll(k).join() !== now.getAll(k).join()); };
  const groups = new Map();
  for (const f of found) if (f.how === 'link') groups.set(f.group, [...(groups.get(f.group) ?? []), f]);
  /* what of the address is different from link to link in one group: that is what the group is for */
  const varies = (group) => {
    const list = groups.get(group).map((f) => queryOf(f.to)), names = [...new Set(list.flatMap((q) => [...q.keys()]))].filter((k) => !PAGE_NAME.test(k));
    return names.filter((k) => new Set(list.map((q) => q.getAll(k).join())).size > 1);
  };
  const nameOfLink = (f) => {
    const own = changed(f.to), group = varies(f.group);
    if (own.length === 1) return { names: own, clear: true };
    /* links often write down every default beside the one thing they are for */
    if (group.length === 1) return { names: group, clear: true };
    const both = own.filter((k) => group.includes(k));
    if (!own.length) return { names: [], clear: false };
    return { names: both.length ? both : own, clear: both.length === 1 };
  };
  const into = (id, make) => { if (!kinds.has(id)) kinds.set(id, { id: `k${kinds.size + 1}`, choices: [], ...make }); return kinds.get(id); };
  for (const f of found) {
    let kind;
    if (f.how === 'sort') kind = into('order', { what: 'order', name: 'order', clear: true });
    else if (f.how === 'link') {
      const { names, clear } = nameOfLink(f);
      if (!names.length) continue;
      const order = names.every((k) => ORDER_NAME.test(k.replace(/^#/, ''))) || ORDER_LABEL.test(f.label ?? ''), size = names.length === 1 && SIZE_NAME.test(names[0]) && /^\D*\d+\D*$/.test(f.words);
      kind = order ? into('order', { what: 'order', name: names[0], clear: true }) : into(`link ${names.join(' ')}`, { what: size ? 'size' : 'narrow', name: names.join(' + '), clear });
    } else if (f.how === 'select') {
      const own = found.filter((x) => x.group === f.group && x.how === 'select'), order = ORDER_NAME.test(f.name ?? '') || ORDER_LABEL.test(`${f.label ?? ''} ${own[0].words}`);
      const size = !order && own.length > 1 && own.every((x) => /^\D*\d+\D*$/.test(x.words)) && (SIZE_NAME.test(f.name ?? '') || SIZE_LABEL.test(`${f.label ?? ''} ${f.words}`));
      kind = order ? into('order', { what: 'order', name: 'order', clear: true }) : into(`select ${f.group}`, { what: size ? 'size' : 'narrow', name: f.label || f.name || 'a list of choices', clear: true, single: true });
    } else {
      const order = ORDER_LABEL.test(f.label ?? '');
      kind = order ? into('order', { what: 'order', name: 'order', clear: true }) : into(`${f.how} ${f.group}`, { what: 'narrow', name: f.label || (f.toggle ? f.words : found.filter((x) => x.group === f.group && x.how === f.how).slice(0, 3).map((x) => x.words).join(', ')), clear: true, ...(f.toggle ? { toggle: true } : { single: f.how !== 'press' || !f.pressed }) });
    }
    /* the same choice twice, once in a menu for a small window */
    if (choices.some((c) => c.kind === kind.id && c.words === f.words && c.how === f.how)) continue;
    const choice = { id: `c${choices.length + 1}`, kind: kind.id, ...f, ...(!f.toggle && (ALL.test(f.words) || (f.how === 'select' && f.value === '')) ? { all: true } : {}) };
    choices.push(choice);
    kind.choices.push(choice.id);
  }
  if (search) {
    const kind = into('search', { what: 'search', name: 'search', clear: true, single: true });
    choices.push({ id: 's1', kind: kind.id, how: 'search', words: search, on: false });
    kind.choices.push('s1');
  }
  for (const kind of kinds.values()) {
    const own = choices.filter((c) => c.kind === kind.id);
    kind.all = own.find((c) => c.all)?.id ?? null;
    /* nothing is marked: the link that asks for what the address has now is the one that holds */
    if (!own.some((c) => c.on) && own.every((c) => c.how === 'link') && kind.clear && kind.what === 'narrow') for (const c of own) if (c.all && queryOf(c.to).getAll(kind.name).join() === now.getAll(kind.name).join()) c.on = true;
    kind.on = own.find((c) => c.on)?.id ?? null;
    /* nothing is chosen of this kind as the page stands, and that is certain: the choice of everything is marked, or the box is empty */
    kind.sure = kind.what === 'search' || (kind.toggle ? !kind.on : !!kind.all && kind.on === kind.all);
  }
  return { kinds: [...kinds.values()].filter((k) => k.choices.length > (k.on && !k.toggle ? 1 : 0)), choices };
}

/* What is looked at next. */

const BY_KIND = 8, ORDERS = 6;
const has = (table, ...steps) => { const r = table.readings[steps.join('>')]; return r && !r.gone ? r : null; };
const choiceOf = (table, id) => table.choices.find((c) => c.id === id);
const kindOf = (table, id) => table.kinds.find((k) => k.id === choiceOf(table, id)?.kind);
const narrowing = (table) => table.kinds.filter((k) => ['narrow', 'search'].includes(k.what));

/** Of each kind, the choices that are tried alone: those that say a number first. */
function triedOf(table, kind) {
  const own = kind.choices.map((id) => choiceOf(table, id)).filter((c) => !c.on || kind.toggle);
  const count = (c) => (c.count === undefined || c.count === null ? 1 : 0);
  return [...own].sort((a, b) => count(a) - count(b)).slice(0, kind.what === 'order' ? ORDERS : kind.what === 'size' ? 2 : BY_KIND).map((c) => c.id);
}
/** The choices of a kind that really narrowed: some rows, and not all that there are. */
function good(table, kind) {
  const base = has(table), all = kind.all && has(table, kind.all) ? has(table, kind.all) : base;
  return kind.choices.filter((id) => { const r = has(table, id); return r && flat(r).length && !choiceOf(table, id).all && (new Set(flat(r)).size !== new Set(flat(all)).size || flat(r).some((k) => !flat(all).includes(k))); });
}
/** The pairs of two kinds, the one that would tell most first: some rows in both, and some in each alone. */
function pairsOf(table, one, two) {
  const out = [];
  for (const a of good(table, one)) for (const b of good(table, two)) {
    const left = flat(has(table, a)), right = new Set(flat(has(table, b))), both = left.filter((k) => right.has(k)).length;
    out.push({ a, b, tells: Math.min(both, left.length - both, right.size - both) * 10 + (both ? 1 : 0) });
  }
  return out.sort((x, y) => y.tells - x.tells);
}

/** The next steps of a round, or none when all is done or `most` is reached. What comes later hangs on what came before, so they come in parts. */
export function nextVisits(table) {
  const free = table.most - Object.keys(table.readings).length;
  if (free <= 0) return [];
  const visit = (steps, anew = false) => ({ steps, ...(anew ? { anew } : {}) });
  const narrow = narrowing(table), orders = table.kinds.filter((k) => k.what === 'order');
  const turns = (lists) => { const out = []; for (let i = 0; lists.some((l) => i < l.length); i += 1) for (const l of lists) if (i < l.length) out.push(l[i]); return out; };
  const kindPairs = narrow.flatMap((one, i) => narrow.slice(i + 1).map((two) => [one, two]));
  const pairs = (nth) => kindPairs.map(([one, two]) => pairsOf(table, one, two)[nth]).filter(Boolean).flatMap(({ a, b }) => [visit([a, b]), visit([b, a])]);
  const wide = (kind) => good(table, kind).sort((a, b) => flat(has(table, b)).length - flat(has(table, a)).length);
  const orderIds = orders.flatMap((k) => triedOf(table, k)).filter((id) => has(table, id));
  const withOrder = (nth, order) => narrow.flatMap((k) => { const a = wide(k)[nth], o = orderIds[order]; return a && o ? [visit([a, o]), visit([o, a])] : []; });
  const inOne = narrow.filter((k) => k.what !== 'search' && !k.toggle).flatMap((k) => { const [a, b] = wide(k); return [...(a && b ? [visit([b, a])] : []), ...(a && k.all ? [visit([a, k.all])] : [])]; });
  const stages = [
    () => [visit([])],
    () => turns([...narrow, ...orders, ...table.kinds.filter((k) => k.what === 'size')].map((k) => triedOf(table, k))).slice(0, Math.max(6, Math.ceil(table.most * 0.55))).map((id) => visit([id])),
    () => [...narrow.map((k) => wide(k)[0]), orderIds[0]].filter(Boolean).map((id) => visit([id], true)),
    () => orderIds.filter((id) => choiceOf(table, id).how === 'sort').map((id) => visit([id, id])),
    () => pairs(0),
    () => withOrder(0, 0),
    () => inOne,
    () => pairs(1),
    () => withOrder(0, 1),
    () => narrow.flatMap((k) => wide(k).slice(1, 3)).map((id) => visit([id], true)),
    () => pairs(2),
  ];
  for (const stage of stages) {
    const list = stage().filter((v, i, all) => !table.readings[idOf(v)] && all.findIndex((x) => idOf(x) === idOf(v)) === i);
    if (list.length) return list.slice(0, free);
  }
  return [];
}

/* What stands in a column. */

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const stamp = (y, m, d, h = 0, min = 0) => (m >= 1 && m <= 12 && d >= 1 && d <= 31 ? (y * 10000 + m * 100 + d) + (h * 100 + min) / 10000 : null);
function datesOf(texts) {
  const read = texts.map((t) => {
    let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T ,]+(\d{1,2}):(\d{2})\S*)?$/.exec(t);
    if (m) return { value: stamp(+m[1], +m[2], +m[3], +(m[4] ?? 0), +(m[5] ?? 0)), form: 'ymd' };
    m = /^(\d{1,2})([./-])(\d{1,2})\2(\d{4})(?:[ ,]+(\d{1,2}):(\d{2}))?$/.exec(t);
    if (m) return { value: stamp(+m[4], +m[3], +m[1], +(m[5] ?? 0), +(m[6] ?? 0)), form: m[2] === '.' ? 'dmy' : 'dmy?', first: +m[1], second: +m[3] };
    m = /^(\d{1,2}) ([a-z]{3})[a-z]*\.?,? (\d{4})$/i.exec(t) ?? (/^([a-z]{3})[a-z]*\.? (\d{1,2}),? (\d{4})$/i.exec(t)?.map((v, i, all) => [all[0], all[2], all[1], all[3]][i]) ?? null);
    const month = m ? MONTHS.indexOf(m[2].toLowerCase()) + 1 : 0;
    return month ? { value: stamp(+m[3], month, +m[1]), form: 'word' } : null;
  });
  if (read.some((r) => !r?.value) || new Set(read.map((r) => r.form)).size !== 1) return null;
  if (read[0].form === 'dmy?' && (!read.some((r) => r.first > 12) || read.some((r) => r.second > 12))) return null;
  return read.map((r) => r.value);
}
/** The cells of a column as numbers or dates, where every one of them is one, and all of one form. Else they are text. An empty cell is null. */
export function valuesOf(cells) {
  const texts = cells.map((c) => String(c ?? '').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/[\s\u00a0\u202f]+/g, ' ').trim()), filled = texts.filter((t) => t && !/^[-–—]+$/.test(t));
  const back = (type, values) => { let i = 0; return { type, values: texts.map((t) => (t && !/^[-–—]+$/.test(t) ? values[i++] : null)) }; };
  if (!filled.length) return { type: 'text', values: texts };
  const dates = datesOf(filled);
  if (dates) return back('date', dates);
  const numbers = filled.map((t) => /^([^\d]*?)([-−]?)([^\d-]*?)(\d[\d.,]*\d|\d)([^\d]*)$/.exec(t)?.slice(1) ?? null);
  const rest = (n) => `${n[0]}${n[2]}|${n[4]}`.replace(/\s/g, '');
  if (numbers.every(Boolean) && new Set(numbers.map(rest)).size === 1) {
    const all = numbers.map((n) => n[3]), values = all.map((n) => (/^\d+$/.test(n) ? n : /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(n) ? n.replace(/,/g, '') : /^\d+\.\d+$/.test(n) && !/^\d{1,3}\.\d{3}$/.test(n) ? n : /^\d{1,3}(\.\d{3})+,\d+$/.test(n) ? n.replace(/\./g, '').replace(',', '.') : /^\d+,\d{1,2}$/.test(n) ? n.replace(',', '.') : null));
    if (values.every((v) => v !== null)) return back('number', values.map((v, i) => (numbers[i][1] ? -v : +v)));
  }
  return { type: 'text', values: texts };
}
const rises = (list, less = (a, b) => a <= b) => list.every((v, i) => !i || less(list[i - 1], v));
/** 1 when it goes up, -1 when it goes down, 0 when all are the same, null when neither. */
const wayOf = (list, less) => { const up = rises(list, less), down = rises([...list].reverse(), less); return up && down ? 0 : up ? 1 : down ? -1 : null; };

/* What is held against what. */

const RANK = ['page', 'pair', 'number-with', 'order-rows', 'order-letters', 'order-values', 'twice', 'anew', 'same', 'part', 'number', 'total', 'order-reverse', 'order-turned', 'words-missing', 'words', 'idle', 'nothing', 'gone'];

/* The words by which one order says that it is another one turned around. What is left of a name without them is what both go by */
const TURNS = [[/newest|latest|most recent(ly)?|recent(ly)?/, /oldest|earliest|least recent(ly)?/], [/most|highest|largest/, /least|fewest|lowest|smallest/], [/nearest|closest|soonest/, /farthest|furthest|latest/], [/a ?(-|–|to) ?z/, /z ?(-|–|to) ?a/], [/ascending|low to high/, /descending|high to low/],
  [/חדש(ים|ה|ות)?/, /ישנ(ים|ה|ות)|ישן/], [/הכי הרבה|הגבוה|גבוה לנמוך/, /הכי מעט|הנמוך|נמוך לגבוה/], [/קרוב(ים)?/, /רחוק(ים)?/], [/עולה/, /יורד/]];
const turned = (one, two) => TURNS.some(([a, b]) => [[one, two], [two, one]].some(([x, y]) => { const [p, q] = [x.toLowerCase(), y.toLowerCase()]; return a.test(p) && b.test(q) && !b.test(p) && p.replace(a, '').replace(/\s+/g, ' ').trim() === q.replace(b, '').replace(/\s+/g, ' ').trim(); }));
const OF_TIME = /newest|oldest|latest|earliest|recent|חדש|ישן|ישנ/i;

const come = (n) => `${n} ${n === 1 ? 'row comes' : 'rows come'}`;

/** The lines of one set of readings. */
function linesOf(table) {
  const { choices } = table, base = has(table), lines = [];
  if (!base) return lines;
  const name = (id) => { const c = choiceOf(table, id); return c.how === 'search' ? `the search for "${c.words}"` : `"${c.words}"`; };
  const byWords = table.rule?.by === 'words';
  /* of rows with the same words nobody knows which is which: they are left out of what is held */
  const twins = new Set(byWords ? Object.keys(table.rows).filter((k) => TWIN.test(k)).map((k) => k.replace(TWIN, '')) : []);
  const known = (k) => !twins.has(k.replace(TWIN, ''));
  const setOf = (r) => new Set(flat(r).filter(known)), minus = (a, b) => [...a].filter((k) => !b.has(k)), both = (a, b) => new Set([...a].filter((k) => b.has(k)));
  const equal = (a, b) => a.size === b.size && !minus(a, b).length;
  const whole = (...ids) => ids.every((r) => r?.whole);
  const say = (line) => {
    /* known by its words, a row that stands nowhere in the whole list may be one that is only written another way here */
    const odd = byWords && base.whole && [...line.missing ?? [], ...line.extra ?? []].some((k) => !flat(base).includes(k));
    const full = { missing: [], extra: [], ...line, weight: odd ? 'look' : line.weight }, before = lines.find((l) => l.key === full.key);
    if (!before) lines.push({ ...full, also: [] });
    else if (before.weight === 'look' && full.weight === 'differs') Object.assign(before, full);
    else if (!before.also.some((s) => same(s, full.steps)) && !same(before.steps, full.steps)) before.also.push(full.steps);
  };
  const readings = Object.values(table.readings).filter((r) => !r.gone);

  /* The second page. A choice whose second page is that of the whole list, while its first is not, was forgotten on the way there */
  const spoiled = new Set(), forgot = new Map();
  for (const r of readings) {
    if (!r.steps.length || r.pages.length < 2 || base.pages.length < 2 || !r.pages[1].length) continue;
    const chosen = r.steps.filter((id) => ['narrow', 'search', 'order'].includes(kindOf(table, id)?.what)).filter((id, i, all) => all.indexOf(id) === i);
    if (!chosen.length || !same(r.pages[1], base.pages[1]) || equal(new Set(r.pages[0]), new Set(base.pages[0]))) continue;
    spoiled.add(idOf(r));
    const kind = kindOf(table, chosen.at(-1)), only = new Set(r.pages[0]);
    forgot.set(kind.id, [...(forgot.get(kind.id) ?? []), { chosen, r, extra: r.pages[1].filter((k) => !only.has(k)) }]);
  }
  /* one way to the next page leaves out whatever was chosen: that is one thing, also where it is seen by filters and by orders */
  for (const { chosen, r, extra } of [...forgot.values()].flat()) say({ weight: 'differs', code: 'page', key: 'page', of: ['', ...[...forgot.values()].slice(0, 3).map(([x]) => idOf(x.r))], at: idOf(r), turned: 2, steps: r.steps, extra,
    text: `${forgot.size > 1 ? `the second page forgets what was chosen, by ${[...forgot.values()].slice(0, 5).map(([x]) => name(x.chosen.at(-1))).join(', ')}` : `${chosen.map(name).join(' and then ')}: the second page forgets it`}. It holds the very rows of the second page of the whole list` });
  const held = (...ids) => ids.every((id) => !spoiled.has(id));

  /* A row twice */
  for (const r of readings) {
    if (!held(idOf(r))) continue;
    const seen = new Set(), again = [];
    for (const k of flat(r)) { const plain = byWords ? k.replace(TWIN, '') : k; if (seen.has(plain)) again.push(plain); seen.add(plain); }
    if (again.length) say({ weight: byWords ? 'look' : 'differs', code: 'twice', key: 'twice', of: [idOf(r)], at: idOf(r), turned: Math.max(1, r.pages.findIndex((p, i) => p.some((k) => again.includes(k) && r.pages.slice(0, i).flat().includes(k))) + 1), steps: r.steps, text: byWords ? 'rows with the very same words stand there more than once: one record twice, or two alike?' : `${again.length === 1 ? 'one row stands' : `${again.length} rows stand`} there twice${r.pages.length > 1 ? ', over the pages' : ''}`, extra: [...new Set(again)] });
  }

  /* Each choice is a part of everything */
  const odd = new Set(), marks = (r, but) => r.on.filter((id) => kindOf(table, id)?.id !== but.id && kindOf(table, id)?.what === 'narrow').sort().join(), strange = new Map();
  for (const kind of narrowing(table)) {
    const all = kind.sure ? base : kind.all ? has(table, kind.all) : null;
    for (const id of kind.choices) {
      const r = has(table, id);
      if (!r || !all || r === all || !whole(all) || !held(id, idOf(all))) continue;
      const extra = minus(setOf(r), setOf(all));
      if (!extra.length) continue;
      odd.add(id);
      /* what else is chosen by itself has to stand as it stood, or the choice opened more than it says */
      const certain = kind.clear && marks(r, kind) === marks(all, kind) && !byWords && narrowing(table).every((k) => k === kind || k.sure || k.on), key = `part ${idOf(all)}${certain ? '' : ` ${id}`}`;
      strange.set(key, [...(strange.get(key) ?? []), { id, all, extra, certain }]);
    }
  }
  /* several choices that bring what the whole list has not: it is the whole list that stops too early, and that is one thing */
  for (const [key, own] of strange) {
    const [{ id, all, certain }] = own, extra = [...new Set(own.flatMap((x) => x.extra))];
    say({ weight: certain ? 'differs' : 'look', code: 'part', key, of: [idOf(all), ...own.slice(0, 3).map((x) => x.id)], at: id, steps: [id], extra,
      text: own.length > 1 ? `the whole list holds ${setOf(all).size} rows, and ${extra.length} more come by ${own.slice(0, 5).map((x) => name(x.id)).join(', ')}` : `${name(id)} brings ${extra.length} ${extra.length === 1 ? 'row that is' : 'rows that are'} not in the whole list` });
  }

  /* The number on a choice. It counts the rows where the numbers of its fellows do */
  const counted = narrowing(table).flatMap((k) => k.choices.map((id) => ({ kind: k, c: choiceOf(table, id), r: id === k.on ? base : has(table, id) }))).filter((x) => x.r && x.r.whole && held(idOf(x.r)))
    .map((x) => ({ ...x, rows: flat(x.r).length, once: new Set(flat(x.r)).size, says: [...new Set([base.counts?.[x.c.id] ?? x.c.count, x.r.counts?.[x.c.id]].filter((n) => n !== undefined && n !== null))] })).filter((x) => x.says.length);
  const rightly = (x) => x.says.every((n) => n === x.rows || n === x.once);
  for (const kind of narrowing(table)) {
    const own = counted.filter((x) => x.kind === kind), wrong = own.filter((x) => !rightly(x)), rights = (own.length > 1 ? own : counted).filter((x) => rightly(x) && x.rows);
    if (!wrong.length) continue;
    const certain = rights.length && rights.length >= wrong.length, line = (x) => { const n = x.says.find((v) => v !== x.rows && v !== x.once); return `${name(x.c.id)} says ${n}, and ${come(x.rows)}`; };
    if (certain) for (const x of wrong) say({ weight: 'differs', code: 'number', key: `number ${x.c.id}`, of: ['', idOf(x.r), idOf(rights[0].r)], at: idOf(x.r), steps: x.r.steps.length ? x.r.steps : [x.c.id], text: `${line(x)}${x.r.pages.length > 1 ? ' over all pages' : ''}. The other numbers there are right` });
    else say({ weight: 'look', code: 'number', key: `number ${kind.id}`, of: ['', idOf(wrong[0].r)], at: idOf(wrong[0].r), steps: [wrong[0].c.id], text: `the numbers by ${wrong.map((x) => name(x.c.id)).slice(0, 5).join(', ')} are not the rows that come (${wrong.slice(0, 3).map((x) => line(x)).join('; ')}): do they count something else?` });
  }

  /* The numbers on the choices of one kind while a choice of another one holds. There are products whose numbers always say the whole: only where one of them follows is another held to it */
  for (const kind of narrowing(table)) {
    const seen = [];
    for (const r of readings) {
      if (r.steps.length !== 1 || r.anew || !r.whole || !held(idOf(r)) || kindOf(table, r.steps[0])?.id === kind.id || kindOf(table, r.steps[0])?.what === 'order') continue;
      for (const id of kind.choices) {
        const n = r.counts?.[id], pair = [has(table, r.steps[0], id), has(table, id, r.steps[0])].find((x) => x?.whole && held(idOf(x)));
        if (n === undefined || n === null || (!pair && !(kind.on === id && kind.sure))) continue;
        const of = pair ?? r, rows = flat(of).length;
        seen.push({ r, id, n, rows, of, right: n === rows || n === new Set(flat(of)).size });
      }
    }
    const right = seen.filter((x) => x.right), wrong = seen.filter((x) => !x.right);
    if (!wrong.length || !right.some((x) => x.n !== (base.counts?.[x.id] ?? choiceOf(table, x.id).count))) continue;
    const w = wrong[0];
    say({ weight: right.length >= wrong.length ? 'differs' : 'look', code: 'number-with', key: `number-with ${kind.id}`, of: ['', idOf(w.r), idOf(w.of), ...right.slice(0, 1).flatMap((x) => [idOf(x.r), idOf(x.of)])], at: idOf(w.of), steps: w.of.steps,
      text: `with ${name(w.r.steps[0])} chosen, ${name(w.id)} says ${w.n}, and ${come(w.rows)}. ${right.length} other numbers there go with what is chosen${wrong.length > 1 ? `, and ${wrong.length} do not` : ''}` });
  }

  /* One choice and then another of another kind: what both have in common, whichever came first */
  for (const [i, one] of narrowing(table).entries()) for (const two of narrowing(table).slice(i + 1)) for (const a of one.choices) for (const b of two.choices) {
    const alone = [has(table, a), has(table, b)], [ab, ba] = [has(table, a, b), has(table, b, a)];
    if ((!ab && !ba) || !whole(...alone) || !held(a, b) || odd.has(a) || odd.has(b)) continue;
    const [left, right] = alone.map(setOf), common = both(left, right);
    const line = (r, weight, first, second, text, want) => say({ weight, code: 'pair', key: `pair ${kindOf(table, first).id} ${kindOf(table, second).id}`, of: ['', a, b, ...(ab ? [`${a}>${b}`] : []), ...(ba ? [`${b}>${a}`] : [])], at: idOf(r), steps: r.steps, text, missing: minus(want, setOf(r)), extra: minus(setOf(r), want) });
    const rounds = [[ab, a, b, right], [ba, b, a, left]].filter(([r]) => r && whole(r) && held(idOf(r)));
    const wrong = rounds.filter(([r]) => !equal(setOf(r), common));
    const told = ([r, first, second, last]) => `${name(first)} and then ${name(second)}: ${equal(setOf(r), last) ? `${name(second)} forgets ${name(first)}. ` : ''}${come(setOf(r).size)}, and ${common.size} belong to both`;
    if (one.sure && two.sure) {
      for (const w of wrong) {
        /* the page that came does not show the first any more, and so does not say that it holds */
        const away = w[0].stands && !kindOf(table, w[1]).choices.some((id) => w[0].stands.includes(id));
        line(w[0], away ? 'look' : 'differs', w[1], w[2], `${told(w)}${away ? `. ${name(w[1])} does not stand there any more: is that a page of its own?` : ''}`, common);
      }
      continue;
    }
    if (!wrong.length) continue;
    /* Something of these kinds may have been chosen before anybody pressed, and the page does not say it. What does not hang on that: which came first */
    if (rounds.length === 2 && !equal(setOf(ab), setOf(ba))) {
      const w = wrong.find(([r, , , last]) => equal(setOf(r), last)) ?? wrong[0], other = w[0] === ab ? ba : ab;
      /* views of one place, of which one holds at a time, look like this too: unless something is always chosen of each */
      const instead = rounds.every(([r, , , last]) => equal(setOf(r), last)) && ![one, two].every((k) => k.sure || k.on);
      if (instead) line(w[0], 'look', w[1], w[2], `${name(w[1])} and then ${name(w[2])}: the second takes the place of the first, both ways. Is one meant to add to the other?`, common);
      else if (one.clear && two.clear) line(w[0], 'differs', w[1], w[2], `${told([...w]).split(':')[0]}: ${come(setOf(w[0]).size)}, and the other way round ${setOf(other).size}`, setOf(other));
    }
  }

  /* Another choice of the same kind takes the place of the first */
  for (const kind of narrowing(table)) for (const a of kind.choices) for (const b of kind.choices) {
    const r = a !== b && has(table, a, b), alone = r && (kind.on === b && !has(table, b) ? base : has(table, b));
    if (!r || !alone || !whole(r, alone) || !held(idOf(r), a, b) || equal(setOf(r), setOf(alone))) continue;
    const first = has(table, a), marked = r.on.includes(a) && r.on.includes(b);
    if (marked && first && (equal(setOf(r), both(setOf(first), setOf(alone))) || equal(setOf(r), new Set([...setOf(first), ...setOf(alone)])))) continue;
    /* that the one goes when the other comes is certain where the page shows it: a list of choices holds one, and a mark went over */
    const certain = kind.clear && kind.single !== false && !marked && (kind.single || (r.on.includes(b) && !r.on.includes(a)));
    say({ weight: certain ? 'differs' : 'look', code: 'same', key: `same ${kind.id}`, of: [a, idOf(alone), idOf(r)], at: idOf(r), steps: r.steps, text: `${name(a)} and then ${name(b)}: ${come(setOf(r).size)}, and ${name(b)} alone brings ${setOf(alone).size}`, missing: minus(setOf(alone), setOf(r)), extra: minus(setOf(r), setOf(alone)) });
  }

  /* An order: the same rows, really in that order, and its reverse */
  for (const r of readings) {
    const orders = r.steps.filter((id) => kindOf(table, id)?.what === 'order');
    if (!orders.length || r.anew || !held(idOf(r))) continue;
    const c = choiceOf(table, orders.at(-1)), rest = r.steps.filter((id) => !orders.includes(id)), without = has(table, ...rest);
    if (without && whole(r, without) && held(idOf(without)) && !equal(setOf(r), setOf(without))) {
      const missing = minus(setOf(without), setOf(r)), extra = minus(setOf(r), setOf(without)), forgets = rest.length && equal(setOf(r), setOf(base)), last = r.steps.at(-1);
      say({ weight: 'differs', code: 'order-rows', key: `order-rows ${c.how} ${missing.length ? 'less' : 'more'}`, of: [idOf(without), idOf(r)], at: idOf(r), steps: r.steps, missing, extra,
        text: forgets ? `${r.steps.map(name).join(' and then ')}: ${name(last)} forgets ${name(r.steps[0])}, and all the rows come` : `the order by ${name(c.id)} is not the same rows: ${setOf(r).size}, and ${setOf(without).size} without it` });
    }
    if (c.column === undefined || !r.values?.length || r.steps.at(-1) !== c.id) continue;
    const { type, values } = valuesOf(r.values), filled = values.filter((v) => v !== null && v !== ''), seen = r.values.map((v) => String(v ?? '').trim()).filter(Boolean);
    if (type === 'text') {
      const collate = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true, ignorePunctuation: true });
      if (filled.length > 2 && wayOf(filled.map((v) => v.toLowerCase()), (a, b) => a <= b) === null && wayOf(filled, (a, b) => collate.compare(a, b) <= 0) === null) {
        say({ weight: 'look', code: 'order-values', key: `order-values ${c.id}`, of: [idOf(r)], at: idOf(r), steps: r.steps, text: same(flat(r), flat(without ?? base)) ? `the heading ${name(c.id)} changed nothing in the order` : `by ${name(c.id)} the column does not go by its letters: ${seen.slice(0, 6).map((t) => cut(t, 24)).join(' | ')}` });
      }
      continue;
    }
    if (filled.length < 3 || wayOf(filled) !== null) continue;
    const letters = wayOf(seen) !== null || wayOf(seen.map((t) => t.replace(/[^\d.]/g, ''))) !== null, start = filled.findIndex((v, i) => wayOf(filled.slice(i)) !== null);
    /* one or two that are kept at the head are a habit of products, and no fault of the order */
    const pinned = start <= 2 && filled.length - start > 2, idle = without && same(flat(r), flat(without));
    const text = `by ${name(c.id)} the ${type === 'date' ? 'dates' : 'numbers'} stand ${letters ? 'in the order of letters' : idle ? 'as they stood before: the heading changed nothing' : r.pages.length > 1 && perPage(r, values) ? 'in order on each page by itself, and not over the pages' : 'in no order'}: ${seen.slice(0, 7).map((t) => cut(t, 18)).join(' | ')}`;
    say({ weight: !letters && (pinned || idle || r.steps.length > 1) ? 'look' : 'differs', code: letters ? 'order-letters' : 'order-values', key: `order-values ${c.id}`, of: [idOf(r)], at: idOf(r), steps: r.steps, text });
  }
  for (const c of choices.filter((x) => x.how === 'sort')) {
    const [one, two] = [has(table, c.id), has(table, c.id, c.id)];
    if (!one?.values || !two?.values || flat(one).length < 3) continue;
    const ways = [one, two].map((r) => { const { type, values } = valuesOf(r.values); return type === 'text' ? null : wayOf(values.filter((v) => v !== null)); });
    if (ways[0] && ways[0] === ways[1] && !same(flat(two), flat(base))) say({ weight: 'look', code: 'order-reverse', key: `order-reverse ${c.id}`, of: [c.id, idOf(two)], at: idOf(two), steps: two.steps, text: `the heading ${name(c.id)} pressed a second time does not turn the order around` });
  }

  /* Two orders of a menu of which one is the other turned around, by their names. Rows that are equal in what is ordered may stand any way: so it is a look */
  const turns = choices.filter((c) => c.how !== 'sort' && kindOf(table, c.id)?.what === 'order');
  for (const [i, one] of turns.entries()) for (const two of turns.slice(i + 1)) {
    const at = (c) => has(table, c.id) ?? (kindOf(table, c.id).on === c.id ? base : null), [a, b] = [at(one), at(two)];
    if (!turned(one.words, two.words) || !whole(a, b) || !equal(setOf(a), setOf(b)) || setOf(a).size < 4) continue;
    const place = new Map(flat(b).map((k, n) => [k, n])), list = flat(a);
    let same = 0, all = 0;
    for (let x = 0; x < list.length; x += 1) for (let y = x + 1; y < list.length; y += 1) { all += 1; if (place.get(list[x]) < place.get(list[y])) same += 1; }
    if (same / all > (OF_TIME.test(one.words) ? 0.1 : 0.85)) say({ weight: 'look', code: 'order-turned', key: `order-turned ${one.id} ${two.id}`, of: [idOf(a), idOf(b)], at: idOf(b), steps: b.steps.length ? b.steps : a.steps, text: `${name(two.id)} is not ${name(one.id)} turned around: ${same === all ? 'the rows stand in the same order' : `${Math.round((same / all) * 100)} of 100 pairs of rows stand the same way in both`}` });
  }

  /* The page loaded anew */
  const gone = [];
  for (const r of readings.filter((x) => x.anew)) {
    const before = has(table, ...r.steps);
    if (!before || !whole(before, r) || !held(idOf(before), idOf(r)) || equal(setOf(before), setOf(r))) continue;
    const line = { code: 'anew', of: ['', idOf(before), idOf(r)], at: idOf(r), steps: r.steps, missing: minus(setOf(before), setOf(r)), extra: minus(setOf(r), setOf(before)) };
    /* an address says a choice when it is not that of the page as it opens, nor of another choice with other rows */
    const at = (x) => x.url.replace(/\/?#?\/?$/, '');
    if (at(before) === at(base) || readings.some((x) => !x.anew && x !== before && at(x) === at(before) && !equal(setOf(x), setOf(before)))) gone.push(line);
    else say({ ...line, weight: 'differs', key: `anew ${kindOf(table, r.steps[0]).id}`, text: `${r.steps.map(name).join(' and then ')}, and the page loaded anew: ${come(setOf(r).size)}, and before it ${setOf(before).size}. The address says the choice, ${before.url}` });
  }
  if (gone.length) say({ ...gone[0], weight: 'look', key: 'anew', text: `the address does not hold what was chosen: a refresh lets go of ${gone.map((l) => l.steps.map(name).join(' + ')).join(', ')}` });

  /* A number beside the list that goes with its rows: where it did so three times and more, it counts them */
  const places = new Map();
  for (const r of readings.filter((x) => x.whole && held(idOf(x)))) for (const a of r.around ?? []) a.numbers.forEach((n, i) => { const id = `${a.where} ${i}`; places.set(id, [...(places.get(id) ?? []), { r, n, text: a.text, right: n === flat(r).length || n === new Set(flat(r)).size }]); });
  for (const [where, seen] of places) {
    const right = seen.filter((s) => s.right), wrong = seen.filter((s) => !s.right);
    if (!wrong.length || new Set(right.map((s) => s.n)).size < 2) continue;
    const certain = right.length >= 3 && new Set(right.map((s) => s.n)).size >= 3 && right.length > wrong.length * 2;
    for (const w of wrong.sort((a, b) => a.r.steps.length - b.r.steps.length)) say({ weight: certain ? 'differs' : 'look', code: 'total', key: `total ${where}`, of: [idOf(w.r), ...right.slice(0, 2).map((s) => idOf(s.r))], at: idOf(w.r), steps: w.r.steps, text: `beside the list stands ${w.text ? `"${cut(w.text, 60)}"` : w.n}, and ${come(flat(w.r).length)}${certain ? `. In ${right.length} other steps this number is the number of the rows` : ''}` });
  }

  /* What is only worth a look */
  for (const c of choices.filter((x) => x.how === 'search')) {
    const r = has(table, c.id), words = c.words.toLowerCase();
    const without = r ? [...setOf(r)].filter((k) => !(table.rows[k] ?? '').toLowerCase().includes(words)) : [];
    const missed = r && r.whole && base.whole && flat(r).length && !minus(setOf(r), setOf(base)).length ? minus(setOf(base), setOf(r)).filter((k) => (table.rows[k] ?? '').toLowerCase().includes(words)) : [];
    if (missed.length) say({ weight: 'look', code: 'words-missing', key: 'words-missing', of: ['', c.id], at: c.id, steps: [c.id], missing: missed, text: `${name(c.id)} leaves out ${missed.length} ${missed.length === 1 ? 'row' : 'rows'} in which the word stands` });
    if (without.length) say({ weight: 'look', code: 'words', key: 'words', of: [c.id], at: c.id, steps: [c.id], text: `${name(c.id)} brings ${without.length} of ${setOf(r).size} rows in which the word is not seen`, extra: without });
  }
  const still = narrowing(table).flatMap((k) => k.choices.filter((id) => { const r = has(table, id), all = k.sure ? base : has(table, k.all); return r && all && r !== all && id !== k.all && flat(all).length > 1 && whole(r, all) && equal(setOf(r), setOf(all)); }));
  if (still.length) say({ weight: 'look', code: 'idle', key: 'idle', of: ['', still[0]], at: still[0], steps: [still[0]], text: `${still.slice(0, 6).map(name).join(', ')}${still.length > 6 ? ` and ${still.length - 6} more` : ''}: the same rows as without a choice. Do they do anything?` });
  const empty = readings.filter((r) => !flat(r).length && r.steps.length && !r.anew), says = new Map();
  for (const r of empty) { const text = (r.says ?? []).slice(0, 2).join(' / '); says.set(text, [...(says.get(text) ?? []), r]); }
  for (const [text, list] of says) say({ weight: 'look', code: 'nothing', key: `nothing ${text}`, of: [idOf(list[0])], at: idOf(list[0]), steps: list[0].steps, text: `nothing comes after ${list.slice(0, 3).map((r) => r.steps.map(name).join(' + ')).join(', ')}${list.length > 3 ? ` and ${list.length - 3} more` : ''}: the page ${text ? `says "${cut(text, 120)}"` : 'says nothing new'}` });
  /* by twos it is often only that the one is not offered beside the other */
  for (const r of Object.values(table.readings).filter((x) => x.gone && (x.steps.length < 2 || !/does not stand there$/.test(x.gone)))) say({ weight: 'look', code: 'gone', key: `gone ${r.steps.at(-1)}`, of: [idOf(r)], at: idOf(r), steps: r.steps, text: `${r.steps.map(name).join(' and then ')}: ${r.gone}` });
  return lines.sort((a, b) => RANK.indexOf(a.code) - RANK.indexOf(b.code));
}
/** Every page by itself goes one way, and all of them the same. */
function perPage(r, values) {
  let at = 0;
  const ways = r.pages.map((p) => wayOf(values.slice(at, at += p.length).filter((v) => v !== null)));
  return ways.every((w) => w !== null) && new Set(ways.filter(Boolean)).size <= 1;
}

/** What was looked at a second time counts as it came then. A line that did not come again is a look; one that was not looked at again yet says so (`once`). */
export function hold(table) {
  const first = linesOf(table), second = Object.keys(table.second ?? {}).length ? linesOf({ ...table, readings: { ...table.readings, ...table.second } }) : [];
  return first.map((line) => {
    if (line.weight !== 'differs') return line;
    if (line.of.some((id) => !table.second?.[id])) return { ...line, once: true };
    const again = second.find((l) => l.key === line.key && l.weight === 'differs');
    return again ? { ...again, also: line.also } : { ...line, weight: 'look', text: `the first time and not the second: ${line.text}` };
  });
}

/* What is said. */

const wordsOf = (table, keys, most = 5) => `${keys.slice(0, most).map((k) => cut(table.rows?.[k] ?? k, 90)).join(' | ')}${keys.length > most ? ` | and ${keys.length - most} more` : ''}`;
/** The steps in words that a person can repeat. */
export function stepsInWords(table, { steps, anew, turned }) {
  const one = (id, i) => {
    const c = choiceOf(table, id), menu = c.folded && c.menu ? `open "${c.menu}" and ` : '';
    return c.how === 'select' ? `choose "${c.words}"${c.label ? ` in "${c.label}"` : ''}` : c.how === 'search' ? `write "${c.words}" into the search and send it` : c.how === 'sort' ? `press the heading "${c.words}"${steps[i - 1] === id ? ' again' : ''}` : `${menu}press "${c.words}"`;
  };
  return [`stand on ${table.address}`, ...steps.map(one), ...(turned > 1 ? [`turn to page ${turned}`] : []), ...(anew ? ['load the page anew'] : [])].join('; ');
}
const rowsIn = (n) => `${n} ${n === 1 ? 'row' : 'rows'}`;

/** The lines with their numbers. A line keeps its number for good, also when the table goes on later: a claim may point at it. */
function numbered(table) {
  const lines = hold(table), ids = table.ids ??= { D: {}, L: {} };
  const give = (letter, list) => { for (const l of list) ids[letter][l.key] ??= Object.keys(ids[letter]).length + 1; return list.map((l) => ({ ...l, n: `${letter}${ids[letter][l.key]}` })).sort((a, b) => a.n.slice(1) - b.n.slice(1)); };
  return { hard: give('D', lines.filter((l) => l.weight === 'differs' && !l.once)), once: lines.filter((l) => l.once), looks: give('L', lines.filter((l) => l.weight === 'look')) };
}
export const fileOf = (table) => `sift-${table.member}-${table.n}.json`;
/** What stands first in the file, in the same shape as in every table of the hands: whoever counts them reads no more than this. */
export function headOf(table) {
  const { hard, looks } = numbered(table), plain = (text) => cut(text.replace(/\s+/g, ' ').trim(), 260);
  return {
    command: 'sift', member: table.member, where: table.address, at: table.at, steps: Object.keys(table.readings).length,
    differs: hard.map((l) => ({ n: l.n, says: plain(l.text), picture: table.pictures?.[l.key] ? `shots/${table.pictures[l.key].split(/[\\/]/).at(-1)}` : '' })),
    look: looks.map((l) => ({ n: l.n, says: plain(l.text) })),
  };
}

/** The table for whoever asked. */
export function say(table) {
  const out = [], base = has(table), { hard, once, looks } = numbered(table);
  if (!base) return ['no list was read'];
  if (table.member) out.push(`RUN/tables/${fileOf(table)}`);
  const steps = Object.keys(table.readings).length, all = flat(base).length;
  out.push(`the list at ${table.address}: ${rowsIn(all)}${base.pages.length > 1 ? ` on ${base.pages.length} pages` : ''}${base.whole ? '' : ' that were read, and there are more'}. Rows are known by ${{ link: 'their links', number: 'the number that each begins with' }[table.rule.by] ?? 'their words'}. ${steps} steps`);
  if (table.wild?.length) out.push(`the list changed by itself while it was read: ${wordsOf(table, table.wild)}`);
  let shown = 0;
  for (const kind of table.kinds) {
    if (shown > 45) { out.push('more choices stand in the file'); break; }
    out.push(`${kind.what === 'order' ? 'orders' : kind.what === 'search' ? 'search' : kind.name}${kind.what === 'size' ? ' (how many on a page)' : ''}:`);
    const tried = kind.choices.map((id) => ({ c: choiceOf(table, id), r: id === kind.on && !kind.toggle ? base : has(table, id) })), without = tried.filter((x) => !x.r), alone = without.filter((x) => table.readings[x.c.id]?.gone), left = without.filter((x) => !alone.includes(x));
    for (const { c, r } of tried.filter((x) => x.r).slice(0, 12)) {
      const n = flat(r).length, says = r.counts?.[c.id] ?? c.count;
      out.push(`  ${c.words}: ${rowsIn(n)}${r.whole ? '' : ' and more'}${r.pages.length > 1 ? `, ${r.pages.length} pages` : ''}${says === undefined || says === null ? '' : `, says ${says}`}${c.on ? ', chosen as the page opens' : ''}`);
      shown += 1;
    }
    if (alone.length) out.push(`  brought no list: ${alone.slice(0, 8).map((x) => x.c.words).join(', ')}${alone.length > 8 ? ` and ${alone.length - 8} more` : ''}`);
    if (left.length) out.push(`  not tried: ${left.slice(0, 8).map((x) => x.c.words).join(', ')}${left.length > 8 ? ` and ${left.length - 8} more` : ''}`);
  }
  out.push('', hard.length ? `differs (${hard.length}), each seen twice:` : 'differs: nothing');
  hard.forEach((l, i) => {
    if (i >= 9) { if (i < 20) out.push(`${l.n} ${cut(l.text, 200)}`); return; }
    const r = (table.second ?? {})[l.at] ?? table.readings[l.at];
    out.push(`${l.n} ${cut(l.text, 260)}`, `   steps: ${stepsInWords(table, { steps: l.steps, anew: r?.anew, turned: l.turned })}`);
    if (l.missing.length) out.push(`   missing (${l.missing.length}): ${wordsOf(table, l.missing)}`);
    if (l.extra.length) out.push(`   ${l.code === 'twice' ? 'twice' : 'too many'} (${l.extra.length}): ${wordsOf(table, l.extra)}`);
    if (l.also.length) out.push(`   the same after: ${l.also.slice(0, 3).map((s) => s.map((id) => `"${choiceOf(table, id).words}"`).join(' + ') || 'nothing chosen').join(', ')}${l.also.length > 3 ? ` and ${l.also.length - 3} more` : ''}`);
    const picture = table.pictures?.[l.key];
    if (picture) out.push(`   picture: ${picture}`);
  });
  if (once.length) out.push('', `seen once, and not looked at again yet (${once.length}):`, ...once.slice(0, 6).map((l) => `  ${cut(l.text, 200)}`));
  out.push('', looks.length ? 'look (no more than a question):' : 'look: nothing', ...looks.slice(0, 20).map((l) => `${l.n} ${cut(l.text, 260)}${l.extra.length && ['words', 'twice'].includes(l.code) ? `: ${wordsOf(table, l.extra, 3)}` : ''}`));
  if (looks.length > 20) out.push(`and ${looks.length - 20} more in the file`);
  for (const note of table.notes ?? []) out.push(cut(note, 260));
  return out.slice(0, 118);
}

/** After a change, the same steps: which rows came to or left which choice, and which numbers moved. */
export function moved(before, after) {
  const out = [], rows = { ...before.rows, ...after.rows }, table = { rows }, nameOf = (r) => (r.steps.length ? r.steps.map((id) => `"${choiceOf(before, id).words}"`).join(' + ') : 'the list as it opens');
  for (const [id, r] of Object.entries(before.readings)) {
    const now = after.readings[id];
    if (r.steps.length > 1 || r.anew || !now || r.gone || now.gone) continue;
    const [was, is] = [flat(r), flat(now)], came = is.filter((k) => !was.includes(k)), left = was.filter((k) => !is.includes(k));
    if (came.length || left.length) out.push(`${nameOf(r)}: ${was.length} -> ${rowsIn(is.length)}`, ...(came.length ? [`   came (${came.length}): ${wordsOf(table, came)}`] : []), ...(left.length ? [`   left (${left.length}): ${wordsOf(table, left)}`] : []));
  }
  for (const c of before.choices) {
    const now = after.choices.find((x) => x.id === c.id);
    if ((c.count ?? null) !== (now?.count ?? null)) out.push(`the number at "${c.words}": ${c.count ?? 'none'} -> ${now?.count ?? 'none'}`);
  }
  const around = (t) => new Map((t.readings['']?.around ?? []).map((a) => [a.where, a]));
  for (const [where, a] of around(before)) { const now = around(after).get(where); if (now && !same(a.numbers, now.numbers)) out.push(`beside the list: ${cut(a.text || a.numbers.join(', '), 80)} -> ${cut(now.text || now.numbers.join(', '), 80)}`); }
  return out.length ? out.slice(0, 110) : ['nothing moved: no row came or left, and no number changed'];
}
