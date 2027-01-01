// The small things that everything here uses: a refusal in words, files that are written whole, programs that are run without a shell.
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

/** Something that the person or Claude has to do otherwise. Its words are the whole message; there is no trace of code. */
export class Problem extends Error {}

export function readJson(file, other) {
  if (!existsSync(file)) return other;
  let text;
  try {
    text = readFileSync(file, 'utf8');
    return JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch (error) {
    // the parser's own words may quote what stands in the file, so only the place is said
    if (text === undefined) throw new Problem(`${file} cannot be read (${error.code ?? 'unknown'})`);
    throw new Problem(`${file} is not whole JSON${placeOf(text, error)}. Nothing was changed.`);
  }
}

function placeOf(text, error) {
  const at = /position (\d+)/.exec(error.message);
  return at ? `, near line ${text.slice(0, Number(at[1])).split('\n').length}` : '';
}

let written = 0;

/** Written beside and then put in place in one step: whoever reads meanwhile sees the old one or the new one, never half. */
export function writeWhole(file, text, mode) {
  mkdirSync(path.dirname(file), { recursive: true });
  const spare = `${file}.${process.pid}.${written += 1}.new`;
  try {
    writeFileSync(spare, text, mode === undefined ? {} : { mode });
    putInPlace(spare, file);
  } catch (error) {
    rmSync(spare, { force: true });
    throw error;
  }
}

function putInPlace(spare, file) {
  for (let turn = 0; ; turn += 1) {
    try {
      renameSync(spare, file);
      return;
    } catch (error) {
      // on Windows a file that somebody is reading at this moment is not replaced: a moment later it is
      if (!['EPERM', 'EACCES', 'EBUSY'].includes(error.code) || turn === 9) throw error;
      pause(30);
    }
  }
}

export const writeJson = (file, data, mode) => writeWhole(file, `${JSON.stringify(data, null, 2)}\n`, mode);

export function pause(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

const two = (n) => String(n).padStart(2, '0');

/** Now, in the parts of this computer's clock. */
export function clock(at = new Date()) {
  const day = `${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}`;
  return { day, minute: `${day} ${two(at.getHours())}:${two(at.getMinutes())}`, stamp: `${day}-${two(at.getHours())}${two(at.getMinutes())}`, iso: at.toISOString() };
}

export const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
/**
 * A folder in which a browser worked, taken away. On Windows something of the browser may still stand in it for a moment: a few more tries, and what stays
 * harms nobody. Never a fall: what was asked for is done by then.
 */
export function takeAway(folder) {
  try { rmSync(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); } catch { /* the computer clears its temporary folders */ }
}
export const slashes = (file) => file.split(path.sep).join('/');
