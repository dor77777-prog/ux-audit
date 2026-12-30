// The files of a project: their names, and the few whose contents may be read.
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { slashes } from '../base.mjs';
import { filesOf, inGit } from '../repo.mjs';

export const MOST_FILES = 400, MOST_BYTES = 200_000;
const MOST_NAMES = 60_000;
/** How much is passed over in search of one word, beside the few files that are read whole. */
const MOST_SEARCHED = 20_000, MOST_SEARCHED_BYTES = 150_000_000;
const OTHERS = new Set(['node_modules', 'bower_components', 'vendor', 'dist', 'build', 'out', 'coverage', 'target', 'Pods', 'DerivedData', 'venv', 'env', '__pycache__', 'site-packages', 'tmp', 'temp', 'logs']);
const OPEN_DOTS = /^\.(env.*|github|cursor|cursorrules|windsurfrules|maestro|detoxrc.*|wp-env.*json|storybook|well-known)$/;

/** One way of writing a name: letters composed, no invisible marks of direction, one kind of slash. */
const plain = (name) => name.normalize('NFC').replace(/[\u200e\u200f\u061c\u202a-\u202e\u2066-\u2069]/g, '').replace(/\\/g, '/');

/**
 * What the person closed. Each item is a path, the beginning of a name, or a pattern with `*`, and it closes the files and
 * the folders of that name anywhere, with all that is in them.
 */
function closers(items) {
  return items.map((item) => item.trim()).filter(Boolean).map((item) => {
    const way = plain(item).replace(/^\.\//, '').replace(/^\/+|\/+$/g, '').split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[^/]*');
    return { item, closes: new RegExp(`(^|/)${way}`, 'iu') };
  });
}

/** The short file that a project keeps about itself. */
export const ABOUT = 'UX-AUDIT.md';

/** Where it is, by its name in the project, or null. A link is not followed, and an empty file is none: "about > UX-AUDIT.md" makes one before the tool runs. */
export const aboutFile = (root) => [ABOUT, `docs/${ABOUT}`].find((file) => {
  const is = lstatSync(path.join(root, file), { throwIfNoEntry: false });
  return is?.isFile() && is.size > 0;
}) ?? null;

/** Did the person close this file, by the items of `--avoid`? */
export const closedBy = (avoid, file) => closers(avoid).some((c) => c.closes.test(plain(file)));

function walked(root) {
  const found = [];
  const into = (folder, deep) => {
    let inside;
    try {
      inside = readdirSync(path.join(root, folder), { withFileTypes: true });
    } catch {
      return;
    }
    for (const d of inside.sort((a, b) => (a.name < b.name ? -1 : 1))) {
      if (found.length >= MOST_NAMES || d.isSymbolicLink()) continue;
      if (d.name.startsWith('.') && !OPEN_DOTS.test(d.name)) continue;
      const file = folder ? `${folder}/${d.name}` : d.name;
      if (d.isDirectory()) {
        if (deep < 14 && !OTHERS.has(d.name)) into(file, deep + 1);
      } else if (d.isFile()) found.push(file);
    }
  };
  into('', 0);
  return found;
}

/** What a project holds, for reading only: names, and texts within a limit. */
export function openProject(root, avoid = []) {
  const closed = closers(avoid), git = inGit(root), notes = [], used = new Set();
  let all = (git ? filesOf(root) : null) ?? walked(root);
  all = all.map(slashes).filter((f) => !/(^|\/)(node_modules|bower_components|\.git)\//.test(f));
  // files of variables are usually kept out of git, and they are what has to be known: they are looked for beside every manifest
  const beside = new Set(['', ...all.filter((f) => /(^|\/)(package\.json|composer\.json|manage\.py|pyproject\.toml|Gemfile|artisan|pubspec\.yaml|docker-compose[^/]*)$/.test(f)).map((f) => path.posix.dirname(f)).map((d) => (d === '.' ? '' : d))]);
  for (const folder of [...beside].slice(0, 200)) {
    try {
      for (const name of readdirSync(path.join(root, folder))) if (/^\.env(\..+|rc)?$/.test(name) || name === '.dev.vars') all.push(folder ? `${folder}/${name}` : name);
    } catch { /* a folder that is gone */ }
  }
  const before = new Set(all), names = [...before].filter((f) => {
    const by = closed.filter((c) => c.closes.test(plain(f)));
    by.forEach((c) => used.add(c));
    return !by.length;
  }).sort();
  const texts = new Map();
  let read = 0;
  let searched = 0;
  return {
    root, git, names, notes, closed: before.size - names.length, idle: closed.filter((c) => !used.has(c)).map((c) => c.item),
    get read() { return read; },
    has: (way) => names.find((f) => (typeof way === 'string' ? f === way : way.test(f))),
    all: (way) => names.filter((f) => way.test(f)),
    /** The text of a file, or '' when it is not there, is too large, is a link, or when enough was read. */
    text(file) {
      if (texts.has(file)) return texts.get(file);
      let text = '';
      try {
        const is = lstatSync(path.join(root, file));
        if (is.isFile() && is.size > MOST_BYTES) notes.push(`${file} is too large to be read (${Math.round(is.size / 1000)} KB): look at it yourself`);
        else if (is.isFile() && read < MOST_FILES) {
          text = readFileSync(path.join(root, file), 'utf8');
          read += 1;
        }
      } catch { /* a file that git knows and that is not there */ }
      texts.set(file, text);
      return text;
    },
    /** The names of the files in which this is written, out of the ones given. Nothing of what they hold is kept. */
    holding(way, among) {
      return among.slice(0, MOST_SEARCHED).filter((file) => {
        if (texts.get(file)) return way.test(texts.get(file));
        try {
          const is = lstatSync(path.join(root, file));
          if (!is.isFile() || is.size > MOST_BYTES || searched + is.size > MOST_SEARCHED_BYTES) return false;
          searched += is.size;
          return way.test(readFileSync(path.join(root, file), 'utf8'));
        } catch {
          return false;
        }
      });
    },
  };
}

export const lineAt = (text, index) => text.slice(0, index).split('\n').length;
export function lineOf(text, what) {
  const at = typeof what === 'string' ? text.indexOf(what) : text.search(what);
  return at < 0 ? undefined : lineAt(text, at);
}
