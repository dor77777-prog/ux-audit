// What a finished run gives back to the disk. Its folder was made by "start"; what the report stands on stays, and the rest goes.
import { existsSync, lstatSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { Problem } from './base.mjs';
import { auditOf } from './runs.mjs';

/** What a later run, a later reader and the page made again need. Copies of the project, saved entries, logs and drafts are none of it. */
const STAYS = ['audit.json', 'cards', 'cast.json', 'map.json', 'plan.md', 'report.html', 'results', 'run.json', 'shots'];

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

/** What of a run no report needs: [the path, its size]. A run that has no report yet needs everything. */
export function leavingsOf(run) {
  if (!existsSync(path.join(run, 'report.html'))) return [];
  const shown = wordsIn(auditOf(run)), pictures = path.join(run, 'shots');
  const rest = readdirSync(run).filter((name) => !STAYS.includes(name)).map((name) => path.join(run, name));
  const unseen = existsSync(pictures) && lstatSync(pictures).isDirectory() ? readdirSync(pictures).filter((name) => !shown.has(`shots/${name}`)).map((name) => path.join(pictures, name)) : [];
  return [...rest, ...unseen].map((at) => [at, sizeOf(at)]);
}

export const heavyOf = (runs) => megabytes(runs.reduce((all, run) => all + leavingsOf(run).reduce((sum, [, size]) => sum + size, 0), 0));

export function tidy(runs, named) {
  if (named && !existsSync(path.join(runs[0], 'report.html'))) throw new Problem(`${runs[0]} has no report yet, and whoever goes on with it needs what is there. First: audit.mjs report`);
  let freed = 0, many = 0;
  const held = [];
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
    ...(held.length ? ['still held, by a server or a browser that was not stopped:', ...held] : [])].join('\n');
}
