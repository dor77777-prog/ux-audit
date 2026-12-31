// The lines of a file as blocks, by how far in they stand: the function around a line, without knowing the language.
const CLOSES = /^\s*[\])}]|^\s*(end|else|elif|except|finally)\b/;
export const indent = (line) => line.length - line.trimStart().length;

function endOf(lines, from) {
  const own = indent(lines[from]);
  let at = from + 1, last = from;
  for (; at < lines.length; at += 1) {
    if (!lines[at].trim()) continue;
    if (indent(lines[at]) <= own) break;
    last = at;
  }
  return at < lines.length && indent(lines[at]) === own && CLOSES.test(lines[at]) ? at : last;
}

const known = new WeakMap();
/** The blocks around a line (numbered from 0), from the nearest to the outermost: [{from, to}]. The line alone when nothing holds it. */
export function around(lines, i) {
  if (!known.has(lines)) known.set(lines, new Map());
  const here = known.get(lines);
  if (!here.has(i)) here.set(i, blocksAt(lines, i));
  return [...here.get(i)];
}

function blocksAt(lines, i) {
  let at = Math.min(Math.max(i, 0), lines.length - 1);
  while (at < lines.length - 1 && !lines[at].trim()) at += 1;
  const found = [{ from: at, to: endOf(lines, at) }];
  let own = indent(lines[at]);
  for (let j = at - 1; j >= 0 && own > 0; j -= 1) {
    if (!lines[j].trim() || indent(lines[j]) >= own || CLOSES.test(lines[j])) continue;
    own = indent(lines[j]);
    found.push({ from: j, to: endOf(lines, j) });
  }
  // what stands over a head belongs to it: a decorator says the address of the function below
  for (const block of found) while (block.from > 0 && /^\s*(@|#\[)/.test(lines[block.from - 1])) block.from -= 1;
  return found;
}

const DEFINES = /(?:\bfunction\*?\s+|\b(?:const|let|var)\s+|\bdef\s+|\bclass\s+|\bfunc\s+|(?:^|\s)exports\.)([A-Za-z_$][\w$]*)|^\s*(?:public |private |protected |static |async )*([A-Za-z_$][\w$]*)\s*(?:\([^)]*\))\s*(?::[^{=]+)?\{\s*$/;
const NOT_NAMES = new Set(['if', 'for', 'while', 'switch', 'catch', 'return']);

/** What a line gives a name to, or null. */
export function defined(line) {
  const m = DEFINES.exec(line), name = m?.[1] ?? m?.[2];
  return name && !NOT_NAMES.has(name) ? name : null;
}

/** The names under which the changed lines of a file may be used elsewhere: what is defined on them or around them. */
export function namesAt(lines, changed) {
  const found = new Set();
  for (const i of changed) {
    // the outermost name is the one that others can reach
    const heads = around(lines, i).map((b) => { for (let at = b.from; at <= Math.min(b.to, b.from + 3); at += 1) { const name = defined(lines[at]); if (name) return { name, indent: indent(lines[at]) }; if (!/^\s*(@|#\[)/.test(lines[at])) break; } return null; }).filter(Boolean);
    // what stands at the margin is what others take; a name inside it is its own matter
    const top = heads.find((h) => h.indent === 0);
    if (top) found.add(top.name);
    else if (heads.length) found.add(heads[heads.length - 1].name).add(heads[0].name);
  }
  return found;
}
