// The parts of the map, dealt among those who go screen by screen.
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { Problem, isObject, readJson, writeJson } from './base.mjs';
import { mapOf, partsOf, sweepersFor } from './map.mjs';
import { asksOf } from './reading.mjs';
import { DEALT } from './second.mjs';

const MOST = 14;

const text = (v) => (typeof v === 'string' ? v.trim() : '');
const rows = (v) => (Array.isArray(v) ? v.filter(isObject) : []);
const order = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

const mapOfRun = (run) => readJson(path.join(run, 'map.json'), null) ?? mapOf(path.dirname(path.dirname(run)));
const toDeal = (map) => partsOf(map).filter((p) => p.state !== 'planned');
const keptIn = (run) => readJson(path.join(run, 'share.json'), null);

/** The files of results/ that those who go over the screens wrote, by their names. */
function sweeperFiles(run) {
  const folder = path.join(run, 'results');
  return new Map((existsSync(folder) ? readdirSync(folder).filter((f) => /^sweep.*\.json$/.test(f)).sort() : []).map((f) => [f.slice(0, -'.json'.length), readJson(path.join(folder, f), null)]));
}

/** Parts stay whole: the heaviest first, each to the share that is the lightest so far. */
function dealParts(parts, many) {
  const load = (p) => Math.max(1, p.deeds), shares = Array.from({ length: many }, () => ({ load: 0, parts: [] }));
  for (const p of [...parts].sort((a, b) => load(b) - load(a) || order(a.name, b.name))) {
    const to = shares.reduce((least, s) => (s.load < least.load ? s : least));
    to.parts.push(p);
    to.load += load(p);
  }
  return shares.map((s) => s.parts);
}

/** The parts that were asked for, by their names in the map or their titles. */
function chosen(all, asked) {
  if (asked === undefined) return all;
  const words = String(asked).split(',').map((w) => w.trim()).filter(Boolean);
  const strange = words.filter((w) => !all.some((p) => p.name === w || p.title === w));
  if (strange.length || !words.length) throw new Problem(`share --parts: ${strange.join(', ') || 'no name'} is no part that can be gone over. There are: ${all.map((p) => p.name).join(', ')}`);
  return all.filter((p) => words.includes(p.name) || words.includes(p.title));
}

/**
 * Deals the parts of a run and keeps what was dealt in share.json. What was dealt once keeps its share and its name, so that
 * asking again, in a later wave or after a conversation was cut, sends nobody out twice.
 * {shares, second, before}: "before" when the second look was named by an earlier call.
 */
export function share(run, { parts: asked } = {}) {
  const map = mapOfRun(run);
  if (!map) throw new Problem('share: there is no map yet. audit.mjs map makes it, and each part is then described');
  const built = chosen(toDeal(map), asked), parts = built.map((p) => ({ name: p.name, title: p.title, deeds: isObject(p.can) ? Object.keys(p.can).length : 0 }));
  if (!parts.length) throw new Problem('share: the map has no part to go over');

  const old = keptIn(run), held = old?.shares ?? [], dealt = new Set(held.flatMap((s) => s.parts.map((p) => p.name)));
  const names = [...sweeperFiles(run).keys(), ...[...held, ...(old?.second ?? [])].map((s) => s.name)];
  let last = Math.max(0, ...names.map((name) => Number(/^sweep-(\d+)$/.exec(name)?.[1] ?? 0)));
  const next = () => `sweep-${last += 1}`;

  const fresh = parts.filter((p) => !dealt.has(p.name));
  const made = (fresh.length ? dealParts(fresh, sweepersFor(built.filter((p) => !dealt.has(p.name)))) : []).map((own) => ({ name: next(), deeds: own.reduce((n, p) => n + p.deeds, 0), parts: own }));
  const second = old?.second ?? DEALT.map((acts) => ({ name: next(), acts }));
  writeJson(path.join(run, 'share.json'), { shares: [...held, ...made], second });
  const wanted = new Set(parts.map((p) => p.name));
  return { shares: [...held.filter((s) => s.parts.some((p) => wanted.has(p.name))), ...made], second, before: Boolean(old?.second) };
}

export function shareInWords({ shares, second, before }) {
  const wide = Math.max(...shares.map((s) => s.name.length));
  const deeds = (n) => `${n} deed${n === 1 ? '' : 's'}`;
  return [
    ...shares.map((s) => `${s.name.padEnd(wide)}  ${s.parts.map((p) => (p.title === p.name ? p.name : `${p.title} (${p.name})`)).join(', ')}: ${deeds(s.deeds)}`),
    shares.length > 1 ? `All ${shares.length} go out in the first minutes, together, before the second look.` : 'It goes out in the first minutes, before the second look.',
    `${before ? 'The second look was named before' : 'The second look, three more, over all the places'}: ${second.map((s) => `${s.name} (${s.acts.join(', ')})`).join(' | ')}`,
  ].join('\n');
}

/** What not_tried may call a part. */
export const partNames = (run) => toDeal(mapOfRun(run)).map((p) => `part:${p.name}`);

/**
 * The parts that no file of the first round has a row for.
 * @param said what not_tried names
 */
export function problemsOfShare(run, data, said) {
  if (asksOf(run) < 9) return [];
  const map = mapOfRun(run), files = sweeperFiles(run);
  if (!map || !files.size) return [];
  const kept = keptIn(run);
  if (!kept) return ['nobody dealt the parts of the map among those who go over the screens: "audit.mjs share" deals them (with "--parts" for an area), and says how many go out and what each one gets'];
  const later = new Set(kept.second.map((s) => s.name));
  const first = [...files].filter(([name, file]) => !later.has(name) && file?.acts === undefined).flatMap(([, file]) => rows(file?.round));
  const screens = new Set(first.map((row) => text(row.screen)).filter(Boolean));
  // a file of a sweeper need not name the part: a deed of the part says it, or what audit.json says of the same screen
  const placed = [...first, ...rows(data.round).filter((row) => screens.has(text(row.screen)))];
  const has = (p) => placed.some((row) => [p.name, p.title].includes(row.part)) || first.some((row) => [p.name, p.title].includes(text(row.screen)) || (Array.isArray(row.did) ? row.did : []).some((id) => String(id).startsWith(`${p.name}.`)));
  const owner = new Map(kept.shares.flatMap((s) => s.parts.map((p) => [p.name, s.name])));
  const idle = isObject(data.not_played) ? data.not_played : {};
  // in an area only what was dealt is asked for: the rest was left on purpose
  const asked = toDeal(map).filter((p) => owner.has(p.name) || (data.mode === 'full' && !text(idle[p.title] ?? idle[p.name])));
  const open = asked.filter((p) => !said.has(`part:${p.name}`) && !has(p)), one = open.length === 1;
  if (!open.length) return [];
  return [`${open.length} part${one ? ' has' : 's have'} no row from whoever went over the screens: ${open.slice(0, MOST).map((p) => `${p.title} (${owner.get(p.name) ?? 'dealt to nobody'})`).join(', ')}${open.length > MOST ? ` and ${open.length - MOST} more` : ''}. A fresh ux-sweeper gets them and writes a row for each of their screens, with "did" (a row that is there and was not matched gets its "part" in "round" of audit.json); what stays stands in "not_tried": [{"left": ["part:${open[0].name}"], "what": "in words of a person", "why"}]`];
}
