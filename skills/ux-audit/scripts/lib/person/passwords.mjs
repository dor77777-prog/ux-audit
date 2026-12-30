// The passwords of the people of the check: made up here, typed by the hands, said to nobody. They lie in the folder of the run and go with "tidy".
import { randomInt } from 'node:crypto';
import { join } from 'node:path';
import { readJson, writeJson } from '../base.mjs';
import { alone } from '../lock.mjs';

/* No letter that looks like another, and one mark that nearly every product takes: some ask for a small letter, a large one, a digit and a mark. */
const SMALL = 'abcdefghijkmnpqrstuvwxyz', LARGE = 'ABCDEFGHJKLMNPQRSTUVWXYZ', DIGITS = '23456789', LENGTH = 16;
const one = (letters) => letters[randomInt(letters.length)];

function makeUp() {
  const word = Array.from({ length: LENGTH }, () => one(SMALL + LARGE + DIGITS));
  /* the four that are asked for, each at a place of its own; a letter comes first */
  const places = Array.from({ length: LENGTH - 1 }, (_, i) => i + 1), at = () => places.splice(randomInt(places.length), 1)[0];
  for (const kind of [SMALL, LARGE, DIGITS, '!']) word[at()] = one(kind);
  word[0] = one(SMALL + LARGE);
  const said = word.join('');
  /* some refuse a letter that comes twice in a row, and the hold of a real place reads digits in a row as somebody's number */
  return /(.)\1|\d{3}/.test(said) ? makeUp() : said;
}

export const passwordsFile = (run) => join(run, 'passwords.json');

/** The password of one person of the check in this run: made up when it is asked for first, and the same from then on, in every browser. */
export function passwordOf(run, name) {
  return alone(run, () => {
    const all = readJson(passwordsFile(run), {});
    if (!Object.hasOwn(all, name)) writeJson(passwordsFile(run), { ...all, [name]: makeUp() }, 0o600);
    return readJson(passwordsFile(run), {})[name];
  });
}
