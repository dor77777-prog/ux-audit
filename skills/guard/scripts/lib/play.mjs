// The round after an update, played: with nobody beside it, in a business that is there for good, and what came of it kept beside its steps.
import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { Problem, clock, readJson, writeJson } from '../../../ux-audit/scripts/lib/base.mjs';
import { alone } from '../../../ux-audit/scripts/lib/lock.mjs';
import { homeOf, rootOf, settingsOf } from '../../../ux-audit/scripts/lib/places.mjs';
import { isHere, levelOf, placesOf } from '../../../ux-audit/scripts/lib/real.mjs';
import { runsOf } from '../../../ux-audit/scripts/lib/runs.mjs';
import { firstServed, updatedSince } from '../../../ux-audit/scripts/lib/served.mjs';
import { realIn } from '../../../ux-audit/scripts/lib/word.mjs';
import { businessOf, roundIn, sampleFor, stayingAt } from './living.mjs';
import { beforeLeaving, deskOf, leave, takePicture } from './rounds.mjs';
import { answersOf, cameBy, compare, markOf, openedBy, problemsOf, waysOf } from './steps.mjs';
import { tellRound, wordsOf } from './tell.mjs';
import { walkWay } from './walk.mjs';

/** Pictures are kept of so many rounds; what came of a round is kept for good. */
const PICTURES = 5;

const roundsIn = (home) => { const folder = path.join(home, 'rounds'); return existsSync(folder) ? readdirSync(folder).filter((n) => existsSync(path.join(folder, n, 'round.json'))) : []; };

function roundOf(home, named) {
  const there = roundsIn(home), name = named ?? (there.length === 1 ? there[0] : null);
  if (named && (/[\\/]/.test(named) || named.startsWith('.'))) throw new Problem(`${named}: a round has a name, and no path`);
  if (!name && there.length) throw new Problem(`which round? There are: ${there.join(', ')}`);
  const folder = path.join(home, 'rounds', name ?? 'after an update'), file = path.join(folder, 'round.json');
  if (!existsSync(file)) throw new Problem(`${named ? `there is no round "${named}"` : 'there is no round here yet'}${there.length ? ` (there are: ${there.join(', ')})` : ''}. Its steps are written once, in ${file}. This is one, to begin from:\n${JSON.stringify(sampleFor(home), null, 2)}`);
  const round = readJson(file), problems = problemsOf(round);
  if (problems.length) throw new Problem([`${file} cannot be played yet:`, ...problems.map((p) => `- ${p}`)].join('\n'));
  return { name: path.basename(folder), folder, round };
}

/** What was said last of an address, in any run of the project. The file of a round has no say in it. */
function placesFor(home, origins) {
  const runs = runsOf(home).reverse(), places = {}, [stays] = stayingAt(home, origins);
  if (stays) throw new Problem(`${stays.address} is an address that real people use, and a business of the check, "${stays.name}", stays open there. A round is played only inside it, and says so: "business": "${stays.name}"`);
  for (const origin of origins) {
    const run = runs.find((r) => placesOf(r.folder)[origin])?.folder, level = run ? levelOf(run, origin).level : isHere(origin) && !realIn(home, origin) ? 'trial' : 'look';
    if (level !== 'trial') throw new Problem(`${origin} is an address that real people use, until somebody said otherwise: a round saves, approves and closes, and nothing of that is done there. If it surely is a place for trying, the person says so, and it is written down first: audit.mjs place ${origin} --is trial --says "who said so, and where it stands". In a living system a round is played inside a business of the check that the person left open after a check (audit.mjs space keep), and its steps name it: "business": "…"`);
    if (run) places[origin] = placesOf(run)[origin];
  }
  return places;
}

function statesFor(home, folder, people) {
  const states = {};
  for (const [who, { state }] of Object.entries(people)) if (state) {
    states[who] = [path.join(folder, state), path.join(home, 'states', state)].find((file) => existsSync(file));
    if (!states[who]) throw new Problem(`${who}: the state that lets them in is not there: ${path.join(home, 'states', state)}. It is made once: person.mjs open, sign in, and person.mjs state ${/^[a-z][a-z0-9-]*$/.test(who) ? who : 'NAME'} --save FILE`);
  }
  return states;
}

const resultFile = (folder, n) => path.join(folder, String(n), 'result.json');
const numbersIn = (folder) => readdirSync(folder).filter((n) => /^\d+$/.test(n)).map(Number).sort((a, b) => a - b);

/** A number is taken before anything opens, and is never given twice: whoever falls in the middle leaves it behind, and what stands there under it is known. */
const takeNumber = (folder, round) => alone(folder, () => {
  const n = (numbersIn(folder).at(-1) ?? 0) + 1;
  mkdirSync(path.join(folder, String(n)));
  writeJson(resultFile(folder, n), { n, mark: markOf(round, n), at: clock().minute });
  return n;
});

const say = (text) => process.stderr.write(`${text}\n`);

async function once({ folder, round, places, states, there }) {
  const n = takeNumber(folder, round), gate = round.gate && process.env[round.gate], served = await firstServed(round.address, gate), at = clock().minute, from = Date.now(), files = path.join(folder, 'files'), ways = waysOf(round, { n, ...(existsSync(files) ? { files } : {}) }), walks = new Map(), run = path.join(deskOf(), 'runs', `round ${n}`);
  mkdirSync(run, { recursive: true });
  // the hands ask by themselves what was said of the place
  if (there) there.prepare(run); else writeJson(path.join(run, 'run.json'), { places });
  const answers = () => {
    const said = answersOf(round, ways, walks), leaks = there?.leaks() ?? [], unsent = [...new Set([...walks.values()].flatMap((w) => w.unsent ?? []))];
    return { n, mark: markOf(round, n), at, minutes: Math.round((Date.now() - from) / 60_000), ...said, ...(there ? { business: { name: there.name, address: there.address } } : {}), ...(leaks.length ? { out: 'leak', leaks } : {}), ...(unsent.length ? { unsent } : {}) };
  };
  // what was held and what was seen is known only in this folder: it is told also when somebody stops the round in the middle. Whoever was at work then may have opened something, and the next round says so
  if (there) beforeLeaving(() => { there.keep(); writeJson(resultFile(folder, n), { ...answers(), out: there.leaks().length ? 'leak' : 'stopped', open: true }); there.done(); });
  const walk = async (way) => {
    if (!there) return walkWay({ way, origins: way.steps[0].origins, run, states: states[way.who] ? { [way.id]: states[way.who] } : {}, round: true });
    const by = there.way(way.who), save = there.comes(way.who), goes = by === 'state' ? cameBy(way, there.stood(way.who)) : way;
    if (!by) return null;
    ways[ways.indexOf(way)] = goes;
    const walked = await walkWay({ way: goes, origins: goes.steps[0].origins, run, states: by === 'state' ? { [way.id]: save } : {}, round: true, there: { home: there.address, save, leaks: there.leaks } });
    if (walked.stopped && goes.steps[walked.stopped.step].of < 0) there.failed(way.who);
    // what was seen at the very end, while the browser closed
    if (there.after(way.who, by === 'come' ? walked.stood : undefined).length) walked.stopped ??= { step: goes.steps.length - 1, kind: 'leak', words: '', now: [] };
    return walked;
  };
  const go = async (list) => {
    for (const way of list) {
      say(`round ${n}, ${way.who}: ${(way.end ? round.end : round.steps).filter((_, k) => way.steps.some((s) => s.of === k)).map((s) => s.name).join(', ')}`);
      const walked = await walk(way);
      if (!walked) return;
      walks.set(way.id, walked);
      if (walked.stopped) return;
    }
  };
  await go(ways.filter((w) => !w.end));
  // what was opened is closed also when something stopped before it. Not after one business was seen in another: then nothing is written there any more
  if (openedBy(ways, walks) && !there?.leaks().length) await go(ways.filter((w) => w.end));
  // an update that came while the round worked: nobody can say which version it met. Only a round that says yes or no asks: another one may have stopped because the product asked to wait
  const said = answers(), result = { ...said, ...(['passed', 'failed'].includes(said.out) && await updatedSince(round.address, served, gate) ? { updated: true } : {}) };
  for (const [end, rows] of [[false, result.steps], [true, result.end]]) rows.forEach((row, k) => {
    const way = ways.find((w) => w.end === end && w.steps.some((s) => s.of === k)), walk = walks.get(way.id), name = `${end ? 'end-' : ''}${k + 1}.png`;
    if (row.is === 'unreached') return;
    const shots = readdirSync(path.join(run, 'shots')).filter((f) => f.startsWith(`${way.id}-`)).sort();
    const shot = ['failed', 'held', 'leak'].includes(row.is) ? shots.length && path.join(run, 'shots', shots.at(-1)) : walk.steps.filter((s, i) => s?.shot && way.steps[i].of === k).at(-1)?.shot;
    if (takePicture(shot, path.join(folder, String(n), name))) row.picture = name;
  });
  writeJson(resultFile(folder, n), result);
  there?.keep();
  return result;
}

/** One command, and one line at its end: 0 it passed, 3 it did not, 1 it could not be played or the hold stopped a step of it. */
export async function playRound({ run: named, options }) {
  const home = homeOf(rootOf('.')), { name, folder, round } = roundOf(home, named), origins = [round.address, ...(round.also ?? [])].map((a) => new URL(a).origin);
  // a business of the check in a living system, or a place for trying
  const kept = round.business === undefined ? null : businessOf(home, round, origins[0]);
  const about = { folder, round, ...(kept ? { there: roundIn(home, kept, round.people) } : { places: placesFor(home, origins), states: statesFor(home, folder, round.people) }) }, earlier = numbersIn(folder).map((n) => readJson(resultFile(folder, n), null)).filter(Boolean);
  let now = await once(about), first = null;
  const last = earlier.filter((r) => ['passed', 'failed'].includes(r.out) && !r.again).at(-1), fell = (r) => [...r?.steps ?? [], ...r?.end ?? []].find((s) => s.is === 'failed'), [here, before] = [fell(now), fell(last)];
  // what stopped as it stopped the last time is no news. Anything else is played once more, on something new, before it is believed; and so is a round in whose middle the system was updated, whatever came of it
  const told = ['passed', 'failed'].includes(now.out);
  if (told && !about.there?.waits() && (now.updated || (now.out === 'failed' && !(before && before.name === here.name && before.stop?.kind === here.stop.kind)))) {
    say(now.updated ? 'the system was updated in the middle: once more, on what is there now' : `stopped at "${here.name}": once more, to be sure`);
    first = { ...now, again: true };
    writeJson(resultFile(folder, first.n), first);
    now = await once(about);
  }
  // updated again, or it could not be played again: then neither yes nor no is said
  if (now.updated && ['passed', 'failed'].includes(now.out)) {
    now = { ...now, out: 'updated' };
    writeJson(resultFile(folder, now.n), now);
  }
  beforeLeaving(null);
  about.there?.done();
  leave();
  for (const n of numbersIn(folder).slice(0, -PICTURES)) for (const file of readdirSync(path.join(folder, String(n)))) if (file.endsWith('.png')) rmSync(path.join(folder, String(n), file), { force: true });
  const at = path.join(folder, String(now.n)), shown = { ...now, minutes: now.minutes + (first?.minutes ?? 0), steps: now.steps.map((s) => ({ ...s, ...(s.picture ? { picture: path.join(at, s.picture) } : {}) })), end: now.end.map((s) => ({ ...s, ...(s.picture ? { picture: path.join(at, s.picture) } : {}) })) };
  const left = [earlier.at(-1), first].filter((r) => r && (r.open || !r.out)).map((r) => r.mark);
  return { text: tellRound({ name, now: shown, first, against: now.out === 'updated' ? null : compare(now, earlier), left, pictures: at, words: wordsOf(options.language ?? settingsOf(home).language ?? 'en') }), code: { passed: 0, failed: 3, leak: 3, unplayed: 1, unproven: 1, held: 1, updated: 1 }[now.out] };
}
