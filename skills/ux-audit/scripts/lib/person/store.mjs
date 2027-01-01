// What is kept on disk: who is in (one folder for the whole computer), and the record of each member inside its run.
import { createHash } from 'node:crypto';
import { appendFileSync, chmodSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir, uptime, userInfo } from 'node:os';
import { join, resolve } from 'node:path';
import { writeWhole } from '../base.mjs';
import { UsageError } from './args.mjs';
import { left } from './tool.mjs';

/** The folder of who is in may stand where everybody can write: it is taken only when it is a real folder of this user, and closed to others. */
export function trusted(dir, uid = process.getuid?.()) {
  if (uid === undefined) return dir;
  const found = lstatSync(dir);
  if (found.isSymbolicLink()) throw new Error(`${dir} is a link: remove it`);
  if (found.uid !== uid) throw new Error(`${dir} belongs to another user: set UX_AUDIT_PERSON_HOME to a folder of your own`);
  if (found.mode & 0o077) chmodSync(dir, 0o700);
  return dir;
}

export function home() {
  const dir = resolve(process.env.UX_AUDIT_PERSON_HOME || join(tmpdir(), `ux-audit-person-${process.getuid?.() ?? userInfo().username}`));
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  return trusted(dir);
}

export const folder = (...parts) => { const dir = join(...parts); mkdirSync(dir, { recursive: true, mode: 0o700 }); return dir; };
export const readJson = (file) => { try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return null; } };

/** A file that whoever reads it meanwhile sees whole or not at all, and nobody but this user. */
export const writeJson = (file, value) => writeWhole(file, `${JSON.stringify(value, null, 2)}\n`, 0o600);

export const alive = (pid) => { if (!pid) return false; try { process.kill(pid, 0); return true; } catch (error) { return error.code === 'EPERM'; } };
export const kill = (pid) => { try { if (pid) process.kill(pid, 'SIGKILL'); } catch { /* it is gone */ } };

/** One at a time under a name. A lock whose holder died is taken over. `rest`: the time that is left, for a process that lives longer than one command. */
export async function withLock(name, work, rest = left) {
  const locks = folder(home(), 'locks');
  const lock = join(locks, name);
  const mine = `${lock}.${process.pid}`;
  mkdirSync(mine, { recursive: true });
  writeFileSync(join(mine, 'pid'), String(process.pid));
  for (;;) {
    try { renameSync(mine, lock); break; } catch (error) {
      if (!['EEXIST', 'ENOTEMPTY', 'EPERM', 'EACCES'].includes(error.code)) throw error;
    }
    let holder = null;
    try { holder = Number(readFileSync(join(lock, 'pid'), 'utf8')); } catch { /* it was just let go */ }
    if (holder && !alive(holder)) {
      try { renameSync(lock, `${mine}.dead`); rmSync(`${mine}.dead`, { recursive: true, force: true }); } catch { /* somebody else took it over */ }
      continue;
    }
    if (rest() <= 3000) { rmSync(mine, { recursive: true, force: true }); throw new Error('another command of this member is still working: try again'); }
    await new Promise((r) => setTimeout(r, 50));
  }
  try { return await work(); } finally { letGo(lock, `${mine}.done`); }
}

/** Away in one step, and only then erased: an empty folder that still stands under the name would be taken by whoever waits, and be erased under their hands. */
function letGo(lock, aside) {
  let at = aside;
  try { renameSync(lock, aside); } catch { at = lock; /* Windows, while somebody reads in it */ }
  rmSync(at, { recursive: true, force: true, maxRetries: 5, retryDelay: 20 });
}

/* Two checks may run on one computer at once, each with a `flow1-a` of its own: a member is a name in a run. */
export const placeOf = (member, run) => `${member}@${createHash('sha1').update(resolve(run)).digest('hex').slice(0, 8)}`;
const fileIn = (kind) => (member, run) => join(folder(home(), kind), `${placeOf(member, run)}.json`);
export const memberFile = fileIn('members');
export const seenFile = fileIn('seen');
const allIn = (kind) => readdirSync(folder(home(), kind)).filter((f) => f.endsWith('.json')).map((f) => readJson(join(home(), kind, f))).filter(Boolean);
export const members = () => allIn('members');

/**
 * Whom a command speaks of: the one of `run` where it is said, else the only one of that name, else the one who came in from the folder the
 * command is given in. Null where nobody is; where it stays unclear nothing is guessed.
 */
export function whose(member, { run, from = process.cwd() } = {}, all = members()) {
  const named = all.filter((m) => m.member === member && (!run || m.run === resolve(run)));
  const here = named.length > 1 ? named.filter((m) => m.from === from) : named;
  if (here.length === 1) return here[0];
  if (!named.length) return null;
  throw new UsageError(`${named.length} checks on this computer have a ${member}. Say which, before the name: --run <folder>\n${named.map((m) => `  ${m.run}`).join('\n')}`);
}

/** Who was in last under a name, also when they left: for what is read after a job. */
export function lastOf(member, { run, from = process.cwd() } = {}) {
  const now = whose(member, { run, from });
  if (now) return now;
  const named = allIn('seen').filter((m) => m.member === member && (!run || m.run === resolve(run))).sort((a, b) => b.at - a.at);
  return named.find((m) => m.from === from) ?? named[0] ?? null;
}

export const LEFT_BEHIND = 2 * 3600_000;
/** A check that broke off leaves its people in. Whoever did not move for two hours is one of those. */
export const leftBehind = (m) => idleOf(m) > LEFT_BEHIND;
/** For how long a member did not move: the time of their file, which every command of theirs writes. */
export const idleOf = (m) => { try { return Date.now() - statSync(memberFile(m.member, m.run)).mtimeMs; } catch { return 0; } };

/* Who waits for a seat: since when, and when they asked last. */
export const waitFile = fileIn('waits');
export const waiting = () => allIn('waits');

/* Who sleeps (hands.mjs): what opens their browser again, and beside it the sign-in, in a file that is not taken for a member */
export const sleeperFile = fileIn('asleep');
export const signInFile = (member, run) => sleeperFile(member, run).replace(/json$/, 'state');
export const sleepers = () => allIn('asleep').filter((m) => !existsSync(memberFile(m.member, m.run)));
export const forget = (m) => { for (const file of [sleeperFile(m.member, m.run), signInFile(m.member, m.run)]) rmSync(file, { force: true }); };

/** In: its door and its browser both run. One that is still opening is held by the command that opens it. */
/* the computer was started since: nothing of theirs runs any more, and their numbers may be those of any other program by now */
export const isGoneBy = (s) => Date.parse(s.since ?? '') < Date.now() - uptime() * 1000 - 5000;
export const isIn = (s) => !isGoneBy(s) && (s.opening ? alive(s.opening) : alive(s.doorPid) && alive(s.browserPid));

/** The door of a browser says here that it closed for good: one of its places became real while somebody was in (door.mjs, gate.mjs). */
export const closedFile = (session) => join(home(), 'work', session, 'closed');

export const peopleDir = (run, member) => folder(run, 'people', member);
export const logFile = (run, member) => join(peopleDir(run, member), 'record.json');
export const recordOf = (run, member) => readJson(logFile(run, member)) ?? { member, sessions: [], jobs: [], outside: [], between: [] };
export const keepRecord = (run, member, record) => writeJson(logFile(run, member), record);
export const append = (file, value) => appendFileSync(file, `${JSON.stringify(value)}\n`, { mode: 0o600 });
export const lines = (file) => { try { return readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
