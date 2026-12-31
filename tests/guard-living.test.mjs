// A round inside a business of the check that stays open in a living system, where it opens no browser: when it is not played, what goes along, what is taken back, and what is told.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { bench } from './audit-bench.mjs';
import { answersOf, cameBy, problemsOf, waysOf } from '../skills/guard/scripts/lib/steps.mjs';
import { tellRound, wordsOf } from '../skills/guard/scripts/lib/tell.mjs';
import { giveAlong, learnBack, placeOfKept } from '../skills/ux-audit/scripts/lib/keeping.mjs';
import { keptOf, writeKept } from '../skills/ux-audit/scripts/lib/kept.mjs';
import { homeOf, rootOf } from '../skills/ux-audit/scripts/lib/places.mjs';
import { levelOf } from '../skills/ux-audit/scripts/lib/real.mjs';
import { insideOfRun, leaksOf } from '../skills/ux-audit/scripts/lib/space.mjs';

const APP = 'https://app.example', NAME = 'מרפאת בדיקה 7', SECRET = 'kT4!mzQp7wXe2Rna';
const KEPT = {
  address: APP, name: NAME, number: '71', names: ['bdika7'], by: 'POST /api/signup', opened: '2026-12-30T08:00:00.000Z', said: 'yes', says: 'yes, leave it', apart: 'orders.js 12', at: '2026-12-30T12:00:00.000Z', run: 'r', allow: [], taken: [], leaks: [],
  memory: [['used', 'POST /api/signup'], ['since', '1767081600000'], ['own', '71', 'clinic'], ['shown', '17', 'visit'], ['text', 'dana levi']], passwords: { owner: SECRET }, states: { 'desk.json': { cookies: [{ name: 'sid', value: 's1' }], origins: [] } },
};
const ROUND = {
  address: `${APP}/`, business: NAME, device: 'phone', mark: 'round {n}',
  people: { owner: { path: '/login', in: 'Visits', come: [{ into: 'Mail', type: 'dana@example.com' }, { into: 'Password', secret: 'made:owner' }, { press: 'Sign in' }] }, desk: { path: '/visits', in: 'Visits', state: 'desk.json' } },
  steps: [
    { name: 'open a visit', by: 'owner', do: [{ press: 'New visit' }, { into: 'Title', type: '{mark} a sore tooth' }, { press: 'Open' }], see: '{mark}' },
    { name: 'write a price', by: 'desk', do: [{ press: '{mark}' }, { into: 'Price', type: '120' }, { press: 'Save' }], see: '120' },
  ],
  end: [{ name: 'close', by: 'owner', do: [{ press: 'Close', beside: '{mark}' }], gone: '{mark}' }],
};
const homeIn = (b) => { process.env.UX_AUDITS = b.home; try { return homeOf(rootOf(b.project)); } finally { delete process.env.UX_AUDITS; } };
const GUARD = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'guard', 'scripts', 'guard.mjs');
/** Nothing may open, and no password may be said, whatever comes of it. */
function guard(b, ...args) {
  const home = path.join(b.root, 'person'), r = spawnSync(process.execPath, [GUARD, ...args], { encoding: 'utf8', cwd: b.project, env: { ...b.env, UX_AUDIT_PERSON_HOME: home } }), said = r.stdout + r.stderr;
  assert.doesNotMatch(r.stderr, /\n\s+at .+:\d+:\d+/, 'it fell');
  assert.ok(!existsSync(home), 'no browser was opened');
  assert.ok(!said.includes(SECRET), 'a password was said');
  assert.equal(r.status, 1, said);
  return said;
}
/** A project with a round and, when there is one, a business that stays. A round that nothing stops ends at somebody whose password nobody made: so much opens no browser. */
function living(t, kept = {}, round = {}) {
  const b = bench(t), home = homeIn(b), write = (more) => b.files({ 'rounds/x/round.json': { ...ROUND, ...more } }, home);
  if (kept) writeKept(home, { ...KEPT, ...kept });
  write(round);
  return { b, home, write };
}
const nobody = { people: { ...ROUND.people, owner: { ...ROUND.people.owner, come: [{ into: 'Password', secret: 'made:nobody' }] } } }, THROUGH = /owner: nobody made a password "nobody".*There are: owner/s;

test('the file of a round gives no permission: without a business that the person left open there it is not played, and hears what to do', (t) => {
  const { b, write } = living(t, null);
  assert.match(guard(b, 'round'), new RegExp(`no business "${NAME}" stays open at ${APP}.*space ask --keep.*space keep`, 's'));
  write({ business: undefined, people: { owner: { in: 'x' }, desk: { in: 'x' } } });
  assert.match(guard(b, 'round'), /address that real people use.*"business"/s);
});

test('one that an older version kept, before it was asked whether businesses reach each other there and whether its people are in no other one: no round, and what to do', (t) => {
  const { b, home } = living(t, { apart: undefined }, nobody);
  assert.match(guard(b, 'round'), /order, book, bid or write to another.*space back .*--apart.*space keep/s);
  writeKept(home, { ...KEPT, given: { people: [] } });
  assert.match(guard(b, 'round'), /belong to it and to no other one.*space back .*--alone.*space keep/s);
  writeKept(home, { ...KEPT, given: { people: [], alone: 'whoever gave it' } });
  assert.match(guard(b, 'round'), THROUGH);
});

test('another name, and an address where one stays and the round does not say it', (t) => {
  const { b, write } = living(t, {}, { business: 'מרפאת בדיקה 8' });
  assert.match(guard(b, 'round'), new RegExp(`no business "מרפאת בדיקה 8" stays open.*There is: "${NAME}"`, 's'));
  write({ business: undefined, people: { owner: { in: 'x' }, desk: { in: 'x' } } });
  assert.match(guard(b, 'round'), new RegExp(`"${NAME}", stays open there.*"business": "${NAME}"`, 's'));
});

test('one that stays is played whatever a later run says of the same address; one that a run holds is not', (t) => {
  const { b, write } = living(t, {}, nobody);
  const run = b.start('quick');
  assert.match(guard(b, 'round'), THROUGH);
  b.tool('place', APP, '--is', 'real', '--run', run);
  assert.match(guard(b, 'round'), THROUGH);
  b.tool('space', 'back', APP, '--name', NAME, '--run', run);
  write({});
  assert.match(guard(b, 'round'), new RegExp(`"${NAME}" is in the run ${path.basename(run)}.*space gone.*space keep`, 's'));
});

test('a business that ended is not played, and the end is named', (t) => {
  const { b } = living(t), run = b.start('quick');
  b.tool('space', 'back', APP, '--name', NAME, '--run', run);
  b.tool('space', 'gone', APP, 'the product says that it is closed', '--run', run);
  assert.match(guard(b, 'round'), new RegExp(`no business "${NAME}" stays open.*it ended: the product says that it is closed`, 's'));
});

test('one whose time is over, and one in which another business was seen, until somebody looked at it', (t) => {
  const { b, home } = living(t, { given: { people: [{ name: 'Dana', role: 'owner', mail: 'dana@example.com' }], until: '2026-01-01T00:00' } }, nobody);
  assert.match(guard(b, 'round'), /the time for which .* was given is over.*space back.*space returned/s);
  writeKept(home, { ...KEPT, leaks: [{ leak: 'visit older', id: '900', what: 'GET /api/history', by: 'r1-owner', at: '2026-12-30T12:00:00Z' }] });
  assert.match(guard(b, 'round'), new RegExp(`one business was seen in another.*visit 900.*space looked ${APP}`, 's'));
  assert.match(b.tool('space', 'looked', APP, '--says', 'api/history.js:12 forgets to ask whose'), /looked at/);
  assert.equal(keptOf(home)[0].leaks[0].looked, 'api/history.js:12 forgets to ask whose');
  assert.match(guard(b, 'round'), THROUGH);
  assert.match(b.refused('space', 'looked', APP, '--says', 'again'), /looked at it already|looked at already|nobody saw/);
});

test('one round at a time, and none while the place asked to wait', (t) => {
  const { b, home } = living(t, { playing: { pid: process.pid, at: new Date().toISOString() } }, nobody);
  assert.match(guard(b, 'round'), /another round is being played there now/);
  assert.match(b.refused('space', 'back', APP, '--name', NAME, '--run', b.start('quick')), /a round is being played there now/);
  // one that fell left its number behind
  writeKept(home, { ...KEPT, playing: { pid: 2 ** 30, at: new Date().toISOString() } });
  assert.match(guard(b, 'round'), THROUGH);
  writeKept(home, { ...KEPT, waits: { until: Date.now() + 1_800_000, why: 'tries' } });
  assert.match(guard(b, 'round'), /too many tries to sign in.*not before \d\d:\d\d/s);
  writeKept(home, { ...KEPT, waits: { until: Date.now() - 1000, why: 'tries' } });
  assert.match(guard(b, 'round'), THROUGH);
});

test('whoever plays comes in by a state or a password that was kept with the business, and by one of the two', (t) => {
  const { b, write } = living(t), people = (owner) => write({ people: { ...ROUND.people, owner: { path: '/', in: 'Visits', ...owner } } });
  people({ state: 'boss.json' });
  assert.match(guard(b, 'round'), /owner: .*"boss\.json".*There are: desk\.json.*space back.*person\.mjs state.*space keep/s);
  people({});
  assert.match(guard(b, 'round'), /owner: .*"state".*"come"/s);
  people({ state: 'desk.json', come: ROUND.people.owner.come });
  assert.match(guard(b, 'round'), /owner: .*one of the two/s);
  assert.match(problemsOf({ ...ROUND, business: undefined }).join('\n'), /owner.*"made:owner".*"business"/);
  assert.deepEqual(problemsOf(ROUND), []);
  assert.match(problemsOf({ ...ROUND, business: 7 }).join('\n'), /"business"/);
});

test('whoever has no round yet sees one for the business that stays, with the people who can come in there', (t) => {
  const { b, home } = living(t), said = (() => { writeFileSync(path.join(home, 'rounds', 'x', 'round.json'), '{}'); return guard(b, 'round', 'new'); })();
  assert.match(said, new RegExp(`"business": "${NAME}"`));
  assert.match(said, /"made:owner"/);
  assert.match(said, /"state": "desk\.json"/);
});

test('keep and walk stay out of it, and say where one goes instead', (t) => {
  const { b, home } = living(t), run = b.start('quick');
  b.files({ 'ways/ways.json': { ways: [{ id: 's1', chain: 1, steps: [{ act: 'open', path: '/', origins: [APP], origin: APP }] }], findings: [] } }, run);
  mkdirSync(path.join(run, 'ways'), { recursive: true });
  const said = guard(b, 'keep', '--address', APP);
  assert.match(said, new RegExp(`"${NAME}".*guard\\.mjs round.*copy`, 's'));
  assert.ok(home);
});

/* WHAT GOES ALONG, AND WHAT COMES BACK */

test('what a round learnt goes back to the file, each thing once: also a leak, who is taken, the new states, and that there were too many tries', (t) => {
  const { b, home } = living(t), run = path.join(b.root, 'desk', 'runs', 'round 1');
  mkdirSync(run, { recursive: true });
  const [kept] = keptOf(home);
  writeFileSync(path.join(run, 'run.json'), JSON.stringify({ places: { [APP]: placeOfKept(kept, { unwatched: true }) } }));
  giveAlong(run, kept);
  assert.deepEqual([levelOf(run, APP).level, levelOf(run, APP).space.unwatched], ['space', true]);
  b.files({ 'people/r1-owner/inside.jsonl': [['in', '1'], ['shown', '17', 'visit'], ['shown', '80', 'visit'], ['text', 'round 1 a sore tooth'], ['text', 'dana levi'], ['tries', '1']].map((r) => `${JSON.stringify([APP, ...r])}\n`).join('') }, run);
  for (const row of [{ space: APP, leak: 'visit older', id: '900', what: 'GET /api/history', by: 'r1-owner' }, { origin: APP, taken: '050-0000111' }]) appendFileSync(path.join(run, 'made.jsonl'), `${JSON.stringify(row)}\n`);
  const after = learnBack(home, kept, run, { 'desk.json': { cookies: [{ name: 'sid', value: 's2' }], origins: [] } });
  assert.deepEqual(keptOf(home), [after]);
  assert.deepEqual(after.memory, [...KEPT.memory, ['shown', '80', 'visit'], ['text', 'round 1 a sore tooth']]);
  assert.deepEqual([after.leaks.map((l) => [l.leak, l.id, l.looked]), after.taken, after.states['desk.json'].cookies[0].value, after.passwords], [[['visit older', '900', undefined]], ['050-0000111'], 's2', KEPT.passwords]);
  assert.ok(after.waits.why === 'tries' && after.waits.until > Date.now() + 3_000_000);
  // a second time nothing is added
  assert.deepEqual(learnBack(home, kept, run).memory, after.memory);
  // the lead looked at it meanwhile: what an older run says does not open it again
  b.start('quick');
  b.tool('space', 'looked', APP, '--says', 'seen');
  assert.equal(learnBack(home, kept, run).leaks[0].looked, 'seen');
  // it was taken back while the round was played: no file comes into being again
  b.tool('space', 'back', APP, '--name', NAME, '--run', b.start('quick'));
  assert.equal(learnBack(home, kept, run), null);
  assert.deepEqual(readdirSync(path.join(home, 'spaces')), []);
  assert.equal(leaksOf(run).length + insideOfRun(run).length, 3);
});

/* THE STEPS */

test('whoever came in once is let in by the state of that time: the acts of signing in are done once', () => {
  const [first, , last] = waysOf(ROUND, { n: 3 }), again = cameBy(last), stood = cameBy(last, `${last.steps[0].origins[0]}/visits?day=3#all`);
  assert.deepEqual(first.steps.filter((s) => s.of === -1).map((s) => s.act), ['open', 'press', 'type', 'press', 'fill-secret', 'press', 'see']);
  assert.equal(first.steps.find((s) => s.act === 'fill-secret').from, 'made:owner');
  assert.deepEqual(again.steps.map((s) => [s.act, s.of]), [['open', -1], ['see', -1], ['press', 0], ['see', 0]]);
  assert.deepEqual([last.steps[0].signedIn, again.steps[0].signedIn, again.id], [false, true, last.id]);
  // many products show the form of signing in also to whoever is in: they go back to where they stood when they were in
  assert.deepEqual([again.steps[0].path, stood.steps[0].path, stood.steps[0].origin], [last.steps[0].path, '/visits?day=3#all', last.steps[0].origin]);
  assert.equal(cameBy(last, 'https://elsewhere.example/x').steps[0].path, last.steps[0].path, 'the product is not there');
});

const played = (stops = {}, more = {}) => { const ways = waysOf(ROUND, { n: 3 }); return answersOf(ROUND, ways, new Map(ways.filter((w) => stops[w.id] !== null).map((w) => [w.id, { id: w.id, stopped: stops[w.id], steps: w.steps.slice(0, stops[w.id] ? stops[w.id].step : undefined).map((s, i) => ({ done: true, errors: [], lines: [], ...more[w.id]?.[i] })) }]))); };
const EN = wordsOf('en'), HE = wordsOf('he'), last = (text) => text.split('\n').at(-1), told = (r, words = EN) => tellRound({ name: 'x', now: { n: 3, mark: 'round 3', at: '2026-12-30 13:00', minutes: 4, business: { name: NAME, address: APP }, ...r }, words });

test('what the check itself held is no fault of the product: the step is held, the round did not pass and did not fail, and it says what the lead can do', () => {
  const held = played({ 'r2-desk': { step: 5, kind: 'held', why: 'paper', words: 'POST /api/invoices' } });
  assert.deepEqual([held.out, held.steps.map((s) => s.is), held.end.map((s) => s.is), held.open], ['held', ['passed', 'held'], ['passed'], false]);
  const said = told(held);
  assert.match(said, /2\. write a price: held by the check, and not by the product: POST \/api\/invoices\. .*invoice.*space back https:\/\/app\.example --name ".*7".*space allow.*space keep/);
  assert.match(last(said), /^Not known: the check itself held "write a price"/);
  assert.match(last(told(held, HE)), /^לא ידוע: הבדיקה עצמה עצרה/);
  // the end is held as well: it is still open, and a step that failed weighs more
  assert.deepEqual([played({ 'r3-owner': { step: 7, kind: 'held', why: 'tells', words: 'POST /x' } }).out, played({ 'r2-desk': { step: 3, kind: 'gone', words: 'Save' }, 'r3-owner': { step: 7, kind: 'held', why: 'tells', words: 'POST /x' } }).out], ['held', 'failed']);
});

test('one business seen in another comes first and is never passed, whatever the steps say', () => {
  const leaks = [{ leak: 'visit older', id: '900', what: 'GET /api/history' }], good = { ...played(), leaks, out: 'leak' }, said = told(good);
  assert.match(said.split('\n')[0], new RegExp(`^ONE BUSINESS SEES ANOTHER: .*"${NAME}".*visit 900.*GET /api/history`));
  assert.match(said, new RegExp(`space looked ${APP}`));
  assert.match(last(said), /^Did not pass: one business was seen in another/);
  assert.match(told(good, HE).split('\n')[0], /^עסק אחד רואה עסק אחר/);
  const amid = played({ 'r2-desk': { step: 3, kind: 'leak', words: 'visit 900' }, 'r3-owner': null });
  assert.deepEqual([amid.out, amid.steps.map((s) => s.is), amid.end[0].is, amid.open], ['leak', ['passed', 'leak'], 'unreached', true]);
});

test('messages are never checked there, and the round says so; who could not come in hears how, each in both languages', () => {
  assert.match(told({ ...played(), unsent: ['POST /api/visits/80/message'] }), /Messages were not checked: .*to no real customer\. Held: POST \/api\/visits\/80\/message/);
  // a product may send by itself with an act that saves: it goes to the details that the steps typed. So nobody is told that nothing was sent
  assert.match(told(played()), /Messages were not checked: an act that only sends is held here, and what the product sends by itself goes to the phones and mails of the check, and to no real customer\./);
  for (const w of [EN, HE]) assert.doesNotMatch(told(played(), w), /[Nn]othing is sent|לא נשלח/);
  for (const f of ['en', 'he']) assert.doesNotMatch(JSON.stringify([wordsOf(f).get('round')]), /[Nn]othing is sent|לא נשלח בו/, f);
  assert.doesNotMatch(tellRound({ name: 'x', now: { n: 3, mark: 'round 3', at: '2026-12-30 13:00', minutes: 4, ...played() }, words: EN }), /messages were not checked/);
  for (const [kind, en] of [['ranout', /signed-in state.*space back https:\/\/app\.example --name/], ['signin', /signing in/], ['noname', /did not show the name/], ['othername', /another business/], ['tries', /too many tries/], ['slow', /slow down/], ['held', /POST \/x/]]) {
    const r = played({ 'r1-owner': { step: 6, kind, why: 'outside', words: 'POST /x' }, 'r2-desk': null, 'r3-owner': null });
    assert.deepEqual([r.out, r.why.who], ['unplayed', 'owner'], kind);
    assert.match(last(told(r)), new RegExp(`^Not played: owner could not come in\\. .*${en.source}`), kind);
    for (const words of [EN, HE]) assert.doesNotMatch(told(r, words), /\{\w+\}/, kind);
  }
});

test('every reason for which the hold stops an act has its words in both languages', () => {
  const kinds = [...readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'ux-audit', 'scripts', 'lib', 'person', 'business.mjs'), 'utf8').match(/const HELD = \{[^]*?\n\};/)[0].matchAll(/^ {2}(\w+): \(/gm)].map((m) => m[1]);
  assert.ok(kinds.length > 15, kinds.join());
  for (const words of [EN, HE]) for (const why of [...kinds, 'erase', 'something new']) assert.doesNotMatch(told(played({ 'r2-desk': { step: 3, kind: 'held', why, words: 'POST /x' } }), words), /\{\w+\}|undefined/, why);
});
