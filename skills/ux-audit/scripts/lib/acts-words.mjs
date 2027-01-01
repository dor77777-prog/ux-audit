// `audit.mjs acts`, in words: the share of what was done, and what nobody did, screen by screen, the heaviest first. For whoever goes over the screens: each line is something
// that a person can do now.
import { Problem } from './base.mjs';
import { actsIn, EVERY, ROUTES } from './acts.mjs';

const KINDS = { field: 'a field', tick: 'a box to tick', choice: 'a list of choices', file: 'a field for a file', send: 'a button that sends', act: 'a button', view: 'a link of this page', link: 'a link' };
const FEW = 9, LINES = 60;
/** A control as it is called: its words, and where it stands when the words alone do not say it. */
function called(c, places) {
  const name = c.nameless ? `${KINDS[c.kind] ?? 'a control'} with no name${typeof c.nameless === 'string' ? ` (${c.nameless})` : ''}` : c.words;
  const at = [c.menu && `menu ${c.menu}`, places && c.place && !/^(main|nav|header|footer|form)$/.test(c.place) && c.place.replace(/^form /, '') !== c.words && c.place].filter(Boolean).join(', ');
  return `${name || 'a control'}${c.many > 1 && c.words !== '*' ? ' (in each row)' : c.words === '*' ? ` (${c.many ? `one of ${c.many}` : 'one of them'})` : ''}${at ? ` [${at}]` : ''}${c.folded && !c.menu ? ' (hidden until something shows it)' : ''}`;
}
const listed = (all, whole) => (whole || all.length <= FEW + 1 ? all.join(', ') : `${all.slice(0, FEW).join(', ')} and ${all.length - FEW} more`);
const names = (things, whole) => listed(things.map((t) => called(t.c, true)), whole);
const some = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const SAY = {
  walk: ([{ roles, pages, little }]) => (little ? `hardly anything of the many routes of a record that several roles act on (${listed(roles)}) was walked (${little.join(' of ')} acts): something stood in the way. Do an act that was never done by hand, mend what stops it, and then "T routes --again" and "HANDS walk"` : `nobody walked the many routes of a record that several roles act on: ${listed(roles)} (${listed(pages)}): "HANDS learn" teaches each act once, "T routes" deals the orders, "HANDS walk" walks them`),
  none: (things, whole) => {
    const of = (...why) => things.filter((t) => why.includes(t.why)), press = of('press', 'leave').filter((t) => t.c.kind !== 'window');
    /* the buttons say what the screen is for; the rest is counted, and named where one screen is asked for */
    return `nobody did anything here: ${[[press, 'button', true], [of('menu'), 'menu', true], [of('odd'), 'field', whole], [of('choose'), 'choice', whole], [of('pair'), 'pair of filters', false]].filter(([own]) => own.length).map(([own, one, named]) => `${one.startsWith('pair') ? some(own.length, one, 'pairs of filters') : some(own.length, one)}${named ? ` (${names(own, whole)})` : ''}`).join(', ')}`;
  },
  press: (things, whole) => `never pressed: ${names(things, whole)}`,
  menu: (things, whole) => `never opened: ${names(things, whole)}`,
  leave: (things, whole) => `never left without doing it (its cancel, Escape, a press beside it): ${listed(things.map((t) => (t.c.question ? `the question that "${t.c.words}" asks` : t.c.kind === 'window' ? t.c.words : called(t.c, true))), whole)}`,
  pair: (things, whole) => `never on together: ${listed(things.map((t) => t.c.words), whole)}. ${things.some((t) => t.c.typed) ? '"sift --search WORD" tries them, with a word that finds rows; where the search of the page is another field, by hand' : '"sift" tries them'}`,
  odd: (things, whole) => { const none = things.filter((t) => ![...t.c.by.values()].some((u) => u.value)), plain = things.filter((t) => !none.includes(t)); return [...(plain.length ? [`never an unusual value: ${names(plain, whole)}`] : []), ...(none.length ? [`never typed into: ${names(none, whole)}`] : [])].join('; '); },
  choose: (things, whole) => `never chosen or ticked: ${names(things, whole)}`,
  role: (things, whole) => { const by = new Map(); for (const t of things) { const id = `only ${t.c.by} used it, and ${t.c.others.join(', ')} ${t.c.others.length > 1 ? 'see' : 'sees'} it too`; by.set(id, [...(by.get(id) ?? []), t]); } return [...by].map(([id, own]) => `${id}: ${names(own, whole)}`).join('; '); },
  option: (things) => things.map((t) => `of ${called(t.c)} never: ${t.c.never.join(', ')}`).join('; '),
  twice: (things, whole) => `sent, and never pressed twice: ${names(things, whole)}`,
  key: (things, whole) => `pressed, and never with the keyboard: ${names(things, whole)}`,
};
/* that somebody took a line is their word; that it still stands here is what the hands saw */
export const GIVEN = { idle: (by) => `${by} took it, and nothing of it was done`, took: (by) => `${by} took it, and this still stands`, not: (by) => (by === 'not_tried' ? 'the report names it as not tried' : `${by} says why it cannot be`) };
const part = ([done, of]) => `${done} of ${of}`;
const PARTS = [['press', 'buttons pressed'], ['menu', 'menus opened'], ['leave', 'windows and forms left by their cancel'], ['odd', 'fields that got an unusual value'], ['pair', 'pairs of filters on together'], ['choose', 'choices made']];

/** The same, narrowed to a screen, to what one role sees, or both. */
function narrowed(acts, { page, role }) {
  let screens = acts.screens;
  if (page) {
    screens = screens.filter((s) => s.screen === page);
    if (!screens.length) screens = acts.screens.filter((s) => s.screen.includes(page));
    if (!screens.length) throw new Problem(`--page: nobody saw a screen "${page}". There are: ${acts.screens.map((s) => s.screen).sort().slice(0, 40).join(', ')}`);
  }
  if (role) {
    const roles = [...new Set(acts.members.flatMap((m) => [m.role, m.member]))];
    if (!roles.includes(role)) throw new Problem(`--role: nobody came in as "${role}". There are: ${[...new Set(acts.members.map((m) => m.role))].sort().join(', ')}`);
    const own = acts.members.find((m) => m.member === role)?.role ?? role;
    const sees = (t) => !t.c.seen || t.c.seen.has(own);
    screens = screens.filter((s) => s.roles.includes(own)).map((s) => { const all = s.things.filter(sees); return { ...s, of: all.length, done: all.filter((t) => t.done).length, lines: s.lines.map((l) => ({ ...l, things: l.things.filter(sees) })).filter((l) => l.things.length) }; }).filter((s) => s.of);
  }
  return screens;
}

export function actsCommand(run, { page, role, all, json } = {}) {
  const acts = actsIn(run);
  if (!acts) return json ? 'null' : 'nothing is kept of what stood on the pages: nobody came in with the hands yet, or this run was made by an older version';
  const screens = narrowed(acts, { page, role }), wide = !!(page || role), whole = !!(all || page), { done, of, parts, links, members } = acts;
  /* what had one name when nobody had touched the screen keeps it when a part of it was done, and is one line still */
  const linesOf = (list) => { const by = new Map(); for (const l of list) by.set(l.n, [...(by.get(l.n) ?? []), l]); return [...by].map(([n, own]) => ({ n, why: own.map((l) => l.why), says: own.map((l) => SAY[l.why](l.things, whole)).join('; '), ...(own.some((l) => l.asked) ? { asked: true } : {}), ...(own[0].given ? { given: own[0].given, how: own[0].idle ? 'idle' : own[0].how } : {}) })); };
  if (json) return JSON.stringify({ done, of, parts, links, members, screens: screens.map(({ screen, roles, done: d, of: o, lines }) => ({ screen, roles, done: d, of: o, lines: linesOf(lines) })) }, null, 2);
  const out = [], width = Math.min(46, Math.max(...screens.map((s) => s.screen.length)));
  if (!screens.length) return 'nothing that can be done was seen yet: no button, no field and no choice on any page';
  if (!wide) {
    out.push(`${done} of ${of} things that can be done here were done (${of ? Math.round((done / of) * 100) : 0} of 100), by ${some(members.length, 'member')} on ${some(acts.screens.filter((s) => ![EVERY, ROUTES].includes(s.screen)).length, 'screen')}`);
    out.push(`  ${PARTS.filter(([why]) => parts[why]).map(([why, says]) => `${part(parts[why])} ${says}`).join('; ')}`);
    out.push(`  apart from these, ${part(links)} screens that a link leads to were seen`, '');
  }
  const bySize = screens.filter((s) => s.screen !== ROUTES).sort((a, b) => b.of - a.of), shown = whole ? bySize : bySize.slice(0, 40);
  for (const s of shown) out.push(`  ${s.screen.padEnd(width)}  ${String(s.done).padStart(3)} of ${String(s.of).padEnd(3)}  ${s.roles.join(', ')}`);
  if (bySize.length > shown.length) out.push(`  and ${bySize.length - shown.length} more screens`);
  const lines = screens.map((s) => ({ ...s, lines: s.lines.filter((l) => whole || !l.light) })).filter((s) => s.lines.length), hidden = whole ? 0 : screens.reduce((n, s) => n + s.lines.filter((l) => l.light).length, 0);
  if (!lines.length) return [...out, '', 'nothing is left that nobody did'].join('\n');
  out.push('', 'What nobody did, the heaviest first. Whoever tries a line writes its name: "took": ["acts:12"], or in "not": {"acts:12": "why it cannot be done"}', '');
  let n = 0, rest = 0;
  for (const s of lines) {
    if (n >= LINES && !whole) { rest += s.lines.length; continue; }
    out.push(s.screen);
    for (const l of linesOf(s.lines)) { n += 1; out.push(`  ${l.n.padEnd(8)}  ${l.says}${l.given ? `  (${GIVEN[l.how](l.given)})` : ''}`); }
  }
  if (rest) out.push('', `and ${some(rest, 'line')} more on lighter screens: --all, or --page "${lines.at(-1).screen}"`);
  if (hidden) out.push('', `${some(hidden, 'line')} of what was done in one way alone (never with the keys, never pressed twice, one choice of many): --all, or --page`);
  return out.join('\n');
}
