// The memory of a project: every finding with its number for good, what the person decided of it, and every run.
import path from 'node:path';
import { Problem, clock, isObject, readJson, writeJson } from './base.mjs';
import { alone } from './lock.mjs';
import { thereOf } from './risk.mjs';

export const DECIDED = ['fixed', 'accepted', 'refused'];

const fileOf = (home) => path.join(home, 'ledger.json');

/** Reads it, also one that the version before wrote. */
export function ledgerOf(home) {
  const kept = readJson(fileOf(home), {});
  if (!isObject(kept) || (kept.findings !== undefined && !isObject(kept.findings))) throw new Problem(`${fileOf(home)} is not a ledger. Nothing was changed.`);
  const runs = (kept.runs ?? []).map((r, i) => ({ ...r, number: r.number ?? i + 1 }));
  return { version: 2, findings: kept.findings ?? {}, runs, taken: kept.taken ?? {}, counter: Math.max(kept.counter ?? 0, 0, ...runs.map((r) => r.number)) };
}

/** Changes it while nobody else does. `act` gets it as it is now, and what `act` returns comes back. */
export function changeLedger(home, act) {
  return alone(home, (stillOurs) => {
    const ledger = ledgerOf(home), answer = act(ledger);
    if (!stillOurs()) throw new Problem('this computer slept in the middle of the work, and somebody else took over. Run it again');
    writeJson(fileOf(home), ledger);
    return answer;
  });
}

export const numberOf = (id) => Number(/^U(\d+)$/.exec(id)?.[1] ?? 0);
export const nextNumber = (ledger) => Math.max(0, ...Object.keys(ledger.findings).map(numberOf), ...Object.keys(ledger.taken).map(numberOf)) + 1;

/** Numbers for new findings of a run. Whoever asks next gets others. */
export function takeIds(home, run, many) {
  return changeLedger(home, (ledger) => {
    const first = nextNumber(ledger), ids = Array.from({ length: many }, (_, i) => `U${first + i}`);
    for (const id of ids) ledger.taken[id] = run;
    return ids;
  });
}

export function inState(ledger, ...states) {
  return Object.entries(ledger.findings)
    .filter(([, f]) => states.includes(f.state))
    .sort(([a, x], [b, y]) => String(x.priority).localeCompare(String(y.priority)) || numberOf(a) - numberOf(b));
}

/** One that was said to be mended brings the other places of its mend, as long as nobody has looked there. */
export const lineOf = ([id, f]) => `  ${id} ${f.priority} ${f.title}${f.why ? ` (${f.why})` : ''}${f.state === 'fixed' && thereOf(f) ? `\n     try there too: ${thereOf(f)}` : ''}`;

/** The place of a run in the order of the runs, by its number and not by its name. */
export const orderOf = (ledger, run) => ledger.runs.find((r) => r.run === run)?.number ?? null;

/** Said to be mended, and no run has looked since. */
export function waitsForALook(f) {
  if (f.state !== 'fixed' || !f.settled) return false;
  if ('looked' in f) return !f.looked;
  // the version before wrote only the day: on the same day it is not known which came first
  return String(f.last ?? '').slice(0, 10) <= f.settled;
}

export function settle(home, id, state, why) {
  return changeLedger(home, (ledger) => {
    const f = ledger.findings[id];
    if (!f) throw new Problem(`${id} is not in ${fileOf(home)}`);
    Object.assign(f, { state, why, settled: clock().day, looked: null });
    return lineOf([id, f]);
  });
}
