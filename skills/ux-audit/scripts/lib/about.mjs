// The short file that a project keeps about itself, UX-AUDIT.md. It is read and never written; nothing of what it holds is said.
import { existsSync, lstatSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { Problem } from './base.mjs';
import { look } from './look.mjs';
import { ABOUT, aboutFile, closedBy } from './look/files.mjs';
import { holdsSecret, shapedAsSecret } from './secrets.mjs';
import { languages, short, wordsOf } from './words.mjs';

const MOST_BYTES = 200_000;

/** Which parts of what `look` says stand under which heading, in the order of the headings. */
const FOUND = {
  where: ['kind', 'start', 'port'],
  space: [],
  roles: ['roles', 'sign_in'],
  never: ['addresses'],
  pretended: ['reach', 'stand_ins'],
  limits: [],
  known: ['known_issues'],
  decided: [],
  hands: [],
  stored: ['database', 'seeds'],
  notBuilt: [],
  sums: [],
  states: [],
  told: [],
  settings: [],
};
/** What is easier to write after a sample: it stands as a question too, so nobody takes it for the thing itself. */
const SAMPLED = ['space'];
/** How a line that is still a question begins. */
const ASKED = /^\s*\?\s/;

function template(said, words) {
  const { say } = words;
  const rows = (keys) => keys.flatMap((key) => said[key].slice(0, 8).map((r) => {
    const what = [r.value, r.how, r.looks].filter(Boolean).join(', ');
    return `- ${say('about.found')} (${say(`about.from.${key}`)}): ${what}${r.value === r.file ? '' : ` [${r.file}]`}`;
  }));
  return [`# ${ABOUT.replace('.md', '')}`, '', ...words.get('about.head').map((line) => `> ${line}`),
    ...Object.entries(FOUND).flatMap(([part, keys]) => ['', `## ${say(`about.titles.${part}`)}`, '', ...rows(keys), `? ${say(`about.questions.${part}`)}`, ...(SAMPLED.includes(part) ? [`? ${say(`about.samples.${part}`)}`] : [])])].join('\n');
}

/* a comma, or a dash that somebody wrote for it, makes no other heading */
const plain = (heading) => heading.replace(/[*_`,]/g, '').replace(/\s[–—-]\s/g, ' ').replace(/\s+/g, ' ').replace(/[\s:.?!#]+$/, '').trim().toLowerCase();

/** Which of our headings this is, in any language that has words here, and that language. */
function partOf(heading) {
  const said = plain(heading);
  for (const language of languages()) {
    for (const [part, title] of Object.entries(wordsOf(language).get('about.titles') ?? {})) {
      const known = plain(title), first = plain(title.split(',')[0]);
      if (said === known || said === first || (said.startsWith(known) && /^[\s,:(—–-]/.test(said.slice(known.length)))) return { part, language };
    }
  }
  return null;
}

/** For each part of the file: is it there, and does a question still stand in it. */
function partsOf(lines) {
  const parts = new Map();
  let at = null, fenced = false, language;
  for (const [i, line] of lines.entries()) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    const heading = !fenced && /^\s{0,3}(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      const found = partOf(heading[2]), deep = heading[1].length;
      if (found) {
        language ??= found.language;
        at = { deep, ...(parts.get(found.part) ?? { said: false, asks: false, lines: [] }) };
        parts.set(found.part, at);
      } else if (at && deep <= at.deep) at = null;
      continue;
    }
    if (!at || !line.replace(/<!--.*?-->/g, '').trim()) continue;
    if (ASKED.test(line)) at.asks = true;
    else {
      at.said = true;
      if (!fenced && !/^\s*(```|~~~)/.test(line)) at.lines.push({ n: i + 1, text: line });
    }
  }
  return { parts, language };
}

/** A word of a line that has the look of a password or a key. An address of mail or of a page is none by its own shape, nor a pattern of a phone, nor the name of a file or a folder of the project. */
const secretWord = (folders) => (word) => {
  const bare = word.replace(/^[\u05D0-\u05EA]{1,3}[-\u05BE](?=[^\u05D0-\u05EA])/, '').replace(/^[("'`[<*]+|[)"'`\]>*.,;:]+$/g, '');
  if (bare.includes('://')) return [...bare.matchAll(/[=#]([^&#]+)/g)].some(([, value]) => shapedAsSecret(value));
  if (bare.includes('@') || bare.startsWith('/') || /^\+?[\d-]+x{2,}$/i.test(bare) || !shapedAsSecret(bare)) return false;
  return !folders.some((folder) => existsSync(path.join(folder, bare.replace(/#[^/]*$/, '').replace(/(:\d+)+$/, ''))));
};
/** The words of a line; a link gives two, what is read and where it leads. */
const wordsIn = (line) => line.split(/[\s|=]+|(?<=\])(?=\()/);
const looksSecret = (folders, line) => holdsSecret(line) || wordsIn(line).some(secretWord(folders));

/** The file of a project read by its headings: {file, parts, language, secret(line)}, or null where it has none. */
export function readAbout(root, avoid = []) {
  const file = aboutFile(root);
  if (!file) return null;
  if (closedBy(avoid, file)) throw new Problem(`${file} is closed to the check by --avoid: it is not opened`);
  const full = path.join(root, file);
  if (lstatSync(full).size > MOST_BYTES) throw new Problem(`${file} is too large to be the short file of a project (over ${MOST_BYTES / 1000} KB)`);
  const lines = readFileSync(full, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/);
  const secret = (line) => looksSecret([root, path.dirname(full)], line.slice(0, 4000));
  return { file, lines, secret, ...partsOf(lines) };
}

/** What `about` says: {text, code}. `asked` is the language that was asked for, `usual` that of the last run. */
export function about(root, { asked, usual, avoid = [] } = {}) {
  const read = readAbout(root, avoid);
  if (!read) return { text: template(look(root, avoid), wordsOf(short(asked ?? usual ?? 'en'))), code: 0 };
  const { file, lines, parts, language } = read;
  const { say } = wordsOf(short(asked ?? usual ?? language ?? 'en'));
  const rows = Object.keys(FOUND).map((part) => {
    const title = say(`about.titles.${part}`), is = parts.get(part);
    if (!is || (!is.said && !is.asks)) return `  ${say('about.missing')}: ${title}`;
    if (!is.said) return `  ${say('about.question')}: ${title}`;
    return `  ${say('about.there')}: ${title}${is.asks ? ` (${say('about.stands')})` : ''}`;
  });
  const secret = lines.flatMap((line, i) => (read.secret(line) ? [`  ${say('about.secret', { line: i + 1 })}`] : []));
  return { text: [`${file}: ${say('about.material')}`, ...rows, ...(secret.length ? ['', say('about.take'), ...secret] : [])].join('\n'), code: secret.length ? 1 : 0 };
}
