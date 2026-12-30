// In a real place one record of a kind is made, removed and seen gone, before a second one is: nothing is left there that nobody can take away.
import assert from 'node:assert/strict';
import { appendFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { bench } from './audit-bench.mjs';
import { levelOf } from '../skills/ux-audit/scripts/lib/real.mjs';

const SHOP = 'https://shop.example.com', CALL = 'POST /api/calls';
const wrote = (run, row) => appendFileSync(path.join(run, 'made.jsonl'), `${JSON.stringify(row)}\n`);
const call = (id, more = {}) => ({ made: CALL, path: '/api/calls', id, origin: SHOP, by: 's1', ...more });
const opened = (t) => {
  const b = bench(t), run = b.start();
  b.tool('place', SHOP, '--may', `${CALL}, POST /api/notes`, '--mark', 'check 7', '--says', 'the owner');
  return { b, run };
};

test('a second record of a kind waits until the first was seen gone', (t) => {
  const { b, run } = opened(t);
  assert.deepEqual(levelOf(run, SHOP).waits ?? [], []);
  wrote(run, call('17'));
  assert.deepEqual(levelOf(run, SHOP).waits, [CALL]);
  wrote(run, { made: 'POST /api/notes', path: '/api/notes', id: '3', origin: SHOP, by: 's1', in: [{ path: '/api/calls', id: '17' }] });
  assert.deepEqual(levelOf(run, SHOP).waits, [CALL], 'what came into being in a record of the check goes with it');
  wrote(run, { erased: '17', path: '/api/calls', origin: SHOP, by: 's1' });
  assert.deepEqual(levelOf(run, SHOP).waits, [CALL], 'pressing "erase" is not to have seen it gone');
  b.tool('made', 'gone', 'M1', 'searched for the mark, nothing');
  assert.deepEqual(levelOf(run, SHOP).waits ?? [], []);
  wrote(run, call('18'));
  assert.deepEqual(levelOf(run, SHOP).waits ?? [], [], 'it is known now that a call can be removed');
});

test('one that stays does not open the way for more, and only the words of the person do', (t) => {
  const { b, run } = opened(t);
  wrote(run, call('17'));
  b.tool('made', 'stays', 'M1', 'a cancelled call stays in the list');
  assert.deepEqual(levelOf(run, SHOP).waits, [CALL]);
  assert.match(b.tool('place'), /waits for the first one to be seen gone: POST \/api\/calls/);
  assert.match(b.refused('place', SHOP, '--stays', ' '), /--stays/);
  b.tool('place', SHOP, '--stays', 'the owner: cancelled calls may stay');
  assert.deepEqual(levelOf(run, SHOP).waits ?? [], []);
  assert.deepEqual(levelOf(run, SHOP).may, [CALL, 'POST /api/notes'], 'what was opened stays open');
  assert.match(b.tool('place'), /may stay: the owner: cancelled calls may stay/);
});

test('--stays goes only where records of the check were opened', (t) => {
  const b = bench(t);
  b.start();
  b.tool('place', SHOP, '--is', 'real');
  assert.match(b.refused('place', SHOP, '--stays', 'the owner'), /--may/);
});

test('what an earlier run saw gone is known in the next one', (t) => {
  const { b, run } = opened(t);
  wrote(run, call('17'));
  b.tool('made', 'gone', 'M1', 'searched for the mark, nothing', '--run', path.basename(run));
  const next = b.start();
  b.tool('place', SHOP, '--may', CALL, '--mark', 'check 8', '--says', 'the owner', '--run', path.basename(next));
  wrote(next, call('20'));
  assert.deepEqual(levelOf(next, SHOP).waits ?? [], []);
});
