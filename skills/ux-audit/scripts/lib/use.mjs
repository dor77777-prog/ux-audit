// Everything that can be done in the product, by its map, and who did it: a person, only the round, or nobody.
// And who played in the runs before, so that the next run is played by others.
import { isObject } from './base.mjs';
import { partsOf } from './map.mjs';
import { auditOf, runsOf } from './runs.mjs';

const text = (v) => (typeof v === 'string' ? v.trim() : '');
const rows = (v) => (Array.isArray(v) ? v.filter(isObject) : []);
const names = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);

/** Whether a part says what can be done in it: {"cancel": "Cancel an order"}, or {} where one only looks. */
export const saysCan = (part) => isObject(part.can) && Object.entries(part.can).every(([key, says]) => /^[a-z0-9][a-z0-9-]*$/.test(key) && text(says));

/** All that can be done: "orders.cancel", what it is, and in which part. What is only planned cannot be done. */
export const canOf = (map) => partsOf(map).filter((p) => p.state !== 'planned' && isObject(p.can)).flatMap((p) => Object.entries(p.can).map(([key, says]) => ({ id: `${p.name}.${key}`, says: text(says), part: p.title })));

/** What was done in one audit, by people and by the round. */
export const doneIn = (data) => ({
  people: new Set(rows(data.scenarios).filter((s) => s.status !== 'untested').flatMap((s) => names(s.did))),
  round: new Set(rows(data.round).flatMap((r) => names(r.did))),
  sent: new Set(rows(data.scenarios).filter((s) => s.status !== 'untested').flatMap((s) => names(s.sent))),
});

/** What can be done, divided by who did it. */
export function useOf(map, done) {
  const all = canOf(map), left = all.filter((c) => !done.people.has(c.id)), idle = left.filter((c) => !done.sent.has(c.id));
  // whoever was sent there and did not arrive says something of the product; where nobody was sent, that is said of the check
  return { all, people: all.filter((c) => done.people.has(c.id)), lost: left.filter((c) => done.sent.has(c.id)), round: idle.filter((c) => done.round.has(c.id)), nobody: idle.filter((c) => !done.round.has(c.id)) };
}

/** The audits of the runs that were reported, from the first to the last; with `before`, only those that were opened before it. */
export function auditsOf(home, before) {
  const all = runsOf(home), at = before ? all.findIndex((r) => r.folder === before) : -1;
  return (at < 0 ? all : all.slice(0, at)).filter((r) => r.reported).flatMap((r) => {
    try {
      return [{ number: r.number, data: auditOf(r.folder) }];
    } catch {
      return [];
    }
  });
}

/** What was done over all the runs together. */
export function doneEver(audits) {
  const each = audits.map((a) => doneIn(a.data));
  return { people: new Set(each.flatMap((d) => [...d.people])), round: new Set(each.flatMap((d) => [...d.round])), sent: new Set(each.flatMap((d) => [...d.sent])) };
}

/** The name of a person: "Dana, 58, first day" is Dana. Whoever is called only by a role has none. */
export function nameOf(s) {
  const name = text(s.persona).split(/[,;:(]/)[0].trim();
  return name === text(s.role) ? '' : name;
}

/** In which run each name was met last. */
export const metOf = (audits) => new Map(audits.flatMap((a) => rows(a.data.scenarios).map((s) => [nameOf(s), a.number])).filter(([name]) => name));

const some = (list, most) => `${list.slice(0, most).join(', ')}${list.length > most ? ` and ${list.length - most} more` : ''}`;
const called = (c) => `${c.id} (${c.says})`;

/** For whoever plans the next run: what is still untouched, and who was here already. */
export function useInWords(map, audits) {
  const use = map && useOf(map, doneEver(audits));
  if (!audits.length || !use?.all.length) return [];
  return [
    ...(use.nobody.length ? [`nobody ever did these, ${use.nobody.length} of ${use.all.length} things that can be done here:`, `  ${some(use.nobody.map(called), 80)}`] : []),
    ...(use.lost.length ? [`sent there and did not get to it: ${some(use.lost.map(called), 40)}`] : []),
    ...(use.round.length ? [`only the round went over these, and no person ever did: ${some(use.round.map(called), 40)}`] : []),
  ];
}
export function metInWords(audits) {
  const lines = audits.slice(-4).flatMap((a) => rows(a.data.scenarios).filter((s) => s.status !== 'untested').map((s) => `  run ${a.number}: ${text(s.persona)} | ${text(s.role)}, ${text(s.device)} | ${text(s.goal)}`));
  return lines.length ? ['who played before. This run takes other people and other jobs; only the backbone and the jobs of the panel may come again, in other hands:', ...lines.slice(-60)] : [];
}
