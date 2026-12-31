// What `roam` decides without a browser: kinds of addresses, links that do something, raw words, what one look says, and how it is told.
import { relative, sep } from 'node:path';

/** An address as it is remembered: a part after # stays only when it is a route of an app of one page. */
export function addressOf(address) {
  const url = new URL(address);
  if (!/^#!?\//.test(url.hash)) url.hash = '';
  return url.href;
}

const CODE = /^(\d+|[0-9a-f]{8}-[0-9a-f-]{27}|(?=[a-z-]*\d)[0-9a-f-]{8,}|.*\d{3,}.*|(?=.*\d)(?=.*[a-z])[\w-]{16,})$/i;
/** `/calls/7` and `/calls/8` are one kind. It orders the walk and leaves nothing out, so it joins freely. */
export function kindOf(address) {
  const url = new URL(address);
  const parts = (path) => {
    const list = path.split('/');
    return list.map((p, i) => (CODE.test(p) ? ':id' : i === list.length - 1 && list.length > 2 && /[-_%]/.test(p) ? ':name' : p)).join('/');
  };
  const query = (text) => { const keys = [...new Set(new URLSearchParams(text).keys())].sort(); return keys.length ? `?${keys.join('&')}` : ''; };
  const [hash, asked = ''] = url.hash.split('?');
  return `${parts(url.pathname)}${query(url.search)}${/^#!?\//.test(url.hash) ? `#${parts(hash.slice(1))}${query(asked)}` : ''}`;
}

/** Whose turn it is: the first of the kind that was seen least. */
export function nextOf(queue, seen) {
  let best = 0;
  let least = Infinity;
  for (let i = 0; i < queue.length && least > 0; i += 1) {
    const n = seen.get(kindOf(queue[i].url)) ?? 0;
    if (n < least) { best = i; least = n; }
  }
  return best;
}

const ACTS = new Set(['logout', 'logoff', 'signout', 'signoff', 'delete', 'destroy', 'remove', 'erase', 'cancel', 'close', 'approve', 'reject', 'decline', 'accept', 'confirm', 'send', 'resend', 'export', 'download', 'unsubscribe', 'archive', 'reset', 'revoke', 'disconnect', 'deactivate', 'disable', 'pay']);
const HEBREW = new Set('התנתק התנתקי התנתקות להתנתק יציאה מחק מחקי מחיקה מחיקת למחוק הסר הסרה הסרת להסיר בטל ביטול לבטל סגור סגירה סגירת לסגור אשר אישור לאשר דחה דחייה לדחות שלח שליחה שליחת לשלוח ייצוא לייצא הורד הורדה הורדת להוריד איפוס לשלם'.split(' '));
const FILE = /\.(pdf|csv|xlsx?|docx?|zip|ics|vcf)$/i;
/** The word by which a link does something, or null. Words and address both count. */
export function actsOf({ words = '', url }) {
  const at = new URL(url);
  let path = `${at.pathname} ${at.search} ${at.hash}`;
  try { path = decodeURIComponent(path); } catch { /* as it stands */ }
  if (FILE.test(at.pathname)) return 'a file';
  for (const text of [words, path]) {
    const list = text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    const found = list.find((w, i) => ACTS.has(w) || HEBREW.has(w) || (/^(log|sign)$/.test(w) && /^(out|off)$/.test(list[i + 1] ?? '')));
    if (found) return found;
  }
  return null;
}

/* the last part of a name of a file or of a site */
const ENDING = /^(js|mjs|ts|css|html?|json|xml|md|txt|pdf|csv|xlsx?|docx?|png|jpe?g|gif|svg|webp|mp[34]|zip|php|py|sh|exe|com|org|net|io|il|co|app|dev|ai|me|info|biz|uk|de|fr|us|eu|example|local|test|shop|store|go|rb|rs|java|c|h|yml|yaml|toml|ini|log|sql|env|tmpl|lock|bak|csv)$/i;
const SPACE_OF_KEYS = /^(menu|nav|common|form|button|btn|label|title|errors?|messages?|page|app|home|auth|login|dashboard|settings|actions|status|table|modal|header|footer|validation|orders|products|cart|checkout|account|users)$/;
const LAST_OF_KEYS = /^(title|label|description|placeholder|button|message|subtitle|heading|text|hint|tooltip|cta)$/;
/** Is the whole of a piece of text the name under which words are looked up, in place of the words? */
function isKey(text) {
  if (!/^[a-z][a-zA-Z0-9_]+(\.[a-z][a-zA-Z0-9_]+)+$/.test(text)) return false;
  const parts = text.split('.');
  if (ENDING.test(parts.at(-1))) return false;
  /* two parts may be any file or name: the last one has to speak like a key, or there have to be three */
  const last = /_|[a-z][A-Z]/.test(parts.at(-1)) || LAST_OF_KEYS.test(parts.at(-1));
  return last || (parts.length > 2 && (SPACE_OF_KEYS.test(parts[0]) || parts.some((p) => /_|[a-z][A-Z]/.test(p))));
}

/** The raw things in one piece of visible text: [{ what, text }]. */
export function rawIn(text) {
  const whole = text.replace(/\s+/g, ' ').trim();
  const found = new Set();
  const words = whole.split(' ');
  const short = words.length <= 6;
  if (whole.includes('[object Object]')) found.add('[object Object]');
  for (const [match] of whole.matchAll(/\{\{\s*[\p{L}\p{N}_.$| ]+\}\}/gu)) found.add(match);
  for (const [, match] of whole.matchAll(/(?<![\p{L}\p{N}%])(%(?:\d\$)?[sd])(?![\p{L}\p{N}])/gu)) found.add(match);
  if (short && /(?<![\p{L}\p{N}])Invalid Date(?![\p{L}\p{N}])/u.test(whole)) found.add('Invalid Date');
  const loose = new Set();
  words.forEach((word, i) => {
    const bare = word.replace(/^[()[\]{}<>:,;!?"'“”«»|₪$€£+=*–—-]+|[()[\]{}<>:,;!?"'“”«»|₪$€£%+=*–—.…-]+$/g, '');
    if (bare !== 'undefined' && bare !== 'NaN') return;
    /* alone in its block, after a label or beside money it is a value; inside other words somebody may have written it */
    if (words.length === 1 || /[:₪$€£]$/.test(words[i - 1] ?? '') || /[₪$€£%]/.test(word) || /^[₪$€£%]/.test(words[i + 1] ?? '')) found.add(bare);
    else if (short) loose.add(bare);
  });
  const alone = whole.replace(/\s*:$/, '');
  if (isKey(alone)) found.add(alone);
  return [...[...found].map((what) => ({ what, text: whole.slice(0, 80) })), ...[...loose].filter((what) => !found.has(what)).map((what) => ({ what, text: whole.slice(0, 80), weak: true }))];
}

const NOBODY_MISSES = /\/(favicon[^/]*|apple-touch-icon[^/]*|robots\.txt)$|\.map$/i;
const cut = (text, most = 90) => (text.length > most ? `${text.slice(0, most - 1)}…` : text);

/** What one look at a page says: [{ sign, what, hard }]. */
export function findings(look) {
  const out = [];
  const add = (hard, sign, what) => { if (!out.some((s) => s.sign === sign && s.what === what)) out.push({ sign, what: cut(String(what)), hard }); };
  if (look.status === 404 || look.status === 410) add(true, 'nothing', `a link leads to nothing (${look.status})`);
  else if (look.status >= 400) add(true, 'error', `the page answered with an error (${look.status})`);
  for (const bad of look.bad) {
    if (bad.type === 'image' || NOBODY_MISSES.test(new URL(bad.url).pathname)) continue;
    /* what a page asks for by itself and is told "not for you" may be how it finds out who is there */
    add(!([401, 403].includes(bad.status) && /^(fetch|xhr)$/.test(bad.type)), 'part', `${bad.status || 'no answer'} for a part of the page: ${kindOf(bad.url)}`);
  }
  /* what was not let in by this check, or is of another site, may be why a script fell */
  for (const error of look.errors) if (!error.other) add(!look.held, 'script', `a script fell${look.held ? ' (something of another site was not let in here)' : ''}: ${error.text}`);
  for (const src of look.broken) add(true, 'picture', `a picture did not load: ${src}`);
  if (!(look.status >= 400)) {
    for (const text of [look.title, ...look.texts]) for (const raw of rawIn(text ?? '')) add(!raw.weak, 'raw', raw.weak ? `"${raw.what}" inside other words: ${raw.text}` : `"${raw.what}" among the words`);
    if (look.waiting) add(true, 'waiting', 'still waiting after ten seconds');
    else if (look.empty) add(true, 'empty', 'a page with nothing in it');
  }
  if (look.sideways) add(true, 'wide', 'wider than the phone: it moves sideways');
  const weak = { pale: 'pale words', cut: 'cut words', over: 'one control over another', nameless: 'no name', small: 'too small for a finger', dead: 'a link that leads nowhere' };
  for (const [sign, words] of Object.entries(weak)) for (const what of look[sign].slice(0, 5)) add(false, sign, `${words}: ${what}`);
  const url = new URL(look.url);
  if (/@[\w-]+\.\w|[?&#](token|key|apikey|api_key|password|pwd|secret|session)=[^&]{6,}/i.test(`${url.search}${url.hash}`.replace(/%40/g, '@'))) add(false, 'address', 'a mail or a key in the address');
  if (look.took > 3000) add(false, 'slow', 'more than three seconds');
  return out;
}

/* the direction and the language that most pages have, held against each */
function unlike(pages) {
  const out = new Map(pages.map((p) => [p.url, []]));
  for (const [key, sign, words] of [['dir', 'direction', 'the direction'], ['lang', 'language', 'the language']]) {
    const count = new Map();
    for (const p of pages) if (p[key]) count.set(p[key], (count.get(p[key]) ?? 0) + 1);
    const [usual, n] = [...count].sort((a, b) => b[1] - a[1])[0] ?? [];
    if (n >= 3 && n > pages.length / 2) for (const p of pages) if (p[key] !== usual && !(p.status >= 400)) out.get(p.url).push({ sign, what: `${words} is unlike the rest: ${p[key] || 'none'}, elsewhere ${usual}`, hard: false });
  }
  return out;
}

/* a hard sign is one line for each thing; a weak one is one line for its kind, however many things it was */
export const keyOf = (s) => (s.hard ? `${s.sign}\n${s.what}` : s.sign);

/** One line for one sign, over all pages. A line of `before` keeps its number and its picture. */
export function group(pages, before = []) {
  const lines = new Map(before.map((l) => [keyOf(l), { ...l, pages: 0, first: [] }]));
  const odd = unlike(pages);
  const last = { D: 0, L: 0 };
  for (const l of before) last[l.id[0]] = Math.max(last[l.id[0]], +l.id.slice(1));
  for (const page of pages) {
    const counted = new Set();
    for (const s of [...page.signs, ...odd.get(page.url)]) {
      let line = lines.get(keyOf(s));
      const letter = s.hard ? 'D' : 'L';
      if (!line) lines.set(keyOf(s), line = { id: `${letter}${last[letter] += 1}`, ...s, pages: 0, first: [] });
      if (counted.has(line)) continue;
      counted.add(line);
      line.pages += 1;
      if (line.first.length < 3) line.first.push(page.url);
    }
  }
  return [...lines.values()].filter((l) => l.pages);
}

/* said short: without the site, which is the same on every line */
const short = (address) => { const u = new URL(address); return cut(`${u.pathname}${u.search}${u.hash}`, 60); };
const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
const some = (list, most, say) => [...list.slice(0, most).map(say), ...(list.length > most ? [`  … and ${list.length - most} more, in the file`] : [])];

const whereOf = (l) => `${many(l.pages, 'page')}: ${l.first.map(short).join(' ')}`;

/** `differs` and `look` of the file, in the one shape that the check of the report counts. */
export function shape(lines, run) {
  const picture = (l) => (l.picture ? relative(run, l.picture).split(sep).join('/') : '');
  return {
    differs: lines.filter((l) => l.hard).map((l) => ({ n: l.id, says: `${l.what} (${whereOf(l)})`, picture: picture(l) })),
    look: lines.filter((l) => !l.hard).map((l) => ({ n: l.id, says: `${l.what} (${whereOf(l)})` }))
  };
}

/** The short table: at most about a hundred lines, whatever was found. */
export function table({ pages, lines, skipped, queue, most, member, file }) {
  const seen = new Set(pages.map((p) => p.url));
  const waiting = queue.filter((q) => !seen.has(q.url));
  const line = (l) => `  ${l.id}  ${l.what}  [${whereOf(l)}]${l.picture ? `\n      picture: ${l.picture}` : ''}`;
  const hard = lines.filter((l) => l.hard);
  const weak = lines.filter((l) => !l.hard);
  const out = [`roam ${member}: ${many(pages.length, 'page')} of ${many(new Set(pages.map((p) => p.kind)).size, 'kind')}  (${file}: every page, its links and what was found)`];
  out.push(hard.length ? `hard (${hard.length}):` : 'hard: none', ...some(hard, 25, line));
  if (weak.length) out.push(`weak (${weak.length}), look before you say it:`, ...some(weak, 20, (l) => line({ ...l, picture: undefined })));
  if (skipped.length) out.push(`not opened, because it does something (${skipped.length}):`, ...some(skipped, 10, (s) => `  "${cut(s.words, 30)}" ${short(s.url)}  (${s.why})`));
  if (waiting.length && pages.length >= most) out.push(`the ceiling of ${most} was reached: ${many(waiting.length, 'page')} of ${many(new Set(waiting.map((q) => kindOf(q.url))).size, 'kind')} left (--most ${most * 2} --more goes on)`);
  else if (waiting.length) out.push(`not finished, ${many(waiting.length, 'page')} wait: roam ${member} --more goes on`);
  return out;
}

/** The pages that only one of two members reaches: kinds first. What waits for the other, or was not opened for them, is not said. */
export function beside(one, a, other, b) {
  const part = [a, b].some((t) => t.queue.length) ? ['the comparison is partial: one of the two lists was not finished'] : [];
  const only = (name, mine, theirs) => {
    const met = new Set([...theirs.pages, ...theirs.queue, ...theirs.skipped].map((p) => p.url));
    const kinds = new Set([...theirs.pages, ...theirs.queue, ...theirs.skipped].map((p) => kindOf(p.url)));
    const found = [...new Set(mine.pages.map((p) => p.url))].filter((u) => !met.has(u));
    const fresh = [...new Set(found.map(kindOf))].filter((k) => !kinds.has(k));
    return [`only ${name} reaches (${many(found.length, 'page')}; ${many(fresh.length, 'kind')} that the other has not at all):`,
      ...some(fresh, 20, (k) => `  ${short(found.find((u) => kindOf(u) === k))}  (the kind ${k})`), ...some(found.filter((u) => !fresh.includes(kindOf(u))), 20, (u) => `  ${short(u)}`)];
  };
  return [...part, ...only(one, a, b), ...only(other, b, a)];
}
