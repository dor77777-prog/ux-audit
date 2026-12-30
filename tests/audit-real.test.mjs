// A place where real people are: what was said of each address, what the check made there, and that none of it is forgotten.
import assert from 'node:assert/strict';
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { audit, bench } from './audit-bench.mjs';
import { makePage } from '../skills/ux-audit/scripts/lib/page.mjs';

const SHOP = 'https://shop.example.com';
const ran = (t) => { const b = bench(t); return { b, run: b.start() }; };
const placesIn = (b, run) => b.read(path.join(run, 'run.json')).places;
/** What the hands keep of one person. */
const record = (b, run, member, sent, more = {}) => b.files({ [`people/${member}/record.json`]: { sent, sessions: [{ address: `${SHOP}/`, origins: [SHOP], signedIn: false, ...more }] } }, run);
/** A line of made.jsonl, as the hands write it. */
const wrote = (run, row) => appendFileSync(path.join(run, 'made.jsonl'), `${JSON.stringify(row)}\n`);
const call = (id, by = 's1') => ({ made: 'POST /api/calls', path: '/api/calls', id, origin: SHOP, by, at: '2026-12-30T10:00:00Z' });

test('what was said of a place is kept by its origin, and the words of --may as a list', (t) => {
  const { b, run } = ran(t);
  b.tool('place', `${SHOP}/orders?x=1`, '--is', 'real');
  assert.deepEqual(placesIn(b, run), { [SHOP]: { is: 'real' } });
  b.tool('place', SHOP, '--may', 'POST /api/calls, PATCH /api/calls/*,createCall', '--mark', 'בדיקה 7', '--says', 'the owner, in the chat');
  assert.deepEqual(placesIn(b, run)[SHOP], { is: 'real', says: 'the owner, in the chat', may: ['POST /api/calls', 'PATCH /api/calls/*', 'createCall'], mark: 'בדיקה 7' });
  b.tool('place', 'http://staging.example.com:8080/a', '--is', 'trial', '--says', 'README, line 4', '--run', path.basename(run));
  assert.deepEqual(placesIn(b, run)['http://staging.example.com:8080'], { is: 'trial', says: 'README, line 4' });
});

test('what is not surely said is refused in words, and nothing is written', (t) => {
  const { b, run } = ran(t);
  const no = (why, ...args) => assert.match(b.refused('place', ...args), why, args.join(' '));
  no(/http/, 'shop.example.com', '--is', 'real');
  no(/http/, 'ftp://shop.example.com', '--is', 'real');
  no(/--says/, SHOP, '--is', 'trial');
  no(/--says/, SHOP, '--may', 'createCall', '--mark', 'check 7');
  no(/--mark/, SHOP, '--may', 'createCall', '--says', 'owner');
  no(/4 letters/, SHOP, '--may', 'createCall', '--says', 'owner', '--mark', 'ab 12345');
  no(/--may/, SHOP, '--is', 'real', '--mark', 'check 7');
  no(/--is/, SHOP, '--says', 'owner');
  no(/address/, '--is', 'real');
  no(/place for trying/, SHOP, '--is', 'trial', '--says', 'owner', '--may', 'createCall', '--mark', 'check 7');
  no(/place for trying/, 'http://localhost:3000', '--may', 'createCall', '--says', 'owner', '--mark', 'check 7');
  const may = (entry, why) => no(why, SHOP, '--may', entry, '--says', 'owner', '--mark', 'check 7');
  may('DELETE /api/calls/1', /removed by its number, and nothing else/);
  may('POST /api/payments', /this pays, and stays closed on a real place/);
  may('POST /api/calls/*/send', /this sends something to somebody, and stays closed/);
  may('deleteCall', /this erases, and stays closed/);
  for (const bad of ['api/calls', 'post /api/calls', 'HEAD /x', 'POST api/calls', 'POST /api/call*', 'POST', 'POST /a /b', 'two words', ',']) may(bad, /--may/);
  assert.equal(placesIn(b, run), undefined);
});

test('what only reads and was held is opened by its name, and stands beside what was said before', (t) => {
  const { b, run } = ran(t);
  b.tool('place', SHOP, '--may', 'createCall', '--says', 'owner', '--mark', 'check 7');
  b.tool('place', SHOP, '--reads', 'POST /calls/data, POST /api/orders/list', '--says', 'calls.js, line 40');
  assert.deepEqual(placesIn(b, run)[SHOP], { is: 'real', says: 'owner; calls.js, line 40', may: ['createCall'], mark: 'check 7', reads: ['POST /calls/data', 'POST /api/orders/list'] });
  assert.match(b.tool('place'), /only reads: POST \/calls\/data, POST \/api\/orders\/list/);
  b.tool('place', SHOP, '--may', 'createNote', '--says', 'owner', '--mark', 'check 7');
  assert.deepEqual(placesIn(b, run)[SHOP].reads, ['POST /calls/data', 'POST /api/orders/list']);
  for (const [entry, why] of [['POST /api/payments', /pays/], ['POST /rpc', /one address for everything/], ['DELETE /calls', /DELETE/]]) assert.match(b.refused('place', SHOP, '--reads', entry, '--says', 'x'), why);
  assert.match(b.refused('place', SHOP, '--reads', 'POST /calls/data'), /--says/);
  assert.match(b.refused('place', SHOP, '--may', 'POST /livewire/update', '--says', 'x', '--mark', 'check 7'), /one address for everything/);
});

test('a phone and a mail of the check are named with where they were looked for, and one that the product showed on somebody is closed again', async (t) => {
  const { b, run } = ran(t), { levelOf } = await import('../skills/ux-audit/scripts/lib/real.mjs');
  assert.match(b.refused('place', SHOP, '--ours', '050-0000417', '--says', 'x'), /--may first/);
  const said = b.tool('place', SHOP, '--may', 'createCall', '--says', 'owner', '--mark', 'check 7');
  /* what may be taken: nobody's numbers, the same ones every time, and not open yet */
  const [, phones, mail] = /--ours "(050-0000\d{3}, 050-0000\d{3}), (check-\d+@example\.com)"/.exec(said) ?? [];
  assert.ok(phones && mail, said);
  assert.ok(b.tool('place').includes(phones));
  assert.equal(levelOf(run, SHOP).ours, undefined);
  assert.match(b.refused('place', SHOP, '--ours', '050-0000417'), /--says/);
  for (const bad of ['', '417', 'Dana']) assert.match(b.refused('place', SHOP, '--ours', bad, '--says', 'x'), /--ours/, bad);
  b.tool('place', SHOP, '--ours', '050-0000417, check-417@example.com', '--says', 'looked for in customers and calls: nothing');
  b.tool('place', SHOP, '--ours', '10-000-903', '--says', 'looked for in cars: nothing');
  assert.deepEqual(placesIn(b, run)[SHOP], { is: 'real', says: 'owner; looked for in customers and calls: nothing; looked for in cars: nothing', may: ['createCall'], mark: 'check 7', ours: ['050-0000417', 'check-417@example.com', '10-000-903'] });
  assert.deepEqual(levelOf(run, SHOP).ours, ['050-0000417', 'check-417@example.com', '10-000-903']);
  assert.match(b.tool('place'), /its own: 050-0000417, check-417@example\.com, 10-000-903/);
  wrote(run, { taken: '050-0000417', origin: SHOP, by: 's1' });
  assert.deepEqual(levelOf(run, SHOP).ours, ['check-417@example.com', '10-000-903']);
  assert.match(b.tool('place'), /seen on somebody who is there, and closed: 050-0000417/);
  assert.match(b.refused('place', SHOP, '--ours', '050-0000417', '--says', 'x'), /somebody/);
  /* said anew, what was opened for records keeps its numbers */
  b.tool('place', SHOP, '--may', 'createNote', '--says', 'owner', '--mark', 'check 7');
  assert.equal(placesIn(b, run)[SHOP].ours.length, 3);
});

test('a field of a record of the check is opened by its name, a number of a record only with that number, and what was held says which', async (t) => {
  const { b, run } = ran(t), { levelOf, countSent, sentOf } = await import('../skills/ux-audit/scripts/lib/real.mjs');
  assert.match(b.refused('place', SHOP, '--fields', 'mode', '--says', 'x'), /--may first/);
  b.tool('place', SHOP, '--may', 'createCall', '--says', 'owner', '--mark', 'check 7');
  assert.match(b.refused('place', SHOP, '--fields', 'mode'), /--says/);
  for (const bad of ['', '*', 'mode=', '=5', 'a b;c']) assert.match(b.refused('place', SHOP, '--fields', bad, '--says', 'x'), /--fields/, bad);
  b.tool('place', SHOP, '--fields', 'mode, technician_id=5', '--says', 'calls.js line 40: kept as it is');
  b.tool('place', SHOP, '--fields', 'סטטוס=2', '--says', 'the list of the form');
  assert.deepEqual(placesIn(b, run)[SHOP].fields, ['mode', 'technician_id=5', 'סטטוס=2']);
  assert.match(placesIn(b, run)[SHOP].says, /^owner; calls\.js line 40: kept as it is; the list of the form$/);
  assert.deepEqual(levelOf(run, SHOP).fields, ['mode', 'technician_id=5', 'סטטוס=2']);
  assert.match(b.tool('place'), /fields that were opened: mode, technician_id=5, סטטוס=2/);
  /* a worker who is a test person of the check is named with their number, and a customer or a thing never */
  assert.match(b.refused('place', SHOP, '--people', 'workerId=5'), /--says/);
  for (const bad of ['', 'workerId', 'workerId=', 'customerId=5', 'callId=5']) assert.match(b.refused('place', SHOP, '--people', bad, '--says', 'x'), /--people/, bad);
  b.tool('place', SHOP, '--people', 'workerId=5, assignee_id=5', '--says', 'the test worker that the owner made');
  assert.deepEqual(levelOf(run, SHOP).people, ['workerId=5', 'assignee_id=5']);
  assert.match(b.tool('place'), /test people of the check: workerId=5, assignee_id=5/);
  /* said anew, what was opened for records keeps its fields */
  b.tool('place', SHOP, '--may', 'createNote', '--says', 'owner', '--mark', 'check 7');
  assert.deepEqual([placesIn(b, run)[SHOP].fields.length, placesIn(b, run)[SHOP].people.length], [3, 2]);
  const sent = {};
  countSent(sent, [{ kind: 'field', go: false, what: 'PATCH /api/calls/*', fields: ['mode', 'vat_kind=3'] }]);
  assert.deepEqual(Object.keys(sent), ['PATCH /api/calls/*: mode, vat_kind=3']);
});

test('what was erased is nobody\'s any more, also when its number came with another', async (t) => {
  const { b, run } = ran(t);
  const { ownOf } = await import('../skills/ux-audit/scripts/lib/real.mjs');
  wrote(run, { made: 'POST /do/open_repair', path: '/do/open_repair', id: '7', also: [{ key: 'repairId', id: '7' }, { key: 'stepId', id: '41' }], origin: SHOP, by: 's1' });
  assert.deepEqual(ownOf(run, SHOP).map((m) => [m.id, m.key]), [['7', 'repairId'], ['41', 'stepId']]);
  wrote(run, { erased: '41', path: '/do/open_repair', origin: SHOP, by: 's1' });
  assert.deepEqual(ownOf(run, SHOP).map((m) => m.id), ['7']);
  wrote(run, { erased: '7', path: '/do/open_repair', origin: SHOP, by: 's1' });
  assert.deepEqual(ownOf(run, SHOP), []);
});

test('what came into being later in a record goes with it: erased or gone, its children are nobody\'s', async (t) => {
  const { b, run } = ran(t);
  const { ownOf } = await import('../skills/ux-audit/scripts/lib/real.mjs');
  const repair = (id) => ({ made: 'POST /do/open_repair', path: '/do/open_repair', id, also: [{ key: 'repairId', id }], origin: SHOP, by: 's1' }), inside = (id, key, parent) => ({ made: null, path: '/do/add_step', also: [{ key, id }], in: [parent], origin: SHOP, by: 's1' });
  const of = (id) => ({ path: '/do/open_repair', id }), ids = () => ownOf(run, SHOP).map((m) => m.id);
  for (const row of [repair('7'), repair('8'), inside('41', 'stepId', of('7')), inside('90', 'photoId', { path: '/do/add_step', id: '41' }), inside('42', 'stepId', of('8'))]) wrote(run, row);
  assert.deepEqual(ids(), ['7', '8', '41', '90', '42']);
  wrote(run, { erased: '7', path: '/do/open_repair', origin: SHOP, by: 's1' });
  assert.deepEqual(ids(), ['8', '42']);
  b.tool('made', 'gone', 'M2', 'seen');
  assert.deepEqual(ids(), []);
  /* a line of an older book does not say in what it stands: as soon as anything is gone, it is nobody's */
  const { in: _, ...old } = inside('43', 'stepId', of('8'));
  wrote(run, old);
  assert.deepEqual(ids(), []);
});

test('what was made is ours to change only from the moment that somebody saw it with its mark, and then for every browser of the check', async (t) => {
  const { b, run } = ran(t);
  const { ownOf, madeOf } = await import('../skills/ux-audit/scripts/lib/real.mjs');
  const waits = () => ownOf(run, SHOP).filter((m) => m.unseen).map((m) => m.id);
  for (const row of [call('17'), call('18')]) wrote(run, row);
  assert.deepEqual(waits(), ['17', '18']);
  wrote(run, { seen: '17', path: '/api/calls', origin: SHOP, by: 's2' });
  wrote(run, { seen: '18', path: '/api/customers', origin: SHOP, by: 's2' });
  wrote(run, { seen: '18', path: '/api/calls', origin: 'https://other.example.com', by: 's2' });
  assert.deepEqual(waits(), ['18']);
  assert.deepEqual(madeOf(run).map((m) => [m.n, m.id, !!m.seen]), [['M1', '17', true], ['M2', '18', false]]);
  assert.match(b.tool('made', 'list'), /M1 [^\n]* id 17 · seen with its mark [^\n]*\nM2 [^\n]* id 18 · not seen with its mark yet /);
});

test('one pace for everybody of the check on a real place, and a stop for all when it asks to slow down', async (t) => {
  const { run } = ran(t);
  const { keepPace, paceOf } = await import('../skills/ux-audit/scripts/lib/real.mjs');
  const HERE = 'http://127.0.0.1:4100', now = 1798624800000;
  assert.deepEqual(paceOf(run, SHOP, now), { wait: 0 });
  keepPace(run, SHOP, { pages: 1 }, now - 2000);
  keepPace(run, HERE, { pages: 1 }, now - 2000);
  assert.deepEqual([paceOf(run, SHOP, now), paceOf(run, HERE, now), paceOf(run, SHOP, now + 60000)], [{ wait: 4000 }, { wait: 0 }, { wait: 0 }]);
  keepPace(run, SHOP, { pages: 0 }, now);
  assert.deepEqual(paceOf(run, SHOP, now), { wait: 4000 }, 'nothing was loaded');
  keepPace(run, SHOP, { slow: 30 }, now);
  assert.deepEqual([paceOf(run, SHOP, now + 1000).until, paceOf(run, SHOP, now + 11 * 60000)], [now + 600000, { wait: 0 }], 'ten minutes at least');
  keepPace(run, SHOP, { slow: 1200 }, now);
  assert.equal(paceOf(run, SHOP, now + 1000).until, now + 1200000);
  keepPace(run, SHOP, { slow: 999999 }, now);
  assert.equal(paceOf(run, SHOP, now + 1000).until, now + 3600000, 'and an hour at most');
});

test('a number that was found only later, in the list, belongs to the record that waited for it, with what is known of it', async (t) => {
  const { b, run } = ran(t);
  const { levelOf, ownOf, madeOf } = await import('../skills/ux-audit/scripts/lib/real.mjs');
  wrote(run, { made: 'POST /calls', path: '/calls', id: null, also: [], names: ['Dana check 7'], since: 5, origin: SHOP, by: 's1' });
  assert.deepEqual([ownOf(run, SHOP), madeOf(run)[0].id], [[], null]);
  wrote(run, { numbers: 'POST /calls', from: '/calls', path: '/calls', id: '31', also: [{ key: 'call_id', id: '31' }], origin: SHOP, by: 's1' });
  assert.deepEqual(madeOf(run).map((m) => [m.n, m.made, m.id, m.by]), [['M1', 'POST /calls', '31', 's1']]);
  assert.deepEqual(ownOf(run, SHOP), [{ path: '/calls', id: '31', key: 'call_id', since: 5, names: ['Dana check 7'], unseen: true }]);
  wrote(run, { seen: '31', key: 'call_id', path: '/calls', origin: SHOP, by: 's1' });
  assert.equal(ownOf(run, SHOP)[0].unseen, undefined);
  assert.match(b.tool('made', 'list'), /M1 · POST \/calls · id 31 · seen with its mark/);
});

test('what the product showed to be there before is never ours again, whoever saw it and whatever is seen later; it waits until it is told to the owner', async (t) => {
  const { b, run } = ran(t);
  const { ownOf, madeOf, waitingToGo } = await import('../skills/ux-audit/scripts/lib/real.mjs');
  for (const row of [{ ...call('17'), since: 1798624800000, names: ['Dana check 7'] }, call('18')]) wrote(run, row);
  wrote(run, { proven: '17', path: '/api/calls', origin: SHOP, by: 's1' });
  assert.deepEqual(ownOf(run, SHOP).map((m) => [m.id, m.since, m.names, m.fresh]), [['17', 1798624800000, ['Dana check 7'], true], ['18', undefined, undefined, undefined]]);
  wrote(run, { denied: '17', path: '/api/calls', why: 'its customer has another name', origin: SHOP, by: 's2' });
  for (const row of [{ seen: '17' }, { proven: '17' }]) wrote(run, { ...row, path: '/api/calls', origin: SHOP, by: 's1' });
  assert.deepEqual(ownOf(run, SHOP).map((m) => [m.id, m.denied, m.fresh]), [['17', 'its customer has another name', undefined], ['18', undefined, undefined]]);
  assert.deepEqual(waitingToGo(run).map((m) => m.n), ['M1', 'M2']);
  assert.match(b.tool('made', 'list'), /M1 [^\n]* id 17 · NOT OURS: its customer has another name\. [^\n]*person[^\n]*\nM2 /);
  assert.deepEqual(madeOf(run).map((m) => m.denied), ['its customer has another name', undefined]);
});

test('the days and the names that the check typed into a record stay with it, those of every later change as well, and where its mark was seen', async (t) => {
  const { run } = ran(t);
  const { ownOf } = await import('../skills/ux-audit/scripts/lib/real.mjs');
  wrote(run, { ...call('17'), days: ['2024-01-02'], names: ['Dana check 7'] });
  for (const days of [['2023-05-06'], ['2024-01-02', '2025-01-01']]) wrote(run, { about: '17', path: '/api/calls', days, origin: SHOP, by: 's2' });
  for (const more of [{ customer: true }, { names: ['Dana Cohen'] }, { at: ['title'] }, { at: ['title', 'customer'] }]) wrote(run, { about: '17', path: '/api/calls', ...more, origin: SHOP, by: 's2' });
  assert.deepEqual(ownOf(run, SHOP).map((m) => [m.id, m.days, m.customer, m.names, m.at]), [['17', ['2024-01-02', '2023-05-06', '2025-01-01'], true, ['Dana check 7', 'Dana Cohen'], ['title', 'customer']]]);
});

test('where all acts share one address, what was seen of call 17 says nothing of customer 17', async (t) => {
  const { run } = ran(t);
  const { ownOf, madeOf } = await import('../skills/ux-audit/scripts/lib/real.mjs');
  const at = '/graphql';
  for (const key of ['call_id', 'customer_id']) wrote(run, { made: `POST /graphql create ${key}`, path: at, id: '17', also: [{ key, id: '17' }], origin: SHOP, by: 's1' });
  wrote(run, { seen: '17', key: 'call_id', path: at, origin: SHOP, by: 's1' });
  assert.deepEqual(ownOf(run, SHOP).map((m) => [m.key, !!m.unseen]), [['call_id', false], ['customer_id', true]]);
  assert.deepEqual(madeOf(run).map((m) => !!m.seen), [true, false]);
});

test('a place of this computer may be said to be real, and then records may be made there', (t) => {
  const { b, run } = ran(t);
  b.tool('place', 'http://localhost:3000', '--is', 'real', '--may', 'createCall', '--says', 'owner', '--mark', 'check 7');
  assert.equal(placesIn(b, run)['http://localhost:3000'].is, 'real');
});

test('place alone tells what each address of the run is, and what went out and was held', (t) => {
  const { b, run } = ran(t);
  assert.match(b.tool('place'), /no address/);
  b.tool('place', 'http://staging.example.com', '--is', 'trial', '--says', 'owner');
  b.tool('place', 'https://admin.example.com', '--may', 'POST /api/calls', '--says', 'owner', '--mark', 'check 7');
  b.tool('place', 'https://admin.example.com', '--ours', '050-0000417', '--says', 'looked for in calls: nothing');
  record(b, run, 's1', { 'GET /a': { kind: 'read', go: true, n: 5 }, 'POST /api/calls': { kind: 'write', go: false, n: 1 }, 'POST /pay': { kind: 'pay', go: false, n: 2 } });
  record(b, run, 's2', { 'GET /b': { kind: 'read', go: true, n: 2 }, 'POST /cart': { kind: 'basket', go: true, n: 9 } }, { origins: [SHOP, 'http://localhost:3000'] });
  const said = b.tool('place');
  assert.equal(said.trim(), [
    'http://staging.example.com: a place for trying, says: owner',
    'https://admin.example.com: real, and records of the check may be made: POST /api/calls; mark: "check 7"; its own: 050-0000417',
    `${SHOP}: real: looking only`,
    'http://localhost:3000: real: looking only, because another address of this run is real. A place for trying? --is trial',
    'went out: basket 9, read 7',
    '  POST /cart 9 (basket)',
    'held: pay 2, write 1',
    '  POST /pay 2 (pay)',
    '  POST /api/calls 1 (write)',
  ].join('\n'));
});

test('made: each record on a line of its own, and what became of it', (t) => {
  const { b, run } = ran(t);
  assert.match(b.tool('made', 'list'), /nothing was made/);
  wrote(run, call('17'));
  wrote(run, call(null, 's2'));
  wrote(run, { erased: '17', path: '/api/calls', origin: SHOP, by: 's1', at: 'x' });
  b.tool('made', 'add', 'a customer that was made with the call', '--run', path.basename(run));
  assert.equal(b.tool('made', 'list', run).trim(), [
    'M1 · POST /api/calls · id 17 · not seen with its mark yet · by s1 · erased by the hands (s1) · waits',
    'M2 · POST /api/calls · no number · by s2 · not erased by the hands · waits',
    'M3 · a customer that was made with the call · no number · by lead · not erased by the hands · waits',
    `3 wait. After you have seen it: audit.mjs made gone M1 "how it was seen" --run ${path.basename(run)}. One that stays: made stays M1 "why, and where it stands"`,
  ].join('\n'));
  b.tool('made', 'gone', 'M1,M2', 'the list was opened again and they are not in it');
  b.tool('made', 'stays', 'M3', 'it is kept for the books, under Customers', '--run', run);
  assert.equal(b.tool('made', 'list').trim(), [
    'M1 · POST /api/calls · id 17 · not seen with its mark yet · by s1 · erased by the hands (s1) · gone: the list was opened again and they are not in it',
    'M2 · POST /api/calls · no number · by s2 · not erased by the hands · gone: the list was opened again and they are not in it',
    'M3 · a customer that was made with the call · no number · by lead · not erased by the hands · stays: it is kept for the books, under Customers',
  ].join('\n'));
});

test('made: a number that is not there, one that was settled, and no reason are refused, and nothing is written', (t) => {
  const { b, run } = ran(t);
  wrote(run, call('17'));
  wrote(run, call('18'));
  b.tool('made', 'gone', 'M1', 'seen');
  const before = readFileSync(path.join(run, 'made.jsonl'), 'utf8');
  assert.match(b.refused('made', 'gone', 'M2,M9', 'seen'), /M9/);
  assert.match(b.refused('made', 'stays', 'M2,M1', 'why'), /M1 .*already/);
  assert.match(b.refused('made', 'gone', 'M2', '  '), /made gone needs|empty/);
  assert.match(b.refused('made', 'add', ' '), /made add needs|empty/);
  assert.equal(readFileSync(path.join(run, 'made.jsonl'), 'utf8'), before);
});

test('start and status begin with a warning while records wait to be removed, of any run', (t) => {
  const { b, run } = ran(t), name = path.basename(run);
  assert.doesNotMatch(b.tool('status'), /wait to be removed/);
  wrote(run, call('17'));
  wrote(run, call('18'));
  const warned = new RegExp(`^WARNING: 2 records that the check made in a real place wait to be removed \\(run ${name}\\)\\. See them: audit\\.mjs made list ${name}\\n`);
  assert.match(b.tool('status'), warned);
  assert.deepEqual(JSON.parse(b.tool('status', '--json')).unremoved, [{ run: name, n: 2 }]);
  assert.match(b.tool('status', '--language', 'he'), new RegExp(`^[^\\n]*2[^\\n]*${name}[^\\n]*audit\\.mjs made list ${name}\\n`));
  assert.match(b.tool('start', '--mode', 'quick'), warned);
  b.tool('made', 'gone', 'M1', 'seen', '--run', name);
  assert.match(b.tool('status'), /^WARNING: 1 record that the check made in a real place waits to be removed/);
  b.tool('made', 'stays', 'M2', 'kept', '--run', name);
  assert.doesNotMatch(b.tool('status'), /to be removed/);
});

test('check refuses a report while a record waits, and names them all at once', (t) => {
  const { b, run } = ran(t);
  b.fill(run, audit());
  wrote(run, call('17'));
  wrote(run, call(null, 's2'));
  const said = b.refused('check', run);
  assert.match(said, /^1 to mend/m);
  assert.match(said, /M1 POST \/api\/calls 17, M2 POST \/api\/calls[^\n]*made gone[^\n]*made stays/);
  b.tool('made', 'gone', 'M1,M2', 'seen');
  assert.match(b.tool('check', run), /^ok/);
});

test('with a real place in the run, what it did not let anybody try has to be told', (t) => {
  const { b, run } = ran(t);
  b.fill(run, audit({ boundaries: [] }));
  assert.match(b.tool('check', run), /^ok/);
  record(b, run, 's1', {});
  assert.match(b.refused('check', run), /boundaries[^\n]*shop\.example\.com[^\n]*--is trial --says/);
  b.tool('place', SHOP, '--is', 'trial', '--says', 'owner');
  assert.match(b.tool('check', run), /^ok/);
});

test('tidy keeps made.jsonl, and leaves alone a run whose records wait', (t) => {
  const b = bench(t), run = b.whole(audit()), name = path.basename(run);
  b.files({ 'server.log': 'x' }, run);
  wrote(run, call('17'));
  assert.match(b.refused('tidy', run), /wait to be removed[^\n]*made list/);
  assert.match(b.tool('tidy'), new RegExp(`${name}[^\\n]*wait to be removed`));
  assert.ok(existsSync(path.join(run, 'server.log')));
  b.tool('made', 'gone', 'M1', 'seen', '--run', name);
  b.tool('tidy');
  assert.ok(!existsSync(path.join(run, 'server.log')) && existsSync(path.join(run, 'made.jsonl')));
});

/** A run on a real place, with what was held, what was made and what became of it. */
function onReal(t, { language = 'he', signedIn = true } = {}) {
  const b = bench(t), run = b.start('full', '--language', language);
  b.fill(run, audit({ language }));
  record(b, run, 's1', { 'GET /a': { kind: 'read', go: true, n: 40 }, 'POST /a': { kind: 'write', go: false, n: 3 }, 'POST /b': { kind: 'unread', go: false }, 'POST /pay': { kind: 'pay', go: false, n: 2 }, 'POST /collect': { kind: 'counts', go: false, n: 30 } }, { signedIn });
  record(b, run, 's2', { 'POST /m': { kind: 'send', go: false, n: 1 }, 'POST /cart': { kind: 'contact', go: false, n: 1 } });
  for (const id of ['17', '18']) wrote(run, call(id));
  b.tool('made', 'add', 'a customer that was made with the call', '--run', run);
  b.tool('made', 'gone', 'M1', 'seen', '--run', run);
  b.tool('made', 'stays', 'M2,M3', 'kept for the books, under Customers', '--run', run);
  b.tool('report', run);
  return { b, run };
}
const PLACE = { real: [SHOP], held: { pay: 2, send: 2, write: 4, erase: 0 }, made: 3, gone: 1, stays: [{ what: 'POST /api/calls 18', why: 'kept for the books, under Customers' }, { what: 'a customer that was made with the call', why: 'kept for the books, under Customers' }], signedIn: true };
const said = (html) => html.replace(/<script[^]*?<\/script>|<style[^]*?<\/style>/g, '').replace(/<[^>]+>/g, '');
const method = (html) => said(/<section id="method"[^]*?<\/section>/.exec(html)[0]);
const cover = (html) => said(/<p class="kicker">[^]*?<\/p>/.exec(html)[0]);

test('the report tells of a real place: what was stopped, what was made and removed, what stayed, and whose pictures these may be', (t) => {
  const { b, run } = onReal(t), file = path.join(run, 'audit.json');
  assert.deepEqual(b.read(file).place, PLACE);
  const page = b.page(run), told = method(page);
  assert.match(cover(page), /נבדק על המערכת האמיתית/);
  assert.match(told, /הבדיקה נעשתה על המערכת האמיתית\. כל מה שהיה משלם, שולח, שומר או מוחק נעצר לפני שיצא \(8 פעמים\)\. הבדיקה יצרה שם 3 רשומות משלה\. נמחקו: 1\./);
  assert.match(told, /מה שנשאר שם/);
  assert.match(told, /kept for the books, under Customers/);
  assert.match(told, /a customer that was made with the call/);
  assert.doesNotMatch(told, /POST/, 'the reader is not a developer');
  assert.match(told, /פרטים של לקוחות אמיתיים/);
});

const page = (place, language) => makePage(audit({ language, place }), { picture: () => ({ width: 1, height: 1, data: '' }) });

test('the same in English, and nothing of pictures when nobody was signed in', () => {
  const { signedIn, ...quiet } = PLACE, html = page(quiet, 'en');
  assert.match(cover(html), /checked on the real system/);
  assert.match(method(html), /It was checked on the real system\. Whatever would have paid, been sent, saved or erased was stopped before it went out \(8 times\)\. The check made 3 records of its own there\. Removed: 1\./);
  assert.match(method(html), /What stayed there/);
  assert.doesNotMatch(method(html), /real customers/);
  assert.match(method(page(PLACE, 'en')), /details of real customers/);
});

test('a product that was updated while it was checked: whoever leads hears it from "check", and whoever reads finds it in the report, also after tidy', (t) => {
  const { b, run } = onReal(t), at = (h, m) => new Date(2026, 11, 28, h, m).toISOString(), row = (r) => `${JSON.stringify({ origin: 'https://shop.example.com', ...r })}\n`;
  assert.doesNotMatch(b.tool('check', run), /updated/);
  writeFileSync(path.join(run, 'served.jsonl'), row({ at: at(14, 2), parts: { '/a.js': '1' } }) + row({ at: at(14, 20), parts: { '/a.js': '2' } }));
  assert.match(b.tool('check', run), /https:\/\/shop\.example\.com was updated while the run worked, between 2026-12-28 14:02 and 2026-12-28 14:20\. What was found before that/);
  b.tool('report', run);
  const says = /המערכת עודכנה בזמן הבדיקה \(28 בדצמבר 2026, בין 14:02 ל-14:20\)/;
  assert.match(method(b.page(run)), says);
  b.tool('tidy', run);
  b.tool('report', run);
  assert.match(method(b.page(run)), says);
  const html = makePage(audit({ language: 'en', updated: [{ address: 'https://shop.example.com', from: '2026-12-28 23:50', to: '2026-12-29 00:10' }] }), { picture: () => ({ width: 1, height: 1, data: '' }) });
  assert.match(method(html), /The system was updated while it was being checked \(December 28, 2026, 23:50, to December 29, 2026, 00:10\)/);
});

test('made again after tidy, the report says the same of the real place', (t) => {
  const { b, run } = onReal(t), before = b.page(run);
  b.tool('tidy', run);
  assert.ok(!existsSync(path.join(run, 'people')));
  b.tool('report', run);
  assert.deepEqual(b.read(path.join(run, 'audit.json')).place, PLACE);
  assert.equal(method(b.page(run)), method(before));
});

test('what is written into made.jsonl after tidy still reaches the report', (t) => {
  const { b, run } = onReal(t);
  b.tool('tidy', run);
  b.tool('made', 'add', 'a note on a customer', '--run', run);
  b.tool('made', 'stays', 'M4', 'found later, it is under Customers', '--run', run);
  b.tool('report', run);
  const { place } = b.read(path.join(run, 'audit.json'));
  assert.deepEqual([place.made, place.gone, place.stays.length, place.held, place.signedIn], [4, 1, 3, PLACE.held, true]);
});

test('a sign-in to a place for trying says nothing of real customers, and a real place nobody signed in to neither', (t) => {
  const b = bench(t), run = b.start();
  b.fill(run, audit());
  b.tool('place', 'http://staging.example.com', '--is', 'trial', '--says', 'owner', '--run', run);
  record(b, run, 's1', {});
  record(b, run, 's2', {}, { origins: ['http://staging.example.com'], signedIn: true });
  b.tool('report', run);
  const { place } = b.read(path.join(run, 'audit.json'));
  assert.deepEqual(place.real, [SHOP]);
  assert.equal(place.signedIn, undefined);
});

test('a run that was on no real place says nothing of one', (t) => {
  const b = bench(t), run = b.whole(audit()), page = b.page(run);
  assert.equal(b.read(path.join(run, 'audit.json')).place, undefined);
  assert.doesNotMatch(page, /המערכת האמיתית/);
});

test('one record and one press are said as one, and none as none', () => {
  const none = { real: [SHOP], held: { pay: 0, send: 0, write: 0, erase: 0 }, made: 0, gone: 0, stays: [] };
  assert.match(method(page(none, 'en')), /It was checked on the real system\. Nothing that would have paid, been sent, saved or erased was pressed\./);
  assert.doesNotMatch(method(page(none, 'en')), /records? of its own/);
  const one = { ...none, held: { ...none.held, write: 1 }, made: 1, gone: 1 };
  assert.match(method(page(one, 'en')), /\(once\)\. The check made one record of its own there\. Removed: 1\./);
  assert.match(method(page(one, 'he')), /\(פעם אחת\)\. הבדיקה יצרה שם רשומה אחת משלה\. נמחקו: 1\./);
});

test('a place in audit.json that is not of this shape is refused', (t) => {
  const { b, run } = ran(t);
  b.fill(run, audit({ place: PLACE }));
  assert.match(b.tool('check', run), /^ok/);
  for (const bad of [[], { ...PLACE, real: [] }, { ...PLACE, held: { pay: -1, send: 0, write: 0, erase: 0 } }, { ...PLACE, made: 'x' }, { ...PLACE, stays: [{ what: 'x' }] }, { ...PLACE, signedIn: 'yes' }]) {
    b.fill(run, audit({ place: bad }));
    assert.match(b.refused('check', run), /place/, JSON.stringify(bad));
  }
});
