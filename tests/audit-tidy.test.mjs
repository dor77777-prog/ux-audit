// What a finished audit leaves on the disk: the report and what it stands on, and not the thousands of pictures and copies it was made with.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { audit, bench } from './audit-bench.mjs';
import { passwordOf } from '../skills/ux-audit/scripts/lib/person/passwords.mjs';

/** What the hands write down of somebody who came in with papers to give, or without. */
const came = (run, files) => ({ 'people/dana/record.json': JSON.stringify({ member: 'dana', run, sessions: [{ at: '2026-12-31T04:00:00.000Z', device: 'phone', hands: 'both', zoom: 100, address: 'http://localhost:4810/', origins: ['http://localhost:4810'], signedIn: false, ...(files ? { files } : {}) }], between: [], jobs: [{ name: 'attach', at: '2026-12-31T04:00:01.000Z', patience: { moves: 60, wrong: 4 }, moves: 2, wrong: 0, entries: [{ at: '2026-12-31T04:00:02.000Z', act: 'press', words: 'Attach a document' }, { at: '2026-12-31T04:00:03.000Z', act: 'choose', what: 'card.png' }], end: { how: 'done', sentence: 'x', at: '2026-12-31T04:00:04.000Z' } }] }) });

/** A run with all that agents leave in it: pictures that no finding shows, a copy of the project, secrets, saved entries. */
function used(b, run) {
  b.files({ 'shots/S1-02.png': 'x'.repeat(3_000_000), 'copy/server.js': 'x', 'copy/node_modules/a/index.js': 'x', 'secrets.env': 'A=1', 'people/a/state.json': '{}', 'tmp/draft.json': '{}', 'server.log': 'x', 'results/S1.json': '{"id": "S1"}', 'cards/S1.md': 'x', 'cast.json': '[]', 'acts/desk.json': '{}' }, run);
}

test('after its report a run keeps what the report stands on, and lets go of everything else', (t) => {
  const b = bench(t), run = b.whole(audit());
  used(b, run);
  passwordOf(run, 'owner');
  assert.ok(existsSync(path.join(run, 'passwords.json')));
  const says = b.tool('tidy', run);
  assert.deepEqual(readdirSync(run).sort(), ['acts', 'audit.json', 'cards', 'cast.json', 'plan.md', 'report.html', 'results', 'run.json', 'shots']);
  assert.deepEqual(readdirSync(path.join(run, 'shots')), ['S1-01.png']);
  assert.match(says, /3 MB/);
  b.tool('report', run); // the page can be made again from what stayed
  assert.match(b.tool('tidy', run), /nothing/);
});

test('what was read at each step of the routes goes, and the table of the walk stays', (t) => {
  const b = bench(t), run = b.whole(audit());
  b.files({ 'tables/walk-desk-1.json': '{"command": "walk", "walked": [1]}', 'tables/walk-moments.jsonl': '{}' }, run);
  b.tool('tidy', run);
  assert.deepEqual(readdirSync(path.join(run, 'tables')), ['walk-desk-1.json']);
});

test('the papers that somebody of the run gave stay with the ways: the guard gives them again when it walks there', (t) => {
  const b = bench(t), run = b.whole(audit());
  b.files({ ...came(run, path.join(run, 'papers')), 'papers/card.png': 'x', 'papers/papers.json': '[]' }, run);
  b.tool('tidy', run);
  assert.deepEqual([existsSync(path.join(run, 'people')), readdirSync(path.join(run, 'papers')).sort()], [false, ['card.png', 'papers.json']]);
  /* and once more, when nothing but the kept ways tells of it */
  b.tool('tidy', run);
  assert.ok(existsSync(path.join(run, 'papers/card.png')));
});

test('papers that nobody was given go', (t) => {
  const b = bench(t), run = b.whole(audit());
  b.files({ ...came(run), 'papers/card.png': 'x' }, run);
  b.tool('tidy', run);
  assert.ok(!existsSync(path.join(run, 'papers')));
});

test('a run with no report yet is left whole: an audit that was cut goes on from it', (t) => {
  const b = bench(t), run = b.start();
  b.fill(run, audit());
  used(b, run);
  assert.match(b.refused('tidy', run), /report/);
  assert.ok(existsSync(path.join(run, 'copy', 'server.js')));
});

test('with no run named every reported run of the project is tidied, and one that is open stays', (t) => {
  const b = bench(t), one = b.whole(audit()), open = b.start();
  used(b, one);
  used(b, open);
  b.tool('tidy');
  assert.ok(!existsSync(path.join(one, 'copy')) && existsSync(path.join(open, 'copy')));
});

test('what a link in a run points at is not touched, only the link goes', { skip: process.platform === 'win32' && 'a link asks for rights there' }, (t) => {
  const b = bench(t), run = b.whole(audit()), far = path.join(b.root, 'far');
  mkdirSync(far);
  writeFileSync(path.join(far, 'theirs.txt'), 'x');
  symlinkSync(far, path.join(run, 'node_modules'));
  b.tool('tidy', run);
  assert.ok(existsSync(path.join(far, 'theirs.txt')) && !existsSync(path.join(run, 'node_modules')));
});

test('a new run says when those before it hold much that no report needs', (t) => {
  const b = bench(t), run = b.whole(audit());
  assert.doesNotMatch(b.tool('start', '--mode', 'quick'), /tidy/);
  b.files({ 'shots/big.png': 'x'.repeat(60_000_000) }, run);
  assert.match(b.tool('start', '--mode', 'quick'), /57 MB.*audit\.mjs tidy/);
});

test('a file that the product made goes the way the pictures go: one that the report names stays, the others go, and none of them is in the page', (t) => {
  const data = audit();
  data.findings[0].happened += ' The page that came out (files/dana-1.pdf) lacks the sum.';
  const b = bench(t), run = b.whole(data);
  b.files({ 'files/dana-1.pdf': '%PDF-1.4 kept', 'files/dana-2.pdf': '%PDF-1.4 SECRETWORDS', 'papers/card-1.pdf': '%PDF-1.4', 'papers/papers.json': '[]' }, run);
  b.tool('report', run);
  assert.doesNotMatch(readFileSync(path.join(run, 'report.html'), 'utf8'), /SECRETWORDS|data:application\/pdf/);
  b.tool('tidy', run);
  assert.deepEqual(readdirSync(path.join(run, 'files')), ['dana-1.pdf']);
  assert.ok(!existsSync(path.join(run, 'papers')), 'the papers were made to be given, and no report needs them');
});
