// What stood on each page that somebody of the check saw, and what was done with it: RUN/acts/<member>.json, one file for each member, written under their own lock. What was
// left is read out of all of them together (../acts.mjs). No value that was typed is here, only of what kind it was; no name of a record, and of a place that is real no choice.
import { basename, join } from 'node:path';
import { keyOf, shapeOf } from './controls.mjs';
import { actsOf } from './signs.mjs';
import { folder, readJson, writeJson } from './store.mjs';

const RAW = { url: '', controls: [], windows: [] };
/** The kind of what is typed into a field: `ordinary`, or `odd`, what a product may stumble over. `type`: of the field, where it is not plain text. Sent into the browser as text. */
export function kindOfValue(text, type) {
  const t = String(text), has = (re) => re.test(t), number = /^[-+]?[\d.,\s]+$/.test(t.trim()), size = [...t].length;
  if (!t.trim() || has(/^\s|\s$/) || size >= 100) return 'odd';
  if (has(/[<>{}\\]|&\w|\p{Extended_Pictographic}/u) || (has(/\p{L}['’`"׳״]\p{L}/u) && t.split(/\s+/).length < 4)) return 'odd';
  /* letters with signs on them, and those of a third alphabet beside the usual two */
  if (has(/[À-ɏ]|[^\p{Script=Latin}\p{Script=Hebrew}\p{Script=Common}\p{Script=Inherited}]/u)) return 'odd';
  if (type === 'number' ? !number : type === 'email' ? !has(/^[^\s@]+@[^\s@]+\.[^\s@]+$/) : type === 'tel' ? has(/\p{L}/u) || t.replace(/\D/g, '').length < 9 || t.replace(/\D/g, '').length > 13 : false) return 'odd';
  if (number && (has(/^\s*-|\d,\d{3}/) || Number(t.replace(/,/g, '')) === 0 || (type === 'number' && (has(/[.]\d/) || t.replace(/\D/g, '').length > 6)))) return 'odd';
  /* a day that cannot be, as it is typed into a field for a date */
  if (/^date/.test(type ?? '')) { const d = t.replace(/\D/g, ''), day = (a, b, y) => { const at = new Date(Date.UTC(+y, b - 1, +a)); return at.getUTCDate() === +a && at.getUTCMonth() === b - 1 && +y > 1920 && +y < 2101; }; if (d.length === 8 && !day(d.slice(0, 2), d.slice(2, 4), d.slice(4)) && !day(d.slice(2, 4), d.slice(0, 2), d.slice(4)) && !day(d.slice(6), d.slice(4, 6), d.slice(0, 4))) return 'odd'; }
  return 'ordinary';
}

/** The screen of an address: a list is the same screen whatever narrows it. Only where one file answers for all of them does a word in what it asks say which screen it is. */
export function screenOf(url) {
  const u = new URL(url, 'http://x'), shape = shapeOf(url).split('?')[0];
  if (!/(\.\w{2,5}|\/)$/.test(u.pathname) || shape.includes('#/')) return shape;
  const says = [...u.searchParams].filter(([k, v]) => /^(page|view|route|screen|module|action|do)$/i.test(k) && /^[a-z][a-z_-]*$/i.test(v)).map(([k, v]) => `${k}=${v}`).sort();
  return says.length ? `${shape}?${says.join('&')}` : shape;
}

/** Whose eyes these are: the sign-in that they came with, by the name of its file (`states/desk.json`), or their own name. Two who came in with one sign-in are one role. */
export const roleFrom = (state) => (state ? basename(String(state)).replace(/\.\w+$/, '') : undefined);
export const roleOf = (who) => who.asked?.role ?? who.member;

/* "Cancel" and "No, keep it" are ways out. "Cancel the order" and "Close ticket" do something to it, and are the heaviest buttons that there are */
const LEAVES = /^((cancel|close|dismiss|not now|never ?mind|discard|skip|ביטול|בטל|סגור|סגירה|לא עכשיו)( (this |the )?(window|dialog|changes|editing|חלון|שינויים|עריכה))?|(no|לא)([,.]? .*)?|(back|go back|keep|stay|חזרה|חזור|להשאיר|השאר|להישאר)( .*)?|[×✕✖xX⨯])[.!]?$/i;
/** The way out of a window without doing what it is for. A cross with no words is one too. */
export const leaves = ({ words = '', nameless }) => !!nameless || (LEAVES.test(words.trim()) && words.trim().split(/\s+/).length < 4);

const away = (to, url) => { try { return !!to && new URL(to).origin !== new URL(url).origin; } catch { return false; } };
/* A control as it is kept: what it is and never where it stood on the glass */
function kept(c, real) {
  const { kind, words, place, menu, nameless, spot, opens, off, folded, name, type, filter, asks, options, choices, many, to } = c;
  /* a link that does something is a button by another name */
  const does = kind === 'link' && to && actsOf({ words, url: to });
  return JSON.parse(JSON.stringify({ kind: does ? 'act' : kind, words, place, menu, nameless, spot, opens, name, type, filter, asks, many, options, ...(real ? {} : { choices }), ...(to ? { to: screenOf(to) } : {}), ...(off ? { off } : {}), ...(folded ? { folded } : {}) }));
}

export const fileOf = (run, member) => join(folder(run, 'acts'), `${member}.json`);

/** Adds what a page showed, and what was done on it, to what is known of this member. */
export function added(book, { controls: page = RAW, acted = [] }, { real } = {}) {
  let news = 0;
  const screen = (url) => (book.screens[screenOf(url)] ??= (news += 1, { controls: {} }));
  /* a window that a button of every row opens has the name of the row in its title: it is called by the button */
  const called = (place) => book.windows?.[place] ?? place;
  const take = (url, c) => {
    const own = screen(url).controls, one = kept({ ...c, place: called(c.place), ...(away(c.to, url) ? { to: undefined } : {}) }, real), key = keyOf(one.to ? { ...one, to: `http://x${one.to}` } : one), before = own[key];
    if (!before) { own[key] = !real && c.now ? { ...one, took: [c.now] } : one; news += 1; return [own[key], key]; }
    /* what was open once, or could be pressed once, can be */
    for (const flag of ['off', 'folded']) if (before[flag] && !one[flag]) { delete before[flag]; news += 1; }
    if ((one.many ?? 1) > (before.many ?? 1)) { before.many = one.many; news += 1; }
    if (!real && c.now && !before.took?.includes(c.now)) { (before.took ??= []).push(c.now); news += 1; }
    if (one.choices?.some((x) => !before.choices?.includes(x))) { before.choices = [...new Set([...before.choices ?? [], ...one.choices])].slice(0, 24); news += 1; }
    return [before, key];
  };
  const did = (c, way) => { c.used ??= {}; c.used[way] = (c.used[way] ?? 0) + 1; news += 1; };
  const window = (url, place) => take(url, { kind: 'window', words: '', place })[0];
  /* two that narrow one list are on together when the one is used after the other, with nobody leaving the list between */
  const together = (url, names) => {
    const at = screenOf(url), own = screen(url);
    if (book.stay?.at !== at) book.stay = { at, on: [] };
    for (const name of names) for (const other of book.stay.on) if (other !== name) { const pair = [name, other].sort().join(' + '); if (!own.pairs?.includes(pair)) { (own.pairs ??= []).push(pair); news += 1; } }
    book.stay.on = [...new Set([...book.stay.on, ...names])].slice(-12);
  };
  const lasts = [], byWhom = () => {
    const last = acted.findLast((a) => a.hit), before = last?.windows ?? [];
    for (const place of page.windows) if (last?.hit.many > 1 && !before.includes(place)) { (book.windows ??= {})[place] = `window "${last.hit.words}"`; news += 1; }
  };
  for (const act of acted) {
    if (act.how === 'ok' || act.how === 'cancel') {
      /* a window of the system asked, and what was pressed before it is what it asked about */
      const { url, key } = book.last ?? {}, c = url && book.screens[url]?.controls[key];
      if (c) { did(c, 'asked'); did(c, act.how === 'ok' ? 'agreed' : 'cancelled'); }
      continue;
    }
    const { url, hit, how } = act, typed = how === 'type', arrow = /^Arrow/.test(act.key ?? '');
    for (const place of act.windows ?? []) window(url, place);
    lasts.push(act);
    if (!hit) continue;
    const enter = act.key === 'Enter' && hit.kind === 'field';
    if (act.key === 'Escape' || (enter && !hit.sends) || (arrow && !['choice', 'tick'].includes(hit.kind)) || (act.key === 'Backspace' && hit.kind !== 'field')) continue;
    const [c, key] = take(url, enter ? hit.sends : hit);
    if (typed) did(c, act.holds === 'odd' ? 'odd' : 'value');
    else if (act.key === 'Backspace') continue;
    /* the press into a field is the way to it, and nothing was done with it yet */
    else if (hit.kind === 'field' && !enter) continue;
    else { did(c, how === 'key' ? 'key' : 'mouse'); if (how === 'twice') did(c, 'twice'); }
    if (act.chosen !== undefined && !real && c.choices?.includes(act.chosen.slice(0, 30)) && !c.took?.includes(act.chosen.slice(0, 30))) (c.took ??= []).push(act.chosen.slice(0, 30));
    for (const empty of (enter ? hit.sends : hit).empty ?? []) did(take(url, empty)[0], 'nothing');
    if (c.filter) together(url, [c.filter]);
    book.last = { url: screenOf(url), key };
  }
  if (!page.url || !/^https?:/.test(page.url)) return news;
  byWhom();
  /* the way to where one stands already is nothing to do */
  for (const c of page.controls) if (c.kind !== 'view' || c.to !== page.url) take(page.url, c);
  for (const place of page.windows) window(page.url, place);
  /* a window that stood before the last act and stands no more: was it left, or was what it is for done? */
  const last = lasts.at(-1);
  if (last && screenOf(last.url) === screenOf(page.url)) for (const place of last.windows ?? []) if (!page.windows.includes(place)) {
    const beside = last.how !== 'key' && last.how !== 'type' && last.hit?.place !== place;
    if (last.key === 'Escape' || beside || (last.hit && leaves(last.hit))) did(window(last.url, place), last.key === 'Escape' ? 'escape' : beside ? 'beside' : 'cancelled');
    else did(window(last.url, place), 'done');
  }
  if (book.windows && !page.windows.length) { delete book.windows; news += 1; }
  /* what the address itself says is on */
  const u = new URL(page.url), asked = [...new URLSearchParams(/^#[/!]/.test(u.hash) ? u.hash.split('?')[1] ?? '' : u.search)].filter(([, v]) => v).map(([k]) => k), filters = new Set([...page.controls, ...Object.values(screen(page.url).controls)].map((c) => c.filter).filter(Boolean));
  const own = screen(page.url), said = asked.filter((k) => filters.has(k));
  if (said.some((k) => !own.said?.includes(k))) { own.said = [...new Set([...own.said ?? [], ...said])]; news += 1; }
  /* one that the address names when it is on, and does not name now, is on no more */
  if (book.stay?.at === screenOf(page.url)) book.stay.on = book.stay.on.filter((k) => said.includes(k) || !own.said?.includes(k));
  together(page.url, said);
  return news;
}

/** What the hands call after each act. That it cannot be written down is no reason for an act to fail. */
export function noteActs(who, { controls, acted }) {
  if (!controls && !acted?.length) return;
  try {
    const file = fileOf(who.run, who.member), book = readJson(file) ?? { member: who.member, role: roleOf(who), screens: {} }, role = roleOf(who);
    const news = added(book, { controls, acted }, { real: who.real }) + (book.role === role ? 0 : 1);
    book.role = role;
    if (news) writeJson(file, book);
  } catch { /* the list says a little less */ }
}
