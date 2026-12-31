// One record at every address that shows it. No browser here: what each page showed comes in from record-page.mjs, and here it is held one against another: the places against
// each other, and what stands now against what stood before an act. That a role may open a page, and what came or went, is told and not judged.
import { numbersIn } from './probe.mjs';

const plain = (text) => String(text ?? '').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
const wordsOf = (text) => plain(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean).sort();
const digitsOf = (text) => (String(text).match(/\d+/g) ?? []).map(Number);
const opens = (place) => !place.broke && !place.not && place.status < 400 && samePath(place);
const pathOf = (way) => String(way).replace(/[?].*$/, '').replace(/(.)\/$/, '$1');
const samePath = ({ asked, landed }) => pathOf(asked) === pathOf(landed) || pathOf(landed).startsWith(`${pathOf(asked)}/`);
const at = (place) => `${place.asked}, ${place.member}`;

/** Whether two writings say the same: `yes`, `no`, or `maybe`, where nobody can tell without knowing the product. */
function agree(a, b, known) {
  const [x, y] = [plain(a), plain(b)];
  if (x === y || !x || !y) return 'yes';
  const [m, n] = [numbersIn(a), numbersIn(b)];
  if (m && n) return m.some((v) => n.includes(v)) ? 'yes' : m.some((v) => n.some((w) => Math.abs(v - w) < 1)) ? 'maybe' : 'no';
  const [d, e] = [digitsOf(a), digitsOf(b)];
  /* a day in two writings, a phone with a line in it or without */
  if (d.length || e.length) return d.length && [...d].sort().join() === [...e].sort().join() ? 'yes' : d.join('') === e.join('') && d.length ? 'yes' : 'maybe';
  const [p, q] = [wordsOf(a), wordsOf(b)];
  if (p.every((w) => q.includes(w)) || q.every((w) => p.includes(w))) return 'yes';
  /* two words that both stand in one list under this very name are two different things: "open" and "closed" */
  return known.some((list) => list.has(x) && list.has(y)) ? 'no' : 'maybe';
}

/* the page that a row leads to, where it leads to one alone: that page is of the same record, and not of the person that it belongs to */
const leadsTo = (row) => { const links = row.links ?? [], roots = links.filter((x) => !links.some((y) => y !== x && x.startsWith(`${y}/`))); return roots.length === 1 ? roots[0] : null; };
const leads = (p, q) => p.rows.length === 1 && !!q.page && !!p.rows[0].links?.length && [String(q.landed).replace(/(.)\/$/, '$1'), pathOf(q.landed)].includes(leadsTo(p.rows[0]));
/** Whether two places surely speak of one thing: an order and an invoice of the same person may both have a "State". */
const sameThing = (p, q) => p.asked === q.asked || leads(p, q) || leads(q, p);

/** The name of what is told: a cell of a row that has no name is told as the row. */
const callOf = (name) => (/^\d+$/.test(name) ? 'its row' : name);
/** Of a long cell without a name only the words that are not the same any more: a card says the hour, the name and the state in one. */
function whatChanged(was, is, nameless) {
  if (!nameless && wordsOf(was).length <= 4) return { was, is };
  const [a, b] = [was, is].map((text) => String(text).split(/\s+/).filter(Boolean)), rest = (x, y) => x.filter((w) => !y.some((v) => plain(v) === plain(w))).join(' ');
  return { was: rest(a, b), is: rest(b, a) };
}

/** What a place says of the record, name by name, where it speaks of one record alone. */
const factsOf = (place) => (!opens(place) ? {} : place.rows.length === 1 ? place.rows[0].facts : place.rows.length ? {} : place.facts ?? {});
const show = (text) => { const one = String(text ?? '').replace(/\s+/g, ' ').trim(); return `"${one.length > 60 ? `${one.slice(0, 60)}…` : one}"`; };
const numbered = (lines) => { const count = { D: 0, L: 0 }, to = (letter) => lines.filter((l) => l.hard === (letter === 'D')).map(({ hard, ...line }) => ({ n: `${letter}${count[letter] += 1}`, ...line })); return { differs: to('D'), look: to('L') }; };
const broken = (place) => ({ hard: true, rule: 'broke', says: `${at(place)}: the page broke (${place.status})`, place: place.i, steps: [`as ${place.member} open ${place.asked}`] });

/** The places held against each other: one that broke, and two that say two things of the record under one name. */
export function holdPlaces(places) {
  const lines = places.filter((p) => p.broke).map(broken), known = new Map(), told = new Map();
  for (const p of places) for (const [name, list] of Object.entries(p.columns ?? {})) known.set(plain(name), [...known.get(plain(name)) ?? [], new Set(list.map(plain))]);
  for (const p of places) for (const [name, value] of Object.entries(factsOf(p))) { const key = plain(name); told.set(key, [...told.get(key) ?? [], { p, name, value }]); }
  for (const [key, list] of told) {
    /* one line for a name, however many places say it: the first two that do not agree */
    const words = known.get(key) ?? [];
    let worst = null;
    /* a cell without a name is known by its place alone: it says something only against the same page, as another member sees it */
    const nameless = /^\d+$/.test(key), pair = (a, b) => { const is = nameless && a.p.asked !== b.p.asked ? 'yes' : agree(a.value, b.value, words); return is === 'no' && (nameless || !sameThing(a.p, b.p)) ? 'maybe' : is; };
    for (const [i, a] of list.entries()) for (const b of list.slice(i + 1)) { const is = pair(a, b); if (is === 'no' && worst?.is !== 'no') worst = { is, a, b }; else if (is === 'maybe') worst ??= { is, a, b }; }
    if (!worst) continue;
    const { is, a, b } = worst, name = callOf(a.name);
    lines.push({ hard: is === 'no', rule: is === 'no' ? 'two' : 'maybe two', says: `${name}: ${show(a.value)} at ${at(a.p)}, and ${show(b.value)} at ${at(b.p)}`, place: b.p.i, between: [a.p.i, b.p.i], steps: [`as ${a.p.member} open ${a.p.asked} and read ${name}`, `as ${b.p.member} open ${b.p.asked} and read ${name}`] });
  }
  return numbered(lines);
}

const come = (before, now) => { const left = [...now]; for (const x of before) { const i = left.indexOf(x); if (i >= 0) left.splice(i, 1); } return left; };
const wentTo = (p) => (p.not ? p.not : p.broke ? `broke (${p.status})` : p.status >= 400 ? `was refused (${p.status})${p.heading ? `, ${show(p.heading)}` : ''}` : !samePath(p) ? `led to ${p.landed}${p.heading ? `, ${show(p.heading)}` : ''}` : 'opened');
const everything = (p) => [...p.rows.flatMap((r) => r.cells ?? Object.values(r.facts)), ...Object.values(p.facts ?? {}), ...p.lines ?? []];
const speaksOf = (p, word) => everything(p).some((text) => ` ${wordsOf(text).join(' ')} `.includes(` ${plain(word)} `) || plain(text) === plain(word) || plain(text).split(/[^\p{L}\p{N}]+/u).includes(plain(word)));

/** The same places before an act and after it: what is different is told, and an old word that still stands somewhere is a line. */
export function movedSince(before, now) {
  const told = [], lines = [], changed = [], still = [];
  for (const p of now) {
    const old = before.find((b) => b.member === p.member && b.asked === p.asked), say = (text) => told.push(`${at(p)}: ${text}`), from = told.length;
    if (p.broke && !old?.broke) lines.push(broken(p));
    if (!old) { say('it was not looked at before'); continue; }
    if (wentTo(old) !== wentTo(p)) say(`${wentTo(old)} before, and now it ${wentTo(p)}`);
    if (!opens(p) || !opens(old)) continue;
    if (old.rows.length && !p.rows.length) say('the row went');
    if (!old.rows.length && p.rows.length) say(`a row came: ${factsInWords(p.rows[0])}`);
    if (old.rows.length && p.rows.length && old.rows.length !== p.rows.length) {
      const [was, is] = [old.rows.map(factsInWords), p.rows.map(factsInWords)];
      for (const r of come(was, is).slice(0, 4)) say(`a row came: ${r}`);
      for (const r of come(is, was).slice(0, 4)) say(`a row went: ${r}`);
    }
    const [a, b] = [factsOf(old), factsOf(p)];
    for (const name of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (a[name] === undefined || b[name] === undefined) { if (Object.keys(a).length && Object.keys(b).length) say(`${callOf(name)}: ${a[name] === undefined ? `came, ${show(b[name])}` : `${show(a[name])} went`}`); continue; }
      if (plain(a[name]) !== plain(b[name])) { say(`${callOf(name)}: ${show(a[name])} -> ${show(b[name])}`); changed.push({ p, name, ...whatChanged(a[name], b[name], /^\d+$/.test(name)) }); }
    }
    for (const line of come(old.lines ?? [], p.lines ?? []).slice(0, 4)) say(`a line came: ${show(line)}`);
    for (const line of come(p.lines ?? [], old.lines ?? []).slice(0, 4)) say(`a line went: ${show(line)}`);
    for (const { by, n } of p.numbers) { const was = old.numbers.find((x) => x.by === by); if (was && was.n !== n) say(`${by}: ${was.n} -> ${n}`); else if (was) still.push({ p, by, n }); }
    const buttons = (x) => [...new Set([...x.buttons ?? [], ...x.rows.length === 1 ? x.rows[0].buttons : []])];
    for (const [word, list] of [['came', come(buttons(old), buttons(p))], ['went', come(buttons(p), buttons(old))]]) if (list.length) say(`button${list.length > 1 ? 's' : ''} ${word}: ${list.join(', ')}`);
    if (old.rows.length !== p.rows.length) {
      const stood = still.filter((s) => s.p === p);
      if (stood.length && stood.length === p.numbers.length) lines.push({ hard: false, rule: 'number', says: `${at(p)}: ${p.rows.length < old.rows.length ? 'the row went' : 'a row came'}, and no number moved: ${stood.map((s) => `${s.by} ${s.n}`).join(', ')}`, place: p.i, steps: [`as ${p.member} open ${p.asked} and count`] });
    }
    p.stood = told.length === from;
  }
  /* what one place says anew, another still says as it was: only where both said the same before */
  for (const { p, name, was, is } of changed) {
    if (!plain(was)) continue;
    if (numbersIn(was) || wordsOf(was).length > 4) { stale(p, name, was, is, (a, b) => plain(a) === plain(b) || agree(a, b, []) === 'yes'); continue; }
    stale(p, name, was, is, (a, b) => plain(a) === plain(b));
  }
  function stale(p, name, was, is, same) {
    for (const q of now) {
      if (q === p || !opens(q) || lines.some((l) => l.of === `${q.i}${at(q)}${plain(name)}`)) continue;
      const fact = Object.entries(factsOf(q)).find(([k, v]) => same(v, was) && (plain(k) === plain(name) || !numbersIn(was))), cell = !fact && q.rows.length === 1 && !numbersIn(was) && (q.rows[0].cells ?? []).find((c) => same(c, was));
      /* the same name, in a place that surely speaks of the same thing */
      const hard = !!fact && plain(fact[0]) === plain(name) && !/^\d+$/.test(fact[0]) && sameThing(p, q);
      /* a word somewhere in a page that is as it was before; a page that has something new may tell what happened */
      if (!hard && !fact && !cell && (!q.stood || numbersIn(was) || speaksOf(q, is) || !speaksOf(q, was))) continue;
      lines.push({ hard, rule: hard ? 'old' : 'maybe old', of: `${q.i}${at(q)}${plain(name)}`, says: `${at(q)}: it still says ${show(was)}, and ${show(is)} stands now at ${at(p)}${/^\d+$/.test(name) ? '' : ` (${name})`}`, place: q.i, between: [p.i, q.i], steps: [`do the act that changed ${callOf(name)} from ${show(was)} to ${show(is)}`, `as ${p.member} open ${p.asked} and read ${name}`, `as ${q.member} open ${q.asked} and read the same`] });
    }
  }
  const { differs, look } = numbered(lines.map(({ of, ...line }) => line));
  return { told, differs, look, stood: now.filter((p) => p.stood).map(at), numbers: still.map((s) => `${at(s.p)}: ${s.by} ${s.n}`) };
}

const factsInWords = (row) => Object.entries(row.facts).map(([k, v]) => (/^\d+$/.test(k) ? v : `${k}: ${v}`)).filter(Boolean).join(' | ');
/** What a place shows, in lines. */
function placeInWords(p) {
  if (!opens(p)) return [wentTo(p)];
  const out = [`opened${p.heading ? ` ${show(p.heading)}` : ''}${p.rows.length > 1 ? `, the words stand in ${p.rows.length} rows` : !p.rows.length && !p.page ? ', and nothing there speaks of the record' : ''}`];
  const cut = (text, most = 300) => (text.length > most ? `${text.slice(0, most)}…` : text);
  for (const r of p.rows.slice(0, 3)) out[out.length === 1 && p.rows.length === 1 ? 0 : out.length] = `${out.length === 1 && p.rows.length === 1 ? `${out[0]}, its row: ` : 'row: '}${cut(factsInWords(r))}${r.buttons.length ? `  [${r.buttons.join('] [')}]` : ''}`;
  if (p.page && Object.keys(p.facts ?? {}).length) out.push(`its page: ${cut(factsInWords(p), 500)}`);
  if (p.lines?.length) out.push(...p.lines.slice(0, 4).map((l) => `line: ${cut(l, 160)}`));
  if (p.numbers.length) out.push(`numbers: ${p.numbers.slice(0, 12).map((n) => `${n.by} ${n.n}`).join(', ')}`);
  if (p.page && p.buttons?.length) out.push(`buttons: [${p.buttons.slice(0, 16).join('] [')}]`);
  return out;
}
/** Every address, and what each member saw there. Those who saw the same are told together. */
export function said(places) {
  const out = [];
  for (const asked of new Set(places.map((p) => p.asked))) {
    out.push(asked);
    const same = new Map();
    for (const p of places.filter((x) => x.asked === asked)) { const text = placeInWords(p).join('\n     '); same.set(text, [...same.get(text) ?? [], p.member]); }
    for (const [text, who] of same) out.push(...`  ${who.join(', ')}: ${text}`.split('\n'));
  }
  return out;
}
