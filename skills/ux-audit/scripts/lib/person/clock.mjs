// The clock of a copy (audit.mjs clock) in the browser of a member: the same shift, from the next page on, also in the tabs that it opens. The tool's own
// times stay the real ones. Never where real people use an address of theirs, or where one of them is not on this computer. A browser that nobody moved is
// left as it is.
import { moveDates } from '../clock/date.mjs';
import { clockOf, copyAt } from '../clock/record.mjs';
import { isHere } from '../word.mjs';
import { isReal, standsFor } from './gate.mjs';

/* Laid into every document after each move: the newest one wins, in whatever order the browser runs them, and they never add up */
function lay(scope, shift, turn, move) {
  const key = Symbol.for('ux-audit.clock');
  let own = scope[key];
  if (!own) {
    own = { shift: 0, turn: -1 };
    Object.defineProperty(scope, key, { value: own });
    move(scope, () => own.shift);
  }
  if (turn > own.turn) Object.assign(own, { turn, shift });
}

/**
 * The code that goes to the browser of `who`, with the clock laid before it when it moved since they last heard of it.
 * @returns {{ code: string, heard: () => void }} `heard` when the browser took it.
 */
export function withClock(who, body) {
  const { shift, moves } = clockOf(who.run, copyAt(who.run, who.origins));
  if (shift === (who.clock ?? 0) || (shift && !(who.origins.every(isHere) && !isReal(standsFor(who))))) return { code: body, heard: () => {} };
  const script = `(${lay})(globalThis, ${shift}, ${moves.length}, ${moveDates})`;
  return { code: `async page => { await page.context().addInitScript(${JSON.stringify(script)}); return await (${body})(page); }`, heard: () => { who.clock = shift; } };
}
