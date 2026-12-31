// The round after each update, where it opens no browser: how its steps are written, what each of them came to, and what is told against the round before.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { audit, bench } from './audit-bench.mjs';
import { SAMPLE, answersOf, compare, markOf, problemsOf, stepOf, waysOf } from '../skills/guard/scripts/lib/steps.mjs';
import { tellRound, wordsOf } from '../skills/guard/scripts/lib/tell.mjs';
import { homeOf, rootOf } from '../skills/ux-audit/scripts/lib/places.mjs';

const ROUND = {
  address: 'http://localhost:4600', device: 'phone', mark: 'round {n}',
  people: { dana: { path: '/calls', state: 'dana.json', in: 'My calls' }, manager: { path: '/all', in: 'All calls', come: [{ into: 'Password', secret: 'ROUND_WORD' }, { press: 'Enter' }] } },
  steps: [
    { name: 'open a call', by: 'dana', do: [{ press: 'New call' }, { into: 'Title', type: '{mark} a leak' }, { press: 'Open' }], see: '{mark}' },
    { name: 'write a price', by: 'dana', do: [{ press: '{mark}' }, { into: 'Price', type: '120' }, { press: 'Save' }, { reload: true }], see: '120' },
    { name: 'approve', by: 'manager', do: [{ press: 'Approve', beside: '{mark}' }], see: 'Approved' },
  ],
  end: [{ name: 'close', by: 'manager', do: [{ press: 'Close', beside: '{mark}' }, { answer: 'ok' }], gone: '{mark}' }],
};
const but = (change) => { const round = structuredClone(ROUND); change(round); return problemsOf(round).join('\n'); };

test('steps that are whole are taken as they are, and so is the sample that is shown to whoever has none', () => {
  assert.deepEqual(problemsOf(ROUND), []);
  assert.deepEqual(problemsOf(SAMPLE), []);
});

test('a round that would prove nothing, or could not find its own among those that are there, is not taken', () => {
  assert.match(but((r) => { delete r.steps[1].see; }), /write a price.*"see"/);
  assert.match(but((r) => { r.steps[0].do[1].type = 'a leak'; }), /\{mark\}/);
  assert.match(but((r) => { r.end = []; }), /"end"/);
  assert.match(but((r) => { r.mark = 'round'; }), /\{n\}/);
  assert.match(but((r) => { delete r.people.dana.in; }), /dana.*"in"/);
  assert.match(but((r) => { r.steps[2].by = 'boss'; }), /approve.*boss/);
  assert.match(but((r) => { r.steps[2].name = 'open a call'; }), /open a call.*twice/);
  assert.match(but((r) => { r.steps[0].do[0] = { tap: 'New call' }; }), /open a call.*tap/);
  assert.match(but((r) => { r.address = 'shop'; }), /address/);
  assert.match(problemsOf([]).join('\n'), /one object/);
});

test('a password in the steps is not taken, and is not said again', () => {
  const said = but((r) => { r.people.manager.come[0] = { into: 'Password', type: 'Kq7-horse-55' }; });
  assert.match(said, /manager.*"secret"/);
  assert.doesNotMatch(said, /horse/);
});

test('people take turns: whoever goes on stays where they are, whoever comes next opens their own screen, and the end begins anew', () => {
  const ways = waysOf(ROUND, { n: 17, files: '/f' });
  assert.deepEqual(ways.map((w) => [w.id, w.who, w.end, w.steps[0].path, w.steps[0].signedIn]), [['r1-dana', 'dana', false, '/calls', true], ['r2-manager', 'manager', false, '/all', false], ['r3-manager', 'manager', true, '/all', false]]);
  assert.deepEqual(ways[0].steps.map((s) => [s.act, s.of]), [['open', -1], ['see', -1], ['press', 0], ['press', 0], ['type', 0], ['press', 0], ['see', 0], ['press', 1], ['press', 1], ['type', 1], ['press', 1], ['reload', 1], ['see', 1]]);
  assert.deepEqual(ways[1].steps.map((s) => [s.act, s.of]), [['open', -1], ['press', -1], ['fill-secret', -1], ['press', -1], ['see', -1], ['press', 2], ['see', 2]]);
  const [title, word, own, approve, gone] = [ways[0].steps[3], ways[0].steps[4], ways[0].steps[7], ways[1].steps[5], ways[2].steps.at(-1)];
  assert.deepEqual([title.target.kind, title.target.words, word.text, word.over], ['field', 'Title', 'round 17 a leak', true]);
  assert.deepEqual([own.target.words, own.target.within, own.target.mark], ['round 17', undefined, { own: 'round 17', any: 'round (\\d+)' }]);
  assert.deepEqual([approve.target.words, approve.target.within], ['Approve', 'round 17']);
  assert.deepEqual([gone.words, gone.gone], ['round 17', true]);
  // only what follows a press at once has a time: a page that was loaded anew was loaded by the tool
  assert.deepEqual([ways[0].steps[6].timed, ways[0].steps.at(-1).timed, ways[2].steps.at(-1).timed], [true, undefined, undefined]);
  assert.equal(markOf(ROUND, 17), 'round 17');
});

const EN = wordsOf('en'), last = (text) => text.split('\n').at(-1);
const walked = (way, stopped, more = {}) => ({ id: way.id, stopped, steps: way.steps.slice(0, stopped ? stopped.step : undefined).map((s, i) => ({ done: true, errors: [], lines: [], ...more[i] })) });
const played = (stops = {}, more = {}) => { const ways = waysOf(ROUND, { n: 17 }); return answersOf(ROUND, ways, new Map(ways.filter((w) => stops[w.id] !== null).map((w) => [w.id, walked(w, stops[w.id], more[w.id])]))); };

test('each step went through, or stopped where it stopped, and what comes after it was not reached', () => {
  const whole = played({}, { 'r1-dana': { 6: { ms: 800 }, 7: { screens: 3 }, 10: { errors: ['500 POST /price'] } } });
  assert.deepEqual([whole.out, whole.steps.map((s) => s.is), whole.end.map((s) => s.is), whole.open], ['passed', ['passed', 'passed', 'passed'], ['passed'], false]);
  assert.deepEqual([whole.steps[0].ms, whole.steps[1].screens, whole.steps[1].errors], [800, 3, ['500 POST /price']]);
  const broke = played({ 'r1-dana': { step: 10, kind: 'gone', words: 'Save' }, 'r2-manager': null });
  assert.deepEqual([broke.out, broke.steps.map((s) => s.is), broke.steps[1].stop], ['failed', ['passed', 'failed', 'unreached'], { kind: 'gone', words: 'Save' }]);
  assert.deepEqual([broke.end.map((s) => s.is), broke.open], [['passed'], false]);
});

test('somebody who could not come in is no fault of a step: then the round was not played', () => {
  const none = played({ 'r1-dana': { step: 1, kind: 'unseen', words: 'My calls' }, 'r2-manager': null, 'r3-manager': null });
  assert.deepEqual([none.out, none.why, none.open], ['unplayed', { who: 'dana', kind: 'unseen', words: 'My calls' }, false]);
  const later = played({ 'r2-manager': { step: 4, kind: 'unseen', words: 'All calls' }, 'r3-manager': null });
  assert.deepEqual([later.out, later.why.who, later.open], ['unplayed', 'manager', true]);
});

test('a step whose words stood there before it is not known, and then the round did not pass: its steps are at fault, and not the product', () => {
  const slip = played({}, { 'r2-manager': { 6: { early: true } } });
  assert.deepEqual([slip.out, slip.steps.map((s) => s.is), slip.open], ['unproven', ['passed', 'passed', 'unproven'], false]);
  assert.equal(played({ 'r3-manager': { step: 5, kind: 'nomark', words: 'Close' } }, { 'r2-manager': { 6: { early: true } } }).out, 'failed');
  const now = result(18, [ok(), ok(), { is: 'unproven' }], { out: 'unproven' }), against = compare(now, [result(17, [ok(), ok(), ok()])]);
  assert.deepEqual([against.broke, against.mended], [[], []]);
  assert.match(last(tellRound({ name: 'x', now, against, words: EN })), /^Not known: .*"approve".*other words/);
  // and it is not what the next round is held against
  assert.equal(compare(result(19, [ok(), ok(), ok()]), [result(17, [ok(), ok(), ok()]), now]).of, 17);
});

test('a saving that the server refused makes a step whose words came up unproven: the line says it, the last line too, in both languages', () => {
  const ways = waysOf(ROUND, { n: 17 }), walks = new Map(ways.map((w) => [w.id, { ...walked(w), ...(w.who === 'manager' && !w.end ? { refused: { 2: 500 } } : {}) }]));
  const said = answersOf(ROUND, ways, walks);
  assert.deepEqual([said.out, said.steps.map((s) => s.is), said.steps[2].refused], ['unproven', ['passed', 'passed', 'unproven'], 500]);
  const text = tellRound({ name: 'x', now: { n: 17, mark: 'round 17', at: '2026-12-31 01:00', minutes: 1, ...said }, words: EN });
  assert.match(text, /3\. approve: not known\. its words came up, but the server refused to save: 500\./);
  assert.match(last(text), /^Not known: .*"approve".*refused to save: 500/);
  assert.match(tellRound({ name: 'x', now: { n: 17, mark: 'round 17', at: '2026-12-31 01:00', minutes: 1, ...said }, words: wordsOf('he') }), /השרת סירב לשמור: 500/);
  // a step that did not go through is told as that, whatever the server answered
  const broke = new Map(ways.map((w) => [w.id, { ...walked(w, w.who === 'manager' && !w.end ? { step: 6, kind: 'unseen', words: 'Approved' } : undefined), refused: w.who === 'manager' && !w.end ? { 2: 500 } : {} }]));
  assert.equal(answersOf(ROUND, ways, broke).steps[2].is, 'failed');
});

test('what was asked for late belongs to the step of the last act before it that could send, and not to the last step', () => {
  const sends = [{ t: 1000, of: -1 }, { t: 2000, of: 0 }, { t: 3000, of: 1 }];
  assert.deepEqual([500, 1500, 2500, 9000].map((at) => stepOf(sends, at, 2)), [2, -1, 0, 1]);
  assert.equal(stepOf(sends, undefined, 2), 2);
});

test('what was held after its step was passed stops that step, and the steps that went through after it stay as they are', () => {
  const ways = waysOf(ROUND, { n: 17 }), dana = ways[0];
  const late = { id: dana.id, steps: walked(dana).steps, stopped: { step: dana.steps.findIndex((s) => s.of === 0 && s.act === 'see'), kind: 'held', words: 'POST /api/calls', now: [], late: true } };
  const said = answersOf(ROUND, ways, new Map([[dana.id, late]]));
  assert.deepEqual([said.out, said.steps.map((s) => s.is), said.steps[0].stop.kind], ['held', ['held', 'passed', 'unreached'], 'held']);
});

test('what it did not close itself may still stand there; nothing is said of it when nothing was opened', () => {
  const kept = played({ 'r3-manager': { step: 5, kind: 'nomark', words: 'Close' } });
  assert.deepEqual([kept.out, kept.open, kept.end[0].is], ['failed', true, 'failed']);
  const never = played({ 'r1-dana': { step: 2, kind: 'gone', words: 'New call' }, 'r2-manager': null, 'r3-manager': null });
  assert.deepEqual([never.out, never.open, never.end[0].is], ['failed', false, 'unreached']);
});

const result = (n, rows, more = {}) => ({ n, mark: `round ${n}`, at: '2026-12-30 13:00', minutes: 4, out: rows.every((r) => r.is === 'passed') ? 'passed' : 'failed', open: false, steps: rows.map((r, i) => ({ name: ['open', 'price', 'approve'][i], ...r })), end: [{ name: 'close', is: 'passed' }], ...more });
const ok = (more) => ({ is: 'passed', ...more });

test('against the round before: what broke, what is mended, what got slower and what further away', () => {
  const before = [result(15, [ok({ ms: 900 }), ok(), ok()]), result(16, [ok({ ms: 1200 }), { is: 'failed' }, ok({ screens: 1 })])];
  const now = result(17, [ok({ ms: 5200 }), ok({ errors: ['500 POST /price'] }), ok({ screens: 4 })]);
  assert.deepEqual(compare(now, before), { of: 16, broke: [], still: [], mended: ['price'], slower: [{ name: 'open', was: 1200, now: 5200 }], longer: [{ name: 'approve', was: 1, now: 4 }], errors: [{ name: 'price', text: '500 POST /price' }] });
  assert.deepEqual(compare(result(18, [{ is: 'failed' }, { is: 'unreached' }, { is: 'unreached' }]), [...before, now]).broke, ['open']);
  // a little slower, and a round that could not be played, say nothing
  assert.deepEqual(compare(result(18, [ok({ ms: 6900 }), ok(), ok({ screens: 4 })]), [now, result(18, [], { out: 'unplayed' })]).slower, []);
  assert.equal(compare(now, []), null);
});

test('the last line alone says whether it passed, in both languages', () => {
  const good = result(17, [ok({ ms: 800 }), ok(), ok({ screens: 3 })]), bad = result(18, [ok(), { is: 'failed', stop: { kind: 'gone', words: 'Save' }, picture: '/x/2.png' }, { is: 'unreached' }], { open: true });
  const said = tellRound({ name: 'after an update', now: good, against: null, words: EN });
  assert.equal(last(said), 'Passed: 3 of 3 steps, 4 minutes, round 17.');
  assert.match(said, /3\. approve: went through\..* 3 screens/);
  const wrong = tellRound({ name: 'after an update', now: bad, against: compare(bad, [good]), words: EN });
  assert.match(wrong, /2\. price: did not go through\. "Save" is not there any more\.\n {3}picture: \/x\/2\.png\n3\. approve: not reached\./);
  assert.match(wrong, /Since round 17\n- broke: price/);
  assert.match(wrong, /"round 18".*may still/);
  assert.equal(last(wrong), 'Did not pass: it stopped at "price", 1 of 3 steps went through, 4 minutes, round 18.');
  const out = result(19, [{ is: 'unreached' }], { out: 'unplayed', why: { who: 'dana', kind: 'unseen', words: 'My calls' } });
  assert.match(last(tellRound({ name: 'x', now: out, against: null, words: EN })), /^Not played: dana could not come in/);
  assert.match(last(tellRound({ name: 'x', now: good, against: null, words: wordsOf('he') })), /^עבר: 3 מתוך 3 צעדים/);
});

test('what stopped once and went through the second time is said, and is no alarm', () => {
  const said = tellRound({ name: 'x', now: result(18, [ok(), ok(), ok()]), first: result(17, [ok(), { is: 'failed', stop: { kind: 'gone', words: 'Save' } }, { is: 'unreached' }]), against: null, words: EN });
  assert.match(said, /round 17 stopped once at "price".*second/i);
  assert.match(last(said), /^Passed/);
});

test('a system that was updated in the middle of a round: that is said, in both languages, and what fell then is not told as broken', () => {
  const fell = { is: 'failed', stop: { kind: 'gone', words: 'Save' } }, first = { ...result(17, [ok(), fell, { is: 'unreached' }]), updated: true };
  const good = tellRound({ name: 'x', now: result(18, [ok(), ok(), ok()]), first, against: null, words: EN });
  assert.match(good, /The system was updated while round 17 worked/);
  assert.doesNotMatch(good, /stopped once/);
  assert.match(last(good), /^Passed/);
  const bad = tellRound({ name: 'x', now: result(18, [ok(), fell, { is: 'unreached' }]), first, against: null, words: EN });
  assert.match(bad, /The system was updated while round 17 worked/);
  assert.match(last(bad), /^Did not pass: it stopped at "price"/);
  const unknown = result(18, [ok(), fell, { is: 'unreached' }], { out: 'updated', updated: true });
  assert.match(last(tellRound({ name: 'x', now: unknown, first, against: null, words: EN })), /^Not known: the system was updated while the round worked.*round 18/);
  assert.match(last(tellRound({ name: 'x', now: unknown, first, against: null, words: wordsOf('he') })), /^לא ידוע: המערכת עודכנה בזמן שהסבב עבד/);
  assert.equal(compare(result(19, [ok(), ok(), ok()]), [unknown]), null, 'nothing is held against it later');
});

const GUARD = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'guard', 'scripts', 'guard.mjs');
function guard(b, ...args) {
  const home = path.join(b.root, 'person'), r = spawnSync(process.execPath, [GUARD, ...args], { encoding: 'utf8', cwd: b.project, env: { ...b.env, UX_AUDIT_PERSON_HOME: home } });
  assert.doesNotMatch(r.stderr, /\n\s+at .+:\d+:\d+/, 'it fell');
  assert.ok(!existsSync(home), 'no browser was opened');
  return { code: r.status, said: r.stdout + r.stderr };
}
const homeIn = (b) => { process.env.UX_AUDITS = b.home; try { return homeOf(rootOf(b.project)); } finally { delete process.env.UX_AUDITS; } };

test('whoever has no round yet is told where its steps are written, and sees one', (t) => {
  const b = bench(t), { code, said } = guard(b, 'round', 'after an update');
  assert.equal(code, 1);
  assert.ok(said.includes(path.join(homeIn(b), 'rounds', 'after an update', 'round.json')), said);
  assert.match(said, /"beside": "\{mark\}"/);
  assert.match(guard(b, 'round', '../../x').said, /a name/);
});

test('a round goes only where somebody called the place one for trying, and its own file cannot say so', (t) => {
  const b = bench(t), file = (address, more) => b.files({ 'rounds/x/round.json': { ...ROUND, people: { dana: { in: 'x' }, manager: { in: 'x' } }, address, ...more } }, homeIn(b));
  file('https://trial.example.com', { is: 'trial', places: { 'https://trial.example.com': { is: 'trial' } } });
  assert.match(guard(b, 'round').said, /https:\/\/trial\.example\.com.*real people/s);
  // said in a run once, and taken back in a later one
  const first = b.start('quick');
  b.tool('place', 'https://trial.example.com', '--is', 'trial', '--says', 'the owner, by phone', '--run', first);
  b.fill(first, audit({ language: 'en', mode: 'quick' }));
  const second = b.start('quick');
  b.tool('place', 'https://trial.example.com', '--is', 'real', '--run', second);
  const { code, said } = guard(b, 'round', 'x');
  assert.equal(code, 1);
  assert.match(said, /real people/);
});

test('a state that lets somebody in and is not there is said before anything opens; also at an address that the person called a place for trying, which is let through', (t) => {
  const b = bench(t);
  b.files({ 'rounds/x/round.json': ROUND, 'rounds/far/round.json': { ...ROUND, address: 'https://trial.example.com' } }, homeIn(b));
  assert.match(guard(b, 'round', 'x').said, /dana.*dana\.json/s);
  b.tool('place', 'https://trial.example.com', '--is', 'trial', '--says', 'the owner, by phone', '--run', b.start('quick'));
  const { said } = guard(b, 'round', 'far');
  assert.match(said, /dana.*dana\.json/s);
  assert.doesNotMatch(said, /real people/);
});

test('a round signs beside the words, and a file that a step gave is compared by its kind and that it is there', () => {
  const round = structuredClone(ROUND);
  round.steps[2].do = [{ sign: 'Signature' }, { press: 'Approve', beside: '{mark}' }];
  round.steps[1].do.push({ sign: 'Signature' });
  assert.deepEqual(problemsOf(round), []);
  assert.match(but((r) => { r.steps[0].do = [{ sign: '' }]; }), /"sign" needs words/);
  const ways = waysOf(round, { n: 17 });
  assert.deepEqual(ways.flatMap((w) => w.steps).filter((s) => s.act === 'sign').map((s) => s.words), ['Signature', 'Signature']);
  assert.equal(ways[0].steps.filter((s) => s.act === 'see' && s.of === 1)[0].timed, true, 'a step that ends with a signature is timed');
  const walks = (gave) => new Map(ways.map((w) => [w.id, { steps: w.steps.map((s) => ({ done: true, ...(s.of === 1 && s.act === 'sign' && gave.length ? { gave } : {}) })), stopped: null }]));
  const [then, now] = [answersOf(round, ways, walks(['pdf'])), answersOf(round, ways, walks([]))];
  assert.deepEqual(then.steps[1].files, ['pdf']);
  const against = compare(now, [{ n: 16, ...then }]);
  assert.deepEqual(against.nofile, [{ name: 'write a price', kind: 'pdf' }]);
  assert.match(tellRound({ name: 'x', now: { n: 17, mark: 'round 17', at: '2026-12-30 13:00', minutes: 2, open: false, ...now }, against, words: EN }), /- no file any more: write a price \(pdf\)/);
});

test('a signature and a file that is gone are said in words, in both languages', () => {
  for (const words of [EN, wordsOf('he')]) {
    for (const key of ['acts.sign', 'stops.nobox', 'faults.nofile', 'mended.nofile', 'round.nofile']) assert.match(words.say(key, { words: 'Sign here', text: 'pdf', name: 'a step', kind: 'pdf' }), /Sign here|pdf/, key);
  }
});

test('a round writes a code on a pad of buttons as {"secret", "pad"}: with no field, and nothing else beside it', () => {
  const round = structuredClone(SAMPLE);
  round.steps[0].do.push({ secret: 'TILL_CODE', pad: true });
  assert.deepEqual(problemsOf(round), []);
  assert.deepEqual(waysOf(round, { n: 1 })[0].steps.find((s) => s.act === 'fill-secret'), { act: 'fill-secret', from: 'TILL_CODE', pad: true, of: 0 });
  for (const bad of [{ secret: 'TILL_CODE', pad: true, into: 'Code' }, { secret: 'TILL_CODE', pad: 'yes' }, { press: '4', pad: true }]) {
    const wrong = structuredClone(SAMPLE);
    wrong.steps[0].do.push(bad);
    assert.equal(problemsOf(wrong).length, 1, JSON.stringify(bad));
  }
});
