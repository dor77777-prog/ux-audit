// The words that a person reads in this skill, in the language of the audit.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readJson } from '../../../ux-audit/scripts/lib/base.mjs';
import { wordsOf } from '../../../ux-audit/scripts/lib/words.mjs';

const FOLDER = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'words');

/** As the words of the check itself: `{name}` is filled, and with `n` one is said as one, and two as two. A language that is not there gets the English words. */
export function wordsFor(language) {
  const { language: code, direction } = wordsOf(language), file = path.join(FOLDER, `${code}.json`), spoken = existsSync(file) ? code : 'en';
  const all = readJson(path.join(FOLDER, `${spoken}.json`)), get = (key) => key.split('.').reduce((at, step) => at?.[step], all);
  const say = (key, values = {}) => {
    let found = get(key);
    if (found && typeof found === 'object' && 'other' in found) found = values.n === 0 && found.none ? found.none : values.n === 1 ? found.one : values.n === 2 && found.two ? found.two : found.other;
    if (typeof found !== 'string') throw new Error(`words/${spoken}.json: ${key} is not there`);
    return found.replace(/\{(\w+)\}/g, (whole, name) => (name in values ? String(values[name]) : whole));
  };
  return { say, get, language: code, spoken, direction };
}
