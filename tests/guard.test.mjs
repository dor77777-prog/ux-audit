// The guard without a browser: a way out of what was written down of a person, what is compared, and what is told of it.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { audit, bench } from './audit-bench.mjs';
import { encode } from '../skills/ux-audit/scripts/lib/person/png.mjs';
import { keepWays, patchOf, samePatch, storedWays, waysOf } from '../skills/ux-audit/scripts/lib/ways.mjs';

/** A picture of one color with a dark square in it, so that two of them are told apart by their bytes. */
export function picture(width, height, dark = []) {
  const data = Buffer.alloc(width * height * 4, 255);
  for (const [x, y, w, h] of dark) for (let v = y; v < y + h; v += 1) for (let u = x; u < x + w; u += 1) data.fill(0, (v * width + u) * 4, (v * width + u) * 4 + 3);
  return encode({ width, height, data });
}

function folder(t) {
  const run = mkdtempSync(path.join(tmpdir(), 'ux guard בדיקה '));
  t.after(() => rmSync(run, { recursive: true, force: true }));
  for (const name of ['shots', 'results', 'people']) mkdirSync(path.join(run, name));
  const put = (name, data) => { mkdirSync(path.dirname(path.join(run, name)), { recursive: true }); writeFileSync(path.join(run, name), typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data)); };
  put('run.json', { language: 'en' });
  return { run, put, shot: (name) => path.join(run, 'shots', name) };
}
const time = (n) => new Date(Date.UTC(2026, 11, 30, 9, 0, n)).toISOString();
const session = (n, more = {}) => ({ at: time(n), device: 'phone', hands: 'both', zoom: 100, dark: false, address: 'http://localhost:4600/#calls', origins: ['http://localhost:4600'], signedIn: false, ...more });
const person = (member, sessions, entries, between = []) => ({ member, sessions, outside: [], between, jobs: [{ name: 'one', device: 'phone', hands: 'both', entries, end: { how: 'done', sentence: '' } }] });

test('a way holds what was done and in which order, and not what was only looked at or touched nothing', (t) => {
  const { run, put } = folder(t);
  put('people/s1/record.json', {
    ...person('s1', [session(0), session(50, { signedIn: true })], [
      { at: time(1), act: 'begin' }, { at: time(2), act: 'press', words: 'Save', note: 'stands in 2 places' }, { at: time(3), act: 'press', point: '40,50' },
      { at: time(4), act: 'press', words: 'Gone', note: 'not in the picture' }, { at: time(5), act: 'look' }, { at: time(6), act: 'note', note: 'I expected more' },
      { at: time(7), act: 'type', text: 'Dana', over: true }, { at: time(8), act: 'type', text: 'x', note: 'no field was open' }, { at: time(9), act: 'key', key: 'Tab', times: 3 },
      { at: time(10), act: 'choose', what: 'Blue' }, { at: time(11), act: 'press', words: 'Order', point: '9,9', twice: true }, { at: time(12), act: 'answer', way: 'ok', text: 'yes' }, { at: time(13), act: 'wait', seconds: 3 },
    ], [{ at: time(1), act: 'open' }, { at: time(40), act: 'fill-secret', from: 'DANA_PASSWORD', pad: true }]),
  });
  const [way, ...none] = waysOf(run).ways;
  assert.equal(none.length, 0);
  assert.deepEqual(way.steps.map((s) => s.act), ['open', 'press', 'type', 'key', 'choose', 'press', 'answer', 'wait', 'fill-secret', 'open']);
  assert.equal(way.steps[0].path, '/#calls');
  assert.equal(way.steps[0].device, 'phone');
  assert.deepEqual(way.steps[2], { act: 'type', job: 'one', text: 'Dana', over: true });
  assert.deepEqual(way.steps[5], { act: 'press', job: 'one', words: 'Order', point: '9,9', twice: true });
  assert.deepEqual(way.steps[8], { act: 'fill-secret', from: 'DANA_PASSWORD', pad: true });
  assert.equal(way.signedIn, true);
});

test('a press on one of several that are called the same keeps their name: the hands said it a moment before', (t) => {
  const { run, put } = folder(t);
  put('people/s1/record.json', person('s1', [session(0)], [
    { at: time(1), act: 'press', words: 'Approve', note: 'stands in 2 places' }, { at: time(2), act: 'press', point: '40,50' }, { at: time(3), act: 'press', point: '70,80' },
    { at: time(4), act: 'press', words: 'Refuse', note: 'stands in 2 places' }, { at: time(5), act: 'scroll', way: 'down' }, { at: time(6), act: 'press', point: '1,2' },
  ]));
  assert.deepEqual(waysOf(run).ways[0].steps.filter((s) => s.act === 'press').map((s) => [s.words, s.several]), [['Approve', true], [undefined, undefined], [undefined, undefined]]);
});

test('the people of one flow are one chain, in the order they came; everybody else stands alone', (t) => {
  const { run, put } = folder(t);
  const press = (n) => [{ at: time(n), act: 'press', words: 'Go' }];
  put('people/flow1-b/record.json', person('flow1-b', [session(30)], press(31)));
  put('people/flow1-a/record.json', person('flow1-a', [session(10)], press(11)));
  put('people/p1-a/record.json', person('p1-a', [session(0)], press(1)));
  assert.deepEqual(waysOf(run).ways.map((w) => [w.id, w.chain]), [['p1-a', 'p1-a'], ['flow1-a', 'flow1'], ['flow1-b', 'flow1']]);
});

test('what may be a password or a key is not kept in a way', (t) => {
  const { run, put } = folder(t);
  put('people/s1/record.json', person('s1', [session(0)], [
    { at: time(1), act: 'press', words: 'סיסמה' }, { at: time(2), act: 'type', text: 'horse battery' }, { at: time(3), act: 'press', words: 'Name' }, { at: time(4), act: 'type', text: 'dana+7@example.com' },
    { at: time(5), act: 'type', text: 'Kq7!vR29xLp' }, { at: time(6), act: 'type', text: '050-0000417' }, { at: time(7), act: 'type', text: 'TAVLIN10' },
  ]));
  const typed = waysOf(run).ways[0].steps.filter((s) => s.act === 'type');
  assert.deepEqual(typed.map((s) => s.text ?? 'hidden'), ['hidden', 'dana+7@example.com', 'hidden', '050-0000417', 'TAVLIN10']);
  assert.ok(typed[0].hidden && !JSON.stringify(waysOf(run)).includes('horse'));
});

test('a finding is tied to the step where it was seen: by the name of its picture, by its bytes, by the note it was made of, and through the checker', (t) => {
  const { run, put, shot } = folder(t);
  const [one, two, three] = [[2, 2, 4, 4], [20, 2, 4, 4], [2, 20, 4, 4]].map((d) => picture(60, 40, [d]));
  put('shots/s1-001.png', one);
  put('shots/s1-002.png', two);
  put('shots/s1-003.png', three);
  put('shots/S1-01.png', two); // the copy that the tester made
  put('people/s1/record.json', person('s1', [session(0)], [
    { at: time(1), act: 'begin', after: shot('s1-001.png') }, { at: time(2), act: 'press', words: 'Save', after: shot('s1-002.png') }, { at: time(3), act: 'key', key: 'Enter' }, { at: time(4), act: 'look', after: shot('s1-003.png') },
  ]));
  put('people/s2/record.json', person('s2', [session(0)], [{ at: time(1), act: 'press', words: 'Go' }]));
  put('results/S1.json', { id: 'S1', stops: [{ got: 'x', picture: 'shots/s1-003.png' }] });
  put('results/S2.json', { id: 'S2', stops: [{ got: 'y' }] });
  put('results/check-1.json', { claims: [{ id: 'C1', of: ['S1:1'] }] });
  const finding = (id, more) => ({ id, title: 'It says "Saved" and it is not', happened: 'The line "050-0000417" went.', priority: 'P1', state: 'new', ...more });
  put('audit.json', { scenarios: [{ id: 'S1', goal: 'Keep the phone' }], findings: [
    finding('U1', { evidence: ['shots/s1-001.png'] }), finding('U2', { evidence: ['shots/S1-01.png'] }), finding('U3', { from: ['S1:1'] }), finding('U4', { from: ['check-1:C1'] }),
    finding('U5', { from: ['S2:1'] }), finding('U6', { from: ['code:1'] }), finding('U7', { state: 'fixed', evidence: ['shots/s1-001.png'] }),
  ] });
  const { ways, findings } = waysOf(run);
  assert.equal(ways.find((w) => w.id === 's1').asks, 'Keep the phone');
  assert.deepEqual(findings.map((f) => [f.id, f.way, f.step]), [['U1', 's1', 0], ['U2', 's1', 1], ['U3', 's1', 2], ['U4', 's1', 2], ['U5', 's2', null], ['U6', null, null]]);
  assert.deepEqual(findings[0].quotes, ['Saved', '050-0000417']);
});

test('the marks of an acronym are no quotation', (t) => {
  const { run, put } = folder(t);
  put('people/s1/record.json', person('s1', [session(0)], [{ at: time(1), act: 'press', words: 'Go' }]));
  put('audit.json', { findings: [{ id: 'U1', title: 'מעל 300 ש״ח כתוב "מחכה לאישור", וגם ״סה״כ 45״', happened: '', state: 'new', from: ['S1:1'] }] });
  assert.deepEqual(waysOf(run).findings[0].quotes, ['מחכה לאישור', 'סה״כ 45']);
});

test('the picture around a point says whether the same thing stands there', () => {
  const data = (dark) => ({ width: 200, height: 100, data: (() => { const d = Buffer.alloc(200 * 100 * 4, 255); for (const [x, y, w, h] of dark) for (let v = y; v < y + h; v += 1) for (let u = x; u < x + w; u += 1) d.fill(0, (v * 200 + u) * 4, (v * 200 + u) * 4 + 3); return d; })() });
  const word = data([[80, 45, 6, 12], [90, 45, 3, 12], [100, 45, 9, 4]]), other = data([[74, 45, 3, 12], [84, 50, 12, 7], [108, 45, 6, 12]]);
  const kept = patchOf(word, 95, 50);
  assert.ok(samePatch(kept, patchOf(word, 95, 50)));
  assert.ok(samePatch(kept, patchOf(data([[80, 45, 6, 12], [90, 45, 3, 12], [100, 45, 9, 4], [130, 40, 1, 18]]), 95, 50)), 'a cursor that blinks beside it is nothing');
  assert.ok(!samePatch(kept, patchOf(other, 95, 50)));
  assert.ok(!samePatch(kept, patchOf(data([]), 95, 50)));
});

test('tidy lets the records go and leaves the ways; a run without records leaves none', (t) => {
  const b = bench(t), run = b.whole(audit());
  b.files({ 'people/s1/record.json': person('s1', [session(0)], [{ at: time(1), act: 'press', words: 'Save' }]) }, run);
  b.tool('tidy', run);
  assert.ok(!existsSync(path.join(run, 'people')));
  assert.equal(storedWays(run).ways[0].steps[1].words, 'Save');
  b.tool('tidy', run);
  assert.ok(existsSync(path.join(run, 'ways', 'ways.json')), 'a second tidy takes nothing of it');
  const other = bench(t), bare = other.whole(audit());
  other.tool('tidy', bare);
  assert.ok(!readdirSync(bare).includes('ways'));
  assert.equal(storedWays(bare), null);
});

test('a record that is not whole does not stop the tidying, and it is said', (t) => {
  const b = bench(t), run = b.whole(audit());
  b.files({ 'people/s1/record.json': '{"member": "s1", ' }, run);
  assert.match(b.tool('tidy', run), /the ways of the people were not kept[^\n]*record\.json/);
  assert.ok(!existsSync(path.join(run, 'people')));
});

test('of a place that real people use no way is kept', (t) => {
  const { run, put } = folder(t);
  put('people/s1/record.json', person('s1', [session(0, { address: 'https://shop.example/', origins: ['https://shop.example'] })], [{ at: time(1), act: 'press', words: 'Go' }]));
  assert.equal(keepWays(run), 0);
  assert.ok(!existsSync(path.join(run, 'ways')));
  put('run.json', { places: { 'https://shop.example': { is: 'trial' } } });
  assert.equal(keepWays(run), 1);
  assert.equal(JSON.parse(readFileSync(path.join(run, 'ways', 'ways.json'), 'utf8')).ways.length, 1);
});

test('a signature is a step of the way, one where no box stood is none, and a file that came of a step is written beside it by its kind', (t) => {
  const { run, put } = folder(t);
  put('people/s1/record.json', person('s1', [session(0)], [
    { at: time(1), act: 'sign', words: 'Sign here' }, { at: time(2), act: 'sign', words: 'Nowhere', note: 'no box to sign' }, { at: time(3), act: 'sign', point: '40,50' },
    { at: time(4), act: 'press', words: 'Get the slip', gave: ['pdf'] }, { at: time(5), act: 'press', words: 'Get the list' }, { at: time(6), act: 'look', gave: ['csv'] },
  ]));
  const [way] = waysOf(run).ways;
  assert.deepEqual(way.steps.slice(1).map((s) => [s.act, s.words, s.point, s.gave]), [['sign', 'Sign here', undefined, undefined], ['sign', undefined, '40,50', undefined], ['press', 'Get the slip', undefined, ['pdf']], ['press', 'Get the list', undefined, ['csv']]]);
});
