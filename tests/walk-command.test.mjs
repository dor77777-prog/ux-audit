// `learn` and `walk` before any browser opens: what they take, and that they work in a place for trying alone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { moveClock } from '../skills/ux-audit/scripts/lib/clock/command.mjs';
import { clockOf } from '../skills/ux-audit/scripts/lib/clock/record.mjs';
import { HANDS, HELP, helpFor, helpOf, parse } from '../skills/ux-audit/scripts/lib/person/args.mjs';
import { pass } from '../skills/ux-audit/scripts/lib/person/gate.mjs';
import { there, wordsOf } from '../skills/ux-audit/scripts/lib/person/learn.mjs';
import { fillIn, idsOf, marksOf, placeOf, player, putOf, valueFor } from '../skills/ux-audit/scripts/lib/person/play.mjs';
import { doneOf, walk } from '../skills/ux-audit/scripts/lib/person/walk.mjs';
import { walkedStory } from '../skills/ux-audit/scripts/lib/person/walk-story.mjs';
import { storiesOf } from '../skills/ux-audit/scripts/lib/story-keep.mjs';
import { storyClaims } from '../skills/ux-audit/scripts/lib/story-run.mjs';
import { standing } from '../skills/ux-audit/scripts/lib/real.mjs';

test('learn takes an act by its words, or by hand between two commands', () => {
  const o = parse(['learn', 'desk', 'book', '--kind', 'make', '--on', '/orders/new', '--press', 'New order', '--press', 'Save', '--fill', 'Day=+2', '--fill', 'Rush = yes', '--run', '/r']);
  assert.deepEqual([o.member, o.name, o.kind, o.on, o.press, o.fill], ['desk', 'book', 'make', '/orders/new', ['New order', 'Save'], ['Day=+2', 'Rush = yes']]);
  assert.deepEqual(parse(['learn', 'boss', 'reopen', '--kind', 'undo', '--press', 'Reopen', '--after', 'approve, cancel']).after, ['approve', 'cancel']);
  assert.equal(parse(['learn', 'boss', 'approve', '--kind', 'answer', '--by-hand']).byHand, true);
  assert.equal(parse(['learn', 'boss', 'approve', '--done']).done, true);
  assert.equal(parse(['learn', 'boss', 'approve', '--forget']).forget, true);
  for (const [args, why] of [[['learn', 'boss', 'approve'], /--press|--by-hand/], [['learn', 'boss', 'approve', '--press', 'Approve'], /--kind/], [['learn', 'boss', 'approve', '--kind', 'nice', '--press', 'x'], /make, note, move, money, answer, undo or end/], [['learn', 'boss', 'a b!', '--kind', 'end', '--press', 'x'], /name/], [['learn', 'desk', 'book', '--kind', 'make', '--press', 'Save'], /--on/]]) assert.throws(() => parse(args), why, args.join(' '));
});

test('what one command takes is told alone, and the whole list only without its name', () => {
  const learn = helpOf('learn');
  assert.match(learn, /^  learn <member> <name>[\s\S]*--by-hand, and later --done/);
  assert.doesNotMatch(learn, /walk <member>,<member>|close <member>/);
  assert.match(helpOf('roam'), /--more goes on[\s\S]*roam <member> --beside <member>/);
  for (const name of Object.keys(HANDS)) assert.ok(helpOf(name).length > 10, `nothing is told of ${name}`);
  assert.equal(helpOf('nothing-like-it'), HELP);
  assert.deepEqual([['learn', '--help'], ['learn', 'desk', '--help'], ['--help'], []].map(helpFor), [helpOf('learn'), helpOf('learn'), HELP, HELP]);
  assert.deepEqual([['type', 'ben', '--help'], ['learn', 'desk', 'book'], ['note', 'ben', 'it says --help']].map(helpFor), [null, null, null]);
});

test('of many buttons those that share a word with what was asked are named first, and it is said that there are more', () => {
  const many = Array.from({ length: 20 }, (_, i) => `Button ${String.fromCharCode(97 + i)}`);
  assert.match(there([...many, 'Reopen'], 'Reopen issue'), /^"Reopen", "Button a", .* and 7 more$/);
  assert.equal(there(['Save', 'Cancel'], 'Send'), '"Save", "Cancel"');
});

test('walk takes those who are in, and the routes by their numbers', () => {
  const o = parse(['walk', 'desk,boss,worker', '--routes', '1-3, 7', '--on', '/orders, /mine', '--seconds', '40']);
  assert.deepEqual([o.member, o.members, o.routes, o.on, o.seconds], ['desk', ['desk', 'boss', 'worker'], [1, 2, 3, 7], ['/orders', '/mine'], 40]);
  assert.equal(parse(['walk', 'desk', '--more']).more, true);
  for (const args of [['walk', 'desk', '--routes', 'x'], ['walk', 'desk', '--routes', '5-2'], ['walk', 'desk,No one!', '--routes', '1'], ['walk', 'desk']]) assert.throws(() => parse(args), undefined, args.join(' '));
  assert.match(HELP, /learn <member> <name>/);
  assert.match(HELP, /walk <member>,<member>/);
});

test('where real people work neither of them passes the gate, and each says why in a sentence of its own', (t) => {
  const base = mkdtempSync(join(tmpdir(), 'ux walk ')), run = join(base, 'runs', 'one'), at = 'http://localhost:4103';
  t.after(() => rmSync(base, { recursive: true, force: true }));
  mkdirSync(run, { recursive: true });
  const comesIn = (places) => { writeFileSync(join(run, 'run.json'), JSON.stringify({ places })); const now = standing(run, [at]); return { member: 'ben', run, origins: [at], real: now[at].level !== 'trial', open: now[at].level === 'trial' ? [at] : [], eyes: 'x' }; };
  const real = comesIn({ [at]: { is: 'real' } });
  assert.throws(() => pass(real, 'learn'), /^UsageError: real people use this place, and learn makes records/);
  assert.throws(() => pass(real, 'walk'), /^UsageError: real people use this place, and walk makes records and does every act/);
});

test('each record of a route has an account of its own days, and nobody is asked to tell of it', (t) => {
  const run = mkdtempSync(join(tmpdir(), 'ux walk '));
  t.after(() => rmSync(run, { recursive: true, force: true }));
  const route = { n: 12, why: 'side', steps: [{ act: 'add', by: 'desk' }, { act: 'add', by: 'desk', of: 2 }, { act: 'pay', by: 'desk', amount: 'less' }, { act: 'cancel', by: 'boss', of: 2, days: 8 }] };
  for (const [i, s] of route.steps.entries()) walkedStory(run, { route, step: s, words: `Zab${s.of ?? 1}`, day: i === 3 ? 9 : 1 });
  const { stories } = storiesOf(run);
  assert.deepEqual(stories.map((s) => [s.id, s.events[0].record, s.events[0].turn, s.events[0].by, s.events.slice(1).map((e) => [e.day, e.did, e.by])]), [['WALK12', 'Zab1 (route 12)', 'part', 'walk', [[1, 'add', 'desk'], [1, 'pay (less)', 'desk']]], ['WALKB12', 'Zab2 (route 12)', 'ordinary', 'walk', [[1, 'add', 'desk'], [9, 'cancel', 'boss']]]]);
  assert.deepEqual(storyClaims(run), { broken: [], claims: [] });
});

test('the number of a record is taken out of its address and put into another one, also behind a "#"', () => {
  assert.deepEqual(['http://x/desk/jobs/41', 'http://x/#/appt/12', '/a/5/b/77?tab=1', 'http://x/#/desk?date=2026-01-01', '/jobs'].map(idsOf), [['41'], ['12'], ['5', '77'], [], []]);
  assert.deepEqual([fillIn('/boss/jobs/#', ['41']), fillIn('/#/appt/#', ['12']), fillIn('/app#/appt/#', ['12']), fillIn('/a/#/b/#', ['1']), fillIn('/x/#', ['1', '2'])], ['/boss/jobs/41', '/#/appt/12', '/app#/appt/12', null, null]);
});

test('what a place said is taken as it stood: a row by its columns, a page by its lines, and amounts in the middle of a line by their names', () => {
  const row = placeOf({ address: 'http://x/jobs', landed: 'http://x/jobs', status: 200, rows: [{ facts: { Name: 'Trial Zabc', State: 'Open', 3: 'x' }, cells: ['Trial Zabc', 'Open', 'x'], buttons: ['Close'] }], all: ['Jobs', 'Open'], numbers: [{ by: 'Open', n: '4' }], heading: 'Jobs' }, { role: 'desk', member: 'desk', own: '/jobs/#' });
  assert.deepEqual([row.here, row.one, row.says, row.facts, row.buttons, row.counts, row.at], [true, undefined, ['Trial Zabc', 'Open', 'x'], { Name: 'Trial Zabc', State: 'Open' }, ['Close'], [{ by: 'Open', n: '4' }], '/jobs']);
  const own = placeOf({ address: 'http://x/jobs/41', landed: 'http://x/jobs/41', status: 200, page: true, rows: [], facts: { Phone: '050-0000001' }, all: ['Trial Zabc', 'Open', 'מחיר ₪300 · שולם ₪0 · יתרה ₪300'], buttons: ['Close'] }, { role: 'desk', member: 'desk', own: '/jobs/#' });
  assert.deepEqual([own.one, own.here, own.facts], [true, true, { 'מחיר': '₪300', 'שולם': '₪0', 'יתרה': '₪300', Phone: '050-0000001' }]);
  const gone = placeOf({ address: 'http://x/jobs/41', landed: 'http://x/login', status: 200, page: true, rows: [], facts: {}, all: ['Sign in'] }, { role: 'x', member: 'x' });
  assert.equal(gone.here, false);
});

test('a field is filled by what it is, and a word of the one who teaches goes before it', () => {
  const field = (more) => ({ key: 'field|form||x', nth: 0, kind: 'field', words: 'X', tag: 'input', type: 'text', v: '', ...more }), now = { n: 1, k: 2, count: 3, today: '2026-12-31' };
  assert.match(valueFor(putOf(field({ words: 'שם מלא' }), { act: 'make' }), now), /^ניסיון ז/);
  assert.match(valueFor(putOf(field({ words: 'Phone', type: 'tel' }), {}), now), /^050-0000\d{3}$/);
  assert.equal(valueFor(putOf(field({ type: 'date' }), { asked: '+2' }), now), '2027-01-02');
  assert.equal(putOf(field({ type: 'date', v: '2026-12-31' }), { act: 'make' }), null);
  assert.deepEqual(['move', 'money', 'end'].map((act) => putOf(field({ type: 'date', v: '2026-12-31' }), { act })?.as), ['days', undefined, undefined], 'the day of a payment is what the product put there, and a move is a move only to another day');
  assert.deepEqual(['move', 'make', 'end'].map((act) => putOf(field({ type: 'time', v: '10:00' }), { act })?.as), ['time', 'time', undefined]);
  const amount = putOf(field({ type: 'number', v: '80' }), {});
  assert.deepEqual([amount.stands, valueFor(amount, now), valueFor(amount, { ...now, amount: 'less' }), valueFor(amount, { ...now, amount: 'more' }), valueFor(amount, { ...now, amount: 'nothing' })], [true, '80', '40', '160', '0']);
  assert.equal(putOf(field({ kind: 'choice', tag: 'select', v: 'a' }), { alone: true }).as, 'other');
  assert.equal(putOf(field({ kind: 'choice', tag: 'select', v: 'a' }), { act: 'make' }), null);
  assert.equal(putOf(field({ kind: 'choice', tag: 'select', v: '' }), {}).as, 'other', 'a choice that stands empty is asked for');
  assert.equal(putOf(field({ v: 'Trial Zabc' }), { words: 'zabc' }), null, 'the name by which the record is found is not written over');
  assert.equal(putOf(field({ v: 'Trial Zabc' }), { words: 'zabc', asked: 'Dana' }).v, 'Dana');
  assert.equal(putOf(field({ kind: 'tick', tag: 'input', type: 'checkbox', v: 'no' }), { asked: 'yes' }).v, 'yes');
});

/** A side with no browser: `pages` answers each address with what record-page.mjs would have read there. */
const sideOf = (role, pages, asked = []) => ({ role, who: { member: role, origins: ['http://x'], asked: { address: 'http://x/' } }, asked, go: async (what, order) => { asked.push(...order.addresses.map((a) => a.slice('http://x'.length))); return { seen: order.addresses.map((address) => ({ rows: [], facts: {}, all: [], numbers: [], buttons: [], status: 200, landed: address, address, ...pages[address.slice('http://x'.length)] })) }; } });
const inRun = (t, screens = {}) => { const run = mkdtempSync(join(tmpdir(), 'ux play ')); t.after(() => rmSync(run, { recursive: true, force: true })); mkdirSync(join(run, 'acts')); for (const [member, list] of Object.entries(screens)) writeFileSync(join(run, 'acts', `${member}.json`), JSON.stringify({ member, role: member, screens: Object.fromEntries(list.map((s) => [s, { controls: {} }])) })); return run; };
const refuse = (why) => { throw new Error(why); };

test('the page of a record is found by the first look: where its row leads, and also where a page of somebody that it belongs to stands beside it', async (t) => {
  const row = { rows: [{ facts: {}, cells: ['Zabc'], links: ['/#/appt/12'], buttons: [] }] }, page = { page: true, heading: 'Zabc', all: ['Zabc'] }, side = sideOf('desk', { '/#/desk': row, '/#/people': { rows: [{ ...row.rows[0], links: ['/#/people/7'] }] }, '/#/appt/12': page, '/#/people/7': page });
  const kept = {}, p = player({ sides: { desk: side }, run: inRun(t, { desk: ['/#/desk', '/#/people'] }), t: kept, refuse });
  const places = await p.look({ words: 'Zabc', ids: ['12'], at: { 'desk /#/appt/#': '/#/appt/12' }, landed: 'http://x/#/appt/12' });
  assert.equal(kept.own.desk, '/#/appt/#');
  assert.deepEqual(places.filter((x) => x.one).map((x) => x.asked), ['/#/appt/12']);
  assert.deepEqual([...side.asked].sort(), ['/#/appt/12', '/#/desk', '/#/people', '/#/people/7'], 'each address is read once');
});

test('that somebody has by chance the same number as the record makes their page no page of the record', async (t) => {
  const person = (id) => ({ rows: [{ facts: {}, cells: ['Zabc'], links: [`/people/${id}`], buttons: [] }] }), pages = { '/jobs/7': { page: true, all: ['Zabc'] }, '/jobs/8': { page: true, all: ['Zabc'] } }, side = sideOf('desk', pages), kept = {}, p = player({ sides: { desk: side }, run: inRun(t, { desk: ['/people'] }), t: kept, refuse });
  for (const [id, who] of [['8', 3], ['7', 7]]) { pages['/people'] = person(who); await p.look({ words: 'Zabc', ids: [id], at: { 'desk /jobs/#': `/jobs/${id}` }, landed: `http://x/jobs/${id}` }); }
  assert.deepEqual([kept.own.desk, kept.ways.desk], ['/jobs/#', { '/people/#': false }]);
});

test('a page that never showed the record is looked at less and less, and one that showed it once each time', async (t) => {
  const row = { rows: [{ facts: {}, cells: ['Zabc'], links: [], buttons: [] }] }, pages = { '/a': row }, side = sideOf('desk', pages), p = player({ sides: { desk: side }, run: inRun(t, { desk: ['/a', '/b', '/late'] }), t: {}, refuse }), times = (at) => side.asked.filter((x) => x === at).length;
  for (let n = 0; n < 60; n += 1) { if (n === 20) pages['/late'] = row; await p.look({ words: 'Zabc', ids: ['1'], at: {} }); }
  assert.equal(times('/a'), 60);
  assert.ok(times('/b') < 16, `${times('/b')} times`);
  assert.ok(times('/late') > 40, 'the record came there later, and nobody saw it');
});

test('whether an act stands there is asked of the page on which the record is, and not of the page of another one that somebody named', (t) => {
  const p = player({ sides: { desk: sideOf('desk', {}) }, run: inRun(t), t: {}, refuse }), close = { on: '/jobs/#', presses: [{ words: 'Close' }] }, other = { role: 'desk', at: '/jobs/#', here: false, buttons: [] }, own = { ...other, here: true, one: true, buttons: ['Close'] };
  assert.equal(p.offered(close, 'desk', [other, own]), true);
  assert.equal(p.offered(close, 'desk', [other, { ...own, buttons: ['Open again'] }]), false);
  assert.equal(p.offered(close, 'desk', [other]), false);
  /* what the reading of a page does not know as a button is tried, for nobody can say that it is not there */
  assert.equal(p.offered({ ...close, presses: [{ words: 'More', unseen: true }] }, 'desk', [own]), undefined);
});

test('where many pages never show the record each is given up on sooner, and the last of them has its turn at the third look', async (t) => {
  const many = Array.from({ length: 16 }, (_, i) => `/p${i}`), side = sideOf('desk', { '/p15': { rows: [{ facts: {}, cells: ['Zabc'], links: [], buttons: [] }] } }), p = player({ sides: { desk: side }, run: inRun(t, { desk: many }), t: {}, refuse }), times = (at) => side.asked.filter((x) => x === at).length;
  for (let n = 0; n < 3; n += 1) await p.look({ words: 'Zabc', ids: ['1'], at: {} });
  assert.deepEqual([times('/p0'), times('/p15')], [2, 1]);
});

test('a day that was typed by hand is so many days from the day of the copy, also where its clock was moved', () => {
  const at = 'http://x/jobs/new', typed = [{ at, kind: 'field', words: 'Day', text: '2027-03-12' }, { at, kind: 'button', words: 'Save' }];
  assert.deepEqual(wordsOf(typed, 'make', '2027-03-10'), { on: '/jobs/new', press: ['Save'], fill: ['Day=+2'] });
});

test('no two records of a long walk go by the same words or the same phone, in either language', () => {
  const values = (as, words, many) => new Set(Array.from({ length: many }, (_, i) => valueFor({ as, words, tag: 'input', type: 'text' }, { ...marksOf(7000 + i), today: '2026-12-31' }))).size;
  assert.deepEqual([values('text', 'שם', 4900), values('text', 'Name', 4900), values('mail', 'Mail', 4900), values('phone', 'Phone', 800)], [4900, 4900, 4900, 800]);
});

/** One field and one button: what drive-page.mjs answers when a record was made, and it stands on its page after that. */
const maker = { name: 'add', on: '/new', writes: ['POST /jobs'], presses: [{ key: 'button|||Add', nth: 0, kind: 'button', words: 'Add', put: [{ key: 'field|||Name', nth: 0, kind: 'field', words: 'Name', as: 'text', tag: 'input', type: 'text' }] }] };
const making = (pages, first) => { let id = first; const made = [], side = sideOf('desk', pages), look = side.go; side.go = async (what, order) => { if (order.do !== 'use') return look(what, order); const name = order.steps[0].fills[0].v; id += 1; made.push(name); pages.made?.(id, name, made.length); const url = `http://x/jobs/${id}`; return { did: [{ ms: 1, turns: [{ before: { lines: [], url: 'http://x/new' }, after: { lines: [], url }, answers: [{ method: 'POST', path: '/jobs', status: 303 }], put: [{ key: 'field|||Name', nth: 0, to: name }] }] }] }; }; return { side, made }; };
const line = (id) => ({ facts: {}, cells: [`${id}`], links: [`/jobs/${id}`], buttons: [] });

test('a new record whose words an older one goes by already is left, and another one is made', async (t) => {
  const pages = { made: (id, name, n) => { pages['/jobs'] = { rows: n === 1 ? [line(12), line(id)] : [line(id)] }; pages[`/jobs/${id}`] = { page: true, all: [name] }; } }, { side, made } = making(pages, 40), kept = {};
  const { record, places } = await player({ sides: { desk: side }, run: inRun(t, { desk: ['/jobs'] }), t: kept, refuse }).fresh(maker, 'desk');
  assert.deepEqual([made.length, record.ids], [2, ['42']]);
  assert.deepEqual(places.filter((p) => p.here).map((p) => p.asked), ['/jobs', '/jobs/42'], 'what the older one says is held against the new one');
});

test('also the first record of a run, where the list has the older one alone, and the way to the page is known from then on', async (t) => {
  const pages = { made: (id, name, n) => { pages['/jobs'] = { rows: [line(n === 1 ? 12 : id)] }; pages[`/jobs/${id}`] = { page: true, all: [name] }; } }, { side, made } = making(pages, 40), kept = {};
  const { record } = await player({ sides: { desk: side }, run: inRun(t, { desk: ['/jobs'] }), t: kept, refuse }).fresh(maker, 'desk');
  assert.deepEqual([made.length, record.ids, kept.ways.desk], [2, ['42'], { '/jobs/#': true }]);
});

test('where a line of something else holds each new record, it is no older one: the third is taken, and nobody asks again', async (t) => {
  const pages = { made: (id, name) => { pages['/jobs'] = { rows: [line(3), line(id)] }; pages[`/jobs/${id}`] = { page: true, all: [name] }; } }, { side, made } = making(pages, 40), p = player({ sides: { desk: side }, run: inRun(t, { desk: ['/jobs'] }), t: {}, refuse });
  assert.deepEqual([(await p.fresh(maker, 'desk')).record.ids, made.length], [['43'], 3]);
  assert.deepEqual([(await p.fresh(maker, 'desk')).record.ids, made.length], [['44'], 4]);
});

test('of two rows with the same words the one whose number is that of the record leads to its page', async (t) => {
  const pages = { '/jobs': { rows: [line(3), line(43)] }, '/jobs/3': { page: true, all: ['Zabc'] }, '/jobs/43': { page: true, all: ['Zabc'] } }, side = sideOf('boss', pages), p = player({ sides: { boss: side }, run: inRun(t, { boss: ['/jobs'] }), t: { alike: true }, refuse });
  const places = await p.look({ words: 'Zabc', ids: ['43'], at: {}, landed: 'http://x/jobs/43' });
  assert.deepEqual(places.filter((x) => x.one).map((x) => x.asked), ['/jobs/43']);
  assert.ok(!side.asked.includes('/jobs/3'), 'the page of the other one is read as if it were its own');
});

test('a run whose report is made and that was tidied is not walked on: what its lines stand on is gone', async (t) => {
  const run = inRun(t), put = (name, what) => writeFileSync(join(run, name), JSON.stringify(what));
  mkdirSync(join(run, 'tables'));
  put('acts.json', { acts: { add: { name: 'add', kind: 'make', by: { desk: maker } } } });
  put('routes.json', { seed: 1, routes: [{ n: 1, steps: [{ act: 'add', by: 'desk' }] }] });
  put('tables/walk-desk-1.json', { command: 'walk', member: 'desk', walked: [1], queue: [], differs: [{ n: 'D1' }] });
  await assert.rejects(walk({ members: ['desk'], more: true }, run, { away: () => '', refuse, held: () => assert.fail('it went on') }), /was tidied.*a run of its own/);
});

test('of every walk it is said how many of its acts were done, and which act was never done: a walk that stopped after the first act is no clean one', () => {
  const step = (act, did, more) => ({ act, by: 'desk', did, ...more }), routes = [1, 2, 3, 4].map((n) => ({ n, walked: [step('add', true), step('close', false), step('pay', false), step('pay', false)] }));
  const empty = doneOf(routes);
  assert.match(empty[0], /4 of 16 acts were done/);
  assert.match(empty.join('\n'), /THIS WALK SAYS ALMOST NOTHING: after the making of a record 0 of 12/);
  assert.match(empty.join('\n'), /never done: pay@desk \(8 times\), close@desk \(4 times\)/);
  assert.match(empty.join('\n'), /by hand.*routes.*--again/s);
  /* most of them were done, and one never: it is named, and the rest stands */
  const some = doneOf([1, 2, 3].map((n) => ({ n, walked: [step('add', true), step('close', true), step('open', n > 1), step('pay', false)] })));
  assert.match(some[0], /8 of 12 acts were done/);
  assert.doesNotMatch(some.join('\n'), /ALMOST NOTHING|open@desk/);
  assert.match(some.join('\n'), /never done: pay@desk \(3 times\)/);
  /* a value that was not taken is a rule of the product, and an act that had its turn once says nothing */
  assert.equal(doneOf([{ n: 1, walked: [step('add', true), step('close', true), step('pay', false, { rule: true }), step('open', false)] }]).length, 1);
  /* one short route, and its second act ended the record: that is no verdict yet */
  assert.equal(doneOf([{ n: 1, walked: [step('add', true), step('close', true), step('pay', false), step('open', false), step('note', false)] }]).poor, undefined);
  /* what was dealt anew after something was mended is judged alone */
  const good = [5, 6, 7].map((n) => ({ n, walked: [step('add', true), step('close', true), step('open', true), step('pay', true), step('close', true)] }));
  assert.deepEqual([doneOf([...routes, ...good]).poor?.length, doneOf([...routes, ...good], { from: 5 }).poor, doneOf(routes, { from: 5 }).poor?.length], [undefined, undefined, 2]);
  assert.doesNotMatch(doneOf([...routes, ...good], { from: 5 }).join('\n'), /never done/);
  assert.deepEqual(doneOf([]), []);
});

/** A walk of one route that stands before an act after eight days, with pages that the test hands over. */
function withDays(t) {
  const base = mkdtempSync(join(tmpdir(), 'ux walk ')), run = join(base, 'runs', 'one'), at = 'http://localhost:4103', put = (name, what) => writeFileSync(join(run, name), JSON.stringify(what));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  mkdirSync(join(run, 'tables'), { recursive: true });
  const press = (words) => ({ key: `k|${words}`, nth: 0, kind: 'act', words }), recipe = (name, on, words, writes) => ({ desk: { name, on, presses: [press(words)], writes: [writes] } });
  put('run.json', { places: { [at]: { is: 'trial', says: 'x' } } });
  put('acts.json', { acts: { make: { name: 'make', kind: 'make', by: recipe('make', '/new', 'Save', 'POST /orders') }, close: { name: 'close', kind: 'end', by: recipe('close', '/orders/#', 'Close', 'POST /orders/#/close') } }, places: {} });
  put('routes.json', { routes: [{ n: 1, why: 'clock', steps: [{ act: 'make', by: 'desk' }, { act: 'close', by: 'desk', days: 8 }] }] });
  put('tables/walk-desk-1.json', { command: 'walk', member: 'desk', number: 1, where: '', at: '', steps: 0, differs: [], look: [], tried: [], took: 0, acts: 1, spent: 0, not: [], walked: [], queue: [1], again: {}, names: {}, pictures: {},
    now: { route: 1, i: 1, records: { 1: { words: 'Zed', ids: ['7'], at: {}, landed: `${at}/orders/7`, put: [] } }, places: {}, history: { 1: ['make@desk'] }, steps: [{ act: 'make', by: 'desk', did: true }] } });
  const days = () => Math.round(clockOf(run).shift / 86_400_000), page = (lines, url = `${at}/orders/7`) => ({ lines: lines.map((x) => ({ t: x })), url });
  const play = (go) => walk({ members: ['desk'], more: true }, run, { away: () => null, refuse: (m) => { throw new Error(m); }, held: async (_, work) => work({ desk: { who: { member: 'desk', run, origins: [at], asked: { address: at } }, role: 'desk', home: async () => {}, go } }) });
  return { run, at, days, play, page };
}

test('a walk that broke after the days had passed does not let them pass a second time, and brings the clock back when the route is over', async (t) => {
  const { run, at, days, play, page } = withDays(t), seen = [];
  await assert.rejects(play(async () => { throw new Error('the browser is gone'); }), /the browser is gone/);
  assert.equal(days(), 8);
  await play(async (_, o) => { seen.push(days()); return o.do === 'use' ? { did: [{ ms: 1, turns: [{ put: [], answers: [{ method: 'POST', path: '/orders/7/close', status: 200 }], before: page([]), after: page(['Closed']) }] }] } : { seen: [] }; });
  assert.ok(seen.length && seen.every((d) => d === 8), `the days in which it went on: ${seen}`);
  assert.equal(days(), 0);
  assert.ok(JSON.parse(readFileSync(join(run, 'tables', 'walk-desk-1.json'), 'utf8')).walked.includes(1));
});

test('a walk of which hardly an act was done says so before anything else, and leaves it in its table for the list of what was not tried', async (t) => {
  const { run, play } = withDays(t), close = { act: 'close', by: 'desk' };
  writeFileSync(join(run, 'routes.json'), JSON.stringify({ routes: [{ n: 1, why: 'pairs', steps: [{ act: 'make', by: 'desk' }, ...Array(12).fill(close)] }] }));
  const text = (await play(async (_, o) => (o.do === 'use' ? { did: [] } : { seen: [] }))).join('\n');
  assert.match(text, /1 of 13 acts were done[^]*THIS WALK SAYS ALMOST NOTHING[^]*never done: close@desk \(12 times\)[^]*Nothing differs in the little that was walked[^]*hardly anything of them was walked/);
  assert.doesNotMatch(text, /all of it was walked/);
  assert.deepEqual(JSON.parse(readFileSync(join(run, 'tables', 'walk-desk-1.json'), 'utf8')).little, [0, 12]);
});

test('after what stood in the way is gone and the routes were dealt anew, a good walk is a good walk: nothing of the empty one is said any more', async (t) => {
  const { run, at, play, page } = withDays(t), make = { act: 'make', by: 'desk' }, close = { act: 'close', by: 'desk' }, table = join(run, 'tables', 'walk-desk-1.json'), was = JSON.parse(readFileSync(table, 'utf8'));
  writeFileSync(join(run, 'routes.json'), JSON.stringify({ again: 2, routes: [{ n: 1, why: 'pairs', steps: [make, ...Array(12).fill(close)], walked: [{ ...make, did: true }, ...Array(12).fill({ ...close, did: false })] }, { n: 2, why: 'pairs', steps: [make, close] }] }));
  writeFileSync(join(run, 'tables', 'walk-moments.jsonl'), '');
  writeFileSync(table, JSON.stringify({ ...was, walked: [1], queue: [2], little: [0, 12], now: { ...was.now, route: 2 } }));
  const text = (await play(async (_, o) => (o.do === 'use' ? { did: [{ ms: 1, turns: [{ put: [], answers: [{ method: 'POST', path: '/orders/7/close', status: 200 }], before: page([]), after: page(['Closed'], `${at}/orders/7`) }] }] } : { seen: [] }))).join('\n');
  assert.match(text, /2 of 2 acts were done/);
  assert.doesNotMatch(text, /ALMOST NOTHING|never done/);
  assert.match(text, /all of it was walked/);
  assert.equal(JSON.parse(readFileSync(table, 'utf8')).little, undefined);
});

test('a clock that somebody else moved in the middle of a route ends that route, and it is said: nothing of it is written for a day on which it was not', async (t) => {
  const { run, days, play, page } = withDays(t);
  const text = (await play(async (_, o) => { if (o.do !== 'use') return { seen: [] }; moveClock(run, 'now'); return { did: [{ ms: 1, turns: [{ put: [], answers: [{ method: 'POST', path: '/orders/7/close', status: 200 }], before: page([]), after: page(['Closed']) }] }] }; })).join('\n');
  const t1 = JSON.parse(readFileSync(join(run, 'tables', 'walk-desk-1.json'), 'utf8')), log = join(run, 'tables', 'walk-moments.jsonl');
  assert.equal(days(), 0);
  assert.match(t1.not.map((x) => `${x.act}: ${x.why}`).join(), /close@desk: .*clock.*somebody else.*middle/);
  assert.match(text, /clock.*somebody else/);
  assert.equal(existsSync(log) ? readFileSync(log, 'utf8') : '', '', 'the act was written as if it were eight days later');
});

test('where each role has an address of its own, everybody is sent to theirs', async (t) => {
  const base = mkdtempSync(join(tmpdir(), 'ux walk ')), run = join(base, 'runs', 'one'), asked = [];
  t.after(() => rmSync(base, { recursive: true, force: true }));
  mkdirSync(run, { recursive: true });
  const side = (member, at) => ({ who: { member, run, origins: [at], asked: { address: `${at}/` } }, role: member, go: async (what, o) => { asked.push(...[o.address ?? o.addresses].flat().map((to) => [member, to])); return { seen: [], did: [] }; } });
  const play = player({ sides: { client: side('client', 'http://localhost:3000'), office: side('office', 'http://localhost:3001') }, run, t: { on: ['/orders'] }, refuse: (m) => { throw new Error(m); } });
  await play.act({ name: 'close', on: '/orders/#', presses: [{ key: 'k', nth: 0, kind: 'act', words: 'Close' }], writes: [] }, 'office', { ids: ['41'], at: {}, words: 'Zed' });
  await play.look({ ids: ['41'], at: {}, words: 'Zed' });
  assert.deepEqual(asked.sort(), [['client', 'http://localhost:3000/orders'], ['office', 'http://localhost:3001/orders'], ['office', 'http://localhost:3001/orders/41']]);
  assert.equal(play.addressOf('http://localhost:3001/orders', 'office'), 'http://localhost:3001/orders');
  assert.throws(() => play.addressOf('http://localhost:3001/orders', 'client'), /not an address/);
});
