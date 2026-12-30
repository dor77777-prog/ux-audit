// What a person hears of a business of the check in a living system: the question before it, the words that ask for one, why there is none, and what the report says of it.
import { Problem, isObject } from './base.mjs';
import { placesOf } from './real.mjs';
import { wordsOf } from './words.mjs';

/** Why there is no business to work in: signing up is closed, goes by invitation, waits for somebody's yes, asks for a code, for a mail to be confirmed, for a card, for a human; too many tries to come in; the product failed; no signing up is there and none was prepared; something else. */
export const REASONS = ['closed', 'invited', 'approval', 'code', 'mail', 'card', 'human', 'tries', 'error', 'none', 'other'];

/** Where a form was sent already, something of it may stand in the system. */
const HALF_OPEN = ['approval', 'code', 'mail', 'error', 'other'];
/** Where whoever builds the system can help by preparing one. */
const PREPARED = ['closed', 'card', 'none'];

/** The reason in what was given: its word, or a sentence that begins with it ("code by phone"). */
export function reasonOf(text) {
  const [first] = String(text ?? '').trim().toLowerCase().split(/\s+/);
  if (!REASONS.includes(first)) throw new Problem(`--at: where it stopped, one of ${REASONS.join(', ')}`);
  return first;
}

/** What happened, what is missing and what the person can do, a line each. `says`: what was seen there, in the words of whoever saw it. */
export function whyNot({ at, says }, language) {
  const { say } = wordsOf(language), why = reasonOf(at);
  const part = (name, more = '') => ({ label: say(`space.failed.${name}`), says: `${say(`space.why.${why}.${name}`)}${more}` });
  return [part('what', HALF_OPEN.includes(why) ? ` ${say('space.failed.left')}` : ''), ...(says ? [{ label: say('space.failed.seen'), says }] : []), part('missing'), part('can')];
}

export const failedTitle = ({ name, given }, { say }) => (name ? say(given ? 'space.failed.named_given' : 'space.failed.named', { name }) : say('space.failed.unnamed'));

/** The words with which whoever builds the system is asked to prepare a business for the check. The person sends them, and never the check. */
const requestInWords = ({ name, roles }, { say }) => [say('space.request.opening'), say('space.request.business', { called: name ? say('space.request.called', { name }) : '' }), say('space.request.people', { roles: roles ? `: ${roles}` : '' }),
  ...['come_in', 'back', 'never', 'end'].map((line) => say(`space.request.${line}`))];

/** The same as the tool prints it, with what goes on meanwhile. */
export function failedInWords({ at, says, name, given }, language) {
  const words = wordsOf(language), { say } = words;
  return [failedTitle({ name, given }, words), ...whyNot({ at, says }, language).map((l) => `${l.label}: ${l.says}`), say('space.failed.meanwhile'), say('space.failed.again'),
    ...(PREPARED.includes(reasonOf(at)) ? ['', say('space.failed.words'), ...requestInWords({ name }, words)] : [])];
}

/** The four ways into a living system, of which a question names one, and what has to be read in the code before it is asked. */
const WAYS = { name: ['sets', 'sends'], given: ['sends'], prepare: ['roles'], mark: ['sets', 'sends'] };

/**
 * The one question before anybody comes in, for the question dialog. One of `name` (the business that the check opens by signing up), `given` (one that was prepared for it),
 * `prepare` (neither is there, and one is asked for) and `mark` (a system of one business: records of the check, with this in their names).
 * `sets`: what signing up, or a new record, sets going; `sends`: what the product sends by itself; each in the person's language, or "nothing". `stays`: not everything can be closed.
 */
export function askInWords(asked, language) {
  const ways = Object.keys(WAYS).filter((w) => asked[w] !== undefined), [way] = ways;
  if (ways.length !== 1) throw new Problem('space ask: one of --name "…" (one signs up there), --given "…" (a business was prepared for the check), --prepare "…" (neither), --mark "…" (a system of one business)');
  const LEFT_OUT = { sets: 'what signing up, or a new record, sets going by the code, or "nothing"', sends: 'what the product sends by itself and to whom, or "nothing"', roles: 'the roles of the system, in the person\'s language' };
  for (const need of WAYS[way]) if (!asked[need]) throw new Problem(`--${need}: ${LEFT_OUT[need]}. Read it before you ask`);
  const words = wordsOf(language), { say } = words, name = asked[way], own = way === 'name' ? 'space.ask' : `space.ask.${way}`;
  const plain = (text) => text.trim().replace(/[.;\s]+$/, ''), isNone = (text) => plain(text).toLowerCase() === 'nothing';
  const line = (key, holes) => say(`${own}.${key}`, holes), all = (key) => say(`space.ask.${key}`);
  const form = (header, question, answers) => [`header: ${header}`, `question: ${question.join(' ')}`, ...answers.map(([answer, says], i) => `${i + 1}. ${answer}: ${says}`)];
  if (way === 'prepare') return [...form(all('header'), [line('question')], ['wait', 'without', 'mine'].map((a) => [line(a), line(`${a}_says`)])), 'send:', ...requestInWords({ name, roles: plain(asked.roles) }, words)];
  const sends = !isNone(asked.sends), look = [all('no'), all('no_says')];
  const ends = way === 'given' ? [line('codes'), line('ends'), all('safe')] : [line(asked.stays ? 'stays' : 'closes'), line('safe'), isNone(asked.sets) ? line('nothing') : line('sets', { sets: plain(asked.sets) })];
  return form(way === 'mark' ? line('header') : all('header'), [line('question', { name }), ...ends, ...(sends ? [say('space.ask.sends', { sends: plain(asked.sends) })] : []), line('may')],
    sends ? [[all('to_me'), all('to_me_says')], [all('quiet'), all('quiet_says')], look] : [[line('yes'), way === 'mark' ? line('yes_says') : all('yes_says')], look]);
}

/** The question at the end of a check: is its business closed, or does it stay open for the round after each update? Closing comes first, and is what happens when nobody answers. `costs`: the day from which it costs, "nothing", or left out where nobody knows. */
export function askToKeepInWords({ name, costs, stays, given, until }, language) {
  const words = wordsOf(language), { say, get } = words, line = (key, holes) => say(`space.ask.keep.${given && get(`space.ask.keep.given.${key}`) ? 'given.' : ''}${key}`, holes);
  const day = costs?.trim().replace(/[.;\s]+$/, ''), money = !day ? line('unknown') : day.toLowerCase() === 'nothing' ? line('free') : line('costs', { day }), first = stays && !given ? 'stop' : 'close';
  const last = until ? [line('until', { day: Date.parse(until) ? new Date(until).toLocaleDateString(words.spoken === 'en' ? 'en-GB' : words.spoken, { day: 'numeric', month: 'long', year: 'numeric' }) : until })] : [];
  return [`header: ${line('header')}`, `question: ${[line('question', { name }), ...last, money, line('may')].join(' ')}`, ...[first, 'leave'].map((a, i) => `${i + 1}. ${line(a)}: ${line(`${a}_says`)}`)];
}

/** What audit.json says of the businesses of the check, out of run.json: [{name, number, gone|stays|kept}], [{name, given, returned|kept}] or [{name, failed: {at, says}}]. One that was only named is none. */
export const spacesOf = (run) => Object.values(placesOf(run)).map((p) => p.space).filter((s) => s?.opened || s?.failed)
  .map(({ name, number, given, opened, gone, stays, returned, kept, failed }) => ({ name, ...(opened && number ? { number: String(number) } : {}), ...(given ? { given: true } : {}), ...(!opened ? { failed } : gone ? { gone } : stays ? { stays } : returned ? { returned: returned.says } : kept ? { kept: kept.says } : {}) }));

const isText = (v) => typeof v === 'string' && v.trim() !== '', maybe = (v) => v === undefined || isText(v);
export const areSpaces = (v) => Array.isArray(v) && v.length > 0 && v.every((s) => isObject(s) && isText(s.name) && [s.number, s.gone, s.stays, s.returned, s.kept].every(maybe) && [undefined, true].includes(s.given)
  && [s.gone, s.stays, s.returned, s.kept, s.failed].filter((x) => x !== undefined).length === 1 && (s.failed === undefined || (isObject(s.failed) && REASONS.includes(s.failed.at) && maybe(s.failed.says))));

/** The addresses at which the check worked in a business of its own, and nobody saw another one there. */
export const apartIn = (run) => Object.entries(placesOf(run)).filter(([, { space }]) => space?.opened && !space.looked).map(([origin]) => origin);
