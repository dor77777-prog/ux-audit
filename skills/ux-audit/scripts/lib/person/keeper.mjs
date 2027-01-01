// The keeper of the book: what the browsers of the check made, erased and saw in a real place is written down here, one at a time, whoever says it.
// It is asked by the door of each browser (door.mjs), which lives as long as the browser does: so nothing waits for the next command of the person,
// and what one browser did is known to all the others before their next request that changes something.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { levelOf, madeFile, standing } from '../real.mjs';
import { append, lines, peopleDir, withLock } from './store.mjs';

export const knownFile = (run, member) => join(peopleDir(run, member), 'read.jsonl');

/** A number that somebody of the check had read before the act is no new record, whatever the answer says. */
function wasThere(run, row) {
  const people = join(run, 'people');
  const before = existsSync(people) ? readdirSync(people).flatMap((member) => lines(join(people, member, 'read.jsonl')).flat()) : [];
  return (row.also ?? []).some(({ id, key }) => before.some(([v, kind, at]) => v === String(id) && at < row.sentAt && (!kind || v.length >= 16 || key === `${kind.replaceAll(' ', '_')}_id`)));
}

/**
 * Writes down what one browser has to say, and returns how things stand now at each of its addresses. `written` holds the names of the lines that were
 * written already: a line whose answer was lost on the way is said again, and stands once. `no`: the acts that may not go out. Two people who save at the
 * same moment both saw that nothing was made yet; here one of them comes first. `open`: what was for trying when this browser came in (standing).
 */
export async function keep({ run, member, origins, window, eyes, open }, { rows = [], read = [] }, written = new Set(lines(madeFile(run)).map((row) => row.k))) {
  const no = [];
  const isSecond = ({ went, made, origin }) => !!went && !!made && !!levelOf(run, origin).waits?.includes(made);
  const work = () => {
    if (read.length) append(knownFile(run, member), read);
    for (const row of rows) {
      if (row.k && written.has(row.k)) continue;
      if (isSecond(row)) { no.push(row.went); continue; }
      append(madeFile(run), { ...((row.made || row.answers) && wasThere(run, row) ? { ...row, id: null, also: [] } : row), by: member, at: new Date().toISOString() });
      if (row.k) written.add(row.k);
    }
    return { places: standing(run, origins, { window, eyes, open }), no };
  };
  const until = Date.now() + 12000;
  return rows.length ? withLock(`book-${createHash('sha1').update(resolve(run)).digest('hex').slice(0, 8)}`, work, () => until - Date.now()) : work();
}
