// What was found, in words: short lines for Claude, and plain sentences for the person.
import { readJson } from '../../../ux-audit/scripts/lib/base.mjs';
import { fileURLToPath } from 'node:url';

const list = (all, most = 6) => all.slice(0, most).join(', ') + (all.length > most ? ` and ${all.length - most} more` : '');
const unique = (all) => [...new Set(all)];

const HOW = {
  business: 'They belong to another business, and the people of the first are none of theirs.',
  both: 'The very same people stand in this list for both businesses. Unless the rules of the project say that it is shared, one business sees another.',
  stranger: 'Whoever did not sign in gets it as well, and no screen shows it to them.',
  closed: 'The screen itself is closed to this role, and the data behind it is not.',
  hidden: 'The menus lead the first there and never lead this role there, but by its address the screen opens and shows it.',
  'list closed': 'The list is closed to this role, and a single one out of it is not: whoever changes the number in the address gets it.',
  'not theirs': 'Both have a list of these, and this one stands in the list of the first alone.',
};

/** The groups as Claude reads them. */
export function groupsInWords(q) {
  const out = [`Quick look of ${q.address}, ${q.at}: ${q.roles.length} roles, ${q.screens.length} screens, ${q.devices.join(' and ')}${q.languages.length > 1 ? `, ${q.languages.join(', ')}` : ''}, ${q.visits} visits, ${q.minutes} minutes.`];
  for (const r of q.roles) {
    if (!r.in) out.push(`! ${r.name} did not come in: ${r.why}`);
    else if (r.same) out.push(`! ${r.name} is shown on every screen what a stranger is shown there: did they come in at all?${q.trial ? '' : ' In a place that real people use a sign-in that is not surely one is not sent. Give a saved state ("states") instead of steps.'}`);
    if (r.thrown) out.push(`! ${r.name} was thrown out by ${list(r.thrown)}, and came in again`);
    if (r.lost) out.push(`! ${r.name} could not be kept in on the ${r.lost.join(', ')}`);
  }
  out.push(`${q.groups.length} came back twice ${q.fresh ? `on ${q.fresh} fresh cop${q.fresh > 1 ? 'ies' : 'y'}` : 'in a fresh browser, on the same data'} and are told. ${q.once.length} did not come back and are not told.`);
  if (q.no_iphone) out.push(`! An iPhone was not looked at: ${q.no_iphone === 'real' ? 'that is done in a place for trying alone' : 'WebKit is not installed or did not open'}.`);
  if (q.haste) out.push(`! The place refused ${q.haste.times} times because it was asked too fast. It was waited for${q.haste.stopped ? ', and in the end left alone' : ''}: that is the check, and no fault of the product.`);
  if (!q.trial) out.push('A place that real people use: it was only looked at, and nothing was saved, asked in another name or pressed twice.');
  for (const g of q.groups) {
    out.push('', `${g.id}  ${g.is ? `[${g.is}] ` : ''}${g.what}${g.by ? `  (${g.by}${g.kind === 'wide' ? ' px' : ''})` : ''}${g.ratio ? `  ${g.ratio}:1` : ''}`);
    if (g.from) out.push(`    the link: "${g.words}" on the screen ${g.from.screen}${g.from.title ? ` (${g.from.title})` : ''}`);
    else if (g.words || g.near) out.push(`    words: ${[g.words && `"${g.words}"`, ...g.more.map((w) => `"${w}"`), g.near && `beside "${g.near}"`].filter(Boolean).join(', ')}`);
    out.push(`    on: ${list(unique(g.places.map((p) => p.screen + (p.opened ? ` > ${p.opened}` : ''))))}   as: ${list(unique(g.places.map((p) => p.role)))}   ${list(unique(g.places.map((p) => p.device)))}${q.languages.length > 1 ? `   ${list(unique(g.places.map((p) => p.language)))}` : ''}`);
    if (g.how) out.push(`    it was given to ${g.of.join(', ')}. ${HOW[g.how]} The fields that came: ${g.fields.join(', ')}`);
    if (g.sums) out.push('    What came is only a sum or hours. Unless the rules of the project say whom they are for, it is a question to the person (ask), and no fault.');
    if (g.console) out.push(`    console: ${g.console.join(' | ')}`);
    if (g.shot) out.push(`    picture: ${g.shot}`);
  }
  if (q.untried.length) out.push('', `Could not be tried again, so not told (the role did not come in there, or the page did not answer): ${list(unique(q.untried.map((g) => g.what)))}`);
  if (q.unsure.length) out.push('', `Not judged, because a part of the page was held: ${list(unique(q.unsure.map((g) => g.unsure)))}`);
  if (q.left.length) out.push('', `Not reached (${q.left.length}): ${list(q.left, 12)}`);
  return out.join('\n');
}

const wordsOf = (language) => {
  const all = readJson(fileURLToPath(new URL(`../../words/${language === 'he' ? 'he' : 'en'}.json`, import.meta.url)));
  return (key, values = {}) => {
    let found = key.split('.').reduce((at, step) => at?.[step], all);
    if (found && typeof found === 'object') found = values.n === 0 && found.none ? found.none : values.n === 1 ? found.one : found.other;
    if (typeof found !== 'string') throw new Error(`words: ${key} is not there`);
    return found.replace(/\{(\w+)\}/g, (whole, name) => (name in values ? String(values[name]) : whole));
  };
};

/** The message for the person: what Claude said is a fault, where, and what was not looked at. No kind by its name, no address of a call. */
export function forPerson(q, language) {
  const say = wordsOf(language), faults = q.groups.filter((g) => g.is === 'fault'), questions = q.groups.filter((g) => g.is === 'ask'), wait = q.groups.filter((g) => !g.is).length;
  const names = q.roles.filter((r) => r.in && !r.same).map((r) => (r.name === 'nobody' ? say('nobody') : r.name)), devices = (of) => of.map((d) => say(`devices.${d}`)).join(', ');
  const out = [say('opening', { screens: q.screens.length, roles: names.join(', '), devices: devices(q.devices), minutes: q.minutes }), '', say('faults', { n: faults.length })];
  for (const [i, g] of faults.entries()) {
    const screens = g.from ? [g.from.screen] : unique(g.places.map((p) => p.screen)), first = g.from ?? g.places[0], more = screens.length - 1;
    const where = [say('where', { screen: first.title ? say('quoted', { words: first.title }) : first.screen }), more ? say('more_screens', { n: more }) : null].filter(Boolean).join(' ');
    const short = (text) => (text.length > 60 ? `${text.slice(0, 60)}…` : text), words = g.words ? say('quoted', { words: short(g.words) }) : g.near ? say('beside', { words: short(g.near) }) : null;
    const plain = [say(`kinds.${['business', 'both'].includes(g.how) ? 'between' : g.kind}`), words].filter(Boolean).join(': ') + (g.kind === 'wide' && g.by ? ` (${say('by', { n: g.by })})` : '');
    out.push(`${i + 1}. ${g.says ?? `${plain}.`} (${say('at', { where, devices: devices(unique(g.places.map((p) => p.device))) })})`);
  }
  if (questions.length) out.push('', say('questions', { n: questions.length }), ...questions.map((g) => `- ${g.says}`));
  if (faults.length + questions.length) out.push('', say(q.fresh ? 'tried.copies' : 'tried.same'));
  const notes = [wait && say('unjudged', { n: wait }), ...q.roles.filter((r) => !r.in).map((r) => say('not_in', { role: r.name })), ...q.roles.filter((r) => r.in && r.same).map((r) => say('as_stranger', { role: r.name })), q.left.length && say('left', { n: q.left.length }), !q.trial && say('only_looked'), q.haste && say('haste'), q.no_iphone && say(`no_iphone.${q.no_iphone}`), say('not_whole')].filter(Boolean);
  return [...out, '', ...notes].join('\n');
}
