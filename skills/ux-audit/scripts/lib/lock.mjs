// One at a time over the memory of a project, also when two sessions check two parts of it at once.
import { existsSync, linkSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { hostname } from 'node:os';
import path from 'node:path';
import { Problem, pause } from './base.mjs';

const PATIENCE = 20_000; // nobody holds it for more than a moment: it is taken to read a file and to write it
/** What Windows says of a file that is just going away, or that an antivirus reads: in a moment it may be ours. */
const BUSY = process.platform === 'win32' ? ['EPERM', 'EACCES', 'EBUSY'] : [];
const TOO_LONG = 60_000; // a holder that we cannot ask about (another computer, a number that was given to another program)

/** Runs `act` while nobody else changes this folder. `act` gets a question: do we still hold it? */
export function alone(folder, act, { patience = PATIENCE } = {}) {
  mkdirSync(folder, { recursive: true });
  const lock = path.join(folder, '.lock');
  const mine = JSON.stringify({ pid: process.pid, host: hostname(), at: Date.now(), word: randomBytes(8).toString('hex') });
  const until = Date.now() + patience;
  for (let refused; (refused = take(lock, mine)) !== null;) {
    const holder = readOr(lock);
    if (holder !== null && gone(lock, holder)) clear(lock, holder);
    else if (Date.now() > until && holder === null && refused.code !== 'EEXIST') throw refused;
    else if (Date.now() > until) throw new Problem(`another audit of this project is writing right now (${lock}). Try again in a moment`);
    else pause(20 + Math.random() * 40);
  }
  try {
    return act(() => readOr(lock) === mine);
  } finally {
    if (readOr(lock) === mine) rmSync(lock, { force: true });
  }
}

/** Made in one step together with what it says, so that no lock is ever seen without its holder. Null when it is ours, or what stood in the way. */
function take(lock, mine) {
  const spare = `${lock}.${process.pid}.${randomBytes(4).toString('hex')}`;
  try {
    writeFileSync(spare, mine);
    linkSync(spare, lock);
    return null;
  } catch (error) {
    if (error.code === 'EEXIST') return error;
    if (existsSync(lock)) return Object.assign(error, { code: 'EEXIST' });
    // a disk that knows no links (exFAT, some shared folders): the file is made only if it is not there
    try {
      writeFileSync(lock, mine, { flag: 'wx' });
      return null;
    } catch (second) {
      if (second.code === 'EEXIST' || BUSY.includes(second.code)) return second;
      throw second;
    }
  } finally {
    rmSync(spare, { force: true });
  }
}

const readOr = (file) => {
  try {
    return readFileSync(file, 'utf8');
  } catch {
    return null;
  }
};

const ageOf = (file) => {
  try {
    return Date.now() - statSync(file).mtimeMs;
  } catch {
    return 0;
  }
};

function gone(lock, text) {
  if (ageOf(lock) > TOO_LONG) return true;
  let holder;
  try {
    holder = JSON.parse(text);
  } catch {
    return ageOf(lock) > 5_000; // half written: its maker may still be at it
  }
  if (holder.host !== hostname()) return false;
  try {
    process.kill(holder.pid, 0);
    return false;
  } catch (error) {
    return error.code === 'ESRCH';
  }
}

/**
 * Removes the lock of a holder that died. Two who saw the same dead holder must not remove the lock that one of them
 * has made since: so it is done behind a door of its own, and only if it still says the same.
 */
export function clear(lock, holder) {
  const door = `${lock}.door`;
  try {
    writeFileSync(door, String(process.pid), { flag: 'wx' });
  } catch (error) {
    if (error.code !== 'EEXIST' && !BUSY.includes(error.code)) throw error;
    if (ageOf(door) > 10_000) rmSync(door, { force: true });
    pause(30);
    return;
  }
  try {
    if (readOr(lock) === holder) rmSync(lock, { force: true });
  } finally {
    rmSync(door, { force: true });
  }
}
