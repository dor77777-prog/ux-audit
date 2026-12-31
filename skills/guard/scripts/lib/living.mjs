// A round inside a business of the check that stays open in a living system: whether it may be played there, what goes along with its hands, and what they learnt that goes back. docs/PLAN-guard-living.md
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { Problem, writeJson } from '../../../ux-audit/scripts/lib/base.mjs';
import { beginRound, endRound, giveAlong, isPlayed, learnBack, placeOfKept } from '../../../ux-audit/scripts/lib/keeping.mjs';
import { keptAt, keptOf } from '../../../ux-audit/scripts/lib/kept.mjs';
import { endOfSpace, keepPace, paceOf, placesOf } from '../../../ux-audit/scripts/lib/real.mjs';
import { runsOf } from '../../../ux-audit/scripts/lib/runs.mjs';
import { leaksOf, notSaid } from '../../../ux-audit/scripts/lib/space.mjs';
import { SAMPLE, isMade } from './steps.mjs';

const named = (names) => names.map((n) => `"${n}"`).join(', '), clock = (at) => new Date(at).toTimeString().slice(0, 5);
const KEEP = (address) => `At the end of a check that works in a business of its own the person is asked whether it stays open (audit.mjs space ask --keep ${address}), and after a yes: audit.mjs space keep ${address} --says "…"`;

/** What stays open at one of these addresses, whatever a run said of them later. */
export const stayingAt = (home, origins) => keptOf(home).filter((k) => [k.address, ...(k.also ?? [])].some((a) => origins.includes(a)));

/**
 * The business in which a round is played. Its own file gives no permission, whatever stands in it: only what the person left open does. Everything for which it is not played is said before anything opens.
 */
export function businessOf(home, { business: name, people }, origin) {
  const kept = keptAt(home, origin, name), said = runsOf(home).reverse().map((r) => ({ run: r.run, space: placesOf(r.folder)[origin]?.space })).filter(({ space }) => space?.name === name), holds = said.find(({ space }) => !endOfSpace(space));
  if (holds) throw new Problem(`"${name}" is in the run ${holds.run} now, and no round is played there meanwhile. When it was closed: audit.mjs space gone ${origin} "how it was seen" --run ${holds.run}. When it stays: audit.mjs space keep ${origin} --says "…" --run ${holds.run}`);
  if (!kept) {
    const others = stayingAt(home, [origin]), [last] = said, end = last && endOfSpace(last.space), ended = end && end !== 'kept' ? `. In the run ${last.run} it ended: ${last.space[end].says ?? last.space[end]}` : '';
    throw new Problem(`no business "${name}" stays open at ${origin}, so the round is not played${ended}. ${others.length ? `There is: ${named(others.map((k) => k.name))}. If that is the one, its name goes into "business"` : KEEP(origin)}. In a place for trying no business is named: leave "business" out`);
  }
  if (Date.parse(kept.given?.until ?? '') < Date.now()) throw new Problem(`"${name}": the time for which it was given is over (${kept.given.until}), and nothing is written there any more. Take it into a run (audit.mjs space back ${origin} --name "${name}"), ask whoever gave it to switch it off, and then: audit.mjs space returned ${origin} "who was asked, and what they answered"`);
  const missing = notSaid(kept);
  if (missing.length) throw new Problem(`"${name}": an older version left it open, and nobody said yet that ${missing.map(([, what]) => what).join(', and that ')}. No round is played there till then. It is so: audit.mjs space back ${origin} --name "${name}" ${missing.map(([option]) => `${option} "…"`).join(' ')}, and then audit.mjs space keep ${origin} --says "…". Not so, or nobody knows: take it back with --closing, and close it`);
  const leaks = (kept.leaks ?? []).filter((l) => !l.looked);
  if (leaks.length) throw new Problem(`"${name}": one business was seen in another there (${leaks.map((l) => `${l.leak.split(' ')[0]} ${l.id}, ${l.what}`).join('; ')}), and no round is played until somebody looked at it: audit.mjs space looked ${origin} --says "what was seen, and the file and the line that forget to ask whose it is"`);
  if (isPlayed(kept)) throw new Problem(`"${name}": another round is being played there now, since ${kept.playing.at}`);
  if (kept.waits?.until > Date.now()) throw new Problem(`"${name}": ${kept.waits.why === 'tries' ? 'the product said that there were too many tries to sign in, and the people who really work there share that count' : 'the place asked to slow down'}. The next round is not before ${clock(kept.waits.until)}`);
  const states = Object.keys(kept.states ?? {}), made = Object.keys(kept.passwords ?? {}), back = `audit.mjs space back ${origin} --name "${name}"`;
  for (const [who, { state, come = [] }] of Object.entries(people)) {
    if (!state && !come.length) throw new Problem(`${who}: nobody is in a living system by themselves. Either "state", a signed-in state that was kept with the business (${states.join(', ') || 'there is none'}), or "come", the acts of signing in, with {"into": "Password", "secret": "made:NAME"} (${made.join(', ') || 'there is none'})`);
    if (state && come.length) throw new Problem(`${who}: "state" or "come", one of the two. Each person signs in once in a round, and from then on the round keeps the state by itself`);
    if (state && !kept.states?.[state]) throw new Problem(`${who}: no state "${state}" was kept with "${name}". There are: ${states.join(', ') || 'none'}. To add one take the business into a run (${back}), sign in as them, save it into the folder of that run (person.mjs state ME --save RUN/states/${path.basename(state)}), and leave the business open again (audit.mjs space keep)`);
  }
  for (const act of [...Object.entries(people).flatMap(([who, p]) => (p.come ?? []).map((a) => [who, a]))]) {
    const [who, { secret }] = act, of = isMade(secret) && secret.slice(5);
    if (of && !Object.hasOwn(kept.passwords ?? {}, of)) throw new Problem(`${who}: nobody made a password "${of}" in "${name}". There are: ${made.join(', ') || 'none'}`);
  }
  return kept;
}

/** The sample for whoever has no round yet, for a business that stays: its name, and the people who can come in there. */
export function sampleFor(home) {
  const [kept] = keptOf(home);
  if (!kept) return SAMPLE;
  const [made] = Object.keys(kept.passwords ?? {}), [state] = Object.keys(kept.states ?? {}), { reception, manager } = SAMPLE.people;
  const by = { state: state && { state }, made: made && { come: [{ into: 'Email', type: 'dana@example.com' }, { into: 'Password', secret: `made:${made}` }, { press: 'Sign in' }] } }, comes = ({ path: at, in: words }, way) => ({ path: at, ...(way ?? { state: 'NAME.json' }), in: words });
  return { ...SAMPLE, address: kept.address, business: kept.name, people: { reception: comes(reception, by.state ?? by.made), manager: comes(manager, by.made ?? by.state) } };
}

/**
 * One round in it, from its first person to its last, also when it is played twice. The memory of the hold goes into the folder of each play, and comes back from there; a person who came in once is let in by
 * the state of that time from then on. The first state of each is written down as soon as they are in: a round that falls in the middle does not make them sign in again.
 */
export function roundIn(home, { address, name }, people) {
  beginRound(home, { address, name });
  const files = new Map(), stood = new Map(), tried = new Set(); let run = null, pace = null;
  const fileOf = (who) => path.join(run, 'states', people[who].state ? path.basename(people[who].state) : `came-${Object.keys(people).indexOf(who) + 1}.json`);
  const statesNow = () => Object.fromEntries(Object.entries(people).filter(([who, p]) => p.state && files.has(who)).map(([who, p]) => [p.state, JSON.parse(files.get(who))]));
  const fresh = () => { for (const who of Object.keys(people)) try { files.set(who, readFileSync(fileOf(who), 'utf8')); } catch { /* they did not come in yet */ } };
  return {
    address, name,
    /** The folder of one play. */
    prepare(folder) {
      const kept = keptAt(home, address, name);
      if (!kept) throw new Problem(`"${name}" at ${address} was taken back while the round was played, so it stopped`);
      run = folder;
      writeJson(path.join(run, 'run.json'), { places: { [address]: placeOfKept(kept, { unwatched: true }) } });
      giveAlong(run, kept);
      if (pace) keepPace(run, address, { slow: Math.ceil((pace - Date.now()) / 1000) });
      mkdirSync(path.join(run, 'states'), { recursive: true, mode: 0o700 });
      for (const [who, { state }] of Object.entries(people)) {
        const text = files.get(who) ?? (state ? JSON.stringify(kept.states[state]) : null);
        if (text) { files.set(who, text); writeFileSync(fileOf(who), text, { mode: 0o600 }); }
      }
    },
    /** By what somebody comes in now: a state, the acts of signing in for the first time, or not at all, when they tried once and did not get in. */
    way: (who) => (files.has(who) ? 'state' : tried.has(who) ? null : 'come'),
    comes(who) { tried.add(who); return fileOf(who); },
    /** After each person: whoever came in has a state from now on, and what was seen of another business is written down at once. The leaks that nobody looked at, or none. */
    after(who, at) {
      if (at) stood.set(who, at);
      fresh();
      const leaks = leaksOf(run).filter((l) => !l.looked);
      if (leaks.length) learnBack(home, { address, name }, run, statesNow());
      return leaks;
    },
    /** Where whoever signed in stood right after it. */
    stood: (who) => stood.get(who),
    failed(who) { files.delete(who); tried.add(who); rmSync(fileOf(who), { force: true }); },
    /** What the hands of this play learnt goes back. It is done also when the round falls in the middle, and twice does no harm. */
    keep() {
      if (!run) return;
      fresh();
      pace = paceOf(run, address).until ?? pace;
      learnBack(home, { address, name }, run, statesNow());
    },
    leaks: () => (run ? leaksOf(run).filter((l) => !l.looked).map(({ leak, id, what }) => ({ leak, id, what })) : []),
    /** The place asked to wait, or there were too many tries to sign in: then nothing is played once more to be sure. */
    waits: () => (keptAt(home, address, name)?.waits?.until ?? 0) > Date.now(),
    done() { endRound(home, { address, name }); },
  };
}
