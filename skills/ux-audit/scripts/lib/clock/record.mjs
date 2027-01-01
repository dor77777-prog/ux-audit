// What of the clock stands in a run (RUN/clock.json): the shift that the copy goes by now, and every move with when and by how much. A second copy may have
// a clock of its own (RUN/clock-PORT.json), so that days pass there while the others work on the first one.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { clock, readJson } from '../base.mjs';
import { isHere } from '../word.mjs';

/* one server of this computer is known by its port, whether somebody calls it localhost or 127.0.0.1 */
export const portOf = (address) => { const { port, protocol } = new URL(address); return port || (protocol === 'https:' ? '443' : '80'); };
/** `copy`: the address of the copy that has a clock of its own, or its port. Without it, the clock of the run. */
export const clockFile = (run, copy) => path.join(run, copy ? `clock-${/^\d+$/.test(copy) ? copy : portOf(copy)}.json` : 'clock.json');
/** The copies that have one. */
export const copiesOf = (run) => (existsSync(run) ? readdirSync(run) : []).flatMap((f) => /^clock-(\d+)\.json$/.exec(f)?.[1] ?? []);
/** The one of them where whoever works at these addresses is, or undefined: they go by the clock of the run. */
export const copyAt = (run, origins = []) => { const copies = copiesOf(run); return copies.length ? origins.filter(isHere).map(portOf).find((port) => copies.includes(port)) : undefined; };

export function clockOf(run, copy) {
  const said = readJson(clockFile(run, copy), {});
  return { shift: Number.isFinite(said?.shift) ? said.shift : 0, moves: Array.isArray(said?.moves) ? said.moves : [], at: Array.isArray(said?.at) ? said.at : [] };
}

/** Whether any program was started with this file: without one, a move reached the browsers alone. */
export const marksOf = (run, copy) => {
  const file = `${clockFile(run, copy)}.seen`;
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8').split('\n').flatMap((line) => { try { const { pid, what, at } = JSON.parse(line); return pid > 1 ? [{ pid, what, at }] : []; } catch { return []; } });
};

export const minuteOf = (shift) => clock(new Date(Date.now() + shift)).minute;
/** The day of the copy at these addresses, `more` days on: what the hands invent a date by. With no clock moved it is the day of this computer, in the writing of a date field. */
export const todayOf = (run, more = 0, origins = []) => clock(new Date(Date.now() + clockOf(run, copyAt(run, origins)).shift + more * 86_400_000)).day;
