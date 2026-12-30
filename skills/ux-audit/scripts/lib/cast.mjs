// The people of a run. Left to choose, whoever plans takes the same few names and the same careful person every time.
// So they are dealt: each with a level in seven things, far from one another inside a panel, and none who played here before.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { Problem, isObject, readJson, writeJson } from './base.mjs';
import { modelFor, modelsOf, onLine } from './models.mjs';
import { auditsOf, metOf } from './use.mjs';
import { auditOf, runsOf } from './runs.mjs';
import { wordsOf } from './words.mjs';

/**
 * What a person can be, and what it means: acts for the card, which are orders, and what the hands themselves hold.
 * A mood in words changes little of what a model does; "does not press a picture that has no word" changes it.
 */
export const KINDS = {
  knows: {
    first: ['First day here. Knows the work itself, and not one word of this product: a name of a screen, a state or a button says to them only what the plain word says. Goes only where a word on the screen fits what they look for.'],
    weeks: ['Some weeks here. Knows the screens of their own daily work, and has never needed the others.'],
    other: ['Did this work for years in another way: on paper, in a table of Excel, in another program. Looks first for what was there (a search, one table with everything, a sum at the bottom, Tab from field to field, a page to print) and is stopped when it is not here.'],
  },
  skill: {
    low: ['Little practice with computers. Does not press a sign that has no word beside it. Does not use the address, a shortcut of the keyboard or the right button of the mouse. Does not guess that something is hidden below or in a menu, unless something on the screen says so.'],
    usual: [],
    quick: ['Works fast: fills a form with Tab and Enter without lifting the hands, goes on before the screen has settled, and opens the next thing before the last one said that it is over.'],
  },
  reads: {
    all: ['Reads everything on the screen from the top, slowly, before the first press. Two texts that do not agree, or a word that is not clear, stop them: write it.'],
    headings: ['Reads headings and buttons. A line of explanation is read only after something went wrong.'],
    first: ['Presses the first thing from the top that could fit, and not the best one. Does not compare, and does not look at the rest of the screen before the press.'],
  },
  temper: {
    calm: [],
    careful: ['Afraid to spoil. Before a button that saves, sends, approves or deletes, looks for what it will do. It does not say: that is a stop, write what was missing. Then presses, if it is their job.'],
    hurry: ['In a hurry: somebody waits on the line. Nothing happened within three seconds: presses again. Does not check afterwards that it was kept, unless the job itself asks for it.'],
    gives_up: ['Little patience. After the second time that something did not go, does not look for another way: that is the end of the job, and they would call somebody.'],
  },
  language: {
    own: [],
    second: ['The language of the screen is a second language. Everyday words are clear. A word of the trade, an abbreviation or a stiff phrase is not: write each, and go on only by what is near it.'],
  },
  body: {
    none: [],
    small: ['Eyes that need large letters: the page is enlarged. What is cut or falls out of the screen because of that is not there for them. Pale small letters are not read.'],
    one_hand: ['One hand is taken (a telephone at the ear, a child, a tool). Writes as little as can be, and never presses two keys together. On a phone, everything with one thumb.'],
    keys: ['Works with the keyboard alone, and has no mouse. What cannot be reached with it is not there for them. Where the cursor stands has to be seen.'],
    colours: ['Does not tell red from green. What only a colour says, nobody told them: write it.'],
  },
  around: {
    quiet: [],
    cut: ['Is called away in the middle of the longest job: goes to another screen of the product, looks at something there, comes back, and goes on from what the screen shows and not from memory.'],
  },
};
/** A simulated person stays to the end and is pleased. Whoever comes of their own will leaves, and it is the reason that has to be found. */
const MAY_LEAVE = 'Nobody makes them do this, and there are other places. At the first of these they leave, before the end: a sum higher than the one they saw before; details, an account or a card asked for before they know what they get; a doubt whether this is real, or whether it went through, that nothing on the screen settles. The end is then "gaveup", with the exact words that were on the screen when they left. That is a good answer.';
/**
 * What somebody brings that is not so. A person who is told "make a mistake" makes the one that the screen is ready for; a person whose
 * card holds a telephone of last year types it in good faith. The kind is dealt, because whoever plans knows where the product is weak.
 */
export const BRINGS = {
  alike: 'one name that fits two: two records that begin with the same word. The card knows only the part that they share, and not that there are two.',
  sound: 'a name as it was heard on the telephone, in other letters than the ones it is kept in.',
  part: 'only a part of a detail: the end of a number, a first name, "the one from the beginning of the week".',
  turned: 'a number (of an order, a telephone, a sum) with two digits that changed places.',
  spoken: 'a number or a date as people say and write it, and not as the field wants it: spaces, dashes, "Thursday after the holiday", a day with no year.',
  day: 'a day that is off by one, or the week before the right one.',
  unit: 'an amount in another unit than the one that is asked for: boxes and not pieces, before tax and not after it, for each and not for all.',
  old: 'a detail that was right once: the telephone, the address, the price or the person in charge of last year.',
  rumour: 'something that somebody told them and that is not so: "it was approved already", "it is under another name", "the other shift did it".',
  crossed: 'two details of two people that changed places: the name of the one with the address or the hour of the other.',
  lacking: 'one detail that will be asked for and that they do not have. The card says plainly that they do not know it.',
  late: 'a detail that turns out to be otherwise after they have finished: the next job on the card is the correction, in their own words.',
};
/** The work of a period. Everything here is an act: whoever is told to be tired writes that they are tired, and presses as carefully as before. */
const WORK = [
  'This is the work of one period, a day or a month, told on the card in its order. Nobody waits for anything: the next job is opened as soon as the last one ended, and where a job names a date and the screen takes one, that date is typed.',
  'What they have done twice they do by heart: all the moves in one line (the commands joined by &&), to where things stood last time, and only the last picture is opened. It did not come out as it did last time: from there on step by step again.',
  'The job marked CUT: in the middle of it they are called away. Leave it as it stands, close it with gaveup "called away", write "cut" as its end in the result, and open the next. They go back to it only when something on the screen reminds them.',
  'From the job marked TIRED on: they read the first line and the button, press what stood in that place before, and do not look whether it was kept.',
  'In the result five lists more. "paper": what they would write down for themselves, five lines at most; what stands neither there nor on the screen is gone when the period ends. "mine": each thing they put in that is counted or summed later (money, hours, how many), {"when", "what", "much"}, as they know it and not as the screen says it. And each with {"where", "got"}: "forgotten", what was left half done or promised, and nothing on the screen reminded them; "piled", what gathered, and what the screen said of it; "slow", what took as long the last time as the first. What stands in one of the lists is not a stop as well.',
];
const END = [
  'The period is over. Of what was done in it they know what stands on their paper and in their own lines, and nothing else.',
  'They begin as people do: the first page, what it says that waits for them, and on from there. Then the jobs.',
  'Every total of the period that a screen shows they hold against their own lines, which they add up by themselves: "sums" in the result, each {"where", "shown", "mine"}.',
  'Two lists more, each with {"where", "got"}: "forgotten", what neither the paper nor the screen brought back; "piled", what waits now, and what the screen says of it. What stands in one of the lists is not a stop as well.',
];
/** What the browser itself holds of a kind. */
const HANDS = { small: ['--zoom', '150'], keys: ['--hands', 'keyboard'] };
/** Moves, and wrong turns. Whoever has little patience ends by wrong turns: with fewer moves, a long job would end for them whatever the product does. */
const PATIENCE = { calm: [40, 4], careful: [40, 4], hurry: [40, 3], gives_up: [40, 2] };
const PLAIN = { knows: 'weeks', skill: 'usual', reads: 'headings', temper: 'calm', language: 'own', body: 'none', around: 'quiet' };
const AXES = Object.keys(KINDS);

/** Whoever hands a record on is ordinary: an extreme one who gives up at the first station leaves nothing for all the others. */
const BACKBONE = { knows: ['weeks'], skill: ['usual'], reads: ['headings', 'all'], temper: ['calm'], language: ['own'], body: ['none'], around: ['quiet', 'cut'] };
/** The three seats of a panel are far from each other, and what is left open turns from panel to panel and from run to run. */
const SEATS = [
  { knows: ['first'], skill: ['low'], reads: ['all', 'headings', 'first'], temper: ['calm', 'careful', 'gives_up'], language: ['own', 'second'], body: ['none', 'small', 'colours'], around: ['quiet', 'cut'] },
  { knows: ['other'], skill: ['quick'], reads: ['first', 'headings'], temper: ['calm', 'hurry', 'gives_up'], language: ['own', 'second'], body: ['none', 'one_hand', 'colours'], around: ['quiet', 'cut'] },
  { knows: ['weeks'], skill: ['usual'], reads: ['all', 'headings', 'first'], temper: ['calm', 'careful', 'gives_up'], language: ['own', 'second'], body: ['small', 'one_hand', 'keys', 'colours'], around: ['quiet', 'cut'] },
];
const ANY = Object.fromEntries(AXES.map((axis) => [axis, Object.keys(KINDS[axis])]));
/** Somebody who is everything at once is nobody, and of whoever parts from the others in six things nobody can say by which. */
const LEAST = 2, MOST = 4;

/** Whoever hands a record on, and whoever does the work of a period: ordinary by the rule, and with nothing that is not so. */
const isPlain = (id) => /^(?:FLOW|WORK)/.test(id);

export const USUAL = { full: { backbone: 5, panels: 2, alone: 4, work: 1 }, area: { backbone: 3, panels: 1, alone: 2 }, quick: { backbone: 0, panels: 0, alone: 3 }, retest: { backbone: 0, panels: 0, alone: 2 } };
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

const fileOf = (run) => path.join(run, 'cast.json');
export function castOf(run) {
  const kept = existsSync(fileOf(run)) ? readJson(fileOf(run)) : null;
  return Array.isArray(kept?.people) ? kept.people.filter(isObject) : [];
}
const keyOf = (is) => AXES.map((axis) => is[axis]).join('|');

/** Chance that comes out the same for the same run, so that a run can be looked into afterwards. */
function chanceOf(seed) {
  let n = 0;
  return () => createHash('sha256').update(`${seed}:${n += 1}`).digest().readUInt32BE(0) / 2 ** 32;
}

/** Everybody who can be made of what is open. */
function allOf(open) {
  return AXES.reduce((made, axis) => made.flatMap((is) => open[axis].map((level) => ({ ...is, [axis]: level }))), [{}]);
}

/** @param beside  whoever sits at the same panel: what one of them has, the next does not */
function deal({ open, count, seen, chance, least, beside }) {
  let best = null;
  for (const is of allOf(open)) {
    const odd = AXES.filter((axis) => is[axis] !== PLAIN[axis]).length;
    if (odd < least || odd > MOST || beside.some((p) => APART.some((axis) => is[axis] !== PLAIN[axis] && p.is[axis] === is[axis]))) continue;
    // a kind that played before comes last of all; among the others, the levels that were met the least
    const cost = (seen.get(keyOf(is)) ?? 0) * 1000 + AXES.reduce((sum, axis) => sum + (count.get(`${axis}.${is[axis]}`) ?? 0) / (KINDS_IN[axis] * (is[axis] === PLAIN[axis] ? COMMON[axis] ?? 1 : 1)), 0) + chance() / 2;
    if (!best || cost < best.cost) best = { is, cost };
  }
  return best.is;
}
const APART = ['temper', 'language', 'body', 'around'];
/** Of most things that limit a person, most people have none: how many times more often the plain level is dealt. */
const COMMON = { language: 2, body: 3, around: 2 };
const KINDS_IN = Object.fromEntries(AXES.map((axis) => [axis, Object.keys(KINDS[axis]).length]));

/** Deals the people of a run, or adds to those who were dealt. */
export function cast(run, asked = {}) {
  const home = path.dirname(path.dirname(run)), about = readJson(path.join(run, 'run.json'), {}), words = wordsOf(about.language), have = castOf(run);
  const usual = have.length ? { backbone: 0, panels: 0, alone: 0 } : USUAL[about.mode ?? auditOf(run).mode] ?? USUAL.quick, want = { ...usual, ...asked };
  const chance = chanceOf(`${path.basename(run)}:${have.length}`), count = new Map(), seen = new Map(), taken = new Set(metOf(auditsOf(home)).keys());
  const learn = (p) => {
    taken.add(p.name);
    seen.set(keyOf(p.is), (seen.get(keyOf(p.is)) ?? 0) + 1);
    // they say nothing about who is missing among the others
    if (!isPlain(p.id)) for (const axis of AXES) count.set(`${axis}.${p.is[axis]}`, (count.get(`${axis}.${p.is[axis]}`) ?? 0) + 1);
  };
  for (const r of runsOf(home)) if (r.folder !== run) castOf(r.folder).filter((p) => isObject(p.is)).forEach(learn);
  have.forEach(learn);

  const names = words.get('cast.names');
  const called = () => {
    const mix = (list) => list.map((name) => [chance(), name]).sort((a, b) => a[0] - b[0]).map(([, name]) => name);
    const first = mix(names.filter((name) => !taken.has(name)))[0];
    if (first) return first;
    // everybody has played: the same names with another letter after them
    for (;;) {
      const name = `${mix(names)[0]} ${mix(names)[0][0]}.`;
      if (!taken.has(name)) return name;
    }
  };
  const brought = new Map(Object.keys(BRINGS).map((kind) => [kind, 0]));
  const tell = (p) => p.brings && brought.set(p.brings.kind, (brought.get(p.brings.kind) ?? 0) + 1);
  for (const r of runsOf(home)) if (r.folder !== run) castOf(r.folder).forEach(tell);
  have.forEach(tell);
  const brings = () => {
    // nobody here has it yet, and then what was brought the least in the runs before
    const kind = [...brought].filter(([k]) => BRINGS[k]).map(([k, n]) => [people.filter((p) => p.brings?.kind === k).length * 1000 + n + chance() / 2, k]).sort((a, b) => a[0] - b[0])[0][1];
    return { kind, write: BRINGS[kind] };
  };
  const models = modelsOf(home, run).models.people;
  const people = [...have], next = (start) => Math.max(0, ...people.map((p) => (new RegExp(`^${start}(\\d+)`).exec(p.id) ?? [0, 0])[1]).map(Number)) + 1;
  const add = (id, open, least = 0, beside = []) => {
    const is = deal({ open, count, seen, chance, least, beside }), name = called();
    const age = 18 + Math.floor(chance() * 58), [usualMoves, wrong] = PATIENCE[is.temper], moves = usualMoves + (is.skill === 'low' ? 10 : 0);
    const says = AXES.filter((axis) => axis === 'knows' || is[axis] !== PLAIN[axis]).map((axis) => words.say(`cast.is.${axis}.${is[axis]}`));
    const person = { id, name, age, model: modelFor(models, id), is, persona: [name, age, ...says].join(', '), open: [...(HANDS[is.body] ?? []), '--moves', String(moves), '--wrong', String(wrong)], moves, wrong, acts: AXES.flatMap((axis) => KINDS[axis][is[axis]]), ...(isPlain(id) ? {} : { brings: brings() }) };
    people.push(person);
    learn(person);
    tell(person);
    return person;
  };
  if (want.backbone) {
    const flow = next('FLOW');
    for (let i = 0; i < want.backbone; i += 1) add(`FLOW${flow}-${LETTERS[i]}`, BACKBONE);
  }
  for (let i = 0; i < want.panels; i += 1) {
    const panel = next('P');
    const beside = [];
    SEATS.forEach((open, seat) => beside.push(add(`P${panel}-${LETTERS[seat]}`, open, LEAST, beside)));
  }
  for (let i = 0; i < want.alone; i += 1) add(`S${next('S')}`, ANY, LEAST);
  for (let i = 0; i < (want.work ?? 0); i += 1) {
    const who = add(`WORK${next('WORK')}`, { ...BACKBONE, reads: ['headings'], around: ['quiet'] });
    who.end = [...who.acts, ...END];
    who.acts = [...who.acts, ...WORK];
  }
  writeJson(fileOf(run), { says: 'Dealt by "audit.mjs cast". The names, the kinds and the acts stay as they are; the role, the job and the device are given by whoever plans.', people });
  return people;
}

export function castInWords(run, people) {
  if (!people.length) throw new Problem('nobody was dealt yet: audit.mjs cast RUN');
  // the same person on two cards: the period, and its end
  const cards = people.flatMap((p) => (p.end ? [p, { ...p, id: `${p.id}-END`, acts: p.end }] : [p]));
  return [
    `cast: ${fileOf(run)}`,
    ...cards.flatMap((p) => ['', `${p.id}  ${p.persona}`, ...(p.model ? [`  model: ${onLine(p.model)}`] : []), `  open with: ${p.open.join(' ')}`, ...p.acts.map((a) => `  - ${a}`), `  Patience for each job: ${p.moves} moves, ${p.wrong} wrong turns. After that this person gives up, and that is a good answer.`, ...(p.brings ? [`  ${p.brings.kind === 'lacking' ? 'What they do not have' : 'Not so, and they do not know it'} (${p.brings.kind}): ${p.brings.write}`] : [])]),
    '',
    'You give each a role, a device, a job in their own words and an end point. The lines with "-" go on the card word by word, under "How this person goes about it", and the line of the patience after the jobs. The first line is "persona" in audit.json.',
    'What is "not so" you make of the real data of this product and write among the things that this person knows, like all the others and with no sign: on the card nobody is told that it is wrong. In a group it goes into a small job of their own that comes after the shared one. In audit.json: "brought" of that scenario, and what came of it.',
    'Patience is for one job. A job that takes you more than 12 presses the shortest way gets more moves, the same for every seat of its panel; the wrong turns stay.',
    'Whoever comes of their own will (a customer, a guest, a visitor): one of those who come alone, S, gets one line more on the card. In work that somebody has to do it has no place:',
    `  - ${MAY_LEAVE}`,
    'FLOW: the record that goes from hand to hand. P: the same job for all three, each on a record of their own. S: each a job of their own. WORK: the work of a day or of a month, and its end. More people: --backbone N, --panels N, --alone N, --work N.',
  ].join('\n');
}
