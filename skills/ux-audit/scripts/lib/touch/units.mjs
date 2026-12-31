// The changed places of a file: what changed, and the function or the block that it stands in. Told by the text alone.
import { addressesIn } from './addresses.mjs';
import { around, defined, indent } from './blocks.mjs';

/** A line that declares a screen or an address: of a router, of a server, a decorator, a question of where we are. */
export const DECLARES = /(\b(route|page|get|post|put|patch|delete|all|on|path|re_path)\s*\(|\bpath\s*[:=]|<Route\b|Route::|@\w+\.\w+\(|^\s*(\}?\s*else\s+)?(if|case)\b)/;
const FUNCTION = /\bfunction\b|=>|\bdef\s|\bfunc\s|^\s*(?:(?:public|private|protected|static|async|get|set)\s+)*[A-Za-z_$][\w$]*\s*\([^)]*\)\s*(?::[^{=]+)?\{\s*$/;
/** A member of an object or of a class that is a function: "save(order) {", "save: async (order) => {". */
const MEMBER = /^\s*(?:async\s+)?["'`]?([\w$/:*.-]+)["'`]?\s*(?:\([^)]*\)\s*\{\s*$|:\s*(?:async\s+)?(?:function\b|\([^)]*\)\s*=>|[\w$]+\s*=>))/;
const PASSED = /^\s*(@|#\[)/;
/** Nothing that runs: an empty line, a comment, brackets that close. */
const NOTHING = /^\s*(\/\/|\/\*|\*\/|\*\s|\*$|<!--|\{\/\*|#(\s|!|$)|[\])}>;,`]*\s*$)/;
const BRINGS = /^\s*(import\b(?!\s*\()|from\s+\S+\s+import\b|export\b[^=(]*\bfrom\b|export\s*\{|(?:const|let|var)\s+[^=]*=\s*require\(|require\(|module\.exports\s*=\s*\{[^}]*\}?\s*;?\s*$|use\s+App\\)/;

export const isAddressHead = (line) => DECLARES.test(line) && addressesIn(line).size > 0;
export const isFunction = (line) => FUNCTION.test(line);
export const memberOf = (line) => { const m = MEMBER.exec(line); return m && !/^(if|for|while|switch|catch|return|function)$/.test(m[1]) ? m[1] : null; };
export const brings = (line) => BRINGS.test(line);

/** The line that says what a block is, under the decorators that stand over it. */
export function headOf(lines, block) {
  let at = block.from;
  while (at < block.to && PASSED.test(lines[at])) at += 1;
  return at;
}

/** Reads a file as units: for a line, the function or block that holds it and is not itself a holder of many such. */
export function unitsIn(lines) {
  const wide = new Map(), most = lines.length / 2;
  /** Whether a block only holds others: a server with its addresses, a class, an object of functions, what is wrapped around a whole file. */
  function holds(block) {
    if (wide.has(block.from)) return wide.get(block.from);
    let deep = Infinity, addresses = 0, functions = 0;
    const head = headOf(lines, block);
    for (let i = head + 1; i <= block.to; i += 1) if (lines[i].trim() && !(i === block.to && indent(lines[i]) === indent(lines[head]))) deep = Math.min(deep, indent(lines[i]));
    for (let i = head + 1; i <= block.to; i += 1) {
      if (!lines[i].trim() || indent(lines[i]) !== deep) continue;
      if (isAddressHead(lines[i]) || /^\s*["'`]\/[^"'`]*["'`]\s*:/.test(lines[i])) addresses += 1;
      else if (isFunction(lines[i]) && (defined(lines[i]) || memberOf(lines[i]))) functions += 1;
    }
    const named = defined(lines[head]) && isFunction(lines[head]);
    const is = addresses > 1 || (functions > 1 && (!named || block.to - block.from > most));
    wide.set(block.from, is);
    return is;
  }
  const memo = new Map();
  function unitOf(i) {
    if (memo.has(i)) return memo.get(i);
    const blocks = around(lines, i).filter((b, n) => n === 0 || b.to > b.from).reverse();
    let unit = null, inside = null;
    for (const block of blocks) {
      if (block !== blocks[blocks.length - 1] && holds(block)) { inside = block; continue; }
      unit = block;
      break;
    }
    unit ??= { from: i, to: i };
    // a line that stands straight in the holder is itself alone, whatever it opens
    if (unit === blocks[blocks.length - 1] && holds(unit)) unit = { from: i, to: i };
    const head = headOf(lines, unit), line = lines[head] ?? '';
    const name = defined(line) ?? memberOf(line) ?? (isAddressHead(line) ? [...addressesIn(line)][0] : null);
    const said = { from: unit.from, to: unit.to, head, name, function: isFunction(line) && Boolean(defined(line) ?? memberOf(line)), inside };
    for (let at = unit.from; at <= unit.to; at += 1) memo.set(at, said);
    memo.set(i, said);
    return said;
  }
  return { unitOf, holds };
}

/** From which file each name came that these lines bring in. */
function broughtBy(lines) {
  const from = new Map();
  for (const line of lines) {
    const file = /["'`]([^"'`]+)["'`][^"'`]*$/.exec(line)?.[1];
    if (file) for (const name of line.slice(0, line.lastIndexOf(file)).match(/[A-Za-z_$][\w$]*/g) ?? []) if (!/^(import|export|from|as|const|let|var|require|type|default)$/.test(name)) from.set(name, file);
  }
  return from;
}

/**
 * The changed places of a file. `hunks` is [{lines: [numbers from 0], cut, gone: [text]}]. A comment, or a line that only
 * brings a file in, is no place where anything else changed. Each is {lines, gone, from, to (from 1), name, function}.
 */
export function placesOf(lines, hunks) {
  const { unitOf } = unitsIn(lines), found = new Map(), idle = [];
  const add = (key, make, line, gone) => {
    if (!found.has(key)) found.set(key, { ...make(), lines: [], gone: [] });
    const place = found.get(key);
    if (line !== null) place.lines.push(line);
    place.gone.push(...gone);
  };
  for (const { lines: now, cut, gone } of hunks) {
    const lost = gone.filter((l) => !NOTHING.test(l)), was = lost.filter(brings);
    const swapped = (() => { const before = broughtBy(was), after = broughtBy(now.map((i) => lines[i]).filter(brings)); return [...after].filter(([name, file]) => before.has(name) && before.get(name) !== file).map(([name]) => name); })();
    const counts = (line) => !NOTHING.test(line) && (!brings(line) || swapped.some((n) => line.includes(n)));
    // the rest of a clause that brings a file in over several lines
    const live = now.filter((i) => counts(lines[i]) && !(indent(lines[i]) > 0 && brings(lines[around(lines, i).at(-1).from])));
    const own = lost.filter(counts);
    if (!live.length && !own.length) { idle.push(...(now.length ? now : [Math.min(cut, lines.length - 1)])); continue; }
    if (!live.length) {
      // what was taken away whole, with its head, is told by its own words; a line out of the middle, by what stood around it
      const shallow = Math.min(...own.map(indent)), top = own.find((l) => indent(l) === shallow), name = defined(top) ?? memberOf(top);
      if (isAddressHead(top) || (name && (shallow === 0 || isFunction(top)))) {
        add(`gone ${cut}`, () => ({ from: cut, to: cut, name: name ?? [...addressesIn(top)][0], function: isFunction(top) && Boolean(name), taken: true }), null, own);
        continue;
      }
      const near = [cut - 1, cut].filter((i) => i >= 0 && i < lines.length).sort((a, b) => indent(lines[b]) - indent(lines[a]))[0] ?? 0;
      live.push(near);
      lost.near = true;
    }
    let first = true;
    for (const i of live) {
      const unit = unitOf(i), last = [...found.values()].at(-1);
      // lines that stand one after the other with no name of their own are one place
      const goes = !unit.name && unit.from === unit.to && last && !last.name && last.lines.at(-1) === i - 1 ? last.key : `${unit.from} ${unit.to}`;
      add(goes, () => ({ key: goes, from: unit.from + 1, to: unit.to + 1, name: unit.name, function: unit.function }), i, first ? own : []);
      const at = found.get(goes);
      if (unit.from === unit.to) at.to = Math.max(at.to, i + 1);
      // the line is there only to say where: what changed was taken away
      if (lost.near) at.lost = at.lines.length === 1;
      first = false;
    }
  }
  if (!found.size && idle.length) return [{ lines: idle, gone: hunks.flatMap((h) => h.gone), from: idle[0] + 1, to: idle.at(-1) + 1, name: null, function: false }];
  return [...found.values()];
}
