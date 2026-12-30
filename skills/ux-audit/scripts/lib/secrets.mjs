// The one place that reads a value which may be a secret. What comes out is a word about it, and never the value.

export const REAL = 'looks real', NAMED_REAL = 'real, by its name', TRYING = 'looks like a place for trying, by its name', LOCAL = 'looks local', EMPTY = 'empty';

/** Closed is the default: whatever is not plainly of this computer, and not plainly a place for trying, is the real thing. */
export const isReal = (looks) => looks === REAL || looks === NAMED_REAL;

const HERE = /^(127\.0\.0\.1|0\.0\.0\.0|\[?::1\]?|localhost|host\.docker\.internal|.+\.(local|localhost))$/i;
const NOT_FILLED = /^(x{3,}|\*{3,}|<[^>]*>|your[-_ ][\w -]*|change[-_ ]?me|replace[-_ ]?me|to-?do|placeholder)$/i;
const COMMON = /^(postgres|postgresql|mysql|mariadb|root|admin|user|password|passw0rd|pass|secret|guest|test|dev|local|cookie|jwt|session|bearer|basic|none|true|false|yes|no|on|off|\d{1,5})$/i;
const SECRET_NAME = /(KEY|SECRET|TOKEN|PASS|PWD|AUTH|SID|DSN|CREDENTIAL|PRIVATE|SIGNATURE|SALT|CERT)/i;
const LIVE_NAME = /(^|_)(LIVE|REAL|PROD|PRODUCTION)(_|$)|SEND_/i;
const LIVE = /(^|[^a-z])(prod|production|live)([^a-z]|$)/i, TRIAL = /(^|[^a-z])(staging|stage|test|testing|sandbox|dev|develop|development|qa|uat|preview)([^a-z]|$)/i;

/** An address of this computer: by its name, or one word with no dot, which is a service beside this one. */
export const isLocalHost = (host) => HERE.test(host) || /^[^.:]+$/.test(host);

const byName = (host) => (LIVE.test(host) ? NAMED_REAL : TRIAL.test(host) ? TRYING : REAL);
const ofHost = (host) => (isLocalHost(host) ? LOCAL : byName(host));

/** The host of an address, without the name, the password, the port, the path and the question that may stand around it. */
export function hostOf(address) {
  const found = /^[a-z][a-z\d+.-]*:\/\/([^\s/?#"'`]*)/i.exec(address);
  if (!found) return null;
  const bare = found[1].slice(found[1].lastIndexOf('@') + 1);
  const host = (/^\[[^\]]*\]/.exec(bare) ?? /^(?:\$\{[^}]*\}|[^:])*/.exec(bare))[0].replace(/[^\p{L}\p{N}.\-[\]:]/gu, '');
  return host || null;
}

/** What a variable's value looks like. One of the five words above, and nothing else of the value, is ever returned. */
export function verdictOf(name, value) {
  const text = String(value ?? '').trim().replace(/^(['"`])([^]*)\1$/, '$2').trim();
  if (!text || NOT_FILLED.test(text)) return EMPTY;
  if (/^(live|prod|production)$/i.test(text) || (LIVE_NAME.test(name) && /^(true|yes|on|1)$/i.test(text))) return NAMED_REAL;
  if (/^(sqlite|file):/i.test(text)) return LOCAL;
  const host = hostOf(text);
  if (host) return ofHost(host);
  if (/^[^\s@]+@[^\s@]+$/.test(text)) return ofHost(text.split('@').pop());
  if (/^[a-z]{2,4}_(live|test)_/i.test(text)) return /_live_/i.test(text) ? NAMED_REAL : TRYING;
  if (COMMON.test(text)) return LOCAL;
  if (SECRET_NAME.test(name) && !/PATH|FILE|TTL|EXPIR|ALG|NAME$/i.test(name)) return REAL;
  if (/^(~|\.{1,2})?[/\\]|^[a-z]:\\/i.test(text)) return LOCAL;
  if (/^[\w-]+(\.[\w-]+)+(:\d+)?$/.test(text)) return /^\d{1,5}\.\d{1,5}$/.test(text) ? LOCAL : ofHost(text.replace(/:\d+$/, ''));
  // words of a setting: short, and with nothing in them that leads anywhere
  if (/^[^.@]{1,24}$/.test(text) && (text.match(/\d/g) ?? []).length <= 5) return LOCAL;
  return /[.@\d]/.test(text) ? REAL : LOCAL;
}

/** Does it have the look of a key or a password: a known beginning, or a length and a mixture that no word has? */
export function shapedAsSecret(value) {
  const text = value.trim();
  if (plainlySecret(text)) return true;
  if (/\s/.test(text) || text.length < 8) return false;
  // words tied together, as the names of headers, of classes and of versions are
  if (text.split(/[-_./:#]+/).every((part) => /^([a-z]*|\d{1,4}|[a-z]+\d{1,2})$/i.test(part))) return false;
  return /\d/.test(text) && /[a-z]/i.test(text) && (text.length >= 12 || /[^a-z\d]/i.test(text) || (/[a-z]/.test(text) && /[A-Z]/.test(text)));
}

/** The names in a file of variables, each with its verdict. */
export function variablesOf(text) {
  const out = [], lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).map((l) => l.slice(0, 4000));
  for (let i = 0; i < lines.length; i += 1) {
    const found = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_.-]{0,80})\s*[=:](.*)$/.exec(lines[i]);
    if (!found) continue;
    let value = found[2].trim();
    const line = i + 1, quote = /^(["'`])/.exec(value)?.[1];
    if (quote) {
      // a value that runs over several lines is swallowed whole, or its second line would look like a name
      while (i + 1 < lines.length && !value.slice(1).includes(quote)) value += `\n${lines[i += 1]}`;
      value = value.slice(0, value.indexOf(quote, 1) + 1 || undefined);
    } else {
      value = value.replace(/\s+#.*$/, '');
      if (/^-----BEGIN/.test(value)) while (i + 1 < lines.length && !/-----END/.test(lines[i])) i += 1;
    }
    out.push({ name: found[1], line, looks: verdictOf(found[1], value) });
  }
  return out;
}

const PLAIN_KEYS = [
  /\b(sk|pk|rk)_(live|test)_[A-Za-z0-9]{8,}/, /\bsk-[A-Za-z0-9_-]{20,}/, /\b(AKIA|ASIA)[A-Z0-9]{16}\b/, /\bgh[pousr]_[A-Za-z0-9]{20,}/, /\bgithub_pat_\w{20,}/, /\bglpat-[\w-]{16,}/,
  /\bxox[abprs]-[\w-]{10,}/, /\bAIza[\w-]{30,}/, /\bSG\.[\w-]{16,}\.[\w-]{16,}/, /\bshp(at|ss|ca|pa)_[a-fA-F0-9]{16,}/, /\bwhsec_\w{16,}/, /\bEAA[A-Za-z0-9]{40,}/,
  /\beyJ[\w-]{10,}\.[\w-]{10,}/, /-----BEGIN [A-Z ]*PRIVATE KEY/, /\b[a-z][a-z\d+.-]*:\/\/[^\s/:@]+:[^\s/@]+@/i,
];

/** A key or an address with a password in it: nothing a person would write by chance. */
export function plainlySecret(text) {
  if (PLAIN_KEYS.some((key) => key.test(text))) return true;
  return (text.match(/[A-Za-z0-9_+=-]{32,}/g) ?? []).some((word) => /[a-z]/.test(word) && /[A-Z]/.test(word) && (word.match(/\d/g) ?? []).length >= 3);
}

/** The same, and also a password or a code that somebody wrote out in a sentence. */
export function holdsSecret(text) {
  if (plainlySecret(text)) return true;
  const named = '(?:password|passcode|passwd|pwd|pin|token|secret|api[ _-]?key|סיסמ[הא]|קוד(?:[ -]\\p{L}+)?|code)';
  if (new RegExp(`${named}\\s*(?:is|היא|הוא)?\\s*[:=]\\s*["'״]?(\\S+?)["'״]?\\s*(?:$|[,.;)])`, 'iu').test(text)) return true;
  if (new RegExp(`${named}\\s*(?:is|היא|הוא)?\\s*[:=]?\\s*["'״]?(?=\\S*\\d)(?=\\S*[a-z])[^\\s:/\\\\]{5,}`, 'iu').test(text)) return true;
  return new RegExp(`${named}\\D{0,12}\\d{4,8}(?![\\d-])`, 'iu').test(text);
}
