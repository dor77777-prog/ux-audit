// What a line of code declares: the address that the block under it answers, and by which method; and what a line asks of a server.
import { addressesIn, joinedAt, literalsIn, spread, telling } from './addresses.mjs';
import { indent } from './blocks.mjs';
import { headOf } from './units.mjs';

const VERBS = 'GET|POST|PUT|PATCH|DELETE|HEAD|ALL|ANY';
const verb = (word) => (!word || /^(all|any)$/i.test(word) ? [] : [word.toUpperCase().replace(/^DEL$/, 'DELETE')]);
/** What asks a server, in the browser and in what is written for it. */
const ASKS = /^(?:window\.)?(?:fetch|axios|ky|got|superagent|request|\$http|http|\$|jQuery|client|xhr|api)(?:\.|$)/i;
const CALL = new RegExp(`^\\s*(?:export\\s+(?:default\\s+)?)?(?:(?:const|let|var)\\s+[\\w$]+\\s*=\\s*(?:async\\s*)?(?:\\([^)]*\\)|[\\w$]+)\\s*=>\\s*)?@?([\\w$]+(?:(?:\\.|::)[\\w$]+)*)\\s*\\(\\s*(?:\\[?\\s*["'\`](${VERBS})["'\`]\\s*(?:,\\s*["'\`]\\w+["'\`]\\s*)*\\]?\\s*,\\s*)?(?=(?:r|\\[\\s*)?["'\`]\\^?#?/)`, 'i');
/** What only takes a person somewhere. */
const GOES = /(?:^|\.)(?:redirect|navigate|push|replace|go|goto|assign|open|link|button|startsWith|endsWith|includes|split|join|href)$/i;
/** Routers whose addresses are written with no slash at the head. */
const BARE = /\b(?:re_)?path\(\s*r?["']|\bRoute::\w+\(|^\s*(?:resources?|get|post|put|patch|delete|match)\s+[:"']/;
const REST = /(?:\[\d\]|\b(?:action|verb|op|sub|act|tail|rest|step|kind)\b)\)?\s*$/i;

/** What is asked in "if (...)": the text between its brackets. */
function condition(line) {
  const from = /^\s*(?:\}\s*)?(?:else\s+)?(?:if|elif|case|when)\b\s*/.exec(line)?.[0].length;
  if (from === undefined) return null;
  if (line[from] !== '(') return line.slice(from).replace(/:\s*$/, '');
  let deep = 0;
  for (let i = from; i < line.length; i += 1) {
    if (line[i] === '(') deep += 1;
    else if (line[i] === ')' && !(deep -= 1)) return line.slice(from + 1, i);
  }
  return line.slice(from + 1);
}

const none = () => ({ addresses: [], methods: [], not: [], rest: null });

/** Of "if (p === '/x' && req.method === 'POST')", and of "if (m)" where m was matched against an address some lines above. */
function asked(f, at) {
  const said = condition(f.lines[at]);
  if (said === null) return null;
  const out = none();
  for (const l of literalsIn(said)) {
    const before = said.slice(0, l.at);
    if (/!==?\s*$/.test(before) || /![\w$.\s]*\([^()]*$/.test(before)) continue;
    if (REST.test(before.replace(/={2,3}\s*$/, '')) && l.addresses.every((a) => a.split('/').length === 2)) out.rest = l.addresses[0].slice(1);
    else if (/\.(startsWith|indexOf)\(\s*$/.test(before)) out.addresses.push(...l.addresses.map((a) => `${a}/**`));
    else out.addresses.push(...l.addresses);
  }
  for (const m of said.matchAll(/\bmethod\b\s*([!=])==?\s*["'`](\w+)["'`]/g)) (m[1] === '=' ? out.methods : out.not).push(...verb(m[2]));
  for (const m of said.matchAll(/\[([^\]]*)\]\.includes\([^)]*\bmethod\b/g)) out.methods.push(...(m[1].match(/[A-Z]+/g) ?? []));
  const word = /^([^=]*?)\s*={2,3}\s*["'`]([\w-]+)["'`]/.exec(said);
  if (word && REST.test(word[1])) out.rest = word[2];
  const held = !out.addresses.length && /^\s*([\w$]+)\s*(?:$|&&)/.exec(said)?.[1];
  if (held) for (let i = at - 1; i >= 0; i -= 1) {
    if (new RegExp(`(?<![\\w$.])${held.replace(/\$/g, '\\$')}\\s*=(?!=)`).test(f.code[i])) { out.addresses.push(...literalsIn(f.lines[i]).filter((l) => !l.hash).flatMap((l) => l.addresses)); break; }
    if (indent(f.lines[i]) < indent(f.lines[at]) && f.lines[i].trim() && /\bfunction\b|=>/.test(f.code[i])) break;
  }
  return out;
}

/** What the head of a block declares: {addresses, methods, not, rest}, or null. `isAsker` says which names ask and declare nothing. */
export function declares(f, block, isAsker = () => false) {
  const at = headOf(f.lines, block), line = f.lines[at] ?? '';
  const question = asked(f, at);
  if (question) return question.addresses.length || question.methods.length || question.not.length || question.rest ? question : null;
  const out = none();
  const take = (text) => {
    // the arguments of a call may begin on the next line
    const m = CALL.exec(text);
    if (!m) return false;
    const l = literalsIn(text).find((x) => x.at >= m[0].length && x.at <= m[0].length + 4), after = l && text.slice(l.end);
    // "@api.get('/x')" and "api.get('/x', (req, res) => …" declare, whatever the router is called
    const handed = text.trimStart().startsWith('@') || (l && /^\s*,\s*(?:async\s*)?(?:function\b|\(\s*(?:req|request|ctx|context|c|_\w*)\b[^)]*\)\s*=>)/.test(after));
    if (!handed && (ASKS.test(m[1]) || GOES.test(m[1]) || isAsker(m[1]))) return false;
    if (!l || !(/^\s*\]?\s*[,\n]/.test(after) || (/route$/i.test(m[1]) && /^\s*\)\s*(\.|$)/.test(after)) || text.trimStart().startsWith('@'))) return false;
    // "post('/x', { a: 1 })" hands something over, and declares no handler
    if (/^\s*,\s*[{[]/.test(after) && !/=>|\bfunction\b/.test(after) && !text.trimStart().startsWith('@')) return false;
    const last = /([\w$]+)$/.exec(m[1])[1], many = /methods?\s*[=:]\s*[[({]?((?:\s*["']\w+["']\s*,?)+)/.exec(after)?.[1];
    out.addresses.push(...l.addresses);
    out.methods.push(...(many ? many.match(/\w+/g).flatMap(verb) : m[2] ? verb(m[2]) : /^(get|post|put|patch|delete|del)(mapping)?$/i.test(last) ? verb(last.replace(/mapping$/i, '')) : []));
    return true;
  };
  for (let i = block.from; i < at; i += 1) take(f.lines[i]);
  if (!out.addresses.length) take(/\(\s*$/.test(line) ? f.lines.slice(at, Math.min(at + 4, block.to + 1)).join('\n') : line);
  if (!out.addresses.length) {
    const key = /^\s*(?:[\w$.]+)?\[?\s*(["'`])(?:([A-Z]+)\s+)?\^?#?\/[^"'`]*\1\s*\]?\s*[:=](?!=)/.exec(line);
    if (key) { out.addresses.push(...literalsIn(line.replace(/(["'`])[A-Z]+\s+\//, '$1/'))[0]?.addresses ?? []); out.methods.push(...verb(key[2])); }
  }
  const way = (text) => { const m = /(?<!\b(?:const|let|var)\s+)(?<![\w$.])(?:path|url|route|pattern|uri)\s*[:=]\s*\{?\s*(?=["'`]\^?#?\/)/.exec(text); return m && !isAsker(/([\w$]+)\(/.exec(text)?.[1] ?? '') ? literalsIn(text.slice(m.index + m[0].length))[0]?.addresses ?? [] : []; };
  if (!out.addresses.length && !/\b(fetch|axios|ajax|request)\b/.test(line)) {
    out.addresses.push(...way(line));
    if (!out.addresses.length && /[{(]\s*$/.test(f.code[at]) && !/=>|\bfunction\b/.test(f.code[at])) {
      const inner = f.lines.slice(at + 1, block.to), deep = Math.min(...inner.filter((l) => l.trim()).map(indent)), own = inner.filter((l) => indent(l) === deep);
      const first = own.find((l) => /^\s*(path|url|route|pattern|uri)\s*[:=]/.test(l));
      if (first) { out.addresses.push(...way(first)); out.methods.push(...own.flatMap((l) => /^\s*method\s*:\s*["'`](\w+)["'`]/.exec(l)?.[1] ?? []).flatMap(verb)); }
    }
  }
  if (!out.addresses.length && BARE.test(line)) out.addresses.push(...addressesIn(line));
  return out.addresses.length ? out : null;
}

const CLIENT = /\bfetch\s*\(|\b(?:axios|ky|got|superagent|\$http|\$|jQuery)\s*(?:\.\w+\s*)?\(/;
/** By which method a text in quotes is asked: 'GET', 'POST', '!GET' for anything that changes, 'LINK' for one that is only gone to, null where nothing says. */
function methodAt(text, l, wrapper) {
  const before = text.slice(0, l.at), after = text.slice(l.end, l.end + 300);
  const explicit = new RegExp(`["'\`](${VERBS})["'\`]\\s*,\\s*$`, 'i').exec(before)?.[1];
  if (explicit) return explicit.toUpperCase();
  const attribute = /([\w-]+)\s*=\s*\{?\s*$/.exec(before)?.[1] ?? '';
  if (/^hx-(get|post|put|patch|delete)$/.test(attribute)) return attribute.slice(3).toUpperCase();
  if (/^(form)?action$/i.test(attribute)) return /method\s*=\s*["']?get/i.test(text) ? 'GET' : /method\s*=\s*["']?post/i.test(text) ? 'POST' : null;
  if (/^(href|src|to|location)$/i.test(attribute) || /\blocation(\.\w+)?\s*=\s*$/.test(before)) return 'LINK';
  const callee = /([\w$]+(?:\.[\w$]+)*)\s*\(\s*$/.exec(before)?.[1] ?? '', last = callee.split('.').pop();
  if (GOES.test(last)) return 'LINK';
  if (/^(post|put|patch|delete|del|get)$/i.test(last)) return verb(last)[0];
  if (/form$/i.test(last)) return '!GET';
  const said = /\b(?:method|type)\s*:\s*["'`](\w+)["'`]/.exec(after.split(/;|\n\s*\n/)[0])?.[1];
  if (last === 'fetch' || CLIENT.test(before.slice(-20))) return said ? said.toUpperCase() : /^\s*\)/.test(after) || (/^\s*,\s*\{[^}]*\}/.test(after) && !/\bmethod\b/.test(after)) ? 'GET' : null;
  if (wrapper) return said?.toUpperCase() ?? wrapper.method ?? (wrapper.byData ? (/^\s*,/.test(after) ? '!GET' : 'GET') : null);
  return said ? said.toUpperCase() : null;
}

/** What a line asks: [{addresses, method}]. `wrapperOf` tells of a name whether it is a function that asks, and how. */
export function asksAt(f, i, wrapperOf) {
  const out = [], text = f.lines.slice(i, i + 6).join('\n'), width = f.lines[i].length, there = new Set();
  // "api('orders/' + id)" where api asks "/api/" and what it is given
  for (const m of f.code[i].matchAll(/(?<![\w$])([A-Za-z_$][\w$]*)\s*\(\s*/g)) {
    const wrapper = wrapperOf(m[1]);
    if (!wrapper) continue;
    let at = m.index + m[0].length;
    for (let n = 0; n < wrapper.index; n += 1) { const comma = text.indexOf(',', at); if (comma < 0) break; at = comma + 1 + /^\s*/.exec(text.slice(comma + 1))[0].length; }
    const given = joinedAt(text, at);
    if (!given?.raw || /\s/.test(given.raw.replace(/[?#].*$/, ''))) continue;
    const raw = given.raw.replace(/[?#].*$/, ''), address = `${wrapper.prefix.replace(/\/$/, '')}/${raw.replace(/^\//, '')}`;
    out.push({ addresses: spread(address).filter(telling), method: methodAt(text, { at, end: given.end }, wrapper) });
    there.add(at);
  }
  for (const l of literalsIn(text)) if (l.at < width && !l.hash && !there.has(l.at)) {
    const addresses = l.addresses.filter(telling);
    if (addresses.length) out.push({ addresses, method: methodAt(text, l) });
  }
  return out.filter((a) => a.addresses.length);
}

/** Whether what is asked by one method reaches what answers another. */
export const meets = (ask, head) => (ask === 'LINK' ? (!head.methods.length && !head.not.includes('GET')) || head.methods.includes('GET')
  : ask === '!GET' ? !head.methods.length || head.methods.some((m) => m !== 'GET')
    : ask === null ? true : (!head.methods.length || head.methods.includes(ask)) && !head.not.includes(ask));
