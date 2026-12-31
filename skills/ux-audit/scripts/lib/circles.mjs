// Circles: what changes between one record's way and another's, and the few ways that meet every value and every pair that matters.
// The same input gives the same circles on every system: everything is put in one order first, and chance is a number that is written here.
import { createHash } from 'node:crypto';
import { statSync } from 'node:fs';
import path from 'node:path';
import { Problem, clock, isObject, readJson, writeJson } from './base.mjs';
import { circleWith, circlesKept, inOrder } from './circles-after.mjs';
import { alone } from './lock.mjs';
import { recordsOf } from './real.mjs';
import { auditOf, runsOf } from './runs.mjs';
import { seatOf } from './work.mjs';

/** Tries of the greedy way, and of the exact one that follows it on a small table. */
const TRIES = 120, MOST_ROWS = 400, MOST_ITEMS = 240, MOST_LOOKS = 100_000;

const byCode = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const sorted = (o) => Object.keys(o).sort(byCode);
const NOT_A_VALUE = new Set(['why', 'from']);
/** The combination that a line of "never" names, without the words about it. */
export const barred = (line) => Object.fromEntries(Object.entries(line).filter(([k]) => !NOT_A_VALUE.has(k)));
const holds = (row, part) => Object.entries(part).every(([k, v]) => row[k] === v);
/** One way to write a set of values, whatever the order it came in. */
export const keyOf = (part) => sorted(part).map((k) => `${k}=${part[k]}`).join('&');

/** Numbers that look like chance and are the same every time. */
function chance(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The variables, their values and what may not be, each in one order. */
function tableOf({ vary, together = [], never = [] }) {
  const names = sorted(vary), values = Object.fromEntries(names.map((n) => [n, sorted(vary[n].values)]));
  const lines = never.map((line) => ({ part: barred(line), why: line.why ?? '' })).sort((a, b) => byCode(keyOf(a.part), keyOf(b.part)));
  const pairs = [...new Set(together.map((p) => [...p].sort(byCode).join('\0')))].sort(byCode).map((p) => p.split('\0')).filter(([a, b]) => a !== b && values[a] && values[b]);
  const allowed = (row) => !lines.some((l) => holds(row, l.part));
  /** Whether a whole row can still be made of this one. */
  const completes = (row, at = 0) => {
    if (!allowed(row)) return false;
    while (at < names.length && names[at] in row) at += 1;
    return at === names.length || values[names[at]].some((v) => completes({ ...row, [names[at]]: v }, at + 1));
  };
  return { names, values, pairs, lines, allowed, completes };
}

/** What has to stand in a circle: every value, and every pair of those that go together. */
function wanted({ names, values, pairs }) {
  return [
    ...names.flatMap((n) => values[n].map((v) => ({ [n]: v }))),
    ...pairs.flatMap(([a, b]) => values[a].flatMap((x) => values[b].map((y) => ({ [a]: x, [b]: y })))),
  ];
}

/** No row holds two items of one pair, or two values of one thing: that many rows are needed at the least. */
function atLeast(items) {
  const groups = new Map();
  for (const item of items) { const key = sorted(item).join(); groups.set(key, (groups.get(key) ?? 0) + 1); }
  return Math.max(0, ...groups.values());
}

function greedy(table, items, random, first) {
  const { names, values, completes } = table, open = new Set(items.keys()), rows = [];
  const of = names.map((n) => items.map((item, i) => [item, i]).filter(([item]) => n in item));
  while (open.size) {
    const left = [...open], row = { ...items[first ? left[0] : left[Math.floor(random() * left.length)]] };
    const order = names.map((_, i) => i).filter((i) => !(names[i] in row));
    for (let i = order.length - 1; i > 0; i -= 1) { const j = Math.floor(random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    for (const at of order) {
      const name = names[at];
      let best = null, score = -1;
      for (const v of values[name]) {
        row[name] = v;
        if (!completes(row)) continue;
        // what is met now counts above what may still be met by a thing that was not chosen yet
        let now = 0, later = 0;
        for (const [item, i] of of[at]) if (item[name] === v && open.has(i)) {
          const others = Object.entries(item).filter(([k]) => k !== name);
          if (others.every(([k, x]) => row[k] === x)) now += 1; else if (others.every(([k]) => !(k in row))) later += 1;
        }
        const worth = now * 1000 + later + random() * 0.5;
        if (worth > score) { score = worth; best = v; }
      }
      row[name] = best;
    }
    rows.push(row);
    for (const i of open) if (holds(row, items[i])) open.delete(i);
  }
  return needed(rows, items);
}

/** Without the rows that meet nothing which the others do not meet. */
function needed(rows, items) {
  const out = [...rows];
  for (let i = out.length - 1; i >= 0; i -= 1) {
    const rest = out.filter((_, j) => j !== i);
    if (items.every((item) => rest.some((row) => holds(row, item)))) out.splice(i, 1);
  }
  return out;
}

/** On a small table every row can be looked at, and the fewest found. Returns fewer rows than were given, or those. */
function exact(table, items, given, least) {
  const { names, values, allowed } = table;
  if (items.length > MOST_ITEMS || names.reduce((n, name) => n * values[name].length, 1) > 4096) return given;
  const all = names.reduce((rows, name) => rows.flatMap((row) => values[name].map((v) => ({ ...row, [name]: v }))), [{}]).filter(allowed);
  if (all.length > MOST_ROWS) return given;
  const covers = all.map((row) => items.reduce((mask, item, i) => (holds(row, item) ? mask | (1n << BigInt(i)) : mask), 0n));
  const count = (mask) => { let n = 0; for (let m = mask; m; m &= m - 1n) n += 1; return n; };
  const most = Math.max(1, ...covers.map(count));
  let best = given, looks = 0;
  const into = (open, chosen) => {
    if (!open) { best = chosen.map((i) => all[i]); return; }
    if (looks > MOST_LOOKS || best.length <= least || chosen.length + Math.ceil(count(open) / most) >= best.length) return;
    looks += 1;
    let bit = 0n;
    while (!((open >> bit) & 1n)) bit += 1n;
    const rows = covers.map((mask, i) => [i, count(mask & open)]).filter(([i]) => (covers[i] >> bit) & 1n).sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    for (const [i] of rows) into(open & ~covers[i], [...chosen, i]);
  };
  into(covers.reduce((all2, mask) => all2 | mask, 0n), []);
  return best;
}

/** A circle that was written stays while it is possible. */
const stillHolds = (table, circle) => isObject(circle?.with) && Object.entries(circle.with).every(([k, v]) => table.values[k]?.includes(v)) && table.completes(circle.with);
const numberOf = (id) => Number(/^C(\d+)$/.exec(String(id))?.[1] ?? 0);

/**
 * The circles for this table. `kept` stay as they are and count for what they hold.
 * Returns {circles, left: [{what, why}], wanted: how many values and pairs, met: how many of them a circle holds, whole: how many whole rows there are}.
 */
export function choose(input, kept = []) {
  const table = tableOf(input), every = wanted(table);
  const possible = every.filter((item) => table.completes(item));
  const left = every.filter((item) => !table.completes(item)).map((what) => ({ what, why: table.lines.find((l) => holds(what, l.part))?.why ?? 'no circle can hold it, by what stands in "never"' }));
  const stay = kept.filter((c) => stillHolds(table, c));
  const items = possible.filter((item) => !stay.some((c) => holds(c.with, item)));
  const least = atLeast(items);
  let best = items.length ? null : [];
  for (let t = 0; items.length && t < TRIES && !(best && best.length <= least); t += 1) {
    const rows = greedy(table, items, chance(t + 1), t === 0);
    if (!best || rows.length < best.length) best = rows;
  }
  if (best.length > least) best = exact(table, items, best, least);
  const written = (row) => table.names.map((n) => row[n]).join('\0');
  let next = Math.max(0, ...kept.map((c) => numberOf(c.id)));
  const fresh = best.map((row) => Object.fromEntries(table.names.map((n) => [n, row[n]]))).sort((a, b) => byCode(written(a), written(b))).map((row) => ({ id: `C${next += 1}`, with: row, expected: '' }));
  const whole = table.names.reduce((rows, name) => (rows.length > 20_000 ? rows : rows.flatMap((row) => table.values[name].map((v) => ({ ...row, [name]: v })).filter(table.allowed))), [{}]);
  return { circles: [...stay, ...fresh], left, wanted: every.length, met: possible.length, whole: whole.length > 20_000 ? null : whole.length };
}

// ---- circles.json of a run

export const circlesFile = (run) => path.join(run, 'circles.json');
/** What stands in circles.json, or null where the run has none. */
export function circlesOf(run) {
  const data = readJson(circlesFile(run), null);
  if (data !== null && !isObject(data)) throw new Problem(`${circlesFile(run)} holds one object. Nothing was changed.`);
  return data;
}

const FORM = '{"vary": {"payer": {"says": "Who pays", "values": {"self": "The customer", "fund": "A fund"}, "from": "docs/PAYING.md, line 12"}}, "together": [["payer", "kind"]], "never": [{"payer": "fund", "kind": "walk-in", "why": "…", "from": "…"}]}';
const text = (v) => (typeof v === 'string' ? v.trim() : '');
const NAME = /^[a-z0-9][a-z0-9-]*$/;
export const textMark = (v) => createHash('sha256').update(text(v)).digest('hex');
export const rowsOf = (v) => (Array.isArray(v) ? v.filter(isObject) : []);

/** The file that a "from" names, with whatever line is written after it. */
export function namedFile(root, from) {
  const said = text(from), tries = [said, said.replace(/:\s*\d+(\s*[-–]\s*\d+)?$/, ''), said.replace(/[,;]?\s+(lines?|שורה|שורות)\s*\d+(\s*[-–]\s*\d+)?$/i, ''), said.replace(/,[^,]*$/, '')];
  return tries.map(text).find((name) => {
    try {
      return name && statSync(path.resolve(root, name)).isFile();
    } catch {
      return false;
    }
  }) ?? null;
}

/** Everything that is wrong in the table, each with what to write. */
export function problemsOfTable(root, data) {
  const out = [], say = (ok, words) => { if (!ok) out.push(words); return Boolean(ok); };
  const from = (row, at) => say(namedFile(root, row.from), `${at}.from: ${text(row.from) || 'is not written'}: the file of the project, and the line, that this was read from. No such file is there`);
  if (!say(isObject(data.vary) && Object.keys(data.vary).length, `vary: what changes between one circle and another. ${FORM}`)) return out;
  const values = {};
  for (const [name, row] of Object.entries(data.vary)) {
    const at = `vary.${name}`;
    say(NAME.test(name) && !NOT_A_VALUE.has(name), `${at}: a short name in small letters, digits and -, and not why or from`);
    if (!say(isObject(row), `${at}: {"says", "values", "from"}`)) continue;
    say(text(row.says), `${at}.says: is not written`);
    const all = isObject(row.values) ? Object.entries(row.values) : [];
    if (say(all.length && all.every(([key, says]) => NAME.test(key) && text(says)), `${at}.values: {"self": "The customer"}, one at least`)) values[name] = all.map(([key]) => key);
    from(row, at);
  }
  const together = data.together ?? [];
  if (say(Array.isArray(together), 'together: a list of pairs, [["payer", "kind"]]')) together.forEach((pair, i) => say(Array.isArray(pair) && pair.length === 2 && pair[0] !== pair[1] && pair.every((n) => Object.hasOwn(data.vary, n)), `together[${i}]: two different names out of vary: ${Object.keys(data.vary).join(', ')}`));
  const never = data.never ?? [];
  if (say(Array.isArray(never) && never.every(isObject), 'never: a list of {"payer": "fund", "kind": "walk-in", "why", "from"}')) never.forEach((line, i) => {
    const at = `never[${i}]`, part = Object.entries(barred(line));
    say(part.length, `${at}: which values cannot be together`);
    for (const [name, v] of part) say(values[name]?.includes(v) || (Object.hasOwn(data.vary, name) && !values[name]), `${at}.${name}: ${v} is not a value of vary.${name}`);
    say(text(line.why), `${at}.why: is not written`);
    from(line, at);
  });
  return out;
}

/** What the choice depends on: the names, the pairs and what may not be. Words and places may change without a new choice. */
const markOfTable = ({ vary, together = [], never = [] }) => textMark(JSON.stringify([
  sorted(vary).map((n) => [n, sorted(vary[n].values)]),
  [...new Set(together.map((p) => [...p].sort(byCode).join()))].sort(byCode),
  never.map((line) => keyOf(barred(line))).sort(byCode),
]));

/** The circles of the file as they should stand now; the same object when nothing is to be written. */
function chosen(data) {
  const before = rowsOf(data.circles), mark = markOfTable(data);
  const kept = data.chosen === mark ? before : before.filter((c) => text(c.expected));
  const said = choose(data, kept);
  // copies: what was read stays as it was read, so that it is seen whether anything changed
  return { ...data, circles: said.circles.map((c) => ({ ...c })), chosen: mark };
}

// ---- how far each has come

/** The hour at which the first job of a circle began, by the records of those who play it; null where none is known. */
export function firstJob(run, data, id) {
  const members = new Set(rowsOf(data.scenarios).filter((s) => s.circle === id).map((s) => String(seatOf(String(s.id))).toLowerCase()));
  return earliest(recordsOf(run).filter((r) => members.has(r.member)));
}
const earliest = (records) => {
  const hours = records.flatMap((r) => rowsOf(r.jobs)).map((j) => Date.parse(j.startedAt)).filter(Number.isFinite);
  return hours.length ? Math.min(...hours) : null;
};

/** From when what is expected of a circle may not change: its members' first job, or anybody's where audit.json names none of them. */
const lockedSince = (run, data, id) => (rowsOf(data.scenarios).some((s) => s.circle === id) ? firstJob(run, data, id) : earliest(recordsOf(run)));

/**
 * What is expected is written before anybody plays and stays. A first one that comes late is written with its true hour, marked late.
 * After that the same words alone may be given: they put back what was changed by hand, or say that they came late. No hour is changed.
 */
function writeExpected(run, circle, words) {
  const began = lockedSince(run, auditOf(run), circle.id), written = Boolean(circle.mark);
  if (!written || began === null) {
    delete circle.late;
    Object.assign(circle, { expected: text(words), at: clock().iso, mark: textMark(words), ...(began === null ? {} : { late: true }) });
    return;
  }
  const same = textMark(words) === circle.mark, restores = same && circle.mark !== textMark(circle.expected), unsaid = same && !circle.late && Date.parse(circle.at) > began;
  if (!restores && !unsaid) throw new Problem(`circles: what is expected of ${circle.id} is written, and people have begun to play: it is not changed, and the old words stay: what came out otherwise is a finding`);
  if (restores) circle.expected = text(words);
  if (unsaid) circle.late = true;
}

function reached(run, data, id) {
  const ended = rowsOf(data.circles).find((c) => c.id === id)?.ended;
  if (['whole', 'held', 'stopped'].includes(ended)) return ended === 'whole' ? 'through' : ended;
  return firstJob(run, data, id) === null ? 'not begun' : 'begun';
}

// ---- the command

/** Circles of one run that are many ask a person first. */
const MANY_CIRCLES = 12;

export function circlesCommand(root, run, { expect, words } = {}) {
  if (expect === undefined && words !== undefined) throw new Problem('circles: what is expected is written with --expect C1 "…"');
  if (expect !== undefined && !text(words)) throw new Problem(`circles: what is expected of ${expect}: circles RUN --expect ${expect} "which papers, in which state it ends, who hears of it, by which rule"`);
  return alone(path.dirname(path.dirname(run)), () => {
    let before = circlesOf(run), taken = [];
    if (!before) {
      const last = tableBefore(run);
      if (!last) throw new Problem(`${circlesFile(run)} is not there. Write what changes between one circle and another: ${FORM}`);
      // it stands in this run before it is looked at, so that what no longer holds is mended here
      before = last.table;
      writeJson(circlesFile(run), before);
      taken = [`There was no circles.json here: vary, together and never are those of run ${last.run}, and nothing that was expected or played there. Whoever leads, look whether it still holds.`];
    }
    const wrong = problemsOfTable(root, before);
    if (wrong.length) throw new Problem([...taken, `${wrong.length} to mend in ${circlesFile(run)}:`, ...wrong.map((w) => `  ${w}`)].join('\n'));
    const table = chosen(before);
    if (expect !== undefined) {
      const circle = table.circles.find((c) => c.id === expect);
      if (!circle) throw new Problem(`circles: ${expect} is none of them: ${table.circles.map((c) => c.id).join(', ')}`);
      writeExpected(run, circle, words);
    }
    if (JSON.stringify(table) !== JSON.stringify(before)) writeJson(circlesFile(run), table);
    return [...taken, circlesInWords(run, table, auditOf(run))].join('\n');
  });
}

/** What changes and what may not be, out of the last run before this one that wrote it: {run, table}, or null. */
function tableBefore(run) {
  const runs = runsOf(path.dirname(path.dirname(run))), here = runs.findIndex((r) => r.run === path.basename(run));
  for (const r of runs.slice(0, Math.max(0, here)).reverse()) {
    const { vary, together, never } = circlesKept(r.folder);
    if (isObject(vary)) return { run: r.run, table: { vary, ...(together ? { together } : {}), ...(never ? { never } : {}) } };
  }
  return null;
}

function circlesInWords(run, table, data) {
  const said = choose(table), n = table.circles.length;
  const gone = rowsOf(table.circles).filter((c) => !stillHolds(tableOf(table), c)).map((c) => c.id);
  return [
    `${n} circle${n === 1 ? '' : 's'} (${circlesFile(run)}). They hold ${said.met} of the ${said.wanted} values and pairs that are wanted; every combination that can be would be ${said.whole ?? 'more than 20,000'} circles.`,
    ...table.circles.map((c) => `${c.id}  ${circleWith(table, c)}   expected ${!text(c.expected) ? 'NOT written' : c.late ? 'written LATE, after people had begun' : 'written'}; ${reached(run, data, c.id)}`),
    ...(said.left.length ? ['no circle:', ...said.left.map((l) => `  ${inOrder(table, l.what).map((k) => `${k}=${l.what[k]}`).join(' + ')}: ${l.why}`)] : []),
    ...(gone.length ? [`no longer possible by the table, and kept because something is expected of them: ${gone.join(', ')}`] : []),
    ...(n > MANY_CIRCLES ? [`That is more than ${MANY_CIRCLES}; the values alone need ${choose({ ...table, together: [] }).circles.length}. Say it to whoever runs the check, with the other question of the beginning, and recommend the number for the values alone.`] : []),
    ...(table.circles.some((c) => !text(c.expected)) ? ['Write what is expected of each before anybody plays: circles RUN --expect C1 "which papers, in which state it ends, who hears of it, by which rule (the document, the line)"'] : []),
  ].join('\n');
}
