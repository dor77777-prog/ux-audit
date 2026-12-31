// Where a place in a file of code stands: in which call and which object, under which key, and in what statement. Read by the
// brackets alone, over the code with its strings and comments blanked.
const GOES_ON = /(?:[,([{=:?&|+\-*/%<.!]|=>|\b(?:return|and|or|not|in|of))\s*$/, GOES_BACK = /^\s*(?:[.)\],?:]|&&|\|\||\+|-|\*|and\b|or\b)/;
/** A head of a block in a language that writes it with a colon and no bracket. */
const HEAD = /^\s*(?:async\s+)?(?:if|elif|else|for|while|with|def|class|try|except|finally)\b.*:\s*$/;
const OBJECT = /(?:[(,[=:?|&]|\breturn|\bdefault|\byield|\bawait|\bin|\bof|\.\.\.)\s*$/;
const CLOSER = { ')': '(', ']': '[', '}': '{' };

/** f is {lines, code}. The same offsets hold in the text and in the code. */
export function treeOf(f) {
  const code = f.code.join('\n'), text = f.lines.join('\n'), starts = [0];
  for (const line of f.code) starts.push(starts.at(-1) + line.length + 1);
  const node = (open, from, block, parent) => ({ open, from, to: code.length, block, parent, seps: [], kids: [] });
  const root = node('', -1, true, null);
  let now = root, begins = 0;
  const lineBegins = (n) => code.slice(starts[n], starts[n + 1] - 1);
  for (let i = 0; i < code.length; i += 1) {
    const ch = code[i];
    if (ch === '\n') {
      begins += 1;
      const above = code.slice(starts[begins - 1], i);
      if (now.block && above.trim()) {
        let next = begins;
        while (next < f.code.length - 1 && !f.code[next].trim()) next += 1;
        if (HEAD.test(above) || (!GOES_ON.test(above) && !GOES_BACK.test(lineBegins(next)))) now.seps.push(i);
      }
    } else if (ch === '(' || ch === '[' || ch === '{') {
      const before = code.slice(Math.max(0, i - 200), i);
      const kid = node(ch, i, ch === '{' && !/\$$/.test(before) && (!OBJECT.test(before) || /\bcase\b[^\n]*:\s*$/.test(before)), now);
      now.kids.push(kid);
      now = kid;
    } else if (CLOSER[ch]) {
      let at = now;
      while (at !== root && at.open !== CLOSER[ch]) at = at.parent;
      if (at !== root) { at.to = i; now = at.parent; }
    } else if (now.block ? ch === ';' : ch === ',') now.seps.push(i);
  }
  const lineOf = (p) => { let a = 0, b = f.code.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (starts[m] <= p) a = m; else b = m - 1; } return a; };
  const part = (n, p) => { let from = n.from + 1, to = n.to, arg = 0; for (const s of n.seps) { if (s < p) { from = s + 1; arg += 1; } else { to = s; break; } } return { from, to, arg }; };
  const holding = (p) => { let at = root; for (;;) { const kid = at.kids.find((k) => k.from < p && p <= k.to); if (!kid) return at; at = kid; } };

  /**
   * {within: [{open, callee, arg, key, spread, from, to, node}] from the nearest outwards, up to the block that holds it;
   * statement: {from, to}; block: the node of that block}
   */
  function standing(p) {
    const within = [];
    let at = holding(p);
    for (; !at.block; at = at.parent) {
      const { from, to, arg } = part(at, p), entry = text.slice(from, to);
      const key = at.open === '[' ? null : /^\s*(?:async\s+)?["'`]?([\w$-]+)["'`]?\s*(?::(?!:)|=(?![=>]))/.exec(entry)?.[1] ?? (at.open === '{' ? /^\s*([\w$]+)\s*$/.exec(entry)?.[1] ?? null : null);
      const callee = at.open === '(' ? /((?:[\w$]+(?:\([^()]*\)|\[[^\][]*\])?\??\.)*[\w$]+)\s*$/.exec(code.slice(Math.max(0, at.from - 160), at.from))?.[1] ?? '' : '';
      within.push({ open: at.open, callee, arg, key, spread: /^\s*(\.\.\.|\*\*)/.test(entry), from, to, node: at });
    }
    const { from, to } = part(at, p);
    return { within, statement: { from: from + /^\s*/.exec(code.slice(from, to))[0].length, to }, block: at };
  }
  /** The entries of a bracket: [{from, to, text}]. */
  const entries = (n) => [...n.seps, n.to].map((to, k) => { const from = k ? n.seps[k - 1] + 1 : n.from + 1; return { from, to, text: text.slice(from, to) }; });
  const openedAt = (p) => { const at = holding(p + 1); return at.from === p ? at : null; };
  return { code, text, starts, lineOf, standing, entries, openedAt, holding };
}
