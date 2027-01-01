// The second look. Whoever goes screen by screen has a dozen acts for each and tries each of them a little; three checks of one product found a third each that the others had not.
// So others go act by act over all the places, from the beginning, and are not told what the first ones saw.
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { isObject, readJson } from './base.mjs';
import { asksOf } from './reading.mjs';

const text = (v) => (typeof v === 'string' ? v.trim() : '');
/** The acts that go to a hand of their own, as they are dealt: what is in a list and who else is there; what a second act or a way back leaves behind; what is stored, at its edges and in another role. */
export const DEALT = [['list', 'two'], ['both', 'left', 'undo'], ['again', 'wrong', 'address']];

/** @param whole whether every screen was to be gone over
 *  @param known every act that there is */
export function problemsOfSecond(run, data, whole, known) {
  const folder = path.join(run, 'results'), files = existsSync(folder) ? readdirSync(folder).filter((f) => /^sweep.*\.json$/.test(f)).sort() : [], out = [], done = new Set();
  if (!files.length || asksOf(run) < 7) return out;
  for (const file of files) {
    const { acts } = readJson(path.join(folder, file), null) ?? {};
    if (acts === undefined) continue;
    const strange = Array.isArray(acts) ? acts.filter((act) => !known.includes(act)) : [String(acts)];
    if (strange.length) out.push(`results/${file}: acts names ${strange.join(', ')}. It is the list of the acts that were this hand's alone, over all the places: ${known.join(', ')}`);
    else for (const act of acts) done.add(act);
  }
  const none = DEALT.flat().filter((act) => !done.has(act));
  if (whole && none.length && !(isObject(data) && text(data.second_not))) out.push(`nobody went over all the places with one act alone: ${none.join(', ')}. Agents ux-sweeper that get ${DEALT.map((set) => set.join(', ')).join(' | ')}, one set each, from the beginning and without a word of what the others saw, and write it into their file ("acts": ["${DEALT[0].join('", "')}"]). Or "second_not": "why there was no second look"`);
  return out;
}
