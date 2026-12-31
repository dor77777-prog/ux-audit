// What a whole audit.json says of the circles and the papers. Asked only where the map has papers or the run has a circles.json,
// and only of a run that was opened since there were circles.
import { existsSync, lstatSync } from 'node:fs';
import path from 'node:path';
import { clock, isObject } from './base.mjs';
import { circlesFile, circlesOf, firstJob, rowsOf, textMark } from './circles.mjs';
import { hasPapers, mapPapers, problemsOfPapers } from './paperwork.mjs';
import { asksOf } from './reading.mjs';
import { canOf, doneIn } from './use.mjs';

/** Since this, a run is asked for circles and papers. */
export const ASKS_CIRCLES = 5;
export const ENDED = ['whole', 'held', 'stopped'];
export const CARRIED = ['whole', 'begun', 'seen'];
export const NOT_DONE = ['not_built', 'no_screen', 'held', 'outside', 'no_time'];
/** What is not there, or is not the product's: it is not counted as something that could be reached. */
export const UNREACHABLE = ['not_built', 'outside'];

const text = (v) => (typeof v === 'string' ? v.trim() : '');
const played = (data) => rowsOf(data.scenarios).filter((s) => s.status !== 'untested');

/** The papers that somebody carried to their end. */
export const wholePapers = (data) => new Set(played(data).flatMap((s) => (isObject(s.papers) ? Object.entries(s.papers).filter(([, how]) => how === 'whole').map(([id]) => id) : [])));

/** Every deed and paper of the map, and whether somebody brought it to its end. */
export function carried(data, map) {
  const people = doneIn(data).people, whole = wholePapers(data);
  return [...canOf(map).map((c) => ({ ...c, kind: 'deed', done: people.has(c.id) })), ...mapPapers(map).map((p) => ({ ...p, kind: 'paper', done: whole.has(p.id) }))];
}

/** What the person reads of the circles, for the check of hard words. */
export const circleWords = (data) => rowsOf(data.circles).flatMap((c, i) => [
  [`circles[${i}].stopped`, c.stopped], [`circles[${i}].after`, c.after], ...rowsOf(c.stations).map((s, j) => [`circles[${i}].stations[${j}].did`, s.did]),
]);

/** A file of the run that stands for a paper: what the product made, or the picture where it only shows it. */
function fileProblem(run, file) {
  if (!/^(files|shots)\/[^\\]+$/.test(file) || file.split('/').includes('..')) return `${file}: a file of this run, in files/, or a picture in shots/`;
  const is = lstatSync(path.join(run, file), { throwIfNoEntry: false });
  if (!is) return `${file} is missing`;
  return is.isFile() && !is.isSymbolicLink() && is.size ? '' : `${file} is empty, or is no file of this run`;
}

/** `tongue` says whether words stand in another language than the report's. */
export function problemsOfCircles(run, data, map, findings, tongue) {
  if (asksOf(run) < ASKS_CIRCLES || (!hasPapers(map) && !existsSync(circlesFile(run)))) return [];
  const out = [], say = (ok, words) => { if (!ok) out.push(words); return Boolean(ok); };
  const table = circlesOf(run), ids = new Set(rowsOf(table?.circles).map((c) => c.id));
  const all = carried(data, map), papers = new Set(all.filter((x) => x.kind === 'paper').map((x) => x.id));
  const oneOf = (list) => `one of ${list.join(', ')}`;
  const found = (v, at) => say(Array.isArray(v) && v.every((id) => findings.has(id)), `${at}: a list of findings that are there, ${Array.isArray(v) ? `not ${v.filter((id) => !findings.has(id)).join(', ')}` : '["U3"]'}`);
  const okOr = (v, at) => say(v === 'ok' || (Array.isArray(v) && v.length && v.every((id) => findings.has(id))), `${at}: "ok", or the numbers of the findings that came of it, ["U3"]${Array.isArray(v) ? `: ${v.join(', ')}` : ''}`);
  out.push(...problemsOfPapers(map));
  const strange = [
    ...mapPapers(map).filter((p) => tongue(p.says)).map((p) => `map.json ${p.id}`),
    ...Object.entries(isObject(table?.vary) ? table.vary : {}).flatMap(([name, row]) => [row?.says, ...Object.values(isObject(row?.values) ? row.values : {})].some((s) => tongue(text(s))) ? [`circles.json vary.${name}`] : []),
  ];
  say(!strange.length, `what stands in another language than the report, and the page shows it: ${strange.join(', ')}. Say "says" in the language of the report`);
  if (table) say(ids.size, `circles.json: no circle was chosen yet: audit.mjs circles RUN`);

  for (const s of rowsOf(data.scenarios)) {
    if (s.circle !== undefined) say(ids.has(s.circle), `${s.id}.circle: ${s.circle} is not a circle of circles.json${ids.size ? `: ${[...ids].join(', ')}` : ''}`);
    if (s.papers === undefined || !say(isObject(s.papers), `${s.id}.papers: {"calls.report": "whole"}`)) continue;
    for (const [id, how] of Object.entries(s.papers)) {
      say(papers.has(id), `${s.id}.papers: ${id} is not a paper of the map: ${[...papers].join(', ') || 'it has none'}`);
      say(CARRIED.includes(how), `${s.id}.papers.${id}: ${oneOf(CARRIED)}`);
    }
  }

  const rows = data.circles === undefined ? [] : data.circles;
  if (!say(Array.isArray(rows) && rows.every(isObject), 'circles: a list of {"id", "stations", "ended", "stopped", "after", "papers", "as_expected", "findings"}')) return out;
  const not = data.not_done ?? {};
  if (!say(isObject(not), 'not_done: {"calls.cancel": "no_time"}')) return out;
  const seen = new Set(), proofs = new Set(), proofsOf = new Map(), tasks = new Set(rowsOf(data.scenarios).map((s) => s.id));
  rows.forEach((row, i) => {
    const at = `circles[${i}]`;
    say(ids.has(row.id), `${at}.id: ${row.id} is not a circle of circles.json`);
    say(!seen.has(row.id), `${at}.id: ${row.id} stands twice`);
    seen.add(row.id);
    say(Array.isArray(row.stations) && row.stations.every(isObject), `${at}.stations: a list of {"who": "S1", "did": "Opened the call"}`);
    rowsOf(row.stations).forEach((s, j) => {
      say(tasks.has(s.who), `${at}.stations[${j}].who: ${s.who} is not among the scenarios`);
      say(text(s.did), `${at}.stations[${j}].did: is not written`);
    });
    say(ENDED.includes(row.ended), `${at}.ended: ${oneOf(ENDED)}`);
    if (row.ended === 'stopped') say(text(row.stopped), `${at}.stopped: where it stopped, and why`);
    for (const field of ['stopped', 'after']) say(row[field] === undefined || typeof row[field] === 'string', `${at}.${field}: a sentence`);
    okOr(row.as_expected, `${at}.as_expected`);
    found(row.findings ?? [], `${at}.findings`);
    if (!say(Array.isArray(row.papers ?? []) && (row.papers ?? []).every(isObject), `${at}.papers: a list of {"paper", "file", "looked"}`)) return;
    (row.papers ?? []).forEach((p, j) => {
      const here = `${at}.papers[${j}]`;
      say(papers.has(p.paper), `${here}.paper: ${p.paper} is not a paper of the map`);
      const wrong = p.file === undefined || p.file === '' ? null : fileProblem(run, String(p.file));
      say(!wrong, `${here}.file: ${wrong}`);
      if (p.looked !== undefined) okOr(p.looked, `${here}.looked`);
      if (wrong === '' && p.looked !== undefined) {
        proofs.add(p.paper);
        proofsOf.set(row.id, (proofsOf.get(row.id) ?? new Set()).add(p.paper));
      }
      if (wrong === '') say(p.looked !== undefined, `${here}.looked: a file is there and nobody looked at it: "ok", or the findings`);
    });
  });
  // a paper of a circle's scenario is proved in that circle; of a scenario of no circle, in any
  const without = new Map();
  for (const s of played(data)) for (const [id, how] of Object.entries(isObject(s.papers) ? s.papers : {})) {
    const own = ids.has(s.circle) ? s.circle : '';
    if (how !== 'whole' || !papers.has(id) || (own ? proofsOf.get(own) : proofs)?.has(id)) continue;
    without.set(own, (without.get(own) ?? new Set()).add(id));
  }
  const proof = 'its "file" (in files/, or a picture of shots/ where the product only shows it) and "looked"';
  for (const [circle, missing] of without) {
    if (circle) say(false, `${circle}: ${[...missing].join(', ')}: "whole" in a scenario of this circle, and no row of circles[].papers under ${circle} has it with ${proof}`);
    else for (const id of missing) say(false, `${id}: is "whole" in a scenario, and no row of circles[].papers has it with ${proof}`);
  }

  const named = new Set(played(data).map((s) => s.circle));
  for (const c of rowsOf(table?.circles)) {
    say(seen.has(c.id) || c.id in not, `${c.id}: the circle stands neither in circles nor in not_done: {"${c.id}": "no_time"}`);
    if (!seen.has(c.id) && !named.has(c.id)) continue;
    if (!say(text(c.expected), `${c.id}: nothing was written of what is expected (circles RUN --expect ${c.id} "…"), and it was played`)) continue;
    const at = Date.parse(c.at), began = firstJob(run, data, c.id), when = (t) => clock(new Date(t)).minute;
    if (!say(c.mark === textMark(c.expected) && Number.isFinite(at), `${c.id}: what was expected was changed after it was written${Number.isFinite(at) ? ` (written ${when(at)})` : ''}. It stays as it is; what came out otherwise is a finding`)) continue;
    say(c.late || began === null || at <= began, `${c.id}: what was expected was written after its first job began (written ${when(at)}, began ${when(began)}). circles RUN --expect ${c.id} with the same words marks it as written late, and the report says so`);
  }

  const can = new Map(all.map((x) => [x.id, x]));
  for (const [id, why] of Object.entries(not)) {
    const is = all.filter((x) => x.id === id);
    if (!say(is.length || ids.has(id), `not_done: ${id} is no deed or paper of the map and no circle`)) continue;
    say(NOT_DONE.includes(why), `not_done.${id}: ${oneOf(NOT_DONE)}`);
    say(!(is.length && is.every((x) => x.done)) && !seen.has(id), `not_done.${id}: it was brought to its end${seen.has(id) ? ', or stands in circles' : ''}: take it out of not_done`);
  }
  if (data.mode === 'full') {
    const silent = [...new Set([...can.values()].filter((x) => !x.done && !(x.id in not)).map((x) => x.id))];
    say(!silent.length, `not_done: nobody brought these to their end and no reason is written (${NOT_DONE.join(', ')}): ${silent.join(', ')}`);
  }
  return out;
}
