// What is said of a look: the groups again, the word of Claude on each, and the message for the person in both languages.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { KINDS } from '../skills/quick-look/scripts/lib/odd.mjs';

const QUICK = fileURLToPath(new URL('../skills/quick-look/scripts/quick.mjs', import.meta.url));
const wordsIn = (language) => JSON.parse(readFileSync(new URL(`../skills/quick-look/words/${language}.json`, import.meta.url), 'utf8'));
const base = realpathSync(mkdtempSync(path.join(tmpdir(), 'quick words מילים ')));
after(() => rmSync(base, { recursive: true, force: true }));

const place = (screen, more = {}) => ({ screen, title: 'קריאות', role: 'desk', device: 'phone', language: '', url: `http://127.0.0.1:1${screen}`, source: 'link', ...more });
const RUN = () => {
  const run = mkdtempSync(path.join(base, 'run '));
  writeFileSync(path.join(run, 'quick.json'), JSON.stringify({
    version: 1, at: '2026-12-30 11:00', address: 'http://127.0.0.1:1/', trial: true, fresh: 2, minutes: 2.5, visits: 40, devices: ['computer', 'phone'], languages: [],
    roles: [{ name: 'nobody', in: true, visited: 2 }, { name: 'desk', in: true, visited: 9 }, { name: 'boss', in: false, visited: 0, why: 'the steps found no button' }],
    screens: [{ screen: '/calls', title: 'קריאות', roles: ['desk'], devices: ['phone'], languages: [] }, { screen: '/calls/*', title: 'קריאה', roles: ['desk'], devices: ['phone'], languages: [] }],
    groups: [{ id: 'Q1', kind: 'value', what: 'value: NaN in p', words: 'לתשלום: NaN', more: [], places: [place('/calls/*'), place('/calls')], shot: 'shots/Q1.png' }, { id: 'Q2', kind: 'wide', what: 'wide: table', words: 'סיכום', more: [], by: 526, places: [place('/calls')] }, { id: 'Q3', kind: 'untied', what: 'untied: input', words: '', near: 'שם', more: [], places: [place('/calls')] }],
    once: [], untried: [], unsure: [], left: ['/reports'], alike: 5, no_iphone: 'missing', haste: { times: 1, stopped: false },
  }));
  return run;
};
const quick = (...args) => { const r = spawnSync(process.execPath, [QUICK, ...args], { encoding: 'utf8' }); return { code: r.status, out: `${r.stdout}${r.stderr}` }; };

test('both languages hold the same words, and a sentence for every kind', () => {
  const keys = (o, at = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' ? [`${at}${k}`] : keys(v, `${at}${k}.`)));
  assert.deepEqual(keys(wordsIn('he')).sort(), keys(wordsIn('en')).sort());
  for (const kind of KINDS) assert.equal(typeof wordsIn('he').kinds[kind], 'string', kind);
});

test('the groups are printed again from the folder of the run', () => {
  const { code, out } = quick('groups', RUN());
  assert.equal(code, 0, out);
  for (const said of [/Q1 .*NaN/, /526 px/, /beside "שם"/, /boss did not come in: the steps found no button/, /Not reached \(1\): \/reports/]) assert.match(out, said);
});

test('Claude says of each what it is, and the person is told the faults alone, in their language', () => {
  const run = RUN();
  assert.equal(quick('say', run, 'Q1', 'fault', 'בכל קריאה שלא נסגרה עדיין כתוב NaN במקום הסכום.').code, 0);
  assert.equal(quick('say', run, 'Q2', 'fault').code, 0);
  assert.equal(quick('say', run, 'Q3', 'fine', 'the label is a picture').code, 0);
  const { code, out } = quick('tell', run, '--language', 'he');
  assert.equal(code, 0, out);
  assert.match(out, /בכל קריאה שלא נסגרה עדיין כתוב NaN במקום הסכום\./);
  assert.match(out, /526/);
  assert.doesNotMatch(out, /the label is a picture|untied|wide: table|Q\d|undefined|\{\w+\}/);
  assert.match(out, /boss/);
  const english = quick('tell', run, '--language', 'en').out;
  assert.match(english, /526/);
  assert.doesNotMatch(english, /undefined|\{\w+\}/);
});

test('what the rules of the project do not say is a question to the person, apart from what is broken', () => {
  const run = RUN();
  assert.equal(quick('say', run, 'Q1', 'ask').code, 1, 'a question has words');
  assert.equal(quick('say', run, 'Q1', 'ask', 'האם הקבלה אמורה לראות כמה כסף נכנס החודש?').code, 0);
  for (const id of ['Q2', 'Q3']) quick('say', run, id, 'fine', 'x');
  const { out } = quick('tell', run, '--language', 'he');
  assert.match(out, /לא מצאתי[^]*האם הקבלה אמורה לראות כמה כסף נכנס החודש\?/);
  assert.doesNotMatch(out, /^1\. האם/m);
  assert.match(quick('tell', run, '--language', 'en').out, /for you to say[^]*האם הקבלה/i);
});

test('a leak of a sum alone is worded as a question, and one between two businesses says so', () => {
  const run = RUN(), kept = JSON.parse(readFileSync(path.join(run, 'quick.json'), 'utf8')), leak = (id, more) => ({ id, kind: 'leak', what: 'leak: GET /api/takings', words: '', more: [], of: ['owner'], fields: ['received'], places: [place('/takings')], ...more });
  kept.groups = [leak('Q1', { how: 'closed', sums: true }), leak('Q2', { how: 'business' })];
  writeFileSync(path.join(run, 'quick.json'), JSON.stringify(kept));
  const { out } = quick('groups', run);
  assert.match(out, /only a sum or hours.*a question/i);
  assert.match(out, /another business/);
  assert.doesNotMatch(out, /undefined/);
});

test('a role that saw on every screen what a stranger sees is said to the person too, and not counted as looked at', () => {
  const run = RUN(), kept = JSON.parse(readFileSync(path.join(run, 'quick.json'), 'utf8'));
  kept.roles.find((r) => r.name === 'desk').same = true;
  writeFileSync(path.join(run, 'quick.json'), JSON.stringify({ ...kept, trial: false }));
  assert.match(quick('groups', run).out, /desk is shown on every screen what a stranger is shown there[^\n]*states/);
  const { out } = quick('tell', run, '--language', 'en');
  assert.match(out, /As desk I saw on every screen only what somebody who did not sign in sees/);
  assert.doesNotMatch(out.split('\n')[0], /desk/);
});

test('a group that nobody judged is not told as a fault, and is counted', () => {
  const { out } = quick('tell', RUN(), '--language', 'he');
  assert.doesNotMatch(out, /NaN/);
  assert.match(out, /3/);
});

test('a word that is not known, a group that is not there and a folder without a look are said', () => {
  const run = RUN();
  for (const [args, says] of [[['say', run, 'Q9', 'fault'], /Q9/], [['say', run, 'Q1', 'maybe'], /fault or fine/], [['groups', base], /holds no look/], [['tell'], /folder/]]) {
    const { code, out } = quick(...args);
    assert.equal(code, 1, out);
    assert.match(out, says);
    assert.doesNotMatch(out, /\n\s+at /);
  }
});

test('every kind has a sentence that holds together in both languages', () => {
  const run = RUN(), kept = JSON.parse(readFileSync(path.join(run, 'quick.json'), 'utf8'));
  kept.groups = KINDS.map((kind, i) => ({ id: `Q${i + 1}`, kind, what: `${kind}: something`, words: '', more: [], places: [place('/calls', { title: '' })], is: 'fault' }));
  writeFileSync(path.join(run, 'quick.json'), JSON.stringify(kept));
  for (const language of ['he', 'en']) {
    const { code, out } = quick('tell', run, '--language', language);
    assert.equal(code, 0, out);
    assert.doesNotMatch(out, /undefined|\{\w+\}|""|«»/);
    assert.equal(out.split('\n').filter((l) => /^\d+\. /.test(l)).length, KINDS.length);
  }
});
