// How many browsers of ours fit on this computer, over all its runs, who is put to sleep to make room, and the words of it. Nothing here starts a program.
import { totalmem } from 'node:os';
import { UsageError } from './args.mjs';

const GB = 1024 ** 3;
/** Whoever did not move for this long may be put to sleep, when a seat is needed. */
export const SLEEPS_AFTER = 10 * 60_000;
/** The same for whoever left nothing on the page that would be lost: people of a check stand unused for most of their time, and others wait for the seat. */
export const SLEEPS_SOON = 1.5 * 60_000;

/** A browser for every gigabyte and a half of memory, or what UX_AUDIT_BROWSERS says. */
export function seats(env = process.env, total = totalmem()) {
  const said = env.UX_AUDIT_BROWSERS;
  if (!said) return Math.min(16, Math.max(4, Math.floor(total / GB / 1.5)));
  if (!/^[1-9]\d?$/.test(said) || +said > 64) throw new UsageError(`UX_AUDIT_BROWSERS is a whole number from 1 to 64, and not "${said.slice(0, 20)}"`);
  return +said;
}

/** Of those who are in ({ idle, window, real, opening }): who is put to sleep, when `need` seats are missing. */
export const toSleep = (rows, need, after = SLEEPS_AFTER) => rows.filter((r) => !r.window && !r.real && !r.opening && r.idle >= after).sort((a, b) => b.idle - a.idle).slice(0, need);

/** Whoever waits stands in the line also between two commands, as long as they ask again within this time. */
export const WAITS = 90_000;
/** How many wait before this one. `line`: [{ key, since, asked }]. Without a line the seat goes to whoever happens to ask at the right moment, and one who asks seldom waits for half an hour. */
export const inTurn = (line, key, now = Date.now()) => {
  const me = line.find((x) => x.key === key), before = (x) => x.since < me.since || (x.since === me.since && x.key < me.key);
  return line.filter((x) => x !== me && now - x.asked <= WAITS && before(x)).length;
};

/** What the page says of itself before its member sleeps: when it was loaded, how many tabs, whether a field that is seen holds something, a box was marked, a window of the page is open. Runs in the page and in each of its frames, and looks into what stands apart (shadow roots). */
export const LEFT_THERE = `() => {
  const roots = [document];
  for (const root of roots) for (const el of root.querySelectorAll('*')) if (el.shadowRoot) roots.push(el.shadowRoot);
  const seen = (el) => el.getClientRects().length > 0, all = (what) => roots.flatMap((root) => [...root.querySelectorAll(what)]).filter(seen);
  /* what a list shows by itself: what is marked in it, and otherwise its first choice, or none where several may be chosen */
  const first = (el) => { const list = [...el.options], own = list.filter((x) => x.defaultSelected); return own.length || el.multiple || el.size > 1 ? own : list.filter((x) => !x.disabled).slice(0, 1); };
  return { born: performance.timeOrigin,
    filled: all('input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=reset]):not([type=image]), textarea').some((el) => el.value !== '') || all('[contenteditable=""], [contenteditable="true"]').some((el) => el.textContent.trim() !== ''),
    marked: all('input[type=checkbox], input[type=radio]').some((el) => el.checked !== el.defaultChecked) || all('select').some((el) => { const own = first(el); return [...el.options].some((x) => x.selected && !own.includes(x)); }),
    window: all('dialog[open], [role=dialog], [role=alertdialog]').length > 0 };
}`;
/** What the page and its frames say, as one. `[null, …]`: the page itself did not answer. A frame that is gone by now says nothing. */
export const together = ([page, ...frames], tabs) => page && { tabs, born: page.born, ...Object.fromEntries(['filled', 'marked', 'window'].map((what) => [what, [page, ...frames].some((x) => x?.[what])])) };
/** Would something be lost if this member's page were loaded anew? `who.typed`: when they typed last. */
export const mayLose = (who, there) => !there || !!who.dialog || !!who.offline || !!who.turned || there.tabs > 1 || there.marked || there.window || (who.typed > there.born && there.filled);

const minutes = (ms) => Math.floor(ms / 60_000);

/** For whoever waits in vain: with no such words each one writes a loop with pauses of its own. */
export const lineWords = (ahead) => `Otherwise give the same command again at once: the command waits by itself, ${ahead ? `${ahead} wait${ahead === 1 ? 's' : ''} before you` : 'nobody waits before you'}, and your place in the line is kept for a minute and a half`;

/** `mine`: who of the same run is in. `said`: the number was said by the variable. */
export function fullWords({ inside, limit, mine, ahead = 0, said = false }) {
  const why = said ? 'UX_AUDIT_BROWSERS says so' : 'the memory of this computer carries no more';
  const of = mine.length ? `Of this run: ${mine.map((m) => `${m.member} (did not move for ${minutes(m.idle)} min)`).join(', ')}` : 'None of this run is in: they are of another check';
  return `no browser can be opened now: ${inside} browsers of the checks on this computer are in, and ${limit} fit, because ${why}. ${of}. Whoever is done should be closed ("close <name>"). ${lineWords(ahead)}`;
}

export const wakeWords = (member, idle) => `${member} was asleep: the browser was closed after ${minutes(idle)} minutes without use, because its place was needed. It is open again at the same address, with the sign-in. What was typed and not saved is gone, and what you asked for now was not done.`;
