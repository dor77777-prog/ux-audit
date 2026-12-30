// The businesses of the check that stayed open in a living system, for the round after each update: a file for each in the home, for this user alone. docs/PLAN-guard-living.md
import { chmodSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { isObject, readJson, writeJson } from './base.mjs';

const folderOf = (home) => path.join(home, 'spaces');
const fileOf = (home, { address, name }) => path.join(folderOf(home), `${new URL(address).host.replace(/[^\w.-]+/g, '-')}-${createHash('sha256').update(`${address}\n${name}`).digest('hex').slice(0, 8)}.json`);

/** Every one that stays, as its file says it. Its passwords and states are in it: nothing of what comes from here is printed whole. */
export function keptOf(home) {
  const folder = folderOf(home);
  if (!existsSync(folder)) return [];
  return readdirSync(folder).filter((f) => f.endsWith('.json')).sort().map((f) => readJson(path.join(folder, f), null)).filter((k) => isObject(k) && k.address && k.name);
}
export const keptAt = (home, address, name) => keptOf(home).find((k) => k.address === address && k.name === name) ?? null;

export function writeKept(home, kept) {
  mkdirSync(folderOf(home), { recursive: true, mode: 0o700 });
  // the folder may stand there from before, with other rights; Windows has none of this kind
  if (process.platform !== 'win32') chmodSync(folderOf(home), 0o700);
  writeJson(fileOf(home, kept), kept, 0o600);
}
export const dropKept = (home, kept) => rmSync(fileOf(home, kept), { force: true });

/** What "start" and "space" say of each: that it stays, since when, and how one closes it. */
export const stayingInWords = (home) => keptOf(home).map(({ address, name, opened, leaks = [] }) => `"${name}" at ${address} stays open since ${String(opened).slice(0, 10)}, for the round after each update. To close it, or to work in it: audit.mjs space back ${address} --name "${name}"${
  leaks.some((l) => !l.looked) ? `. ONE BUSINESS WAS SEEN IN ANOTHER THERE, and no round is played until: audit.mjs space looked ${address} --says "…"` : ''}`).join('\n');
