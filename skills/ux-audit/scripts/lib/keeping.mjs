// How a business of the check stays open after the check, and how it comes back into a run. What a later process needs, so that the hold is as strong there as it was here, goes along. docs/PLAN-guard-living.md
import { appendFileSync, chmodSync, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { Problem, readJson, writeJson } from './base.mjs';
import { dropKept, keptAt, keptOf, writeKept } from './kept.mjs';
import { alone } from './lock.mjs';
import { passwordsFile } from './person/passwords.mjs';
import { alive } from './person/store.mjs';
import { endOfSpace, madeFile, paceOf, placesOf, takenOf } from './real.mjs';
import { heldIn, insideFile, insideOfRun, leaksOf, markOf, notForTrying, notSaid, originOf, there } from './space.mjs';
import { askToKeepInWords } from './space-words.mjs';

const homeOfRun = (run) => path.dirname(path.dirname(run)), isText = (v) => typeof v === 'string' && v.trim() !== '', neat = (v) => v.trim().replace(/\s+/g, ' ');
const listed = (names) => names.map((n) => `"${n}"`).join(', ');

/** The business at an address that may stay: somebody of the check was in it, no leak waits to be looked at, and its last hour is not over. */
function mayStay(run, origin) {
  const was = placesOf(run)[origin] ?? {}, space = there(was.space && !endOfSpace(was.space) ? was.space : null, origin, was);
  if (!space.opened) throw new Problem(space.given ? `${origin}: nobody of the check got into "${space.name}", so there is nothing to keep. What came in the way: audit.mjs space failed ${origin} --at "code by phone" --says "…"`
    : `${origin}: "${space.name}" was not opened, as far as the check saw. What came in the way: audit.mjs space failed ${origin} --at "code by phone" --says "…"`);
  if (Date.parse(space.given?.until ?? '') < Date.now()) throw new Problem(`${origin}: the time for which "${space.name}" was given is over. audit.mjs space returned ${origin} "who was asked to close it, and what they answered"`);
  const [leak] = leaksOf(run).filter((l) => l.space === origin && !l.looked);
  if (leak) throw new Problem(`${origin}: one business was seen in another (${leak.leak.split(' ')[0]} ${leak.id}, ${leak.what}), and nobody looked at it. First: audit.mjs space looked ${origin} --says "…"`);
  return space;
}

/** The question at the end of a check: close it, or leave it open. Asked once, and never in a round. */
export function askToKeep(run, address, { costs, stays }, language) {
  const { name, given } = mayStay(run, originOf(address));
  return askToKeepInWords({ name, costs, stays, ...(given ? { given: true, until: given.until } : {}) }, language);
}

/* these say something of one browser or of one moment. `unsure` is asked anew: by now more of it may be known */
const OF_THEN = ['in', 'out', 'state', 'opened', 'refused', 'unsure', 'tries'];
/** What everybody of the check learnt of the business, each thing once: [what, value, kind, why]. */
export function memoryOf(rows, { by = '' } = {}) {
  const all = new Map(), add = (row) => { const key = JSON.stringify(row); if (!all.has(key)) all.set(key, row); };
  // what opens it went out, or it would not be open: no round and no later run signs up once more
  for (const act of by.split(',').map((e) => e.trim()).filter(Boolean)) add(['used', act]);
  const since = Math.min(...rows.filter(([what]) => what === 'since').map(([, v]) => Number(v)).filter(Boolean));
  if (Number.isFinite(since)) add(['since', String(since)]);
  for (const row of rows) if (!OF_THEN.includes(row[0]) && !['used', 'unused', 'since'].includes(row[0])) add(row);
  return [...all.values()];
}

/** The states that let in whoever was in, each by the name of its file. One whose file holds something else by now is nobody's. */
function statesOf(run, origin) {
  const files = insideOfRun(run).flatMap((m) => m.rows).filter(([home, what, , file]) => home === origin && what === 'state' && file).map(([, , mark, file]) => ({ mark, file: path.join(run, file) })).filter(({ mark, file }) => existsSync(file) && markOf(file) === mark);
  return Object.fromEntries(files.sort((a, b) => statSync(a.file).mtimeMs - statSync(b.file).mtimeMs).map(({ file }) => [path.basename(file), JSON.parse(readFileSync(file, 'utf8'))]));
}

/* What was opened for the check with whoever watched it: what sends, and what ends a plan, is not opened for a round */
const PLAN = /plan|subscription|tier|trial|billing|renewal|membership/i;
/* `PAGE My messages` is a name that is read, and opens no act: a round needs it as the check did */
const isLeftOut = (entry, space) => !entry.startsWith('PAGE ') && [{}, ...(PLAN.test(entry) ? [{ plan: 'none' }] : [])].some((body) => { const { go, kind } = heldIn(entry, body, { ...space, unwatched: true }); return !go && ['tells', 'system', 'pay', 'given'].includes(kind); });

export function keepSpaceOpen(run, address, { says }) {
  const origin = originOf(address), home = homeOfRun(run);
  if (!isText(says)) throw new Problem('--says is missing: the yes of the person to leaving it open, and where it stands. The question for it: audit.mjs space ask --keep URL');
  return alone(home, () => {
    const space = mayStay(run, origin), file = path.join(run, 'run.json'), about = readJson(file, {}), was = about.places[origin], at = new Date().toISOString();
    const [out, allow] = [true, false].map((left) => (space.allow ?? []).filter((a) => isLeftOut(a.what, space) === left)), passwords = readJson(passwordsFile(run), {}), states = statesOf(run, origin);
    const more = Object.fromEntries(['number', 'names', 'also', 'given', 'by', 'apart'].filter((k) => space[k] !== undefined).map((k) => [k, space[k]])), ours = Object.fromEntries(['ours', 'reads'].filter((k) => was[k]?.length).map((k) => [k, was[k]]));
    // the file first: a computer that falls between the two leaves a business that is said to be open twice, and never one that nobody knows of
    writeKept(home, {
      address: origin, name: space.name, ...more, opened: space.opened, said: space.says, says: neat(says), at, run: path.basename(run), allow, ...ours, taken: takenOf(run, origin),
      leaks: leaksOf(run).filter((l) => l.space === origin).map(({ space: _, ...l }) => l), memory: memoryOf(insideOfRun(run).flatMap((m) => m.rows).filter(([h]) => h === origin).map(([, ...row]) => row), space), passwords, states,
    });
    writeJson(file, { ...about, places: { ...about.places, [origin]: { ...was, space: { ...space, kept: { at, says: neat(says) } } } } });
    const ways = [...Object.keys(passwords).map((n) => `"made:${n}"`), ...Object.keys(states)];
    return [`${origin}: "${space.name}" stays open, for the round after each update. In this run the address is only looked at from now on`,
      ways.length ? `whoever comes in there: ${ways.join(', ')}` : 'nobody has a password that was made here, and nobody who was in saved a state: nobody can come in, and no round can be played there. Take it back (space back), save the state of each (person.mjs state), and keep it again',
      ...(out.length ? [`left out, for nobody watches a round and nothing is sent in it: ${out.map((a) => a.what).join(', ')}`] : [])].join('\n');
  });
}

/** Puts what is known of a business that stayed where the hands of a run look for it. It gives nobody a way in: the product has to show our name again to each. */
export function giveAlong(run, kept) {
  const { address, memory = [], leaks = [], taken = [], passwords = {} } = kept, file = insideFile(run, 'kept'), at = new Date().toISOString(), lines = (rows) => rows.map((r) => `${JSON.stringify(r)}\n`).join('');
  mkdirSync(path.dirname(file), { recursive: true });
  // a record that was shown then is looked at once more before anything is done to it: by now its number may be of somebody else's
  appendFileSync(file, lines(memory.map(([what, ...row]) => [address, what === 'shown' ? 'was' : what, ...row])), { mode: 0o600 });
  appendFileSync(madeFile(run), lines([...taken.map((v) => ({ origin: address, taken: v, at })), ...leaks.flatMap(({ looked, ...l }) => [{ ...l, space: address }, ...(looked ? [{ space: address, looked: [l.leak], says: looked, at }] : [])])]), { mode: 0o600 });
  if (Object.keys(passwords).length) writeJson(passwordsFile(run), { ...readJson(passwordsFile(run), {}), ...passwords }, 0o600);
}

/** What run.json says of the address of a business that stayed. `unwatched`: for a round, beside which nobody sits (person/real.mjs). */
export function placeOfKept({ name, by, said, also, apart, allow, given, opened, number, names, ours, reads, leaks = [] }, { unwatched } = {}) {
  const looked = leaks.findLast((l) => l.looked)?.looked, there1 = { name, by, says: said, also, apart, allow, given, opened, number, names, looked, unwatched };
  return { is: 'real', ...(ours ? { ours } : {}), ...(reads ? { reads } : {}), space: Object.fromEntries(Object.entries(there1).filter(([, v]) => v !== undefined)) };
}

/** Takes one that stayed into this run, as it was: to close it, or to work in it. From here on it is in the run alone. */
export function takeBack(run, address, options) {
  const origin = originOf(address), home = homeOfRun(run);
  if (!isText(options.name)) throw new Problem('--name is missing: what the business is called');
  return alone(home, () => {
    const found = keptAt(home, origin, neat(options.name)), all = keptOf(home), { apart, alone: whole } = options;
    const kept = found && { ...found, ...(isText(apart) ? { apart: neat(apart) } : {}), ...(found.given && isText(whole) ? { given: { ...found.given, alone: neat(whole) } } : {}) }, missing = kept ? notSaid(kept) : [];
    if (!kept) throw new Problem(`${origin}: no business "${neat(options.name)}" stays open there. ${all.length ? `There ${all.length === 1 ? 'is' : 'are'}: ${all.map((k) => `"${k.name}" at ${k.address}`).join(', ')}` : 'None stays open anywhere'}`);
    if (missing.length && !options.closing) throw new Problem(`${origin}: an older version left "${kept.name}" open, and nobody said yet that ${missing.map(([, what]) => what).join(', and that ')}. It is so: say it with ${missing.map(([option]) => `${option} "…"`).join(' ')}. Not so, or nobody knows: take it back only to close it, with --closing`);
    if (isPlayed(kept)) throw new Problem(`${origin}: a round is being played there now, in "${kept.name}". When it is over, take the business back`);
    const file = path.join(run, 'run.json'), about = readJson(file, {}), was = about.places?.[origin] ?? {}, now = was.space && !endOfSpace(was.space) ? was.space : null;
    notForTrying(was, origin, run);
    if (now) throw new Problem(`${origin}: "${now.name}" is there in this run, and there is one at a time. Its end first, or take "${kept.name}" back in a run of its own: audit.mjs start --mode quick`);
    const have = readJson(passwordsFile(run), {}), clash = Object.keys(kept.passwords ?? {}).filter((n) => Object.hasOwn(have, n) && have[n] !== kept.passwords[n]);
    if (clash.length) throw new Problem(`${listed(clash)} got another password in this run already. Take "${kept.name}" back in a run of its own: audit.mjs start --mode quick`);
    // the run first: a computer that falls between the two leaves a warning at the next start, and no round is played while it stands in a run
    giveAlong(run, kept);
    const folder = path.join(run, 'states'), names = Object.keys(kept.states ?? {});
    if (names.length) mkdirSync(folder, { recursive: true, mode: 0o700 });
    if (names.length && process.platform !== 'win32') chmodSync(folder, 0o700);
    for (const n of names) writeJson(path.join(folder, n), kept.states[n], 0o600);
    const place = placeOfKept(kept), ours = [...new Set([...(was.ours ?? []), ...(place.ours ?? [])])], reads = [...new Set([...(was.reads ?? []), ...(place.reads ?? [])])];
    writeJson(file, { ...about, places: { ...about.places, [origin]: { ...was, ...place, ...(ours.length ? { ours } : {}), ...(reads.length ? { reads } : {}) } } });
    dropKept(home, kept);
    const made = Object.keys(kept.passwords ?? {});
    return [`${origin}: "${kept.name}" is back in this run, open since ${kept.opened}. Whoever comes in looks only, until the product shows them that name`,
      ...(made.length ? [`made passwords: ${listed(made)} (fill-secret ME --made NAME)`] : []), ...names.map((n) => `a saved state: ${path.join(folder, n)}`),
      ...(options.closing ? ['it is here only to close it: nobody works there'] : []),
      `opened in it: ${kept.allow?.map((a) => a.what).join(', ') || 'nothing'}. What sends, and what ends a plan, is opened anew: audit.mjs space allow`,
      `when it was closed: ${kept.given ? `audit.mjs space returned ${origin} "who was asked to close it, and what they answered"` : `audit.mjs space gone ${origin} "how it was seen"`}. To leave it open once more: audit.mjs space keep ${origin} --says "…"`].join('\n');
  });
}

/* A ROUND IN IT (the skill guard) */

const HOUR = 3_600_000;
/** Is a round played there now? One that fell leaves its number behind, and no round takes three hours. */
export const isPlayed = ({ playing }) => !!playing && Date.now() - Date.parse(playing.at) < 3 * HOUR && alive(playing.pid);

/** One round at a time: two at once would sign in the same people twice, and one would close what the other opened. */
export const beginRound = (home, { address, name }) => alone(home, () => {
  const now = keptAt(home, address, name);
  if (!now || isPlayed(now)) throw new Problem(now ? `another round is being played there now, in "${name}", since ${now.playing.at}` : `"${name}" at ${address} was taken back a moment ago`);
  writeKept(home, { ...now, playing: { pid: process.pid, at: new Date().toISOString() } });
});
export const endRound = (home, { address, name }) => alone(home, () => {
  const { playing, ...now } = keptAt(home, address, name) ?? {};
  if (playing?.pid === process.pid) writeKept(home, now);
});

/** What the hands of a round learnt goes back to the file, or the next one would know less than this one did. `states`: the signed-in states by their names, as they are now. Null where the business was taken back meanwhile: then no file comes into being again. */
export const learnBack = (home, { address, name }, run, states = {}) => alone(home, () => {
  const now = keptAt(home, address, name), space = placesOf(run)[address]?.space ?? {}, known = now?.leaks ?? [];
  if (!now) return null;
  const rows = insideOfRun(run).flatMap((m) => m.rows).filter(([h]) => h === address).map(([, what, ...row]) => [what === 'was' ? 'shown' : what, ...row]), names = [...new Set([...(now.names ?? []), ...(space.names ?? [])])];
  const until = Math.max(...[address, ...(now.also ?? [])].map((a) => paceOf(run, a).until ?? 0)), waits = rows.some(([what]) => what === 'tries') ? { until: Date.now() + HOUR, why: 'tries' } : until ? { until, why: 'slow' } : now.waits;
  const next = {
    ...now, ...(names.length ? { names } : {}), memory: memoryOf([...now.memory, ...rows], now), taken: [...new Set([...(now.taken ?? []), ...takenOf(run, address)])], states: { ...now.states, ...states }, ...(waits ? { waits } : {}),
    leaks: [...known, ...leaksOf(run).filter((l) => l.space === address && !known.some((k) => k.leak === l.leak)).map(({ space: _, looked, ...l }) => l)],
  };
  writeKept(home, next);
  return next;
});
