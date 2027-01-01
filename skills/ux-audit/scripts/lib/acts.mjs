// What could be done in this product, and what nobody did. Read out of what the hands kept of each member (RUN/acts/<member>.json, person/acts.mjs) and out of the tables of
// `sift`, `probe`, `drive`, `meet` and `walk`. How it is said stands in acts-words.mjs. Every line has a name that stays, so that somebody can be given it and can say that they took it.
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { isObject, readJson, writeJson } from './base.mjs';
import { tablesOf } from './claims.mjs';
import { alone } from './lock.mjs';
import { leaves, screenOf } from './person/acts.mjs';
import { keyOf, plain, shapeOf } from './person/controls.mjs';
import { nextVisits } from './person/sift-hold.mjs';

/**
 * Why a line is there, how much one of it weighs, and whether the check asks for an answer (left.mjs). What is asked for is what the known faults hide behind: of 48 that nobody
 * met, though somebody stood on the right screen, all stood behind a button that nobody pressed, a window that nobody left, a value that nobody typed or two things that nobody
 * did together. What is light is told and not asked: a tick, a role, the keys, a second press. They are many, and most of them hide nothing.
 */
export const WHY = {
  walk: { weight: 30, asked: true }, none: { weight: 0, asked: true }, press: { weight: 5, asked: true }, menu: { weight: 5, asked: true }, leave: { weight: 4, asked: true }, pair: { weight: 4, asked: true }, odd: { weight: 3, asked: true },
  choose: { weight: 2 }, role: { weight: 1 }, option: { weight: 0.5, light: true }, twice: { weight: 0.5, light: true }, key: { weight: 0.2, light: true },
};
/** What stands around every page is one, wherever it was seen. */
export const EVERY = 'every page';
/** What passes from one role to another belongs to no screen, and so nobody who was given screens takes it: a line of its own. */
export const ROUTES = 'from one role to another';
const BARS = /^(nav|header|footer)$/, NEVER_ODD = /^(password|color|range|hidden)$/, PAGER = /^(p|page|pg|offset|start|cursor)$/i;
const used = (c, ...ways) => ways.some((way) => [...c.by.values()].some((u) => u[way]));
const wasUsed = (c) => used(c, 'mouse', 'key', 'agreed', 'cancelled', 'value', 'odd', 'done');

/** Each agent may have been given sign-ins of its own (d1-desk, d2-desk): what several of them end with is the role. */
function rolesOf(names) {
  const end = (name) => /-(\p{L}{2,})\d*$/u.exec(name)?.[1] ?? name, by = new Map();
  for (const name of new Set(names)) by.set(end(name), (by.get(end(name)) ?? 0) + 1);
  return (name) => (by.get(end(name)) > 1 ? end(name) : name);
}

/** What the members kept, joined: Map of a screen and { controls: Map of a key and a control, pairs: Set, roles: Set }. A control has `seen`, the roles that saw it, and `by`, what each did. */
function joined(run) {
  const folder = path.join(run, 'acts'), screens = new Map(), members = [], books = [];
  for (const file of existsSync(folder) ? readdirSync(folder).filter((f) => f.endsWith('.json') && !f.startsWith('_')).sort() : []) {
    let book = null;
    try { book = readJson(path.join(folder, file), null); } catch { /* one that is broken says nothing */ }
    if (isObject(book?.screens)) books.push(book);
  }
  const roleBy = rolesOf(books.map((b) => b.role ?? b.member));
  for (const book of books) {
    const role = roleBy(book.role ?? book.member);
    members.push({ member: book.member, role });
    for (const [name, { controls = {}, pairs = [] }] of Object.entries(book.screens)) {
      const at = screens.get(name) ?? { controls: new Map(), pairs: new Set(), roles: new Set() };
      screens.set(name, at);
      at.roles.add(role);
      for (const pair of pairs) at.pairs.add(pair);
      for (const [key, c] of Object.entries(controls)) put(at.controls, key, { ...c, seen: new Set([role]), by: new Map(c.used ? [[role, { ...c.used }]] : []) });
    }
  }
  return { screens, members, roleBy };
}
function put(map, key, c) {
  const one = map.get(key);
  if (!one) { map.set(key, c); return; }
  for (const role of c.seen) one.seen.add(role);
  for (const [role, ways] of c.by) { const own = one.by.get(role) ?? {}; for (const [way, n] of Object.entries(ways)) own[way] = (own[way] ?? 0) + n; one.by.set(role, own); }
  if (!c.off) delete one.off;
  if (!c.folded) delete one.folded;
  if (c.took) one.took = [...new Set([...one.took ?? [], ...c.took])];
  if (c.choices) one.choices = [...new Set([...one.choices ?? [], ...c.choices])];
}

/** `/products/blue-chair` and `/products/red-lamp` are one screen, where most of what stands on them is the same. A part that is called by the thing of its page is called by a star. */
function oneOfEach(screens) {
  const by = new Map();
  for (const name of screens.keys()) { const at = /^(.*\/)([^/?#]+|#)$/.exec(name); if (at && at[1] !== '/') by.set(at[1], [...(by.get(at[1]) ?? []), name]); }
  for (const [parent, names] of by) {
    if (names.length < 3) continue;
    const own = new Map(names.map((name) => [name, [...new Set([...screens.get(name).controls.values()].filter((c) => c.kind !== 'link' && !BARS.test(c.place)).map((c) => `${c.kind}|${c.menu ?? ''}|${plain(c.words)}`))]]));
    const like = (first) => names.filter((name) => { const keys = own.get(name); return first.length && keys.filter((k) => first.includes(k)).length >= Math.max(first.length, keys.length) * 0.6; });
    /* the page that most of the others are like */
    const alike = names.filter((n) => !n.endsWith('#')).slice(0, 20).map((n) => like(own.get(n))).reduce((most, x) => (x.length > most.length ? x : most), []);
    if (alike.filter((n) => !n.endsWith('#')).length < 3) continue;
    const all = { controls: new Map(), pairs: new Set(), roles: new Set(), was: alike }, places = new Map();
    for (const name of alike) for (const place of new Set([...screens.get(name).controls.values()].map((c) => c.place ?? ''))) places.set(place, (places.get(place) ?? 0) + 1);
    const placeOf = (place = '') => (places.get(place) > 1 || !place.includes(' ') ? place : `${place.split(' ')[0]} *`);
    for (const name of alike) {
      const s = screens.get(name);
      for (const c of s.controls.values()) { const one = { ...c, place: placeOf(c.place) }; put(all.controls, keyOf(one.to ? { ...one, to: `http://x${one.to}` } : one), one); }
      for (const p of s.pairs) all.pairs.add(p);
      for (const r of s.roles) all.roles.add(r);
      screens.delete(name);
    }
    screens.set(`${parent}*`, all);
  }
}

/** A list of two rows says the names of them, and one of twenty a star: what fits the star and stands in the same way is the same control. */
function starsTake(controls) {
  const stars = [...controls].filter(([, c]) => /\*/.test(`${c.words} ${c.place}`));
  const fits = (text, pattern) => new RegExp(`^${(pattern ?? '').split('*').map((p) => p.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`, 'i').test(text ?? '');
  for (const [key, star] of stars) for (const [other, c] of [...controls]) {
    if (other === key || c.kind !== star.kind || !star.spot || c.spot !== star.spot || (c.menu ?? '') !== (star.menu ?? '') || !controls.has(key)) continue;
    if (fits(c.words, star.words) && fits(c.place, star.place)) { controls.delete(other); put(controls, key, c); }
  }
}

/** What stands on most of the pages is told once, and not once for each of them. */
function around(screens) {
  const every = { controls: new Map(), pairs: new Set(), roles: new Set() }, where = new Map();
  for (const [name, { controls }] of screens) for (const [key, c] of controls) if (c.kind !== 'link') where.set(key, [...(where.get(key) ?? []), [name, c]]);
  for (const [key, list] of where) {
    const roles = new Set(list.flatMap(([, c]) => [...c.seen])), could = [...screens.values()].filter((s) => [...s.roles].some((r) => roles.has(r))).length, bar = BARS.test(list[0][1].place);
    if (list.length < (bar ? 3 : 4) || list.length < could * (bar ? 0.5 : 0.75)) continue;
    for (const [name, c] of list) { screens.get(name).controls.delete(key); put(every.controls, key, { ...c, seen: new Set(c.seen), by: new Map(c.by) }); }
    for (const r of roles) every.roles.add(r);
  }
  if (every.controls.size) screens.set(EVERY, every);
}

/** What the commands that try many things did by themselves, out of their tables. */
/* Into which field sift typed its word: the one that the address names. Where the address says nothing, the only one that it can be. `apart`: it led to another page, or it is not
   known which of them it was, and then it is no filter of this list */
function searched(choice, readings, fields, address) {
  const urls = readings.filter((r) => r.url && r.steps.includes(choice.id)).map((r) => new URL(r.url, 'http://x')), key = urls.flatMap((u) => [...u.searchParams]).find(([, v]) => v === choice.words)?.[0];
  const could = key ? fields.filter((f) => [f.name, f.filter].includes(key)) : fields.filter((f) => f.filter || f.type === 'search');
  return { c: key ? could[0] : could.length === 1 ? could[0] : undefined, apart: (!key && could.length > 1) || (urls.length > 0 && urls.every((u) => screenOf(u.href) !== screenOf(address))) };
}

function byTables(run, screens, roleOf, roleBy) {
  const did = (c, role, way, n = 1) => { if (!c || !n) return; const own = c.by.get(role) ?? {}; own[way] = (own[way] ?? 0) + n; c.by.set(role, own); };
  for (const table of tablesOf(run).tables.values()) {
    if (isObject(table) && ['drive', 'meet', 'walk'].includes(table.command)) { byKeys(table, screens, roleOf, did, roleBy); continue; }
    if (!isObject(table) || !table.address || !['sift', 'probe'].includes(table.command)) continue;
    const at = screens.get(screenOf(table.address)), role = roleOf(table.member);
    if (!at) continue;
    const all = [...at.controls.values()], same = (c, ...words) => words.some((w) => w && [c.words, c.name].some((x) => x && plain(x) === plain(String(w))));
    if (table.command === 'probe') {
      const count = (key, is) => (table.tries ?? []).filter((t) => t.key === key && !t.not && is(t)).length, isNothing = (t) => t.name === 'nothing';
      /* a row of the list may have a field of the same name: it is the one that stands with the button */
      const button = all.find((c) => ['send', 'act'].includes(c.kind) && same(c, table.send)), here = all.filter((x) => x.place === button?.place), find = (is) => here.find(is) ?? all.find(is);
      for (const f of table.fields ?? []) {
        const c = find((x) => ['field', 'choice', 'tick', 'file'].includes(x.kind) && same(x, f.key, f.label) && (!f.name || !x.name || x.name === f.name.replace(/\d+/g, '#'))) ?? find((x) => x.name && x.name === f.name);
        if (!c) continue;
        if (c.kind === 'field') { did(c, role, 'value', f.value ? 1 : 0); did(c, role, 'nothing', count(f.key, isNothing)); did(c, role, 'odd', count(f.key, (t) => !isNothing(t))); } else did(c, role, 'mouse', count(f.key, () => true));
        const chose = c.choices ? (table.tries ?? []).filter((t) => t.key === f.key && !t.not).map((t) => /: (.+)$/.exec(t.name)?.[1]?.slice(0, 30)).filter((x) => c.choices.includes(x)) : [];
        if (chose.length) c.took = [...new Set([...c.took ?? [], ...chose])];
      }
      if (table.tries?.length) did(button, role, 'mouse', table.tries.length);
      for (const words of table.open?.split(' > ').slice(-1) ?? []) did(all.find((c) => same(c, words)), role, 'mouse');
      continue;
    }
    if (!Array.isArray(table.kinds) || !Array.isArray(table.choices)) continue;
    const readings = Object.values(table.readings ?? {}).filter((r) => !r.gone), kindOf = (id) => table.kinds.find((k) => k.id === table.choices.find((c) => c.id === id)?.kind);
    const called = new Map(), apart = new Set();
    for (const choice of table.choices) {
      const n = readings.filter((r) => r.steps.includes(choice.id)).length, kind = table.kinds.find((k) => k.id === choice.kind);
      const typed = choice.how === 'search' ? searched(choice, readings, all.filter((x) => x.kind === 'field'), table.address) : null;
      if (typed?.apart) apart.add(kind);
      const c = choice.how === 'select' ? all.find((x) => x.kind === 'choice' && same(x, choice.label, choice.name)) : typed ? typed.c
        : all.find((x) => ['view', 'act', 'choice', 'tick'].includes(x.kind) && same(x, choice.words)) ?? all.find((x) => x.words.includes('*') && ((x.menu && plain(x.menu) === plain(choice.label ?? '')) || (x.filter && x.filter === kind?.name)));
      if (c?.filter && kind) called.set(kind.id, c.filter);
      if (!n) continue;
      did(c, role, choice.how === 'search' ? 'value' : 'mouse', n);
      if (choice.how === 'select' && c?.choices?.includes(choice.words?.slice(0, 30))) c.took = [...new Set([...c.took ?? [], choice.words.slice(0, 30)])];
      /* a menu that is built only when it is opened may never have been seen open by the hands: the table says in which it chose */
      const menu = c?.menu ?? (choice.how === 'menu' ? choice.menu : null);
      if (menu) did(all.find((x) => x.opens && plain(x.words) === plain(menu)), role, 'mouse');
    }
    /* which of its filters were on together; where the round came to its end, no pair of those that it knew is left that says anything */
    /* a link that changes two of them at once, "clear" for one, is no filter of its own */
    const narrow = table.kinds.filter((k) => ['narrow', 'search'].includes(k.what) && !apart.has(k) && !k.name.includes(' + ')), nameOf = (k) => called.get(k.id) ?? k.name;
    at.sifted = [...new Set([...at.sifted ?? [], ...narrow.map(nameOf)])];
    for (const r of readings) { const on = [...new Set(r.steps.map(kindOf).filter((k) => narrow.includes(k)).map(nameOf))]; for (const [i, a] of on.entries()) for (const b of on.slice(i + 1)) at.pairs.add([a, b].sort().join(' + ')); }
    if (readings.some((r) => r.pages?.length > 1)) for (const c of all) if (c.asks?.length && c.asks.every((k) => PAGER.test(k))) did(c, role, 'mouse');
    /* one that knew no row by its link had nothing to hold together, and a word that found nothing was tried with no other */
    const rows = (own) => own.some((r) => r.pages?.some((p) => p?.length)), held = narrow.filter((k) => k.what !== 'search' || rows(readings.filter((r) => r.steps.map(kindOf).includes(k))));
    try { if (rows(readings) && !nextVisits(table).length) for (const pair of pairsOf([...new Set(held.map(nameOf))])) at.pairs.add(pair); } catch { /* a table of an older version */ }
  }
}

/** `drive`, `meet` and `walk` say what they used by the key of the control and the shape of the page. */
function byKeys(table, screens, roleOf, did, roleBy) {
  if (!Array.isArray(table.tried)) return;
  const pages = [...table.on ?? [], ...(table.records ?? []).map((r) => r?.asked)].filter((p) => typeof p === 'string');
  const mark = (page, key, role, ...hows) => {
    if (typeof page !== 'string' || typeof key !== 'string') return;
    const at = screens.get(page) ?? screens.get(screenOf(pages.find((p) => shapeOf(p) === page) ?? page)), [kind, place, menu, words] = key.split('|');
    if (!at) return;
    const all = [...at.controls.values()], like = all.filter((c) => c.kind === kind && (c.menu ?? '') === menu && plain(c.words) === words), c = at.controls.get(key) ?? like.find((x) => x.place === place) ?? (like.length === 1 ? like[0] : undefined);
    if (!c) return;
    /* its "twice" is there and back, and not two presses one after the other */
    for (const how of hows) did(c, role, c.kind === 'field' ? 'value' : how === 'twice' ? 'mouse' : how);
    if (c.menu) did(all.find((x) => x.opens && plain(x.words) === plain(c.menu)), role, 'mouse');
    if (hows.includes('cancelled')) did(at.controls.get(`window|${c.place}||`), role, 'cancelled');
  };
  const role = roleOf(table.member), other = roleOf(table.with);
  for (const one of table.tried) {
    if (table.command === 'drive') { mark(one.page, one.key, role, ...one.how ?? []); continue; }
    if (table.command === 'walk') { mark(one.page, one.key, roleBy(one.role), ...one.how ?? []); continue; }
    /* the other one changed the record, and the member did hers on the old page */
    mark(one.page, one.first, other, 'mouse');
    mark(one.page, one.then, role, 'mouse');
    for (const key of one.with ?? []) mark(one.page, key, role, 'mouse');
  }
}

/** { roles, pages }: who acts on records, and on which pages, where that is more than one role and `walk` walked nothing yet. */
function unwalked(run, screens) {
  const walks = [...tablesOf(run).tables.values()].filter((t) => t?.command === 'walk' && t.walked?.length), little = walks[0]?.little;
  if (walks.some((t) => !t.little)) return null;
  const roles = new Set(), pages = [];
  for (const [name, { controls }] of screens) {
    /* in a product of one page the first "#" is no record */
    if (!/\/[#*](?=\/|$)/.test(name.replace(/^\/#(?=\/)/, ''))) continue;
    const own = [...controls.values()].filter((c) => ['act', 'send'].includes(c.kind) && !c.off && !leaves(c));
    if (own.length) pages.push(name);
    for (const c of own) for (const role of c.seen) roles.add(role);
  }
  return roles.size > 1 ? { roles: [...roles].sort(), pages: pages.sort(), ...(little ? { little } : {}) } : null;
}

const pairsOf = (names) => names.flatMap((a, i) => names.slice(i + 1).map((b) => [a, b].sort().join(' + ')));
/** Everything of one screen that can be done, each { why, id, c, done }. A share of all is the share of these. */
function thingsOf(name, { controls, pairs, sifted = [] }) {
  const out = [], add = (why, key, c, done) => out.push({ why, id: `${why}|${name}|${key}`, c, done });
  const list = [...controls], inside = (place) => list.filter(([, c]) => c.place === place && c.kind !== 'window').map(([, c]) => c);
  /* a window that only tells something has nothing to be left with */
  const windows = new Map(list.filter(([, c]) => c.kind === 'window').map(([key, c]) => [c.place, [key, c, inside(c.place)]]).filter(([, [, , own]]) => own.some((c) => ['field', 'send', 'choice', 'tick', 'file'].includes(c.kind)) || own.filter((c) => c.kind === 'act' && !leaves(c)).length > 0));
  for (const [place, [key, c, own]] of windows) add('leave', key, { ...c, words: place }, used(c, 'cancelled', 'escape', 'beside') || own.some((x) => leaves(x) && wasUsed(x)));
  for (const [key, c] of list) {
    if (c.kind === 'window' || c.kind === 'link' || c.off) continue;
    if (used(c, 'asked')) add('leave', key, { ...c, question: true }, used(c, 'cancelled'));
    if (windows.has(c.place) && leaves(c)) continue;
    if (c.kind === 'field') { add('odd', key, c, used(c, 'odd') || (NEVER_ODD.test(c.type ?? '') && used(c, 'value'))); continue; }
    if (c.opens) add('menu', key, c, wasUsed(c));
    else if (/^form/.test(c.place) && leaves(c)) add('leave', key, c, wasUsed(c));
    else add(['act', 'send', 'file'].includes(c.kind) ? 'press' : 'choose', key, c, wasUsed(c));
  }
  const filters = [...new Set([...sifted, ...list.map(([, c]) => c.filter).filter(Boolean)])].slice(0, 7);
  /* a field for words is held together with the others only by a round of sift that was given a word */
  const typed = new Set(list.filter(([, c]) => c.kind === 'field' && c.filter).map(([, c]) => c.filter));
  for (const pair of pairsOf(filters)) add('pair', pair, { words: pair.replace(' + ', ' with '), ...(pair.split(' + ').some((f) => typed.has(f)) ? { typed: true } : {}) }, pairs.has(pair));
  return out;
}
/** What was done in one way alone. It is no part of the share. */
function lighter(name, { controls }) {
  const out = [], add = (why, key, c) => out.push({ why, id: `${why}|${name}|${key}`, c, done: false });
  for (const [key, c] of controls) {
    if (['window', 'link'].includes(c.kind) || c.off) continue;
    const by = [...c.by].filter(([, u]) => Object.keys(u).some((way) => way !== 'nothing')).map(([role]) => role), others = [...c.seen].filter((r) => !by.includes(r));
    if (by.length === 1 && others.length && ['act', 'send', 'file'].includes(c.kind) && !leaves(c)) add('role', key, { ...c, by: by[0], others });
    if (c.choices?.length > 1 && c.choices.length < 9 && wasUsed(c) && !c.filter && c.choices.some((x) => !c.took?.includes(x))) add('option', key, { ...c, never: c.choices.filter((x) => !c.took?.includes(x)) });
    if (leaves(c)) continue;
    if (c.kind === 'send' && wasUsed(c) && !used(c, 'twice')) add('twice', key, c);
    if (['act', 'send'].includes(c.kind) && used(c, 'mouse') && !used(c, 'key')) add('key', key, c);
  }
  return out;
}

/** Numbers that were given are kept: a thing has its number from the first time that it was told, and what joins later joins the line of its kind, unless somebody has taken that. */
function named(run, lines, given) {
  const file = path.join(run, 'acts', '_names.json');
  const go = () => {
    const names = readJson(file, { next: 1, of: {} });
    let news = false;
    for (const line of lines) {
      let mine = line.things.flatMap((t) => [t.id, ...t.was ?? []]).map((id) => names.of[id]).find((n) => n && !given.has(`acts:${n}`));
      for (const id of line.things.flatMap((t) => [t.id, ...t.with ?? []])) if (!names.of[id]) { mine ??= names.next++; names.of[id] = mine; news = true; }
    }
    if (news) writeJson(file, names);
    return names.of;
  };
  /* where nothing can be written, a finished run on a disk that is closed, the names are those that are there */
  try { return alone(path.join(run, 'acts'), go); } catch { return readJson(file, { of: {} }).of; }
}

const RANGE = /^acts:(\d+)(?:-(\d+))?$/;
/** `acts:3` and `acts:3-9` as the names that they stand for; anything else as it is. */
export const spread = (id) => { const at = RANGE.exec(id); return at && at[2] && +at[2] - +at[1] < 2000 ? Array.from({ length: Math.max(0, at[2] - at[1] + 1) }, (_, i) => `acts:${+at[1] + i}`) : [id]; };
const strings = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
/** Who says that they took a line, or why it cannot be done, and what the report names as not tried: Map of its name and { by, how }. */
export function givenOf(run) {
  const folder = path.join(run, 'results'), out = new Map();
  let report = null;
  try { report = readJson(path.join(run, 'audit.json'), null); } catch { /* the check says it */ }
  for (const row of Array.isArray(report?.not_tried) ? report.not_tried : []) for (const id of strings(row?.left).flatMap(spread)) if (RANGE.test(id)) out.set(id, { by: 'not_tried', how: 'not' });
  for (const file of existsSync(folder) ? readdirSync(folder).filter((f) => /^sweep.*\.json$/.test(f)).sort() : []) {
    let data = null;
    try { data = readJson(path.join(folder, file), null); } catch { /* it is said by the check */ }
    const name = file.slice(0, -'.json'.length);
    const not = isObject(data?.not) ? Object.entries(data.not).filter(([, why]) => typeof why === 'string' && why.trim()).map(([id]) => id) : [];
    for (const [how, ids] of [['took', strings(data?.took)], ['not', not]]) for (const id of ids.flatMap(spread)) if (RANGE.test(id)) out.set(id, { by: name, how });
  }
  return out;
}

/**
 * { done, of, parts: {press: [done, of]}, links: [opened, of], members, screens: [{ screen, roles, things, done, of, lines: [{ n: "acts:12", why, things, asked, given }] }], names }, or null
 * where the hands kept nothing: a run of an older version.
 */
export function actsIn(run) {
  const { screens, members, roleBy } = joined(run);
  if (!members.length) return null;
  const roles = new Map(members.map((m) => [m.member, m.role]));
  byTables(run, screens, (member) => roles.get(member) ?? member, roleBy);
  const opened = new Set(screens.keys());
  oneOfEach(screens);
  for (const { controls } of screens.values()) starsTake(controls);
  around(screens);
  const to = new Set([...screens.values()].flatMap(({ controls }) => [...controls.values()].filter((c) => c.kind === 'link' && c.to).map((c) => c.to)));
  const links = [[...to].filter((x) => opened.has(x)).length, to.size];
  const given = givenOf(run), told = [], parts = {};
  for (const [screen, at] of screens) {
    const things = thingsOf(screen, at), left = things.filter((t) => !t.done), done = things.length - left.length, lines = [];
    for (const t of things) { const p = parts[t.why] ??= [0, 0]; p[1] += 1; if (t.done) p[0] += 1; }
    if (!things.length) continue;
    /* a screen on which nobody did anything is one line, and all that stands there has its number */
    if (!done && !left.every((t) => t.why === 'pair')) lines.push({ why: 'none', things: [{ id: `none|${screen}|`, with: left.map((t) => t.id), was: (at.was ?? []).map((name) => `none|${name}|`), all: left }] });
    else for (const why of Object.keys(WHY)) { const own = [...left, ...lighter(screen, at)].filter((t) => t.why === why); if (own.length) lines.push({ why, things: own }); }
    told.push({ screen, roles: [...at.roles].sort(), things, done, of: things.length, weight: left.reduce((sum, t) => sum + WHY[t.why].weight, 0), lines });
  }
  const routes = unwalked(run, screens);
  if (routes) told.push({ screen: ROUTES, roles: routes.roles, things: [], done: 0, of: 0, weight: WHY.walk.weight, lines: [{ why: 'walk', things: [{ id: 'walk||', ...routes }] }] });
  told.sort((a, b) => b.weight - a.weight || a.screen.localeCompare(b.screen));
  /* those that are asked for are numbered first, so that a few names in a row say many of them */
  const names = named(run, told.flatMap((s) => s.lines).sort((a, b) => !!WHY[b.why].asked - !!WHY[a.why].asked), new Set(given.keys()));
  /* a line that somebody took and of which nothing was done is not taken: a thing that was done has its number still, and stands in no line */
  const all = new Map(), left = new Map(), count = (map, n) => map.set(n, (map.get(n) ?? 0) + 1);
  for (const n of Object.values(names)) count(all, n);
  for (const s of told) for (const line of s.lines) for (const id of line.things.flatMap((t) => [t.id, ...t.with ?? []])) count(left, names[id]);
  const answer = (n) => { const got = given.get(`acts:${n}`); return got ? { given: got.by, how: got.how, ...(got.how === 'took' && all.get(n) === left.get(n) ? { idle: true } : {}) } : {}; };
  for (const s of told) {
    s.lines = s.lines.flatMap((line) => {
      const by = new Map();
      for (const t of line.things) by.set(names[t.id], [...(by.get(names[t.id]) ?? []), t]);
      return [...by].map(([n, things]) => ({ n: `acts:${n}`, why: line.why, things: things.flatMap((t) => t.all ?? [t]), asked: !!WHY[line.why].asked, light: !!WHY[line.why].light, ...answer(n) }));
    });
  }
  return { done: told.reduce((n, s) => n + s.done, 0), of: told.reduce((n, s) => n + s.of, 0), parts, links, members, screens: told, names: new Set(Object.values(names).map((n) => `acts:${n}`)) };
}

/** `asks`: how much this run is asked for (reading.mjs). The lines that the check wants an answer to: the heavier kinds, on a screen where somebody did something, and in a check of the whole also the screens where nobody did anything. */
export function askedOf(run, { mode, asks = Infinity } = {}) {
  const acts = actsIn(run);
  return acts ? { names: acts.names, open: acts.screens.flatMap((s) => ((s.screen === ROUTES ? asks >= 8 : mode === 'full' || (s.done && s.screen !== EVERY)) ? s.lines.filter((l) => l.asked && (!l.given || l.idle)).map((l) => ({ ...l, screen: s.screen })) : [])), acts } : { names: new Set(), open: [], acts: null };
}
