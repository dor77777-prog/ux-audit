// The gate of the hands: every command that works in the browser of a member passes here before anything else happens (`withMember` in hands.mjs), and every
// question to the browser asks here once more whether things still stand as they did (`inBrowser`). What counts is what somebody came in as: whether run.json
// was moved, emptied or removed meanwhile, a place where they came in as at a real one never becomes a place for trying for them.
// At a real place only what a person does by hand is open. Everything else is closed by itself: a command that is written tomorrow is held without knowing of it.
import { existsSync } from 'node:fs';
import { copyInWords, movedFrom, standing } from '../real.mjs';
import { UsageError } from './args.mjs';
import { REAL as ROAM } from './roam.mjs';
import { REAL as SIFT } from './sift.mjs';
import { closedFile } from './store.mjs';
import { REAL as TALLY } from './tally.mjs';

/* One act of one person, or one look: the browser of a real place holds what is dangerous in these (real.mjs). Whoever adds one here answers for that */
const BY_HAND = new Set(['job', 'look', 'press', 'sign', 'type', 'key', 'scroll', 'back', 'wait', 'net', 'turn', 'reload', 'answer', 'choose', 'fill-secret', 'state', 'trace']);
/* these write down what was, and are open also to somebody who has to come in anew */
const ON_PAPER = new Set(['note', 'end']);
const ALONE = 'it works in a place for trying alone';
const WHY = new Map(Object.entries({
  probe: `real people use this place, and probe sends a form up to forty times: ${ALONE}`,
  drive: `real people use this place, and drive presses whatever stands on a page: ${ALONE}`,
  meet: `real people use this place, and meet changes, closes and deletes records: ${ALONE}`,
  learn: `real people use this place, and learn makes records and does the act on them: ${ALONE}`,
  walk: `real people use this place, and walk makes records and does every act of every role on them: ${ALONE}`,
  sift: SIFT, roam: ROAM, tally: TALLY,
}));
const refuse = (message) => { throw new UsageError(message); };

export const isReal = (places) => Object.values(places).some((p) => p.level !== 'trial');

/** What may go out to each address of a member now. Every order to the browser takes the places from here. */
export const standsFor = ({ run, origins, window, eyes, open = [] }) => standing(run, origins, { window, eyes, open });

/** Why this command is not for these places, or null. */
export const closedTo = (command, places) => (!isReal(places) || BY_HAND.has(command) || ON_PAPER.has(command) ? null : WHY.get(command) ?? `real people use this place, and ${command || 'this command'} was not made for that: ${ALONE}`);

/* one that became real, and is for trying again by now: the door of their browser stays closed all the same */
const movedOf = (who) => movedFrom(who) ?? (who.session && existsSync(closedFile(who.session)) ? { how: 'real' } : null);

/** Goes on only while the places stand as they did when the member came in. */
export function stay(who, moved = movedOf(who)) {
  if (!moved) return;
  const { member, run, origins } = who, anew = `close ${member}, and open again`;
  if (moved.how === 'gone') refuse(`${run} holds no run.json any more, so nothing says there whether real people use this place. Nothing was done. Was the folder moved? ${anew}, with --run and the folder where the run is now`);
  if (moved.how === 'real') refuse([`it was said only now that real people use this place, and ${member} came in before that: ${anew}`, copyInWords(run, origins)].filter(Boolean).join('. '));
  refuse(moved.said ? `${moved.origin} is a place for trying now, and ${member} came in when it was a real one, to look only. Nothing was done: ${anew}`
    : `real people used ${moved.origin} when ${member} came in, and run.json does not say so any more. Nothing was done. If the word was lost, say it again first: audit.mjs place ${moved.origin} --is real. Then ${anew}`);
}

/** THE GATE: this command may work for this member now, or one sentence says why not. */
export function pass(who, command) {
  const moved = movedOf(who);
  if (ON_PAPER.has(command) && moved?.how !== 'gone') return;
  const closed = !moved || moved.how === 'real' ? closedTo(command, standsFor(who)) : null;
  if (closed) refuse(closed);
  stay(who, moved);
}
