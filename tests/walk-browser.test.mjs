// `learn` and `walk` in real browsers: one small product with a record that passes through three roles, taught act by act, and then walked with no model.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { kit } from './hands-kit.mjs';
import { db, faults, reset, serve } from './walk-product.mjs';

const came = [], hands = kit((url, q, r) => { came.push(`${q.method} ${url.pathname}`); return serve(url, q, r); }), { ok, person } = hands;
const MEMBERS = { desk: '/desk/jobs', boss: '/boss/jobs', worker: '/worker/my' };
before(async () => { await hands.start(); for (const [who, at] of Object.entries(MEMBERS)) await ok('open', who, '--run', hands.run, '--address', `${hands.address}${at}`, '--device', 'computer'); });
after(() => hands.stop());
const read = (...name) => JSON.parse(readFileSync(join(hands.run, ...name), 'utf8')), learned = () => read('acts.json').acts, table = () => read('tables', 'walk-desk-1.json');
const seconds = (out) => Number(/in (\d+) seconds/.exec(out)?.[1]);

test('an act is taught once by its words: it is done on two new records, and kept as what is filled and pressed on which page', async () => {
  const add = await ok('learn', 'desk', 'add', '--kind', 'make', '--on', '/desk/jobs/new', '--press', 'Add job');
  assert.match(add, /learned: add \(make\), by desk/);
  assert.match(add, /with: Name \(its own each time\), Phone \(its own each time\), Price \(100\)/);
  assert.match(add, /the same on two records: POST \/desk\/jobs/);
  assert.match(add, /found again by "Z\w{2,4}", at \/desk\/jobs\/\d+/);
  const one = learned().add;
  assert.deepEqual([one.kind, Object.keys(one.by), one.by.desk.on, one.by.desk.writes, one.by.desk.presses[0].words], ['make', ['desk'], '/desk/jobs/new', ['POST /desk/jobs'], 'Add job']);
  assert.equal(JSON.stringify(one).includes('Trial'), false, 'a value of a record is in the recipe');
  const approve = await ok('learn', 'boss', 'approve', '--kind', 'answer', '--press', 'Approve');
  assert.match(approve, /on \/boss\/jobs\/#: press "Approve"/);
  assert.ok(seconds(approve) < 40, approve);
  await ok('learn', 'worker', 'finish', '--kind', 'end', '--press', 'Finish', '--after', 'approve');
  await ok('learn', 'desk', 'cancel', '--kind', 'end', '--press', 'Cancel job');
  await ok('learn', 'boss', 'reopen', '--kind', 'undo', '--press', 'Open again', '--after', 'cancel');
  await ok('learn', 'desk', 'pay', '--kind', 'money', '--press', 'Take payment');
  assert.match(await ok('learn', 'desk', 'assign', '--kind', 'move', '--press', 'Give', '--fill', 'Give to=Yoav'), /with: Give to \("Yoav"\)/);
  const now = learned();
  assert.deepEqual([now.finish.after, now.pay.amount, now.assign.by.desk.presses[0].put[0].v], [['approve'], true, 'Yoav']);
  assert.equal(db().at(-1).worker, 'Yoav');
});

test('done by hand between two commands it is the same recipe', async () => {
  await ok('learn', 'boss', 'menu', '--kind', 'note', '--by-hand');
  await ok('job', 'boss', 'menu');
  await ok('press', 'boss', 'Board');
  const none = await person('learn', 'boss', 'menu', '--done');
  assert.match(none.out, /only what opens or leads on was pressed \("Board"\)[\s\S]*go on without it/);
  await ok('end', 'boss', 'done', 'nothing was done');
  const words = learned().approve.by.boss;
  const id = db().findLast((j) => j.state === 'waiting').id;
  await ok('close', 'boss');
  await ok('open', 'boss', '--run', hands.run, '--address', `${hands.address}/boss/jobs/${id}`, '--device', 'computer');
  assert.match(await ok('learn', 'boss', 'agree', '--kind', 'answer', '--by-hand'), /learn boss agree --done/);
  await ok('job', 'boss', 'agree');
  await ok('press', 'boss', 'Approve');
  const out = await ok('learn', 'boss', 'agree', '--done');
  assert.match(out, /learned: agree \(answer\), by boss/);
  assert.deepEqual({ ...learned().agree.by.boss, name: 'approve' }, words);
  await ok('end', 'boss', 'done', 'it was approved');
  /* two names of one act would be walked twice */
  const all = read('acts.json'); delete all.acts.agree; writeFileSync(join(hands.run, 'acts.json'), JSON.stringify(all));
});

test('a button that stands in every row of a list is that of the record, and of nobody else', async () => {
  const others = () => db().filter((j) => j.id < 45).map((j) => j.state).join();
  const was = others(), all = db().length;
  assert.match(await ok('learn', 'boss', 'accept', '--kind', 'answer', '--on', '/boss/waiting', '--press', 'Approve'), /on \/boss\/waiting: press "Approve", in its row/);
  assert.equal(others(), was, 'the row of somebody else was pressed');
  assert.deepEqual(db().slice(all).map((j) => j.state), ['approved', 'approved']);
  const now = read('acts.json'); delete now.acts.accept; writeFileSync(join(hands.run, 'acts.json'), JSON.stringify(now));
});

test('what does not stand there, what is left alone, and what does not come the same twice is no recipe', async () => {
  const before = JSON.stringify(learned());
  const no = async (...args) => { const said = await person('learn', ...args); assert.notEqual(said.code, 0, said.out); return said.out; };
  assert.match(await no('worker', 'early', '--kind', 'end', '--press', 'Finish'), /no page of the record|does not stand on/);
  assert.match(await no('boss', 'again', '--kind', 'undo', '--press', 'Open again'), /"Open again" does not stand on \/boss\/jobs\/\d+, on a new record\. There is: "Approve", "Save note".*--after/);
  faults.add('fickle');
  assert.match(await no('desk', 'tomorrow', '--kind', 'move', '--press', 'To tomorrow'), /done once, and the second time, on another record, it was not: it answered: 409 .*nothing was kept/);
  faults.clear();
  assert.equal(JSON.stringify(learned()), before);
  const names = db().filter((j) => j.id > 44).map((j) => j.name);
  assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), [], 'two records of one name');
});

test('a teaching that was refused leaves nothing behind, and the page of one record is no list', async () => {
  const places = () => read('acts.json').places, was = places().on, id = db().findLast((j) => j.state === 'waiting').id;
  assert.match((await person('learn', 'boss', 'x', '--kind', 'note', '--on', '/boss/owing', '--press', 'Nothing of the kind')).out, /does not stand in the row/);
  assert.deepEqual(places().on, was, 'the page of a teaching that was refused is looked at from now on');
  /* somebody stood on the page of one record, and named that page: what is meant is the page of the record */
  const out = await ok('learn', 'boss', 'agree', '--kind', 'answer', '--on', `/boss/jobs/${id}`, '--press', 'Approve');
  assert.match(out, /on \/boss\/jobs\/#: press "Approve"/);
  assert.deepEqual([places().on, learned().agree.by.boss.at], [was, undefined]);
  await ok('learn', 'boss', 'agree', '--forget');
});

test('a button that only opens a window is no act, and the button of the same words in the window is another one', async () => {
  faults.add('window');
  const was = JSON.stringify(learned());
  try {
    const only = await person('learn', 'boss', 'lock', '--kind', 'note', '--press', 'Lock job');
    assert.notEqual(only.code, 0, only.out);
    assert.match(only.out, /sends nothing[\s\S]*There is now: "Lock job", "Leave it"[\s\S]*one more --press/);
    assert.equal(JSON.stringify(learned()), was);
    const said = await ok('learn', 'boss', 'lock', '--kind', 'note', '--press', 'Lock job', '--press', 'Lock');
    assert.match(said, /press "Lock job", then "Lock job"[\s\S]*the same on two records: POST \/boss\/jobs\/#\/lock/);
    assert.match(await ok('learn', 'boss', 'lock', '--forget'), /forgotten: lock/);
    /* a box that only listens is no button for whoever reads the page, so the walk does not say of it that it is not there */
    assert.match(await ok('learn', 'boss', 'pause', '--kind', 'note', '--press', 'More things', '--press', 'Pause'), /the same on two records: POST \/boss\/jobs\/#\/lock/);
    assert.deepEqual([learned().pause.by.boss.presses[0].unseen, learned().approve.by.boss.presses[0].unseen], [true, undefined]);
    await ok('learn', 'boss', 'pause', '--forget');
    /* how long a page took is written at its foot, and is another number each time */
    assert.match(await ok('learn', 'boss', 'seen', '--kind', 'note', '--press', 'Seen'), /the same on two records: nothing is sent/);
    await ok('learn', 'boss', 'seen', '--forget');
    assert.equal(JSON.stringify(learned()), was);
    assert.notEqual((await person('learn', 'boss', 'lock', '--forget')).code, 0);
  } finally { faults.clear(); }
});

test('whoever taught an act is the one who does it for the next one, and another browser of the same person is left where it stands', async () => {
  const state = join(hands.run, 'desk.json'), stood = async () => { await ok('look', 'another'); return Object.keys(read('acts', 'another.json').screens); };
  writeFileSync(state, JSON.stringify({ cookies: [], origins: [] }));
  await ok('open', 'another', '--run', hands.run, '--address', `${hands.address}/desk/reminders`, '--state', state, '--device', 'computer');
  try {
    assert.deepEqual(await stood(), ['/desk/reminders']);
    const said = await ok('learn', 'boss', 'agree', '--kind', 'answer', '--press', 'Approve');
    assert.deepEqual(await stood(), ['/desk/reminders'], 'the other browser was led away');
    assert.match(said, /the same as approve: if it is one act, it has one name/);
    await ok('learn', 'boss', 'agree', '--forget');
  } finally { await person('close', 'another'); }
});

const walkAll = async () => { let out = await ok('walk', 'desk,boss,worker', '--routes', '1-20'); for (let n = 0; n < 12 && /Go on: walk/.test(out); n += 1) out = await ok('walk', 'desk,boss,worker', '--more'); return out; };
const deal = (...routes) => { for (const old of ['tables', 'story']) rmSync(join(hands.run, old), { recursive: true, force: true }); rmSync(join(hands.run, 'walked.json'), { force: true }); writeFileSync(join(hands.run, 'routes.json'), JSON.stringify({ seed: 1, routes: routes.map((r, i) => ({ n: i + 1, why: 'pairs', steps: r.split(' ').map((id) => { const [act, by] = id.split('@'); const [, name, amount, days] = /^(\w+)(?:\*(\w+))?(?:\+(\d+))?$/.exec(act); return { act: name, by, ...(amount ? { amount } : {}), ...(days ? { days: Number(days) } : {}) }; }) })) })); };
const ROUTES = ['add@desk pay@desk approve@boss finish@worker', 'add@desk approve@boss assign@desk cancel@desk', 'add@desk cancel@desk reopen@boss approve@boss', 'add@desk pay*nothing@desk approve@boss approve@boss'];

test('a button that opens only when something was written in its form is taught and walked like any other', async () => {
  faults.add('shy');
  const was = JSON.stringify(read('acts.json'));
  try {
    assert.match(await ok('learn', 'desk', 'add', '--kind', 'make', '--on', '/desk/jobs/new', '--press', 'Add job'), /learned: add \(make\)/);
    assert.match(await ok('learn', 'boss', 'note', '--kind', 'note', '--press', 'Save note'), /learned: note \(note\), by boss[\s\S]*with: Note \(its own each time\)/);
    deal('add@desk note@boss approve@boss note@boss');
    const out = await walkAll();
    assert.deepEqual(read('routes.json').routes[0].walked.map((s) => s.did), [true, true, true, true], out);
    const none = await person('learn', 'boss', 'nothing', '--kind', 'note', '--press', 'Save note', '--fill', 'Note=');
    assert.notEqual(none.code, 0);
  } finally { faults.clear(); const old = JSON.parse(was); /* the records of this test stay, and their words are given to no new one */ writeFileSync(join(hands.run, 'acts.json'), JSON.stringify({ ...old, places: { ...old.places, count: old.places.count + 40 } })); for (const old of ['tables', 'story']) rmSync(join(hands.run, old), { recursive: true, force: true }); rmSync(join(hands.run, 'walked.json'), { force: true }); }
});

test('a right product: every route is walked, what cannot be done is no fault, and nothing differs', async () => {
  deal(...ROUTES);
  const out = await walkAll(), t = table();
  assert.match(out, /Nothing differs/, out);
  assert.deepEqual([t.command, t.member, t.walked, t.done, t.differs, t.look], ['walk', 'desk', [1, 2, 3, 4], true, [], []], out);
  assert.match(out, /pay@desk \(nothing\): 422 An amount above zero is needed/);
  assert.match(out, /4 routes walked \(1-4\), \d+ acts, \d+ seconds: \d+\.\d for one act/);
  const walked = read('routes.json').routes;
  assert.deepEqual(walked[3].walked.map((s) => s.did), [true, false, true, false]);
  assert.ok(walked[0].walked[0].offers.includes('approve@boss') && walked[0].walked[0].shut.includes('reopen@boss'), JSON.stringify(walked[0].walked[0]));
  assert.deepEqual(readdirSync(join(hands.run, 'story')).sort(), ['WALK1.json', 'WALK2.json', 'WALK3.json', 'WALK4.json']);
  const moments = readFileSync(join(hands.run, 'tables', 'walk-moments.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)), gave = (act) => moments.find((m) => m.act === act && m.did).gave;
  assert.deepEqual([gave('assign@desk'), gave('pay@desk')], [['Yoav'], []], 'what the act filled in is written down, and what stood there already is none of it');
  assert.ok(existsSync(join(hands.run, 'walked.json')), 'the project keeps no book of what was walked');
  assert.ok(t.tried.some((x) => x.role === 'boss' && /Approve/i.test(x.key) && x.page === '/boss/jobs/#'));
  console.log(out.split('\n')[1]);
});

test('days pass between two acts by the clock of the copy, and it stands at now again when the route is over', async () => {
  deal('add@desk pay@desk approve+8@boss');
  /* the clock tells the day of this computer, and not the one of Greenwich */
  const day = (n) => { const at = new Date(); at.setDate(at.getDate() + n); return at.toLocaleDateString('sv'); }, out = await walkAll(), clock = read('clock.json');
  assert.match(out, /1 route walked/);
  assert.deepEqual([clock.shift, clock.moves.map((m) => m.asked), clock.moves[0].to.slice(0, 10)], [0, ['+8d', 'now'], day(8)]);
  assert.deepEqual(read('story', 'WALK1.json').events.map((e) => [e.day, e.did]), [[1, undefined], [1, 'add'], [1, 'pay'], [9, 'approve']]);
});

test('in a copy that has a clock of its own the days of a walk pass there alone', async () => {
  const before = read('clock.json').moves.length, own = `clock-${new URL(hands.address).port}.json`;
  writeFileSync(join(hands.run, own), JSON.stringify({ shift: 0, moves: [] }));
  deal('add@desk pay@desk approve+8@boss');
  assert.match(await walkAll(), /1 route walked/);
  assert.deepEqual([read(own).shift, read(own).moves.map((m) => m.asked)], [0, ['+8d', 'now']]);
  assert.equal(read('clock.json').moves.length, before);
  rmSync(join(hands.run, own));
});

test('three faults of what passes between the roles are found, each on two records and with a picture', async () => {
  reset();
  for (const f of ['state', 'amount', 'missing']) faults.add(f);
  deal(...ROUTES, 'add@desk pay@desk cancel@desk reopen@boss');
  const out = await walkAll(), t = table();
  assert.equal(t.done, true, out);
  const says = t.differs.map((l) => l.says).join('\n');
  assert.match(says, /\/desk\/jobs, desk: State says "Waiting" after approve@boss, and .* says "Approved"|it says "Waiting" after approve@boss/, out);
  assert.match(says, /Paid says "\$0" after pay@desk/);
  assert.match(says, /\/waiting, \w+: the record is not there after reopen@boss/);
  for (const l of t.differs) { assert.ok(l.records > 1, l.says); assert.ok(existsSync(join(hands.run, l.picture)), `no picture: ${JSON.stringify(l)}`); assert.match(l.n, /^D\d+$/); }
  assert.equal(new Set(t.differs.map((l) => l.n)).size, t.differs.length);
  /* the desk and the boss have each a list of their own of the same thing */
  assert.equal(t.differs.length, 6, says);
  console.log(out);
});

test('where real people work neither of them sends anything', async () => {
  await person('close', '--all');
  const run = join(hands.base, 'other', 'runs', 'one');
  mkdirSync(run, { recursive: true });
  writeFileSync(join(run, 'run.json'), JSON.stringify({ places: { [hands.address]: { is: 'real' } } }));
  writeFileSync(join(run, 'acts.json'), readFileSync(join(hands.run, 'acts.json')));
  writeFileSync(join(run, 'routes.json'), readFileSync(join(hands.run, 'routes.json')));
  await ok('open', 'desk', '--run', run, '--address', `${hands.address}/desk/jobs`, '--device', 'computer');
  came.length = 0;
  for (const args of [['learn', 'desk', 'cancel', '--kind', 'end', '--press', 'Cancel job'], ['learn', 'desk', 'x', '--kind', 'end', '--by-hand'], ['learn', 'desk', 'x', '--done'], ['walk', 'desk', '--routes', '1'], ['walk', 'desk', '--more']]) {
    const said = await person(...args, '--run', run);
    assert.equal(said.code, 1, said.out);
    assert.match(said.out, new RegExp(`real people use this place, and ${args[0]}`));
  }
  assert.deepEqual(came, []);
});
