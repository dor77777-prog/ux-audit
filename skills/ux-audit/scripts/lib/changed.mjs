// What changed in a project since a run or a commit: the files, and in them the lines. By git, and only to read.
import { git, names } from './programs.mjs';
import { printOf } from './repo.mjs';

const DAY = 86_400_000;

/** When a run was opened. A run of the version before says it only in its name. */
export function timeOf(row) {
  const m = /^(\d{4})-(\d\d)-(\d\d)[ T-]?(\d\d)?:?(\d\d)?/.exec(row.at ?? '') ?? /^(\d{4})-(\d\d)-(\d\d)-(\d\d)(\d\d)/.exec(row.run);
  return m ? new Date(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 0), +(m[5] ?? 0)) : new Date(0);
}
export const daysSince = (row) => Math.max(0, Math.floor((Date.now() - timeOf(row)) / DAY));

/** The files that changed since a run, by its commit; when the commit is gone, by its date. */
export function changedSince(root, row, dirty) {
  const has = row.commit && git(root, 'cat-file', '-e', `${row.commit}^{commit}`).ok;
  const now = [...names(git(root, 'diff', '--name-only', '--no-renames', '--no-ext-diff', '-z', 'HEAD').out), ...names(git(root, 'ls-files', '-z', '--others', '--exclude-standard').out)];
  let files, commits, by;
  if (has) {
    files = [...names(git(root, 'diff', '--name-only', '--no-renames', '--no-ext-diff', '-z', row.commit).out), ...now];
    commits = Number(git(root, 'rev-list', '--count', `${row.commit}..HEAD`).out.trim()) || 0;
    by = 'commit';
  } else {
    const since = `--since=${timeOf(row).toISOString()}`;
    files = [...names(git(root, 'log', since, '--name-only', '--no-renames', '--no-ext-diff', '--format=', '-z').out).map((f) => f.replace(/^\n+/, '')), ...now];
    commits = Number(git(root, 'rev-list', '--count', since, 'HEAD').out.trim()) || 0;
    by = 'date';
  }
  // a file that was changed already when the run opened, and holds the same now, is what the run has seen
  return { files: [...new Set(files)].filter((f) => f && !(dirty[f] && dirty[f] === printOf(root, f))).sort(), commits, by };
}

/**
 * For each changed file its changes, one after the other: [{lines, cut, gone}]: the lines that are new or other now (from 1),
 * the line after which something went, and the text of what went. A file that git does not follow yet is not here: all of
 * it is new. `base` is a commit.
 */
export function linesSince(root, base) {
  const out = new Map();
  // the prefixes are asked for: a setting of the person may take them away
  const said = git(root, 'diff', '-U0', '--no-renames', '--no-ext-diff', '--no-color', '--src-prefix=a/', '--dst-prefix=b/', base).out;
  let at = null, from = null;
  for (const line of said.split('\n')) {
    if (line.startsWith('diff --git ')) { at = null; from = null; continue; }
    if (!at && line.startsWith('--- ')) { from = line.slice(4).replace(/\t$/, ''); continue; }
    if (!at && line.startsWith('+++ ')) {
      const to = line.slice(4).replace(/\t$/, ''), file = to === '/dev/null' ? from?.slice(2) : to.slice(2);
      if (file) out.set(file, at = []);
      continue;
    }
    if (!at) continue;
    const hunk = /^@@ -\S+ \+(\d+)(?:,(\d+))? @@/.exec(line);
    if (hunk) {
      const first = Number(hunk[1]), many = hunk[2] === undefined ? 1 : Number(hunk[2]);
      at.push({ lines: Array.from({ length: many }, (_, i) => first + i), cut: first, gone: [] });
    } else if (line.startsWith('-')) at.at(-1)?.gone.push(line.slice(1));
  }
  return out;
}
