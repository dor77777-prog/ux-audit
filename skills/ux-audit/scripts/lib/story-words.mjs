// `audit.mjs story`: the commands by which a story is written down and looked at, and what they say. The account itself stands in story.mjs, and what is concluded in story-judge.mjs.
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { Problem, slashes } from './base.mjs';
import { numbersIn } from './person/probe.mjs';
import { plainlySecret } from './secrets.mjs';
import { TURNS, askedNow, cents, has, sameName, stateOf } from './story.mjs';
import { judge, lineInWords } from './story-judge.mjs';
import { addTo, readStory, storiesOf } from './story-keep.mjs';

const LINE = /^[\p{L}\p{N}][\p{L}\p{N}-]{0,31}$/u, ANSWERS = ['yes', 'no', 'other'], LAST_DAY = 3660;
const one = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

function text(value, name) {
  const said = String(value ?? '').replace(/\s+/g, ' ').trim();
  if (plainlySecret(said)) throw new Problem(`${name}: this looks like a password or a key, and none goes into a story`);
  return said;
}
const roles = (value) => (value === undefined ? undefined : text(value, '--knows').split(',').map((r) => r.trim()).filter(Boolean));
function amountOf(value, name) {
  const found = numbersIn(value)?.[0];
  if (found === undefined || found < 0) throw new Problem(`${name}: one number, 120 or 99.50`);
  return cents(found);
}

/** The day that was said, which never goes back. */
function dayOf(options, state) {
  if (options.day === undefined) return state.day;
  const day = Number(options.day);
  if (!/^\d+$/.test(options.day) || day < 1 || day > LAST_DAY) throw new Problem(`--day: which day of the story it is, a whole number from 1 to ${LAST_DAY}`);
  if (state.acts.length && day < state.day) throw new Problem(`--day ${day}: the story is at day ${state.day} already, and its days go forward`);
  return day;
}

/** What happened, and when. Without words of its own it belongs to the last thing that did. */
function momentOf(options, state) {
  const day = dayOf(options, state), did = text(options.after, '--after');
  if (!did && (!state.acts.length || day !== state.day)) throw new Problem(`what happened on day ${day}? --after "the order was opened"`);
  return { day, ...(did ? { did } : {}), ...(options.by ? { by: text(options.by, '--by') } : {}) };
}
/** Adds one thing that is told from what stands there now, and says how the story stands after it. */
const change = (run, id, make) => addTo(run, id, (story) => (story ? make(stateOf(story), story) : null));

const PLACES = 'where it is seen, or should not be seen any more: audit.mjs story places';
/** A path may stand beside a path, and a place may be words: "/orders, the messages to the customer". */
const listOf = (value) => String(value).split(/\s*,\s+|\s*,(?=\/)/).map((x) => x.trim()).filter(Boolean);

/** Every number that stands in some words. */
const numbersOf = (words) => (String(words ?? '').match(/[-−]?\d[\d.,'’]*/g) ?? []).map((word) => numbersIn(word)).filter(Boolean);
const totalOf = (line, state) => cents([...state.lines.values()].filter((l) => l.open && l.amount !== undefined && sameName(l.who, line.who) && sameName(l.to, line.to)).reduce((sum, l) => sum + l.amount, 0));

/** "4 yes "the words" 5,6 no amount=90" as [{n, is, words, amount, rows}]. */
function answersOf(words) {
  const out = [], isNumber = (w) => /^\d+(?:\s*[-,]\s*\d+)*$/.test(w ?? ''), form = '4 yes "the exact words" 5,6 no';
  for (let i = 0; i < words.length;) {
    if (!isNumber(words[i])) throw new Problem(`"${words[i]}": the number of a question comes first: ${form}`);
    const ns = words[i].split(',').flatMap((part) => { const [from, to = from] = part.split('-').map(Number); return Array.from({ length: Math.min(200, to - from + 1) }, (_, k) => from + k); });
    const is = words[i + 1];
    if (!ANSWERS.includes(is)) throw new Problem(`${words[i]}: one of ${ANSWERS.join(', ')}, and after yes and other the exact words that stand there: ${form}`);
    i += 2;
    const said = { is };
    while (i < words.length && !(isNumber(words[i]) && ANSWERS.includes(words[i + 1]))) {
      const [, name, value] = /^(amount|rows)=(.*)$/.exec(words[i]) ?? [];
      if (name) said[name] = value.trim() === 'none' ? null : amountOf(value.replace(/^[-−]/, ''), `${name}=`); else said.words = [said.words, text(words[i], 'the words')].filter(Boolean).join(' ');
      i += 1;
    }
    for (const n of ns) out.push({ n, ...said });
  }
  return out;
}

/** An answer as it may be kept, or what is missing in it. */
function weighed(answer, q, state) {
  const { n, is, words } = answer, line = q.ask === 'open' && state.lines.get(q.lines[0]), says = `${n}: `;
  if (is !== 'no' && !words) throw new Problem(`${says}"${is}" comes with the exact words that stand there: ${n} ${is} "…"`);
  if (['where', 'list'].includes(q.ask) && is === 'yes') throw new Problem(`${says}name it, and then look there: ${PLACES} ${state.id} "/…" --as ${JSON.stringify(q.as ?? 'office')}. "no" says that there is none`);
  if (q.ask === 'sum') {
    if (is === 'other') return answer;
    if (typeof answer.amount !== 'number' || typeof answer.rows !== 'number') throw new Problem(`${says}both sides of the total: ${n} yes|no "the words" amount=<what it says> rows=<what its rows make when they are added up>`);
    if ((answer.amount === answer.rows) !== (is === 'yes')) throw new Problem(`${says}"${is}", and the total says ${answer.amount} where its rows make ${answer.rows}. Which is it?`);
    return answer;
  }
  if (line && line.amount !== undefined && is !== 'no' && answer.amount === undefined) {
    const there = numbersOf(words), right = [line.amount, totalOf(line, state)];
    if (there.some((ways) => ways.some((v) => right.includes(cents(Math.abs(v)))))) return { ...answer, amount: line.amount };
    if (there.length) throw new Problem(`${says}by the account it is ${line.amount}, and these words say ${there.map((ways) => ways[0]).join(', ')}. The amount that stands there: ${n} ${is} "…" amount=${there[0][0]}. No amount at all (the number of an order, a day): amount=none`);
  }
  return answer;
}

function pictureOf(run, shot) {
  if (shot === undefined) return undefined;
  const at = path.resolve(run, shot), file = slashes(path.relative(run, at));
  if (!/^shots\/[^/]+\.(png|jpe?g|webp)$/i.test(file)) throw new Problem(`--shot ${shot}: a picture in the shots/ of this run, shots/S1-day3-payments.png`);
  if (!existsSync(at) || !statSync(at).isFile()) throw new Problem(`--shot ${file}: no such picture in ${run}`);
  return file;
}

export const STORY = {
  open(run, [id], options) {
    const record = text(options.record, '--record'), turn = options.turn;
    if (!record) throw new Problem('--record: which record it is, in words of a person: "order 1042"');
    if (!TURNS.includes(turn)) throw new Problem(`--turn: one of ${TURNS.join(', ')}`);
    addTo(run, id, { kind: 'open', day: 1, record, turn, ...(options.says ? { says: text(options.says, '--says') } : {}) });
    return `${id}: ${record}, ${turn}. Next: what is owed from its first day on (story owes ${id} …), and ${PLACES} ${id} "/orders, /payments" --as office`;
  },
  did(run, [id, words], options) {
    const story = change(run, id, (state) => ({ kind: 'did', ...momentOf({ ...options, after: words }, state), ...(options.knows ? { knows: roles(options.knows) } : {}) }));
    return stands(story);
  },
  owes(run, [id, line], options) {
    if (!LINE.test(line ?? '')) throw new Problem(`"${line ?? ''}": what is owed has a short name, letters, digits and "-": deposit`);
    const story = change(run, id, (state) => {
      const old = state.lines.get(line), given = {};
      for (const k of ['who', 'to', 'what']) if (options[k] !== undefined) given[k] = text(options[k], `--${k}`);
      if (options.amount !== undefined) given.amount = amountOf(options.amount, '--amount');
      if (options.knows !== undefined) given.knows = roles(options.knows);
      for (const [k, why] of [['who', 'who has to do it'], ['what', 'what it is, in words of a person: "give the deposit back"']]) if (!old && !given[k]) throw new Problem(`${line} needs --${k}: ${why}`);
      return { kind: 'owes', ...momentOf(options, state), line, ...given };
    });
    return stands(story);
  },
  done(run, [id, line], options) {
    let left = '';
    const story = change(run, id, (state) => {
      const known = state.lines.get(line), open = [...state.lines.values()].filter((l) => l.open).map((l) => l.name);
      if (!known) throw new Problem(`${line}: nothing of this name is owed in ${id}. Open there: ${open.join(', ') || 'nothing'}`);
      if (!known.open) throw new Problem(`${line} is settled since day ${state.acts[known.settled].day}. When it came once more, somebody owes something else now: story owes ${id} …`);
      const amount = options.amount === undefined ? undefined : amountOf(options.amount, '--amount');
      if (amount !== undefined && known.amount === undefined) throw new Problem(`${line} has no amount in the account: story owes ${id} ${line} --amount …`);
      if (amount > known.amount) {
        const more = cents(amount - known.amount);
        throw new Problem(`${amount} is ${more} more than the ${known.amount} that was owed. First: story done ${id} ${line} --amount ${known.amount} …, and then who owes the rest now: story owes ${id} ${line}-back --who ${JSON.stringify(known.to ?? '…')} --to ${JSON.stringify(known.who)} --amount ${more} --what "…"`);
      }
      if (amount < known.amount) left = `${line}: ${cents(known.amount - amount)} of ${known.amount} is still owed\n`;
      return { kind: 'done', ...momentOf(options, state), line, ...(amount === undefined ? {} : { amount }), ...(options.knows ? { knows: roles(options.knows) } : {}) };
    });
    return left + stands(story);
  },
  places(run, [id, places], options) {
    const as = text(options.as, '--as'), list = listOf(text(places, 'the places'));
    if (!as) throw new Problem('--as: which role looks there');
    if (!list.length) throw new Problem(`which places: ${PLACES} ${id} "/orders, /payments" --as ${JSON.stringify(as)}`);
    const story = change(run, id, () => ({ kind: 'places', as, places: list, ...(options.own ? { own: true } : {}), ...(options.sum ? { sum: text(options.sum, '--sum') } : {}) }));
    const { places: all } = stateOf(story), who = all.map((p) => p.as).filter((r, i, list) => list.findIndex((x) => sameName(x, r)) === i);
    return `${id} is looked at in ${one(all.length, 'place')}: ${who.map((r) => `${all.filter((p) => sameName(p.as, r)).map((p) => `${p.at}${p.own ? ' (its own page)' : ''}`).join(', ')}, as ${r}`).join('; ')}${all.some((p) => p.own) ? '' : `. Its own page is not among them: story places ${id} "/orders/1042" --as … --own`}`;
  },
  ask(run, [id]) {
    const story = change(run, id, (state, whole) => {
      if (!state.places.length) throw new Problem(`name first ${PLACES} ${id} "/orders, /payments" --as office, and the record's own page with --own`);
      let n = Math.max(0, ...whole.events.flatMap((e) => (e.kind === 'ask' ? e.questions.map((q) => q.n) : [])));
      const questions = askedNow(state).filter((q) => !q.n).map(({ after, day, ...q }) => ({ n: n += 1, ...q }));
      return questions.length ? { kind: 'ask', day: state.day, questions } : null;
    });
    return askInWords(judge(story));
  },
  saw(run, [id, ...words], options = {}) {
    const answers = answersOf(words), shot = pictureOf(run, options.shot);
    if (!answers.length) throw new Problem('which question, and what stands there: 4 yes "the exact words" 5,6 no');
    const story = change(run, id, (state, whole) => {
      const now = askedNow(state);
      return answers.map((answer) => {
        const q = now.find((x) => x.n === answer.n);
        if (q) return { kind: 'saw', ...weighed(answer, q, state), ...(shot ? { shot } : {}) };
        const once = whole.events.find((e) => e.kind === 'ask' && e.questions.some((x) => x.n === answer.n));
        throw new Problem(once ? `${answer.n} was asked on day ${once.day}, and something happened or was written since. What stands now has numbers of its own: audit.mjs story ask ${id}` : `${answer.n}: no such question. audit.mjs story ask ${id} prints them`);
      });
    });
    const is = judge(story), open = is.now.filter((q) => !q.said), fresh = is.notes.filter((x) => x.acts.includes(is.state.acts.length - 1));
    return open.length ? `${one(open.length, 'question')} left after day ${is.state.day}: ${open.map((q) => q.n).join(', ')}` : [`everything that was asked after day ${is.state.day} is answered.`, ...(fresh.length ? fresh.map((x) => noteInWords(id, x)) : ['It is as the account says.'])].join('\n');
  },
  show(run, [id]) {
    if (id === undefined) return allInWords(run);
    const story = readStory(run, id);
    if (!story) throw new Problem(`${id}: no such story in this run. There are: ${storiesOf(run).stories.map((s) => s.id).join(', ') || 'none'}`);
    return accountInWords(judge(story));
  },
};

const noteInWords = (id, note) => `  story-${id}:${note.n}  ${note.kind}: ${note.says}`;
/** After each thing that is written: the day, and what is open. */
function stands(story) {
  const state = stateOf(story), open = [...state.lines.values()].filter((l) => l.open);
  return `${story.id}, day ${state.day}. ${open.length ? `Open: ${open.map((l) => `${l.name} ${lineInWords(l)}`).join('; ')}` : 'Nothing is open'}`;
}

const called = (l) => l.what || l.name;
const ASKED = {
  open: () => 'does it stand here that it is still to be done?',
  waits: (q) => `does anything here still say that ${q.lines.length > 1 ? 'one of them' : 'it'} waits, or offer to do it?`,
  heard: (q, s) => `is it told here that this happened: "${s.acts[q.act].did}" (day ${s.acts[q.act].day})?`,
  over: () => 'does the record say of itself that it is over (closed, paid, done, cancelled)?',
  sum: (q) => `the total "${q.sum}": yes when its rows make what it says, no when not. Both numbers: amount=<what it says> rows=<what they make>`,
  where: (q, s) => `where would ${q.as} see ${q.act === undefined ? q.lines.join(' and ') : `that this happened: "${s.acts[q.act].did}"`}? Name it (story places ${s.id} "…" --as ${JSON.stringify(q.as)}; a message counts too), or "no": there is no such place`,
  list: (q, s) => `on which list would ${q.lines.join(' and ')} stand? Name it (story places ${s.id} "…" --as …), or "no": there is none`,
};
/** One page: what is open stands in one line, each with its own number, because it is one look at one place. */
function inLines(qs, state, wide) {
  const at = qs.findIndex((q) => q.ask === 'open'), open = qs.filter((q) => q.ask === 'open'), num = (q) => String(q.n).padStart(wide);
  return qs.flatMap((q, i) => {
    if (q.ask === 'open') return i === at ? [`  ${num(q)} ${open.map((x, k) => `${k ? `${x.n} ` : ''}${x.lines[0]}`).join(', ')}: ${ASKED.open()}`] : [];
    return [`  ${num(q)} ${q.ask === 'waits' ? `${q.lines.join(', ')}: ` : ''}${ASKED[q.ask](q, state)}`];
  });
}
function askInWords({ id, record, state, now }) {
  const pages = new Map(), left = now.filter((q) => !q.said), about = new Set(left.flatMap((q) => q.lines ?? [])), lines = [...state.lines.values()].filter((l) => about.has(l.name));
  for (const q of left) { const at = q.at ? `${q.at}, as ${q.as}${state.places.find((p) => p.own && sameName(p.at, q.at) && sameName(p.as, q.as)) ? ' (its own page)' : ''}` : 'anywhere'; pages.set(at, [...(pages.get(at) ?? []), q]); }
  if (!left.length) return `${id}: nothing is left to look at after day ${state.day}${now.length ? `: all ${now.length} are answered` : ''}. What comes of it: audit.mjs story ${id}`;
  const wide = String(left[left.length - 1].n).length, did = state.acts[state.acts.length - 1]?.did;
  return [`${id}, ${record}, after day ${state.day}${did ? ` ("${did}")` : ''}: ${one(left.length, 'question')} on ${one(pages.size, 'page')}. Open each once, answer all of it in one command, and keep its picture.`,
    ...lines.map((l) => (l.open ? `  open     ${l.name}: ${lineInWords(l)}` : `  settled  ${l.name}: "${called(l)}"`)),
    ...[...pages].flatMap(([at, qs]) => ['', at, ...inLines(qs, state, wide)]), '',
    `audit.mjs story saw ${id} ${left[0].n} yes "the exact words that stand there" ${left[1] ? `${left[1].n} no ` : ''}--shot shots/${id}-day${state.day}-1.png`,
    '"no": nothing here says it; that a thing was done does not say that it waits. "other": something stands there that is neither, in its words. 4-7 or 4,6 answers several alike.'].join('\n');
}

const HOW = { owes: '+', changed: '~', part: '~', done: '-' };
function accountInWords({ id, record, turn, says, state, notes, missed, open, answered }) {
  const out = [`${id}  ${record} · ${turn}${says ? ` · ${says}` : ''}`];
  for (const act of state.acts) {
    out.push(`day ${act.day}  ${act.did || 'it began'}${act.by ? ` (${act.by})` : ''}${act.knows.length ? `, and ${act.knows.join(', ')} should hear of it` : ''}`);
    for (const m of act.moved) { const l = act.lines.get(m.line); out.push(`       ${HOW[m.how]} ${m.line}: ${m.how === 'done' ? `settled, ${lineInWords(l)}` : m.how === 'part' ? `${m.amount} of it came, and this is left: ${lineInWords(l)}` : lineInWords(l)}`); }
  }
  out.push(open.length ? `open at its end: ${open.map((l) => `${l.name}, ${lineInWords(l)}`).join('; ')}` : 'nothing is open at its end', `${one(answered, 'answer')}, ${one(notes.length, 'note')}${notes.length ? ', each a line of "audit.mjs claims":' : ''}`, ...notes.map((x) => noteInWords(id, x)));
  if (missed.length) out.push(`not looked at, so nothing is said of it: ${missed.length}`, ...missed.map((q) => `  day ${q.day}${q.n ? `, ${q.n}` : ''}: ${q.at ? `${q.at}, as ${q.as}: ` : ''}${q.asked}`));
  return out.join('\n');
}

function allInWords(run) {
  const { stories, broken } = storiesOf(run), told = broken.map((file) => `${file} cannot be read: it is no whole story`), played = stories.filter((s) => s.events[0].by !== 'walk'), walked = stories.length - played.length;
  if (!stories.length) return [...told, 'no story was opened in this run. One begins with: audit.mjs story open S1 --record "order 1042" --turn ordinary'].join('\n');
  return [...told, ...played.map((story) => { const x = judge(story); return `${x.id}  ${x.record} · ${x.turn} · ${one(x.days.length, 'day')} written, the last is ${x.state.day} · open at its end: ${x.open.map((l) => l.name).join(', ') || 'nothing'} · ${one(x.notes.length, 'note')} · not looked at: ${x.missed.length}`; }),
    ...(walked ? [`${one(walked, 'more was', 'more were')} walked by the tool`] : [])].join('\n');
}

/** The commands for the one table of audit.mjs. `runOf` gives the folder of the run that was named, or of the one that is open. */
export function storyCommands(runOf) {
  const act = (name) => (a) => STORY[name](runOf(a), a.words, a.options);
  const ID = { name: 'ID' }, run = { value: 'RUN', says: 'the run; without it, the one that is open' };
  const day = { value: '3', says: 'the day of the story on which it was; without it, the day of the last thing' }, by = { value: '"office"', says: 'the role that did it' };
  const after = { value: '"cancelled the order"', says: 'what happened, in words of a person; without it, the last thing that did' }, knows = (what) => ({ value: '"office, customer"', says: what });
  return {
    story: {
      says: 'the account of a story: one record over several days and roles, what is owed in it, by whom, and who should know. With ID: the account, what comes of it and what was not looked at. Without: every story of the run',
      words: [{ name: 'ID', optional: true }], options: { run },
      more: ['The tool keeps the account, and concludes by itself out of the answers: open and on nobody\'s list (nobody), settled and still said to wait (waits), another amount (amount), over while something is open (closed), somebody who should know and does not (untold).', 'Each is a line of "claims" (story-S1:3). What was not looked at is told, and never as right.'],
      act: act('show'),
    },
    'story open': {
      says: 'begin a story', words: [ID],
      options: { record: { value: '"order 1042"', must: true, says: 'which record it is, in words of a person' }, turn: { value: TURNS.join('|'), must: true, says: 'an ordinary life, or its one bad turn' }, says: { value: '"…"', says: 'the story in one line' }, run },
      more: ['All words of a story are written in the language of the report: its page shows them.'], act: act('open'),
    },
    'story did': { says: 'something happened that leaves nothing owed and settles nothing: a day that went by, a visit, an answer', words: [ID, { name: '"what happened"' }], options: { day, by, knows: knows('who should hear of it'), run }, act: act('did') },
    'story owes': {
      says: 'something is owed from here on: money, work, an answer, a word to somebody. The same name again changes what is open', words: [ID, { name: 'NAME' }],
      options: { who: { value: '"office"', says: 'who has to do it' }, to: { value: '"customer"', says: 'to whom' }, what: { value: '"give the deposit back"', says: 'what it is, in words of a person' }, amount: { value: '120', says: 'how much, when it is money or a number of things' }, knows: knows('who should know that it is open, beside whoever has to do it'), day, after, by, run },
      act: act('owes'),
    },
    'story done': { says: 'it is settled, or a part of it', words: [ID, { name: 'NAME' }], options: { amount: { value: '80', says: 'only so much of it came: the rest stays open' }, knows: knows('who should hear that it is settled'), day, after, by, run }, act: act('done') },
    'story places': {
      says: 'where the story is looked at: the lists, pages and messages in which it should be seen, or should not be seen any more', words: [ID, { name: '"/orders, /payments"' }],
      options: { as: { value: '"office"', must: true, says: 'which role looks there' }, own: { says: 'this is the page of the record itself, and no list' }, sum: { value: '"To pay back"', says: 'the words beside a total that stands there: both its sides are asked' }, run },
      act: act('places'),
    },
    'story ask': { says: 'what is to be looked at now, page by page, each question with its number. Asked after what matters in the story, and at its end', words: [ID], options: { run }, act: act('ask') },
    'story saw': {
      says: 'the answers of one page: 4 yes "the exact words" 5,6 no', words: [ID, { name: 'N yes|no|other "the exact words"', many: true }],
      options: { shot: { value: 'shots/…', says: 'the picture of this page' }, run },
      more: ['After the words, where the amount that stands there is not the one of the account: amount=90, or amount=none when that number is something else.'], act: act('saw'),
    },
  };
}
