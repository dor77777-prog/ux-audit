// The file of a story: whoever plays one by hand and whoever walks one without a model write into it by the same two functions.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { SKILL } from './audit-bench.mjs';
import { addTo, readStory, storiesOf } from '../skills/ux-audit/scripts/lib/story-keep.mjs';

const runIn = (t) => { const at = mkdtempSync(path.join(tmpdir(), 'ux story הרצה ')); t.after(() => rmSync(at, { recursive: true, force: true })); return at; };
const OPEN = { kind: 'open', day: 1, record: 'הזמנה 1042', turn: 'ordinary' };

test('a story is what happened in it, one after the other: what was written stays, and each thing keeps its number', (t) => {
  const run = runIn(t);
  assert.equal(readStory(run, 'S1'), null);
  addTo(run, 'S1', OPEN);
  const said = addTo(run, 'S1', [{ kind: 'did', day: 1, did: 'נפתחה הזמנה' }, { kind: 'owes', day: 1, line: 'pay', who: 'לקוח', to: 'משרד', what: 'לשלם', amount: 120 }]);
  assert.deepEqual(said.events.map((e) => [e.at, e.kind]), [[1, 'open'], [2, 'did'], [3, 'owes']]);
  assert.deepEqual(readStory(run, 'S1'), said);
  assert.equal(readStory(run, 'S1').events[2].amount, 120);
  assert.ok(existsSync(path.join(run, 'story', 'S1.json')));
});

test('what is added may be told from what stands there, and nothing is added when there is nothing to add', (t) => {
  const run = runIn(t);
  addTo(run, 'S1', OPEN);
  addTo(run, 'S1', (story) => ({ kind: 'did', day: 2, did: `after ${story.events.length}` }));
  assert.equal(readStory(run, 'S1').events[1].did, 'after 1');
  const before = readFileSync(path.join(run, 'story', 'S1.json'), 'utf8');
  addTo(run, 'S1', () => []);
  assert.equal(readFileSync(path.join(run, 'story', 'S1.json'), 'utf8'), before);
});

test('a story begins once, and nothing is added to one that was not begun', (t) => {
  const run = runIn(t);
  assert.throws(() => addTo(run, 'S1', { kind: 'did', day: 1, did: 'x' }), /S1: no such story/);
  addTo(run, 'S1', OPEN);
  assert.throws(() => addTo(run, 'S1', OPEN), /S1 stands already/);
});

test('its name becomes the name of a file, so it is capital letters and a number, and no name that Windows keeps for itself', (t) => {
  const run = runIn(t);
  for (const id of ['', 's1', '../S1', 'S1/2', 'S', '1', 'S1 ', 'COM1', 'LPT3', 'סיפור1', undefined]) assert.throws(() => addTo(run, id, OPEN), /a story is called by capital letters and a number/, String(id));
  assert.ok(!existsSync(path.join(run, 'story')) || !readdirSync(path.join(run, 'story')).some((f) => f.endsWith('.json')));
  for (const id of ['S1', 'R140', 'WALK7']) addTo(run, id, OPEN);
  assert.deepEqual(storiesOf(run).stories.map((s) => s.id), ['R140', 'S1', 'WALK7']);
});

test('all the stories of a run come in the order of their numbers, and one that is not whole is named and stops nobody', (t) => {
  const run = runIn(t);
  assert.deepEqual(storiesOf(run), { stories: [], broken: [] });
  for (const id of ['S10', 'S2']) addTo(run, id, OPEN);
  mkdirSync(path.join(run, 'story'), { recursive: true });
  writeFileSync(path.join(run, 'story', 'S3.json'), '{"id": "S3", ');
  writeFileSync(path.join(run, 'story', 'S4.json'), '{"id": "S4"}');
  const all = storiesOf(run);
  assert.deepEqual(all.stories.map((s) => s.id), ['S2', 'S10']);
  assert.deepEqual(all.broken, ['story/S3.json', 'story/S4.json']);
  assert.throws(() => readStory(run, 'S3'), /S3\.json is not whole JSON/);
});

test('a kind that only another command knows is kept as it was written', (t) => {
  const run = runIn(t);
  addTo(run, 'R1', { ...OPEN, by: 'walk' });
  addTo(run, 'R1', { kind: 'looked', day: 1, seen: { '/orders': 'open' } });
  assert.deepEqual(readStory(run, 'R1').events[1], { at: 2, kind: 'looked', day: 1, seen: { '/orders': 'open' } });
});

test('several who write into one story at the same moment lose nothing', async (t) => {
  const run = runIn(t), lib = pathToFileURL(path.join(SKILL, 'scripts', 'lib', 'story-keep.mjs')).href;
  addTo(run, 'S1', OPEN);
  const code = (n) => `import { addTo } from ${JSON.stringify(lib)}; addTo(${JSON.stringify(run)}, 'S1', { kind: 'did', day: 1, did: 'a ${n}' });`;
  await Promise.all(Array.from({ length: 6 }, (_, n) => new Promise((done, fail) => { execFile(process.execPath, ['--input-type=module', '-e', code(n)], (error) => (error ? fail(error) : done())); })));
  const { events } = readStory(run, 'S1');
  assert.deepEqual(events.map((e) => e.at), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(events.slice(1).map((e) => e.did).sort(), ['a 0', 'a 1', 'a 2', 'a 3', 'a 4', 'a 5']);
});
