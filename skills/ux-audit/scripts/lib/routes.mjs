// The dealing of routes: acts that were learned once (HANDS learn) are put together into orders in which nobody walked them yet. No browser here, and no rule of the product:
// which act can follow which is learned from what was walked, act by act, and kept with the project, so that the next dealing goes on where this one ended.
// The same acts, the same book and the same seed give the same routes.
import path from 'node:path';
import { Problem, readJson, writeJson } from './base.mjs';
import { copiesOf, marksOf } from './clock/record.mjs';
import { alone } from './lock.mjs';
import { alive } from './person/store.mjs';

const LONG = 6, AMOUNTS = ['less', 'more', 'nothing'], DAYS = [1, 8];
export const idOf = ({ act, by }) => `${act}@${by}`;
const named = (id) => { const at = id.lastIndexOf('@'); return { act: id.slice(0, at), by: id.slice(at + 1) }; };
/** Numbers between 0 and 1, the same row of them for the same seed. */
function chance(seed) { let a = (Math.trunc(Number(seed)) || 0) + 0x6d2b79f5; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** What an act does to another one: `opens` it, `shuts` it, or nothing that is known. One that was seen both ways hangs on more than the last act, and says nothing. Until it was
 * walked, what an act was learned after is what opens it, and a new record does not offer it. */
function effectOf(book, of, a, b) {
  const seen = book.after?.[a]?.[b];
  if (!seen) { const needs = of.get(named(b).act)?.after ?? []; return !needs.length ? undefined : of.get(named(a).act)?.kind === 'make' ? 'shuts' : needs.at(-1) === named(a).act ? 'opens' : undefined; }
  const { opens = 0, shuts = 0, stays = 0 } = seen;
  return shuts && !stays && !opens ? 'shuts' : opens && !shuts ? 'opens' : undefined;
}

/**
 * { routes: [{ n, why, steps: [{ act, by, of, amount, days }] }], left: { pairs, amounts, twice, side } }. `acts`: [{ name, kind, roles, amount, after }]. `why`: `pairs`, `threes`, `amount`, `twice`,
 * `back` (something is written, ended and undone), `side` (two records, `of` 1 and 2) or `clock` (`days` pass before the act). `from`: the number of the first.
 */
export function dealRoutes({ acts, book = {}, most = 60, seed = 1, from = 1, clock = false }) {
  const sorted = [...acts].sort((a, b) => (a.name < b.name ? -1 : 1)), ids = (list) => list.flatMap((a) => [...a.roles].sort().map((by) => idOf({ act: a.name, by })));
  const makes = ids(sorted.filter((a) => a.kind === 'make')), hands = ids(sorted.filter((a) => a.kind !== 'make')), of = new Map(acts.map((a) => [a.name, a])), kindOf = (id) => of.get(named(id).act)?.kind, effect = (a, b) => effectOf(book, of, a, b);
  if (!makes.length) throw new Error('no act that makes a record was learned yet: every route begins with one');
  if (!hands.length) throw new Error('nothing was learned yet that can be done with a record after it is made');
  const next = chance(seed), done = new Set(Object.keys(book.walked ?? {})), out = [], key = { pairs: (p) => p.slice(-2).join('>'), threes: (p) => p.slice(-3).join('>') };

  /* what can be done now, as far as it is known: what nobody knows can be tried */
  const after = (state, id) => { const now = new Map(state); for (const b of hands) { const does = effect(id, b); if (does) now.set(b, does === 'opens'); } return now; };
  const can = (state) => hands.filter((id) => state.get(id) !== false);
  /** The shortest way from here to an act that `fits`, by acts that are known to be possible or were never tried. */
  const wayTo = (path, state, fits, deep = 3) => {
    let front = [{ path, state, way: [] }];
    for (let n = 0; n < deep; n += 1) {
      const more = [];
      for (const at of front) for (const id of shuffled(can(at.state))) {
        const p = [...at.path, id];
        if (fits(p)) return [...at.way, id];
        if (more.length < 400 && !at.path.includes(id)) more.push({ path: p, state: after(at.state, id), way: [...at.way, id] });
      }
      front = more;
    }
    return null;
  };
  const shuffled = (list) => list.map((x) => [next(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
  const begun = (make) => ({ path: [make], state: after(new Map(), make) });
  const steps = (path, more = {}) => path.map((id, i) => ({ ...named(id), ...more[i] }));
  const add = (why, list) => { out.push({ n: from + out.length, why, steps: list }); return true; };
  let turn = Math.floor(next() * makes.length);
  const make = () => makes[(turn += 1) % makes.length];

  /** One route that goes from what is new to what is new; `kind`: pairs or threes. `first`: the acts it begins with. */
  function chain(kind, first = []) {
    const at = begun(make()), isNew = (p) => p.length > (kind === 'pairs' ? 1 : 2) && !done.has(key[kind](p)), fresh = [];
    const go = (id) => { at.path.push(id); at.state = after(at.state, id); if (isNew(at.path)) { fresh.push(key[kind](at.path)); done.add(key[kind](at.path)); } if (kind === 'threes') done.add(key.pairs(at.path)); };
    for (const id of first) if (at.state.get(id) !== false) go(id);
    while (at.path.length <= LONG) {
      const open = can(at.state).filter((id) => id !== at.path.at(-1) && isNew([...at.path, id]));
      /* what ends a record shuts most of what could come after it, so it waits; and an act from which much is new still comes before one that leads nowhere */
      const worth = (id) => { const now = after(at.state, id), p = [...at.path, id]; return can(now).filter((x) => x !== id && isNew([...p, x])).length - (kindOf(id) === 'end' ? 4 : 0) - (at.path.includes(id) ? 2 : 0) + next(); };
      const best = open.map((id) => [worth(id), id]).sort((a, b) => b[0] - a[0])[0]?.[1];
      if (best) { go(best); continue; }
      const way = wayTo(at.path, at.state, (p) => p.at(-1) !== p.at(-2) && isNew(p));
      if (!way || at.path.length + way.length > LONG + 1) break;
      way.forEach(go);
    }
    if (!fresh.length) return false;
    add(kind, steps(at.path));
    return at.path;
  }
  /* the acts that lead from a new record to this one */
  const upTo = (id, start = make()) => { const at = begun(start), way = at.state.get(id) !== false ? [id] : wayTo(at.path, at.state, (p) => p.at(-1) === id); return way && [start, ...way]; };
  /* and one more after it, so that what came of it is seen by somebody who goes on */
  const andOn = (path) => { let { state } = begun(path[0]); for (const id of path.slice(1)) state = after(state, id); const more = shuffled(can(state).filter((id) => id !== path.at(-1)))[0]; return more ? [...path, more] : path; };
  const once = (id, build) => { if (done.has(id)) return false; done.add(id); return build(); };

  const amounts = shuffled(hands.filter((id) => of.get(named(id).act).amount).flatMap((id) => AMOUNTS.map((amount) => ({ id, amount })))), twices = shuffled(hands.filter((id) => effect(id, id) !== 'shuts')), sides = shuffled(hands.flatMap((a, i) => hands.slice(i).map((b) => [a, b].sort()))), days = clock ? shuffled(hands.flatMap((id) => DAYS.map((n) => ({ id, n })))) : [];
  const backs = shuffled(hands.filter((id) => kindOf(id) === 'undo')), writes = hands.filter((id) => !['undo', 'end'].includes(kindOf(id)));
  /** As much as can be written, and then the way to what undoes it. */
  const back = (id) => {
    const at = begun(make()), go = (x) => { at.path.push(x); at.state = after(at.state, x); };
    for (const w of shuffled(writes.filter((x) => !done.has(`${x}..${id}`)))) if (at.path.length < 5 && at.state.get(w) !== false) { go(w); done.add(`${w}..${id}`); }
    const way = at.path.length > 1 && wayTo(at.path, at.state, (p) => p.at(-1) === id);
    return way && add('back', steps(andOn([...at.path, ...way])));
  };
  const drawn = (list, build) => { while (list.length) if (build(list.shift())) return true; return false; };
  const others = {
    back: () => { while (backs.length) { if (hands.some((x) => effect(x, backs[0]) === 'opens') && back(backs[0])) return true; backs.shift(); } return false; },
    threes: () => !!chain('threes'),
    amount: () => drawn(amounts, ({ id, amount }) => once(`${id}*${amount}`, () => { const path = upTo(id); return path && add('amount', steps([...path, ...andOn(path).slice(path.length)], { [path.length - 1]: { amount } })); })),
    twice: () => drawn(twices, (id) => once(`${id}*twice`, () => { const path = upTo(id); return path && add('twice', steps(andOn([...path, id]))); })),
    side: () => drawn(sides, ([a, b]) => once(`${a}|${b}`, () => {
      const one = upTo(a), two = upTo(b, one?.[0]);
      if (!one || !two) return false;
      const first = steps(one), second = steps(two).map((s) => ({ ...s, of: 2 }));
      return add('side', [first[0], second[0], ...first.slice(1), ...second.slice(1), ...andOn(one).slice(one.length).map(named)]);
    })),
    clock: () => drawn(days, ({ id, n }) => once(`${id}+${n}`, () => { const path = upTo(id); return path && add('clock', steps(andOn(path), { [path.length - 1]: { days: n } })); })),
  };

  /* pairs first; where they would take everything, a quarter is kept for the rest */
  let going = true;
  while (going && out.length < Math.ceil(most * 0.75)) {
    const path = chain('pairs');
    going = !!path;
    const [, a, b] = path || [];
    /* the same two the other way round, on another record: only so their ends can be held against each other */
    if (b && out.length < most && !done.has(`turned ${b}>${a}`)) { done.add(`turned ${a}>${b}`); if (effect(b, a) !== 'shuts') chain('pairs', [b, a]); }
  }
  for (const order = ['back', 'amount', 'twice', 'threes', 'side', ...(clock ? ['clock'] : [])]; out.length < most && order.length;) for (const why of [...order]) { if (out.length >= most) break; if (!others[why]()) order.splice(order.indexOf(why), 1); }
  while (out.length < most && chain('pairs'));

  const possible = (a, b) => a !== b && effect(a, b) !== 'shuts';
  const pairs = hands.flatMap((a) => hands.filter((b) => possible(a, b)).map((b) => `${a}>${b}`)).filter((p) => !done.has(p)).length;
  return { routes: out, left: { pairs, amounts: amounts.length, twice: twices.length, side: sides.length } };
}

/**
 * The book of the project with what was walked now. `walked`: [{ steps: [{ act, by, of, amount, days, did, rule, offers, shut }] }]: `did`: it was done; `rule`: it was not, because a
 * value was not taken; `offers` and `shut`: which acts could be done after it and which could not, as far as the pages said. `kinds`: of each act by its name.
 */
export function walkedInto(book, walked, kinds = {}) {
  const now = structuredClone({ walked: {}, after: {}, ...book }), count = (id) => { now.walked[id] = (now.walked[id] ?? 0) + 1; };
  const saw = (a, b, what) => { const one = (now.after[a] ??= {})[b] ??= {}; one[what] = (one[what] ?? 0) + 1; };
  for (const { steps } of walked) {
    const records = new Map(), ended = new Map();
    for (const s of steps) {
      const of = s.of ?? 1, id = idOf(s), at = records.get(of) ?? { path: [], open: null };
      records.set(of, at);
      if (!s.did) { if (at.path.length && !s.rule && at.open?.get(id) !== false) saw(at.path.at(-1), id, 'shuts'); continue; }
      if (s.amount) count(`${id}*${s.amount}`);
      if (s.days) count(`${id}+${s.days}`);
      if (at.path.at(-1) === id) count(`${id}*twice`);
      if (kinds[s.act] === 'undo') for (const x of new Set(at.path.slice(1))) count(`${x}..${id}`);
      at.path.push(id);
      for (const n of [2, 3]) if (at.path.length >= n) count(at.path.slice(-n).join('>'));
      if (at.path.length > 1) ended.set(of, [...ended.get(of) ?? [], id]);
      const open = new Map([...(s.offers ?? []).map((x) => [x, true]), ...(s.shut ?? []).map((x) => [x, false])]);
      for (const [b, is] of open) { const was = at.open?.get(b); if (!at.open) saw(id, b, is ? 'opens' : 'shuts'); else if (was !== undefined && was !== is) saw(id, b, is ? 'opens' : 'shuts'); else if (is && was) saw(id, b, 'stays'); }
      at.open = open.size ? open : null;
    }
    if (ended.size > 1) for (const a of ended.get(1) ?? []) for (const b of ended.get(2) ?? []) count([a, b].sort().join('|'));
  }
  return now;
}

/** The book without what could not be done: something stood in the way that is gone now, so it is tried once more. What was seen to come after something stays known. */
export const triedAnew = (book) => ({ ...book, after: Object.fromEntries(Object.entries(book.after ?? {}).map(([a, of]) => [a, Object.fromEntries(Object.entries(of).filter(([, x]) => x.opens || x.stays))]).filter(([, of]) => Object.keys(of).length)) });
const shutIn = (book) => Object.values(book.after ?? {}).flatMap((of) => Object.values(of)).filter((x) => x.shuts && !x.opens && !x.stays).length;

/* What stands on the disk: RUN/acts.json (the recipes, person/learn.mjs), RUN/routes.json (what was dealt, and after a walk what came of each), and the book beside the runs of the project. */
export const actsOf = (run) => Object.values(readJson(path.join(run, 'acts.json'), {}).acts ?? {});
const dealtIn = (run) => path.join(run, 'routes.json');
const bookIn = (run) => { const runs = path.dirname(path.resolve(run)); return path.join(path.basename(runs) === 'runs' ? path.dirname(runs) : run, 'walked.json'); };
export const routesOf = (run) => readJson(dealtIn(run), { routes: [] });

/** `change(kept)` changes what was dealt; whatever was walked since goes into the book of the project, once. */
export function keepRoutes(run, change = () => {}) {
  return alone(path.dirname(bookIn(run)), () => {
    const kept = routesOf(run);
    change(kept);
    const news = kept.routes.filter((r) => r.walked && !r.taken);
    if (news.length) writeJson(bookIn(run), walkedInto(readJson(bookIn(run), {}), news.map((r) => ({ steps: r.walked })), Object.fromEntries(actsOf(run).map((a) => [a.name, a.kind]))));
    for (const r of news) r.taken = true;
    writeJson(dealtIn(run), kept);
    return kept;
  });
}

const WHY = { pairs: 'pairs', threes: 'threes', amount: 'an amount', twice: 'twice', back: 'and back', side: 'two records', clock: 'days pass' };
export const stepInWords = (s, two) => `${s.act} ${s.by}${s.amount ? ` (${s.amount})` : ''}${s.days ? ` (after ${s.days} day${s.days > 1 ? 's' : ''})` : ''}${two ? `#${s.of ?? 1}` : ''}`;
export const routeInWords = (r) => r.steps.map((s) => stepInWords(s, r.steps.some((x) => x.of > 1))).join(', ');

/** What `audit.mjs routes` does. */
export function routesCommand(run, { most = 60, seed = 1, days: clock, again }) {
  const acts = actsOf(run).map((a) => ({ name: a.name, kind: a.kind, amount: a.amount, after: a.after, roles: Object.keys(a.by) }));
  if (!acts.length) throw new Problem('nothing was learned yet: person.mjs learn MEMBER NAME --kind make --on URL --press "Save" teaches the act that makes a record, and one like it for each act that comes after');
  if (clock && ![undefined, ...copiesOf(run)].some((copy) => marksOf(run, copy).some((m) => alive(m.pid)))) throw new Problem('no server of this run goes by its clock, so no day can pass there: audit.mjs clock says how the copy is started');
  let dealt;
  keepRoutes(run);
  if (again) alone(path.dirname(bookIn(run)), () => writeJson(bookIn(run), triedAnew(readJson(bookIn(run), {}))));
  const kept = keepRoutes(run, (now) => {
    const walked = now.routes.filter((r) => r.walked);
    try { dealt = dealRoutes({ acts, book: readJson(bookIn(run), {}), most, seed, clock, from: Math.max(0, ...walked.map((r) => r.n)) + 1 }); } catch (error) { throw new Problem(error.message); }
    Object.assign(now, { seed, ...(again && dealt.routes.length ? { again: dealt.routes[0].n } : {}), routes: [...walked, ...dealt.routes] });
  });
  const { routes, left } = dealt, [first, last] = [routes[0]?.n, routes.at(-1)?.n], wide = String(last ?? 0).length;
  if (!routes.length) {
    const shut = shutIn(readJson(bookIn(run), {}));
    return `everything that can be dealt from these acts had its turn. Learn more acts, or deal with another --seed after a change in the product${shut ? `. ${shut} times one act after another could not be done: where something stood in the way and is gone now, they are dealt once more with --again` : ''}\n`;
  }
  const members = [...new Set(routes.flatMap((r) => r.steps.map((s) => s.by)))].sort();
  return [`${routes.length} routes, by ${acts.length} acts and seed ${seed}${kept.routes.length > routes.length ? `; ${kept.routes.length - routes.length} were walked before` : ''}`, '',
    ...routes.map((r) => `${String(r.n).padStart(wide)}  ${WHY[r.why].padEnd(11)}  ${routeInWords(r)}`), '',
    ...(left.pairs ? [`${left.pairs} pairs of acts were not dealt: ask again after the walk, it goes on from there`] : []),
    `walk them: person.mjs walk ${members.join(',')} --run "${run}" --routes ${first}-${last}`, ''].join('\n');
}
