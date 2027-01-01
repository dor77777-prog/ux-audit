// How many browsers fit on this computer, who is put to sleep to make room, and the words of it. No browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SLEEPS_SOON, fullWords, inTurn, mayLose, seats, toSleep, wakeWords } from '../skills/ux-audit/scripts/lib/person/seats.mjs';

const GB = 1024 ** 3, MIN = 60_000;

test('a seat for every gigabyte and a half of memory, never under 4 and never over 16', () => {
  const of = (gb) => seats({}, gb * GB);
  assert.deepEqual([4, 8, 16, 18, 24, 32, 128].map(of), [4, 5, 10, 12, 16, 16, 16]);
});

test('UX_AUDIT_BROWSERS says the number instead, and anything but a whole number from 1 to 64 is refused', () => {
  assert.equal(seats({ UX_AUDIT_BROWSERS: '1' }, 64 * GB), 1);
  assert.equal(seats({ UX_AUDIT_BROWSERS: '64' }, 4 * GB), 64);
  assert.equal(seats({ UX_AUDIT_BROWSERS: '' }, 8 * GB), 5, 'an empty variable says nothing');
  for (const bad of ['0', '65', '2.5', '-1', 'many', ' 3', '1e1']) assert.throws(() => seats({ UX_AUDIT_BROWSERS: bad }, 8 * GB), { name: 'UsageError', message: /UX_AUDIT_BROWSERS.*from 1 to 64/ }, bad);
});

const row = (member, minutes, more = {}) => ({ member, idle: minutes * MIN, ...more });
const names = (rows, need) => toSleep(rows, need).map((r) => r.member);

test('who did not move for ten minutes sleeps, the longest first, and only as many as are needed', () => {
  const rows = [row('a', 11), row('b', 45), row('c', 9), row('d', 20)];
  assert.deepEqual(names(rows, 1), ['b']);
  assert.deepEqual(names(rows, 2), ['b', 'd']);
  assert.deepEqual(names(rows, 9), ['b', 'd', 'a']);
  assert.deepEqual(names(rows, 0), []);
});

test('who left nothing behind on the page may sleep after a minute and a half', () => {
  const rows = [row('a', 11), row('b', 4), row('c', 1), row('r', 90, { real: true })];
  assert.deepEqual(toSleep(rows, 9, SLEEPS_SOON).map((r) => r.member), ['a', 'b']);
  assert.equal(SLEEPS_SOON, 1.5 * MIN);
});

test('something may be lost: what was typed and stands there, a box that was marked, a window, a second tab, a turned phone, no net', () => {
  const clean = { tabs: 1, born: 1000, filled: false, marked: false, window: false };
  assert.equal(mayLose({}, clean), false);
  assert.equal(mayLose({ typed: 900 }, { ...clean, filled: true }), false, 'typed on a page that is gone, and what stands there came with the page');
  assert.equal(mayLose({ typed: 2000 }, clean), false, 'typed, and no field holds anything any more');
  assert.equal(mayLose({ typed: 2000 }, { ...clean, filled: true }), true);
  for (const more of [{ tabs: 2 }, { marked: true }, { window: true }]) assert.equal(mayLose({}, { ...clean, ...more }), true, JSON.stringify(more));
  for (const who of [{ turned: true }, { offline: true }, { dialog: { message: 'x' } }]) assert.equal(mayLose(who, clean), true, JSON.stringify(who));
  assert.equal(mayLose({}, null), true, 'a page that does not answer');
});

test('never who has a window in which a person types, never who is in a real place, never who is still coming in', () => {
  assert.deepEqual(names([row('w', 90, { window: true }), row('r', 90, { real: true }), row('o', 90, { opening: 123 })], 3), []);
});

test('the refusal says how many are in, how many fit and why, and who of this run could be closed', () => {
  const said = fullWords({ inside: 5, limit: 5, mine: [{ member: 'dana', idle: 3 * MIN }, { member: 'omer', idle: 20_000 }] });
  assert.match(said, /5 browsers/);
  assert.match(said, /5 fit/);
  assert.match(said, /memory of this computer/);
  assert.match(said, /dana \(did not move for 3 min\), omer \(did not move for 0 min\)/);
  assert.match(said, /close/);
  assert.match(said, /give the same command again at once/);
  assert.match(fullWords({ inside: 2, limit: 2, mine: [], said: true }), /UX_AUDIT_BROWSERS[\s\S]*none of this run/i);
  /* agents wrote waiting loops of their own, each with another pause: they are told that the command waits by itself, and that their place is kept */
  assert.match(said, /the command waits by itself/);
  assert.match(said, /nobody waits before you, and your place in the line is kept for a minute and a half/);
  assert.match(fullWords({ inside: 2, limit: 2, mine: [], ahead: 3 }), /3 wait before you/);
});

test('one who wakes is told why, what is kept, what is gone and that nothing was done', () => {
  const said = wakeWords('dana', 17 * MIN);
  for (const part of [/dana/, /closed after 17 minutes without use/, /its place was needed/, /open again/, /sign-in/, /typed and not saved is gone/, /not done/]) assert.match(said, part);
});

test('a seat goes to whoever has waited the longest, and not to whoever asks the most often', () => {
  const at = (key, since, asked = 1000) => ({ key, since, asked }), now = 1000;
  const all = [at('late', 900), at('first', 100), at('second', 500)];
  assert.deepEqual(['first', 'second', 'late'].map((key) => inTurn(all, key, now)), [0, 1, 2], 'how many stand before each');
  assert.equal(inTurn([at('gone', 100, now - 100_000), at('here', 500)], 'here', now), 0, 'who did not ask again for a minute and a half has gone away');
  assert.equal(inTurn([at('slow', 100, now - 60_000), at('here', 500)], 'here', now), 1, 'and who asks once a minute still stands in the line');
  assert.equal(inTurn([at('b', 100), at('a', 100)], 'b', now), 1, 'two who came at one moment: by name');
});
