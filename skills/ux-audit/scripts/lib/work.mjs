// The work of a period by one person, a day or a month one job after the other, and what its end asks for. A short job never shows what is forgotten, what piles up, what takes as long the tenth time as the first, and whether the sum of a month is what was put into it.
import { isObject } from './base.mjs';
import { toldOf } from './group.mjs';
import { asksOf } from './reading.mjs';

const WORK = /^WORK\d+$/, END = /-END$/;
/** How often something comes in the work of a product. */
export const PERIODS = ['day', 'week', 'month', 'year'];
/** The jobs of a period and its end together. */
const LEAST = 15;

const text = (v) => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '');
const count = (v) => (Number.isInteger(v) && v >= 0 ? v : null);
/** "new-call-3" is the third of the jobs called "new-call". */
const jobOf = (j) => ({ kind: text(j.job).toLowerCase().replace(/-\d+$/, ''), name: text(j.job), end: text(j.end).toLowerCase(), moves: count(j.moves), wrong: count(j.wrong) });

export const isWork = (id) => WORK.test(String(id).toUpperCase().replace(END, ''));
/** Whoever comes at the end is the one who worked before it. */
export const seatOf = (id) => (isWork(id) ? String(id).replace(END, '') : id);

/** A total that a screen shows, beside what they themselves put in: "1,250.00" and "1250" are one number. */
export function fits({ shown, mine }) {
  const [a, b] = [shown, mine].map((v) => text(v).replace(/[,\s]/g, '')), number = (v) => /-?\d+(?:\.\d+)?/.exec(v)?.[0];
  return a === b || (!/\d:\d/.test(a + b) && number(a) !== undefined && Number(number(a)) === Number(number(b)));
}
export const sumsOf = (told) => (Array.isArray(told?.sums) ? told.sums.filter(isObject).map((s) => ({ where: text(s.where), shown: text(s.shown), mine: text(s.mine) })).filter((s) => s.where && s.shown && s.mine) : []);

/** [{id, jobs, end, sums, kinds: [{kind, n, first, last}]}]: what came more than once, the first time that it was finished beside the last. */
export function worksOf(told) {
  const whose = (id) => told.find((p) => p.id === id), jobsOf = (id) => (whose(id)?.jobs ?? []).map(jobOf);
  return told.filter((p) => WORK.test(p.id)).map(({ id }) => {
    const jobs = jobsOf(id), kinds = [...new Set(jobs.map((j) => j.kind))].map((kind) => {
      const all = jobs.filter((j) => j.kind === kind), whole = all.filter((j) => j.end !== 'cut' && j.moves !== null);
      return { kind, n: all.length, first: whole[0] ?? null, last: whole[whole.length - 1] ?? null };
    });
    return { id, jobs, end: jobsOf(`${id}-END`), sums: whose(`${id}-END`)?.sums ?? [], kinds: kinds.filter((k) => k.n > 1 && k.last !== k.first) };
  });
}

/** @param dealt whether people were dealt to this run at all */
export function problemsOfWork(run, data, scenarios, dealt) {
  if (data.work_not !== undefined && !text(data.work_not)) return ['work_not: why nobody did the work of a period here, or did less of it, in words'];
  const out = [], works = worksOf(toldOf(run)), played = new Set(scenarios.filter((s) => s.status !== 'untested').map((s) => s.id));
  for (const s of scenarios) if (WORK.test(s.id) && played.has(s.id) && !PERIODS.includes(s.period)) out.push(`${s.id}.period: one of ${PERIODS.join(', ')}, the one whose work this was`);
  for (const w of works) {
    const row = scenarios.find((s) => s.id === w.id), words = isObject(row?.kinds) ? row.kinds : {}, bare = [...new Set([...w.jobs, ...w.end].map((j) => j.kind))].filter((kind) => !text(words[kind]));
    if (row && bare.length) out.push(`${w.id}.kinds: {${bare.map((kind) => `"${kind}": ""`).join(', ')}}: each kind of job in words of a person, for the page`);
  }
  if (data.mode !== 'full' || asksOf(run) < 3 || !dealt || text(data.work_not)) return out;
  const missing = ['WORK1', 'WORK1-END'].filter((id) => !played.has(id)), n = works.reduce((sum, w) => sum + w.jobs.length + w.end.length, 0);
  if (missing.length) out.push(`work: one person does the work of a period (WORK1) and what its end asks for (WORK1-END), and here ${missing.join(', ')} did not play (references/testers.md, "The work of a month"). Nobody works in this product, or nobody could: work_not says why`);
  else if (n < LEAST) out.push(`work: ${n} jobs in WORK1 and WORK1-END together, and ${LEAST} is the least. There are no more in this product: work_not says so`);
  return out;
}

export function worksInWords(told) {
  const moves = (j) => j.moves ?? '?';
  return worksOf(told).flatMap((w) => {
    const apart = w.sums.filter((s) => !fits(s));
    return [
      `${w.id}, the work of a period: ${w.jobs.length} jobs, and ${w.end.length} at its end`,
      ...w.kinds.map((k) => `  ${k.kind}: ${k.n} times, ${moves(k.first)} moves the first time, ${moves(k.last)} the last`),
      ...(w.jobs.some((j) => j.end === 'cut') ? [`  cut off in: ${w.jobs.filter((j) => j.end === 'cut').map((j) => j.name).join(', ')}`] : []),
      `  jobs by their end: ${[...w.jobs, ...w.end].map((j) => `${j.name} ${j.end || '?'}`).join(', ')}`,
      `  ${w.sums.length} totals were held against what was put in${apart.length ? `, ${apart.length} ${apart.length === 1 ? 'does' : 'do'} not fit: ${apart.map((s) => s.where).join(' | ')}` : ''}`, '',
    ];
  });
}
