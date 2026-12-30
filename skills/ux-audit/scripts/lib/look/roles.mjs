// The names of roles, taken only from the places where a role is written.
import { lineAt } from './files.mjs';

const ARIA = new Set('alert alertdialog application article banner button cell checkbox columnheader combobox complementary contentinfo definition dialog directory document feed figure form grid gridcell group heading img link list listbox listitem log main marquee math menu menubar menuitem menuitemcheckbox menuitemradio navigation none note option presentation progressbar radio radiogroup region row rowgroup rowheader scrollbar search searchbox separator slider spinbutton status switch tab table tablist tabpanel term textbox timer toolbar tooltip tree treegrid treeitem image assistant system tool function'.split(' '));
const NO_ROLE = /^(role|roles|name|type|label|value|key|id|string|text|title|password|token|secret|email|default|unknown|null|undefined|true|false|as|const|case)$/i;

const quoted = (part) => [...part.matchAll(/["'`]([^"'`\n]{1,40})["'`]/g)].map((m) => m[1]);
const keys = (part) => [...part.matchAll(/(?:^|[,{\n])\s*["']?([\p{L}_][\p{L}\p{N}_-]*)["']?\s*(?::|=>)/gu)].map((m) => m[1]);

/** Members of an enum: the value that is written, or else the name. */
const members = (part) => part.replace(/\/\/.*$|\/\*[^]*?\*\/|#.*$/gm, '').split(/[,;\n]/).map((one) => one.trim().replace(/^case\s+/, '')).filter(Boolean)
  .map((one) => /=\s*["'`]([^"'`]+)["'`]/.exec(one)?.[1] ?? /^[\p{L}_][\p{L}\p{N}_]*/u.exec(one)?.[0]).filter(Boolean);

/** An array of words, an array of pairs, or an object whose keys or values are the roles. */
function listed(open, part) {
  if (open === '{') return /:\s*["'`]/.test(part) ? [...part.matchAll(/:\s*["'`]([^"'`\n]{1,40})["'`]/g)].map((m) => m[1]) : keys(part);
  if (/^\s*[[(]/.test(part)) return [...part.matchAll(/[[(]\s*["']([^"'\n]{1,40})["']\s*,/g)].map((m) => m[1]);
  if (/^\s*:/.test(part)) return [...part.matchAll(/:([a-z_]\w*)/g)].map((m) => m[1]);
  return quoted(part);
}

/**
 * How sure it is that a list holds the roles of people: 3 for a list that is called so, 2 for what a column named "role" may hold
 * (of some table), 1 for a list of another kind of role (of a contact, of an action), 0 for one word beside "role", which may be anything.
 */
const PEOPLE = /^(user|staff|member|account|app|org|organi[sz]ation|team|employee|system|access|auth|admin|person|all|available|default|valid|known|built_?in)*_?roles?(_?(choices|list|names?|values|all|enum|type|kind|keys?|ids?|seeder|labels?))?$/i;
const byName = (name) => (PEOPLE.test(name.replace(/["'`]/g, '').split('.').pop()) ? 3 : 1);

const WAYS = [
  [/\benum\s+(?:class\s+)?(\w*Role\w*)\s*(?::\s*\w+)?\s*\{([^}]{0,2000})\}/gi, (m) => members(m[2]), (m) => byName(m[1])],
  [/\btype\s+(\w*Roles?\w*)\s*=\s*\|?\s*(["'][^"'\n]+["'](?:\s*\|\s*["'][^"'\n]+["'])*)/g, (m) => quoted(m[2]), (m) => byName(m[1])],
  [/\b(\w*ROLES?(?:_(?:CHOICES|LIST|NAMES|VALUES|ALL))?)\s*(?::[^=\n]{1,80})?=\s*(?:new\s+Set\(|Object\.freeze\(|frozenset\(|\()?\s*([[{(])([^\]}]{0,2000})[\]})]/g, (m) => listed(m[2], m[3]), (m) => byName(m[1])],
  [/\b(?:const|let|var)\s+(\w*[Rr]oles)\s*(?::[^=\n]{1,80})?=\s*([[{])([^\]}]{0,2000})[\]}]/g, (m) => listed(m[2], m[3]), (m) => byName(m[1])],
  [/\bcreate\s+type\s+(\S*role\S*)\s+as\s+enum\s*\(([^)]{0,2000})\)/gi, (m) => quoted(m[2]), (m) => byName(m[1])],
  [/\b(\w*role\w*)["`]?\s+in\s*\(([^)]{0,2000})\)/gi, (m) => quoted(m[2]), (m) => Math.min(2, byName(m[1]))],
  [/\bpgEnum\(\s*["'`](\w*role\w*)["'`]\s*,\s*\[([^\]]{0,2000})\]/gi, (m) => quoted(m[2]), (m) => byName(m[1])],
  [/\b(\w*role\w*)["']?\s*:\s*z\s*\.\s*enum\(\s*\[([^\]]{0,2000})\]/gi, (m) => quoted(m[2]), (m) => byName(m[1])],
  [/\bclass\s+(\w*Roles?\w*)\s*\([^)\n]*\)\s*:[ \t]*\n((?:[ \t]+[^\n]*\n?|[ \t]*\n)+)/g, (m) => [...m[2].matchAll(/^[ \t]+[A-Z_][A-Z0-9_]*\s*=\s*\(?\s*["']([^"'\n]{1,40})["']/gm)].map((x) => x[1]), (m) => byName(m[1])],
  [/\benum\s*(?:\(\s*)?:?(role\w*)["']?\s*[,:]\s*(?:=>\s*)?(\{|\[|%[iw][[(])([^}\])]{0,2000})[}\])]/g, (m) => (m[2][0] === '%' ? m[3].trim().split(/\s+/) : m[2] === '{' ? keys(`{${m[3]}`) : listed('[', m[3])), (m) => byName(m[1])],
  [/\badd_role\(\s*["']([\w-]{2,40})["']/g, (m) => [m[1]], () => 3],
  [/\bRole::(?:create|findOrCreate|firstOrCreate|updateOrCreate)\(\s*\[?\s*(?:["']name["']\s*=>\s*)?["']([^"'\n]{2,40})["']/g, (m) => [m[1]], () => 3],
  [/\bGroup\.objects\.(?:get_or_create|create)\(\s*name\s*=\s*["']([^"'\n]{2,40})["']/g, (m) => [m[1]], () => 3],
  [/\brole(?:_?name)?["']?\s*(?:=>|===?|[:=])\s*["']([^"'\n]{2,40})["']/gi, (m) => [m[1]], () => 0],
];

/** What a file has to hold to be worth reading for a list of roles, and for one word beside "role". */
export const DECLARES = /\benum\s+(class\s+)?\w*Role|\btype\s+\w*Roles?\w*\s*=|\w*ROLES?\w*\s*(:[^=\n]{1,80})?=|\w*[Rr]oles\s*(:[^=\n]{1,80})?=\s*[[{]|create\s+type\s+\S*role|\w*role\w*["`]?\s+in\s*\(|pgEnum\(\s*["'`]\w*role|role\w*["']?\s*:\s*z\s*\.\s*enum|\bclass\s+\w*Roles?\w*\s*\(|\benum\s*(\(\s*)?:?role|\badd_role\(|\bRole::|\bGroup\.objects\./;
export const MENTIONS = /\brole(_?name)?["']?\s*(=>|===?|[:=])\s*["']/i;

export function rolesIn(text) {
  const found = [];
  for (const [way, take, weight] of WAYS) {
    for (const m of text.matchAll(way)) for (const name of take(m)) if (isRole(name)) found.push({ name, line: lineAt(text, m.index), weight: weight(m) });
  }
  return found;
}

/** Of everything that was found, only the surest kind: a list that is called "roles" silences what merely stands beside the word. */
export function surest(found) {
  const most = Math.max(...found.map((r) => r.weight)), one = new Map();
  for (const r of found) if (r.weight === most && !one.has(r.name.toLowerCase())) one.set(r.name.toLowerCase(), r);
  return [...one.values()];
}

const isRole = (name) => /^\p{L}[\p{L}\p{N} _-]{1,29}$/u.test(name) && !NO_ROLE.test(name) && !ARIA.has(name.toLowerCase()) && (name.match(/\d/g) ?? []).length < 3;
