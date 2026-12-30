// The words that a person reads, in the language of the audit.
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readJson } from './base.mjs';

const FOLDER = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'words');
const RIGHT_TO_LEFT = new Set(['he', 'iw', 'ar', 'fa', 'ur', 'yi', 'ps', 'sd', 'ug', 'dv', 'ckb']);

export const short = (language) => String(language ?? '').toLowerCase().split(/[-_]/)[0];
export const languages = () => readdirSync(FOLDER).filter((f) => /^[a-z]{2,3}\.json$/.test(f)).map((f) => f.slice(0, -5)).sort();

/** The words of a language, of this skill or out of the folder of another one. One that is not there gets the English words, and keeps its own direction. */
export function wordsOf(language, folder = FOLDER) {
  const code = short(language), own = /^[a-z]{2,3}$/.test(code) && existsSync(path.join(folder, `${code}.json`));
  const spoken = own ? code : 'en';
  const all = readJson(path.join(folder, `${spoken}.json`));
  const get = (key) => key.split('.').reduce((at, step) => at?.[step], all);
  /** A sentence by its key. `{name}` is filled from `values`; with `n`, one is said as one. */
  const say = (key, values = {}) => {
    let found = get(key);
    if (found && typeof found === 'object' && 'other' in found) found = values.n === 1 ? found.one : values.n === 2 && found.two ? found.two : found.other;
    if (typeof found !== 'string') throw new Error(`words/${spoken}.json: ${key} is not there`);
    return found.replace(/\{(\w+)\}/g, (whole, name) => (name in values ? String(values[name]) : whole));
  };
  return { say, get, spoken, language: code || 'en', direction: RIGHT_TO_LEFT.has(code || 'en') ? 'rtl' : 'ltr' };
}

const strong = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]|\p{L}/gu;
const right = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/;

/** Which way most of a text runs. */
export function directionOf(text) {
  const letters = String(text).match(strong) ?? [];
  return letters.filter((l) => right.test(l)).length * 2 > letters.length ? 'rtl' : 'ltr';
}

/** Which way a sentence runs on a page of a known direction: one word from right to left is enough on a page that runs so, however long the name of a file in it. */
export const wayOf = (text, page) => (page === 'rtl' && right.test(text) ? 'rtl' : directionOf(text));
