// How many browsers of ours fit on this computer, over all its runs, who is put to sleep to make room, and the words of it. Nothing here starts a program.
import { totalmem } from 'node:os';
import { UsageError } from './args.mjs';

const GB = 1024 ** 3;
/** Whoever did not move for this long may be put to sleep, when a seat is needed. */
export const SLEEPS_AFTER = 10 * 60_000;

/** A browser for every gigabyte and a half of memory, or what UX_AUDIT_BROWSERS says. */
export function seats(env = process.env, total = totalmem()) {
  const said = env.UX_AUDIT_BROWSERS;
  if (!said) return Math.min(16, Math.max(4, Math.floor(total / GB / 1.5)));
  if (!/^[1-9]\d?$/.test(said) || +said > 64) throw new UsageError(`UX_AUDIT_BROWSERS is a whole number from 1 to 64, and not "${said.slice(0, 20)}"`);
  return +said;
}

/** Of those who are in ({ idle, window, real, opening }): who is put to sleep, when `need` seats are missing. */
export const toSleep = (rows, need) => rows.filter((r) => !r.window && !r.real && !r.opening && r.idle >= SLEEPS_AFTER).sort((a, b) => b.idle - a.idle).slice(0, need);

const minutes = (ms) => Math.floor(ms / 60_000);

/** `mine`: who of the same run is in. `said`: the number was said by the variable. */
export function fullWords({ inside, limit, mine, said = false }) {
  const why = said ? 'UX_AUDIT_BROWSERS says so' : 'the memory of this computer carries no more';
  const of = mine.length ? `Of this run: ${mine.map((m) => `${m.member} (did not move for ${minutes(m.idle)} min)`).join(', ')}` : 'None of this run is in: they are of another check';
  return `no browser can be opened now: ${inside} browsers of the checks on this computer are in, and ${limit} fit, because ${why}. ${of}. Whoever is done should be closed ("close <name>"); otherwise wait a minute and give the same command again`;
}

export const wakeWords = (member, idle) => `${member} was asleep: the browser was closed after ${minutes(idle)} minutes without use, because the memory of this computer was needed. It is open again at the same address, with the sign-in. What was typed and not saved is gone, and what you asked for now was not done.`;
