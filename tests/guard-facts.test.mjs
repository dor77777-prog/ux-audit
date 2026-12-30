// What the guard compares, and what it says of it. No browser: a walk is written here as the walker writes it.
import assert from 'node:assert/strict';
import test from 'node:test';
import { errorOf, keptOf, plain, placeKey, tells, verdict } from '../skills/guard/scripts/lib/facts.mjs';

const HOME = ['Calls', 'New call', '101 Dana Leak open'], CARD = ['Call 101', 'Phone', 'Save'];
/** A way of four steps: comes in, opens a call, types a phone, saves it. */
const way = (more = {}) => ({ id: 's1', chain: 's1', steps: [{ act: 'open', path: '/' }, { act: 'press', job: 'phone', words: '101' }, { act: 'type', job: 'phone', text: '050-0000417' }, { act: 'press', job: 'phone', words: 'Save' }], ...more });
const step = (at, lines, more = {}) => ({ done: true, at, lines, errors: [], ...more });
const walk = (change = {}) => {
  const steps = [step('/', HOME), step('/#call/101', CARD), step('/#call/101', [...CARD, '050-0000417']), step('/#call/101', [...CARD, '050-0000417', 'Saved'])];
  for (const [i, more] of Object.entries(change.steps ?? {})) steps[i] = { ...steps[i], ...more };
  const stopped = change.stopped ?? null;
  return { id: change.id ?? 's1', steps: stopped ? steps.slice(0, stopped.step) : steps, again: change.again ?? { '/': { first: HOME, lines: HOME }, '/#call/101': { first: CARD, lines: [...CARD, '050-0000417'] } }, stopped };
};
const keep = (a = walk(), b = a, more = {}) => ({ ways: [keptOf(way(more.way), [a, b])], findings: more.findings ?? [] });
const told = (kept, ...walks) => verdict(kept, new Map([['s1', walks]]), { fresh: true });
const nothing = { stops: [], faults: [], mended: [], already: [], words: [], counts: [], moved: [], unsure: [] };
const only = (said) => Object.fromEntries(Object.keys(nothing).map((k) => [k, said[k]]));

test('a line is the same line when only the clock, an address of this computer or a drawn number stands otherwise in it', () => {
  for (const [a, b] of [['Opened 30.12.2026, 14:05', 'Opened 1.1.2027, 9:12'], ['5 minutes ago', '2 hours ago'], ['לפני 3 ימים', 'לפני שעה'], ['ref 8f14e45f-ceea-467f-a9d1-5b1c1a1b1c1d', 'ref 6512bd43-d9ca-4e02-9f1d-2b3c4d5e6f70'], ['http://localhost:21001/a', 'http://localhost:30222/a'], ['\u200eSaved ', 'Saved'], ['December 30, 2026', 'January 2, 2027'], ['30 בדצמבר 2026', '2 בינואר 2027']]) assert.equal(plain(a), plain(b), a);
  assert.notEqual(plain('Total ₪245'), plain('Total ₪210'), 'a sum that changed is seen');
  assert.notEqual(plain('050-0000417'), plain('050-0000418'));
  assert.equal(placeKey('http://localhost:21001/orders/8f14e45f-ceea-467f-a9d1-5b1c1a1b1c1d?t=1767080000000#x'), '/orders/*?t=*#x');
});

test('how long a page took is no fact, and an error is the same error on another port and with another number', () => {
  assert.equal(errorOf('slow 3.1s: GET http://localhost:21001/api'), null);
  assert.equal(errorOf('the page took 4.0s to rest'), null);
  assert.equal(errorOf('500 POST http://localhost:21001/api/calls/119/phone'), errorOf('500 POST http://127.0.0.1:30222/api/calls/120/phone'));
  assert.equal(errorOf('page error: x is not a function'), 'page error: x is not a function');
});

test('the same way with nothing changed tells nothing', () => {
  assert.deepEqual(only(told(keep(), walk())), nothing);
  assert.equal(tells(told(keep(), walk())), false);
});

test('what came in one walk of two is not told, before or after', () => {
  const odd = walk({ steps: { 3: { errors: ['500 POST /api/x'], lines: ['Something else'] } } });
  assert.deepEqual(only(told(keep(walk(), odd), odd, odd)), nothing, 'before');
  assert.deepEqual(only(told(keep(), odd, walk())), nothing, 'after');
});

test('an error that comes twice now and never came before is new; one that does not come any more is mended; one that comes in both was there', () => {
  const bad = walk({ steps: { 3: { errors: ['500 POST /api/calls/#/phone'] } } });
  const fresh = told(keep(), bad, bad);
  assert.deepEqual(fresh.faults.map((f) => [f.kind, f.text, f.ways, f.step]), [['error', '500 POST /api/calls/#/phone', ['s1'], 3]]);
  assert.equal(tells(fresh), true);
  assert.deepEqual(told(keep(bad), walk(), walk()).mended.map((f) => f.text), ['500 POST /api/calls/#/phone']);
  const both = told(keep(bad), bad);
  assert.deepEqual([both.faults, both.mended, both.already.map((f) => f.text)], [[], [], ['500 POST /api/calls/#/phone']]);
  assert.equal(tells(both), false, 'what was there already is nothing new');
});

test('what was typed and stayed before, and does not stay now, is a fault although the screen says "Saved"; the other way round it is mended', () => {
  const lost = walk({ again: { '/': { first: HOME, lines: HOME }, '/#call/101': { first: CARD, lines: CARD } } });
  const said = told(keep(), lost, lost);
  assert.deepEqual(said.faults.map((f) => [f.kind, f.text, f.at]), [['lost', '050-0000417', '/#call/101']]);
  assert.deepEqual(said.words, [], 'the same thing is not told a second time as another word');
  const mended = told(keep(lost), walk(), walk());
  assert.deepEqual([mended.faults, mended.mended.map((f) => [f.kind, f.text])], [[], [['lost', '050-0000417']]]);
});

test('a typed number is found also with a comma in it, and not inside a longer one', () => {
  const sum = { way: { steps: [{ act: 'open' }, { act: 'press', words: 'x' }, { act: 'type', text: '1450' }, { act: 'press', words: 'Save' }] } };
  const shows = (line) => walk({ again: { '/': { first: HOME, lines: [...HOME, line] } } });
  assert.deepEqual(told(keep(shows('₪1,450'), undefined, sum), shows('1450 ₪'), shows('1450 ₪')).faults, []);
  assert.deepEqual(told(keep(shows('₪1,450'), undefined, sum), shows('214500'), shows('214500')).faults.map((f) => f.kind), ['lost']);
});

test('what a press alone did and stayed before, and leaves nothing now, is a fault', () => {
  const press = { way: { steps: [{ act: 'open' }, { act: 'press', words: '101' }, { act: 'press', words: 'x' }, { act: 'press', words: 'Close the call' }] } };
  const done = (line) => walk({ again: { '/': { first: HOME, lines: ['Calls', 'New call', line] } } });
  const said = told(keep(done('101 Dana Leak closed'), undefined, press), done('101 Dana Leak open'), done('101 Dana Leak open'));
  assert.deepEqual(said.faults.map((f) => [f.kind, f.at]), [['undone', '/']]);
  assert.deepEqual(said.words, []);
});

test('a screen that is empty now is a fault, and other words are told apart, once for all the steps and ways that saw them', () => {
  const empty = walk({ steps: { 3: { lines: [] } } });
  assert.deepEqual(told(keep(), empty, empty).faults.map((f) => [f.kind, f.step]), [['empty', 3]]);
  const other = walk({ steps: { 1: { lines: ['Call 101', 'Telephone', 'Save'] }, 2: { lines: ['Call 101', 'Telephone', 'Save', '050-0000417'] }, 3: { lines: ['Call 101', 'Telephone', 'Save', '050-0000417', 'Saved'] } } });
  const said = told(keep(), other, other);
  assert.deepEqual(said.faults, []);
  assert.deepEqual(said.words.map((w) => [w.at, w.gone, w.came, w.ways]), [['/#call/101', ['Phone'], ['Telephone'], ['s1']]]);
});

test('a step whose button is not there is told with what is new beside it, and what comes after it is not judged', () => {
  const stopped = walk({ stopped: { step: 3, kind: 'gone', words: 'Save', now: ['Keep it'] } });
  const said = told(keep(), stopped, stopped);
  assert.deepEqual(said.stops.map((s) => [s.way, s.step, s.kind, s.words, s.now, s.job]), [['s1', 3, 'gone', 'Save', ['Keep it'], 'phone']]);
  assert.deepEqual([said.faults, said.mended], [[], []]);
  const once = told(keep(), stopped, walk());
  assert.deepEqual([once.stops, once.unsure.map((u) => [u.way, u.step])], [[], [['s1', 3]]], 'once of two is said as once of two, and not kept silent');
});

test('after a guess the rest is judged only when the way came to its end and the screen behind it is the same', () => {
  const guess = { guess: 'Keep it' };
  const well = walk({ steps: { 3: guess } }), worse = walk({ steps: { 3: { ...guess, errors: ['500 POST /api/x'] } } }), wrong = walk({ steps: { 3: { ...guess, lines: ['A quite other screen', 'with other words'], errors: ['404 GET /api/y'] } } });
  assert.deepEqual(told(keep(), well, well).stops.map((s) => [s.kind, s.words, s.guess]), [['gone', 'Save', 'Keep it']]);
  assert.equal(told(keep(), worse, worse).faults.length, 1);
  const said = told(keep(), wrong, wrong);
  assert.deepEqual([said.stops.length, said.faults, said.words], [1, [], []]);
});

test('a window that asked before and does not ask now is told, and so is one that began to ask', () => {
  const asks = walk({ steps: { 3: { asks: 'confirm: Save it?' } } }), quiet = walk({ steps: { 3: { quiet: 'confirm: Save it?' } } });
  assert.deepEqual(told(keep(asks), quiet, quiet).stops.map((s) => [s.kind, s.words]), [['quiet', 'confirm: Save it?']]);
  const now = walk({ stopped: { step: 3, kind: 'asks', words: 'confirm: Sure?' } });
  assert.deepEqual(told(keep(), now, now).stops.map((s) => [s.kind, s.words]), [['asks', 'confirm: Sure?']]);
});

test('when the first of a flow stops, those after it are said to be not walked, and nothing of theirs is a fault', () => {
  const flow = (id) => ({ ...way(), id, chain: 'flow1' });
  const kept = { ways: [keptOf(flow('flow1-a'), [walk(), walk()]), keptOf(flow('flow1-b'), [walk(), walk()])], findings: [] };
  const stop = walk({ stopped: { step: 3, kind: 'gone', words: 'Save', now: [] } }), odd = walk({ stopped: { step: 1, kind: 'gone', words: '101', now: [] } });
  const said = verdict(kept, new Map([['flow1-a', [stop, stop]], ['flow1-b', [odd, odd]]]), { fresh: true });
  assert.deepEqual(said.stops.map((s) => s.way), ['flow1-a']);
  assert.deepEqual(said.unwalked, [{ way: 'flow1-b', because: 'flow1-a' }]);
});

test('a way that does not get to its end in the version before is walked up to there, and says so', () => {
  const short = walk({ stopped: { step: 2, kind: 'other', words: '' } });
  const kept = keep(short);
  assert.equal(kept.ways[0].until, 2);
  const said = told(kept, short);
  assert.deepEqual(only(said), nothing);
  assert.deepEqual(kept.ways[0].why, { step: 2, kind: 'other', words: '' });
});

test('where the data is not fresh the words of the screens are not compared, and the errors are', () => {
  const other = walk({ steps: { 1: { lines: ['Call 101', 'Telephone'] }, 3: { errors: ['500 POST /api/x'] } } });
  const said = verdict(keep(), new Map([['s1', [other, other]]]), { fresh: false });
  assert.deepEqual([said.words, said.faults.length], [[], 1]);
});

const finding = (more) => ({ id: 'U1', title: 'It says "Saved"', priority: 'P1', way: 's1', step: 3, quotes: ['Saved'], ...more });
const isOf = (kept, ...walks) => told(kept, ...walks).findings.map((f) => [f.is, f.why ?? null]);

test('a finding is still there when its error comes again; where only nothing changed at its step no more than that is said, because a mend may show elsewhere', () => {
  assert.deepEqual(isOf(keep(walk(), undefined, { findings: [finding()] }), walk()), [['same', null]]);
  const bad = walk({ steps: { 3: { errors: ['500 POST /api/x'] } } }), kept = keep(bad, bad, { findings: [finding()] });
  assert.deepEqual(isOf(kept, bad), [['there', null]]);
  const apart = (now) => verdict(kept, new Map([['s1', [now]]]), { fresh: false }).findings.map((f) => f.is);
  assert.deepEqual([apart(bad), apart(walk())], [['there'], ['gone']]);
});
test('a finding is gone when the words that it quotes, or its error, do not come any more and the way passed', () => {
  const now = walk({ steps: { 3: { lines: [...CARD, '050-0000417', 'This number is not whole'] } } });
  assert.deepEqual(isOf(keep(walk(), undefined, { findings: [finding()] }), now, now), [['gone', 'words']]);
  const bad = walk({ steps: { 3: { errors: ['500 POST /api/x'] } } });
  assert.deepEqual(isOf(keep(bad, bad, { findings: [finding({ quotes: [] })] }), walk(), walk()), [['gone', 'error']]);
});
test('a finding is not called gone when only something beside it changed, or its picture alone: somebody has to look', () => {
  const now = walk({ steps: { 3: { lines: [...CARD, '050-0000417', 'Saved', 'at the office too'] } } });
  assert.deepEqual(isOf(keep(walk(), undefined, { findings: [finding()] }), now, now), [['changed', 'words']]);
  const print = (n) => ({ steps: { 3: { print: Buffer.alloc(9216, n).toString('base64') } } });
  assert.deepEqual(isOf(keep(walk(print(200)), undefined, { findings: [finding()] }), walk(print(90))), [['changed', 'picture']]);
  assert.deepEqual(isOf(keep(walk(print(200)), walk(print(90)), { findings: [finding()] }), walk(print(90))), [['same', null]], 'a picture that is never the same twice says nothing');
});
test('a finding is never gone when the way stopped before it, when no way leads to it, or when its way could not be kept so far', () => {
  const stopped = walk({ stopped: { step: 1, kind: 'gone', words: '101', now: [] } });
  assert.deepEqual(isOf(keep(walk(), undefined, { findings: [finding()] }), stopped, stopped), [['unreached', 'stopped']]);
  assert.deepEqual(isOf(keep(walk(), undefined, { findings: [finding({ way: null, step: null })] }), walk()), [['unreached', 'noway']]);
  const short = walk({ stopped: { step: 2, kind: 'other', words: '' } });
  assert.deepEqual(isOf(keep(short, short, { findings: [finding()] }), short), [['unreached', 'cannot']]);
  const here = walk({ stopped: { step: 3, kind: 'gone', words: 'Save', now: [] } });
  assert.deepEqual(isOf(keep(walk(), undefined, { findings: [finding()] }), here, here), [['changed', 'stopped']], 'its own button is not there: somebody has to look');
});
test('of a finding that is tied to a person and to no step, only a way with no change at all says that nothing changed', () => {
  const kept = keep(walk(), undefined, { findings: [finding({ step: null })] });
  assert.deepEqual(isOf(kept, walk()), [['same', null]]);
  const other = walk({ steps: { 1: { lines: ['Call 101', 'Telephone', 'Save'] } } });
  assert.deepEqual(isOf(kept, other, other), [['changed', 'words']]);
});

test('a screen that is empty when it is opened again is told once, as an empty screen and not as words that went', () => {
  const bare = { '/': { first: HOME, lines: HOME }, '/#call/101': { first: [], lines: [] } };
  const said = told(keep(), walk({ again: bare }), walk({ again: bare }));
  assert.deepEqual([said.faults.map((f) => [f.kind, f.at]), said.words], [[['lost', '/#call/101'], ['empty', '/#call/101']], []]);
  const both = walk({ again: bare, steps: { 3: { lines: [] } } });
  assert.deepEqual(told(keep(), both, both).faults.filter((f) => f.kind === 'empty').length, 1);
});

const sends = (...lists) => walk({ steps: Object.fromEntries(lists.map((calls, i) => [i, { calls }])) });
const ADD = 'add_to_cart|dataLayer', SAVE = 'POST /api/calls/#/phone';
const counted = (said) => said.counts.map((c) => [c.kind, c.name, c.was, c.now]);

test('a count of visitors that does not go out any more is told with its step, and so is one that goes out twice', () => {
  const kept = keep(sends([], [ADD], [], [SAVE])), silent = told(kept, sends([], [], [], [SAVE]), sends([], [], [], [SAVE]));
  assert.deepEqual([counted(silent), silent.counts[0].step, silent.counts[0].job], [[['silent', ADD, 1, 0]], 1, 'phone']);
  assert.equal(tells(silent), true);
  assert.deepEqual(counted(told(kept, sends([], [ADD, ADD], [], [SAVE]), sends([], [ADD], [ADD], [SAVE]))), [['more', ADD, 1, 2]], 'wherever the second one falls');
  assert.deepEqual(counted(told(keep(sends([], [ADD, ADD])), sends([], [ADD]), sends([], [ADD]))), [['fewer', ADD, 2, 1]]);
  assert.deepEqual(counted(told(kept, sends([], [ADD], [], [SAVE]))), []);
});

test('what goes out by the clock, once in two walks, or under a new address is not told', () => {
  assert.deepEqual(counted(told(keep(sends([ADD]), sends([ADD, ADD])), sends([]), sends([ADD, ADD, ADD]))), [], 'the walks of one version do not agree');
  assert.deepEqual(counted(told(keep(sends([ADD])), sends([ADD, ADD]), sends([ADD]))), [], 'once of two');
  const beat = 'POST /beat';
  assert.deepEqual(counted(told(keep(sends([beat], [], [beat])), sends([beat], [beat], [], [beat]), sends([beat], [beat], [], [beat]))), [], 'a page that sends every half a minute sends more on a slow day');
  assert.deepEqual(counted(told(keep(sends([SAVE])), sends(['PUT /api/phone/#']), sends(['PUT /api/phone/#']))), [], 'the same save under another address');
  assert.deepEqual(counted(told(keep(sends([])), sends([ADD]), sends([ADD]))), [], 'one that is new was put there by the owner');
  const renamed = told(keep(sends([ADD])), sends(['AddToCart|dataLayer']), sends(['AddToCart|dataLayer']));
  assert.deepEqual([counted(renamed), renamed.counts[0].other], [[['silent', ADD, 1, 0]], ['AddToCart|dataLayer']], 'one that has a new name is told with it');
});

test('in a way that stopped only what surely had to go out until then is missed', () => {
  const kept = keep(sends([], [ADD], [], [SAVE])), stop = (step, ...lists) => { const w = sends(...lists); return { ...w, steps: w.steps.slice(0, step), again: null, stopped: { step, kind: 'gone', words: 'Save', now: [] } }; };
  assert.deepEqual(counted(told(kept, stop(3, [], [], []), stop(3, [], [], []))), [['silent', ADD, 1, 0]]);
  assert.deepEqual(counted(told(kept, stop(2, [], []), stop(2, [], []))), [], 'it may still have been on its way');
});

test('what goes out when an address opens is held against the same address, and told once', () => {
  const opens = (calls) => walk({ again: { '/': { first: HOME, lines: HOME, calls }, '/#call/101': { first: CARD, lines: [...CARD, '050-0000417'], calls } } });
  const said = told(keep(opens(['page_view|gtag'])), opens([]), opens([]));
  assert.deepEqual([counted(said), said.counts[0].at], [[['silent', 'page_view|gtag', 1, 0]], '/']);
});

test('a finding behind the end of what could be kept was not lost by the change', () => {
  const cut = walk({ stopped: { step: 1, kind: 'gone', words: '101', now: [] } }), kept = keep(cut, cut, { findings: [{ id: 'U1', title: 'x', way: 's1', step: 3, quotes: [] }] });
  assert.deepEqual(verdict(kept, new Map()).findings.map((f) => [f.is, f.why]), [['unreached', 'cannot']]);
});

test('a button that has to be scrolled to now is told, and not when one had to scroll for it in the version before', () => {
  const far = walk({ steps: { 3: { moved: true } } });
  assert.deepEqual(told(keep(), far, far).moved.map((m) => [m.step, m.words]), [[3, 'Save']]);
  // the first walk of a keep learns, and never says so: the second one does
  assert.deepEqual(told(keep(walk(), far), far, far).moved, []);
});

test('a call that the product refused before, and that is not sent any more, is a mend and no loss; a good one beside it that went too is told', () => {
  const refused = (walk) => ({ ...walk, steps: walk.steps.map((s, i) => (i === 2 ? { ...s, errors: [`422 ${SAVE}`] } : s)) });
  const kept = keep(refused(sends([], [], [SAVE], [SAVE]))), said = told(kept, sends([], [], [], [SAVE]), sends([], [], [], [SAVE]));
  assert.deepEqual([counted(said), said.mended.map((m) => m.text)], [[], [`422 ${SAVE}`]]);
  assert.deepEqual(counted(told(kept, sends([]), sends([]))), [['silent', SAVE, 2, 0]]);
});

const TOAST = 'The coupon works', at = (change) => walk({ steps: Object.fromEntries(Object.entries(change).map(([i, more]) => [i, { lines: [...walk().steps[i].lines, ...(more.lines ?? [])], ...(more.passed ? { passed: more.passed } : {}) }])) });
const written = (said) => said.words.map((w) => [w.gone, w.came]);

test('a message that goes away by itself is no other word when a slow computer looked too late for it, before or after', () => {
  const late = at({ 2: { passed: [TOAST] } }), seen = at({ 2: { lines: [TOAST] } });
  assert.deepEqual(written(told(keep(late), seen, seen)), [], 'it was missed in the version before');
  assert.deepEqual(written(told(keep(seen), late, late)), [], 'it is missed now');
  assert.deepEqual(written(told(keep(seen), at({ 3: { passed: [TOAST] } }), at({ 1: { passed: [TOAST] } }))), [], 'it came a step sooner or later');
  assert.deepEqual(written(told(keep(seen), walk(), walk())), [[[TOAST], []]], 'one that never comes any more is told');
  assert.deepEqual(written(told(keep(), seen, seen)), [[[], [TOAST]]], 'and so is a new one');
});

test('a message that is still there at the next step, only because it was quicker there, is no other word; a row that does not go is', () => {
  const short = at({ 2: { lines: [TOAST] } }), long = at({ 1: {}, 2: { lines: [TOAST] }, 3: { lines: [TOAST] } }), end = (w, lines) => ({ ...w, end: { lines } });
  assert.deepEqual(written(told(keep(end(short, CARD)), end(long, CARD), end(long, CARD))), [], 'it went after the last step');
  assert.deepEqual(written(told(keep(end(long, CARD)), end(short, CARD), end(short, CARD))), []);
  assert.deepEqual(written(told(keep(end(short, CARD)), end(long, [...CARD, TOAST]), end(long, [...CARD, TOAST]))), [[[], [TOAST]]], 'it stays');
});

test('a finding that quotes a message which goes away by itself is not gone because nobody looked in time', () => {
  const seen = walk(), late = walk({ steps: { 3: { lines: [...CARD, '050-0000417'], passed: ['Saved'] } } });
  assert.deepEqual(isOf(keep(seen, undefined, { findings: [finding()] }), late, late), [['same', null]]);
  const never = walk({ steps: { 3: { lines: [...CARD, '050-0000417'] } } });
  assert.deepEqual(isOf(keep(late, undefined, { findings: [finding()] }), never, never), [['gone', 'words']], 'it was seen before, if only for a moment');
});
