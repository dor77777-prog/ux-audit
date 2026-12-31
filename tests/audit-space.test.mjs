// A business of the check in a living system: the commands of whoever leads, and that no report is made while one of them is open.
import assert from 'node:assert/strict';
import { appendFileSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { audit, bench } from './audit-bench.mjs';
import { judge } from '../skills/ux-audit/scripts/lib/person/real.mjs';
import { copyInWords, levelOf } from '../skills/ux-audit/scripts/lib/real.mjs';

const APP = 'https://app.example', NAME = 'מוסך בדיקה 7';
const ran = (t) => { const b = bench(t); return { b, run: b.start() }; };
const spaceIn = (b, run, at = APP) => b.read(path.join(run, 'run.json')).places[at].space;
const open = (b, ...more) => b.tool('space', 'open', `${APP}/signup?x=1`, '--name', NAME, '--by', 'POST /api/signup', '--apart', 'orders.js 12: no business reaches another', '--says', 'the owner said yes, in the chat', ...more);
/** What the hands write once the product showed the business. */
const opened = (b, run, more = {}) => { const file = path.join(run, 'run.json'), about = b.read(file); Object.assign(about.places[APP].space, { opened: '2026-12-30T08:00:00.000Z', number: '71', names: ['bdika7'], ...more }); b.files({ 'run.json': about }, run); };
const wrote = (run, row) => appendFileSync(path.join(run, 'made.jsonl'), `${JSON.stringify({ space: APP, at: '2026-12-30T09:00:00Z', ...row })}\n`);
const LEAK = { leak: 'call older', id: '900', what: 'GET /api/history', by: 'a1' };

test('a business is said once, by its name, the act that opens it and the yes of the person; and it is looked at like a real place until it is open', (t) => {
  const { b, run } = ran(t);
  assert.match(open(b), new RegExp(`${NAME}.*not open yet`));
  assert.deepEqual(b.read(path.join(run, 'run.json')).places, { [APP]: { is: 'real', space: { name: NAME, by: 'POST /api/signup', says: 'the owner said yes, in the chat', apart: 'orders.js 12: no business reaches another' } } });
  const at = levelOf(run, APP);
  assert.deepEqual([at.level, at.space.home, at.space.name, at.space.by], ['space', APP, NAME, ['POST /api/signup']]);
  /* before it is open it may be said again; once it is open there is one at a time */
  b.tool('space', 'open', APP, '--name', 'Garage check 8', '--by', 'POST /api/signup, POST /api/onboarding', '--apart', 'orders.js 12: no business reaches another', '--says', 'yes');
  assert.deepEqual(levelOf(run, APP).space.by, ['POST /api/signup', 'POST /api/onboarding']);
  opened(b, run);
  assert.match(b.refused('space', 'open', APP, '--name', NAME, '--by', 'signUp', '--apart', 'orders.js 12: no business reaches another', '--says', 'yes'), /open already.*space gone/s);
});

test('what is not surely said is refused in words, and nothing is written', (t) => {
  const { b, run } = ran(t);
  const no = (why, ...args) => assert.match(b.refused('space', ...args), why, args.join(' '));
  no(/--name/, 'open', APP, '--by', 'signUp', '--apart', 'orders.js 12: no business reaches another', '--says', 'x');
  no(/--by/, 'open', APP, '--name', NAME, '--says', 'x');
  no(/--says/, 'open', APP, '--name', NAME, '--by', 'signUp');
  no(/4 letters and a number/, 'open', APP, '--name', 'Garage check', '--by', 'signUp', '--apart', 'orders.js 12: no business reaches another', '--says', 'x');
  no(/4 letters and a number/, 'open', APP, '--name', 'abc 7', '--by', 'signUp', '--apart', 'orders.js 12: no business reaches another', '--says', 'x');
  no(/DELETE|--by/, 'open', APP, '--name', NAME, '--by', 'DELETE /api/garages/3', '--says', 'x');
  no(/one address for everything/, 'open', APP, '--name', NAME, '--by', 'POST /graphql', '--says', 'x');
  no(/pays/, 'open', APP, '--name', NAME, '--by', 'POST /api/checkout', '--says', 'x');
  no(/place for trying/, 'open', 'http://localhost:3000', '--name', NAME, '--by', 'signUp', '--apart', 'orders.js 12: no business reaches another', '--says', 'x');
  no(/http/, 'open', 'app.example', '--name', NAME, '--by', 'signUp', '--apart', 'orders.js 12: no business reaches another', '--says', 'x');
  for (const [what, ...more] of [['allow', 'POST /api/invoices', '--says', 'x'], ['gone', 'seen'], ['stays', 'x'], ['failed', '--at', 'code', '--says', 'x'], ['looked', '--says', 'x']]) no(/no business of the check/, what, APP, ...more);
  assert.equal(b.read(path.join(run, 'run.json')).places, undefined);
});

test('papers of payment and messages are opened by the lead, one by one, with the reason; what really pays never', (t) => {
  const { b, run } = ran(t);
  open(b);
  b.tool('space', 'allow', APP, 'POST /api/invoices, sendReminder', '--says', 'lib/invoices.js:12 writes a row and nothing else');
  b.tool('space', 'allow', APP, 'POST /studio/plan, DELETE /api/subscription', '--says', 'routes/plan.js:8');
  assert.deepEqual(spaceIn(b, run).allow, [
    ...['POST /api/invoices', 'sendReminder'].map((what) => ({ what, says: 'lib/invoices.js:12 writes a row and nothing else' })), ...['POST /studio/plan', 'DELETE /api/subscription'].map((what) => ({ what, says: 'routes/plan.js:8' }))]);
  assert.deepEqual(levelOf(run, APP).space.allow, ['POST /api/invoices', 'sendReminder', 'POST /studio/plan', 'DELETE /api/subscription']);
  for (const [what, why] of [['POST /api/charge', /pays/], ['POST /api/checkout', /pays/], ['refundPayment', /pays/], ['POST /graphql', /one address for everything/], ['POST /api/admin/platform/fees', /whole system/], ['calls', /allow/]]) if (what !== 'calls') assert.match(b.refused('space', 'allow', APP, what, '--says', 'x'), why, what);
  assert.match(b.refused('space', 'allow', APP, 'POST /api/receipts'), /--says/);
  assert.equal(spaceIn(b, run).allow.length, 4);
});

test('a screen that shows no name is opened by its exact address alone, and that opens no request', (t) => {
  const { b } = ran(t); open(b);
  assert.match(b.tool('space', 'allow', APP, 'SCREEN /kiosk/5', '--says', 'kiosk.js:12'), /SCREEN \/kiosk\/5/);
  for (const what of ['SCREEN /kiosk/*', 'SCREEN /kiosk?send=1', 'SCREEN /', 'SCREEN kiosk']) assert.match(b.refused('space', 'allow', APP, what, '--says', 'x'), /exact address/, what);
  const space = { in: true, proved: true, entered: true, name: 'x', own: [['garage', '5']], shown: { 5: [''] }, allow: ['SCREEN /kiosk/5'] };
  for (const [method, url] of [['GET', '/kiosk/5?send=1&to=0500000000'], ['GET', '/kiosk/5/cancel'], ['POST', '/kiosk/5']]) { const of = (allow) => judge({ method, url: `https://app.example${url}`, type: 'application/json', body: method === 'GET' ? '' : '{"invoice":1}' }, { level: 'space', space: { ...space, allow } }); assert.deepEqual([of(space.allow).go, of(space.allow).kind], [of([]).go, of([]).kind], url); }
});

test('the name of a page of the product is said word for word, never the name of the business of the check, and that opens no request', (t) => {
  const { b, run } = ran(t); open(b);
  assert.match(b.tool('space', 'allow', APP, 'PAGE My lessons, PAGE השיעורים שלי', '--says', 'menu.js:91'), /PAGE My lessons, PAGE השיעורים שלי/);
  assert.deepEqual(levelOf(run, APP).space.allow, ['PAGE My lessons', 'PAGE השיעורים שלי']);
  for (const what of ['PAGE', 'PAGE Leads; PAGE Hours', 'PAGE 7', `PAGE ${NAME}`, 'PAGE My *']) assert.match(b.refused('space', 'allow', APP, what, '--says', 'x'), /word for word/, what);
  /* a comma, and the second PAGE forgotten: the bare word would be the name of an operation, and open it */
  for (const what of ['PAGE Leads, invite', 'PAGE Leads, POST /api/plan', 'sendReminder, PAGE Leads']) assert.match(b.refused('space', 'allow', APP, what, '--says', 'x'), /each with PAGE before it/, what);
  assert.deepEqual(levelOf(run, APP).space.allow, ['PAGE My lessons', 'PAGE השיעורים שלי']);
  const of = (method, allow) => { const { go, kind } = judge({ method, url: 'https://app.example/api/My/lessons', type: 'application/json', body: method === 'GET' ? '' : '{"invoice":1}' }, { level: 'space', space: { in: true, proved: true, entered: true, name: 'x', own: [['garage', '5']], allow } }); return [go, kind]; };
  for (const method of ['GET', 'POST', 'DELETE']) assert.deepEqual(of(method, ['PAGE My lessons']), of(method, []), method);
});

test('one business was seen in another: it stands first, it stops the writing until the lead looked, and a new one stops it again', (t) => {
  const { b, run } = ran(t);
  open(b);
  opened(b, run);
  assert.match(b.refused('space', 'looked', APP, '--says', 'x'), /nobody saw/);
  wrote(run, LEAK);
  assert.deepEqual([levelOf(run, APP).space.leaks, levelOf(run, APP).space.looked], [['call older'], []]);
  assert.match(b.tool('space'), /ONE BUSINESS SEES ANOTHER[^\n]*call[^\n]*GET \/api\/history/);
  b.tool('space', 'looked', APP, '--says', 'routes/history.js:4 asks for no garage');
  assert.deepEqual(levelOf(run, APP).space.looked, ['call older']);
  assert.equal(spaceIn(b, run).looked, 'routes/history.js:4 asks for no garage');
  wrote(run, { ...LEAK, leak: 'customer stranger', id: '901' });
  assert.deepEqual([levelOf(run, APP).space.leaks, levelOf(run, APP).space.looked], [['call older', 'customer stranger'], ['call older']]);
});

test('the end: gone or stays for one that was open, failed for one that was not; after it the place is only looked at', (t) => {
  const { b, run } = ran(t);
  open(b);
  assert.match(b.refused('space', 'gone', APP, 'closed in the settings'), /was not opened.*space failed/s);
  assert.match(b.refused('space', 'failed', APP, '--at', 'nonsense', '--says', 'x'), /--at/);
  assert.match(b.tool('space', 'failed', APP, '--at', 'code by phone', '--says', 'it sends six digits to the phone'), new RegExp(NAME));
  assert.deepEqual(spaceIn(b, run).failed, { at: 'code', says: 'it sends six digits to the phone' });
  assert.equal(levelOf(run, APP).level, 'look');
  open(b);
  opened(b, run);
  assert.match(b.refused('space', 'failed', APP, '--at', 'code', '--says', 'x'), /is open/);
  assert.match(b.refused('space', 'gone', APP, ' '), /how it was seen/);
  b.tool('space', 'gone', APP, 'signing in says that there is no such garage');
  assert.equal(spaceIn(b, run).gone, 'signing in says that there is no such garage');
  assert.equal(levelOf(run, APP).level, 'look');
  assert.match(b.refused('space', 'stays', APP, 'x'), /no business of the check/);
});

test('a copy on this computer beside a living system counts as real until it is said to be for trying, and the hands say how', (t) => {
  const { b, run } = ran(t), COPY = 'http://localhost:4100';
  assert.equal(copyInWords(run, [COPY]), null);
  open(b);
  assert.equal(levelOf(run, COPY).level, 'look');
  assert.match(copyInWords(run, [APP, COPY]), /^http:\/\/localhost:4100 .*audit\.mjs place http:\/\/localhost:4100 --is trial --says "…"$/);
  assert.equal(copyInWords(run, [APP]), null);
  b.tool('place', COPY, '--is', 'trial', '--says', 'started here for the check: run.md');
  assert.equal(levelOf(run, COPY).level, 'trial');
  assert.equal(copyInWords(run, [APP, COPY]), null);
  /* one that was said to be real is no copy of the check */
  b.tool('place', COPY, '--is', 'real');
  assert.equal(copyInWords(run, [COPY]), null);
});

test('after it ended, in any of the ways, no report waits for it any more', (t) => {
  for (const [how, isOpen, isGiven] of [[['gone', APP, 'closed and seen'], true], [['stays', APP, 'only whoever has the system can take it away'], true], [['failed', APP, '--at', 'code', '--says', 'a code to a phone'], false], [['returned', APP, 'it was switched off'], true, true]]) {
    const { b, run } = ran(t);
    b.fill(run, audit(run));
    if (isGiven) give(b, run); else open(b);
    if (isOpen) opened(b, run);
    assert.match(b.refused('check'), new RegExp(NAME), how[0]);
    b.tool('space', ...how);
    const said = b.raw('check', run);
    assert.doesNotMatch(said.stdout + said.stderr, new RegExp(`${NAME}.*(is still open|space failed|space gone|space returned)`), how[0]);
  }
});

test('no report while a business is open, or was said and nothing came of it; and what is left of a run says so at the next start', (t) => {
  const { b, run } = ran(t);
  b.fill(run, audit(run));
  b.tool('check');
  open(b);
  assert.match(b.refused('check'), new RegExp(`${NAME}.*space failed`));
  opened(b, run);
  assert.match(b.refused('check'), new RegExp(`${NAME}.*is still open.*space gone.*space stays`));
  b.files({ 'report.html': 'made before' }, run);
  assert.match(b.refused('tidy', run), /business of the check/);
  rmSync(path.join(run, 'report.html'));
  assert.match(b.tool('start', '--mode', 'quick'), new RegExp(`^WARNING: .*${NAME}.*${path.basename(run)}`));
  wrote(run, LEAK);
  b.tool('space', 'gone', APP, 'closed and seen', '--run', run);
  assert.match(b.refused('check', run), /one business was seen in another.*space looked/);
  b.tool('space', 'looked', APP, '--says', 'routes/history.js:4', '--run', run);
  const said = b.raw('check', run);
  assert.doesNotMatch(said.stdout + said.stderr, /space (gone|looked|failed)/);
});

test('numbers of the check inside its business, also as a pattern; and what was said of the place does not lose the business', (t) => {
  const { b, run } = ran(t);
  open(b);
  b.tool('place', APP, '--ours', '10-000-9**, 050-1111111', '--says', 'the person\'s own phone');
  assert.deepEqual(levelOf(run, APP).ours, ['10-000-9**', '050-1111111']);
  assert.equal(spaceIn(b, run).name, NAME);
  b.tool('place', APP, '--is', 'real', '--says', 'the owner');
  assert.equal(spaceIn(b, run).name, NAME);
  b.tool('place', APP, '--reads', 'POST /calls/data', '--says', 'calls.js, line 40');
  assert.deepEqual([spaceIn(b, run).name, levelOf(run, APP).reads], [NAME, ['POST /calls/data']]);
  assert.match(b.refused('place', APP, '--ours', '****', '--says', 'x'), /--ours/);
  assert.match(b.refused('place', APP, '--is', 'trial', '--says', 'x'), /business of the check/);
  assert.match(b.refused('place', 'https://other.example', '--ours', '050-0000417', '--says', 'x'), /--may/);
});

test('an address of the same product goes with it: one that was said, and one that is called by the name that the product gave', (t) => {
  const { b, run } = ran(t);
  open(b, '--also', 'https://api.app.example');
  opened(b, run);
  assert.equal(levelOf(run, 'https://api.app.example').space?.home, APP);
  assert.equal(levelOf(run, 'https://bdika7.app.example').space?.home, APP);
  for (const at of ['https://north.app.example', 'https://bdika7.other.example', 'http://bdika7.app.example', 'https://bdika7.example', 'https://bdika7.app.example:8443']) assert.equal(levelOf(run, at).level, 'look', at);
});

test('space alone says of each business of the run: open or not, who of the check is in it, what was opened and what was held', (t) => {
  const { b, run } = ran(t);
  assert.match(b.tool('space'), /no business of the check/);
  open(b);
  opened(b, run);
  b.tool('space', 'allow', APP, 'POST /api/invoices', '--says', 'lib/invoices.js:12');
  b.files({
    'people/a1/record.json': { sent: { 'POST /api/calls': { kind: 'space', go: true, n: 3 }, 'POST /api/charge': { kind: 'pay', go: false, n: 1 }, 'PATCH /api/calls/900': { kind: 'unsure', go: false, n: 2 } }, sessions: [{ address: `${APP}/`, origins: [APP] }] },
    'people/a1/inside.jsonl': `${JSON.stringify([APP, 'in', '1'])}\n`, 'people/b2/inside.jsonl': `${JSON.stringify([APP, 'in', '1'])}\n${JSON.stringify([APP, 'out', '2'])}\n`,
  }, run);
  const said = b.tool('space');
  assert.match(said, new RegExp(`${NAME}.*number 71.*open since`));
  assert.match(said, /in it: a1$/m);
  assert.match(said, /opened: POST \/api\/invoices \(lib\/invoices\.js:12\)/);
  assert.match(said, /held: .*unsure 2.*pay 1/);
  assert.match(readFileSync(path.join(run, 'run.json'), 'utf8'), /"names"/);
});

const PEOPLE = 'Noa Bar, manager, 050-1111321\nYossi Cohen\ttechnician\tyossi@studio.invalid\n\n';
const GIVEN = 'the builder of the system gave it, until 1 January; the code comes from npm run code';
const give = (b, run, ...more) => { b.files({ 'given.txt': PEOPLE }, run); return b.tool('space', 'given', `${APP}/login`, '--name', NAME, '--people', path.join(run, 'given.txt'), '--says', GIVEN, '--apart', 'orders.js 12: no business reaches another', '--alone', 'whoever gave it', ...more); };

test('a business that somebody else made for the check: its people are written down, it is open, and it ends only when it was given back', (t) => {
  const { b, run } = ran(t);
  assert.match(give(b, run, '--closes', 'whoever builds the system'), new RegExp(`${NAME}.*2 people`));
  const space = spaceIn(b, run);
  assert.deepEqual([space.name, space.says, space.given], [NAME, GIVEN, { people: [{ name: 'Noa Bar', role: 'manager', phone: '050-1111321' }, { name: 'Yossi Cohen', role: 'technician', mail: 'yossi@studio.invalid' }], alone: 'whoever gave it', closes: 'whoever builds the system' }]);
  assert.equal(space.opened, undefined);
  const at = levelOf(run, APP);
  assert.deepEqual([at.level, at.space.given, at.space.by, at.ours], ['space', { contacts: ['050-1111321', 'yossi@studio.invalid'], names: ['Noa Bar', 'Yossi Cohen'] }, [], ['050-1111321', 'yossi@studio.invalid']]);
  /* the plan of it is not ours to end, and neither is the business */
  assert.match(b.refused('space', 'allow', APP, 'DELETE /api/garages/7', '--says', 'x'), /given/);
  assert.match(b.refused('space', 'gone', APP, 'closed'), /space returned/);
  assert.match(b.refused('space', 'stays', APP, 'x'), /space returned/);
  assert.match(b.refused('space', 'open', APP, '--name', NAME, '--by', 'signUp', '--apart', 'orders.js 12: no business reaches another', '--says', 'yes'), /given/);
  assert.match(b.refused('place', APP, '--is', 'trial', '--says', 'x'), /business of the check/);
  b.fill(run, audit(run));
  assert.match(b.refused('check'), new RegExp(`${NAME}.*nobody.*space failed`));
  assert.match(b.refused('space', 'returned', APP, 'x'), /nobody of the check.*space failed/s);
  opened(b, run);
  assert.match(b.refused('check'), new RegExp(`${NAME}.*space returned`));
  assert.match(b.refused('space', 'returned', APP, ' '), /who was asked/);
  b.tool('space', 'returned', APP, 'the builder was asked to switch it off, and did');
  assert.equal(spaceIn(b, run).returned.says, 'the builder was asked to switch it off, and did');
  assert.match(spaceIn(b, run).returned.at, /^20/);
  assert.equal(levelOf(run, APP).level, 'look');
});

test('in a living system the check works only where no business reaches another: whoever leads says where that was read, or it only looks', (t) => {
  const { b, run } = ran(t), given = path.join(run, 'given.txt'); b.files({ 'given.txt': PEOPLE }, run);
  const signing = ['space', 'open', APP, '--name', NAME, '--by', 'POST /api/signup', '--says', 'yes'], taking = ['space', 'given', APP, '--name', NAME, '--people', given, '--says', 'x', '--alone', 'whoever gave it'];
  for (const command of [signing, taking]) assert.match(b.refused(...command), /--apart.*order, book, bid or write to another.*only look.*space failed/s);
  assert.equal(b.read(path.join(run, 'run.json')).places?.[APP]?.space, undefined);
  /* the line that it prints for a product where one can: as it stands, in a run of its own */
  const [, printed] = /audit\.mjs (space failed .*"$)/m.exec(b.refused(...signing).trim()) ?? [], later = b.start('quick'), words = (printed ?? '').match(/"[^"]*"|\S+/g).map((w) => w.replace(/^"|"$/g, ''));
  b.tool(...words, '--run', later);
  assert.match(JSON.stringify(b.read(path.join(later, 'run.json')).places), /businesses order from each other there/);
  b.tool(...signing, '--apart', 'orders.js 12: no business reaches another', '--run', run);
  assert.equal(spaceIn(b, run).apart, 'orders.js 12: no business reaches another');
});

test('what is not surely a list of people is refused, no word of it is printed, and one that nobody could enter says so', (t) => {
  const { b, run } = ran(t);
  /* somebody who belongs to a real business too can be moved there by one link: whoever gives people says that they do not */
  b.files({ 'given.txt': PEOPLE }, run);
  assert.match(b.refused('space', 'given', APP, '--name', NAME, '--people', path.join(run, 'given.txt'), '--says', 'x', '--apart', 'orders.js 12: no business reaches another'), /--alone.*no other business/s);
  const no = (text, why) => { b.files({ 'given.txt': text }, run); const said = b.refused('space', 'given', APP, '--name', NAME, '--people', path.join(run, 'given.txt'), '--says', 'x', '--apart', 'orders.js 12: no business reaches another', '--alone', 'whoever gave it'); assert.match(said, why, text); assert.doesNotMatch(said, /hunter2|050-1111321/); };
  no('', /nobody/);
  no('Noa Bar, manager', /line 1.*phone or a mail/s);
  no('Noa Bar, manager, 050-1111321, hunter2', /line 1.*password/s);
  no('Noa Bar, manager, 050-1111321\nX, y, hunter2', /line 2.*phone or a mail/s);
  b.files({ 'given.txt': PEOPLE }, run);
  assert.match(b.refused('space', 'given', APP, '--name', 'abc', '--people', path.join(run, 'given.txt'), '--says', 'x', '--apart', 'orders.js 12: no business reaches another', '--alone', 'whoever gave it'), /4 letters/);
  assert.match(b.refused('space', 'given', APP, '--name', NAME, '--people', path.join(run, 'none.txt'), '--says', 'x', '--apart', 'orders.js 12: no business reaches another', '--alone', 'whoever gave it'), /none\.txt/);
  assert.match(b.refused('space', 'given', 'http://localhost:3000', '--name', NAME, '--people', path.join(run, 'given.txt'), '--says', 'x', '--apart', 'orders.js 12: no business reaches another', '--alone', 'whoever gave it'), /place for trying/);
  assert.match(b.refused('space', 'returned', APP, 'x'), /no business of the check/);
  assert.equal(b.read(path.join(run, 'run.json')).places, undefined);
  /* nobody could get in */
  give(b, run);
  b.tool('space', 'failed', APP, '--at', 'code by phone', '--says', 'no way to a code');
  assert.deepEqual(spaceIn(b, run).failed, { at: 'code', says: 'no way to a code' });
  /* it lives until an hour, and after that nothing is written there */
  give(b, run, '--until', '2020-01-01T00:00:00Z');
  assert.equal(levelOf(run, APP).level, 'look');
});

test('one that could not even be said: no signing up there, and no business that was prepared', (t) => {
  const { b, run } = ran(t);
  assert.match(b.refused('space', 'failed', APP, '--at', 'none', '--says', 'x'), /--name/);
  b.tool('space', 'failed', APP, '--at', 'none', '--name', NAME, '--says', 'the code holds no signing up');
  assert.deepEqual(b.read(path.join(run, 'run.json')).places[APP], { is: 'real', space: { name: NAME, says: 'the code holds no signing up', failed: { at: 'none', says: 'the code holds no signing up' } } });
  assert.equal(levelOf(run, APP).level, 'look');
  assert.match(b.tool('space'), new RegExp(`${NAME}.*failed`));
});
