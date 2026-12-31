// What a changed place writes. A value is followed from the changed words to where it is kept: through names, through what a function
// gives back, through a function that it is handed to. A check that only refuses writes nothing. Where the way is lost, nothing is said.
import { around, indent } from './blocks.mjs';
import { boundBy, esc, givenBy } from './code.mjs';
import { recordsOf } from './records.mjs';
import { treeOf } from './statement.mjs';
import { headOf, isAddressHead, isFunction, memberOf } from './units.mjs';

const MOST_STEPS = 400, DEEPEST = 4;
/** Keys that only wrap what is written. */
const WRAPS = /^(data|values|set|create|update|defaults|\$\w+)$/;
const MERGES = /^(?:Object\.)?(?:assign|extend|merge|setattr)$/;
/** "a, { b, c }" as its entries. */
const apart = (text) => { const out = ['']; let deep = 0; for (const ch of text) { if ('([{'.includes(ch)) deep += 1; else if (')]}'.includes(ch)) deep -= 1; if (ch === ',' && !deep) out.push(''); else out[out.length - 1] += ch; } return out; };
const REFUSES = /^\s*\{?\s*(?:throw|raise)\b/;

export function writer({ scripts, read, usesOf, isClient, importersOf, uses }) {
  const trees = new Map();
  const tree = (file) => { if (!trees.has(file)) trees.set(file, treeOf(read(file))); return trees.get(file); };

  /** The whole function that a line stands in, also one that holds functions of its own: an address with its handler, or what has a name. */
  const wholes = new Map();
  function wholeOf(file, i) {
    const k = `${file}:${i}`;
    if (!wholes.has(k)) {
      const f = read(file), many = (b) => { let n = 0; for (let j = headOf(f.lines, b) + 1; j <= b.to && n < 1; j += 1) if (f.code[j].trim() && isAddressHead(f.lines[j]) && isFunction(f.code[j])) n += 1; return n > 0; };
      const block = around(f.lines, i).reverse().find((b) => { const at = headOf(f.lines, b); return b.to > b.from && isFunction(f.code[at]) && !many(b) && (isAddressHead(f.lines[at]) || givenBy(f.code[at], f.lines[at]).length > 0 || memberOf(f.lines[at])); });
      wholes.set(k, block ?? f.units.unitOf(i));
    }
    return wholes.get(k);
  }

  // ---- the function that a call goes to
  const unitAt = (file, name) => {
    const f = read(file), i = f.code.findIndex((l, n) => isFunction(l) && (givenBy(l, f.lines[n]).some((g) => g.name === name) || memberOf(l) === name));
    if (i < 0) return null;
    const { from, to } = f.units.unitOf(i), t = tree(file), end = t.starts[to] + f.code[to].length, head = t.code.slice(t.starts[i], Math.min(end, t.starts[i] + 400));
    const params = /^[^(=]*(?:=\s*(?:async\s*)?(?:function\b[^(]*)?)?\(([^()]*(?:\([^()]*\)[^()]*)*)\)/.exec(head)?.[1] ?? /=\s*(?:async\s+)?([\w$]+)\s*=>/.exec(head)?.[1] ?? '';
    return { file, from: t.starts[from], to: end, params: apart(params).map((p) => /^\s*(?:\.\.\.|\*+)?([\w$]+)/.exec(p)?.[1] ?? p.trim()) };
  };
  const known = new Map();
  function defOf(file, callee) {
    const key = `${file}\0${callee}`;
    if (known.has(key)) return known.get(key);
    known.set(key, null);
    const steps = callee.split(/\??\./), last = steps.at(-1), root = steps[0];
    let found = steps.length === 1 || /^(this|self|exports)$/.test(root) ? unitAt(file, last) : null;
    if (!found) for (const e of uses(file)) {
      if (!e.clause || !scripts.includes(e.to)) continue;
      const { by, whole } = boundBy(e.clause), one = steps.length === 1 && by.find(([, is]) => is === last);
      if (one || (steps.length === 1 ? whole.includes(last) : whole.includes(root) || by.some(([, is]) => is === root))) found = unitAt(e.to, one ? one[0] : last);
      if (found) break;
    }
    known.set(key, found);
    return found;
  }

  let kept = null;
  const records = () => (kept ??= recordsOf({ scripts, trees: tree, importersOf, defOf, isClient }));
  const wordOf = (key, word) => ({ key, word });

  // ---- of which record a name or an expression is
  function recordIn(file, from, to, depth = 0) {
    const own = records().at(file).find((r) => r.from >= from && r.from < to);
    if (own) return wordOf(own.key, own.word);
    if (depth > 3) return null;
    const m = /^[\s(![.]*(?:await\s+|new\s+)*((?:[\w$]+\??\.)*[\w$]+)\s*(\()?/.exec(tree(file).code.slice(from, to));
    if (!m) return null;
    if (m[2]) {
      const g = defOf(file, m[1]);
      if (g) { const said = records().at(g.file).find((r) => r.from >= g.from && r.from < g.to); if (said) return wordOf(said.key, said.word); }
      if (g) return null;
    }
    const root = m[1].split(/\??\./)[0];
    return /^(this|self)$/.test(root) ? null : ofName(file, from, root, depth + 1);
  }
  /** Of which record a name is at a place: by where it was given, by what it goes over, by who hands it in. */
  function ofName(file, at, name, depth = 0) {
    const t = tree(file), f = read(file), unit = f.units.unitOf(t.lineOf(at)), n = esc(name);
    if (depth > 3) return null;
    for (const low of [t.starts[wholeOf(file, t.lineOf(at)).from], 0]) {
      const text = t.code.slice(low, at + name.length + 1);
      const ways = [new RegExp(`(?:\\b(?:const|let|var)\\s+|^[ \\t]*)${n}\\s*(?::[^=\\n]+)?=(?![=>])`, 'gm'), new RegExp(`\\bfor\\s*(?:await\\s*)?\\(?\\s*(?:const|let|var)?\\s*(?:\\[[^\\]]*,)?\\s*${n}\\]?\\s+(?:of|in)\\s`, 'g')];
      const last = ways.flatMap((w) => [...text.matchAll(w)]).filter((m) => low + m.index + m[0].length <= at || low === 0).sort((a, b) => b.index - a.index)[0];
      // "list.filter((x) => …": what stands before the call
      const handed = [...text.matchAll(new RegExp(`\\.\\w+\\(\\s*(?:async\\s*)?(?:function\\s*)?\\(?\\s*(?:[\\w$]+\\s*,\\s*)?${n}\\s*(?:,[^()]*)?\\)?\\s*(?:=>|\\{)`, 'g'))].at(-1);
      if (handed && handed.index > (last?.index ?? -1)) {
        const p = low + handed.index, found = recordIn(file, chainOf(t.code, p), p, depth + 1);
        if (found) return found;
      }
      if (last) { const from = low + last.index + last[0].length, found = recordIn(file, from, t.standing(from).statement.to, depth + 1); if (found) return found; }
    }
    const head = unit.name && unitAt(file, unit.name), place = head ? head.params.indexOf(name) : -1;
    if (place >= 0) for (const u of usesOf(file, { name: unit.name, of: null }, unit.from, unit.to).slice(0, 8)) {
      const call = callOn(u.file, u.line, unit.name), given = call && tree(u.file).entries(call)[place], found = given && recordIn(u.file, given.from, given.to, depth + 1);
      if (found) return found;
    }
    // "order" of "orders", where nothing else says
    const same = [...records().all].find(([key, all]) => key.startsWith('w:') && [name, `${name}s`].some((w) => w.toLowerCase() === all[0].word.toLowerCase()) && all.some((x) => x.write));
    return same ? wordOf(same[0], same[1][0].word) : null;
  }
  /** Where a chain of members and calls that ends here begins: "db.loans.filter(…)" */
  function chainOf(code, p) {
    let at = p, deep = 0;
    for (; at > 0; at -= 1) {
      const ch = code[at - 1];
      if (')]}'.includes(ch)) deep += 1;
      else if ('([{'.includes(ch)) { if (!deep) break; deep -= 1; } else if (!deep && !/[\w$.?]/.test(ch) && !(/\s/.test(ch) && /^\s*\??\./.test(code.slice(at, at + 80)))) break;
    }
    return at;
  }
  function callOn(file, line, name) {
    const t = tree(file), from = t.starts[line], m = new RegExp(`(?<![\\w$])${esc(name)}\\s*\\(`).exec(t.code.slice(from, from + read(file).code[line].length));
    return m ? t.openedAt(from + m.index + m[0].length - 1) : null;
  }

  const keysOf = (file, node) => (node ? tree(file).entries(node).map((e) => /^\s*["'`]?([\w$-]+)["'`]?\s*(?::(?!:)|=(?![=>])|$)/.exec(e.text)?.[1]).filter(Boolean) : []);
  const objectIn = (file, from, to) => { const t = tree(file), at = t.code.slice(from, to).search(/\S/); return at >= 0 && t.code[from + at] === '{' ? t.openedAt(from + at) : null; };

  /** All that a stretch of code writes by itself: [{record, fields, at}], or {param, fields} where it writes into what it was handed. */
  function writesIn(file, from, to) {
    const t = tree(file), text = t.code.slice(from, to), out = [];
    for (const r of records().at(file)) if (r.write && r.from >= from && r.from < to) {
      const after = /^((?:\[[^\]]*\]|\.[\w$]+)*)\s*(?:[+\-*/|&?]{0,2}=(?![=>])|\+\+|--)/.exec(t.code.slice(r.to, r.to + 200));
      const node = !after && r.call >= 0 ? t.openedAt(r.call) : null, objects = node ? t.entries(node).map((e) => objectIn(file, e.from, e.to)).filter(Boolean) : [];
      let fields = r.columns ?? (after ? [/\.([\w$]+)/.exec(after[1])?.[1]].filter(Boolean) : objects.flatMap((o) => keysOf(file, o)));
      if (fields.some((k) => WRAPS.test(k))) fields = objects.flatMap((o) => t.entries(o)).filter((e) => WRAPS.test(/[\w$]+/.exec(e.text)?.[0] ?? '')).flatMap((e) => keysOf(file, objectIn(file, e.from + e.text.indexOf(':') + 1, e.to)));
      out.push({ record: wordOf(r.key, r.word), fields, at: r.from });
    }
    for (const m of text.matchAll(/(?<![\w$.\])])([A-Za-z_$][\w$]*)((?:\??\.[\w$]+|\[[^\]\n]*\])+)\s*(?:(?:[+\-*/%|&?]{1,2})?=(?![=>])|\+\+|--)/g)) {
      const at = from + m.index;
      if (records().stores.includes(m[1]) || records().at(file).some((r) => r.from >= at && r.from < at + m[0].length)) continue;
      out.push({ name: m[1], fields: [/^\.([\w$]+)/.exec(m[2])?.[1]].filter(Boolean), at });
    }
    for (const m of text.matchAll(/(?<![\w$])(?:Object\.)?(?:assign|extend|merge)\(/g)) {
      const at = from + m.index, node = t.openedAt(at + m[0].length - 1), [into, ...more] = node ? t.entries(node) : [];
      if (!into || records().at(file).some((r) => r.write && r.from >= into.from && r.from < into.to)) { if (into) for (const w of out) if (w.at >= into.from && w.at < into.to) w.fields = more.flatMap((e) => keysOf(file, objectIn(file, e.from, e.to))); continue; }
      const name = /^\s*([\w$]+)/.exec(t.code.slice(into.from, into.to))?.[1];
      if (name) out.push({ name, fields: more.flatMap((e) => keysOf(file, objectIn(file, e.from, e.to))), at });
    }
    return out;
  }

  /** What the changed place writes: [{key, word, fields: Set (empty: all of it), file, line}] */
  function written(file, place) {
    const found = new Map(), seen = new Set(), queue = [];
    const go = (at, from, to, field, depth) => { const k = `${at}:${from}:${field ?? ''}`; if (!seen.has(k) && depth <= DEEPEST) { seen.add(k); queue.push({ file: at, from, to, field, depth }); } };
    const put = (record, fields, at, p) => {
      if (!record) return;
      if (!found.has(record.key)) found.set(record.key, { ...record, fields: new Set(), whole: false, file: at, line: tree(at).lineOf(p) });
      const one = found.get(record.key), own = [].concat(fields ?? []).filter(Boolean);
      if (own.length) own.forEach((x) => one.fields.add(x)); else one.whole = true;
    };
    const all = (at, writes, field = null, handed = null) => { for (const w of writes) { const k = handed && w.name ? handed.g.params.indexOf(w.name) : -1; put(w.record ?? (k >= 0 ? (handed.given[k] ? recordIn(handed.file, handed.given[k].from, handed.given[k].to) : null) : ofName(at, w.at, w.name)), w.fields.length ? w.fields : field, at, w.at); } };
    /** What a function writes that is called here; what it writes into its own names is told by what it was handed. */
    const through = (at, callee, node) => { const g = defOf(at, callee); if (g) all(g.file, writesIn(g.file, g.from, g.to), null, { g, file: at, given: node ? tree(at).entries(node) : [] }); return g; };
    const callsIn = (at, from, to) => { const t = tree(at); for (const m of t.code.slice(from, to).matchAll(/(?<![\w$.])((?:[\w$]+\??\.)*[\w$]+)\s*\(/g)) if (!/^(if|for|while|switch|catch|return|function)$/.test(m[1])) through(at, m[1], t.openedAt(from + m.index + m[0].length - 1)); };

    /** The lines on which a name is spoken of after it was given, and what of it. */
    const spread = (at, name, from, to, field, depth) => {
      const t = tree(at);
      for (const m of t.code.slice(from, to).matchAll(new RegExp(`(?<![\\w$.]|\\.\\s)${esc(name)}(?![\\w$])|(?<=\\.\\.\\.)${esc(name)}(?![\\w$])`, 'g'))) {
        const p = from + m.index, after = t.code.slice(p + name.length, p + name.length + 60);
        if (/^\s*:(?!:)/.test(after) && /[{,(]\s*$/.test(t.code.slice(Math.max(0, p - 60), p))) continue;
        const of = /^\??\.([\w$]+)\s*(\(|(?:[+\-*/]?=(?![=>])))?/.exec(after);
        if (of && !of[2]?.startsWith('(') && (of[2] || (field && of[1] !== field))) continue;
        go(at, p, p + name.length, of && !of[2] ? null : field, depth);
      }
    };
    const outOf = (at, i, field, depth) => {
      const f = read(at), unit = f.units.unitOf(i), name = unit.name;
      if (!name || !unit.function || isAddressHead(f.lines[unit.head])) return;
      const of = unit.inside && memberOf(f.lines[unit.head]) ? givenBy(f.code[unit.inside.from] ?? '')[0]?.name ?? 'exports' : null;
      for (const u of usesOf(at, { name, of }, unit.from, unit.to)) if (scripts.includes(u.file)) spoken(u.file, u.line, name, field, depth + 1);
    };
    /** A line that calls a function, or speaks of a name that was given elsewhere. */
    function spoken(at, line, name, field, depth) {
      const t = tree(at), from = t.starts[line];
      for (const m of read(at).code[line].matchAll(new RegExp(`(?<![\\w$])${esc(name)}(?![\\w$])`, 'g'))) {
        const p = from + m.index, open = /^\s*\(/.test(t.code.slice(p + name.length)) ? t.openedAt(t.code.indexOf('(', p)) : null, end = open ? open.to + 1 : p + name.length;
        const root = p - /(?:[\w$]+\??\.)*$/.exec(t.code.slice(from, p))[0].length, of = /^\??\.([\w$]+)(?!\s*\()/.exec(t.code.slice(end, end + 60))?.[1];
        if (of && field && of !== field) continue;
        go(at, root, end, of ? null : field, depth);
      }
    }

    function step({ file: at, from, to, field, depth }) {
      const f = read(at), t = tree(at), { within, statement } = t.standing(from);
      // what an "if" stands before, and not the "if" itself
      let lead = statement.from;
      for (let m; (m = /^(?:\}\s*)?(?:else\s*)?(?:(?:if|while|for)\s*(\()|else\b)/.exec(t.code.slice(lead, statement.to)));) {
        const node = m[1] ? t.openedAt(lead + m[0].length - 1) : null, end = node ? node.to + 1 : lead + m[0].length;
        if (end >= statement.to || from < end) break;
        lead = end + /^\s*/.exec(t.code.slice(end, statement.to))[0].length;
      }
      const body = t.code.slice(lead, statement.to);
      if (REFUSES.test(body)) return;
      let key = field;
      for (const w of within) {
        if (w.open === '{') { if (w.key === 'where') key = null; else if (w.key && !w.spread && !WRAPS.test(w.key)) key = w.key; continue; }
        if (w.open !== '(') continue;
        if (/^(if|while|elif|switch|for)$/.test(w.callee)) return decides(at, w.node.to + 1, statement.to, depth);
        const own = records().at(at).find((r) => r.write && r.call === w.node.from);
        if (own) return put(wordOf(own.key, own.word), key, at, own.from);
        const table = records().at(at).find((r) => r.sql && r.from >= w.node.from - w.callee.length && r.from < w.node.to);
        if (table) {
          // the values stand in the order of the columns
          const row = within.slice(0, within.indexOf(w) + 1).find((x) => x.open !== '{' && (x.open === '[' || !x.callee || x === w) && !(t.entries(x.node)[0].from <= table.from && table.from < x.node.to)), of = row && table.columns?.length <= t.entries(row.node).length ? table.columns[row.arg] ?? [] : table.columns;
          if (table.write && !(Array.isArray(of) && !of.length && table.columns.length)) put(wordOf(table.key, table.word), of, at, table.from);
          return;
        }
        if (MERGES.test(w.callee) && w.arg > 0) { const into = t.entries(w.node)[0]; return put(recordIn(at, into.from, into.to), key, at, w.node.from); }
        if (isAddressHead(f.lines[t.lineOf(w.node.from)])) return;
        through(at, w.callee, w.node);
      }
      if (/^(?:if|elif|while)\b[^(]*:?/.test(body) && /\.(py|rb)$/.test(at)) { const i = t.lineOf(statement.from), end = blockEnd(f, i); return end > i ? decides(at, t.starts[i + 1], t.starts[end] + f.code[end].length, depth) : undefined; }
      if (/^return\b/.test(body)) return backFrom(at, from, key, depth);
      const eq = /^(?:export\s+)?((?:const|let|var|final)\s+)?([^=(]*?|\{[^}]*\}\s*)\s*(?:[+\-*/%|&?]{1,2})?=(?![=>])\s*/.exec(body);
      if (!eq) return;
      const right = lead + eq[0].length, names = eq[2].trim(), i = t.lineOf(lead);
      const arrow = /^(?:async\s+)?(?:\([^()]*(?:\([^()]*\)[^()]*)*\)|[\w$]+)\s*(?::[^=]+)?=>\s*/.exec(t.code.slice(right, statement.to));
      if (arrow) return outOf(at, i, key, depth);
      if (/^[\w$]+(\s*:.*)?$/.test(names) || /^[{[]/.test(names)) {
        const given = /^[{[]/.test(names) ? (names[0] === '{' && key ? boundBy(names).by.filter(([was]) => was === key) : boundBy(names.replace(/^\[/, '{').replace(/\]$/, '}')).by).map(([, is]) => is) : [/^[\w$]+/.exec(names)[0]];
        const unit = wholeOf(at, i), margin = indent(f.lines[i]) === 0;
        for (const name of given) {
          const own = names[0] === '{' ? null : key;
          if (!margin) { spread(at, name, statement.to, t.starts[unit.to] + f.code[unit.to].length, own, depth); if (!eq[1] && f.code.some((l) => indent(l) === 0 && givenBy(l).some((g) => g.name === name))) elsewhere(at, name, i, own, depth); } else elsewhere(at, name, i, own, depth);
        }
        return;
      }
      all(at, writesIn(at, lead, right));
    }
    const elsewhere = (at, name, i, field, depth) => { for (const u of usesOf(at, { name, of: null }, i, i)) if (scripts.includes(u.file)) spoken(u.file, u.line, name, field, depth + 1); };
    /** What a function gives back goes to whoever called it: by its name, or to the call that it was handed to. */
    function backFrom(at, p, field, depth) {
      const f = read(at), t = tree(at);
      let block = t.standing(p).block;
      while (block.parent && /(?:\b(?:if|for|while|switch|catch)\s*\([^{]*\)|\belse|\btry|\bfinally|\bdo)\s*$/.test(t.code.slice(Math.max(0, block.from - 200), block.from).split('\n').at(-1))) block = t.standing(block.from).block;
      if (!block.parent) return outOf(at, t.lineOf(p), field, depth);
      const outer = t.standing(block.from), call = outer.within.find((w) => w.open === '(');
      if (!call) return outOf(at, t.lineOf(block.from), field, depth);
      if (!isAddressHead(f.lines[t.lineOf(call.node.from)])) go(at, block.from, block.from + 1, field, depth);
    }
    /** What a condition decides: all that is written under it, every name that it gives, and what is given back there. */
    function decides(at, from, to, depth) {
      const t = tree(at), text = t.code.slice(from, to);
      if (REFUSES.test(text)) return;
      all(at, writesIn(at, from, to));
      callsIn(at, from, to);
      for (const m of text.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)\s*(?:[+\-*/]?=(?![=>]))/g)) { const p = from + m.index, unit = wholeOf(at, t.lineOf(p)); spread(at, m[1], t.standing(p).statement.to, t.starts[unit.to] + read(at).code[unit.to].length, null, depth); }
      for (const m of text.matchAll(/\breturn\s+(?=[^\s;}])/g)) go(at, from + m.index + m[0].length, from + m.index + m[0].length + 1, null, depth);
    }
    const blockEnd = (f, i) => { let end = i; for (let j = i + 1; j < f.code.length; j += 1) { if (!f.code[j].trim()) continue; if (indent(f.lines[j]) <= indent(f.lines[i])) break; end = j; } return end; };

    // ---- the changed words themselves: a line is asked at each of its entries that differ from what stood there
    const f = read(file), t = tree(file), gone = (place.gone ?? []).filter((l) => l.trim());
    if (!place.lost) place.lines.forEach((i, n) => {
      const line = f.lines[i], code = f.code[i];
      if (!line?.trim() || !code?.trim()) return;
      const was = gone.length === place.lines.length ? gone[n] : gone.find((g) => g.trim().slice(0, 12) === line.trim().slice(0, 12)) ?? null;
      let a = indent(line), b = line.trimEnd().length;
      const fresh = was === null || was === line;
      if (!fresh) {
        a = 0;
        while (a < line.length && line[a] === was[a]) a += 1;
        let z = 0;
        while (z < Math.min(line.length, was.length) - a && line[line.length - 1 - z] === was[was.length - 1 - z]) z += 1;
        b = Math.max(a + 1, line.length - z);
        while (a > 0 && /[\w$]/.test(line[a - 1]) && /[\w$]/.test(line[a] ?? ' ')) a -= 1;
      }
      const start = t.starts[i], from = start + Math.min(a, line.length - 1), to = start + b;
      if (!isAddressHead(line) || !fresh) go(file, from, to, null, 0);
      // several entries, or several statements, that changed on one line
      for (let c = a; c < b; c += 1) if (/[,;{]/.test(code[c] ?? '')) go(file, start + c + 1 + /^\s*/.exec(line.slice(c + 1))[0].length, to, null, 0);
      all(file, writesIn(file, from, to));
      callsIn(file, from, to);
    });
    // a line that was taken away wrote what it wrote
    if (place.lost) for (const line of gone) for (const m of line.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)\.([\w$]+)(?:\s*=(?![=>])|\.(push|add|insert|unshift)\()/g)) {
      const near = t.starts[place.lines[0]], store = records().stores.includes(m[1]) && [...records().all].find(([, all]) => all[0].word === m[2]);
      put(store ? wordOf(store[0], m[2]) : m[3] ? null : ofName(file, near, m[1]), store ? null : m[2], file, near);
    }
    for (let n = 0; queue.length && n < MOST_STEPS; n += 1) step(queue.shift());
    return [...found.values()].map(({ whole, fields, ...r }) => ({ ...r, fields: whole ? new Set() : fields }));
  }

  return { written, recordIn, ofName, defOf, wholeOf, chainOf, records, tree };
}
