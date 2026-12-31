// Where a project keeps what it knows, and who speaks of it: a list in a store, a table, a model, a list by its name, a key of the
// browser, a file. No database and no library is taken for granted: a record is told by how it is spoken of.
import { esc } from './code.mjs';

const PUTS = '(?:push|unshift|splice|add|set|delete|append|extend|insert\\w*|create\\w*|update\\w*|upsert\\w*|save|remove\\w*|destroy|bulkCreate|findOneAndUpdate|findByIdAndUpdate)';
const TAKES = '(?:find\\w*|filter|map|some|every|forEach|reduce|flatMap|get|has|values|entries|slice|sort|at|indexOf|where|first\\w*|all|aggregate|count\\w*|query|select|objects|includes|length)';
/** Names by which stores are called everywhere; any other has to show that it holds several lists. */
const STORE = /^(db|database|data|store|state|prisma|models|tables|repo|repository|collections|records|session|supabase)$/;
const GLOBAL = /^(Object|Array|Math|JSON|Promise|Date|Number|String|Boolean|Map|Set|WeakMap|Symbol|Reflect|Intl|Buffer|URL|Error|React|Component|Response|Request|Headers|FormData|Node|Element|Event|Image|Audio)$/;
/** Calls whose first text is no name of a record. */
const OTHER = /^(require|import|on|once|off|emit|dispatch|addEventListener|removeEventListener|createElement\w*|createTextNode|getElementById|querySelector\w*|closest|matches|setAttribute|getAttribute|removeAttribute|toggleAttribute|setProperty|setHeader|getHeader|removeHeader|header|append|appendChild|toggle|contains|replace|replaceAll|split|join|includes|startsWith|endsWith|indexOf|log|warn|error|info|debug|test|it|describe|use|listen|type|assert|deleteProperty|createHash|createHmac|update|digest)$/;
const SAVES = /^(insert|add|create|save|update|put|upsert|store|write|append|push|patch|remove|delete|destroy|set)/i;
const LATER = /^[^;]*?\.(?:insert\w*|update\w*|upsert\w*|replaceOne|del|delete\w*|remove\w*|create|save|add|set)\s*\(/;
/** A list opened inside the call that writes it: updateDoc(doc(db, 'tours', id), …) */
const INSIDE = /\b(?:add|set|update|insert|put|save|delete|remove)\w*\(\s*$/i, OPENS = /^(collection|collectionGroup|doc|ref|child)$/;

/** Where the bracket opens of a method that is called on what ends here; -1 where none is. */
const callAt = (code, p) => { const m = /^\??\.[\w$]+\s*\(/.exec(code.slice(p, p + 60)); return m ? p + m[0].length - 1 : -1; };

export const norm = (word) => word.toLowerCase().replace(/^.*\//, '').replace(/[^\p{L}\p{N}.]/gu, '').replace(/ies$/, 'y').replace(/(?<=..)s$/, '');

/** `trees(file)` reads a file by its brackets. Said: {all: key → [{file, line, from, to, word, write, columns}], at(file)} */
export function recordsOf({ scripts, trees, importersOf, defOf, isClient }) {
  const text = (file) => trees(file).text, code = (file) => trees(file).code;

  // ---- which names are stores
  const held = new Map(), put = new Set(), made = new Set();
  const lists = new RegExp(`(?<![\\w$])([A-Za-z_$][\\w$]*)\\??\\.([A-Za-z_$][\\w$]*)\\??\\.(?:(${PUTS})|${TAKES})\\b`, 'g');
  for (const file of scripts) {
    for (const m of code(file).matchAll(lists)) { if (!held.has(m[1])) held.set(m[1], new Set()); held.get(m[1]).add(m[2]); if (m[3]) put.add(m[1]); }
    for (const m of code(file).matchAll(/^(?:export\s+)?(?:(?:const|let|var)\s+)?([A-Za-z_$][\w$]*)\s*(?::[^=\n]+)?=\s*(?:\{|JSON\.parse|new\s|\w*load\w*\(|\w*read\w*\(|[\w$.]+\([^)]*\)\s*\?)/gm)) made.add(m[1]);
  }
  const stores = [...held].filter(([name, of]) => STORE.test(name) || (made.has(name) && put.has(name) && of.size > 1)).map(([name]) => name);
  for (const file of scripts) for (const m of code(file).matchAll(/(?<![\w$])(db|database|data|store|state)\??\.[A-Za-z_$][\w$]*\s*(?:=(?![=>])|\.)/g)) if (!stores.includes(m[1])) stores.push(m[1]);

  // ---- lists by their names: insert('visits', …), list('visits')
  const named = new RegExp(`(?<![\\w$])((?:[\\w$]+\\??\\.)*[\\w$]+)\\s*\\(\\s*(?:([\\w$.]+)\\s*,\\s*)?(["'\`])([A-Za-z_][\\w@./-]*)\\3\\s*(?=[,)])`, 'g');
  const calls = new Map(), saved = new Set();
  for (const file of scripts) {
    const at = [];
    for (const m of text(file).matchAll(named)) {
      const callee = m[1].split('.').pop(), end = m.index + m[0].length, word = m[4], c = code(file);
      if ((m[2] && !OPENS.test(callee)) || OTHER.test(callee) || c[m.index] !== text(file)[m.index]) continue;
      const own = c.indexOf('(', m.index), inside = INSIDE.exec(c.slice(Math.max(0, m.index - 60), m.index)), later = LATER.exec(c.slice(end + 1, end + 400).split('\n\n')[0]);
      const saves = SAVES.test(callee) && (text(file)[end] === ',' || /^(remove|delete|destroy|clear)/i.test(callee));
      if (saves || inside || later) saved.add(norm(word));
      at.push({ callee, word, from: m.index, to: end, write: Boolean(saves || inside || later), call: inside ? c.lastIndexOf('(', m.index) : later && !saves ? end + later[0].length : own });
    }
    calls.set(file, at);
  }
  const share = new Map();
  for (const at of calls.values()) for (const c of at) { const s = share.get(c.callee) ?? { all: 0, in: 0 }; s.all += 1; s.in += saved.has(norm(c.word)); share.set(c.callee, s); }
  const opens = new Map();
  /** Whether what is called by a list's name gives the list: most of its names are lists, and one that is ours looks something up by it. */
  const isOpener = (file, callee) => {
    if (!opens.has(callee)) {
      const s = share.get(callee), of = defOf(file, callee), body = of && code(of.file).slice(of.from, of.to), first = of?.params[0];
      opens.set(callee, s.in >= 0.8 * s.all && (!of || Boolean(first && new RegExp(`\\[\\s*${esc(first)}\\s*\\]|\\(\\s*${esc(first)}\\s*[,)]|\\$\\{\\s*${esc(first)}\\s*\\}`).test(body))));
    }
    return opens.get(callee);
  };

  // ---- models: Order.create(…), Order.where(…)
  const model = new RegExp(`(?<![\\w$.])([A-Z][\\w$]*)\\.(?:(create\\w*|insert\\w*|update\\w*|upsert\\w*|delete\\w*|destroy\\w*|findOneAndUpdate|findByIdAndUpdate|bulkCreate)|find\\w*|where|objects|query|aggregate|count\\w*|all|get)\\b`, 'g');
  const written = new Set(), taken = new Set();
  for (const file of scripts) for (const m of code(file).matchAll(model)) if (!GLOBAL.test(m[1])) (m[2] ? written : taken).add(m[1]);
  for (const file of scripts) for (const m of code(file).matchAll(/\b(?:query|select)\(\s*([A-Z]\w*)|\bnew\s+([A-Z]\w*)\(|\badd\(\s*([A-Z]\w*)\(/g)) (m[1] ? taken : written).add(m[1] ?? m[2] ?? m[3]);
  const models = new Set([...written].filter((n) => taken.has(n)));

  const all = new Map(), byFile = new Map();
  const say = (key, one) => { if (!all.has(key)) all.set(key, []); all.get(key).push(one); byFile.get(one.file).push({ key, ...one }); };
  const storeAt = stores.length ? new RegExp(`(?<![\\w$])(?:${stores.map(esc).join('|')})\\??\\.([A-Za-z_$][\\w$]*)`, 'g') : null;
  const loose = new Map();
  for (const file of scripts) {
    const c = code(file), t = text(file), line = trees(file).lineOf;
    byFile.set(file, []);
    if (storeAt) {
      storeAt.lastIndex = 0;
      for (let m; (m = storeAt.exec(c));) {
        const from = m.index, to = from + m[0].length, after = c.slice(to, to + 120), word = m[1];
        storeAt.lastIndex = to - word.length;
        if (stores.includes(word) || /^\s*\(/.test(after) || /^(length|\$\w+)$/.test(word)) continue;
        const before = c.slice(Math.max(0, from - 60), from);
        const write = new RegExp(`^\\??\\.${PUTS}\\s*\\(`).test(after) || /^(?:\[[^\]]*\]|\.[\w$]+)*\s*(?:[+\-*/|&?]{0,2}=(?![=>])|\+\+|--)/.test(after) || /(\bdelete\s+|\bassign\(\s*)(?:[\w$]+\.)*$/.test(before);
        say(`w:${norm(word)}`, { file, line: line(from), from, to, word, write, call: callAt(c, to) });
      }
    }
    for (const call of calls.get(file)) if (saved.has(norm(call.word)) && (call.write || isOpener(file, call.callee))) say(`w:${norm(call.word)}`, { ...call, file, line: line(call.from), named: true });
    for (const m of c.matchAll(model)) if (models.has(m[1])) say(`w:${norm(m[1])}`, { file, line: line(m.index), from: m.index, to: m.index + m[1].length, word: m[1], write: Boolean(m[2]), call: c.indexOf('(', m.index) });
    if (models.size) for (const m of c.matchAll(/\b(?:(new\s+)|(add\(\s*)|(?:query|select)\(\s*)([A-Z]\w*)/g)) if (models.has(m[3])) say(`w:${norm(m[3])}`, { file, line: line(m.index), from: m.index + m[0].length - m[3].length, to: m.index + m[0].length, word: m[3], write: Boolean(m[1] || m[2]), call: c.indexOf('(', m.index + m[0].length) });
    if (/\b(select|insert|update|delete)\b/i.test(t)) for (const m of t.matchAll(/\b(?:(INSERT\s+(?:OR\s+\w+\s+)?INTO|DELETE\s+FROM|UPDATE(?=\s+["`[]?\w+["`\]]?\s+(?:AS\s+\w+\s+)?SET\b))|FROM|JOIN)\s+["`[]?([a-z_]\w*)/gi)) {
      if (c[m.index]?.trim() || !/\b(select|insert|update|delete)\b/i.test(t.slice(Math.max(0, m.index - 1500), m.index + 12))) continue;
      const rest = t.slice(m.index, m.index + 1500).split(/["'`]\s*[,)]/)[0], set = /\bSET\b([^]*?)(?:\bWHERE\b|$)/i.exec(rest)?.[1], into = /^\s*INSERT[^(]*\(([^)]*)\)/i.exec(rest)?.[1];
      say(`w:${norm(m[2])}`, { file, line: line(m.index), from: m.index, to: m.index + m[0].length, word: m[2], write: Boolean(m[1]), sql: true, columns: set ? [...set.matchAll(/([a-z_]\w*)["`\]]?\s*=/gi)].map((x) => x[1]) : into ? into.match(/[a-z_]\w*/gi) ?? [] : null });
    }
    for (const m of c.matchAll(/^(?:export\s+)?(?:(?:const|let|var)\s+)?([A-Za-z_$][\w$]*)\s*(?::[^=\n]+)?=\s*(?:\[|\{\s*\}|new\s+(?:Map|Set)\b|JSON\.parse|\w*load\w*\(|\w*read\w*\(|dict\(|list\()/gm)) if (!stores.includes(m[1])) loose.set(`m:${file}:${m[1]}`, { file, name: m[1] });
  }
  // ---- a list that stands at the margin of a file, with nobody above it
  for (const [key, { file, name }] of loose) {
    const own = new RegExp(`(?<![\\w$.])${esc(name)}(?![\\w$])`, 'g'), found = [];
    for (const at of new Set([file, ...importersOf(file).filter((e) => e.names.includes(name) || (e.clauses ?? []).some((x) => x.includes(name))).map((e) => e.from)])) {
      if (!scripts.includes(at)) continue;
      const c = code(at);
      for (const m of c.matchAll(own)) {
        const after = c.slice(m.index + name.length, m.index + name.length + 120), begins = m.index === 0 || c[m.index - 1] === '\n' || /(?:^|\n)(?:export\s+)?(?:const|let|var)\s+$/.test(c.slice(Math.max(0, m.index - 30), m.index));
        if ((begins && /^\s*(?::[^=\n]+)?=(?!=)/.test(after)) || /^\s*:(?!:)/.test(after) || /\b(import|export)\b[^\n]*$/.test(c.slice(Math.max(0, m.index - 80), m.index))) continue;
        const write = new RegExp(`^\\.${PUTS}\\s*\\(`).test(after) || /^(?:\[[^\]]*\]|\.[\w$]+)*\s*(?:[+\-*/|&?]{0,2}=(?![=>])|\+\+|--)/.test(after);
        found.push({ file: at, line: trees(at).lineOf(m.index), from: m.index, to: m.index + name.length, word: name, write, call: callAt(c, m.index + name.length) });
      }
    }
    if (found.some((x) => x.write)) for (const one of found) say(key, one);
  }
  /** Who takes something out of a record: every line that speaks of it and does not itself write it. */
  const readers = (key) => {
    const said = all.get(key) ?? [], puts = new Set(said.filter((x) => x.write).map((x) => `${x.file}:${x.line}`)), here = said.some((x) => x.write && x.named && isClient(x.file));
    return said.filter((x) => !x.write && !puts.has(`${x.file}:${x.line}`) && (!x.named || here || !isClient(x.file)));
  };
  return { at: (file) => byFile.get(file) ?? [], all, readers, stores };
}
