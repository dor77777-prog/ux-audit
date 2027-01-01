// "Real people use this place", said of an address of this computer: a copy that reads the real base does so in the next run too. So that word is of the
// project. It is kept in its home beside the runs: places.json, { "http://localhost:3000": { is: "real", says, run, heard: { <run>: "real" } } }.
// An address that is not of this computer is real in every run until something else is said of it there, so nothing of it is kept here.
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { Problem, isObject, readJson, writeJson } from './base.mjs';
import { alone } from './lock.mjs';

/** This computer. Everything else is real, until somebody said that it is a place for trying. */
export const isHere = (origin) => /^https?:\/\/(localhost|[\w-]+\.localhost|127(\.\d{1,3}){3}|\[::1\])(:\d+)?$/i.test(origin);

/** What run.json keeps of each address: { is: 'trial'|'real', says, may: ['POST /api/calls'], mark, ours: ['050-0000417'], fields: ['mode', 'status=2'], people: ['workerId=5'], reads: ['POST /calls/data'] } */
export function placesOf(run) {
  const file = path.join(run, 'run.json'), about = readJson(file, {}), places = isObject(about) ? about.places ?? {} : null;
  // what cannot be read is not "nothing was said"
  if (!isObject(places)) throw new Problem(`${file} does not hold what was said of each address: "places" is one object. Nothing was changed.`);
  return places;
}

/** The home that a run belongs to, or null: the guard and the quick look work in folders of their own. */
const homeOf = (run) => { const runs = path.dirname(path.resolve(run)); return path.basename(runs) === 'runs' ? path.dirname(runs) : null; };
const fileOf = (home) => path.join(home, 'places.json');
const originOf = (address) => { try { return new URL(address).origin; } catch { return ''; } };
/* one server, whatever this computer is called: localhost, 127.0.0.1, app.localhost */
const portOf = (origin) => { const { port, protocol } = new URL(origin); return port || (protocol === 'https:' ? '443' : '80'); };
/* and these are nothing but that server; behind app.localhost and live.localhost may stand two */
const isBare = (origin) => !/\w\.localhost(:\d+)?$/i.test(origin);

function keptIn(home) {
  const kept = readJson(fileOf(home), null);
  if (kept !== null && !(isObject(kept) && Object.values(kept).every(isObject))) throw new Problem(`${fileOf(home)} does not hold what was said of each address of this computer. Nothing was changed.`);
  return kept;
}

/** This word of a run was not heard here yet. One that was carried into the run is none of its own. */
const isNews = (all, run, origin, said) => isHere(origin) && !!said?.is && !said.from && all?.[origin]?.heard?.[run] !== said.is;

/**
 * What is kept, and every word that stands in a run and was not heard here yet: of an older version, which kept it in the run alone. "Real" counts whenever it
 * is heard; "for trying" only when it was said openly, in a later run.
 */
function gathered(home) {
  const all = { ...keptIn(home) }, runs = path.join(home, 'runs');
  for (const run of existsSync(runs) ? readdirSync(runs).sort() : []) for (const [address, said] of Object.entries(placesOf(path.join(runs, run)))) {
    const origin = originOf(address), was = all[origin];
    if (!isNews(all, run, origin, said)) continue;
    const counts = !was || said.is !== 'trial' || (!!said.says && run > was.run), heard = { ...was?.heard, [run]: said.is };
    all[origin] = counts ? { is: said.is === 'trial' ? 'trial' : 'real', ...(said.says ? { says: said.says } : {}), run, heard } : { ...was, heard };
  }
  return all;
}

const wordsOf = (home) => keptIn(home) ?? gathered(home);

/** The addresses of this computer that real people use, as the project knows it: [{ origin, says, run }]. */
export const realAt = (home, words = wordsOf(home)) => Object.entries(words).filter(([, { is }]) => is === 'real').map(([origin, { says, run }]) => ({ origin, says, run }));

/**
 * What was said of this address when it was said to be real, or null: under this name, or under another name of the same server. Where this name was said to be
 * for trying, the later word of the two stands.
 */
export function realIn(home, origin) {
  if (!home || !isHere(origin)) return null;
  const words = wordsOf(home), own = words[origin], isReal = (at) => words[at].is === 'real';
  const isLater = (word) => (word.at && own.at ? word.at >= own.at : word.run >= own.run);
  const at = own && isReal(origin) ? origin : Object.keys(words).find((other) => isReal(other) && portOf(other) === portOf(origin) && (!own || (isBare(other) && isBare(origin) && isLater(words[other]))));
  return at ? { origin: at, says: words[at].says, run: words[at].run } : null;
}
export const realInHomeOf = (run) => { const home = homeOf(run); return home ? realAt(home).map(({ origin }) => origin) : []; };
export const realBefore = (run, origin) => realIn(homeOf(run), origin);

/** In words, for whoever leads: where that was said, and what. */
export const saidIn = ({ run, says }) => `said in the run ${run}${says ? `: "${says}"` : ''}`;

/** Brings together what stands in the runs, as a new one opens. Returns what is real. */
export const gatherWords = (home) => alone(home, () => { const words = gathered(home); writeJson(fileOf(home), words); return realAt(home, words); });

/** Keeps what was said now of one address in one run. Whoever calls holds the home (lock.mjs). */
export function keepWord(run, origin, { is, says }) {
  const home = homeOf(run), name = path.basename(run);
  if (!home || !isHere(origin)) return;
  const all = gathered(home);
  writeJson(fileOf(home), { ...all, [origin]: { is, ...(says ? { says } : {}), run: name, at: new Date().toISOString(), heard: { ...all[origin]?.heard, [name]: is } } });
}

/**
 * Somebody comes in. What this run itself says of its addresses is heard by the project first: should it be lost in run.json while they are in, it holds for
 * whoever comes in after them. And an address that an earlier run said to be real stands in this run too from now on, so that its report knows on what place it
 * was. Returns what was carried here, now or before, in words.
 */
export function carryWords(run, origins) {
  const home = homeOf(run), all = home && keptIn(home);
  if (home && Object.entries(placesOf(run)).some(([address, said]) => isNews(all, path.basename(run), originOf(address), said))) gatherWords(home);
  const found = () => { const places = placesOf(run); return origins.flatMap((origin) => { const word = places[origin]?.is ? null : realBefore(run, origin); return word ? [[origin, word]] : []; }); };
  if (found().length) alone(home, () => {
    const file = path.join(run, 'run.json'), about = readJson(file, {});
    writeJson(file, { ...about, places: { ...about.places, ...Object.fromEntries(found().map(([origin, word]) => [origin, { ...about.places?.[origin], is: 'real', says: saidIn(word), from: word.run }])) } });
  });
  const places = placesOf(run);
  return origins.filter((origin) => places[origin]?.from).map((origin) => `that real people use ${origin} was ${places[origin].says}, and it holds in this run too`);
}

/** The file of the project's word for a run, for whoever watches it, or null. */
export const wordFile = (run) => { const home = homeOf(run); return home && fileOf(home); };
