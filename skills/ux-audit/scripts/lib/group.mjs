// The people of a run as a group: the same job by several who are not alike (P1-A, P1-B …), and what each of them said when it was over.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { isObject } from './base.mjs';
import { isWork, sumsOf, worksInWords } from './work.mjs';
import { seatModelInWords, severalModels } from './models.mjs';

const SEAT = /^(P\d+)-([A-Z]\d*)$/;
/** Fewer than this are not a group. */
export const SEATS = 3;
export const AGAIN = ['yes', 'forced', 'no'];

const text = (v) => (typeof v === 'string' ? v.trim() : '');
const byName = (a, b) => a.id.localeCompare(b.id, 'en', { numeric: true });

/** The jobs that were given to several people: each with its seats, in their order. */
export function panelsOf(scenarios) {
  const panels = new Map();
  for (const s of scenarios) {
    const at = SEAT.exec(String(s?.id ?? '').toUpperCase());
    if (at) panels.set(at[1], [...(panels.get(at[1]) ?? []), s]);
  }
  return [...panels].map(([id, seats]) => ({ id, seats: seats.sort(byName) })).sort(byName);
}

/** What the testers wrote (RUN/results): the jobs of each, and what they said at the end. Whoever only repeated or read is no tester. */
export function toldOf(run) {
  const folder = path.join(run, 'results'), out = [];
  for (const file of existsSync(folder) ? readdirSync(folder).filter((f) => f.endsWith('.json')).sort() : []) {
    let data;
    try {
      data = JSON.parse(readFileSync(path.join(folder, file), 'utf8'));
    } catch {
      continue; // "claims" says it by its name
    }
    if (!isObject(data) || !Array.isArray(data.jobs)) continue;
    const said = isObject(data.after) ? data.after : null, ease = Number(said?.ease);
    out.push({
      id: (text(data.id) || file.slice(0, -'.json'.length)).toUpperCase(), jobs: data.jobs.filter(isObject), sums: sumsOf(data),
      after: said && { ease: Number.isInteger(ease) && ease >= 1 && ease <= 7 ? ease : null, again: AGAIN.includes(said.again) ? said.again : null, tell: text(said.tell), change: text(said.change), missed: [].concat(said.missed ?? []).map(text).filter(Boolean) },
    });
  }
  return out.sort(byName);
}

/** What each person said, by the name of the scenario. */
export const voicesOf = (run) => new Map(toldOf(run).filter((p) => p.after).map((p) => [p.id, p.after]));

/** All of them stuck, or nobody at all: it says something of the check before it says something of the product. */
function doubtOf({ id, seats }) {
  const jobs = seats.map((p) => p.jobs[0]).filter(Boolean), all = (is) => seats.length >= SEATS && jobs.length === seats.length && jobs.every(is);
  const first = (what, look) => [`  ${id}: ${what}. The cards first: ${look}? Then it is a fault of the check, and the job is given again`];
  if (all((j) => text(j.end) === 'gaveup')) return first('all of them gave up', 'was the patience shorter than the shortest way, was something on them wrong, did the place itself stand');
  return all((j) => text(j.end) === 'done' && j.wrong === 0) ? first('all of them went through with no wrong turn', 'do they say what to press') : [];
}

export function groupInWords(told, models = new Map()) {
  if (!told.length) return 'nobody has played yet: there is no result of a tester in results/';
  const wide = Math.max(...told.map((p) => p.id.length)), panels = panelsOf(told), seated = new Set(panels.flatMap((p) => p.seats));
  const job = (j) => `${text(j.job)}: ${text(j.end)}, ${j.moves ?? '?'} moves, ${j.wrong ?? '?'} wrong`;
  // said only where the people of a job did not all run on one
  const mixed = new Set(panels.filter((p) => severalModels(models, p.seats.map((s) => s.id))).flatMap((p) => p.seats));
  const on = (p) => (mixed.has(p) && models.has(p.id) ? `  model: ${seatModelInWords(models.get(p.id))}` : '');
  const line = (p) => [
    `  ${p.id.padEnd(wide)}  ${p.jobs.map(job).join(' | ')}${p.after ? `  ${p.after.ease ?? '?'} of 7  ${p.after.again ?? '?'}  "${p.after.tell}"` : ''}${on(p)}`,
    ...(p.after?.missed.length ? [`  ${' '.repeat(wide)}  looked for: ${p.after.missed.join(' · ')}`] : []), ...(p.after?.change ? [`  ${' '.repeat(wide)}  would change: ${p.after.change}`] : []),
  ].join('\n');
  const alone = told.filter((p) => !seated.has(p) && p.after && !isWork(p.id)), silent = told.filter((p) => !p.after).map((p) => p.id);
  return [
    ...panels.flatMap((p) => [`${p.id}, the same job by ${p.seats.length}:`, ...p.seats.map(line), ...doubtOf(p), '']),
    ...(alone.length ? ['Those who had a job of their own:', ...alone.map(line), ''] : []),
    ...worksInWords(told),
    ...(silent.length ? [`not asked at the end: ${silent.join(', ')}`, ''] : []),
    'ease: 1 very hard, 7 very easy. Where do they agree, and where do they part, and by what (whoever is new, whoever is in a hurry)? That is "group" in audit.json: {"agree": [{"says": "", "who": ["P1-A", "S4"]}], "split": [ … ]}.',
    'What two of a panel met at the same place, each on a record of their own, came back already: it needs no checker.',
  ].join('\n');
}
