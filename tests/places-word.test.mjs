// "Real people use this place", said of an address of this computer, holds for the project and not for one run: a copy that reads the real base does so
// tomorrow too. It is told when the next run opens, and only an open word that the place is for trying takes it back.
import assert from 'node:assert/strict';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { audit, bench } from './audit-bench.mjs';
import { levelOf, realOf, standing } from '../skills/ux-audit/scripts/lib/real.mjs';
import { carryWords } from '../skills/ux-audit/scripts/lib/word.mjs';
import { readPlace } from '../skills/quick-look/scripts/lib/place.mjs';

const AT = 'http://localhost:4400', NAMED = 'http://127.0.0.1:4400', OTHER = 'http://localhost:4500';
const level = (run, origin) => levelOf(run, origin).level;
const started = (b, ...more) => { const said = b.tool('start', '--mode', 'quick', '--language', 'en', ...more); b.spoke = true; return { said, run: /^run: (.+)$/m.exec(said)[1] }; };
const placesIn = (b, run) => b.read(path.join(run, 'run.json')).places;

test('what was said to be real in one run is real in the next, also by another name of this computer, and the start of it says so', (t) => {
  const b = bench(t), first = started(b);
  assert.doesNotMatch(first.said, /real people/);
  b.tool('place', `${AT}/orders`, '--is', 'real', '--says', 'it reads the real base');
  const { said, run } = started(b);
  assert.match(said, /real people use[^\n]*\n {2}http:\/\/localhost:4400[^\n]*"it reads the real base"/);
  assert.ok(said.includes(path.basename(first.run)), 'it says in which run that was said');
  assert.match(said, /audit\.mjs place URL --is trial --says/);
  assert.deepEqual([AT, NAMED, 'http://[::1]:4400', 'http://app.localhost:4400', 'https://localhost:4400'].map((o) => level(run, o)), Array(5).fill('look'));
  // one of which nothing was ever said stays as it was
  assert.equal(level(run, OTHER), 'trial');
  assert.match(b.tool('place', '--run', run), /http:\/\/localhost:4400: real[^\n]*it reads the real base/);
});

test('the run that nobody came in to at that place is on no real place: its report does not have to tell of one', (t) => {
  const b = bench(t);
  started(b);
  b.tool('place', AT, '--is', 'real');
  const { run } = started(b);
  assert.deepEqual(realOf(run), []);
  // from the moment that somebody comes in there it is
  carryWords(run, [AT, OTHER]);
  assert.deepEqual(realOf(run), [AT]);
  assert.equal(level(run, OTHER), 'look', 'the other one may be what stands behind it');
  assert.equal(placesIn(b, run)[AT].is, 'real');
  assert.equal(placesIn(b, run)[OTHER], undefined);
});

test('an earlier run that was over before that word stays what it was', (t) => {
  const b = bench(t), first = started(b);
  b.files({ 'people/ann/record.json': { member: 'ann', sessions: [{ address: `${AT}/`, origins: [AT] }], jobs: [] } }, first.run);
  assert.deepEqual(realOf(first.run), []);
  const second = started(b);
  b.tool('place', AT, '--is', 'real', '--run', second.run);
  assert.deepEqual(realOf(first.run), []);
  // but nobody goes on there as in a place for trying
  assert.equal(level(first.run, AT), 'look');
});

test('only an open word that it is for trying takes it back, for the next runs too, and that is written down and said', (t) => {
  const b = bench(t), first = started(b);
  b.tool('place', AT, '--is', 'real', '--says', 'it reads the real base');
  const second = started(b);
  b.refused('place', AT, '--is', 'trial', '--run', second.run);
  assert.equal(level(second.run, AT), 'look');
  const said = b.tool('place', AT, '--is', 'trial', '--says', 'the copy has a base of its own now', '--run', second.run);
  assert.match(said, /taken back/);
  assert.ok(said.includes(path.basename(first.run)) && said.includes('it reads the real base'), said);
  assert.equal(level(second.run, AT), 'trial');
  const third = started(b);
  assert.doesNotMatch(third.said, /real people use/);
  assert.equal(level(third.run, AT), 'trial');
  assert.match(readFileSync(path.join(b.projectHome(), 'places.json'), 'utf8'), /the copy has a base of its own now/);
  // the run in which it was said to be real holds to its own word
  assert.equal(level(first.run, AT), 'look');
});

test('two runs at once: a later "real" of the one closes the place for the other, which had called it a place for trying', (t) => {
  const b = bench(t), one = started(b), two = started(b);
  b.tool('place', AT, '--is', 'trial', '--says', 'a copy', '--run', one.run);
  assert.deepEqual([level(one.run, AT), level(two.run, AT)], ['trial', 'trial']);
  b.tool('place', AT, '--is', 'real', '--run', two.run);
  assert.equal(level(one.run, AT), 'look');
  b.tool('place', AT, '--is', 'trial', '--says', 'it was the wrong port', '--run', one.run);
  assert.deepEqual([level(one.run, AT), level(two.run, AT)], ['trial', 'look']);
  // what was taken back is not brought back by the older word that still stands in the other run
  assert.doesNotMatch(started(b).said, /real people use/);
});

test('runs of an older version kept the word each for itself: the next run gathers them, and until then they are read where they stand', (t) => {
  const b = bench(t), old = started(b), then = started(b), now = started(b), kept = path.join(b.projectHome(), 'places.json');
  const say = (run, places) => writeFileSync(path.join(run, 'run.json'), JSON.stringify({ ...b.read(path.join(run, 'run.json')), places }));
  rmSync(kept, { force: true });
  say(old.run, { [AT]: { is: 'real' }, [`${OTHER}/`]: { is: 'real' }, 'https://app.example.com': { is: 'real' } });
  say(then.run, { [OTHER]: { is: 'trial', says: 'the owner' } });
  assert.deepEqual([level(now.run, AT), level(now.run, OTHER)], ['look', 'trial']);
  const { said, run } = started(b);
  assert.match(said, /http:\/\/localhost:4400/);
  assert.doesNotMatch(said, /4500|example/);
  assert.deepEqual([level(run, AT), level(run, OTHER)], ['look', 'trial']);
  // and one that an older version says later, beside this one
  say(then.run, { [OTHER]: { is: 'real' } });
  assert.equal(level(started(b).run, OTHER), 'look');
});

test('the word is not lost with the file of the run in which it was said, and goes along when the audits move', (t) => {
  const b = bench(t), first = started(b);
  b.tool('place', AT, '--is', 'real');
  rmSync(first.run, { recursive: true });
  const { run } = started(b), place = path.join(b.root, 'elsewhere');
  assert.equal(level(run, AT), 'look');
  b.tool('home', '--set', place, { env: { UX_AUDIT_PERSON_HOME: path.join(b.root, 'hands') } });
  assert.equal(level(path.join(place, 'runs', path.basename(run)), AT), 'look');
});

test('what is kept and cannot be read is no "nothing was said": nothing goes on until it is mended', (t) => {
  const b = bench(t), { run } = started(b), file = path.join(b.projectHome(), 'places.json');
  for (const text of ['[]', '{"http://localhost:4400":', '{"http://localhost:4400":"real"}']) {
    writeFileSync(file, text);
    assert.throws(() => standing(run, [AT]), /places\.json/, text);
  }
});

test('an address that was carried from an earlier run may be opened for records of the check, and for a business of its own', (t) => {
  const b = bench(t);
  started(b);
  b.tool('place', AT, '--is', 'real');
  const { run } = started(b);
  b.tool('place', AT, '--may', 'POST /api/calls', '--mark', 'TEST-7', '--says', 'the owner', '--run', run);
  assert.equal(level(run, AT), 'own');
  const third = started(b);
  assert.equal(level(third.run, AT), 'look', 'what was opened in one run is not opened in the next');
  b.tool('space', 'open', AT, '--name', 'Trial shop 7', '--by', 'POST /api/signup', '--says', 'the owner said yes', '--apart', 'orders.js 1', '--run', third.run);
  assert.equal(level(third.run, AT), 'space');
});

test('a round of the guard asks the word of the project, by every name of this computer', (t) => {
  const b = bench(t), { run } = started(b), GUARD = fileURLToPath(new URL('../skills/guard/scripts/guard.mjs', import.meta.url));
  b.tool('place', AT, '--is', 'real', '--run', run);
  b.fill(run, audit({ language: 'en', mode: 'quick' }));
  const round = { address: NAMED, device: 'phone', mark: 'round {n}', people: { dana: { in: 'My calls' } }, steps: [{ name: 'open a call', by: 'dana', do: [{ into: 'Title', type: '{mark}' }, { press: 'Open' }], see: '{mark}' }], end: [{ name: 'close', by: 'dana', do: [{ press: 'Close', beside: '{mark}' }], gone: '{mark}' }] };
  b.files({ 'round.json': round }, path.join(b.projectHome(), 'rounds', 'x'));
  const r = spawnSync(process.execPath, [GUARD, 'round', 'x'], { encoding: 'utf8', cwd: b.project, env: b.env });
  assert.match(`${r.stdout}${r.stderr}`, /http:\/\/127\.0\.0\.1:4400 is an address that real people use/);
});

test('a quick look asks the word of the project too: there it only looks, whatever its own file says', (t) => {
  const b = bench(t), { run } = started(b), before = process.env.UX_AUDITS;
  t.after(() => { if (before === undefined) delete process.env.UX_AUDITS; else process.env.UX_AUDITS = before; });
  process.env.UX_AUDITS = b.home;
  const read = (said) => { b.files({ 'place.json': { project: path.basename(b.project), ...said } }, b.root); return readPlace(path.join(b.root, 'place.json')); };
  assert.equal(read({ address: `${AT}/` }).trial, true);
  b.tool('place', AT, '--is', 'real', '--says', 'it reads the real base', '--run', run);
  for (const said of [{ address: `${AT}/` }, { address: `${NAMED}/`, trial: 'a copy' }, { address: `${OTHER}/`, also: [`${AT}/`] }]) {
    const place = read(said);
    assert.deepEqual([place.trial, Object.values(place.places).map((p) => p.is).filter((is) => is !== 'real')], [false, []], JSON.stringify(said));
    assert.match(Object.values(place.places)[0].says, /it reads the real base/);
  }
  assert.equal(read({ address: `${OTHER}/` }).trial, true);
  b.tool('place', AT, '--is', 'trial', '--says', 'a base of its own', '--run', run);
  assert.equal(read({ address: `${AT}/` }).trial, true);
});

test('one server under two names of this computer: the later word stands for both, and names of its own (app.localhost) keep what was said of each', (t) => {
  const b = bench(t), { run } = started(b), say = (at, is) => b.tool('place', at, '--is', is, '--says', `${is} it is`, '--run', run);
  say(AT, 'trial');
  say(NAMED, 'real');
  assert.deepEqual([level(run, AT), level(run, NAMED)], ['look', 'look']);
  const next = started(b).run;
  assert.deepEqual([level(next, AT), level(next, NAMED)], ['look', 'look']);
  const said = b.tool('place', AT, '--is', 'trial', '--says', 'another base by now', '--run', next);
  assert.match(said, /under its other name, http:\/\/127\.0\.0\.1:4400, it stays real/);
  assert.deepEqual([level(next, AT), level(next, NAMED)], ['trial', 'look']);
  say('http://app.localhost:4700', 'trial');
  say('http://live.localhost:4700', 'real');
  assert.deepEqual([level(run, 'http://app.localhost:4700'), level(next, 'http://app.localhost:4700'), level(next, 'http://localhost:4700')], ['trial', 'trial', 'look']);
});

test('a word that stands in run.json alone, as an older version kept it, is heard by the project when somebody comes in: lost there after that, it holds for whoever comes in next', (t) => {
  const b = bench(t), { run } = started(b), file = path.join(run, 'run.json'), was = b.read(file);
  writeFileSync(file, JSON.stringify({ ...was, places: { [AT]: { is: 'real', says: 'it reads the real base' } } }));
  assert.deepEqual(carryWords(run, [AT]), [], 'the run says it itself, so nothing was carried');
  writeFileSync(file, JSON.stringify(was));
  assert.deepEqual([level(run, AT), level(run, NAMED), level(run, OTHER)], ['look', 'look', 'trial']);
  assert.match(carryWords(run, [AT]).join(), /it reads the real base/);
  assert.equal(placesIn(b, run)[AT].is, 'real');
});
