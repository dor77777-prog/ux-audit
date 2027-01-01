// What the places say of one record after each act, held against each other with no rule of the product. No browser here: the product of walk-product.mjs hands over what its pages say.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dealRoutes, idOf, walkedInto } from '../skills/ux-audit/scripts/lib/routes.mjs';
import { judgeWalk } from '../skills/ux-audit/scripts/lib/person/walk-hold.mjs';
import { ACTS, act, faults, lookAt, nameOf, own, pass, reset, WORKERS } from './walk-product.mjs';

const ROLES = ['desk', 'boss', 'worker'], of = new Map(ACTS.map((a) => [a.name, a])), KINDS = Object.fromEntries(ACTS.flatMap((a) => a.roles.map((by) => [idOf({ act: a.name, by }), { kind: a.kind, button: a.button, press: !!a.press }])));
const marks = (n) => { const l = (x) => String.fromCharCode(97 + (x % 26)); return `Z${l(n)}${l(Math.floor(n / 26))}${l(7)}`; };

/** The walk itself, with the pages of the product and without a browser. */
function walkIt(routes, moments = [], again = false) {
  for (const r of routes) {
    const records = {}, history = {};
    for (const [step, s] of r.steps.entries()) {
      const a = of.get(s.act), n = s.of ?? 1, id = idOf(s), base = { route: again ? `${r.n} again` : r.n, step, of: n, record: `${again ? 'x' : ''}${r.n}.${n}`, act: id, ...(s.amount ? { amount: s.amount } : {}), ...(s.days ? { days: s.days } : {}) };
      if (s.days) pass();
      if (a.kind === 'make') {
        const mark = marks(moments.length), did = act(s.by, null, 'add', { name: `Trial ${mark}`, phone: `050-0000${100 + (moments.length % 800)}`, price: 100 });
        records[n] = did.id; history[n] = [id];
        moments.push({ ...base, did: true, history: [...history[n]], put: [nameOf(did.id), `050-0000${100 + (moments.length % 800)}`], places: lookAt(ROLES, did.id) });
        continue;
      }
      if (!own(s.by, records[n])?.buttons.includes(a.button)) { moments.push({ ...base, did: false, history: [...history[n]] }); continue; }
      const put = s.act === 'note' ? [`Trial note ${marks(moments.length)}`] : [], given = { amount: { less: 20, more: 80, nothing: 0 }[s.amount] ?? 40, worker: WORKERS.find((w) => w !== own(s.by, records[n]).facts.Worker), note: put[0], hour: `${String(8 + (moments.length % 9)).padStart(2, '0')}:00` }, gave = { pay: [String(given.amount)], assign: [given.worker], later: [given.hour], note: put }[s.act] ?? [], did = act(s.by, records[n], s.act, given);
      const ok = did.status < 400;
      if (ok) history[n].push(id);
      moments.push({ ...base, did: ok, history: [...history[n]], put, gave, ...(ok ? {} : { refused: { status: did.status, says: did.says } }), places: lookAt(ROLES, records[n]) });
    }
  }
  return moments;
}
const HANDS = Object.keys(KINDS).filter((id) => KINDS[id].kind !== 'make');
/** Forty-five routes, dealt three times over so that the second dealing knows which orders there are, and every line that was met once is played once more, as the walk does it. */
function judged(fault, most = 45, seed = 1, clock = false) {
  reset();
  if (fault) faults.add(fault);
  const routes = [], moments = [];
  let book = {};
  for (let n = 0; n < 3; n += 1) {
    const { routes: dealt } = dealRoutes({ acts: ACTS, most: most / 3, seed, book, clock, from: routes.length + 1 }), from = moments.length;
    walkIt(dealt, moments);
    routes.push(...dealt);
    const open = (m) => HANDS.filter((id) => m.places?.some((p) => p.one && p.role === id.split('@')[1] && p.buttons.includes(KINDS[id].button)));
    book = walkedInto(book, dealt.map((r) => ({ steps: moments.slice(from).filter((m) => m.route === r.n).map((m) => ({ act: m.act.split('@')[0], by: m.act.split('@')[1], of: m.of, amount: m.amount, did: m.did, rule: !!m.refused, offers: open(m), shut: HANDS.filter((id) => !open(m).includes(id)) })) })), Object.fromEntries(ACTS.map((a) => [a.name, a.kind])));
  }
  const first = judgeWalk({ moments, acts: KINDS }), again = new Set(first.once.map((o) => `${o.route}|${o.step}`));
  walkIt([...again].map((o) => { const [n, upto] = o.split('|').map(Number), r = routes.find((x) => x.n === n); return { n: r.n, steps: r.steps.slice(0, upto + 1) }; }), moments, true);
  return { ...judgeWalk({ moments, acts: KINDS }), moments, routes, again };
}
const say = (r) => [...r.differs.map((l) => `D ${l.says}`), ...r.look.map((l) => `L ${l.says}`)].join('\n');

test('a product with nothing wrong in it is told nothing, whatever the routes', () => {
  for (const seed of [1, 2, 3, 4]) { const r = judged(null, 45, seed); assert.equal(say(r), '', `seed ${seed}`); }
});

test('what the days alone take from a list is no contradiction, and a list that says another state is one also after they passed', () => {
  for (const seed of [1, 2]) { const r = judged(null, 75, seed, true); assert.ok(r.moments.filter((m) => m.days && m.did).length > 5, 'no day passed'); assert.equal(say(r), '', `seed ${seed}`); }
  assert.match(say(judged('state', 75, 1, true)), /^D \/jobs, desk: it says "Waiting" after approve@boss/);
});

/* the fault, what its line says, and how many lines at most are told of it */
const FOUND = [
  ['state', /\/jobs.*"Waiting".*"Approved"/, 'a list that says another state than the record itself'],
  ['amount', /\/jobs.*Paid.*"\$0".*"\$\d+"|\/jobs.*Paid/, 'a list that says another amount'],
  ['person', /\/jobs.*Worker/, 'a list that says another person'],
  ['stays', /Waiting.*"Cancelled"|"Cancelled".*Waiting/, 'a list that keeps it after it is over'],
  ['counts', /number.*Waiting/i, 'a number that still counts it after it is over'],
  ['missing', /\/waiting/, 'a list that does not have it while it is open'],
  ['refused', /"Cancel job" .*offered while .*"Finished".*409/, 'an act that is offered and refused'],
  ['breaks', /reopen.*500|Open again.*500/, 'an act that breaks'],
  ['still', /Approve.*stands/, 'an act that was done and whose button stands there'],
  ['order', /pay.*assign.*Paid|assign.*pay.*Paid/, 'the same acts in another order that end otherwise'],
  ['undone', /cancel.*reopen.*(Paid|Worker)/, 'done and undone, and not as before'],
  ['hour', /\/reminders, desk: still says "\d\d:[03]0" after later@desk, and \/jobs\/#, \w+ says "\d\d:00"/, 'an hour that was moved, and a place that keeps the old one'],
  ['gone', /\/jobs.*note@boss|note@boss.*\/jobs/, 'gone from a place with no act that takes it away'],
];
for (const [fault, wanted, says] of FOUND) test(`found: ${says}`, () => {
  const r = judged(fault), hard = r.differs.filter((l) => wanted.test(l.says));
  assert.ok(hard.length, `nothing hard of it:\n${say(r)}`);
  assert.ok(r.differs.length + r.look.length <= 3, `one fault, and so many lines:\n${say(r)}`);
  for (const l of r.differs) assert.ok(new Set(l.seen.map((s) => s.record)).size >= 2, l.says);
  assert.ok(hard[0].steps.length > 2, 'it says how to come there');
});

test('one state that has a word of its own in one place, where all the others are called the same, is worth a look', () => {
  const r = judged('named');
  assert.equal(r.differs.length, 0, say(r));
  assert.equal(r.look.length, 1, say(r));
  assert.match(r.look[0].says, /^\/(my|jobs\/#), worker: it says "Not approved yet" where \/jobs\/#, \w+ says "Approved", and both say (?=.*"Finished")(?=.*"Cancelled")/);
});

test('a list that always goes with something that the page of the record says, and once lacks it, is worth a look', () => {
  const r = judged('owed', 90);
  assert.equal(r.differs.length, 0, say(r));
  assert.ok(r.look.length >= 1 && r.look.length <= 2, say(r));
  assert.match(r.look[0].says, /^\/owing, boss: the record is not there after finish@worker, and its own page says "Owes" \(\$\d+\), as it did each time when it was there$/);
});

test('a list of what others wrote has the record by the writing alone, and that is no contradiction: a look at the most', () => {
  for (const seed of [1, 2, 3]) {
    const r = judged('news', 45, seed);
    assert.deepEqual(r.differs.map((l) => l.says), [], `seed ${seed}`);
    assert.ok(r.look.every((l) => /^\/news, /.test(l.says)) && r.look.length <= 2, `seed ${seed}: ${say(r)}`);
  }
});

test('what the project said of its states is held: a way between two of them that no line has is worth a look', () => {
  const { moments } = judged(null), lines = ['Waiting to Approved: the boss', 'Approved to Finished: the worker', 'the desk: Waiting to Cancelled', 'the desk: Approved to Cancelled', 'Cancelled stays two years'].map((says, i) => ({ line: `state-${i + 1}`, says }));
  const says = (given) => { const r = judgeWalk({ moments, acts: KINDS, given }); assert.deepEqual(r.differs, []); return r.look.map((l) => l.says); };
  assert.deepEqual(says(lines), ['/jobs/#, desk: it goes from "Cancelled" to "Waiting" by reopen@boss, and no line of the project has that way (state-1, state-2, state-3, state-4)']);
  assert.deepEqual(says([...lines, { line: 'state-6', says: 'Cancelled to Waiting: the boss' }]), []);
  /* a list of the states in their order, in the language of the project, with the small words that Hebrew writes together with the next one */
  const he = { Waiting: 'ממתין', Approved: 'אושר', Finished: 'הסתיים', Cancelled: 'בוטל' }, hebrew = JSON.parse(JSON.stringify(moments).replace(/"(Waiting|Approved|Finished|Cancelled)"/g, (all, w) => `"${he[w]}"`));
  const told = judgeWalk({ moments: hebrew, acts: KINDS, given: [{ line: 'state-1', says: 'ממתין > אושר > הסתיים' }, { line: 'state-2', says: 'מממתין או מאושר לבוטל' }] }).look.map((l) => l.says);
  assert.deepEqual(told, ['/jobs/#, desk: it goes from "בוטל" to "ממתין" by reopen@boss, and no line of the project has that way (state-1, state-2)']);
});

test('an act that sends the record back to an earlier state is no act that loses what another one wrote, and an act that writes it is none either', () => {
  /* one place alone, whose words are named: the state goes there and back by two acts that are both ordinary, and what is paid goes up and down */
  const at = (says, step, act, record) => ({ route: record, step, of: 1, record: String(record), act, did: true, history: ['add@desk', act], places: [{ role: 'desk', at: '/jobs/#', asked: `/jobs/${record}`, one: true, here: true, title: 'x', says: Object.values(says), facts: says, words: [], counts: [], buttons: [] }] });
  const run = (record) => [at({ State: 'Waiting', Paid: '$0', Worker: 'Noa' }, 0, 'add@desk', record), at({ State: 'Approved', Paid: '$0', Worker: 'Noa' }, 1, 'approve@boss', record), at({ State: 'Waiting', Paid: '$0', Worker: 'Noa' }, 2, 'return@worker', record), at({ State: 'Waiting', Paid: '$40', Worker: 'Noa' }, 3, 'pay@desk', record), at({ State: 'Waiting', Paid: '$0', Worker: 'Yoav' }, 4, 'assign@desk', record), at({ State: 'Waiting', Paid: '$40', Worker: 'Yoav' }, 5, 'pay@desk', record)];
  const kinds = { 'add@desk': { kind: 'make' }, 'approve@boss': { kind: 'answer', press: true }, 'return@worker': { kind: 'answer', press: true }, 'pay@desk': { kind: 'money' }, 'assign@desk': { kind: 'move' } };
  assert.deepEqual(judgeWalk({ moments: [...run(1), ...run(2)], acts: kinds }).differs.map((l) => l.says), ['assign@desk takes back what pay@desk wrote: Paid goes from "$40" to "$0" (/jobs/#, desk)']);
});

test('one act that is refused with the same words in two states is one line, and names both', () => {
  const kinds = { 'add@desk': { kind: 'make' }, 'approve@boss': { kind: 'answer', press: true }, 'star@desk': { kind: 'move', press: true, button: 'Star' } };
  const at = (state, step, act, record, more = {}) => ({ route: record, step, of: 1, record, act, did: true, history: ['add@desk'], put: [], places: [{ role: 'desk', at: '/jobs/#', asked: `/jobs/${record}`, one: true, here: true, title: 'A', says: ['A', state], facts: { State: state }, words: [state], counts: [], buttons: ['Star'] }], ...more });
  const full = { did: false, refused: { status: 400, says: 'Only three can have a star' } }, moments = [1, 2].flatMap((r) => [at('Waiting', 0, 'add@desk', r), at('Waiting', 1, 'star@desk', r, full), at('Approved', 2, 'approve@boss', r), at('Approved', 3, 'star@desk', r, full)]), r = judgeWalk({ moments, acts: kinds });
  assert.deepEqual([...r.differs, ...r.look].map((l) => l.says), ['"Star" (star@desk) is offered while its page says "Waiting", and refused with 400: "Only three can have a star". The same while it says "Approved"']);
});

test('a hard line was met on two records: what came once is worth a look, and is asked to be played again', () => {
  reset();
  faults.add('amount');
  const path = [{ act: 'add', by: 'desk' }, { act: 'pay', by: 'desk' }], one = judgeWalk({ moments: walkIt([{ n: 1, steps: path }]), acts: KINDS });
  assert.deepEqual([one.differs.length, one.look.length, one.once], [0, 1, [{ route: 1, step: 1 }]], say(one));
  const two = judgeWalk({ moments: walkIt([{ n: 1, steps: path }], walkIt([{ n: 2, steps: path }])), acts: KINDS });
  assert.deepEqual([two.differs.length, two.look.length, two.once], [1, 0, []], say(two));
});

test('the way there says how much was paid and how many days passed, so that somebody can go it by hand', () => {
  for (const [fault, step, wanted] of [['amount', { act: 'pay', amount: 'less' }, 'pay as desk (less)'], ['person', { act: 'assign', days: 8 }, '8 days later assign as desk'], ['person', { act: 'assign', days: 1 }, '1 day later assign as desk']]) {
    reset();
    faults.add(fault);
    const { look } = judgeWalk({ moments: walkIt([{ n: 1, steps: [{ act: 'add', by: 'desk' }, { by: 'desk', ...step }] }]), acts: KINDS });
    assert.deepEqual(look[0]?.steps.slice(0, 2), ['add as desk', wanted]);
  }
});
