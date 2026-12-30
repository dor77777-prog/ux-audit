// What the guard says, in both languages. No browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { keptInWords, tell, wordsOf } from '../skills/guard/scripts/lib/tell.mjs';

const SKILL = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'guard');
const read = (name) => readFileSync(path.join(SKILL, name), 'utf8');
const keysOf = (thing, at = '') => (typeof thing === 'string' ? [`${at} ${[...thing.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort().join('')}`] : Object.entries(thing).flatMap(([k, v]) => keysOf(v, `${at}.${k}`)));

const steps = [{ act: 'open', path: '/' }, { act: 'press', words: 'Save' }, { act: 'type', text: '050-0000417' }, { act: 'type', hidden: true }, { act: 'press', target: { name: 'Next' } }, { act: 'press' }];
const kept = { at: '2026-12-30 12:10', fresh: true, ways: [{ id: 's1', asks: 'add a phone', until: 6, steps, walks: [] }, { id: 's2', until: 3, why: { step: 3, kind: 'gone', words: 'Order' }, steps, walks: [] }], findings: [] };
const none = { stops: [], faults: [], mended: [], already: [], words: [], counts: [], moved: [], unsure: [], unwalked: [], findings: [] };
const say = (said, language = 'en', more = {}) => tell({ said: { ...none, ...said }, kept, walked: ['s1', 's2'], words: wordsOf(language), ...more });

test('both languages say the same things, with the same places to fill', () => {
  assert.deepEqual(keysOf(JSON.parse(read('words/he.json'))), keysOf(JSON.parse(read('words/en.json'))));
});

test('when nothing changed it is one line, and the findings that are as they were are two more at most', () => {
  assert.equal(say({}).split('\n').length, 1);
  assert.match(say({}), /^Nothing changed\. 2 ways .* 30 December 2026/);
  assert.match(say({}, 'he'), /^שום דבר לא השתנה\. 2 דרכים /);
  const there = say({ findings: [{ id: 'U1', title: 'a', is: 'there' }, { id: 'U4', title: 'b', is: 'there' }, { id: 'U5', title: 'c', is: 'same' }] });
  assert.deepEqual(there.split('\n').slice(1).filter(Boolean), ['Still there, with the same error: U1, U4.', 'At the step where they were seen it looks as before: U5.']);
});

test('every kind that the guard can meet has its words in both languages, and no place in them stays empty', () => {
  const at = { way: 's1', ways: ['s1'], step: 1 };
  const source = ['walk.mjs', 'facts.mjs'].map((f) => read(`scripts/lib/${f}`)).join('\n');
  const kinds = [...new Set([...source.matchAll(/stop\(i, '(\w+)'/g)].map((m) => m[1]).concat('quiet'))];
  assert.ok(kinds.length > 12, kinds.join());
  for (const language of ['he', 'en']) {
    const text = say({
      stops: kinds.map((kind) => ({ ...at, kind, words: 'Save', now: ['Keep it'], ...(kind === 'gone' ? { guess: 'Keep it' } : {}) })),
      faults: ['error', 'lost', 'undone', 'empty'].map((kind) => ({ ...at, kind, text: 'x', at: '/a' })), mended: ['error', 'lost', 'undone'].map((kind) => ({ ...at, kind, text: 'x', at: '/a' })), already: [{ ...at, kind: 'error', text: 'x' }],
      counts: ['silent', 'more', 'fewer'].flatMap((kind) => ['add_to_cart|dataLayer', 'POST /api/x'].map((name) => ({ ...at, kind, name, was: 1, now: 2, other: ['AddToCart|px'] }))),
      words: [{ at: '/a', ways: ['s1'], step: 1, gone: ['a'], came: ['b'] }, { at: '/b', ways: ['s1'], step: 1, gone: [], came: ['b'] }, { at: '/c', ways: ['s1'], step: 1, gone: ['a'], came: [] }, { at: '/d', ways: ['s1'], step: 1, other: true, gone: [], came: ['b'] }],
      moved: [{ ...at, words: 'Save' }], unsure: [{ ...at, words: 'Save' }], unwalked: [{ way: 's2', because: 's1' }],
      findings: ['gone', 'there', 'same', 'changed', 'unreached'].flatMap((is) => ['words', 'error', 'picture', 'mended', 'stopped', 'noway', 'cannot', 'unsure'].map((why) => ({ id: 'U1', title: 'It is lost', priority: 'P1', way: 's1', step: 1, is, why }))),
    }, language);
    assert.doesNotMatch(text, /\{\w+\}|undefined|null|\[object/);
  }
});

test('a step is told by its number as a person counts, by what was done there, and by who did it', () => {
  const text = say({ faults: [{ kind: 'error', text: '500 POST /api/x', step: 1, ways: ['s1', 's2'] }, { kind: 'lost', text: '050-0000417', at: '/#call/101', step: 5, ways: ['s1'] }] });
  assert.match(text, /S1 \(add a phone\), step 2, pressing "Save": .*500 POST \/api\/x \(also in S2\)/);
  assert.match(text, /S1 .*step 6, pressing on a place in the picture/);
  assert.ok(!text.includes('Nothing changed'));
});

test('a finding that has to be looked at comes with its two pictures, and one that is gone says why', () => {
  const text = say({ findings: [{ id: 'U3', title: 'The phone is lost', is: 'changed', why: 'words', way: 's1', step: 1 }, { id: 'U5', title: 'An error', is: 'gone', why: 'error', way: 's1', step: 1 }] }, 'en', { pictures: { U3: { before: '/r/b.png', now: '/r/n.png' } } });
  assert.match(text, /U3 "The phone is lost": look at it.*\n.*\/r\/b\.png.*\/r\/n\.png/);
  assert.match(text, /U5 "An error": gone.*its error does not come any more/);
});

test('a long list of other words is cut, and it is said how many were left out', () => {
  const text = say({ words: [{ at: '/a', ways: ['s1'], step: 1, gone: [], came: Array.from({ length: 30 }, (_, i) => `line ${i}`) }] });
  assert.match(text, /and \d+ more/);
  assert.ok(text.length < 900);
});

test('what is kept is said with each way that goes only a part of the way, and why', () => {
  const text = keptInWords(kept, wordsOf('en'));
  assert.match(text, /^2 ways/);
  assert.match(text, /S2: only up to step 3\. "Order" is not there any more/);
});

test('how often something goes out is said as people say it', () => {
  const counts = [{ way: 's1', ways: ['s1'], step: 1, kind: 'fewer', name: 'POST /api/x', was: 2, now: 1, other: [] }, { way: 's1', ways: ['s1'], step: 1, kind: 'more', name: 'add_to_cart|dataLayer', was: 1, now: 2, other: [] }];
  assert.match(say({ counts }), /POST \/api\/x is sent once instead of 2 times/);
  assert.match(say({ counts }), /reports "add_to_cart \(dataLayer\)" 2 times instead of once/);
  assert.match(say({ counts }, 'he'), /נשלח פעם אחת במקום 2 פעמים/);
});

test('a button that is further away now is told with what it costs: to scroll with the hand, or to press more keys', () => {
  const keyed = { ...kept, ways: [{ ...kept.ways[0], steps: [steps[0], steps[1], { act: 'key', key: 'Tab', focus: { name: 'Save' } }] }] }, moved = [1, 2].map((step) => ({ way: 's1', ways: ['s1'], step, words: 'Save' }));
  const text = tell({ said: { ...none, moved }, kept: keyed, walked: ['s1'], words: wordsOf('en') });
  assert.match(text, /step 2, pressing "Save": one has to scroll to it now/);
  assert.match(text, /step 3, the key Tab: it takes more presses now to get to "Save"/);
});
