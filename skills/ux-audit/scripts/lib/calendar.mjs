// What the work of a product has every day, every week, at the end of a month and once a year: each line was played by somebody, or says why not.
import { isObject } from './base.mjs';
import { clockOf, copiesOf, marksOf } from './clock/record.mjs';
import { wordsOf } from './words.mjs';
import { PERIODS } from './work.mjs';

const text = (v) => (typeof v === 'string' ? v.trim() : ''), texts = (v) => (Array.isArray(v) ? v.map(text).filter(Boolean) : []);

/** The lines in the order of their periods. Whatever is not whole is left to "check". */
export const calendarOf = (data) => (Array.isArray(data?.calendar) ? data.calendar : []).filter((l) => isObject(l) && PERIODS.includes(l.every) && text(l.what))
  .map((l) => ({ every: l.every, what: text(l.what), who: texts(l.who), played: texts(l.played), not: text(l.not), moved: text(l.moved), clock: l.clock === true })).sort((a, b) => PERIODS.indexOf(a.every) - PERIODS.indexOf(b.every));

/** A line that only the clock of the server does, and was played, says how far that clock was moved (audit.mjs clock). A move counts when a server took it: one
 * ran with the clock then, or was started while the move stood. What somebody wrote there stays. */
export function movedOf(run, data) {
  if (!Array.isArray(data.calendar)) return data;
  const taken = [undefined, ...copiesOf(run)].flatMap((copy) => {
    const { moves } = clockOf(run, copy), marks = marksOf(run, copy), until = (i) => Date.parse(moves[i + 1]?.at ?? '') || Infinity;
    return moves.filter((m, i) => m.asked !== 'now' && (m.took > 0 || marks.some((k) => k.at >= Date.parse(m.at) && k.at < until(i))));
  });
  if (!taken.length) return data;
  const said = wordsOf(data.language).say('clock_moved', { day: taken.map((m) => String(m.to).slice(0, 10)).sort().at(-1) });
  for (const line of data.calendar) if (isObject(line) && line.clock === true && texts(line.played).length && !text(line.moved)) line.moved = said;
  return data;
}

/** @param asked whether this run has to have the list at all */
export function problemsOfCalendar(data, scenarios, asked) {
  if (data.calendar === undefined && !asked) return [];
  if (!Array.isArray(data.calendar) || !data.calendar.length) return ['calendar: what the work of this product has every day, every week, at the end of a month and once a year, [{"every", "what", "who", "played" | "not"}] (references/testers.md, "The work of a month")'];
  const out = [], byId = new Map(scenarios.map((s) => [s.id, s]));
  data.calendar.forEach((l, i) => {
    const at = `calendar[${i}]`, say = (right, words) => { if (!right) out.push(`${at}${words}`); };
    if (!isObject(l)) return say(false, ': {"every", "what", "who", "played" | "not"}');
    say(PERIODS.includes(l.every), `.every: one of ${PERIODS.join(', ')} (a season goes under year)`);
    say(text(l.what), '.what: the thing itself, in words of whoever does it');
    say(texts(l.who).length, '.who: the roles that have a part in it');
    say(texts(l.played).length ? !text(l.not) : text(l.not), ': "played": the scenarios in which it was done, or "not": why nobody did it. One of the two');
    const idle = texts(l.played).filter((id) => !byId.has(id) || byId.get(id).status === 'untested');
    say(!idle.length, `.played: ${idle.join(', ')} did not play`);
    if (l.clock === true && texts(l.played).length) say(text(l.moved), '.moved: only the clock of the server does this. How was the clock of that copy moved, or its records made old? It was not: "not" in the place of "played"');
  });
  if (!asked) return out;
  const names = { month: 'a month', year: 'a year' }, bare = Object.keys(names).filter((every) => !data.calendar.some((l) => l?.every === every));
  if (bare.length) out.push(`calendar: nothing of ${bare.map((e) => names[e]).join(', ')}: what is closed, counted, summed, renewed or copied then. This product has no such thing: a line that says so, with "not"`);
  const has = new Set(data.calendar.flatMap((l) => texts(l?.who))), without = [...new Set((Array.isArray(data.coverage) ? data.coverage : []).map((c) => text(c?.role)).filter((role) => role && !has.has(role)))];
  if (without.length) out.push(`calendar: ${without.join(', ')} stand${without.length === 1 ? 's' : ''} in no line, and every role has a part in the work over time`);
  return out;
}
