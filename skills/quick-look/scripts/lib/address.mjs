// Addresses of screens: which two are the same screen, which numbers stand in one, and which are not followed.

const plain = (text) => { try { return decodeURIComponent(text); } catch { return text; } };

/** A part that nobody could guess: eight letters and digits or more in a row, as of a key (edf98171) or changing places again and again (x7k2m9qa). ORD20261204 can be guessed. */
export const hasSecret = (part) => (part.match(/[a-z0-9]{8,}/gi) ?? []).some((run) => /\d/.test(run) && /[a-z]/i.test(run) && (/^[0-9a-f]+$/i.test(run) || (run.match(/[a-z](?=\d)|\d(?=[a-z])/gi) ?? []).length >= 3));

/** A part of an address that says which one, and not what: a number, a long key, a date, a mail, INV-1042. */
export const isNumber = (part) => /^\d+$/.test(part) || /^[0-9a-f]{8}-[0-9a-f-]{20,}$/i.test(part) || (/^[\w=-]{16,}$/.test(part) && /\d/.test(part)) || /^[A-Za-z]{0,5}-?\d{2,}$/.test(part) || /^\d{4}-\d\d(-\d\d)?$/.test(part) || part.includes('@') || hasSecret(part);

const formOf = (route) => {
  const [where, question] = route.split(/\?(.*)/s);
  const names = question ? [...new Set([...new URLSearchParams(question).keys()])].filter(Boolean).sort() : [];
  return where.split('/').map((s) => (isNumber(plain(s)) ? '*' : plain(s))).join('/') + (names.length ? `?${names.join('&')}` : '');
};

/** `/calls/101` is `/calls/*`; what stands after `#` counts as well, and of a question only its names. */
export function templateOf(url) {
  const { pathname, search, hash } = new URL(url);
  const where = pathname.replace(/\/index\.html?$/, '/').replace(/(.)\/+$/, '$1');
  return `${formOf(where + search)}${/^#\/?$|^$/.test(hash) ? '' : `#${formOf(hash.slice(1))}`}`;
}

/** The numbers in an address, in their order. */
export const numbersIn = (url) => { const { pathname, hash } = new URL(url); return `${pathname}/${hash.slice(1).split('?')[0]}`.split('/').map(plain).filter((s) => s && isNumber(s)); };

/** Where the brothers of a screen stand: `/p/blue-shirt` has `/p/`. */
export const parentOf = (template) => template.split('?')[0].replace(/[^/#]*$/, '') || '/';

/** The same screen in another copy of the product. An address outside stays as it is. */
export function moveTo(url, from, to) {
  const at = new URL(url), here = new URL(from), there = new URL(to);
  if (at.origin !== here.origin) return url;
  return `${there.origin}${at.pathname}${at.search}${at.hash}`;
}

/* Whoever presses these is out, in the languages that were thought of. As a label: alone, or with a word or two beside it */
const OUT = /^(\S+ )?(log ?-?out|log ?-?off|sign ?-?out|sign ?-?off|יציאה|יציאה מהמערכת|התנתקות|התנתק|להתנתק|cerrar sesión|salir|déconnexion|se déconnecter|abmelden|ausloggen|esci|sair|выйти|выход|تسجيل الخروج|خروج)$/iu;
const OUT_AT = /(^|[/_-])(log-?_?out|log-?off|sign-?_?out|sign-?off|end-?session)([/_.?-]|$)/i;
const DOES = /^(delete|remove|destroy|erase|trash|purge|clear|cancel|approve|reject|accept|decline|confirm|send|resend|pay|charge|refund|publish|unpublish|archive|restore|toggle|enable|disable|activate|deactivate|subscribe|unsubscribe|like|vote|follow|unfollow|download|export|print|run|sync|impersonate)$/i;
const FILE = /\.(pdf|csv|tsv|xlsx?|docx?|pptx?|zip|gz|tar|rar|7z|dmg|exe|apk|ics|vcf|xml|json|txt|rss|atom|png|jpe?g|gif|webp|svg|avif|mp4|webm|mov|mp3|wav)$/i;

/** Why a link is not followed: it signs out, does something, or is a file. Null for a way to a screen. */
export function isLeaving(href, words = '') {
  const url = new URL(href), route = `${url.pathname}${url.hash.slice(1) ? `/${url.hash.slice(1).split('?')[0]}` : ''}`;
  if (OUT.test(words.trim().replace(/\s+/g, ' ')) || OUT_AT.test(route)) return 'out';
  if (FILE.test(url.pathname)) return 'file';
  if (DOES.test(route.split('/').filter(Boolean).at(-1) ?? '')) return 'does';
  for (const [name, value] of url.searchParams) if (/^(_?action|act|do|cmd|command|op|task)$/i.test(name) ? value.split(/[^a-z]+/i).some((w) => DOES.test(w)) : /^(add[-_]to[-_]|remove[-_]|delete[-_]|undo)/i.test(name)) return 'does';
  return null;
}
