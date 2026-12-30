// Rounds: each chain of ways in a fresh place of its own, several at once, and what is left on the disk when it is over.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { writeJson } from '../../../ux-audit/scripts/lib/base.mjs';
import { alive } from '../../../ux-audit/scripts/lib/person/store.mjs';
import { placesOf } from '../../../ux-audit/scripts/lib/real.mjs';
import { placeOf, stopAll } from './place.mjs';
import { comeOut, walkWay } from './walk.mjs';

let desk = null;
/** The folder of this process alone: clones, and what the hands write. One whose guard is dead was left by a computer that fell: it goes. */
export function deskOf() {
  if (desk) return desk;
  for (const name of readdirSync(tmpdir())) {
    const pid = Number(/^ux-guard-(\d+)-/.exec(name)?.[1]);
    if (pid && !alive(pid)) rmSync(path.join(tmpdir(), name), { recursive: true, force: true, maxRetries: 3 });
  }
  desk = mkdtempSync(path.join(tmpdir(), `ux-guard-${process.pid}-`));
  return desk;
}

let last = null;
/** What has to be done before the folder goes, also when somebody stops the guard in the middle. `null` when it was done. */
export const beforeLeaving = (act) => { last = act; };
/** Everything that was started goes, and everything that was written beside the kept ways. */
export function leave() {
  comeOut();
  const act = last;
  last = null;
  try { act?.(); } catch (error) { process.stderr.write(`${error.message}\n`); }
  stopAll();
  if (desk) rmSync(desk, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  desk = null;
}

/** A signed-in state knows the address where it was saved: what the browser kept for that one goes to where the product stands now. */
function stateFor(way, file, origins, folder) {
  const state = JSON.parse(readFileSync(file, 'utf8')), knew = [...new Set(way.steps.filter((s) => s.act === 'open').flatMap((s) => s.origins))];
  const moved = { ...state, origins: (state.origins ?? []).map((o) => ({ ...o, origin: origins[knew.indexOf(o.origin)] ?? o.origin })) };
  const to = path.join(folder, `state-${way.id}.json`);
  writeFileSync(to, JSON.stringify(moved), { mode: 0o600 });
  return to;
}

const chainsOf = (ways) => { const chains = new Map(); for (const way of ways) chains.set(way.chain, [...(chains.get(way.chain) ?? []), way]); return [...chains.values()]; };

let rounds = 0;
/** One chain, once: its people one after the other in one place, which is fresh when there is a copy to clone. */
async function once(chain, { place, run, states, watch }) {
  const folder = path.join(deskOf(), `round ${rounds += 1}`), walks = new Map();
  mkdirSync(folder, { recursive: true });
  // what the person said of each address goes along: the hands ask it too
  writeJson(path.join(folder, 'run.json'), { places: placesOf(run) });
  const here = place.address ? { origins: [place.address, ...place.also], stop: async () => {} } : await placeOf({ ...place, clones: path.join(deskOf(), 'clones') });
  try {
    for (const way of chain) {
      const file = states[way.id] ?? states['*'];
      walks.set(way.id, await walkWay({ way, origins: here.origins, run: folder, watch: watch.get(way.id), states: file ? { [way.id]: stateFor(way, file, here.origins, folder) } : {} }));
    }
  } finally { await here.stop(); }
  return walks;
}

/** `act(chain, walkOnce)` for each chain, `most` of them at once. After the first that falls no other begins. */
export async function eachChain(ways, about, act) {
  const waiting = chainsOf(ways), many = about.place.address || about.place.ports.some((p) => p.includes('=')) ? 1 : about.most;
  let fell = null;
  const worker = async () => { while (waiting.length && !fell) { const chain = waiting.shift(); try { await act(chain, (of = chain) => once(of, about)); } catch (error) { fell ??= error; } } };
  await Promise.all(Array.from({ length: Math.min(many, waiting.length) }, worker));
  if (fell) throw fell;
}

/** A picture is taken out of the round before its folder goes. */
export function takePicture(from, to) {
  if (!from || !existsSync(from)) return null;
  mkdirSync(path.dirname(to), { recursive: true });
  cpSync(from, to);
  return to;
}
