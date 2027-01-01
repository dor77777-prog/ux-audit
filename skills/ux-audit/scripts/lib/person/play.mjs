// One act by its recipe, and one record in every place that shows it: what `learn` and `walk` share. The recipe says the page, the fields and the buttons by the names that `drive`
// knows them by, and never a value of a record: each time it gets values of its own. Every press is judged anew before it goes out, also in a recipe that somebody recorded by hand.
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { todayOf } from '../clock/record.mjs';
import { shapeOf } from './controls.mjs';
import { ordinary, whyNot } from './drive-plan.mjs';
import { kindOf, markFor } from './probe.mjs';
import { folder, readJson } from './store.mjs';

const plain = (text) => String(text ?? '').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim();
export const wayOf = (url) => { try { const at = new URL(url); return `${at.pathname}${at.search}${at.hash}`; } catch { return String(url); } };
/* the sign of an address that lives behind a "#" is no number of a record: /#/orders/# */
const ROUTED = /^(\/|[^#]*[^/#])#(?=[/!])/, partsOf = (shape) => { const bare = shape.split('?')[0], head = ROUTED.exec(bare)?.[0] ?? ''; return [head, bare.slice(head.length)]; };
const hasId = (shape) => /\/#(\/|$)/.test(partsOf(shape)[1]);
/** What is of one record in an address, in its order: ["41"] of /jobs/41. */
export function idsOf(url) {
  const u = new URL(url, 'http://x'), of = (path) => { const shape = shapeOf(path).split('/'); return path.split('/').filter((_, i) => shape[i] === '#'); };
  return [...of(u.pathname), ...(/^#[/!]/.test(u.hash) ? of(u.hash.slice(1).split('?')[0]) : [])];
}
/** The address of this record in a place of this shape, or null where it asks for something else than is known. */
export function fillIn(shape, ids) { const left = [...ids], [head, rest] = partsOf(shape), out = rest.replace(/(?<=\/)#(?=\/|$)/g, () => left.shift() ?? '\u0000'); return out.includes('\u0000') || left.length ? null : `${head}${out}`; }

/* the shorter of the two alphabets of markFor has 17 letters, and two of them say where in its hundred a value stands: after 17 x 17 the words would begin again */
const WORDS = 289;
/** Which words and numbers the value number `serial` gets: for 4,913 of them in a row no two are alike. */
export const marksOf = (serial) => ({ n: Math.floor(serial / WORDS), k: serial % WORDS });
/** What a field gets. The mark of the record goes into whatever has letters, and a number, once learned, stays what it was. */
export function valueFor(put, { n, k, count, amount, today }) {
  if (put.as === 'given') return put.v;
  if (put.as === 'other') return undefined;
  if (put.as === 'days') { const at = new Date(`${today}T12:00:00Z`); at.setUTCDate(at.getUTCDate() + put.days); return at.toISOString().slice(0, 10); }
  if (put.as === 'time') { const at = 8 * 60 + ((count * 30) % 600); return `${String(Math.floor(at / 60)).padStart(2, '0')}:${String(at % 60).padStart(2, '0')}`; }
  if (put.as === 'number') return amount === 'nothing' ? '0' : String(Math.round(Number(put.v || 1) * ({ less: 0.5, more: 2 }[amount] ?? 1)));
  if (put.as === 'phone') return `050-0000${String(999 - ((n * WORDS + k) % 800)).padStart(3, '0')}`;
  return ordinary({ ...put, v: '' }, { n, k, today });
}
/** How a field of a form is filled the next time, by what it is and what was asked for it. `act`: the kind of the act; `words`: by which the record is found; `alone`: it is the one field of its form. */
export function putOf(c, { asked, act, alone, words }) {
  const make = act === 'make', kind = kindOf({ tag: c.tag, type: c.type, inputmode: c.inputmode, label: c.words, name: c.name, value: c.v }), base = Object.fromEntries(['key', 'nth', 'kind', 'words', 'tag', 'type', 'name', 'maxlength', 'min', 'max', 'step', 'inputmode'].filter((k) => c[k] !== undefined).map((k) => [k, c[k]]));
  if (asked !== undefined) return /^[+-]\d{1,3}$/.test(asked) && ['date', 'moment'].includes(kind) ? { ...base, as: 'days', days: Number(asked) } : { ...base, as: kind === 'number' ? 'number' : 'given', v: /^(yes|כן)$/i.test(asked) && c.kind === 'tick' ? 'yes' : asked };
  if (c.kind === 'tick' || kind === 'one' || (words && plain(c.v).toLowerCase().includes(plain(words).toLowerCase()))) return null;
  if (c.kind === 'choice') return c.tag === 'select' && (!c.v || (!make && alone)) ? { ...base, as: 'other' } : null;
  /* what stands there already is what this product thinks right: a day, an amount that is owed. To move something is to say another day or hour */
  if (kind === 'number') return c.v ? { ...base, as: 'number', v: c.v, stands: true } : { ...base, as: 'number', v: ordinary({ ...c, v: '' }, { n: 0, k: 1 }) };
  if (kind === 'time') return c.v && !make && act !== 'move' ? null : { ...base, as: 'time' };
  if (['date', 'moment', 'month'].includes(kind)) return c.v && act !== 'move' ? null : { ...base, as: 'days', days: 1 };
  return { ...base, as: ['mail', 'phone', 'link'].includes(kind) ? kind : 'text' };
}

const LINES = /[·|•\n]/, AMOUNT = /^(\p{L}[\p{L}\s'"״׳-]{1,30}?)\s*:?\s*([₪$€£]?\s?-?\d[\d,]*(?:\.\d+)?\s?[₪$€£%]?)$/u;
/** Amounts that are named in the middle of a line: "Price $80 · Paid $0". */
const inLine = (texts) => Object.fromEntries(texts.flatMap((t) => (LINES.test(t) ? t.split(LINES) : /[₪$€£]/.test(t) ? [t] : [])).map((t) => AMOUNT.exec(plain(t))).filter(Boolean).map((m) => [m[1].trim(), m[2].trim()]));

/** What one address said of the record, as walk-hold.mjs takes it. */
export function placeOf(raw, { role, member, own }) {
  const at = shapeOf(raw.address), opened = raw.status !== undefined && raw.status < 400 && raw.landed && shapeOf(raw.landed).split('?')[0] === at.split('?')[0], rows = opened ? raw.rows ?? [] : [], one = !!own && at === own, page = opened && !!(raw.page || (one && rows.length)), row = !page && rows.length === 1 ? rows[0] : null;
  const says = page ? raw.all : rows.flatMap((r) => r.cells ?? []), named = page ? raw.facts : row ? Object.fromEntries(Object.entries(row.facts).filter(([name]) => !/^\d+$/.test(name))) : {};
  return { role, member, at, asked: wayOf(raw.address), ...(one ? { one } : {}), status: raw.status, here: page || rows.length > 0, title: raw.heading ?? '', says, facts: { ...inLine(says), ...named }, words: [...new Set((raw.all ?? []).filter((t) => t.length <= 40))].slice(0, 200), counts: raw.numbers ?? [], buttons: (page ? raw.buttons : row?.buttons) ?? [], ...(raw.status >= 500 || raw.status === 0 ? { broke: true } : {}) };
}

/* pages that a member saw which show no record: the way in and out, and forms for something new */
const NO_LIST = /(log|sign)[ -]?(in|out|off|up)|יציאה|התנתק|register|password|\/(new|create|add|edit|settings?)(\/|\?|$)/i;

/**
 * `sides`: { member: { who, role, go } } (hands.mjs); `t`: what is kept from command to command: `count` (of values), `own` (the page of the record for each role), `ways` (what else
 * leads from its rows) and `on` (pages that were named).
 */
export function player({ sides, run, t, refuse, on = [] }) {
  Object.assign(t, { count: t.count ?? 0, own: t.own ?? {}, ways: t.ways ?? {}, on: [...new Set([...t.on ?? [], ...on])], seen: t.seen ?? {} });
  /* values of another run on the same product are others */
  const from = parseInt(createHash('sha1').update(run).digest('hex').slice(0, 6), 16) % 8000;
  const sideOf = (role) => Object.values(sides).find((s) => s.role === role) ?? refuse(`nobody of the role "${role}" is in, and an act is theirs. They come in with: open ${role}`);
  /* the shop may stand at one address and the office at another: each role goes by the one at which it came in */
  const addressOf = (at, role) => {
    const { origins, asked } = sideOf(role).who;
    let to;
    try { to = new URL(at, new URL(asked?.address ?? origins[0]).origin); } catch { refuse(`not an address: ${at}`); }
    if (!origins.includes(to.origin)) refuse(`${at} is not an address of ${role} in this check`);
    return to.href;
  };

  /** Pages that may show the record in a list: those that a role saw, and those that a link of them leads to. Where it was never seen it is looked for every sixth time, and after many times no more. */
  const listsOf = (side) => {
    const screens = readJson(join(folder(run, 'acts'), `${side.who.member}.json`))?.screens ?? {}, linked = Object.values(screens).flatMap((s) => Object.values(s.controls ?? {})).filter((c) => c.kind === 'link' && c.to && !NO_LIST.test(c.words ?? '') && !whyNot({ kind: 'act', words: c.words ?? '' }, { last: true })).map((c) => c.to);
    const known = [...Object.keys(screens), ...linked].filter((s) => s.startsWith('/') && !hasId(s) && !NO_LIST.test(s));
    /* a large product has forty pages that never show it: there each is given up on sooner, and comes again at every sixth time like the others */
    const tries = known.length > 14 ? 2 : 5;
    return [...new Set([...t.on.map((x) => wayOf(addressOf(x, side.role))), ...known])].filter((at) => { const s = t.seen[`${side.role} ${at}`]; if (!s || s.here || s.n < tries) return true; s.past = (s.past ?? 0) + 1; return s.n < 14 && s.past % 6 === 0; }).slice(0, 14);
  };
  const waysOf = (side, record) => [...new Set([t.own[side.role], ...Object.keys(t.ways[side.role] ?? {})].filter(Boolean))].map((shape) => record.at[`${side.role} ${shape}`] ?? (t.ways[side.role]?.[shape] === false ? null : fillIn(shape, record.ids))).filter(Boolean);

  /** The record in every place that shows it, in the eyes of everybody who is in. `shots`: a folder for pictures. */
  async function look(record, { shots, name = 'walk' } = {}) {
    const all = await Promise.all(Object.values(sides).map(async (side) => {
      let turn = 0;
      const read = async (ways) => {
        const addresses = ways.map((at) => addressOf(at, side.role)), n = (turn += 1), picture = (i) => join(shots, `${name}-${side.who.member}-${n}-${i}.png`), out = !addresses.length ? [] : (await side.go(`the record in ${addresses.length} places`, { do: 'look', words: record.words, addresses, ...(shots ? { shots: addresses.map((_, i) => picture(i)) } : {}) })).seen ?? [];
        return out.filter(Boolean).map((raw, i) => ({ raw, shot: shots && picture(i) }));
      };
      const asked = [...new Set([...listsOf(side), ...waysOf(side, record)])], seen = await read(asked);
      /* where a row of it leads, and nobody looked yet: its page as this role has it, or the page of somebody that it belongs to */
      const news = new Set();
      const isIts = (link) => fillIn(shapeOf(link), record.ids) === link.split('?')[0], ownFirst = (rows) => [...rows].sort((a, b) => (b.links ?? []).some(isIts) - (a.links ?? []).some(isIts));
      for (const { raw } of seen) for (const row of (raw.rows ?? []).length <= 2 ? ownFirst(raw.rows ?? []) : []) for (const link of row.links ?? []) {
        const shape = shapeOf(link);
        if (!/\/#$/.test(shape.split('?')[0]) || (Object.keys(t.ways[side.role] ?? {}).length >= 4 && !(shape in (t.ways[side.role] ?? {})))) continue;
        const same = isIts(link);
        const to = record.at[`${side.role} ${shape}`] ??= link;
        if (!asked.includes(to)) news.add(to);
        /* the page on which its maker came out is its own for good. Elsewhere two numbers may be alike by chance, and the first look says it */
        const ways = t.ways[side.role] ??= {};
        if (same && record.landed && shapeOf(record.landed) === shape) ways[shape] = true; else ways[shape] ??= same;
        if (!record.ids.length) record.ids = idsOf(link);
      }
      if (!t.alike && record.ids.length) {
        const leads = (row) => (row.links ?? []).map((l) => l.split('?')[0]).filter((l) => /\/#$/.test(shapeOf(l))), mine = (l) => fillIn(shapeOf(l), record.ids) === l, rows = seen.flatMap(({ raw }) => raw.rows ?? []).map(leads), own = new Set([t.own[side.role], record.landed && shapeOf(record.landed), ...rows.flat().filter(mine).map(shapeOf)]);
        if (rows.some((to) => !to.some(mine) && to.some((l) => own.has(shapeOf(l))))) record.twin = true;
      }
      seen.push(...await read([...news]));
      if (!t.own[side.role]) {
        const isPage = ({ raw }) => raw.page && raw.status < 400 && hasId(shapeOf(raw.address)) && idsOf(raw.address).join() === record.ids.join(), landed = record.landed && wayOf(record.landed);
        /* no list of theirs leads to it: it may be the page on which whoever made it stood */
        if (landed && !asked.includes(landed) && !news.has(landed) && !seen.some(isPage) && (t.seen[`${side.role} ${shapeOf(landed)}`]?.n ?? 0) < 3) seen.push(...await read([landed]));
        const pages = seen.filter(isPage);
        const best = pages.find(({ raw }) => shapeOf(raw.address) === shapeOf(record.landed ?? '')) ?? pages[0];
        if (best) t.own[side.role] = shapeOf(best.raw.address);
      }
      return seen.map(({ raw, shot }) => ({ ...placeOf(raw, { role: side.role, member: side.who.member, own: t.own[side.role] }), ...(shot ? { shot } : {}) }));
    }));
    for (const p of all.flat()) { const s = t.seen[`${p.role} ${hasId(p.at) ? p.at : p.asked}`] ??= { n: 0 }; s.n += 1; if (p.here) s.here = true; }
    return all.flat();
  }

  /** Where the button of this recipe stands for this record. */
  const pageFor = (recipe, role, record) => (!hasId(recipe.on) ? addressOf(recipe.at ?? recipe.on, role) : (() => { const at = record?.at[`${role} ${recipe.on}`] ?? fillIn(recipe.on, record?.ids ?? []); return at && addressOf(at, role); })());
  const mayPress = (recipe) => { for (const p of recipe.presses) { const why = whyNot({ kind: p.kind, words: p.words, outside: p.outside, secret: p.secret }, { last: true }); if (why) return why; } return null; };

  /** { did, missing, refused: { status, says }, put, writes, landed, came, ms }: one act by its recipe. */
  async function act(recipe, role, record, { amount, shot } = {}) {
    const side = sideOf(role), why = mayPress(recipe), address = pageFor(recipe, role, record), count = t.count += 1, { n, k } = marksOf(from + count), given = { n, k, count, amount, today: todayOf(run, 0, side.who.origins) };
    if (why) return { did: false, left: why };
    if (!address) return { did: false, missing: true };
    const puts = (list) => (list ?? []).filter((p) => !(p.stands && !amount)).map((p) => ({ key: p.key, nth: p.nth, kind: p.kind, words: p.words, v: valueFor(p, given) }));
    const ref = (p) => ({ key: p.key, nth: p.nth, kind: p.kind, words: p.words, ...(p.mine ? { mine: true } : {}) }), last = recipe.presses.at(-1), from0 = Date.now();
    const raw = await side.go(`${recipe.name}: ${recipe.presses.map((p) => p.words).join(', ')}`, { do: 'use', address, words: record?.words, most: 1, savers: [], steps: [{ step: { how: 'mouse', ...ref(last), open: recipe.presses.slice(0, -1).map((p) => ({ ...ref(p), put: puts(p.put) })), yes: true, once: true }, turns: [{}], fills: puts(last.put), shots: [shot] }] });
    const ms = Date.now() - from0;
    if (raw.dialog) return { did: false, ms, refused: { status: 0, says: raw.dialog.message } };
    const one = raw.did?.[0], turn = one?.turns?.[0];
    if (!turn?.after) return { did: false, missing: true, ms };
    const text = (recipe.presses.flatMap((p) => p.put ?? [])).filter((p) => ['text', 'mail', 'phone', 'link'].includes(p.as)), filled = [...recipe.presses.slice(0, -1).flatMap((p) => puts(p.put)), ...(turn.put ?? []).map((p) => ({ key: p.key, nth: p.nth, v: p.to }))], put = text.map((p) => filled.find((f) => f.key === p.key && f.nth === p.nth)?.v).filter(Boolean);
    const writes = turn.answers.filter((a) => a.method !== 'GET' && !a.reads), broke = turn.answers.find((a) => a.status >= 500), bad = broke ?? writes.find((a) => a.status >= 400), was = new Set(turn.before.lines.map((l) => l.t)), came = turn.after.lines.filter((l) => !was.has(l.t)), called = came.filter((l) => l.calls), says = (called.length ? called : bad ? came : []).map((l) => l.t).slice(0, 2).join(' / ').slice(0, 160);
    const done = { put, gave: [...new Set(filled.map((f) => f.v).filter(Boolean))], ms, inner: one.ms, count, mark: { n, k }, landed: turn.after.url, writes: [...new Set(writes.map((a) => `${a.method} ${shapeOf(a.path)}`))].sort(), sent: writes.length > 0 || !!turn.anew || turn.after.url !== turn.before.url, came: came.map((l) => l.t), went: turn.before.lines.map((l) => l.t).filter((x) => !turn.after.lines.some((l) => l.t === x)), look: turn.after, asked: turn.asked };
    if (bad) return { ...done, did: false, refused: { status: bad.status, says } };
    if (turn.bubble) return { ...done, did: false, refused: { status: 0, says: turn.bubble } };
    if (!writes.length && (recipe.writes?.length || (!came.length && turn.after.url === turn.before.url))) return { ...done, did: false, refused: { status: 0, says: says || 'nothing was sent' } };
    return { ...done, did: true };
  }

  /** A new record of the check: { words, ids, at, landed }. A value that was not taken is tried again with another one: an hour may be taken, and that is a rule and no fault. */
  async function make(recipe, role) {
    let last;
    for (let n = 0; n < 6; n += 1) {
      last = await act(recipe, role, null);
      if (last.left || last.missing || last.refused?.status >= 500) break;
      if (!last.did) continue;
      const hebrew = last.put.some((v) => /[א-ת]/.test(v)), mark = markFor(hebrew ? 'א' : '', last.mark.n, last.mark.k), ids = idsOf(last.landed), named = last.put.find((v) => v.toLowerCase().includes(mark.toLowerCase()));
      return { done: last, record: { words: named ? mark : ids.at(-1) ?? refuse(`${recipe.name}: there is no field for a name in it, and the page after it has no number of its own, so the record could not be found again`), ids, at: ids.length ? { [`${role} ${shapeOf(last.landed)}`]: wayOf(last.landed) } : {}, landed: ids.length ? last.landed : null, put: last.put } };
    }
    return { done: last, record: null };
  }

  /**
   * A new record, and what every place says of it. An earlier check may have left one that goes by the same words: what is said of that one would be held against the new one, so
   * another one is made. Where each new record stands in a line of something else as well, that is this product, and is not asked again.
   */
  async function fresh(recipe, role, shots) {
    for (let n = 0; ; n += 1) {
      const made = await make(recipe, role), places = made.record && await look(made.record, shots);
      if (!made.record?.twin) return { ...made, places };
      if (n === 2) { t.alike = true; return { ...made, places }; }
    }
  }

  /** Whether an act stands there to be done, by what the pages just said: true, false, or undefined where nobody looked. */
  function offered(recipe, role, places) {
    const its = places.filter((x) => x.role === role && x.at === recipe.on), p = its.find((x) => x.here) ?? its[0], words = plain(recipe.presses[0].words).toLowerCase(), has = (list) => list.some((b) => plain(b).toLowerCase() === words);
    if (!p || recipe.presses[0].folded || recipe.presses[0].menu || recipe.presses[0].unseen) return undefined;
    if (!p.here) return false;
    /* closed until something is written in its form: that is what the act does first */
    if (recipe.presses[0].waits && p.buttons.some((b) => plain(b).toLowerCase() === `${words} (closed)`)) return true;
    return has(p.buttons) ? true : p.buttons.length >= 30 || (!recipe.presses[0].mine && !p.one) ? undefined : false;
  }
  return { act, make, fresh, look, offered, sideOf, pageFor, addressOf, mayPress };
}
