// What a finished run gives back to the disk. Its folder was made by "start"; what the report stands on stays, and the rest goes.
import { existsSync, lstatSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { Problem } from './base.mjs';
import { waitingToGo } from './real.mjs';
import { auditOf } from './runs.mjs';
import { waitsOfSpaces } from './space.mjs';
import { keepWays, storedWays } from './ways.mjs';

/** A run whose records still wait in a real place is left as it is: whoever removes them may need it. */
const waits = (run) => (waitingToGo(run).length ? `records that the check made wait to be removed: audit.mjs made list ${path.basename(run)}` : waitsOfSpaces(run)[0] ?? '');

/** What a later run, a later reader and the page made again need. Copies of the project, saved entries, logs and drafts are none of it. */
const STAYS = ['acts', 'acts.json', 'audit.json', 'cards', 'cast.json', 'circles.json', 'clock.json', 'clock.json.seen', 'files', 'given.json', 'made.jsonl', 'map.json', 'plan.md', 'report.html', 'results', 'routes.json', 'run.json', 'served.jsonl', 'shots', 'story', 'tables', 'ways'];

const megabytes = (bytes) => Math.round(bytes / 1024 / 1024);

function sizeOf(at) {
  const is = lstatSync(at, { throwIfNoEntry: false });
  if (!is) return 0;
  return is.isDirectory() ? readdirSync(at).reduce((all, name) => all + sizeOf(path.join(at, name)), 0) : is.size;
}

/** Every line of words in the report: whatever picture it names, anywhere, stays. */
function wordsIn(value, all = new Set()) {
  if (typeof value === 'string') all.add(value);
  else if (value && typeof value === 'object') for (const [key, inside] of Object.entries(value)) wordsIn(inside, all.add(key));
  return all;
}

/** Papers that somebody was given are asked for again by whoever walks their way later. */
const givenPapers = (run) => { try { return (storedWays(run)?.ways ?? []).some(({ steps }) => steps.some(({ files }) => files && path.basename(files) === 'papers')); } catch { return false; } };

/** What of a run no report needs: [the path, its size]. A run that has no report yet needs everything. */
export function leavingsOf(run) {
  if (!existsSync(path.join(run, 'report.html')) || waits(run)) return [];
  const shown = wordsIn(auditOf(run));
  const rest = readdirSync(run).filter((name) => !STAYS.includes(name) && !(name === 'papers' && givenPapers(run))).map((name) => path.join(run, name));
  /* pictures and the files that the product made: they may hold details of people, so only what the report names stays */
  const said = [...shown].join('\n');
  const unseen = ['shots', 'files'].flatMap((kind) => {
    const folder = path.join(run, kind);
    if (!existsSync(folder) || !lstatSync(folder).isDirectory()) return [];
    return readdirSync(folder).filter((name) => !shown.has(`${kind}/${name}`) && !(kind === 'files' && said.includes(`files/${name}`))).map((name) => path.join(folder, name));
  });
  /* all that the pages said at each step of the routes: the table has what came of it */
  const steps = [path.join(run, 'tables', 'walk-moments.jsonl')].filter((at) => existsSync(at));
  return [...rest, ...unseen, ...steps].map((at) => [at, sizeOf(at)]);
}

export const heavyOf = (runs) => megabytes(runs.reduce((all, run) => all + leavingsOf(run).reduce((sum, [, size]) => sum + size, 0), 0));

export function tidy(runs, named) {
  if (named && !existsSync(path.join(runs[0], 'report.html'))) throw new Problem(`${runs[0]} has no report yet, and whoever goes on with it needs what is there. First: audit.mjs report`);
  if (named && waits(runs[0])) throw new Problem(`${runs[0]}: ${waits(runs[0])}`);
  let freed = 0, many = 0;
  const held = [], lost = [];
  // what the people did is walked again by the guard after a change, and the records that tell of it go now
  for (const run of runs.filter((r) => leavingsOf(r).some(([at]) => path.basename(at) === 'people'))) {
    try { keepWays(run); } catch (error) { lost.push(`the ways of the people were not kept, so the guard cannot walk them: ${error.message}`); }
  }
  for (const [at, size] of runs.flatMap(leavingsOf)) {
    try {
      rmSync(at, { recursive: true, force: true, maxRetries: 3 });
      freed += size;
      many += 1;
    } catch (error) {
      held.push(`  ${at} (${error.code ?? 'unknown'})`);
    }
  }
  return [many ? `tidied: ${megabytes(freed)} MB given back. The reports, their pictures and what the agents wrote stay` : held.length ? 'nothing could be taken away' : 'nothing to tidy: only the reports and what they stand on are here',
    ...lost, ...runs.filter(waits).map((run) => `left whole, ${path.basename(run)}: ${waits(run)}`),
    ...(held.length ? ['still held, by a server or a browser that was not stopped:', ...held] : [])].join('\n');
}
