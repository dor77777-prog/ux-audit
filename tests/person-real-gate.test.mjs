// The gate that every command of the hands goes through: what somebody came in as stands until they come in anew, and a command that nobody thought about works
// in a place for trying alone. No browser is opened here; that nothing reaches the place is looked at in real-word-browser.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { HANDS } from '../skills/ux-audit/scripts/lib/person/args.mjs';
import { closedTo, pass, standsFor, stay } from '../skills/ux-audit/scripts/lib/person/gate.mjs';
import { keep } from '../skills/ux-audit/scripts/lib/person/keeper.mjs';
import { standing } from '../skills/ux-audit/scripts/lib/real.mjs';

const A = 'http://localhost:4101', B = 'http://localhost:4102', FAR = 'https://app.example.com';

function bench(t) {
  const base = mkdtempSync(join(tmpdir(), 'ux gate ')), run = join(base, 'runs', 'one'), file = join(run, 'run.json');
  mkdirSync(run, { recursive: true });
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const say = (places) => writeFileSync(file, typeof places === 'string' ? places : JSON.stringify({ places }));
  /** Somebody who came in while things stood as they stand now. */
  const comesIn = (...origins) => { const places = standing(run, origins); return { member: 'ben', run, origins, real: origins.some((o) => places[o].level !== 'trial'), open: origins.filter((o) => places[o].level === 'trial'), eyes: 'x' }; };
  return { base, run, file, say, comesIn };
}
const levels = (who) => Object.fromEntries(Object.entries(standsFor(who)).map(([origin, { level }]) => [origin, level]));

const LOSSES = {
  'run.json holds nothing': (b) => b.say('{}'),
  'the places are empty': (b) => b.say({}),
  'the address stands there without its word': (b) => b.say({ [B]: { says: 'the copy reads the real base' } }),
  'run.json is away': (b) => rmSync(b.file),
  'the folder was moved': (b) => renameSync(b.run, `${b.run}-moved`),
  'run.json is a list': (b) => b.say('[]'),
  'the places are a list': (b) => b.say('{"places":[]}'),
  'run.json is broken': (b) => b.say('{"places":'),
};
for (const [name, lose] of Object.entries(LOSSES)) test(`somebody is in at a real place and the word is lost, ${name}: no command passes, and nothing counts as a place for trying`, (t) => {
  const b = bench(t);
  b.say({ [B]: { is: 'real' } });
  const who = b.comesIn(B);
  assert.deepEqual([levels(who), who.open], [{ [B]: 'look' }, []]);
  lose(b);
  for (const command of ['press', 'look', 'drive', 'probe', 'meet', 'sift', 'trace', 'state']) assert.throws(() => pass(who, command), Error, command);
  assert.throws(() => stay(who));
  let now;
  try { now = levels(who)[B]; } catch { now = 'cannot be read'; }
  assert.notEqual(now, 'trial');
});

test('the browser of somebody who came in at a real place is never told that it is a place for trying, whatever is said meanwhile', async (t) => {
  const b = bench(t);
  b.say({ [B]: { is: 'real' } });
  const who = b.comesIn(B, A);
  assert.deepEqual(who.open, []);
  b.say({ [B]: { is: 'trial', says: 'the owner' } });
  const { places } = await keep(who, {});
  assert.deepEqual([places[B].level, places[A].level], ['look', 'look']);
});

test('what was opened for records of the check, and a business of its own, stay open to whoever came in before that', (t) => {
  const b = bench(t);
  b.say({ [FAR]: { is: 'real' } });
  const who = b.comesIn(FAR);
  b.say({ [FAR]: { is: 'real', says: 'the owner', may: ['POST /api/calls'], mark: 'TEST-7' } });
  assert.deepEqual(levels(who), { [FAR]: 'own' });
  pass(who, 'press');
  stay(who);
});

test('it is said openly that the place is for trying while somebody is in: they come in anew, in plain words', (t) => {
  const b = bench(t);
  b.say({ [FAR]: { is: 'real' } });
  const who = b.comesIn(FAR);
  b.say({ [FAR]: { is: 'trial', says: 'the owner, by phone' } });
  assert.throws(() => pass(who, 'press'), /app\.example\.com is a place for trying now.*close ben, and open again/);
  assert.throws(() => pass(who, 'drive'), /close ben, and open again/);
  // what is only written down needs no browser
  pass(who, 'note');
  pass(who, 'end');
});

test('the word was lost and nobody said anything: the refusal says to say it again', (t) => {
  const b = bench(t);
  b.say({ [B]: { is: 'real' } });
  const who = b.comesIn(B);
  b.say('{}');
  assert.throws(() => pass(who, 'press'), /run\.json does not say so any more.*audit\.mjs place http:\/\/localhost:4102 --is real.*close ben, and open again/);
});

test('it is said that a place is real while somebody is in: the words of the command where it is for trying alone, and for the others that they come in anew', (t) => {
  const b = bench(t);
  b.say('{}');
  const who = b.comesIn(B);
  assert.deepEqual([levels(who), who.open], [{ [B]: 'trial' }, [B]]);
  pass(who, 'drive');
  b.say({ [B]: { is: 'real' } });
  assert.throws(() => pass(who, 'drive'), /^UsageError: real people use this place, and drive presses/);
  assert.throws(() => pass(who, 'press'), /it was said only now that real people use this place.*close ben, and open again/);
});

test('at a real place only what a person does by hand is open; all the rest is closed by itself, also a command that is written tomorrow, and one that does not say its name', (t) => {
  const b = bench(t);
  b.say({ [B]: { is: 'real' } });
  const who = b.comesIn(B), passes = (command) => { try { pass(who, command); return true; } catch { return false; } };
  // whoever adds a command to the hands sees this list fail: is it one act of one person, by hand? Only then it goes in
  assert.deepEqual(Object.keys(HANDS).filter(passes).sort(), ['answer', 'back', 'choose', 'end', 'fill-secret', 'job', 'key', 'look', 'net', 'note', 'press', 'reload', 'scroll', 'sign', 'state', 'trace', 'turn', 'type', 'wait']);
  assert.throws(() => pass(who, 'tomorrow'), /real people use this place, and tomorrow .*a place for trying alone/);
  for (const nameless of [undefined, null, '', 'constructor', '__proto__']) assert.throws(() => pass(who, nameless), /a place for trying alone/, String(nameless));
  assert.equal(closedTo('tomorrow', { [B]: { level: 'trial' } }), null);
});

test('one of several addresses is real: the command is closed for all of them', (t) => {
  const b = bench(t);
  b.say({ [A]: { is: 'trial', says: 'it is a copy' }, [B]: { is: 'real' } });
  const who = b.comesIn(A, B);
  assert.deepEqual([levels(who), who.open], [{ [A]: 'trial', [B]: 'look' }, [A]]);
  assert.throws(() => pass(who, 'meet'), /real people use this place, and meet/);
  pass(who, 'press');
});
