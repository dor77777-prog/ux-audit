// What whoever goes over the screens did not get to. Another takes it up, or the report names it: a place that was left stands in a file that no reader opens.
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { isObject, readJson } from './base.mjs';
import { tablesOf } from './claims.mjs';
import { asksOf } from './reading.mjs';

const text = (v) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : '');
const names = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
const MOST = 14;
/** Acts whose "ok" is worth nothing without the thing that it was held against. */
const HELD = ['list', 'wrong', 'again'];
/** What a table of the hands holds one against the other: for these acts it says as much as `held`. */
const BY_TABLE = { sift: ['list'], probe: ['wrong'], trace: ['again'] };
const bareOf = (row, tables) => {
  if (!isObject(row) || !isObject(row.tried) || (Array.isArray(row.held) ? row.held : []).some((h) => isObject(h) && text(h.what) && text(h.against))) return [];
  const told = new Set(names(row.tables).flatMap((name) => BY_TABLE[tables.get(name)?.command] ?? []));
  return HELD.filter((act) => row.tried[act] === 'ok' && !told.has(act));
};

/** {left: [{id: "sweep-1:left-2", says}], took: Set}: every place that was left, those that were called fine and nobody says against what, and those that somebody else says they went on with. */
export function leftOf(run) {
  const folder = path.join(run, 'results'), left = [], took = new Set(), { tables } = tablesOf(run);
  for (const file of existsSync(folder) ? readdirSync(folder).filter((f) => /^sweep.*\.json$/.test(f)).sort() : []) {
    const data = readJson(path.join(folder, file), null);
    if (!isObject(data)) continue;
    names(data.not_reached).forEach((says, i) => { if (text(says)) left.push({ id: `${file.slice(0, -'.json'.length)}:left-${i + 1}`, says: text(says) }); });
    if (asksOf(run) >= 5) (Array.isArray(data.round) ? data.round : []).forEach((row, i) => {
      const bare = bareOf(row, tables);
      if (bare.length) left.push({ id: `${file.slice(0, -'.json'.length)}:bare-${i + 1}`, says: `${text(row.screen) || 'a screen'}: ${bare.join(' and ')} ${bare.length > 1 ? 'are' : 'is'} "ok", and "held" does not say against what` });
    });
    for (const id of names(data.took)) took.add(id);
  }
  return { left, took };
}

/** @param whole whether every screen was to be gone over: a check of what changed alone leaves the rest on purpose */
export function problemsOfLeft(run, data, whole) {
  const { left, took } = leftOf(run), known = new Set(left.map((l) => l.id)), out = [], said = new Set();
  if (data.not_tried !== undefined && !(Array.isArray(data.not_tried) && data.not_tried.every(isObject))) return ['not_tried: a list of {"left": ["sweep-1:left-2"], "what", "why"}'];
  (data.not_tried ?? []).forEach((row, i) => {
    for (const field of ['what', 'why']) if (!text(row[field])) out.push(`not_tried[${i}].${field}: is not written`);
    for (const id of names(row.left)) if (known.has(id)) said.add(id); else out.push(`not_tried[${i}]: ${id} is written nowhere in results/`);
  });
  const open = left.map((l) => l.id).filter((id) => !took.has(id) && !said.has(id)), many = open.length > 1;
  if (whole && asksOf(run) >= 3 && open.length) out.push(`${open.length} place${many ? 's' : ''} that a sweeper left ${many ? 'were' : 'was'} taken up by nobody: ${open.slice(0, MOST).join(', ')}${open.length > MOST ? ` and ${open.length - MOST} more ("audit.mjs claims" shows each)` : ''}. One fresh ux-sweeper gets them and writes their names in "took"; what stays after that stands in "not_tried": [{"left": ["${open[0]}"], "what": "in words of a person", "why"}]`);
  return out;
}

export function leftInWords(run) {
  const { left, took } = leftOf(run), open = left.filter((l) => !took.has(l.id)), wide = Math.max(0, ...open.map((l) => l.id.length));
  return open.length ? `\n\n${open.length} of ${left.length} places that a sweeper left, and nobody took up. A fresh one gets them, or not_tried names them:\n${open.map((l) => `${l.id.padEnd(wide)}  ${l.says}`).join('\n')}` : '';
}
