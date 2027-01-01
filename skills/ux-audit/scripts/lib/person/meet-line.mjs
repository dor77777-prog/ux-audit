// The queue of a meeting while it is played (`meet`): what is not found, or does nothing, gives its place to the next act in the line behind, so that the few records of the check go to
// what matters. Nothing here opens a browser. `t` is the table of the meeting: { plan, spare, queue, not, records }.
import { actInWords, actsOf, planOf } from './meet-plan.mjs';

const OLD = 6, ENOUGH = 4, MOST = 6;
/** What the first one does, with as many acts of the second as are open at once. */
export const inPieces = ({ first, thens }) => Array.from({ length: Math.ceil(thens.length / OLD) }, (_, i) => ({ first, thens: thens.slice(i * OLD, (i + 1) * OLD) }));

/** Out of everything that is still to come. */
function drop(t, out) {
  const kept = (list) => list.filter((x) => !out(x.first)).map((x) => ({ ...x, thens: x.thens.filter((a) => !out(a)) })).filter((x) => x.thens.length);
  t.queue = kept(t.queue);
  t.spare = kept(t.spare ?? []);
  for (const k of ['alone', 'solo', 'together']) if (t[k]) t[k] = t[k].filter((a) => !out(a));
}
/** The next one takes its place, before what ends the record. What is of the parent, or only writes into a field, is taken where there is little else. */
function take(t, rows) {
  const at = (list) => { const i = list.findIndex((x) => x.first.rank > 1); return i < 0 ? list.length : i; };
  t.plan.splice(at(t.plan), 0, ...rows);
  t.queue.splice(at(t.queue), 0, ...rows.flatMap(inPieces));
}
function next(t) {
  const alive = t.plan.filter((r) => !t.passed?.includes(r.first.id)).length, i = (t.spare ?? []).findIndex((r) => !(r.first.aside || r.first.writes) || alive < ENOUGH);
  if (i < 0 || (t.added ?? 0) >= MOST) return;
  t.added = (t.added ?? 0) + 1;
  take(t, t.spare.splice(i, 1));
}

/** This act was not found on a record. True where that came three times running: then it is a fault of ours, and it is tried no more. */
export function notFound(t, act) {
  const n = ((t.missed ??= {})[act.id] ?? 0) + 1;
  t.missed[act.id] = n;
  if (n < 3) return false;
  const first = t.plan.some((r) => r.first.id === act.id);
  drop(t, (a) => a.id === act.id);
  t.not.push({ first: act.key, says: `${actInWords(act)}: not found on three records running, though it was read on the first one. That is a fault of meet and not of the product; the records are kept for the rest` });
  if (first) { (t.passed ??= []).push(act.id); next(t); }
  return true;
}
export const wasFound = (t, act) => { if (t.missed) delete t.missed[act.id]; };

/**
 * An act of the first left the record as it was: the next one is played in its place. `nothing`: not even the server was asked, and then the others of the same row are not tried one by
 * one, and the second one does not try it either. `refused`: the product did not take what was put, and another field of the same form is tried once. `opened`: what stands there since it was pressed; a form is played in its place.
 */
export function passOver(t, first, { nothing = false, refused = false, opened = [] } = {}) {
  const by = { key: first.key, n: first.n, words: first.words, page: first.page }, inside = first.open || !opened.length ? [] : actsOf([], [{ by, controls: opened.map((c) => ({ ...c, page: first.page })) }]).filter((a) => a.how !== 'press' || a.item);
  const hers = [...new Map(t.plan.flatMap((r) => r.thens).map((a) => [a.id, a])).values()].filter((a) => a.id !== first.id), row = (a) => nothing && !inside.length && first.group !== undefined && a.group === first.group && a.page === first.page && a.rank < 2;
  (t.passed ??= []).push(first.id);
  if (nothing) drop(t, (a) => a.id === first.id || row(a)); else { t.queue = t.queue.filter((x) => x.first.id !== first.id); }
  const field = refused && first.how === 'save' && !t.plan.some((r) => r.instead === first.form) && hers.find((a) => a.how === 'save' && !a.early && a.page === first.page && a.form === first.form && a.open?.key === first.open?.key && a.key !== first.key);
  /* what is changed in place comes first of all */
  if (field) { const [line] = planOf({ ben: [field], ann: hers.filter((a) => !a.early).concat(first), records: t.records.length, most: 6 }); t.plan.unshift({ ...line, instead: first.form }); t.queue.unshift(...inPieces(line)); return undefined; }
  if (!inside.length) return next(t);
  take(t, [...planOf({ ben: inside, ann: [...inside, ...hers], records: t.records.length, most: 12 })].slice(0, 2));
}
