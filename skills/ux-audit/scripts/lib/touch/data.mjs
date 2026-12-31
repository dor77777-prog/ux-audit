// Who reads what a changed place writes: the parts that nothing but the data ties to a change. A record is asked for by its name, and
// of its readers only those are told that speak of the field that is written, on the way from the record to the screen.
import { indent } from './blocks.mjs';
import { boundBy, esc, givenBy, speaksOf } from './code.mjs';
import { norm } from './records.mjs';
import { isFunction } from './units.mjs';
import { writer } from './written.mjs';

/** What is never a record: what was asked, what answers, what the browser hands over. */
const NEVER = /^(body|query|params|form|headers|dataset|target|req|request|res|response|reply|ctx|context|err|error|window|document|location|props|event\d?|Math|JSON|Object)$/;

export function dataOf(engine) {
  const { scripts, read, reach, screenAt } = engine, { written, recordIn, ofName, defOf, wholeOf, chainOf, records, tree } = writer(engine);
  const reached = new Map(), speaking = new Map();
  const from = (file, line) => { const k = `${file}:${line}`; if (!reached.has(k)) { const r = reach(file, { lines: [line], gone: [] }); reached.set(k, r.weak ? new Map() : r.parts); } return reached.get(k); };
  /** The words of a screen, with those of the functions of its own file that it calls. */
  function screenText(file, i) {
    const f = read(file), screen = screenAt(file, i)?.block, unit = screen ?? (/\.html?$/i.test(file) || wholeOf(file, i).from === wholeOf(file, i).to ? { from: 0, to: f.lines.length - 1 } : wholeOf(file, i));
    const seen = new Set([unit.from]), out = [unit];
    for (let n = 0; n < out.length && n < 12; n += 1) {
      const code = f.code.slice(out[n].from, out[n].to + 1).join('\n');
      f.code.forEach((l, at) => { if (indent(l) || seen.has(at) || !isFunction(l)) return; const g = givenBy(l)[0]; if (g && !g.of && speaksOf(g.name, code)) { seen.add(at); out.push(f.units.unitOf(at)); } });
    }
    return out.map((u) => f.lines.slice(u.from, u.to + 1).join('\n')).join('\n');
  }
  const named = new Map();
  /** Whether what stands before ".field" may be of this record. Where nothing says of what it is, it may, unless one has to be sure. */
  function mayBe(file, p, said, key, sure = false) {
    const steps = said.replace(/\([^()]*\)/g, '()').split(/\??\./), last = steps.at(-1);
    if (NEVER.test(steps[0]) && NEVER.test(last)) return false;
    if (/[([]/.test(said)) { const found = recordIn(file, p - said.length, p); return found ? found.key === key : !sure && !defOf(file, steps[0].replace('()', '')); }
    const word = steps.length > 1 && [...records().all.keys()].find((k) => k === `w:${norm(last)}`);
    if (word) return word === key;
    const at = `${file}:${tree(file).lineOf(p)}:${steps[0]}`;
    if (!named.has(at)) named.set(at, ofName(file, p - said.length, steps[0]) ?? (new RegExp(`\\b${esc(steps[0])}\\s*=\\s*(?:await\\s+)?[\\w$.]*\\b(?:body|query|params)\\b`).test(read(file).text) ? { key: null } : false));
    const found = named.get(at);
    return found ? found.key === key : !sure && !NEVER.test(steps[0]);
  }
  /** Whether a record is asked for by a field: "where: { state: … }", ".eq('state', …)". What a function in the call makes of it is another matter. */
  function asksBy(file, r, w) {
    const t = tree(file);
    for (let at = r.to; ;) {
      const m = /^\s*(?:\??\.[\w$]+)*\s*\(/.exec(t.code.slice(at, at + 200)), node = m && t.openedAt(at + m[0].length - 1);
      if (!node) return false;
      if (t.entries(node).some((e) => !/=>|\bfunction\b/.test(t.code.slice(e.from, e.to)) && new RegExp(`(?<![\\w$])${w}\\s*(?::|=(?!=))|["'\`]${w}["'\`]`).test(e.text))) return true;
      at = node.to + 1;
    }
  }
  /** Whether code between two places takes this field out of the record. "state: x.state" only hands it on: whoever shows it says so. */
  function takes(file, from, to, field, key, { own = null, sure = false } = {}) {
    const t = tree(file), w = esc(field), said = new RegExp(`(?<=[\\w$)\\]])(?:\\??\\.${w}(?![\\w$])|\\[\\s*["'\`]${w}["'\`]\\s*\\]|\\.get\\(\\s*["'\`]${w}["'\`])(?!\\s*=(?![=>]))`, 'g');
    for (const m of t.text.slice(from, to).matchAll(said)) {
      const p = from + m.index, begins = chainOf(t.code, p), of = t.code.slice(begins, p);
      if (!t.code[p].trim() || (own ? of !== own : !mayBe(file, p, of, key, sure))) continue;
      if (!new RegExp(`["'\`]?${w}["'\`]?\\s*:\\s*$`).test(t.text.slice(Math.max(0, begins - 80), begins)) || !/^\s*[,}\n]/.test(t.code.slice(p + m[0].length))) return true;
    }
    if (!own && records().at(file).some((r) => !r.write && r.key === key && r.from >= from && r.from < to && asksBy(file, r, w))) return true;
    return !own && !sure && new RegExp(`\\{[^{}:]*\\b${w}\\b[^{}:]*\\}\\s*(?:=(?!=)|\\)\\s*=>|\\s+of\\b)`).test(t.code.slice(from, to));
  }
  /**
   * Whether a field is spoken of where this line stands, or in a function that is handed the record there. `client`: it is a screen
   * that was sent the record; `sure`: only where it is clear that it is this record.
   */
  function speaks(file, line, field, key, { client = false, sure = false }) {
    const f = read(file), t = tree(file), unit = wholeOf(file, line), k = `${file}:${client ? line : unit.from}:${field}:${key}:${sure}:${client}`;
    if (!speaking.has(k)) speaking.set(k, (() => {
      const w = esc(field), from = t.starts[unit.from], to = t.starts[unit.to] + f.code[unit.to].length;
      if (client) { const text = screenText(file, line); return new RegExp(`\\.${w}(?![\\w$])(?!\\s*=(?!=))|\\{[^{}:]*\\b${w}\\b[^{}:]*\\}\\s*(?:=(?!=)|\\)|,)|(?<!(?:name|id|for|type|class)=)["'\`]${w}["'\`]`).test(text); }
      if (takes(file, from, to, field, key, { sure })) return true;
      if (!sure && /\bselect\b[^;]*?\bfrom\b/i.test(t.text.slice(from, to)) && new RegExp(`\\b${w}\\b`).test(t.text.slice(from, to))) return true;
      for (const m of t.code.slice(from, to).matchAll(/(?<![\w$.])((?:[\w$]+\??\.)*[\w$]+)\s*\((?=[^()]*[\w$])/g)) {
        const g = defOf(file, m[1]);
        if (!g || (g.file === file && g.from >= from && g.to <= to)) continue;
        const node = t.openedAt(from + m.index + m[0].length - 1);
        if (node && t.entries(node).some((e, n) => { const name = /^\s*([\w$]+)\s*$/.exec(t.code.slice(e.from, e.to))?.[1]; return name && g.params[n] && (g.params[n][0] === '{' ? boundBy(g.params[n]).by.some(([was]) => was === field) : takes(g.file, g.from, g.to, field, key, { own: g.params[n] })) && mayBe(file, e.from + /^\s*/.exec(t.code.slice(e.from, e.to))[0].length + name.length, name, key, sure); })) return true;
      }
      return false;
    })());
    return speaking.get(k);
  }

  /** [{key, word, field, file, line, parts: Map(name → how many lines)}]: what this place writes, and the parts that read it. */
  return function felt(file, place) {
    if (!scripts.includes(file) || !place.lines.length) return [];
    return written(file, place).map((w) => {
      const parts = new Map(), more = new Map();
      for (const r of records().readers(w.key)) for (const [name, way] of from(r.file, r.line)) {
        const trail = [], own = wholeOf(r.file, r.line).from;
        for (let at = way.trail; at; at = at.prev) trail.push(at);
        const said = !w.fields.size || [...w.fields].some((field) => trail.some((s) => speaks(s.file, s.line, field, w.key, { client: s.asked, sure: s.file !== r.file || wholeOf(s.file, s.line).from !== own })));
        if (said) parts.set(name, (parts.get(name) ?? 0) + 1);
      }
      for (const r of records().all.get(w.key) ?? []) if (r.write) for (const name of from(r.file, r.line).keys()) more.set(name, (more.get(name) ?? 0) + 1);
      for (const [name, n] of more) if (parts.has(name)) parts.set(name, parts.get(name) + n);
      return { key: w.key, word: w.word, fields: [...w.fields], file: w.file, line: w.line + 1, parts };
    }).filter((w) => w.parts.size);
  };
}
