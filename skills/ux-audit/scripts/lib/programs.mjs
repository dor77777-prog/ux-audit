// Other programs: found on the PATH, run with a list of words and never with a line for a shell.
import { spawnSync } from 'node:child_process';
import { accessSync, constants, statSync } from 'node:fs';
import path from 'node:path';
import { Problem } from './base.mjs';

const windows = process.platform === 'win32';

/** The whole path of a program, or null. */
export function where(name, env = process.env) {
  const endings = windows ? (env.PATHEXT || '.EXE;.CMD;.BAT').split(';') : [''];
  for (const folder of (env.PATH ?? env.Path ?? '').split(path.delimiter).filter(Boolean)) {
    for (const ending of endings) {
      const file = path.join(folder, name + ending);
      try {
        if (!statSync(file).isFile()) continue;
        accessSync(file, constants.X_OK);
        return file;
      } catch { /* not here */ }
    }
  }
  return null;
}

/**
 * How a program is called. On Windows a program that came with npm is a `.cmd`, which only a shell can open; a shell reads
 * signs of its own, so there every word is checked, and one with a sign that a shell would read is refused.
 */
export function wayToCall(file, words, onWindows = windows) {
  if (!onWindows || !/\.(cmd|bat)$/i.test(file)) return { file, words, options: {} };
  for (const word of [file, ...words]) {
    if (!/^[\p{L}\p{N}\p{M} _.,:;=+@~/\\()[\]#?*'-]*$/u.test(word) || /\\$/.test(word)) throw new Problem(`a word that cannot be passed safely to a program on Windows: ${JSON.stringify(word.slice(0, 60))}`);
  }
  return { file: [file, ...words].map((w, i) => (i && /^[\w./:=@-]+$/.test(w) ? w : `"${w}"`)).join(' '), words: [], options: { shell: true } };
}

/** Runs it and returns {ok, out, err}. A program that is not there is an answer too, and not a fall. */
export function run(file, words, { timeout = 60_000, cwd, env, input, raw = false } = {}) {
  const way = wayToCall(file, words);
  const r = spawnSync(way.file, way.words, { cwd, env, input, timeout, maxBuffer: 64 * 1024 * 1024, windowsHide: true, encoding: raw ? 'buffer' : 'utf8', ...way.options });
  return { ok: !r.error && r.status === 0, out: r.stdout ?? '', err: r.stderr ?? '', late: r.error?.code === 'ETIMEDOUT' };
}

/** Where git is. By its bare name Windows would look for it first in the folder that is being checked. */
let found;

/** git, only to read: it takes no lock and starts no helper of its own. */
export function git(folder, ...words) {
  found ??= where('git') ?? 'git';
  return run(found, ['-C', folder, '-c', 'core.quotepath=off', '-c', 'core.fsmonitor=false', ...words], { env: { ...process.env, GIT_OPTIONAL_LOCKS: '0', LC_ALL: 'C' } });
}

export const names = (text) => text.split('\0').filter(Boolean);
