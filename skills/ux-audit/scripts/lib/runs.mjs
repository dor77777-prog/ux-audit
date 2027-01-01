// A run: its folder, its draft, and what is known when it opens.
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { Problem, clock, isObject, readJson, writeJson, writeWhole } from './base.mjs';
import { movedOf } from './calendar.mjs';
import { keepGiven } from './given.mjs';
import { known } from './known.mjs';
import { changeLedger, inState, ledgerOf, lineOf, nextNumber } from './ledger.mjs';
import { mapOf, waiting } from './map.mjs';
import { peopleOf, personLine } from './people.mjs';
import { homeOf, keepSettings, settingsOf } from './places.mjs';
import { ASKS } from './reading.mjs';
import { commitOf, dirtyOf, filesOf } from './repo.mjs';
import { DRAFT } from './rules.mjs';
import { isScreen } from './screens.mjs';
import { auditsOf, metInWords, useInWords } from './use.mjs';
import { gatherWords, saidIn } from './word.mjs';
import { wordsOf } from './words.mjs';

function draft(root, about) {
  return {
    version: 3, language: about.language, project: path.basename(root).trim() || DRAFT, mode: about.mode, ...(about.area ? { area: about.area } : {}), number: about.number,
    date: about.at, commit: about.commit, build: DRAFT, environment: DRAFT, scope: DRAFT, summary: DRAFT,
    conclusions: [], proposals: [], next: { order: [], small: [] }, scenarios: [], findings: [], handoffs: [], coverage: [], decisions: [],
    keep: [], boundaries: [], models: [], lessons: [],
  };
}

export function start(root, { mode, area, language }) {
  if (mode === 'area' && !area) throw new Problem('a part of the system is checked by its name: start --mode area --area "orders"');
  const home = homeOf(root), settings = settingsOf(home), now = clock();
  const before = ledgerOf(home), last = before.runs[before.runs.length - 1];
  const spoken = language ?? settings.language;
  if (!spoken) throw new Problem('in which language does the person read? The one in which they asked: start --language he (or --language en). The people, the plan and the report speak it, and the next runs remember it');
  const words = wordsOf(spoken);
  const git = commitOf(root), files = filesOf(root), real = gatherWords(home);
  const { run, number } = changeLedger(home, (ledger) => {
    ledger.counter += 1;
    const plain = `${now.stamp}-${mode}`;
    let name = plain;
    for (let n = 2; existsSync(path.join(home, 'runs', name)); n += 1) name = `${plain}-${n}`;
    mkdirSync(path.join(home, 'runs', name, 'shots'), { recursive: true });
    if (language && language !== settings.language) keepSettings(home, { language });
    return { run: path.join(home, 'runs', name), number: ledger.counter };
  });
  const about = { number, mode, ...(area ? { area } : {}), language: spoken, at: now.minute, commit: git?.commit ?? null };
  writeWhole(path.join(run, 'plan.md'), `${words.get('plan').join('\n')}\n`);
  writeJson(path.join(run, 'run.json'), { ...about, opened: now.iso, asks: ASKS, branch: git?.branch ?? null, dirty: git ? dirtyOf(root) : {}, screens: (files ?? []).filter(isScreen) });
  writeJson(path.join(run, 'audit.json'), draft(root, about));
  // the names of what the project says beforehand stand from the opening of the run; a file that cannot be read now is said by "given"
  let given = null;
  try { given = keepGiven(run, root, mapOf(home)?.avoid ?? [], { mode, before: runsOf(home).map((r) => r.folder).filter((f) => f !== run) }); } catch (error) { if (!(error instanceof Problem)) throw error; }
  const profile = path.join(home, 'project.md');
  if (!existsSync(profile)) writeWhole(profile, `${words.get('profile').join('\n')}\n`);

  const out = [`run: ${run}`, `number: ${number}`, `project.md: ${profile}`, `language: ${spoken}`, `commit: ${about.commit ?? 'none, this folder is not in git'}`, `next id: U${nextNumber(ledgerOf(home))} (take it with: audit.mjs id RUN)`];
  if (real.length) out.push('real people use these addresses of this computer, as was said in an earlier run, and it holds in this one too: there one only looks, unless more was opened:', ...real.map((r) => `  ${r.origin} (${saidIn(r)})`), 'a place for trying by now? Only an open word takes it back: audit.mjs place URL --is trial --says "who said so, and where it stands"');
  if (given) out.push(`UX-AUDIT.md says ${given.lines.length} things beforehand, each with a name: audit.mjs given`);
  if (last) out.push(`last run: ${path.join(home, 'runs', last.run)}`);
  for (const [title, state] of [['open', 'open'], ['accepted for now', 'accepted'], ['said to be fixed, look that it is', 'fixed'], ['do not raise again unless something new was seen', 'refused']]) {
    const rows = inState(before, state);
    if (rows.length) out.push(`${title}:`, ...rows.map(lineOf));
  }
  const here = peopleOf(home).filter((p) => !p.gone);
  if (here.length) out.push('test people that exist from before:', ...here.map(personLine));
  const map = mapOf(home), left = map && waiting(home, map);
  if (left?.never.length) out.push(`no run has played yet: ${left.never.join(', ')}`);
  const audits = auditsOf(home);
  if (audits.length) out.push(...nextInWords(root, home));
  out.push(...useInWords(map, audits), ...metInWords(audits));
  return out.join('\n');
}

/** The first five of where to go next. A run opens also when this cannot be told: then it is left out. */
function nextInWords(root, home) {
  try {
    const next = known(root, home).next.slice(0, 5);
    return next.length ? ['where to go next, and the plan answers it (audit.mjs known says all):', ...next.map((n) => `  ${n.name}${n.title !== n.name ? ` (${n.title})` : ''}: ${n.why}`)] : [];
  } catch (error) {
    return [`where to go next could not be told: ${String(error.message).split('\n')[0]}`];
  }
}

/** The folder of a run, by its path, by its name, or the one that is open when none is named. */
export function runFolder(root, named) {
  if (named) {
    let at = path.resolve(named);
    if (path.basename(at) === 'audit.json') at = path.dirname(at);
    if (!existsSync(at) && existsSync(path.join(homeOf(root), 'runs', named))) at = path.join(homeOf(root), 'runs', named);
    if (!existsSync(path.join(at, 'audit.json'))) throw new Problem(`${at} holds no audit.json`);
    return at;
  }
  const all = runsOf(homeOf(root)), open = all.filter((r) => !r.reported);
  if (open.length === 1 || (!open.length && all.length)) return (open[0] ?? all[all.length - 1]).folder;
  if (!all.length) throw new Problem('no run was started here: audit.mjs start --mode quick');
  throw new Problem(['several runs are open, name one:', ...open.map((r) => `  ${r.folder}`)].join('\n'));
}

/** Every run that stands in the home, in the order they were opened. */
export function runsOf(home) {
  const folder = path.join(home, 'runs'), ledger = ledgerOf(home);
  if (!existsSync(folder)) return [];
  const rows = readdirSync(folder, { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(path.join(folder, d.name, 'audit.json'))).map((d) => {
    const kept = ledger.runs.find((r) => r.run === d.name);
    const about = readJson(path.join(folder, d.name, 'run.json'), {});
    return { run: d.name, folder: path.join(folder, d.name), number: about.number ?? kept?.number ?? null, reported: Boolean(kept), about };
  });
  return rows.sort((a, b) => (a.number ?? Infinity) - (b.number ?? Infinity) || a.run.localeCompare(b.run));
}

export function auditOf(folder) {
  const data = readJson(path.join(folder, 'audit.json'));
  if (!isObject(data)) throw new Problem(`${path.join(folder, 'audit.json')} holds one object`);
  return movedOf(folder, data);
}
