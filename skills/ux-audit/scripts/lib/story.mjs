// The account of a story over days: one record that lives through several roles and days, what is owed in it, by whom, and who should know. This file reads the account out of what
// was written (story-keep.mjs): what is open now, where one looks, and what is to be looked at after the last thing that happened. What is concluded stands in story-judge.mjs.
//
// An answer belongs to its moment. "It waits" was right as long as the thing was open, and is a fault after it was settled: so each question belongs to the act that it was asked
// after, and what has happened since does not change what was seen then.

export const TURNS = ['ordinary', 'cancelled', 'part', 'refused', 'silent', 'twice', 'changed'];

export const fold = (v) => String(v ?? '').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
export const sameName = (a, b) => fold(a) === fold(b);
export const has = (list, name) => (list ?? []).some((x) => sameName(x, name));

/** What makes a question this question: the same one asked again keeps its number. */
const keyOf = (q) => JSON.stringify([q.ask, fold(q.at), fold(q.as), q.lines ?? [], q.act ?? null, q.sum ?? null]);

/** Whether what was asked says something of the account that does not hold any more within the same act: a line that was forgotten and written a moment later. */
function overtaken(q, event, state) {
  if (event.kind === 'places') return q.ask === 'where' ? sameName(q.as, event.as) : q.ask === 'list' ? !event.own : q.ask === 'over' && !q.at && Boolean(event.own);
  if (q.ask === 'waits') return event.kind === 'done' || q.lines.includes(event.line);
  if (['open', 'where', 'list'].includes(q.ask) && q.lines?.includes(event.line)) return true;
  return ['over', 'list'].includes(q.ask) && ![...state.lines.values()].some((l) => l.open);
}

/** The whole story as it stands now. */
export function stateOf(story) {
  const [opened, ...rest] = story.events;
  const state = { id: story.id, record: opened.record, turn: opened.turn, says: opened.says ?? '', by: opened.by ?? '', day: opened.day ?? 1, acts: [], lines: new Map(), places: [], sums: [], asked: [] };
  /**
   * The lines as they stand when an act is over: what was asked after it is held against these, and not against those of today. `quiet`: nothing was left to look at then.
   * A question that was asked and is needed no more, because a place was named later, goes: else it would be told the next day as one that nobody looked at.
   */
  const settle = () => {
    const last = state.acts[state.acts.length - 1];
    if (!last) return;
    const needed = new Set(wanted(state).map((q) => q.key));
    state.asked = state.asked.filter((q) => q.after !== last.n || needed.has(keyOf(q)));
    Object.assign(last, { lines: new Map([...state.lines].map(([name, l]) => [name, { ...l }])), quiet: !needed.size });
  };
  /** The act that this belongs to: the last one, or a new one when it says that something else happened. */
  const actOf = (e) => {
    const last = state.acts[state.acts.length - 1];
    state.day = Math.max(state.day, e.day ?? 0);
    if (last && (!e.did || (last.day === state.day && sameName(last.did, e.did)))) { last.by ||= e.by ?? ''; last.knows.push(...(e.knows ?? []).filter((k) => e.kind !== 'owes' && !has(last.knows, k))); return last; }
    settle();
    state.acts.push({ n: state.acts.length, day: state.day, did: e.did ?? '', by: e.by ?? '', knows: e.kind === 'owes' ? [] : [...e.knows ?? []], moved: [] });
    return state.acts[state.acts.length - 1];
  };
  for (const e of rest) {
    if (e.kind === 'did') actOf(e);
    if (e.kind === 'owes') {
      const act = actOf(e), old = state.lines.get(e.line), given = Object.fromEntries(['who', 'to', 'what', 'amount', 'knows'].filter((k) => e[k] !== undefined).map((k) => [k, e[k]]));
      const was = old?.open && given.amount !== undefined && old.amount !== undefined && old.amount !== given.amount ? [...old.was, old.amount] : old?.was ?? [];
      state.lines.set(e.line, { name: e.line, knows: [], ...old, ...given, was, open: true, since: old?.open ? old.since : act.n, settled: undefined });
      act.moved.push({ line: e.line, how: old?.open ? 'changed' : 'owes', amount: e.amount });
    }
    if (e.kind === 'done' && state.lines.has(e.line)) {
      const act = actOf(e), line = state.lines.get(e.line), part = e.amount !== undefined && line.amount !== undefined && e.amount < line.amount;
      if (part) Object.assign(line, { was: [...line.was, line.amount], amount: cents(line.amount - e.amount) }); else Object.assign(line, { open: false, settled: act.n });
      act.moved.push({ line: e.line, how: part ? 'part' : 'done', amount: e.amount });
    }
    if (e.kind === 'places') {
      for (const at of e.places ?? []) {
        if (e.sum) state.sums.push({ at, as: e.as, sum: e.sum });
        const known = state.places.find((p) => sameName(p.at, at) && sameName(p.as, e.as));
        if (known) known.own ||= Boolean(e.own); else state.places.push({ at, as: e.as, own: Boolean(e.own), after: state.acts.length - 1 });
      }
    }
    const now = state.acts.length - 1;
    if (['owes', 'done', 'places'].includes(e.kind)) state.asked = state.asked.filter((q) => q.after !== now || !overtaken(q, e, state));
    if (e.kind === 'ask') for (const q of e.questions ?? []) state.asked.push({ ...q, after: now, day: state.day });
    if (e.kind === 'saw') { const q = state.asked.find((x) => x.n === e.n); if (q) q.said = { is: e.is, words: e.words, amount: e.amount, rows: e.rows, shot: e.shot }; }
  }
  settle();
  return state;
}

/** Money is counted in cents, and a sum of them is no 79.99999. */
export const cents = (n) => Math.round(n * 100) / 100;

const openOf = (state) => [...state.lines.values()].filter((l) => l.open);
/** Who should know that this is open: whoever has to do it always. */
export const shouldKnow = (line) => [line.who, ...line.knows ?? []].filter((r, i, all) => r && all.findIndex((x) => sameName(x, r)) === i);

/**
 * What is to be looked at after the last thing that happened, place by place, so that each page is opened once. Every question is one that a person answers by looking:
 *   open   does it stand here that this is still to be done          waits  does anything here still say of these, which are settled, that they wait
 *   heard  does it stand here that this happened                     over   does the record say of itself that it is over
 *   sum    a total: what it says, and what its rows make             where, list  nobody named a place for this: which is it, or is there none
 */
export function wanted(state) {
  const after = state.acts.length - 1, open = openOf(state), out = [], add = (q) => out.push({ ...q, after, day: state.day, key: keyOf(q) });
  const said = (q) => state.asked.filter(q);
  const settled = [...state.lines.values()].filter((l) => !l.open), told = state.acts.filter((a) => a.knows.length);
  const heard = (act, role) => said((q) => q.ask === 'heard' && q.act === act.n && sameName(q.as, role) && q.said?.is === 'yes' && q.after < after).length > 0;
  /* a place that does not call a settled thing open any more is asked of it no more */
  const cleared = (line, p) => said((q) => q.ask === 'waits' && q.lines.includes(line.name) && sameName(q.at, p.at) && sameName(q.as, p.as) && q.after >= line.settled && q.after < after && q.said?.is === 'no').length > 0;
  const roles = state.places.map((p) => p.as).filter((r, i, all) => all.findIndex((x) => sameName(x, r)) === i);
  /* what is between two is asked of them and of whoever should know, and not of everybody: unless none of these looks anywhere, and then the same one may go by two names */
  const sides = (l) => [l.who, l.to, ...l.knows ?? []].filter(Boolean), concerns = (l, role) => has(sides(l), role) || !roles.some((r) => has(sides(l), r));
  for (const p of roles.flatMap((r) => state.places.filter((x) => sameName(x.as, r)))) {
    const at = { at: p.at, as: p.as };
    for (const l of open) if (concerns(l, p.as)) add({ ask: 'open', ...at, own: p.own || undefined, lines: [l.name] });
    for (const a of told) if (has(a.knows, p.as) && !heard(a, p.as)) add({ ask: 'heard', ...at, act: a.n });
    const waits = settled.filter((l) => !cleared(l, p)).map((l) => l.name);
    if (waits.length) add({ ask: 'waits', ...at, lines: waits });
    if (p.own && open.length) add({ ask: 'over', ...at });
    for (const x of state.sums) if (sameName(x.at, p.at) && sameName(x.as, p.as)) add({ ask: 'sum', ...at, sum: x.sum });
  }
  if (!open.length && !told.length) return out;
  if (open.length && !state.places.some((p) => p.own)) add({ ask: 'over' });
  if (open.length && state.places.length && !state.places.some((p) => !p.own)) add({ ask: 'list', lines: open.map((l) => l.name) });
  const nowhere = [...open.flatMap(shouldKnow), ...told.filter((a) => a.knows.some((r) => !heard(a, r))).flatMap((a) => a.knows)].filter((r, i, all) => !has(roles, r) && all.findIndex((x) => sameName(x, r)) === i);
  for (const as of nowhere) {
    const lines = open.filter((l) => has(shouldKnow(l), as)).map((l) => l.name);
    if (lines.length) add({ ask: 'where', as, lines });
    for (const a of told) if (has(a.knows, as) && !heard(a, as)) add({ ask: 'where', as, act: a.n });
  }
  return out;
}

/** Of what is wanted now, what was asked already, by its number, and what was not. */
export function askedNow(state) {
  const now = state.acts.length - 1, live = new Map(state.asked.filter((q) => q.after === now).map((q) => [keyOf(q), q]));
  return wanted(state).map(({ key, ...q }) => ({ ...q, ...live.get(key) }));
}
