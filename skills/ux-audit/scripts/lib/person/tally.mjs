// `tally`, what is thought: a number that stands on a link is held against the rows that the link opens, and a link in a row against the list that it leads to.
// No browser here: what stood on the pages comes in as words (tally-page.mjs). A line is hard only where others of its kind are right: a number may count something else.
import { chmodSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { UsageError } from './args.mjs';
import { keyRule, keysOf } from './sift-hold.mjs';
import { readList } from './sift-page.mjs';
import { actsOf, addressOf, kindOf } from './signs.mjs';
import { folder, readJson, writeJson } from './store.mjs';
import { numbersHere, openLists } from './tally-page.mjs';
import { left } from './tool.mjs';

const PAGE = /^(p|page|pg|offset|start|skip|cursor|after|before|from|limit|per_?page|size)$/i;
/* what a number stands with when it counts no rows: a time, a size, a price, a share */
const UNIT = /(?<![\p{L}])(ago|secs?|seconds?|mins?|minutes?|hours?|hrs?|days?|weeks?|months?|years?|yesterday|today|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|[kmg]i?b|bytes?|px|kg|km|cm|mm|ms|page|version|לפני|שניות|דקות|דקה|שעות|שעה|ימים|יום|שבועות|שבוע|חודשים|חודש|שנים|שנה|עמוד|גרסה|ק"ג|ק"מ|ש"ח|ינו|פבר|מרץ|אפר|מאי|יונ|יול|אוג|ספט|אוק|נוב|דצמ)(?![\p{L}])/iu;
const COUNT = /^(?:(.*?)[\s:·•|-]*)?\(?(?<![\p{L}\p{N}#.,:/$€£₪%+-])(\d{1,3}(?:,\d{3})+|\d{1,6})(?![\p{L}\p{N}%$€£₪/]|[.,:-]\d)\)?(?:\s+(.*))?$/su;

/** The number that a link says of what it opens, and the words that go with it; or null. `beside`: what stands beside it and is a number alone, `label`: its name where that is not seen. */
export function numberIn({ url, text, beside, label }) {
  const said = String(text ?? '').trim(), whole = beside && !/\d/.test(said) ? `${said} ${beside}` : said, found = whole.length <= 60 && COUNT.exec(whole);
  if (!found || (whole.match(/\d+(?:,\d{3})*/g) ?? []).length !== 1) return null;
  const [, before = '', number, after = ''] = found, n = Number(number.replace(/,/g, ''));
  /* in the middle of words it is a part of a name */
  if (before.trim() && after.trim()) return null;
  const words = (before.trim() || after.trim() || label || '').trim();
  if (UNIT.test(words)) return null;
  const at = new URL(url), last = decodeURIComponentSafe(at.pathname.split('/').filter(Boolean).at(-1) ?? '');
  if (last === String(n) || [...at.searchParams].some(([k, v]) => PAGE.test(k) && v === String(n))) return null;
  if (!words && !at.search) return null;
  return { n, words };
}
function decodeURIComponentSafe(text) { try { return decodeURIComponent(text); } catch { return text; } }

const MOST = 400, OF_A_KIND = { n: 5, l: 3 };
/** Without the links that open a record of a list: a number in the name of a record counts nothing. */
const counting = (items, opened) => { const records = new Set(Object.values(opened).flatMap((l) => l.keys)); return items.filter((i) => { const at = new URL(i.url); return at.search || at.hash || !records.has(at.pathname); }); };

/** Which addresses are opened next: one of each kind before a second one, small numbers first. */
export function next({ items: all, links = [], opened }, most) {
  const items = counting(all, opened);
  const kinds = new Map(), add = (key, one) => kinds.set(key, [...(kinds.get(key) ?? []), one]);
  /* what was opened of a kind already: a few of each are enough to know whether its numbers are rows */
  const had = new Map(), count = (key, url) => { if (opened[url]) had.set(key, (had.get(key) ?? new Set()).add(url)); };
  for (const i of items) count(`n ${i.kind}`, i.url);
  for (const l of links) count(`l ${l.kind}`, l.url);
  const may = ({ url, words }) => !opened[url] && !actsOf({ words, url });
  for (const i of items.filter(may)) add(`n ${i.kind}`, { url: i.url, rank: i.n > MOST ? 1e9 + i.n : i.n > 2 ? i.n : i.n ? 1e5 + i.n : 1e6 });
  for (const l of links.filter(may)) add(`l ${l.kind}`, { url: l.url, rank: 0 });
  const queues = [...kinds].map(([key, list]) => [...new Set(list.sort((a, b) => a.rank - b.rank).map((x) => x.url))].slice(0, Math.max(0, OF_A_KIND[key[0]] - (had.get(key)?.size ?? 0)))), out = [];
  while (out.length < most && queues.some((q) => q.length)) for (const q of queues) {
    let url = q.shift();
    while (url && out.includes(url)) url = q.shift();
    if (url && out.length < most) out.push(url);
  }
  return out;
}

const name = (i) => `"${i.words}${i.words ? ' ' : ''}${i.n}"`;
const rowsIn = (n) => `${n} ${n === 1 ? 'row' : 'rows'}`;
const pathKind = (url) => kindOf(url).split('?')[0];
/** The list that most addresses of one kind open: where one of them opens another one, that is no list of what was asked for. */
function usual(opened) {
  const by = new Map();
  for (const [url, l] of Object.entries(opened)) if (l.found && l.keys.length) { const signs = by.get(pathKind(url)) ?? new Map(); signs.set(l.sign, (signs.get(l.sign) ?? 0) + 1); by.set(pathKind(url), signs); }
  return (url) => [...(by.get(pathKind(url)) ?? new Map())].sort((a, b) => b[1] - a[1])[0]?.[0];
}

const usualOf = (opened) => { const by = usual(opened), many = new Map(); for (const url of Object.keys(opened)) many.set(pathKind(url), (many.get(pathKind(url)) ?? 0) + 1); return { sign: by, alone: (url) => many.get(pathKind(url)) === 1 }; };
/** What is chosen on the page of a link and is not in the address that the link opens. What the link itself sets another way is its own choice, and an order loses no row. */
function lostBy(i) {
  if (!i.page) return [];
  const here = new URL(i.page), to = new URL(i.url);
  if (here.pathname !== to.pathname) return [];
  return [...here.searchParams].filter(([k, v]) => v && v !== '0' && !PAGE.test(k) && !/sort|order|dir|view|tab|lang/i.test(k) && !to.searchParams.get(k)).map(([k, v]) => `${k}=${v}`);
}

/** What does not add up: { differs, look, right }. Each line: { key, says, items: what it is about }. */
export function judge({ items: all, links = [], opened }) {
  const items = counting(all, opened);
  const differs = [], look = [], { sign, alone } = usualOf(opened), kinds = new Map(), forget = new Map(), chosen = [];
  let right = 0;
  for (const i of items) {
    const l = opened[i.url];
    if (!l || kinds.get(i.kind)?.some((x) => x.i.url === i.url && x.i.n === i.n)) continue;
    const none = !l.found || (sign(i.url) && l.sign !== sign(i.url)), count = none ? 0 : new Set(l.keys).size;
    /* a page of a kind that was opened once, with two or three things on it: its head may be taken for a list */
    if (!none && l.whole && count <= 3 && i.n !== count && alone(i.url)) continue;
    const is = none ? (i.n === 0 ? 'nothing' : 'none') : i.n === count || (l.whole && i.n === l.keys.length) ? 'right' : !l.whole && i.n >= count ? 'unknown' : 'wrong';
    const one = { i, is, count, more: !l.whole }, lost = is === 'wrong' ? lostBy(i) : [];
    if (is === 'wrong' && i.chosen && (!i.page || new URL(i.page).pathname === new URL(i.url).pathname)) chosen.push(one);
    else if (lost.length) { const key = `${new URL(i.page).pathname} ${lost.map((x) => x.split('=')[0]).join('&')}`; forget.set(key, [...(forget.get(key) ?? []), { ...one, lost }]); }
    else kinds.set(i.kind, [...(kinds.get(i.kind) ?? []), one]);
  }
  const without = [], opens = (x) => `${name(x.i)} opens ${x.more ? 'more than ' : ''}${rowsIn(x.count)}`;
  for (const [key, all] of forget) {
    const own = all.filter((x) => x.i.on === all[0].i.on), more = new Set(all.map((x) => x.i.on)).size - 1;
    differs.push({ key: `forget ${key}`, items: own.slice(0, 1).map((x) => x.i), says: `${own.length} ${own.length === 1 ? 'link' : 'links'} on ${own[0].i.on} ${own.length === 1 ? 'forgets' : 'forget'} "${own[0].lost.join('&')}", which is chosen there, and ${own.length === 1 ? 'its number does' : 'their numbers do'} not: ${own.slice(0, 3).map(opens).join(', ')}${more > 0 ? `. The same on ${more} more ${more === 1 ? 'page' : 'pages'} like it` : ''}` });
  }
  if (chosen.length) look.push({ key: 'chosen', items: chosen.slice(0, 1).map((x) => x.i), says: `${name(chosen[0].i)} is chosen already, and pressed again it opens ${chosen[0].more ? 'more than ' : ''}${rowsIn(chosen[0].count)} (on ${chosen[0].i.on}${chosen.length > 1 ? `, and ${chosen.length - 1} more like it` : ''}): is that said to whoever presses?` });
  for (const [kind, all] of kinds) {
    const good = all.filter((x) => x.is === 'right'), telling = good.filter((x) => x.i.n > 0).length, wrong = all.filter((x) => x.is === 'wrong');
    right += good.length;
    without.push(...all.filter((x) => x.is === 'none').map((x) => x.i));
    const line = (x) => `${name(x.i)} on ${x.i.on} opens ${x.more ? 'more than ' : ''}${rowsIn(x.count)}`;
    if (!wrong.length) continue;
    if (telling && good.length >= wrong.length) for (const x of wrong) differs.push({ key: `number ${kind} ${x.i.url}`, items: [x.i], says: `${line(x)}. ${good.length} other ${good.length === 1 ? 'number of its kind is' : 'numbers of its kind are'} right` });
    else look.push({ key: `number ${kind}`, items: wrong.slice(0, 3).map((x) => x.i), says: `${wrong.slice(0, 3).map(opens).join(', ')} (on ${wrong[0].i.on})${wrong.length > 3 ? `, and ${wrong.length - 3} more like these` : ''}: do they count something else?${good.length ? ` ${good.length} of the same kind ${good.length === 1 ? 'is' : 'are'} right` : ''}` });
  }
  if (without.length) look.push({ key: 'number without', items: without.slice(0, 4), says: `${without.slice(0, 4).map((i) => `${name(i)} on ${i.on}`).join(', ')}${without.length > 4 ? ` and ${without.length - 4} more` : ''}: no list was found on the page that opens` });

  /* one address, the same words, two numbers */
  const same = new Map();
  for (const i of items) if (i.words && !lostBy(i).length) { const key = `${i.url} ${i.words.toLowerCase()}`; same.set(key, [...(same.get(key) ?? []), i]); }
  for (const [key, all] of same) {
    const other = all.find((i) => i.n !== all[0].n);
    if (other && !differs.some((d) => d.items.some((i) => all.includes(i)))) differs.push({ key: `two ${key}`, items: [all[0], other], says: `"${all[0].words}" says ${all[0].n} on ${all[0].on} and ${other.n} on ${other.on}, and both open the same address` });
  }

  /* a link in a row, and the list that it opens */
  const by = new Map();
  for (const k of links) {
    const l = opened[k.url], keys = !l?.rows ? l?.keys : k.rule ? keysOf(l.rows, k.rule) : null;
    if (l?.found && l.whole && keys?.length && keys.length >= (l.rows ?? l.keys).length * 0.8 && (!sign(k.url) || l.sign === sign(k.url))) by.set(k.kind, [...(by.get(k.kind) ?? []), { k, l, in: keys.includes(k.key) }]);
  }
  let held = 0;
  for (const [kind, all] of by) {
    const out = all.filter((x) => !x.in), good = all.length - out.length;
    held += new Set(all.filter((x) => x.in).map((x) => x.k.url)).size;
    if (!out.length) continue;
    const { k, l } = out[0];
    look.push({ key: `row ${kind}`, items: [k], says: `"${k.words}" in the row "${k.row.slice(0, 60)}" on ${k.on} opens a list of ${rowsIn(new Set(l.keys).size)}, and that row is not in it${out.length > 1 ? `; the same with ${out.length - 1} more` : ''}${good ? `. ${good} ${good === 1 ? 'other is' : 'others are'}` : ''}` });
  }
  return { differs, look, right, held };
}

export const REAL = 'tally is not for a place that is said to be real, nor for a business of the check inside a living system: it opens many pages by itself, at a pace that people there would feel';
const REST = 6000, CEILING = { pages: 12, rows: MOST };
const fileOf = (run, member, n) => join(run, 'tables', `tally-${member}-${n}.json`);
const wayOf = (url) => { const at = new URL(url); return `${at.pathname}${at.search}${at.hash}`; };
/** What one page gave: the numbers on its links, and the links in the rows of its list. */
function taken(got) {
  const on = wayOf(got.asked), items = [], links = [], first = got.list?.rows ?? [], rule = first.length > 1 ? keyRule(first) : null;
  for (const a of got.links ?? []) {
    let url;
    try { url = addressOf(a.url); } catch { continue; }
    const said = numberIn({ ...a, url }), place = `${a.trail}|${pathKind(url)}`;
    if (said) items.push({ url, ...said, kind: place, on, page: got.asked, at: { x: a.x, y: a.y }, ...(a.chosen ? { chosen: true } : {}) });
    else if (a.row >= 0 && a.text && rule?.by === 'link' && /\?/.test(url) && first[a.row]) {
      const [key] = keysOf([first[a.row]], rule);
      if (key) links.push({ url, words: a.text, key, rule, row: first[a.row].words, kind: `${a.trail}|${kindOf(url)}`, on, page: got.asked, at: { x: a.x, y: a.y } });
    }
  }
  return { items, links };
}
/** How the usual list of a kind of pages is known again, so that one row of it is seen too, and none is seen as none. */
const askOf = (t, url) => { const by = usual(t.opened)(url), like = by && Object.entries(t.opened).find(([at, l]) => pathKind(at) === pathKind(url) && l.sign === by && l.ask && l.keys.length > 2); return like ? like[1].ask : null; };
const readingOf = (got) => (got.failed ? { found: false, whole: true, keys: [], failed: got.failed } : (({ found, sign, whole, rows, ask, by }) => ({ found, sign, whole, ...(ask ? { ask } : {}), ...(by ? { by } : {}), keys: rows.length ? keysOf(rows, keyRule(rows)) : [], ...(whole && rows.length <= 200 ? { rows: rows.map(({ links }) => ({ links })) } : {}) }))(got.list));

/** `ask(function, order, fns)` runs in the browser of the member and gives its answer, or null. */
export async function tally(who, o, ask) {
  const tables = folder(who.run, 'tables');
  const last = Math.max(0, ...readdirSync(tables).map((f) => Number(new RegExp(`^tally-${who.member}-(\\d+)\\.json$`).exec(f)?.[1] ?? 0)));
  const number = o.more ?? last + 1, file = fileOf(who.run, who.member, number);
  const t = o.more ? readJson(file) : { command: 'tally', member: who.member, where: '', at: new Date().toISOString(), steps: 0, differs: [], look: [], number, most: o.most ?? 60, sources: [], items: [], links: [], opened: {}, second: {}, notes: [] };
  if (!t) throw new UsageError(`there is no table ${number} of ${who.member}`);
  if (!o.more) {
    const start = await ask('async (page) => page.context().pages().at(-1).url()'), inside = (url) => who.origins.includes(new URL(url).origin);
    if (!start || !/^https?:/.test(start) || !inside(start)) throw new UsageError(`${who.member} does not stand on a page of the product now`);
    t.where = wayOf(start);
    const asked = (o.on ?? []).map((way) => { try { return new URL(way, start).href; } catch { throw new UsageError(`--on: this is no address: ${way}`); } });
    if (asked.some((url) => !inside(url))) throw new UsageError('--on takes addresses of the product');
    /* what roam walked over, one of each kind: the numbers of the whole product */
    const roamed = asked.length ? null : readdirSync(tables).filter((f) => f.startsWith(`roam-${who.member}`)).map((f) => readJson(join(tables, f))).filter((r) => r?.pages && r.member === who.member).sort((a, b) => (a.at < b.at ? 1 : -1))[0], kinds = new Set();
    for (const p of roamed?.pages ?? []) if (p.status === 200 && !kinds.has(p.kind) && kinds.size < 20) { kinds.add(p.kind); asked.push(p.url); }
    t.sources = [...new Set([start, ...asked].map(addressOf))];
  }
  const save = () => writeJson(file, t), known = new Set(t.items.map((i) => `${i.kind} ${i.url} ${i.n} ${i.words} ${i.on}`)), rowsKnown = new Set(t.links.map((l) => `${l.kind} ${l.url}`));
  const go = async (urls, put) => {
    let waiting = urls;
    while (waiting.length && left() > REST + 5000) {
      const answer = await ask(openLists, { urls: waiting.slice(0, 12), tabs: 4, lasts: Math.min(20_000, left() - REST), ceiling: CEILING }, { readList, numbersHere });
      if (!answer?.length) return false;
      for (const got of answer) put(got);
      waiting = waiting.filter((one) => !answer.some((got) => got.asked === one.url));
      save();
    }
    return !waiting.length;
  };
  const first = (got) => {
    t.opened[got.asked] = readingOf(got);
    t.steps += 1;
    const { items, links } = taken(got);
    for (const i of items) { const key = `${i.kind} ${i.url} ${i.n} ${i.words} ${i.on}`; if (!known.has(key) && t.items.length < 1500) { known.add(key); t.items.push(i); } }
    for (const l of links) { const key = `${l.kind} ${l.url}`; if (!rowsKnown.has(key) && t.links.length < 400) { rowsKnown.add(key); t.links.push(l); } }
  };
  const wanted = () => { const room = t.most - Object.keys(t.opened).length, own = t.sources.filter((url) => !t.opened[url]); return (own.length ? own : next(t, room)).slice(0, Math.max(0, room)).map((url) => ({ url, ask: askOf(t, url) })); };
  let over = true;
  for (let list = wanted(); list.length && over; list = wanted()) over = await go(list, first);

  /* a list of one row, or of none, is known by those that hold more: what was opened before they were is read again */
  if (over) over = await go(Object.entries(t.opened).filter(([url, l]) => !l.by && !l.failed && l.keys.length < 4 && askOf(t, url)).map(([url]) => ({ url, ask: askOf(t, url) })), (got) => { t.opened[got.asked] = readingOf(got); });

  /* what does not add up is opened a second time, both sides of it, and its picture is taken then */
  const lines = () => { const { differs, look } = judge(t); return [...differs, ...look.filter((l) => /^(row|number|chosen)\b/.test(l.key))]; };
  if (over) {
    const sides = new Map();
    lines().forEach((l) => { const [i] = l.items.slice(-1); for (const [url, mark] of [[i.page, i.at], [i.url, null]]) if (url && !t.second[url] && !sides.has(url)) sides.set(url, mark); });
    const shots = folder(who.run, 'shots');
    let n = Object.keys(t.second).length;
    over = await go([...sides].map(([url, mark]) => ({ url, shot: join(shots, `tally-${who.member}-${number}-${n += 1}.png`), ...(mark ? { mark } : {}), ask: askOf(t, url) })), (got) => {
      if (got.shot && existsSync(got.shot)) chmodSync(got.shot, 0o600);
      t.second[got.asked] = { ...readingOf(got), shot: got.shot, items: taken(got).items };
    });
  }
  if (over) finish(t);
  save();
  return said(t, over);
}

/** The lines that hold at the second look too, with their steps and pictures. */
function finish(t) {
  const again = (i) => t.second[i.page]?.items.find((x) => x.url === i.url && x.words === i.words && x.kind === i.kind);
  const before = judge(t), items = t.items.map((i) => (t.second[i.page] ? { ...i, n: again(i)?.n ?? i.n } : i)), now = judge({ items, links: t.links, opened: { ...t.opened, ...t.second } });
  const keys = new Set([...now.differs, ...now.look].map((l) => l.key)), gone = before.differs.filter((l) => !keys.has(l.key));
  const full = (l, i, letter) => {
    const it = l.items.at(-1), shot = (url) => (t.second[url]?.shot ? `shots/${t.second[url].shot.split(/[\\/]/).at(-1)}` : ''), rows = (url) => { const r = t.second[url] ?? t.opened[url]; return !r ? '' : r.found ? `: ${rowsIn(new Set(r.keys).size)}` : ': no list'; };
    return { n: `${letter}${i + 1}`, says: l.says, steps: [...new Set(l.items.slice(0, 3).flatMap((x) => [`open ${x.on} and read ${x.n === undefined ? `"${x.words}" in the row "${x.row.slice(0, 60)}"` : name(x)}`, `open ${wayOf(x.url)}${rows(x.url)}`]))], picture: shot(it.page) || shot(it.url), ...(shot(it.url) && shot(it.page) ? { other: shot(it.url) } : {}) };
  };
  t.differs = now.differs.map((l, i) => full(l, i, 'D'));
  t.look = now.look.map((l, i) => full(l, i, 'L'));
  t.right = now.right;
  t.held = now.held;
  t.notes = gone.length ? [`${gone.length} more did not add up at the first look and did at the second: the product may have been changed meanwhile`] : [];
}
function said(t, over) {
  const out = [`RUN/tables/tally-${t.member}-${t.number}.json`, `${Object.keys(t.opened).length} addresses were opened, from ${t.where}`];
  if (!over) return [...out, `the time of one command was too short. Go on: tally ${t.member} --more ${t.number}`];
  const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
  out.push(`${many(t.right, 'number on a link is the rows that come', 'numbers on links are the rows that come')}, ${many(t.held, 'link in a row leads to a list that holds the row', 'links in rows lead to a list that holds the row')}`);
  out.push('', t.differs.length ? `differs (${t.differs.length}), each seen twice:` : 'differs: nothing');
  for (const d of t.differs.slice(0, 12)) out.push(`${d.n} ${d.says}`, `   steps: ${d.steps.join('; ')}`, ...(d.picture ? [`   picture: ${d.picture}${d.other ? `, ${d.other}` : ''}`] : []));
  if (t.differs.length > 12) out.push(`and ${t.differs.length - 12} more in the file`);
  out.push('', t.look.length ? 'look (no more than a question):' : 'look: nothing', ...t.look.slice(0, 20).map((l) => `${l.n} ${l.says}`));
  const wait = next(t, 999).length;
  if (wait && Object.keys(t.opened).length >= t.most) out.push(`${many(wait, 'address was', 'addresses were')} not opened (--most ${t.most})`);
  return [...out, ...t.notes];
}
