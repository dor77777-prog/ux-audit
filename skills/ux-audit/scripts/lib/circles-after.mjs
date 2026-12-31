// What comes after a run with circles: the next run hears which nobody walked, and after a change one circle is played,
// the one that passes the most of what the change touches, as the last run walked it.
// Nothing here imports the commands of the circles: `touched` uses this, and they use `touched`.
import path from 'node:path';
import { isObject, readJson } from './base.mjs';

const byCode = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const rows = (v) => (Array.isArray(v) ? v.filter(isObject) : []);
const strings = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
const partOfDeed = (id) => id.slice(0, id.lastIndexOf('.'));
const numberOf = (id) => Number(/^C(\d+)$/.exec(String(id))?.[1] ?? 0);

/** In the order in which the writer of circles.json put the things that change. */
export const inOrder = (table, part) => { const at = Object.keys(table.vary ?? {}); return Object.keys(part).sort((a, b) => at.indexOf(a) - at.indexOf(b) || byCode(a, b)); };
export const circleWith = (table, c) => inOrder(table, c.with ?? {}).map((name) => `${table.vary?.[name]?.says ?? name}: ${table.vary?.[name]?.values?.[c.with[name]] ?? c.with[name]}`).join(' · ');

/** The circles.json of a folder, or an empty one where it has none or it cannot be read: what comes later goes on without it. */
export const circlesKept = (folder) => {
  try {
    const data = readJson(path.join(folder, 'circles.json'), {});
    return isObject(data) ? data : {};
  } catch {
    return {};
  }
};

/**
 * What the last run that says what came of its circles left unwalked: not played, or stopped on the way.
 * `runs` are those of the home with what they hold, in their order. Returns [{id, says, stopped, why, run}].
 */
export function unwalked(runs) {
  for (const run of [...runs].reverse()) {
    const table = circlesKept(run.folder), circles = rows(table.circles), played = rows(run.data.circles), not = isObject(run.data.not_done) ? run.data.not_done : {};
    if (!circles.some((c) => Object.hasOwn(not, c.id) || played.some((p) => p.id === c.id))) continue;
    return circles.flatMap((c) => {
      const row = played.find((p) => p.id === c.id), stopped = row?.ended === 'stopped';
      if (row ? !stopped : !Object.hasOwn(not, c.id)) return [];
      return [{ id: c.id, says: circleWith(table, c), stopped, why: String((stopped ? row.stopped : not[c.id]) ?? '').trim(), run: run.run }];
    });
  }
  return [];
}

export const unwalkedInWords = (left) => (left.length ? [
  `circles that nobody walked, or that stopped (run ${left[0].run}):`,
  ...left.map((c) => `  ${c.id}  ${c.says} (${c.stopped ? `stopped: ${c.why}` : c.why})`),
] : []);

/**
 * `runs` are those of the home with what they hold, in their order; `touched` the names of the parts that the change touches.
 * Null where the last run that played had no circles, or none of them passes there.
 */
export function circleToPlay(runs, touched) {
  const last = [...runs].reverse().find((r) => rows(r.data.scenarios).length), circles = rows(last?.data.circles);
  if (!circles.length) return null;
  const scenarios = rows(last.data.scenarios);
  const each = circles.map((c) => {
    const ids = new Set(rows(c.stations).map((s) => s.who));
    const people = scenarios.filter((s) => ids.has(s.id) || s.circle === c.id);
    const papers = [...new Set([...people.flatMap((s) => Object.keys(isObject(s.papers) ? s.papers : {})), ...rows(c.papers).map((p) => p.paper)].filter((p) => typeof p === 'string'))].sort(byCode);
    const passed = new Set([...people.flatMap((s) => [...strings(s.did), ...strings(s.sent)]), ...papers].map(partOfDeed));
    return { id: c.id, people, papers, parts: [...passed].filter((p) => touched.has(p)).sort(byCode) };
  }).filter((c) => c.parts.length).sort((a, b) => b.parts.length - a.parts.length || numberOf(a.id) - numberOf(b.id));
  if (!each.length) return null;
  const [best] = each, table = readJson(path.join(last.folder, 'circles.json'), {}), written = rows(table.circles).find((c) => c.id === best.id);
  return { id: best.id, says: written ? circleWith(table, written) : '', parts: best.parts, people: best.people.map((s) => ({ id: s.id, persona: String(s.persona ?? '') })), papers: best.papers };
}

export const circleInWords = (c) => [
  '', `one circle to play: ${c.id}${c.says ? ` (${c.says})` : ''}, which passes ${c.parts.join(', ')}`,
  `  its people: ${c.people.map((p) => `${p.id} (${p.persona})`).join(', ')}`,
  ...(c.papers.length ? [`  its papers: ${c.papers.join(', ')}`] : []),
];
