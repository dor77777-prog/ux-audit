// Two states of one record held against each other, for `meet`. A state is what the pages of a record show when they are loaded: { lines: [{ text, page }], controls: [{ key, page, off }],
// fields: { "page|key": value }, there }. `differ` and `undone` are also sent into the browser tool as text, so each uses nothing from outside itself.

/** The writings that move by themselves: what is different between loads with nothing done between them. */
export function livingOf(states) {
  const fold = (t) => t.replace(/\d[\d.,:/-]*/g, '#'), out = new Set();
  for (const s of states.slice(1)) for (const [a, b] of [[states[0], s], [s, states[0]]]) { const known = new Set(b.lines.map((l) => l.text)); for (const l of a.lines) if (!known.has(l.text)) out.add(fold(l.text)); }
  return [...out];
}

/**
 * What is different from `a` to `b`: { came, went } lines, `fields` { key: [from, to] }, `closed` and `offered` (controls that can be used no more, or only now), `gone`: the
 * record is not there any more, `back`: it is there again, `any`: whether something is different at all.
 */
export function differ(a, b, living = []) {
  const fold = (t) => t.replace(/\d[\d.,:/-]*/g, '#'), moves = new Set(living);
  /* a record that is gone is one change: the words of the page that says so are not its content */
  if (a.there !== b.there) return { came: [], went: [], fields: {}, closed: [], offered: [], ...(a.there ? { gone: true } : { back: true }), any: true };
  const less = (x, y) => { const left = y.map((l) => l.text); return x.filter((l) => { const i = left.indexOf(l.text); if (i >= 0) left.splice(i, 1); return i < 0; }).map((l) => l.text).filter((t) => !moves.has(fold(t))); };
  /* "3 minutes ago" is another writing a minute later, and nobody did anything */
  const AGO = /\bago\b|\bjust now\b|לפני|הרגע/i, SPAN = /\b(ago|just now|seconds?|minutes?|mins?|hours?|an?)\b|לפני|הרגע|שניות|שנייה|דקות|דקה|שעתיים|שעות|שעה/gi;
  const bare = (t) => (AGO.test(t) ? fold(t).replace(SPAN, '').replace(/[#\s]+/g, ' ') : null);
  let came = less(b.lines, a.lines), went = less(a.lines, b.lines);
  const passed = new Set(came.map(bare).filter((t) => t !== null && went.some((w) => bare(w) === t)));
  came = came.filter((t) => !passed.has(bare(t))); went = went.filter((t) => !passed.has(bare(t)));
  const fields = {};
  for (const [k, v] of Object.entries(a.fields)) if (k in b.fields && b.fields[k] !== v) fields[k] = [v, b.fields[k]];
  const open = (s) => new Set(s.controls.filter((c) => !c.off).map((c) => c.page + c.key)), [x, y] = [open(a), open(b)];
  const closed = [...x].filter((k) => !y.has(k)).sort(), offered = [...y].filter((k) => !x.has(k)).sort();
  return { came, went, fields, closed, offered, any: !!(came.length || went.length || Object.keys(fields).length || closed.length || offered.length) };
}

/** Whether the change `f` (of `differ`) does not stand any more in `now`, and what was there before it is there again: in a word what it was, or null. */
export function undone(f, now) {
  if (f.gone) return now.there ? 'it is there again' : null;
  if (!now.there) return null;
  for (const [k, [from, to]] of Object.entries(f.fields)) if (now.fields[k] !== undefined && now.fields[k] === from && from !== to) return k.split('|').at(-1);
  const texts = new Set(now.lines.map((l) => l.text));
  if (!f.came.length && !f.went.length) return null;
  if (f.came.some((t) => texts.has(t))) return null;
  if (f.went.length) return f.went.find((t) => texts.has(t)) ?? null;
  return f.came[0];
}
