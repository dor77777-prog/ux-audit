// Where the audits of a project are kept: outside the project, one folder for each.
import { cpSync, existsSync, mkdirSync, readdirSync, realpathSync, renameSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { homedir } from 'node:os';
import path from 'node:path';
import { Problem, readJson, writeJson } from './base.mjs';
import { alone } from './lock.mjs';
import { git } from './programs.mjs';

const OURS = ['project.md', 'ledger.json', 'people.json', 'settings.json', 'map.json', 'runs', 'states', 'rounds', 'spaces'];
const LEAVINGS = /^(\.DS_Store|Thumbs\.db|desktop\.ini|\.lock.*)$/;

const whole = (folder) => {
  const full = path.resolve(folder.replace(/^~(?=$|[\\/])/, homedir()));
  try {
    return realpathSync.native(full); // also the case of the letters, as the disk has it: one folder, one home
  } catch {
    return full;
  }
};

/** The project's own folder. A worktree of git, and a folder inside a project, belong to the project they came from. */
export function rootOf(folder) {
  const at = whole(folder);
  if (!existsSync(at)) throw new Problem(`${at} is not a folder`);
  // only the line's end goes: a folder's name may end with a space
  const ask = (...words) => {
    const r = git(at, 'rev-parse', '--path-format=absolute', ...words);
    return r.ok ? r.out.replace(/\r?\n$/, '') : '';
  };
  const common = ask('--git-common-dir');
  if (common && path.basename(path.normalize(common)) === '.git') return whole(path.dirname(path.normalize(common)));
  const top = common ? ask('--show-toplevel') : '';
  return top ? whole(path.normalize(top)) : at;
}

const shelf = () => whole(process.env.UX_AUDITS || path.join(homedir(), 'ux-audits'));
const placesFile = () => path.join(shelf(), 'projects.json');

export function homeOf(root) {
  const kept = readJson(placesFile(), {})[root];
  if (kept) return kept;
  const name = path.basename(root).replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '') || 'project';
  return path.join(shelf(), `${name}-${createHash('sha256').update(root).digest('hex').slice(0, 6)}`);
}

export function moveHome(root, folder) {
  const place = whole(folder), old = homeOf(root);
  if (place !== old) {
    if (existsSync(place)) {
      const others = readdirSync(place).filter((name) => !OURS.includes(name) && !LEAVINGS.test(name));
      if (others.length) throw new Problem(`${place} holds other things: name a folder of its own`);
    }
    if (existsSync(old)) {
      if (OURS.some((name) => existsSync(path.join(place, name)))) throw new Problem(`${place} holds audits already, and so does ${old}: join them by hand`);
      alone(old, () => {
        mkdirSync(place, { recursive: true });
        for (const name of OURS) if (existsSync(path.join(old, name))) carry(path.join(old, name), path.join(place, name));
      });
    }
  }
  alone(shelf(), () => writeJson(placesFile(), { ...readJson(placesFile(), {}), [root]: place }));
  return place;
}

function carry(from, to) {
  try {
    renameSync(from, to);
  } catch (error) {
    if (error.code !== 'EXDEV') throw error;
    cpSync(from, to, { recursive: true, preserveTimestamps: true });
    rmSync(from, { recursive: true });
  }
}

/** What `due` decides by, and the language that was asked for last. The person may change the file. */
export const SETTINGS = {
  full_after_days: 30,
  full_after_commits: 80,
  full_after_areas: 4,
  area_after_files: 5,
  area_after_quick_runs: 3,
  quick_after_files: 1,
  quick_after_other_files: 30,
  retest_after_mends: 1,
};

export const settingsOf = (home) => ({ ...SETTINGS, areas: {}, ...readJson(path.join(home, 'settings.json'), {}) });

export function keepSettings(home, more) {
  const file = path.join(home, 'settings.json');
  writeJson(file, { ...SETTINGS, areas: {}, ...readJson(file, {}), ...more });
}
