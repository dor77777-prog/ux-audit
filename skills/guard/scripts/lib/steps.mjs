// The round after each update: its steps are written once, by hand. Here they are looked over, made into ways that can be walked, and what came of them is held against the round before.
import { isObject } from '../../../ux-audit/scripts/lib/base.mjs';
import { DEVICES } from '../../../ux-audit/scripts/lib/person/args.mjs';
import { holdsSecret, plainlySecret } from '../../../ux-audit/scripts/lib/secrets.mjs';
import { PASSWORD } from '../../../ux-audit/scripts/lib/ways.mjs';

export const SAMPLE = {
  address: 'https://trial.example.com', device: 'phone', mark: 'round {n}',
  people: { reception: { path: '/calls', state: 'reception.json', in: 'My calls' }, manager: { path: '/calls/all', state: 'manager.json', in: 'All calls' } },
  steps: [
    { name: 'open a call', by: 'reception', do: [{ press: 'New call' }, { into: 'Title', type: '{mark} a leak in the kitchen' }, { press: 'Open' }], see: '{mark}' },
    { name: 'write a price', by: 'reception', do: [{ press: '{mark}' }, { into: 'Price', type: '120' }, { press: 'Save' }, { reload: true }], see: '120' },
    { name: 'approve', by: 'manager', do: [{ press: 'Approve', beside: '{mark}' }], see: 'Approved' },
    { name: 'add a picture', by: 'reception', do: [{ press: '{mark}' }, { press: 'Add a picture' }, { choose: 'leak.png' }], see: 'leak.png' },
  ],
  end: [{ name: 'close', by: 'manager', do: [{ press: 'Close', beside: '{mark}' }, { answer: 'ok' }], gone: '{mark}' }],
};

/** What a person does, and what may stand beside each. `into` is a field by the word at it, `beside` what stands in the same row. */
const ACTS = { press: ['beside', 'twice'], sign: [], type: ['into', 'beside'], choose: ['into', 'beside'], secret: ['into', 'beside', 'pad'], key: ['times'], answer: ['text'], wait: [], scroll: [], reload: [], back: [] };
const verbOf = (act) => Object.keys(ACTS).find((verb) => isObject(act) && act[verb] !== undefined);
const isText = (v) => typeof v === 'string' && v.trim() !== '';
const list = (v) => (Array.isArray(v) ? v : []);
/** The password that the tool made up for one of the check, by the name of whose it is. It is known only inside a business that stays open. */
export const isMade = (secret) => /^made:[a-z][a-z0-9-]*$/.test(secret ?? '');

function problemsOfAct(act, where) {
  const verb = verbOf(act), names = isObject(act) ? Object.keys(act) : [];
  if (!verb) return [`${where}: "${names.join('", "') || act}" is no act. There are: ${Object.keys(ACTS).join(', ')}`];
  const other = names.filter((n) => n !== verb && !ACTS[verb].includes(n)), out = [];
  if (other.length) out.push(`${where}: "${other.join('", "')}" does not go with "${verb}"${ACTS[verb].length ? ` (only ${ACTS[verb].join(', ')})` : ''}`);
  if (['press', 'sign', 'type', 'choose', 'secret', 'key'].includes(verb) && !isText(act[verb])) out.push(`${where}: "${verb}" needs words`);
  if (act.pad !== undefined && (act.pad !== true || act.into !== undefined || act.beside !== undefined)) { if (verb === 'secret') out.push(`${where}: a code on a pad of buttons is {"secret": "NAME", "pad": true}, with no "into" and no "beside"`); }
  if (['type', 'secret'].includes(verb) && !act.pad && !isText(act.into)) out.push(`${where}: "${verb}" needs "into", the word at the field`);
  if (verb === 'answer' && !['ok', 'cancel'].includes(act.answer)) out.push(`${where}: "answer" is ok or cancel`);
  if (verb === 'secret' && !/^[A-Za-z_]\w*$/.test(act.secret) && !isMade(act.secret)) out.push(`${where}: "secret" is the name of a variable, and never the word itself`);
  if (verb === 'type' && isText(act.type) && (PASSWORD.test(act.into ?? '') || plainlySecret(act.type) || holdsSecret(act.type))) out.push(`${where}: this looks like a password or a key. It is not written here: {"into": "…", "secret": "NAME_OF_A_VARIABLE"}`);
  return out;
}

/** Everything that is not right in a round, in words for whoever writes it. */
export function problemsOf(round) {
  if (!isObject(round)) return ['the round is one object, as in the sample'];
  const { people, steps, end, mark } = round, out = [], names = new Set();
  for (const text of [round.address, ...list(round.also)]) { let fine = false; try { fine = /^https?:$/.test(new URL(text).protocol); } catch { /* said below */ } if (!fine) out.push(`"address": ${text ?? 'none'} is not an address`); }
  if (round.gate !== undefined && !/^[A-Za-z_]\w*$/.test(round.gate)) out.push('"gate" is the name of a variable that holds "name:password" for a site behind the password window of the browser, and never the password itself');
  if (round.device !== undefined && !DEVICES[round.device]) out.push(`"device": one of ${Object.keys(DEVICES).join(', ')}`);
  if (!isText(mark) || !mark.includes('{n}') || (mark.match(/\p{L}/gu) ?? []).length < 4) out.push('"mark": a word and {n}, such as "round {n}": by it the round finds its own among everything that stands there');
  if (!isObject(people) || !Object.keys(people).length) out.push('"people": who plays, at least one');
  if (round.business !== undefined && !isText(round.business)) out.push('"business": the name of the business of the check in which the round is played, as audit.mjs space says it');
  if (round.business === undefined) for (const [who, person] of Object.entries(isObject(people) ? people : {})) for (const act of list(person?.come)) if (isMade(act?.secret)) out.push(`${who}: "${act.secret}" is a password that was made up in a business of the check, and is known only there: name the business in "business"`);
  for (const [who, person] of Object.entries(isObject(people) ? people : {})) {
    if (!isText(person?.in)) out.push(`${who}: "in" is missing, the words that show that they are in`);
    if (person?.path !== undefined && !/^\//.test(person.path)) out.push(`${who}: "path" begins with /`);
    for (const act of list(person?.come)) out.push(...problemsOfAct(act, who));
  }
  for (const [part, rows] of [['steps', steps], ['end', end]]) {
    if (!list(rows).length) out.push(part === 'end' ? '"end" is missing: how the round closes or cancels what it opened. It is played also when a step before it did not go through' : '"steps" is missing');
    for (const step of list(rows)) {
      const name = isText(step?.name) ? step.name : `a step of "${part}"`;
      if (!isText(step?.name)) out.push(`${name} has no "name"`);
      if (names.has(name)) out.push(`${name}: stands there twice, and each step needs a name of its own`);
      names.add(name);
      if (isObject(people) && !people[step?.by]) out.push(`${name}: "by" is one of ${Object.keys(people).join(', ')}, and not ${step?.by ?? 'left out'}`);
      if (!list(step?.do).length) out.push(`${name}: "do" is missing`);
      for (const act of list(step?.do)) out.push(...problemsOfAct(act, name));
      if (isText(step?.see) === isText(step?.gone)) out.push(`${name}: one of "see" (words that stand there only when it went through) and "gone" (words that do not stand there any more)`);
    }
  }
  if (list(steps).length && !list(steps).some((s) => list(s?.do).some((a) => isText(a?.type) && a.type.includes('{mark}')))) out.push('no step types {mark}: what the round opens has to carry it, or it is not found again among everything that stands there');
  return out;
}

export const markOf = (round, n) => round.mark.replaceAll('{n}', String(n));

/** The steps as ways: one for each turn that a person takes, and what closes at the end by itself. `of` is the step that an act belongs to, and -1 is coming in. */
export function waysOf(round, { n, files }) {
  const mark = markOf(round, n), fill = (text) => String(text).replaceAll('{mark}', mark);
  const marks = { own: mark, any: round.mark.replace(/[.*+?^$()|[\]\\]/g, '\\$&').split('{n}').join('(\\d+)') };
  const thing = (kind, words, beside) => ({ act: 'press', target: { kind, words: fill(words), mark: marks, ...(beside ? { within: fill(beside) } : {}) } });
  const actsOf = (act) => {
    const verb = verbOf(act), field = act.into ? [thing('field', act.into, act.beside)] : [];
    if (verb === 'press') return [{ ...thing('any', act.press, act.beside), ...(act.twice ? { twice: true } : {}) }];
    if (verb === 'sign') return [{ act: 'sign', words: fill(act.sign) }];
    if (verb === 'type') return [...field, { act: 'type', text: fill(act.type), over: true }];
    if (verb === 'secret') return [...field, { act: 'fill-secret', from: act.secret, ...(act.pad ? { pad: true } : {}) }];
    if (verb === 'choose') return [...field, { act: 'choose', what: fill(act.choose) }];
    if (verb === 'key') return [{ act: 'key', key: act.key, ...(act.times ? { times: act.times } : {}) }];
    if (verb === 'answer') return [{ act: 'answer', way: act.answer, ...(act.text === undefined ? {} : { text: fill(act.text) }) }];
    return [{ act: verb, ...(verb === 'wait' ? { seconds: act.wait } : verb === 'scroll' ? { way: act.scroll } : {}) }];
  };
  const origin = new URL(round.address).origin, origins = [origin, ...(round.also ?? []).map((a) => new URL(a).origin)], ways = [];
  for (const [end, rows] of [[false, round.steps], [true, round.end]]) rows.forEach((step, k) => {
    let way = ways.at(-1);
    if (!way || way.end !== end || way.who !== step.by) {
      const person = round.people[step.by];
      way = { id: `r${ways.length + 1}${/^[a-z0-9-]{1,20}$/.test(step.by) ? `-${step.by}` : ''}`, who: step.by, end, mark, steps: [
        { act: 'open', path: person.path ?? '/', origin, origins, device: round.device ?? 'phone', signedIn: !!person.state, ...(files ? { files } : {}), ...(round.gate ? { gate: round.gate } : {}), of: -1 },
        ...(person.come ?? []).flatMap(actsOf).map((s) => ({ ...s, of: -1 })), { act: 'see', words: fill(person.in), of: -1 },
      ] };
      ways.push(way);
    }
    way.steps.push(...[...step.do.flatMap(actsOf), { act: 'see', words: fill(step.see ?? step.gone), ...(step.gone ? { gone: true } : {}), ...(step.beside ? { within: fill(step.beside) } : {}), ...(['press', 'sign', 'key', 'choose'].includes(verbOf(step.do.at(-1))) || step.do.at(-1).pad ? { timed: true } : {}) }].map((s) => ({ ...s, of: k })));
  });
  return ways;
}

/**
 * The way of somebody who came in before, in this round: the state of that time lets them in, and nobody signs in once more. They begin where they stood when they were in (`stood`, an address):
 * many products show the form of signing in also to whoever is in already.
 */
export function cameBy(way, stood) {
  const at = stood && new URL(stood);
  return { ...way, steps: way.steps.filter((s) => s.of >= 0 || ['open', 'see'].includes(s.act)).map((s) => (s.act === 'open' ? { ...s, signedIn: true, ...(at && s.origins.includes(at.origin) ? { origin: at.origin, path: `${at.pathname}${at.search}${at.hash}` } : {}) } : s)) };
}

/** Was anything typed that carries the mark? Then something of this round may stand there. */
export const openedBy = (ways, walks) => ways.some((w) => w.steps.some((s, i) => s.of >= 0 && s.act === 'type' && s.text.includes(w.mark) && walks.get(w.id)?.steps[i]));

/** The step of something that was asked for at `at`: the one of the last act before it that could send. `sends` are those acts in their order: { t, of }. */
export const stepOf = (sends, at, now) => (at === undefined ? now : sends.findLast((s) => s.t <= at)?.of ?? now);

/* what stopped by the hold, or by the place that asked to slow down, is no fault of the product */
const HELD = ['held', 'slow'];
/** What became of each step. `walks` holds the ways that were walked, by their names; one that is not there was not begun. */
export function answersOf(round, ways, walks) {
  const stopOf = (way) => { const walk = walks.get(way.id); return walk?.stopped ? { ...walk.stopped, of: way.steps[walk.stopped.step].of } : null; };
  const rowsOf = (end) => (end ? round.end : round.steps).map((step, k) => {
    const way = ways.find((w) => w.end === end && w.steps.some((s) => s.of === k)), walk = walks.get(way.id), stop = stopOf(way);
    /* what was held after its step was passed stops that step alone: those that went through after it are what they are */
    if (!walk || (stop && stop.of < k && !(stop.late && walk.steps[way.steps.findLastIndex((s) => s.of === k)]))) return { name: step.name, is: 'unreached' };
    const did = walk.steps.filter((s, i) => s && way.steps[i].of === k), errors = [...new Set(did.flatMap((s) => s.errors ?? []))], screens = Math.max(0, ...did.map((s) => s.screens ?? 0)), ms = did.at(-1)?.ms;
    const files = [...new Set(did.flatMap((s) => s.gave ?? []))].sort();
    const more = { ...(files.length ? { files } : {}), ...(errors.length ? { errors } : {}), ...(screens ? { screens } : {}) };
    const refused = walk.refused?.[k];
    if (stop?.of === k) return { name: step.name, is: stop.kind === 'leak' ? 'leak' : HELD.includes(stop.kind) ? 'held' : 'failed', stop: { kind: stop.kind, words: stop.words, ...(stop.why ? { why: stop.why } : {}), ...(stop.rows ? { rows: stop.rows } : {}) }, ...more };
    // words that stood there before the step prove nothing of it: in a full business that is the most common slip of whoever writes a round
    // and words that came up prove nothing of a saving that the server refused
    if (refused || did.at(-1)?.early) return { name: step.name, is: 'unproven', ...(refused ? { refused } : {}), ...more };
    return { name: step.name, is: 'passed', ...(ms === undefined ? {} : { ms }), ...more };
  });
  const steps = rowsOf(false), end = rowsOf(true), shut = ways.map((w) => ({ who: w.who, stop: stopOf(w) })).find(({ stop }) => stop?.of === -1);
  const unproven = [...steps, ...end].some((s) => s.is === 'unproven');
  const fell = steps.some((s) => s.is === 'failed') || (steps.every((s) => ['passed', 'unproven'].includes(s.is)) && end.some((s) => s.is === 'failed'));
  const [leak, held] = ['leak', 'held'].map((is) => [...steps, ...end].some((s) => s.is === is)), out = leak || shut?.stop.kind === 'leak' ? 'leak' : fell ? 'failed' : held ? 'held' : shut ? 'unplayed' : unproven ? 'unproven' : 'passed';
  return {
    out, ...(out === 'unplayed' ? { why: { who: shut.who, kind: shut.stop.kind, words: shut.stop.words, ...(shut.stop.why ? { why: shut.stop.why } : {}) } } : {}),
    steps, end, open: openedBy(ways, walks) && end.some((s) => !['passed', 'unproven'].includes(s.is)),
  };
}

/** Against the round before, the last that was played. Slower is what took twice as long as in any of the last five, and two seconds more: one busy moment is no news. */
export function compare(now, earlier) {
  const played = earlier.filter((r) => ['passed', 'failed'].includes(r.out) && !r.again).slice(-5), last = played.at(-1);
  if (!last) return null;
  const rows = (r) => [...r.steps, ...r.end], was = (name, r = last) => rows(r).find((s) => s.name === name), pairs = rows(now).map((s) => ({ ...s, was: was(s.name) })).filter((s) => s.was);
  const named = (is, before) => pairs.filter((s) => s.is === is && s.was.is === before).map((s) => s.name), passed = pairs.filter((s) => s.is === 'passed');
  /* a file that a step gave is looked for by its kind: its bytes are another each time */
  const nofile = passed.flatMap((s) => (s.was.is === 'passed' ? (s.was.files ?? []).filter((kind) => !(s.files ?? []).includes(kind)).map((kind) => ({ name: s.name, kind })) : []));
  return {
    ...(nofile.length ? { nofile } : {}), of: last.n, broke: named('failed', 'passed'), still: named('failed', 'failed'), mended: named('passed', 'failed'),
    slower: passed.flatMap((s) => { const most = Math.max(...played.map((r) => was(s.name, r)?.ms ?? -1)); return most >= 0 && s.ms >= 2 * most && s.ms - most >= 2000 ? [{ name: s.name, was: most, now: s.ms }] : []; }),
    longer: passed.filter((s) => (s.screens ?? 0) > (s.was.screens ?? 0) && s.was.is === 'passed').map((s) => ({ name: s.name, was: s.was.screens ?? 0, now: s.screens })),
    errors: pairs.flatMap((s) => (s.errors ?? []).filter((e) => !(s.was.errors ?? []).includes(e)).map((text) => ({ name: s.name, text }))),
  };
}
