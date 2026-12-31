// How well each part of the product is known, out of every run that stands in the home, and where to go next.
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { isObject, readJson } from './base.mjs';
import { unwalked } from './circles-after.mjs';
import { inState, ledgerOf } from './ledger.mjs';
import { ACTS } from './rules.mjs';
import { inGit } from './repo.mjs';
import { openSource } from './touch/source.mjs';
import { calledAs, changesSince, findingsOf, modelOf, placeChanges, pointOf, readRuns } from './touched.mjs';

const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const text = (v) => (typeof v === 'string' ? v.trim() : '');
const rows = (v) => (Array.isArray(v) ? v.filter(isObject) : []);
const strings = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);

/** Deeds and parts on which money, a promise or the details of a person stand, as their words say it. */
const DEAR = /pay|invoice|bill|price|charge|refund|money|debt|receipt|discount|salary|wage|book|order|appoint|reserv|promise|schedul|contract|sign|medic|health|phone|address|customer|patient|resident|student|guest|member|personal|birth|allerg|diagnos|תשלום|לשלם|חשבון|חשבונית|מחיר|חיוב|לחייב|זיכוי|כסף|חוב|קבלה|הנחה|שכר|הזמנ|תור\b|תורים|הבטח|מועד|חוזה|התחייב|רפוא|בריאות|טלפון|כתובת|מייל|לקוח|מטופל|דייר|תלמיד|אורח|אלרג|מרשם|פרטים אישיים/i;
const MOST_NEXT = 12;
/** Well known: so many jobs of people, and so many of the trials of the round. One person who came through is one person. */
const JOBS = 3, TRIALS = 10;
/** What breaks where something is saved, and what a round leaves out first. */
const SAVED = ['two', 'twice', 'left', 'offline', 'undo'];
/** So many findings, and half as many again as in the other parts: where much was found there is more. */
const RICH = 5;

/** The names of the parts that an examiner of a run wrote about. */
function examined(folder) {
  const at = path.join(folder, 'results'), found = new Set();
  for (const file of existsSync(at) ? readdirSync(at).filter((f) => /^(exam|needs)-.*\.json$/.test(f)) : []) {
    let data;
    try {
      data = readJson(path.join(at, file), {});
    } catch {
      continue;
    }
    for (const row of [...rows(data.findings), ...rows(data.needs)]) if (text(row.area)) found.add(text(row.area).toLowerCase());
  }
  return found;
}

/** What one run did in one part. */
function lookOf(run, name, names) {
  const mine = (deed) => deed.slice(0, deed.lastIndexOf('.')) === name, is = (said) => names.includes(text(said).toLowerCase());
  const { data } = run;
  const jobs = rows(data.scenarios).filter((s) => s.status !== 'untested' && strings(s.did).some(mine));
  const round = rows(data.round).filter((r) => is(r.part) || is(r.screen) || strings(r.did).some(mine));
  const seen = rows(data.coverage).some((c) => isObject(c.areas) && Object.entries(c.areas).some(([area, how]) => is(area) && ['played', 'seen'].includes(how)));
  return {
    jobs: jobs.length, seen,
    tried: round.flatMap((r) => Object.keys(isObject(r.tried) ? r.tried : {})),
    round: round.length > 0,
    examiner: run.examined.size > 0 && names.some((n) => run.examined.has(n)),
    done: [...jobs, ...round].flatMap((r) => strings(r.did).filter(mine)),
  };
}

/** A run says who did what only since 3.0: without it, how many people were somewhere is not known. */
const saysDid = (run) => rows(run.data.scenarios).some((s) => Array.isArray(s.did));

export function known(root, home) {
  const runs = readRuns(home).map((r) => ({ ...r, examined: examined(r.folder) }));
  const source = openSource(root, []), model = modelOf(root, home, source), ledger = ledgerOf(home);
  const ofFinding = findingsOf(runs, model.parts), open = new Set(inState(ledger, 'open').map(([id]) => id));
  const git = inGit(root), since = new Map(), shared = new Set();
  /** The parts that changes since a run are felt in; asked once for each run. */
  const changedAfter = (run) => {
    if (!since.has(run.run)) {
      const at = pointOf(run, ledger.runs), changes = changesSince(root, at), placed = placeChanges(root, home, changes.files, changes.base);
      since.set(run.run, placed);
    }
    return since.get(run.run);
  };
  const parts = [...model.parts].map(([name, part]) => {
    const names = calledAs(name, part), looks = runs.map((run) => ({ run, ...lookOf(run, name, names) }));
    const there = looks.filter((l) => l.jobs || l.round || l.examiner || l.seen), last = there.at(-1);
    const people = looks.filter((l) => l.jobs), jobs = people.reduce((n, l) => n + l.jobs, 0);
    const round = looks.some((l) => l.round), examiner = looks.some((l) => l.examiner);
    const tried = new Set(looks.flatMap((l) => l.tried));
    let changed = null;
    // of a part with no pages and no files nothing says which files it stands on
    const placeable = model.rows.some((r) => r.names.includes(name)) || [].concat(part.files ?? []).length > 0;
    if (git && last && placeable) {
      const after = changedAfter(last.run);
      changed = after.parts.has(name);
      for (const s of after.shared) shared.add(s.file);
    }
    const kinds = [jobs > 0, round, examiner].filter(Boolean).length;
    const done = new Set(looks.flatMap((l) => l.done));
    const idle = Object.entries(isObject(part.can) ? part.can : {}).filter(([key, says]) => !done.has(`${name}.${key}`) && DEAR.test(`${key} ${says} ${text(part.title)} ${strings(part.records).join(' ')}`)).map(([key]) => `${name}.${key}`);
    const findings = [...ofFinding].filter(([, of]) => of.has(name)).map(([id]) => id);
    const word = !there.length ? 'never' : kinds <= 1 && jobs <= 1 && there.length === 1 ? 'once' : jobs >= JOBS && tried.size >= TRIALS && examiner && !idle.length && changed === false ? 'well' : 'some';
    return {
      name, title: text(part.title) || name, word,
      // a home whose runs never said who did what holds no number of people
      people: jobs || !there.some((l) => !saysDid(l.run)) ? { jobs, runs: people.length } : null,
      tried: ACTS.filter((a) => tried.has(a)), never: ACTS.filter((a) => !tried.has(a)), examiner,
      findings, open: findings.filter((id) => open.has(id)),
      last: last ? { run: last.run.run, number: last.run.number, at: String(last.run.about.at ?? last.run.data.date ?? '').slice(0, 10) } : null,
      changed, idle, saves: isObject(part.can) && Object.keys(part.can).length > 0, ...(placeable ? {} : { unplaceable: true }),
    };
  });
  const left = unwalked(runs);
  return { ...(left.length ? { circles: left } : {}), runs: runs.length, map: Boolean(model.map), parts, next: nextOf(parts, Math.max(0, ...runs.map((r) => r.number ?? 0))), shared: [...shared].sort() };
}

/** One order, each part once: the first reason that holds says where it stands, and the others are said beside it. A part with no reason is not named. */
function nextOf(parts, newest) {
  const mean = parts.reduce((n, p) => n + p.findings.length, 0) / (parts.length || 1), untried = (p) => (p.saves && p.tried.length ? SAVED.filter((a) => p.never.includes(a)) : []);
  const byName = (a, b) => a.name.localeCompare(b.name), dearFirst = (a, b) => b.idle.length - a.idle.length || byName(a, b), oldFirst = (a, b) => (a.last?.number ?? 0) - (b.last?.number ?? 0) || byName(a, b);
  const reasons = [
    ['never', (p) => p.word === 'never', dearFirst, () => 'no run ever looked there'],
    ['changed', (p) => p.changed, oldFirst, (p) => `what it stands on changed since run ${p.last.number} looked there`],
    ['idle', (p) => p.word !== 'never' && p.idle.length, dearFirst, (p) => `nobody ever did ${p.idle.slice(0, 3).join(', ')}${p.idle.length > 3 ? ` and ${p.idle.length - 3} more` : ''}, and money, a promise or a person's details stand there`],
    ['one look', (p) => p.word === 'once' && !p.findings.length, oldFirst, (p) => `called fine by one look alone, in run ${p.last.number}`],
    ['thin', (p) => !['never', 'once'].includes(p.word) && p.people && p.people.jobs < 2, (a, b) => a.people.jobs - b.people.jobs || byName(a, b), (p) => (p.people.jobs ? 'one person alone did a job there' : 'no person did a job there, only those who go over the screens')],
    ['untried', (p) => p.word !== 'never' && untried(p).length, (a, b) => untried(b).length - untried(a).length || byName(a, b), (p) => `never tried there: ${untried(p).join(', ')}`],
    ['rich', (p) => p.findings.length >= RICH && p.findings.length >= mean * 1.5, (a, b) => b.findings.length - a.findings.length || byName(a, b), (p) => `${p.findings.length} findings came of it, more than of the others: where much was found there is more`],
    ['long ago', (p) => p.last && p.last.number < newest, oldFirst, (p) => `not looked at since run ${p.last.number}${p.last.at ? ` (${p.last.at})` : ''}`],
  ];
  const out = [], there = new Set();
  reasons.forEach(([kind, holds, order], i) => {
    for (const p of parts.filter((x) => !there.has(x.name) && holds(x)).sort(order)) {
      there.add(p.name);
      out.push({ name: p.name, title: p.title, kind, why: reasons.slice(i).filter(([, is]) => is(p)).slice(0, 3).map(([, , , why]) => why(p)).join('; ') });
    }
  });
  return out.slice(0, MOST_NEXT);
}

const row = (p) => `${p.name}${p.title !== p.name ? ` (${p.title})` : ''}: ${p.word}${p.word === 'never' ? '' : [
  '', p.people ? `${many(p.people.jobs, 'job')} in ${many(p.people.runs, 'run')}` : 'people: not said',
  p.tried.length ? `round ${p.tried.length} of ${ACTS.length} trials${p.never.length ? `, untried: ${p.never.slice(0, 6).join(', ')}${p.never.length > 6 ? ` +${p.never.length - 6}` : ''}` : ''}` : 'no round',
  p.examiner ? 'an examiner' : 'no examiner', `${p.findings.length} findings, ${p.open.length} open`, `last run ${p.last.number}`,
  ...(p.changed ? ['CHANGED SINCE'] : p.unplaceable ? ['changes cannot be told: map.json gives it no files'] : []),
].join('; ')}`;

export function knownInWords(said) {
  const order = ['never', 'once', 'some', 'well'];
  const parts = [...said.parts].sort((a, b) => order.indexOf(a.word) - order.indexOf(b.word) || a.name.localeCompare(b.name));
  return [
    `${said.parts.length} parts, ${many(said.runs, 'run')} ${said.runs === 1 ? 'stands' : 'stand'} here: ${order.map((w) => `${said.parts.filter((p) => p.word === w).length} ${w}`).join(', ')}`,
    ...(said.map ? [] : ['no map.json yet: the parts are told by their pages alone (audit.mjs map)']),
    ...(said.shared.length ? [`changed since a look, and shared by many parts: ${said.shared.slice(0, 8).join(', ')}${said.shared.length > 8 ? ` and ${said.shared.length - 8} more` : ''}`] : []),
    '',
    ...parts.map(row),
    '',
    said.next.length || said.circles ? 'where to go next:' : 'where to go next: nothing here is thin, untried or old',
    ...said.next.map((n, i) => `${i + 1}. ${n.name}${n.title !== n.name ? ` (${n.title})` : ''}: ${n.why}`),
    // after the parts: the circles that nobody walked to their end
    ...(said.circles ?? []).map((c, i) => `${said.next.length + i + 1}. circle ${c.id} (${c.says}): ${c.stopped ? `stopped on the way in run ${c.run}: ${c.why}` : `nobody walked it in run ${c.run} (${c.why})`}`),
  ].join('\n');
}
