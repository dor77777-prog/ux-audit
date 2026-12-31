// The code of a file without what is only text in it, so that a name is looked for where it is a name: strings, comments and
// expressions are blanked, and what stands inside "${...}" stays. A rough reading, and where it loses its way it says nothing.
import { around, defined, indent } from './blocks.mjs';

const JS = /\.(tsx?|jsx?|mjs|cjs|dart)$/i, HASH = /\.(py|rb)$/i;
const blank = (s) => s.replace(/[^\n]/g, ' ');
/** In a page that is written as a text, what an "onclick" runs is code. */
const kept = (s) => { const out = [...blank(s)]; for (const m of s.matchAll(/\son\w+\s*=\s*\\?["']([^"'\n]*)/g)) { const from = m.index + m[0].length - m[1].length; for (let i = 0; i < m[1].length; i += 1) out[from + i] = m[1][i]; } return out.join(''); };

function script(text) {
  let out = '', i = 0, last = '';
  const open = [];
  const put = (s) => { out += s; const t = s.trim(); if (t) last = t.slice(-1); };
  /** The words of a template from here, to its end or to the next "${". */
  const template = () => {
    let j = i;
    while (j < text.length && text[j] !== '`' && !(text[j] === '$' && text[j + 1] === '{')) j += text[j] === '\\' ? 2 : 1;
    out += kept(text.slice(i, j));
    if (text[j] === '$') { open.push(0); put('${'); i = j + 2; } else { put('`'); i = j + 1; }
  };
  while (i < text.length) {
    const c = text[i], two = text.slice(i, i + 2);
    if (two === '//' ) { const end = text.indexOf('\n', i), to = end < 0 ? text.length : end; out += blank(text.slice(i, to)); i = to; continue; }
    if (two === '/*') { const end = text.indexOf('*/', i + 2), to = end < 0 ? text.length : end + 2; out += blank(text.slice(i, to)); i = to; continue; }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < text.length && text[j] !== c && text[j] !== '\n') j += text[j] === '\\' ? 2 : 1;
      if (text[j] === c) { put(c + blank(text.slice(i + 1, j)) + c); i = j + 1; } else { put(c); i += 1; }
      continue;
    }
    if (c === '`') { put(c); i += 1; template(); continue; }
    if (c === '/' && (/[(,=:[!&|?{};+*%~^-]/.test(last) || !last || /\b(return|typeof|case|in|of)\s*$/.test(out.slice(-12)))) {
      const m = /^\/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+\/[a-z]*/.exec(text.slice(i, i + 400));
      if (m) { put(`/${blank(m[0].slice(1, -1))}/`); i += m[0].length; continue; }
    }
    if (open.length && c === '{') open[open.length - 1] += 1;
    if (open.length && c === '}') {
      if (!open[open.length - 1]) { open.pop(); put('}'); i += 1; template(); continue; }
      open[open.length - 1] -= 1;
    }
    put(c);
    i += 1;
  }
  return open.length ? null : out;
}

const hashed = (text) => text.replace(/("""|''')[^]*?\1/g, (s) => blank(s)).split('\n')
  .map((l) => l.replace(/\bf(["'])(?:\\.|(?!\1).)*\1|(["'])(?:\\.|(?!\2).)*\2|#.*$/g, (s) => (/^f["']/.test(s) ? s.replace(/(^f["'][^{]*|\}[^{]*)/g, blank) : s[0] + blank(s.slice(1, -1)) + (s[0] === '#' ? ' ' : s.at(-1))))).join('\n');

/** The same text, line by line, with everything that is no code blanked. */
export function codeOf(file, text) {
  const out = JS.test(file) ? script(text) : HASH.test(file) ? hashed(text) : text;
  const lines = (out ?? text).split('\n');
  return lines.length === text.split('\n').length ? lines : text.split('\n');
}

/** A text as it is, for a pattern. */
export const esc = (s) => s.replace(/[$.*+?^{}()|[\]\\]/g, '\\$&');

const WORD = '[A-Za-z_$][\\w$]*';
/** The names that a clause of an import or of "{ a: b }" brings: under which name each is known here, and as what the whole is. */
export function boundBy(clause) {
  const by = [], whole = [];
  const inner = /\{([^}]*)\}/.exec(clause)?.[1];
  if (inner !== undefined) for (const one of inner.split(',')) {
    const m = new RegExp(`(${WORD})\\s*(?:(?:\\bas\\b|:)\\s*(${WORD}))?`).exec(one.replace(/^\s*type\s+/, ''));
    if (m) by.push([m[1], m[2] ?? m[1]]);
  }
  for (const m of clause.replace(/\{[^}]*\}/, ' ').matchAll(new RegExp(WORD, 'g'))) if (!/^(as|type)$/.test(m[0])) whole.push(m[0]);
  return { by, whole };
}

/** All that a line gives a name to: [{name, of}]. `of` is what the name is a member of; null where it stands by itself. */
export function givenBy(line, original = line) {
  const one = defined(line);
  if (one) return [{ name: one, of: null }];
  const parts = /^\s*(?:export\s+)?(?:const|let|var)\s+[{[]([^=]*)[}\]]\s*=/.exec(line)?.[1];
  if (parts) return boundBy(`{${parts}}`).by.map(([, name]) => ({ name, of: null }));
  const more = new RegExp(`^\\s*(?:export\\s+)?(?:let|var)\\s+(${WORD}(?:\\s*,\\s*${WORD})*)\\s*;?\\s*$`).exec(line)?.[1];
  if (more) return more.split(',').map((n) => ({ name: n.trim(), of: null }));
  const set = new RegExp(`^\\s*((?:${WORD}\\.)*${WORD})(?:\\.(${WORD})|\\[["'][^\\]]*\\])\\s*=(?![=>])`).exec(line);
  if (set) {
    const name = set[2] ?? /\[["'`]([\w$-]+)["'`]\]/.exec(original)?.[1];
    if (!name) return [];
    return /^(module\.)?exports$|^(window|globalThis|self)$/.test(set[1]) ? [{ name, of: null }] : [{ name, of: set[1].split('.').pop() }];
  }
  const plain = new RegExp(`^(${WORD})\\s*(?::[^=]+)?=(?![=>])`).exec(line);
  return plain ? [{ name: plain[1], of: null }] : [];
}

/** Whether a name stands in a line of code by itself, and is no member of something and no key. */
export function speaksOf(name, line) {
  for (const m of line.matchAll(new RegExp(`(?<![\\w$])${esc(name)}(?![\\w$])`, 'g'))) {
    const before = line.slice(0, m.index), after = line.slice(m.index + name.length);
    if (/\.\s*$/.test(before) && !/\.\.\.\s*$/.test(before)) continue;
    if (/^\s*:(?!:)/.test(after) && /(^|[{,(])\s*$/.test(before)) continue;
    return true;
  }
  return false;
}
export const memberIn = (name, line, of = null) => new RegExp(`${of ? `(?<![\\w$])(?:this|self|${esc(of)})` : '[\\w$)\\]]'}\\??\\.${esc(name)}(?![\\w$])`).test(line);

/** Whether a line stands in a function that calls something of its own by this name. */
export function hidden(code, i, name, own) {
  const is = new RegExp(`(?<![\\w$.])${esc(name)}(?![\\w$])`);
  for (const block of around(code, i)) {
    const head = code[block.from], taken = !/^\s*(?:\}\s*)?(?:else\s+)?(?:if|for|while|switch)\b/.test(head) && /(?:\(([^()]*)\)|(?<![\w$])([\w$]+))\s*(?:=>|:?\s*[\w<>[\]| ]*\{\s*$)|\bdef\s+\w+\(([^)]*)\)/.exec(head);
    if (block.from !== own && taken && is.test((taken[1] ?? taken[2] ?? taken[3] ?? '').replace(/=[^,]*/g, ''))) return true;
    if (indent(head) === 0 && block.from === block.to) break;
    for (let j = block.from + 1; j < i; j += 1) if (j !== own && indent(code[j]) > indent(head) && indent(code[j]) <= indent(code[i]) && /\b(const|let|var|function)\b/.test(code[j]) && givenBy(code[j]).some((g) => g.name === name)) return true;
  }
  return false;
}
