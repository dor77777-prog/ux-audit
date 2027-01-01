// The report beside what was written down: how often a thing came back, by the files of those who tried it, and the sheet for somebody who did not write the report and reads it line by line.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { isObject, readJson } from './base.mjs';
import { casesOf } from './cases.mjs';
import { claimsOf } from './claims.mjs';
import { stepsOf } from './order.mjs';
import { STORY } from './story-words.mjs';

/** What a run is asked for, kept in its run.json: one that was opened before a thing was asked for is not refused for the lack of it.
 * 2: read by somebody who did not write it. 3: one order over every finding, pictures that were held, what a sweeper left, the work of a month, what was not real.
 * 4: why what stands after the first ten steps can wait.
 * 5: a list against what belongs in it, two things together, and against what a list or a saved thing was held that is called fine; where the map has papers or the run has a circles.json: the circles, what was expected of each, the papers, and why the rest was not carried to its end.
 * 6: what can be done on the screens and nobody did, where the hands kept it (RUN/acts).
 * 7: each case of a finding that joins several notes.
 * 8: a record followed over several days and roles, with an account of what is owed in it; what the project said beforehand (RUN/given.json); the facts by which a finding is mended, right in part, one cause in one finding.
 * 9: the parts of the map dealt by "share" among those who go over the screens, and a row for each. */
export const ASKS = 9;
export const asksOf = (run) => readJson(path.join(run, 'run.json'), {}).asks ?? 1;

/** What was written by those who hold the report against something, and not by those who saw the product. */
const HOLD = /^(?:pictures|reading)(?:-[a-z0-9]+)?$/;

const text = (v) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : '');
const rows = (v) => (Array.isArray(v) ? v.filter(isObject) : []);
const names = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);

/** The files of results/ that can be read, by their names. */
function filesOf(run) {
  const folder = path.join(run, 'results');
  return new Map((existsSync(folder) ? readdirSync(folder).filter((f) => f.endsWith('.json')).sort() : []).map((f) => [f.slice(0, -'.json'.length), readJson(path.join(folder, f), null)]).filter(([, data]) => isObject(data)));
}

/** "2/2 (two records)" as [2, 2]. */
const countOf = (again) => { const at = /^\s*(\d+)\s*\/\s*(\d+)/.exec(String(again ?? '')); return at && Number(at[2]) ? [Number(at[1]), Number(at[2])] : null; };

/**
 * Who tried it again, and how often it came back: note => [{by, hand: "checker"|"round", came, of, what}].
 * A checker says in "of" which notes a claim of theirs is; whoever goes over the screens tries their own claims again.
 */
export function triedOf(run) {
  const out = new Map(), put = (note, row) => out.set(note, [...(out.get(note) ?? []), row]);
  for (const [by, data] of filesOf(run)) {
    const hand = by.startsWith('check') ? 'checker' : by.startsWith('sweep') ? 'round' : '';
    for (const claim of hand ? rows(data.claims) : []) {
      const count = countOf(claim.again);
      if (!count) continue;
      const row = { by, id: `${by}:${claim.id}`, hand, came: count[0], of: count[1], what: text(claim.what), holds: text(claim.holds), notSo: text(claim.not_so) };
      for (const note of hand === 'round' ? [row.id] : names(claim.of)) put(note, row);
    }
  }
  return out;
}

/** Of one finding: every row once, whatever number of its notes it is about. */
export const triedIn = (finding, tried) => [...new Set(names(finding.from).flatMap((note) => tried.get(note) ?? []))];

/** {checker: [2, 2], round: [3, 3]}: how many times of how many, by whose hands. */
export function sumOf(tried) {
  const out = {};
  for (const r of tried) out[r.hand] = [(out[r.hand]?.[0] ?? 0) + r.came, (out[r.hand]?.[1] ?? 0) + r.of];
  return out;
}

/** The sum in the words of a reader: "With a checker who did not play: 2 of 2". Empty when nobody's file says it. */
export const againIn = (finding, tried, say) => Object.entries(sumOf(triedIn(finding, tried))).map(([hand, [n, of]]) => say(`report.again_${hand}`, { n, of })).join('. ');

/** Every string that stands in it. */
const strings = (v) => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(strings) : isObject(v) ? Object.values(v).flatMap(strings) : []);
/** Letters and digits alone: whoever copies a sentence changes its marks. */
const bare = (v) => text(v).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** The sentence itself, without the place that stands before it in the sheet. */
const quoted = (row) => { const line = text(row.line).replace(/^- /, ''), at = `${text(row.at)}:`; return bare(at.length > 1 && line.startsWith(at) ? line.slice(at.length) : line); };

const SHEET = /^reading(?:-\d+)?\.md$/;
const sheetsOf = (run) => (existsSync(run) ? readdirSync(run).filter((f) => SHEET.test(f)).sort() : []);
/** Where the next sheet goes: the one that somebody read stays, because what they quote stands in it. */
export const nextSheet = (run) => { const n = sheetsOf(run).length; return path.join(run, n ? `reading-${n + 1}.md` : 'reading.md'); };

/** What was held against the report, or null when nobody read it. A long one is read by two, a half each. */
function readingIn(files) {
  const halves = [...files].filter(([name]) => /^reading(?:-[a-z0-9]+)?$/.test(name)).map(([, data]) => data), both = (field) => halves.flatMap((h) => rows(h[field]));
  return halves.length ? { lines: both('lines'), passes_by: both('passes_by'), thin: both('thin'), notes: Object.assign({}, ...halves.map((h) => (isObject(h.notes) ? h.notes : {}))) } : null;
}

/** What whoever read it held against the report, each with the name under which it is answered. */
const heldIn = (reading) => [...reading.lines.map((r) => r.at), ...reading.passes_by.map((r) => r.note), ...reading.thin.map((r) => r.note)];
/** {held: 9, stayed: 2} of a run that was read, or null. */
export function readOf(run, data) {
  const reading = readingIn(filesOf(run)), held = reading ? heldIn(reading) : [];
  return reading ? { held: held.length, stayed: held.filter((key) => text(data.answered?.[key])).length } : null;
}

/** Of a note that was joined to others: the mend makes it go away; it stays and the finding tells of it; neither; or another finding tells of it. */
const WORDS = /^(?:gone|told|lost|U\d+)$/;

/** What does not hold when the report is laid beside its sources, each with what to do. */
export function unreadOf(run, data) {
  const out = [], files = filesOf(run), others = [...files.keys()].some((f) => !HOLD.test(f));
  if (asksOf(run) < 2 || !others) return out;
  const answered = isObject(data.answered) ? data.answered : {}, stays = (key) => Boolean(text(answered[key])), or = (key, why = 'why it stays') => `, or "answered": {"${key}": "${why}"}`;
  const tried = triedOf(run), findings = rows(data.findings), left = rows(data.left_out);
  for (const f of findings) {
    const checked = f.state === 'fixed' ? [] : triedIn(f, tried).filter((r) => r.hand === 'checker'), against = (r) => !r.came || (r.what && r.what !== 'product') || r.holds === 'no';
    if (checked.length && checked.every(against) && !stays(f.id)) out.push(`${f.id}: ${checked.map((r) => `${r.by} says ${r.came}/${r.of}, ${r.what}`).join('; ')}, and it stands as a finding. It goes into left_out${or(f.id)}`);
  }
  for (const s of rows(data.scenarios)) {
    const own = files.get(s.id), came = s.brought?.came, key = `scenarios.${s.id}.brought.came`;
    if (own && ['mended', 'caught'].includes(came) && !rows(own.not_so).length && !stays(key)) out.push(`${key}: "${came}", and their own not_so in results/${s.id}.json is empty: nothing says that they noticed. "through" it went in, "stopped" it stopped them, "unused" it never came up${or(key, 'where it is written')}`);
  }
  const reading = readingIn(files);
  if (!reading) return findings.length && !text(data.reading_not) ? [...out, 'results/reading.json is not there: somebody who did not write this report, an agent ux-reader, holds it against what was written down. "audit.mjs sheet" makes what they read. No agents here: "reading_not": "why"'] : out;
  const now = layOut(run, data).lines, all = strings({ ...data, answered: undefined }).map(bare), read = sheetsOf(run).map((f) => bare(readFileSync(path.join(run, f), 'utf8'))), noted = new Set(claimsOf(run).claims.map((c) => c.id));
  // a word alone ("mended") stands in many places: it is looked for in its own
  const stands = (l, line) => bare(now.get(l.at)).includes(line) || (line.split(' ').length > 2 && all.some((s) => s.includes(line)));
  reading.lines.forEach((l, i) => {
    const line = quoted(l);
    if (stays(l.at)) return;
    if (!line || (read.length && !read.some((s) => s.includes(line)))) out.push(`results/reading.json: lines[${i}] (${text(l.at)}) stands in no reading.md: "line" is the sentence word for word, or nobody can see whether it was mended${or(l.at)}`);
    else if (stands(l, line)) out.push(`${l.at}: "${text(l.line)}" is not what was written down: ${text(l.is)}. Say what is so${or(l.at)}`);
  });
  for (const [field, of] of [['passes_by', reading.passes_by], ['thin', reading.thin]]) for (const p of of) if (!noted.has(p.note)) out.push(`results/reading.json: ${field} names ${text(p.note) || 'no note'}, and "audit.mjs claims --all" does not know it`);
  // a note that was joined to others is where things are lost: each has one word, and nobody passes it in silence
  const joined = [...new Set(findings.flatMap((f) => (names(f.from).length > 1 ? names(f.from) : [])))], silent = joined.filter((id) => !(id in reading.notes)), odd = Object.entries(reading.notes).filter(([, word]) => !WORDS.test(word));
  if (silent.length * 10 > joined.length) out.push(`results/reading.json: no word in "notes" of ${silent.length} of the ${joined.length} notes that were joined to others: ${silent.slice(0, 12).join(', ')}${silent.length > 12 ? ' …' : ''}. Whoever read it goes on with them: "gone", "told", "lost", or the finding that tells of it`);
  if (odd.length) out.push(`results/reading.json: notes: ${odd.map(([id, word]) => `${id} is "${word}"`).join(', ')}, and the words are "gone", "told", "lost", or the finding that tells of it ("U7")`);
  for (const [id, word] of Object.entries(reading.notes)) if (word === 'lost' && !reading.passes_by.some((p) => p.note === id)) out.push(`results/reading.json: ${id} is "lost", and no row of passes_by says what is lost`);
  for (const p of reading.passes_by) {
    if (findings.some((f) => f.id === p.finding && names(f.from).includes(p.note)) && !stays(p.note)) out.push(`${p.finding}: its mend passes ${p.note} by, and it is lost there: ${text(p.lost)}. A finding of its own, another whose mend closes it, or left_out with the reason${or(p.note)}`);
  }
  for (const h of reading.thin) {
    const row = left.find((l) => names(l.claims).includes(h.note)), line = quoted(h);
    if (row && (!line || bare(row.why).includes(line)) && !stays(h.note)) out.push(`left_out: the reason for ${h.note} does not answer it: ${text(h.is)}. Say it better, or make a finding of it${or(h.note)}`);
  }
  return out;
}

/** The account of a story as the tool prints it. A name that is no story of the run is for "check" to say. */
function accountOf(run, id) {
  try { return STORY.show(run, [id]).split('\n').map((l) => `    ${l}`.trimEnd()); } catch { return []; }
}

/** The report laid beside its sources: {text, lines}, the lines of the report by their places. Nothing of the sources is cut. */
function layOut(run, data) {
  const files = filesOf(run), said = new Map(claimsOf(run).claims.map((c) => [c.id, c.says])), tried = triedOf(run), out = [], lines = new Map();
  const line = (at, value) => { if (text(value)) { out.push(`- ${at}: ${text(value)}`); lines.set(at, text(value)); } };
  const whole = (at, row, fields) => fields.forEach((f) => line(at ? `${at}.${f}` : f, row?.[f]));
  const note = (id) => `  - ${id}: ${said.get(id) ?? 'is written nowhere'}`;
  const all = (item, but = []) => (isObject(item) ? Object.entries(item).filter(([k, v]) => text(v) && !['picture', ...but].includes(k)).map(([k, v]) => `${k}: ${text(v)}`).join(' · ') : text(item));
  out.push('# The report beside what was written down', '', 'Whatever begins with a place (`conclusions[0].says`) is a line of the report. Everything else was written by those who played, tried or read.', '', '## The people, each by their own file', '');
  for (const s of rows(data.scenarios)) {
    const own = files.get(s.id) ?? {};
    out.push(`### ${s.id}: ${text(s.persona)}`);
    whole(`scenarios.${s.id}`, s, ['goal', 'status', 'observed']);
    if (isObject(s.brought)) whole(`scenarios.${s.id}.brought`, s.brought, ['what', 'came', 'why']);
    out.push('  In their own file:');
    for (const j of rows(own.jobs)) out.push(`  - job ${text(j.job)}: ${text(j.end)}. ${text(j.told)}`);
    for (const field of ['stops', 'words', 'not_for_me', 'not_so', 'slips', 'keep']) for (const [i, x] of (Array.isArray(own[field]) ? own[field] : []).entries()) out.push(`  - ${field} ${i + 1}: ${all(x)}`);
    if (isObject(own.after)) out.push(`  - after: ${Object.entries(own.after).filter(([, v]) => v !== '' && [].concat(v).length).map(([k, v]) => `${k}: ${[].concat(v).map((x) => text(String(x))).join(' · ')}`).join(' | ')}`);
    out.push('');
  }
  const swept = [...files].flatMap(([by, own]) => (by.startsWith('sweep') ? rows(own.round).map((r) => `- ${by}, ${text(r.screen)} (${text(r.role)}): ${Object.entries(isObject(r.tried) ? r.tried : {}).map(([act, came]) => `${act}: ${[].concat(came).map(String).join(', ')}`).join('; ')}`) : []));
  if (swept.length) out.push('## The fixed round, what was tried on each screen and what came of it ("ok", or the claims of that file)', '', ...swept, '');
  out.push('## What the report says of them, and of the whole', '');
  whole('', data, ['summary']);
  for (const [field, of] of [['conclusions', ['title', 'says']], ['proposals', ['title', 'gives', 'how', 'first_step']], ['decisions', ['question', 'recommend', 'why', 'otherwise']], ['real', ['try', 'watch']]]) {
    rows(data[field]).forEach((row, i) => { whole(`${field}[${i}]`, row, of); if (names(row.findings).length) out.push(`  (stands on ${row.findings.join(', ')})`); });
  }
  for (const side of ['agree', 'split']) rows(data.group?.[side]).forEach((g, i) => { line(`group.${side}[${i}].says`, g.says); out.push(`  (said of ${names(g.who).join(', ')})`); });
  (Array.isArray(data.keep) ? data.keep : []).forEach((k, i) => line(`keep[${i}]`, k?.says ?? k));
  rows(data.handoffs).forEach((h, i) => { whole(`handoffs[${i}]`, h, ['what', 'sees', 'back', 'why']); out.push(`  (${text(h.from)} to ${text(h.to)}${names(h.between).length ? `, ${h.between.join(' to ')}` : ''}: ${text(h.result)}${names(h.findings).length ? `, ${h.findings.join(', ')}` : ''})`); });
  rows(data.stories).forEach((s, i) => { whole(`stories[${i}]`, s, ['came']); out.push(...accountOf(run, s.id)); });
  stepsOf(data).forEach((s, i) => { whole(`next.order[${i}]`, s, ['title', 'why']); out.push(`  (this one mend is said to settle ${s.findings.join(', ')})`); });
  if (text(data.next?.until)) line('next.until', data.next.until);
  for (const when of ['now', 'decide', 'later']) names(data.next?.[when]).forEach((x, i) => line(`next.${when}[${i}]`, x));
  rows(data.calendar).forEach((l, i) => { whole(`calendar[${i}]`, l, ['what', 'not', 'moved']); out.push(names(l.played).length ? `  (every ${text(l.every)}, said to be played in ${l.played.join(', ')})` : `  (every ${text(l.every)}, not played)`); });
  for (const field of ['pretended', 'boundaries', 'lessons']) names(data[field]).forEach((x, i) => line(`${field}[${i}]`, x));
  out.push('', '## Each finding, and the notes that were joined into it', '');
  const checks = new Map([...files].flatMap(([by, own]) => (by.startsWith('check') ? rows(own.claims).map((c) => [`${by}:${c.id}`, c]) : [])));
  for (const f of rows(data.findings)) {
    out.push(`### ${f.id} · ${text(f.priority)} · ${text(f.title)}`);
    whole(f.id, f, ['where', 'before', 'happened', 'expected', 'rule', 'kept', 'harm', 'not_so', 'impact', 'fix', 'stays', 'elsewhere', 'repeated']);
    casesOf(f).forEach((c, i) => { line(`${f.id}.cases[${i}].says`, c.says); out.push(`  (made of ${names(c.of).join(', ')})`); });
    if (isObject(f.risk)) whole(`${f.id}.risk`, f.risk, ['touches', 'worse', 'so']);
    for (const r of triedIn(f, tried)) out.push(`  - tried again, ${r.id} ${r.came}/${r.of} ${r.what}`.trimEnd() + (checks.has(r.id) ? `: ${all(checks.get(r.id), ['id', 'again', 'what'])}` : ''));
    out.push(...names(f.from).map(note), '');
  }
  const mine = new Set(rows(data.findings).flatMap((f) => triedIn(f, tried).map((r) => r.id))), rest = [...checks].filter(([id]) => !mine.has(id));
  if (rest.length) out.push('## What a checker tried, and no finding stands on by its name', '', ...rest.map(([id, c]) => `- ${id}: ${all(c, ['id'])}`), '');
  out.push('## What was left out, and why', '');
  rows(data.left_out).forEach((l, i) => { line(`left_out[${i}].why`, l.why); out.push(...names(l.claims).map(note)); });
  return { text: `${out.join('\n')}\n`, lines };
}

/** The sheet for whoever did not write the report and reads it line by line. */
export const sheetOf = (run, data) => layOut(run, data).text;
