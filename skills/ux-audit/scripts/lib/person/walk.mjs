// `walk <member>,<member>`: the routes of `audit.mjs routes`, played by itself on records of the check, one browser for each role. After each act every place that shows the record
// is read, and all of it together is judged in walk-hold.mjs. What came on one record alone is walked once more on a new one before it is a hard line, and a hard line gets its
// picture in the same way. The table is written after each act, so that a command that was stopped is gone on with, also in the middle of a route.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { Problem } from '../base.mjs';
import { backToNow, moveClock } from '../clock/command.mjs';
import { clockOf, copyAt } from '../clock/record.mjs';
import { givenOf, kindOfLine } from '../given.mjs';
import { idOf, keepRoutes, routesOf } from '../routes.mjs';
import { shapeOf } from './controls.mjs';
import { keepPlaces, learnedIn } from './learn.mjs';
import { player } from './play.mjs';
import { append, folder, lines, readJson, writeJson } from './store.mjs';
import { left } from './tool.mjs';
import { judgeWalk } from './walk-hold.mjs';
import { walkedStory } from './walk-story.mjs';

const quoted = (text) => `"${text}"`, short = (text, most = 90) => { const one = String(text ?? '').replace(/\s+/g, ' ').trim(); return one.length > most ? `${one.slice(0, most)}…` : one; };
/* so many looks of a second time in one run: each of them walks a route anew up to its place */
const AGAIN = 60;
const inNumbers = (list) => { const out = []; for (const n of [...list].sort((a, b) => a - b)) { const last = out.at(-1); if (last && n === last[1] + 1) last[1] = n; else out.push([n, n]); } return out.map(([a, b]) => (a === b ? a : `${a}-${b}`)).join(', '); };

/**
 * How much of the routes was really walked: [] or lines for whoever reads the walk. An act that does not stand there is passed over, and that is right; where hardly anything stood
 * there, something was in the way, and "nothing differs" would be said of what nobody saw. `routes`: what was dealt, with what came of each step; `from`: the first that was dealt
 * after something was mended (`routes --again`): what was walked since is judged alone.
 */
export function doneOf(routes, { from = 0, little = 0.3, floor = 10, turns = 3 } = {}) {
  const every = routes.filter((r) => r.walked), since = every.filter((r) => r.n >= from), walked = (since.length ? since : every).map((r) => r.walked), all = walked.flat(), of = new Map();
  if (!all.length) return [];
  for (const steps of walked) { const made = new Set(); for (const s of steps) { const n = s.of ?? 1; if (!made.has(n)) { made.add(n); continue; } const id = idOf(s), one = of.get(id) ?? { n: 0, did: 0, rule: 0 }; one.n += 1; one.did += s.did ? 1 : 0; one.rule += s.rule ? 1 : 0; of.set(id, one); } }
  const after = [...of.values()].reduce((sum, x) => ({ n: sum.n + x.n, did: sum.did + x.did }), { n: 0, did: 0 }), never = [...of].filter(([, x]) => !x.did && x.n - x.rule >= turns).sort((a, b) => b[1].n - a[1].n), poor = after.n >= floor && after.did < after.n * little ? [after.did, after.n] : undefined;
  const out = [`${all.filter((s) => s.did).length} of ${all.length} acts were done; the others did not stand there when their turn came`];
  if (poor) out.push(`THIS WALK SAYS ALMOST NOTHING: after the making of a record ${after.did} of ${after.n} acts were done. Something stood in the way`);
  if (never.length) out.push(`never done: ${never.map(([id, x]) => `${id} (${x.n} times)`).join(', ')}. Each was done when it was taught: do one by hand on a new record and see what is in its way (something of an earlier act that still runs, a page that changed). Mend that, or teach it anew, and then: audit.mjs routes --again`);
  return Object.assign(out, { poor });
}

export async function walk(o, run, { held, away, refuse }) {
  const started = Date.now(), until = started + (o.seconds ?? 45) * 1000, { acts, places } = learnedIn(run), { routes: dealt, again } = routesOf(run);
  if (!dealt.length) refuse('no routes were dealt yet: audit.mjs routes');
  for (const m of o.members) { const why = away(m); if (why) refuse(`${m} ${why}`); }
  const tables = folder(run, 'tables'), there = readdirSync(tables).find((f) => /^walk-.+-1\.json$/.test(f)), file = join(tables, there ?? `walk-${o.members[0]}-1.json`), log = join(tables, 'walk-moments.jsonl');
  const t = readJson(file) ?? { command: 'walk', member: o.members[0], number: 1, where: '', at: new Date().toISOString(), steps: 0, differs: [], look: [], tried: [], took: 0, acts: 0, spent: 0, not: [], walked: [], queue: [], again: {}, names: {}, pictures: {} };
  if (!there) Object.assign(t, places);
  if (t.walked.length && !existsSync(log)) refuse('this run was tidied after its report, and what its lines stand on is gone: more routes are walked in a run of its own');
  t.count = Math.max(t.count ?? 0, places.count ?? 0);
  if (o.routes) {
    const known = o.routes.filter((n) => dealt.some((r) => r.n === n));
    if (!known.length) refuse(`there is no route ${inNumbers(o.routes)}: ${dealt[0].n}-${dealt.at(-1).n} were dealt`);
    t.queue = [...new Set([...t.queue, ...known.filter((n) => !t.walked.includes(n) && t.now?.route !== n)])];
  }
  /* what was dealt since, where nothing is left of what was asked for */
  if (o.more && !t.now && !t.queue.length) t.queue = dealt.map((r) => r.n).filter((n) => !t.walked.includes(n));
  const recipeOf = (s) => acts[s.act]?.by[s.by], save = () => { t.steps = t.acts; writeJson(file, t); };

  return held([...new Set(o.members)], async (sides) => {
    const all = Object.values(sides), roles = all.map((s) => s.role), double = roles.find((r, i) => roles.indexOf(r) !== i);
    if (double) refuse(`two of them are ${double}: one of each role walks`);
    const open = [...t.now ? [t.now.route] : [], ...t.queue], lack = open.map((n) => dealt.find((r) => r.n === n)).flatMap((r) => (r?.steps ?? []).filter((s) => !roles.includes(s.by)).map((s) => ({ n: r.n, by: s.by })));
    if (lack.length) refuse(`route ${lack[0].n} has an act of ${lack[0].by}, and nobody of that role walks: ${[...new Set(lack.map((l) => l.by))].map((by) => `open ${by}`).join(', ')}, and name them with the others`);
    const p = player({ sides, run, t, refuse, on: o.on }), copy = copyAt(run, all.flatMap((s) => s.who.origins)), hands = Object.values(acts).filter((a) => a.kind !== 'make').flatMap((a) => roles.filter((r) => a.by[r]).map((by) => ({ id: idOf({ act: a.name, by }), recipe: a.by[by], by })));
    const given = (givenOf(run)?.lines ?? []).filter((l) => kindOfLine(l.line) === 'state' && l.says);
    const kinds = Object.fromEntries(Object.values(acts).flatMap((a) => Object.keys(a.by).map((by) => [idOf({ act: a.name, by }), { kind: a.kind, button: a.by[by].presses.at(-1).words, press: !a.by[by].presses.some((x) => x.put?.length) }])));
    let longest = 3500, stop = null;
    settle();
    while (!stop) {
      if (Math.min(until - Date.now(), left()) - 5000 - longest * 1.4 < 0) break;
      if (!t.now && !(t.now = nextOf())) break;
      const from = Date.now();
      await stepOn(t.now);
      longest = Math.max(longest, Date.now() - from);
      t.spent += Date.now() - from;
      save();
    }
    settle();
    t.took += Date.now() - started;
    t.done = !t.now && !t.queue.length && !nextOf();
    /* for "T acts": routes of which hardly an act was done were not walked */
    t.little = doneOf(dealt, { from: again }).poor;
    t.where = `${t.walked.length} routes of ${roles.join(', ')}`;
    save();
    keepPlaces(run, t);
    await Promise.all(all.map((s) => s.home()));
    return inWords({ stop, longest });

    /** What is walked next: the routes that were asked for, and then what was seen once, and what has no picture yet. */
    function nextOf() {
      const fresh = (more) => ({ i: 0, records: {}, places: {}, history: {}, steps: [], ...more });
      if (t.queue.length) return fresh({ route: t.queue[0] });
      const all = lines(log), judged = judgeWalk({ moments: all, acts: kinds, given }), open = judged.once.map((x) => ({ ...x, why: 'once' }));
      for (const l of judged.differs) if (!t.pictures[l.key]) for (const s of l.seen) if (Number.isInteger(s.route)) { open.push({ route: s.route, step: s.step, why: 'picture' }); break; }
      const one = open.find((x) => !t.again[`${x.route}|${x.step}`]);
      return !one || Object.keys(t.again).length >= AGAIN ? null : fresh({ route: one.route, upto: one.step, again: true });
    }

    async function stepOn(now) {
      const route = dealt.find((r) => r.n === now.route), s = route.steps[now.i], of = s.of ?? 1, id = idOf(s), record = now.records[of], recipe = recipeOf(s), kind = acts[s.act]?.kind, last = now.upto === now.i;
      const name = now.again ? `${now.route} again` : now.route, key = `${name}#${of}${now.again ? ` ${now.upto}` : ''}`, note = { act: s.act, by: s.by, ...(s.of ? { of } : {}), ...(s.amount ? { amount: s.amount } : {}), ...(s.days ? { days: s.days } : {}) };
      const passed = (more) => { now.steps.push({ ...note, did: false, ...more }); };
      const shotsOf = () => ({ shots: last ? folder(run, 'shots') : undefined, name: `walk-${now.route}-${now.i}` });
      if (!recipe) refuse(`the act ${s.act} of ${s.by} was not learned in this run: learn it, or deal the routes anew`);
      /* somebody else took the day back, or moved it on, since days passed in this route: what comes after would be written for a day on which it was not */
      const wasMoved = () => now.stands !== undefined && clockOf(run, copy).shift !== now.stands;
      const leaveIt = () => { t.not.push({ route: name, step: now.i, act: id, why: 'the clock was moved by somebody else in the middle, and the rest of the route was left' }); now.i = route.steps.length; over(now); };
      if (wasMoved()) return leaveIt();
      if (s.days) {
        /* written before the clock moves: a walk that breaks here goes on with the days that have passed, and still knows the way back */
        const { shift } = clockOf(run, copy);
        if (now.due?.i !== now.i) { now.back ??= shift === 0; now.due = { i: now.i, from: shift }; save(); }
        if (shift === now.due.from) try { moveClock(run, `+${s.days}d`, { copy }); } catch (error) { if (error instanceof Problem) refuse(`route ${now.route}: ${error.message}`); throw error; }
        now.stands = clockOf(run, copy).shift;
        now.day = (now.day ?? 1) + s.days;
      }
      if (now.again && dealt.find((r) => r.n === now.route).walked?.[now.i]?.did === false && !last) passed({ rule: true });
      else if (kind === 'make') {
        const { done, record: made, places } = await p.fresh(recipe, s.by, shotsOf());
        t.acts += 1;
        if (!made) { stop = `a new record could not be made by ${s.act}: ${done.refused?.says || done.left || 'its page or its button is not there'}`; if (now.back) backToNow(run, 'walk', [copy]); Object.assign(t, { now: null }); return; }
        now.records[of] = made;
        await told({ act: id, did: true, put: made.put, gave: done.gave }, recipe, done, places);
      } else if (!record || (!s.days && p.offered(recipe, s.by, now.places[of] ?? []) === false)) passed();
      else {
        const did = await p.act(recipe, s.by, record, { amount: s.amount }), pressed = !recipe.presses.some((x) => x.put?.length), { status = 0, says } = did.refused ?? {};
        if (did.did) { t.acts += 1; await told({ act: id, did: true, put: did.put, gave: did.gave, ...(s.amount ? { amount: s.amount } : {}), ...(s.days ? { days: s.days } : {}) }, recipe, did); }
        else {
          t.not.push({ route: name, step: now.i, act: id, ...(s.amount ? { amount: s.amount } : {}), why: did.left ?? (did.missing ? 'its button does not stand there' : `${status || ''} ${says}`.trim()) });
          /* a value that is not taken is a rule of the product, and says nothing of the order. An act with no value of its own that is offered and refused is looked at */
          if (status >= 500 || (pressed && status >= 400)) await told({ act: id, did: false, refused: { status, says } }, recipe, did);
          else passed(did.missing ? {} : { rule: true });
        }
      }
      if (now.left) return leaveIt();
      now.i += 1;
      if (last || now.i >= route.steps.length) over(now);

      /** The record in every place, and what is there to be done with it now. */
      async function told(moment, by, did, places) {
        const seen = places ?? await p.look(now.records[of], shotsOf()), history = now.history[of] ??= [], at = { offers: [], shut: [] };
        if (wasMoved()) { now.left = true; return; }
        if (moment.did) history.push(id);
        now.places[of] = seen.map(({ role, at: shape, here, one, buttons }) => ({ role, at: shape, here, one, buttons }));
        for (const h of hands) { const is = p.offered(h.recipe, h.by, seen); if (is !== undefined) at[is ? 'offers' : 'shut'].push(h.id); }
        append(log, { route: name, step: now.i, of, record: key, ...moment, history: [...history], ms: did.ms, inner: did.inner, places: seen });
        now.steps.push({ ...note, did: moment.did, ...at });
        if (moment.did) { mark(by, s.by, did); if (!now.again) walkedStory(run, { route, step: s, words: now.records[of].words, day: now.day ?? 1 }); }
        if (last) t.shots = { ...t.shots, [`${now.route}|${now.upto}`]: Object.fromEntries(seen.filter((x) => x.shot && existsSync(x.shot)).map((x) => [`${x.role} ${x.asked}`, x.shot])) };
      }
    }
    function over(now) {
      if (now.back) backToNow(run, 'walk', [copy]);
      if (now.again) t.again[`${now.route}|${now.upto}`] = true;
      else { keepRoutes(run, (kept) => { const r = kept.routes.find((x) => x.n === now.route); if (r) r.walked = now.steps; }); dealt.find((r) => r.n === now.route).walked = now.steps; t.walked.push(now.route); t.queue = t.queue.filter((n) => n !== now.route); }
      t.now = null;
    }

    /** What `T acts` counts: which control was used, on which page and by whom. */
    function mark(recipe, role, did) {
      const add = (c, page) => { const one = t.tried.find((x) => x.key === c.key && x.page === page && x.role === role) ?? (t.tried.push({ key: c.key, page, role, how: ['mouse'], came: short(did.writes?.join(', ') || did.came?.[0] || '', 140) }), t.tried.at(-1)); return one; };
      for (const x of recipe.presses) { add(x, recipe.on); for (const f of x.put ?? []) if (!f.stands) add(f, recipe.on); }
    }

    /** All that was walked is judged together. A line keeps its number for good, and gets its picture from the walk that looked at it again. */
    function settle() {
      const judged = judgeWalk({ moments: lines(log), acts: kinds, given }), name = (letter, l) => (t.names[`${letter} ${l.key}`] ??= `${letter}${Object.keys(t.names).filter((k) => k.startsWith(letter)).length + 1}`);
      const pictured = (l) => { if (t.pictures[l.key]) return t.pictures[l.key]; for (const s of l.seen) { const shots = t.shots?.[`${String(s.route).split(' ')[0]}|${s.step}`]; const shot = shots && (Object.entries(shots).find(([k]) => k.endsWith(` ${l.place}`) || k.split(' ')[1] === shapeOf(l.place ?? ''))?.[1] ?? Object.values(shots)[0]); if (shot) return (t.pictures[l.key] = `shots/${shot.split(/[\\/]/).at(-1)}`); } return ''; };
      const row = (letter) => ({ key, seen, place, rule, ...l }) => ({ ...l, n: name(letter, { key }), kind: rule, picture: pictured({ key, seen, place }), routes: [...new Set(seen.map((s) => `${s.route}`.split(' ')[0]))].map(Number).slice(0, 12), records: new Set(seen.map((s) => s.record)).size });
      t.differs = judged.differs.map(row('D'));
      t.look = judged.look.map(row('L'));
    }

    function inWords({ stop }) {
      const now = t.walked.length, of = doneOf(dealt, { from: again }), out = [`walk of ${roles.join(', ')}: ${file}`, `${now} route${now === 1 ? '' : 's'} walked${now ? ` (${inNumbers(t.walked)})` : ''}, ${t.acts} acts, ${Math.round(t.took / 1000)} seconds: ${(t.spent / 1000 / Math.max(1, t.acts)).toFixed(1)} for one act with everything read after it`, ...of];
      out.push('', t.differs.length ? 'It differs. Each was met on two records. Try each once by hand:' : of.poor ? 'Nothing differs in the little that was walked.' : 'Nothing differs.');
      for (const l of t.differs.slice(0, 12)) out.push(`${l.n} ${short(l.says, 420)}`, `   steps: ${short(l.steps.join(' -> '), 420)}`, `   on ${l.records} records, routes ${inNumbers(l.routes)}`, ...(l.picture ? [`   picture: ${join(run, l.picture)}`] : []));
      if (t.differs.length > 12) out.push(`and ${t.differs.length - 12} more in the file`);
      if (t.look.length) out.push('Worth a look, and maybe nothing:', ...t.look.slice(0, 9).map((l) => `${l.n} ${short(l.says, 380)} (route ${inNumbers(l.routes)})`), ...(t.look.length > 9 ? [`and ${t.look.length - 9} more in the file`] : []));
      const not = new Map();
      for (const x of t.not) { const k = `${x.act}${x.amount ? ` (${x.amount})` : ''}: ${short(x.why, 90)}`; not.set(k, (not.get(k) ?? 0) + 1); }
      if (not.size) out.push('Not done where it was tried. Is it a rule of this product, or should it have been?', ...[...not].slice(0, 10).map(([k, n]) => `  ${k}${n > 1 ? ` (${n} times)` : ''}`));
      if (stop) out.push(`${stop}. Nothing was walked after that: do it once by hand, and learn it anew`);
      else if (!t.done) out.push(`its time was over: ${t.queue.length + (t.now && !t.now.again ? 1 : 0) - (t.now && !t.now.again && t.queue.includes(t.now.route) ? 1 : 0)} routes are left${t.queue.length ? '' : ', and what was seen once is walked once more'}. Go on: walk ${o.members.join(',')} --more`);
      else out.push(of.poor ? 'every route had its turn, and hardly anything of them was walked: see above' : 'all of it was walked. audit.mjs routes deals what is new after that');
      return out;
    }
  });
}
