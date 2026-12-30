// What git knows of a project. Everything here only reads.
import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { git, names } from './programs.mjs';

/** The commit and the branch, or null where there is no git or no commit yet. */
export function commitOf(root) {
  const head = git(root, 'rev-parse', '--verify', '-q', 'HEAD');
  if (!head.ok) return null;
  const branch = git(root, 'symbolic-ref', '--short', '-q', 'HEAD');
  return { commit: head.out.trim(), branch: branch.ok ? branch.out.trim() : null };
}

export const inGit = (root) => git(root, 'rev-parse', '--is-inside-work-tree').out.trim() === 'true';

/** Files that git follows and files that are new and not ignored. */
export function filesOf(root) {
  const r = git(root, 'ls-files', '-z', '--cached', '--others', '--exclude-standard');
  return r.ok ? [...new Set(names(r.out))].sort() : null;
}

/** What is not in a commit yet, each file with a short print of what it holds: so that later it is known whether it changed again. */
export function dirtyOf(root) {
  const changed = git(root, 'diff', '--name-only', '-z', '--relative', 'HEAD'), fresh = git(root, 'ls-files', '-z', '--others', '--exclude-standard');
  return Object.fromEntries([...new Set([...names(changed.out), ...names(fresh.out)])].sort().slice(0, 2000).map((file) => [file, printOf(root, file)]));
}

export function printOf(root, file) {
  try {
    const full = path.join(root, file);
    if (statSync(full).size > 5_000_000) return `${statSync(full).size}:${statSync(full).mtimeMs}`;
    return createHash('sha256').update(readFileSync(full)).digest('hex').slice(0, 16);
  } catch {
    return 'gone';
  }
}
