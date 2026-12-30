// What a finished audit leaves on the disk: the report and what it stands on, and not the thousands of pictures and copies it was made with.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readdirSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { audit, bench } from './audit-bench.mjs';
import { passwordOf } from '../skills/ux-audit/scripts/lib/person/passwords.mjs';

/** A run with all that agents leave in it: pictures that no finding shows, a copy of the project, secrets, saved entries. */
function used(b, run) {
  b.files({ 'shots/S1-02.png': 'x'.repeat(3_000_000), 'copy/server.js': 'x', 'copy/node_modules/a/index.js': 'x', 'secrets.env': 'A=1', 'people/a/state.json': '{}', 'tmp/draft.json': '{}', 'server.log': 'x', 'results/S1.json': '{"id": "S1"}', 'cards/S1.md': 'x', 'cast.json': '[]' }, run);
}

test('after its report a run keeps what the report stands on, and lets go of everything else', (t) => {
  const b = bench(t), run = b.whole(audit());
  used(b, run);
  passwordOf(run, 'owner');
  assert.ok(existsSync(path.join(run, 'passwords.json')));
  const says = b.tool('tidy', run);
  assert.deepEqual(readdirSync(run).sort(), ['audit.json', 'cards', 'cast.json', 'plan.md', 'report.html', 'results', 'run.json', 'shots']);
  assert.deepEqual(readdirSync(path.join(run, 'shots')), ['S1-01.png']);
  assert.match(says, /3 MB/);
  b.tool('report', run); // the page can be made again from what stayed
  assert.match(b.tool('tidy', run), /nothing/);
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
