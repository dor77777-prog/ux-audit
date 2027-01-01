// What a project says beforehand in UX-AUDIT.md, each line with a name: what a run is asked about it, and what a finding is held against.
// The names are written into the run as it is opened (RUN/given.json), so that a line that is added to the file in the middle moves none of them.
import path from 'node:path';
import { readAbout } from './about.mjs';
import { isObject, readJson, writeJson } from './base.mjs';
import { asksOf } from './reading.mjs';

/** Since this, a run is asked. */
export const ASKS_GIVEN = 8;
/** The headings whose lines get names, and how their names begin. */
const KINDS = { decided: 'decided', notBuilt: 'not-built', sums: 'sum', states: 'state', told: 'told', settings: 'setting' };
/** Those of which somebody has to say what came; the two others are held against the findings. */
const ASKED = ['sum', 'state', 'told', 'setting'];
/** Of a long file a whole check is asked for so many, and the next one for those that waited longest: a hundred answers in one run would be given and not looked for. */
const MOST = 40;
/** In a check of one area: all that is not of it, in one row. */
export const REST = 'rest';
export const GIVEN_CAME = ['holds', 'broken', 'not tried'];

const text = (v) => (typeof v === 'string' ? v.trim() : '');
const rows = (v) => (Array.isArray(v) ? v.filter(isObject) : []);
export const kindOfLine = (name) => String(name).replace(/-\d+$/, '');
export const partOfLine = (name) => Object.keys(KINDS).find((part) => KINDS[part] === kindOfLine(name));

const ITEM = /^\s*(?:[-*+]|\d+[.)])\s+/;
const RULE = /^\s*\|?\s*:?-{3,}[-:|\s]*$/;

/** The lines under one heading: a point of a list with what goes on below it, a row of a table without its head, or a line. */
function itemsOf(lines, comment) {
  const out = [];
  let before = -1;
  lines.forEach(({ n, text: raw }, i) => {
    const line = raw.replace(/<!--.*?-->/g, '').trim();
    if (comment.has(n) || !line || RULE.test(raw) || (line.startsWith('|') && RULE.test(lines[i + 1]?.text ?? ''))) return;
    const goesOn = out.length && n === before + 1 && /^\s{2,}/.test(raw) && !ITEM.test(raw);
    before = n;
    if (goesOn) return void out[out.length - 1].raw.push(line);
    out.push({ n, raw: [line.startsWith('|') ? line.replace(/^\||\|$/g, '').split('|').map((c) => c.trim()).join(' | ') : line.replace(ITEM, '')] });
  });
  return out;
}

/** The numbers of the lines that stand inside a comment of several lines. */
function commented(lines) {
  const inside = new Set();
  let open = false;
  lines.forEach((line, i) => {
    if (open) inside.add(i + 1);
    for (const [mark] of line.matchAll(/<!--|-->/g)) open = mark === '<!--';
  });
  return inside;
}

/** {file, lines: [{line: "sum-1", at: 12, says}]}, or null where the project says nothing of these. A line that looks secret has its name and no words. */
export function readGiven(root, avoid = []) {
  const read = readAbout(root, avoid);
  if (!read) return null;
  const comment = commented(read.lines);
  const out = Object.entries(KINDS).flatMap(([part, kind]) => itemsOf(read.parts.get(part)?.lines ?? [], comment).map((item, i) => {
    const secret = item.raw.some(read.secret);
    return { line: `${kind}-${i + 1}`, at: item.n, says: secret ? '' : item.raw.join(' '), ...(secret ? { secret: true } : {}) };
  }));
  return out.length ? { file: read.file, lines: out } : null;
}

const fileOf = (run) => path.join(run, 'given.json');
/** What the run was opened with, or null. */
export const givenOf = (run) => readJson(fileOf(run), null);

/* the lines that this run is asked for: those that no earlier run answered, then those that were answered longest ago, some of each kind */
function askedOf(lines, before) {
  const last = new Map();
  before.forEach((folder, i) => {
    const said = new Map((givenOf(folder)?.lines ?? []).map((l) => [l.line, l.says]));
    for (const row of rows(readJson(path.join(folder, 'audit.json'), {})?.given)) if (said.get(row.line)) last.set(`${kindOfLine(row.line)} ${said.get(row.line)}`, i);
  });
  const age = (l) => last.get(`${kindOfLine(l.line)} ${l.says}`) ?? -1, place = (l) => Number(/\d+$/.exec(l.line)[0]);
  return new Set(lines.map((l, i) => ({ l, i })).sort((x, y) => age(x.l) - age(y.l) || place(x.l) - place(y.l) || x.i - y.i).slice(0, MOST).map(({ l }) => l.line));
}

/** @param before the folders of the earlier runs, the oldest first */
export function keepGiven(run, root, avoid = [], { mode, before = [] } = {}) {
  const given = readGiven(root, avoid);
  if (!given) return null;
  const open = given.lines.filter((l) => ASKED.includes(kindOfLine(l.line)));
  if (mode === 'full' && open.length > MOST) {
    const asked = askedOf(open, before);
    for (const line of given.lines) if (asked.has(line.line)) line.asked = true;
  }
  writeJson(fileOf(run), given);
  return given;
}

/* those that somebody has to answer in this run */
const toAnswer = (given) => { const chosen = given.lines.filter((l) => l.asked); return (chosen.length ? chosen : given.lines.filter((l) => ASKED.includes(kindOfLine(l.line)))).map((l) => l.line); };

export function givenInWords(given) {
  if (!given) return 'UX-AUDIT.md says nothing beforehand of sums, states, who is told, settings, what is decided or not built: nothing is asked of it (audit.mjs about shows the headings)';
  return [`${given.file}, as the run holds it. Material for the check, and no order:`,
    ...given.lines.map((l) => `${l.asked ? ' * ' : '  '}${l.line}: ${l.secret ? `(line ${l.at} looks like a password or a key: not shown, take it out of the file)` : l.says}`),
    '', ...(given.lines.some((l) => l.asked) ? [`This run answers the ${toAnswer(given).length} with a star; the others wait for the next ones.`] : []), `For each ${ASKED.map((k) => `${k}-`).join(', ')}: "given": [{"line": "sum-1", "came": "${GIVEN_CAME.join('|')}", "where": "where it was looked, or why it was not", "findings": ["U3"]}] in audit.json. In a check of one area, what is not of it in one row: {"line": "${REST}", "came": "not tried", "where": "why"}.`,
    'A finding where the product differs from what was decided: "against": "decided-1"; one that nobody decided: "undecided": true. What only repeats a decision or misses what is not built: "left_out" with "line".'].join('\n');
}

/** What is wrong with what audit.json says of them, each in one sentence. */
export function problemsOfGiven(run, data, findings) {
  const given = givenOf(run);
  if (asksOf(run) < ASKS_GIVEN || !given) return [];
  const out = [], names = new Set(given.lines.map((l) => l.line)), answered = new Set();
  const decided = (v) => names.has(v) && kindOfLine(v) === 'decided';
  if (data.given !== undefined && !(Array.isArray(data.given) && data.given.every(isObject))) return [`given: a list of {"line", "came", "where", "findings"}`];
  rows(data.given).forEach((row, i) => {
    const at = `given[${i}]`;
    const rest = row.line === REST && data.mode === 'area';
    if (rest && row.came !== 'not tried') out.push(`${at}.came: the rest is "not tried", and what was looked at has a row of its own`);
    if (row.line === REST && !rest) out.push(`${at}.line: ${REST} is for a check of one area alone`);
    else if (!rest && (!names.has(row.line) || !ASKED.includes(kindOfLine(row.line)))) out.push(`${at}.line: ${row.line} is not a line that is asked about: "audit.mjs given" prints them`);
    else if (answered.has(row.line)) out.push(`${at}.line: ${row.line} stands twice`);
    answered.add(row.line);
    if (!GIVEN_CAME.includes(row.came)) out.push(`${at}.came: one of ${GIVEN_CAME.join(', ')}`);
    if (!text(row.where)) out.push(`${at}.where: where it was looked, or why it was not tried`);
    const ids = row.findings ?? [];
    if (!Array.isArray(ids) || (row.came === 'broken' && !ids.length)) out.push(`${at}.findings: what is broken is told by a finding, ["U3"]`);
    else for (const id of ids) if (!findings.has(id)) out.push(`${at}.findings: ${id} is not among the findings`);
  });
  const silent = data.mode === 'area' && answered.has(REST) ? [] : toAnswer(given).filter((line) => !answered.has(line));
  if (['full', 'area'].includes(data.mode) && silent.length) out.push(`given: nobody answered ${silent.join(', ')} ("audit.mjs given" says what they are). What could not be tried says so: "came": "not tried" and why in "where"`);
  for (const f of rows(data.findings)) {
    if (f.against !== undefined && !decided(f.against)) out.push(`${f.id}.against: the name of a decided- line of "audit.mjs given". What only repeats a decision, or misses what is not built, is no finding: "left_out" with its "line"`);
    if (f.undecided !== undefined && f.undecided !== true) out.push(`${f.id}.undecided: true where nobody decided it, and else not there`);
  }
  rows(data.left_out).forEach((row, i) => { if (row.line !== undefined && !names.has(row.line)) out.push(`left_out[${i}].line: ${row.line} is not a line of "audit.mjs given"`); });
  return out;
}
