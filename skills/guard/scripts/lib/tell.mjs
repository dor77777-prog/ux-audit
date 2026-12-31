// What the guard says: first what is new and wrong, then what changed, and at the end what was there before. In the language of the report.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { wordsOf as wordsIn } from '../../../ux-audit/scripts/lib/words.mjs';
import { tells } from './facts.mjs';

const FOLDER = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'words');
export const wordsOf = (language) => wordsIn(language, FOLDER);

const MOST = 6;
const cut = (text, most = 100) => (text.length > most ? `${text.slice(0, most - 1)}…` : text);
const when = (at, words) => { const [day, time] = at.split(' '); return `${new Date(`${day}T12:00:00Z`).toLocaleDateString(words.spoken === 'en' ? 'en-GB' : words.spoken, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}, ${time}`; };
const list = (rows, words, most = MOST) => [...rows.slice(0, most).map((r) => `"${cut(r)}"`), ...(rows.length > most ? [words.say('more', { n: rows.length - most })] : [])].join(', ');

const stopped = ({ kind, words: text, now, guess, rows = 0, mark = '' }, words) => [
  words.say(`stops.${kind}`, { words: cut(text ?? '', 200), mark, times: words.say('times', { n: rows }) }).trim(), ...(guess ? [words.say('stopGuess', { guess })] : now?.length ? [words.say('stopNew', { now: list(now, words, 5) })] : []),
].join(' ');

/** What was done at a step, as the person who did it would say it. */
function actOf(step, words) {
  if (!step) return '';
  const { act, key = '', what = '', text } = step, name = step.words ?? step.target?.words ?? step.target?.name;
  if (act === 'press') return words.say(name ? 'acts.press' : 'acts.pressBlank', { words: cut(name ?? '', 60) });
  if (act === 'type') return words.say(text === undefined ? 'acts.typeHidden' : 'acts.type', { text: cut(text ?? '', 60) });
  return words.say(words.get(`acts.${act}`) ? `acts.${act}` : 'acts.other', { act, key, what });
}
const nameOf = (id) => id.toUpperCase();

/** Which ways were kept, how far, and what has to be given for the rest. */
export function keptInWords(kept, words) {
  const whole = kept.ways.filter((w) => w.until > 1), tied = kept.findings.filter((f) => f.way && whole.some((w) => w.id === f.way && (f.step === null || f.step < w.until))).length;
  return [
    words.say('kept', { n: whole.length }), ...(tied ? [words.say('keptFindings', { n: tied })] : []),
    ...kept.ways.filter((w) => w.why).map((w) => `- ${words.say(w.until > 1 ? 'keptUntil' : 'keptNot', { way: nameOf(w.id), step: w.until, why: stopped({ ...w.why, now: [] }, words) })}`),
  ].join('\n');
}

/** `walked` the ways that were walked now; `pictures` for a finding, or for a step that stopped, how it looked before and how it looks now. */
export function tell({ said, kept, walked, words, pictures = {} }) {
  const of = (id) => kept.ways.find((w) => w.id === id), asks = (id) => (of(id)?.asks ? ` (${cut(of(id).asks, 60)})` : '');
  // the step is the one of the first who met it; it stands at another number in the ways of the others
  const at = (row, text) => `- ${words.say('at', { way: `${nameOf(row.ways[0])}${asks(row.ways[0])}`, step: row.step + 1, act: actOf(of(row.ways[0])?.steps[row.step], words) })}: ${text}${row.ways.length > 1 ? ` ${words.say('also', { ways: row.ways.slice(1).map(nameOf).join(', ') })}` : ''}`;
  const seen = (key) => { const { before, now } = pictures[key] ?? {}; return now ? [`  ${words.say(before ? 'pictures' : 'pictureNow', { before, now })}`] : []; };
  const findings = said.findings, AS = ['there', 'same'], open = findings.filter((f) => !AS.includes(f.is));
  const still = AS.flatMap((is) => { const ids = findings.filter((f) => f.is === is).map((f) => f.id); return ids.length ? [words.say(`findings.${is}`, { ids: ids.join(', ') })] : []; });
  const differs = tells(said) || open.some((f) => f.is !== 'unreached'), n = walked.length;
  const out = [words.say(differs ? 'walked' : 'nothing', { n, when: when(kept.at, words) })];
  if (differs && !said.faults.length && !said.stops.length && !said.counts.length) out.push(words.say('nothingNew'));
  if (!kept.fresh) out.push(words.say('notFresh'));
  const part = (name, lines) => { if (lines.length) out.push('', words.say(`heads.${name}`), ...lines); };

  part('faults', said.faults.map((f) => at(f, words.say(`faults.${f.kind}`, { text: cut(f.text, 200), at: f.at ?? '' }))));
  part('stops', said.stops.flatMap((s) => [at(s, stopped(s, words)), ...seen(`${s.ways[0]}-${s.step}`)]));
  part('counts', said.counts.map((c) => {
    const [name, from] = c.name.split('|'), plain = (text) => { const [a, b] = text.split('|'); return b ? `${a} (${b})` : a; };
    return at(c, `${words.say(from === undefined ? `counts.sends.${c.kind}` : `counts.${c.kind}`, { name: from === undefined ? name : plain(c.name), was: words.say('times', { n: c.was }), now: words.say('times', { n: c.now }) })}${c.other.length ? ` ${words.say('counts.other', { names: list(c.other.map(plain), words) })}` : ''}`);
  }));
  part('findings', [
    ...open.flatMap((f) => [`- ${f.id} "${cut(f.title, 120)}": ${words.say(`findings.${f.is}`)}${f.why ? ` (${words.say(`why.${f.why === 'words' && f.is === 'changed' ? 'changedWords' : f.why}`)})` : ''}`, ...seen(f.id)]),
    ...still.map((line) => `- ${line}`),
  ]);
  if (!differs && !open.length && still.length) out.splice(-2 - still.length, 2 + still.length, ...still);
  part('mended', said.mended.map((f) => at(f, words.say(`mended.${f.kind}`, { text: cut(f.text, 200) }))));
  part('moved', said.moved.map((m) => at(m, words.say(of(m.ways[0])?.steps[m.step]?.act === 'key' ? 'moved.key' : 'moved.press', { words: cut(m.words, 80) }))));
  part('unsure', said.unsure.map((u) => at(u, words.say('unsure', { words: cut(u.words ?? '', 80) }))));
  part('words', said.words.map((w) => `- ${words.say(w.other ? 'words.other' : w.gone.length && w.came.length ? 'words.both' : w.gone.length ? 'words.gone' : 'words.came', { at: w.at, gone: list(w.gone, words), came: list(w.came, words) })}`));
  part('already', said.already.map((f) => at(f, words.say('already', { text: cut(f.text, 200) }))));
  part('unwalked', said.unwalked.filter((u) => u.because).map((u) => `- ${words.say('unwalked', { way: nameOf(u.way), because: nameOf(u.because) })}`));
  return out.join('\n');
}

const seconds = (ms) => (ms / 1000).toFixed(1);

/* Why the hold stopped an act (ux-audit, person/business.mjs), as the round tells it: what is done about it is the same for several of them */
const WHY = { message: ['tells', 'send', 'contact'], paper: ['paper'], many: ['many'], stranger: ['whose'], others: ['another', 'older', 'shared', 'stopped'], unseen: ['unshown', 'unsure'], closed: ['pay', 'system', 'given', 'erase'], outside: ['outside', 'unproved', 'nameless', 'again', 'unlisted', 'tries'] };
const reasonOf = (kind) => Object.keys(WHY).find((group) => WHY[group].includes(kind)) ?? 'unread';
/** What stopped a round in a living system by the check itself, and not by the product. */
const heldBy = ({ kind, why, words: text }, { name, address }, words) => words.say(`round.stops.${kind}`, { words: cut(text ?? '', 200), name, address, reason: words.say(`round.why.${reasonOf(why)}`, { name, address }) });

/** A round after an update: an answer for each step, what differs from the round before, and in the last line alone whether it passed. `first` is the round just before it, when it was played twice because that one stopped. */
export function tellRound({ name, now, first = null, against = null, left = [], pictures, words }) {
  const say = (key, values) => words.say(`round.${key}`, values), own = now.business, why = (stop, mark) => (!stop ? '' : own && words.get(`round.stops.${stop.kind}`) ? heldBy(stop, own, words) : stopped({ ...stop, mark }, words)), minutes = say('minutes', { n: Math.max(1, now.minutes) });
  const rowOf = (s, i) => [
    [`${i === null ? '-' : `${i + 1}.`} ${s.name}:`, (s.refused ? say('refused', { status: s.refused }) : say(s.is, { why: s.is === 'leak' ? '' : why(s.stop, now.mark) })).trim(), ...(s.ms === undefined ? [] : [say('ms', { s: seconds(s.ms) })]), ...(s.screens ? [say('screens', { n: s.screens })] : []), ...(s.errors ?? []).slice(0, 3).map((text) => say('behind', { text: cut(text) }))].join(' '),
    ...(['failed', 'held', 'leak'].includes(s.is) && s.picture ? [`   ${say('picture', { file: s.picture })}`] : []),
  ];
  // what weighs most stands first
  const out = [...(now.leaks ? [say('leaks', { ...own, what: now.leaks.map((l) => `${l.leak.split(' ')[0]} ${l.id}, ${l.what}`).join('; ') }), ''] : []), say('head', { n: now.n, name, when: when(now.at, words), mark: now.mark }), ''];
  if (now.out !== 'unplayed' || now.steps.some((s) => s.is !== 'unreached')) out.push(...now.steps.flatMap(rowOf), say('end'), ...now.end.flatMap((s) => rowOf(s, null)));
  const fell = (r) => [...r.steps, ...r.end].find((s) => s.is === 'failed');
  if (first?.updated) out.push('', say('updated', { n: first.n }));
  else if (first) out.push('', say(now.out === 'passed' ? 'once' : 'twice', { n: first.n, now: now.n, step: fell(first)?.name ?? '', why: why(fell(first)?.stop, first.mark) }));
  if (against) {
    const lines = [...['broke', 'still', 'mended'].flatMap((what) => against[what].map((step) => say(what, { name: step }))), ...against.slower.map((s) => say('slower', { name: s.name, now: seconds(s.now), was: seconds(s.was) })), ...against.longer.map((s) => say('longer', s)), ...against.errors.map((e) => say('errors', { name: e.name, text: cut(e.text) })), ...(against.nofile ?? []).map((f) => say('nofile', f))];
    if (lines.length) out.push('', say('since', { n: against.of }), ...lines.map((l) => `- ${l}`)); else if (now.out === 'passed') out.push('', say('same', { n: against.of }));
  }
  const open = [...(now.open ? [say('open', { mark: now.mark })] : []), ...left.map((mark) => say('openBefore', { mark }))];
  if (open.length) out.push('', ...open);
  if (own && now.out !== 'unplayed') out.push('', now.unsent?.length ? say('unsentWhat', { what: now.unsent.join(', ') }) : say('unsent'));
  if (pictures) out.push('', say('pictures', { folder: pictures }));
  const done = now.steps.filter((s) => s.is === 'passed').length, step = fell(now)?.name ?? '', stops = [...now.steps, ...now.end].find((s) => s.is === 'held')?.name ?? '';
  const unsaved = now.out === 'unproven' ? [...now.steps, ...now.end].find((s) => s.refused) : null;
  out.push('', unsaved ? say('verdict.refused', { step: unsaved.name, status: unsaved.refused, n: now.n }) : now.out === 'unplayed' ? say('verdict.unplayed', { who: now.why.who, why: why(own && now.why.kind === 'held' ? { ...now.why, kind: 'heldIn' } : now.why, now.mark) }) : ['held', 'leak', 'updated'].includes(now.out) ? say(`verdict.${now.out}`, { done, all: now.steps.length, minutes, n: now.n, step: stops }) : now.out === 'unproven' ? say('verdict.unproven', { step: [...now.steps, ...now.end].find((s) => s.is === 'unproven').name, n: now.n }) : say(`verdict.${now.out === 'passed' ? 'passed' : now.steps.some((s) => s.is === 'failed') ? 'failed' : 'end'}`, { done, all: now.steps.length, minutes, n: now.n, step }));
  return out.join('\n').replace(/\n{3,}/g, '\n\n');
}
