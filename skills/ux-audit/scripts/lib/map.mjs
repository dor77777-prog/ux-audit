// The map of a product: the parts that a person can come to, what each is for, who works in it, and who has already played there.
// Reading makes the frame. What each part is for, only whoever looked at it can say, and that is written in by Claude and stays.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { Problem, clock, isObject, readJson, writeJson } from './base.mjs';
import { alone } from './lock.mjs';
import { look } from './look.mjs';
import { openProject } from './look/files.mjs';
import { pagesOf } from './look/pages.mjs';
import { recordsLike, recordsOf } from './look/records.mjs';
import { commitOf } from './repo.mjs';
import { auditOf, runsOf } from './runs.mjs';

export const PART_STATES = ['built', 'half', 'planned'];
/** Up to this many parts one run plays the whole; above it, in waves. */
const SMALL = 12, A_WAVE = 10;
const SAYS = 'Made by "audit.mjs map" from the project itself; made again, it adds what is new and keeps what was written. For each part write: title (as the report calls it), for (one line), who (roles), records, from and to (the parts that its record comes from and goes to), state (built, half, planned), can (everything that a person can do there, {"cancel": "Cancel an order"}, and {} where one only looks). No part of the product: "drop": "why". Belongs to another: "into": "its name".';

const fileOf = (home) => path.join(home, 'map.json');
const text = (v) => (typeof v === 'string' ? v.trim() : '');
const list = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);

/** The map as it is kept, or null where none was made. */
export function mapOf(home) {
  if (!existsSync(fileOf(home))) return null;
  const map = readJson(fileOf(home));
  if (!isObject(map) || !isObject(map.parts) || !Object.values(map.parts).every(isObject)) throw new Problem(`${fileOf(home)} is not a map: {"parts": {"name": {…}}}. Nothing was changed.`);
  return map;
}

/** The parts that count, each with its name: not dropped, not joined to another, and still there. */
export const partsOf = (map) => (map ? Object.entries(map.parts).filter(([, p]) => !text(p.drop) && !text(p.into) && !p.gone).map(([name, p]) => ({ ...p, name, title: text(p.title) || name })) : []);
export const described = (part) => Boolean(text(part.for) && PART_STATES.includes(part.state));

/** For each part, the last run in which somebody did a job there. */
export function played(home, parts) {
  const last = new Map();
  for (const run of runsOf(home).filter((r) => r.reported)) {
    let data;
    try {
      data = auditOf(run.folder);
    } catch {
      continue;
    }
    for (const row of [].concat(data.coverage ?? [])) for (const part of parts) if (isObject(row?.areas) && [part.title, part.name].some((n) => row.areas[n] === 'played')) last.set(part.name, { run: run.run, at: String(run.about.at ?? data.date ?? '').slice(0, 10), number: run.number });
  }
  return last;
}

export function makeMap(root, home, avoid) {
  return alone(home, () => {
    const old = mapOf(home), closed = avoid ?? list(old?.avoid), p = openProject(root, closed);
    const pages = pagesOf(p), records = recordsOf(p), parts = {}, fresh = [];
    for (const [name, part] of Object.entries(old?.parts ?? {})) parts[name] = { ...part };
    const now = new Map();
    for (const { part, page } of pages) now.set(part, [...(now.get(part) ?? []), page].sort());
    for (const name of [...now.keys()].sort()) {
      if (!parts[name]) {
        fresh.push(name);
        parts[name] = { title: '', for: '', who: [], records: recordsLike(name, records), from: [], to: [], state: '', can: null };
      }
      parts[name].pages = now.get(name);
      delete parts[name].gone;
    }
    // a part that has no pages was written by hand, and only its writer knows whether it is still there
    for (const [name, part] of Object.entries(parts)) if (part.pages && !now.has(name)) part.gone = true;
    const map = { says: SAYS, made: { at: clock().minute, commit: commitOf(root)?.commit ?? null }, avoid: closed, roles: look(root, closed).roles.map((r) => r.value), records, parts };
    writeJson(fileOf(home), map);
    return { file: fileOf(home), map, fresh };
  });
}

const A_SHARE = 16;
/** How much there is to do in a part. Where one only looks there is something to look at. */
export const loadOf = (part) => Math.max(1, isObject(part.can) ? Object.keys(part.can).length : 0);
/** How many go over the screens of these parts. Each of them works about as long whatever it was given, so the product says it and not whoever leads. */
export const sweepersFor = (parts) => Math.min(parts.length, Math.max(2, Math.ceil(parts.reduce((n, p) => n + loadOf(p), 0) / A_SHARE)));

/** How many people a full run of this product needs, and in how many waves they come. */
export function sizeOf(map) {
  const built = partsOf(map).filter((p) => p.state !== 'planned'), parts = built.length, roles = map.roles.length;
  if (parts <= SMALL) return { parts, roles, waves: 1, scenarios: null };
  const scenarios = Math.min(40, Math.max(16, roles + Math.ceil(parts / 3) + 4));
  // beside whoever plays: those who go over the screens, one who asks what is needed for every eight, one for the lists and one for the rules, and those who read and repeat
  const agents = scenarios + sweepersFor(built) + Math.ceil(parts / 8) + 12;
  return { parts, roles, waves: Math.ceil(scenarios / A_WAVE), scenarios, agents: Math.round(agents / 10) * 10 };
}

const shorten = (names, most = 40) => `${names.slice(0, most).join(', ')}${names.length > most ? ` and ${names.length - most} more` : ''}`;

/** What no run has played yet, and what was played the longest ago. */
export function waiting(home, map) {
  const parts = partsOf(map).filter((p) => p.state !== 'planned'), last = played(home, parts);
  return { never: parts.filter((p) => !last.has(p.name)).map((p) => p.title), old: parts.filter((p) => last.has(p.name)).sort((a, b) => last.get(a.name).number - last.get(b.name).number).map((p) => `${p.title} (${last.get(p.name).at})`), last };
}

export function mapInWords({ file, map, fresh }, home, use = []) {
  const parts = partsOf(map), { never, last } = waiting(home, map), size = sizeOf(map);
  const gone = Object.entries(map.parts).filter(([, p]) => p.gone && !text(p.drop)).map(([name]) => name), unsaid = parts.filter((p) => !described(p)).map((p) => p.name), mute = parts.filter((p) => described(p) && p.state !== 'planned' && !isObject(p.can)).map((p) => p.name);
  const shown = new Set(parts.flatMap((p) => list(p.records))), nowhere = map.records.filter((r) => !shown.has(r));
  const rows = parts.map((p) => [p.name + (p.title !== p.name ? ` (${p.title})` : ''), String(list(p.pages).length || '-'), text(p.state) || '?', last.get(p.name)?.at ?? 'never', shorten(list(p.who), 6)]);
  const heads = ['part', 'pages', 'state', 'played', 'who'], wide = heads.map((h, i) => Math.min(46, Math.max(h.length, ...rows.map((r) => r[i].length))));
  return [
    `map: ${file}`,
    `${parts.length} parts, ${parts.reduce((n, p) => n + list(p.pages).length, 0)} pages, ${map.roles.length} roles${map.roles.length ? ` (${shorten(map.roles, 14)})` : ''}, ${map.records.length} records`,
    '',
    ...[heads, ...rows].map((r) => r.map((c, i) => c.padEnd(wide[i])).join('  ').trimEnd()),
    '',
    ...(fresh.length && Object.keys(map.parts).length > fresh.length ? [`New since the last map: ${shorten(fresh)}`] : []),
    ...(gone.length ? [`Gone from the project: ${shorten(gone)}`] : []),
    ...(unsaid.length ? [`Not described yet (${unsaid.length}): ${shorten(unsaid)}`, '  Write in map.json for each: title, for, who, records, from, to, state, can. No part of the product: "drop": "why". Belongs to another: "into": "its name".'] : []),
    ...(mute.length ? [`Not said yet what can be done there (${mute.length}): ${shorten(mute)}`, '  "can": {"cancel": "Cancel an order"}, every deed that a screen of it offers, and {} where one only looks.'] : []),
    ...(nowhere.length ? [`Records that no part shows by its name (${nowhere.length}): ${shorten(nowhere, 60)}`, '  Each stands inside a part under another name, or is kept and shown to nobody: a part that is half built.'] : []),
    ...(never.length && last.size ? [`No run has played yet: ${shorten(never)}`] : []),
    ...use,
    `A full run here: ${size.scenarios ? `about ${size.scenarios} scenarios, in ${size.waves} waves, some ${size.agents} agents` : '12 to 16 scenarios, in one wave'}`,
    ...(size.scenarios ? ['  One of fifty parts took an hour and a quarter, and twice of the plan of Claude that a product of twelve parts takes. Say that in the person\'s language before anybody plays, and ask: everything now, or the parts that matter most now and the rest in the next run, which begins with them. They said it already in their request: no question. Nobody there to answer: everything.'] : []),
  ].join('\n');
}
