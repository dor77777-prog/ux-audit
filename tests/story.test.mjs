// The account of a story over days: what is owed, by whom, who should know, and what the tool concludes from the answers by itself.
// Each of the five conclusions stands here three times: where it is true, where something looks like it and is right, and where an answer is missing.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { PNG } from './audit-bench.mjs';
import { judge } from '../skills/ux-audit/scripts/lib/story-judge.mjs';
import { readStory } from '../skills/ux-audit/scripts/lib/story-keep.mjs';
import { STORY } from '../skills/ux-audit/scripts/lib/story-words.mjs';

/** A story that is played by its commands, and what the account says of it. */
function played(t) {
  const run = mkdtempSync(path.join(tmpdir(), 'ux story ')), id = 'S1';
  t.after(() => rmSync(run, { recursive: true, force: true }));
  mkdirSync(path.join(run, 'shots'));
  writeFileSync(path.join(run, 'shots', 'a.png'), PNG);
  const say = (command, words = [], options = {}) => STORY[command](run, [id, ...words], options);
  const s = {
    run, say,
    open: (turn = 'cancelled') => say('open', [], { record: 'order 1042', turn, says: 'ordered, a deposit paid, cancelled' }),
    did: (did, day, more) => say('did', [did], { day, ...more }),
    owes: (line, who, to, what, more) => say('owes', [line], { who, to, what, ...more }),
    done: (line, more) => say('done', [line], more),
    places: (at, as, more) => say('places', [at], { as, ...more }),
    ask: () => say('ask'),
    saw: (...words) => say('saw', words.map(String)),
    /** The number of a question that stands open now, by what it asks: q('open', 'deposit', '/payments'). */
    q: (ask, line, at) => { const found = judge(readStory(run, id)).now.filter((x) => x.ask === ask && (!line || (x.lines ?? []).includes(line)) && (!at || x.at === at)); assert.equal(found.length, 1, `${ask} ${line ?? ''} ${at ?? ''}: ${found.length}`); return found[0].n; },
    /** Everything that is asked now and was not answered gets this answer. */
    rest: (is, ...words) => { const left = judge(readStory(run, id)).now.filter((x) => !x.said).map((x) => x.n); if (left.length) s.saw(left.join(','), is, ...words); },
    kinds: () => judge(readStory(run, id)).notes.map((x) => x.kind),
    notes: () => judge(readStory(run, id)).notes,
    missed: () => judge(readStory(run, id)).missed,
  };
  return s;
}

/** An order with a deposit, cancelled on day 3: the office has 120 to give back, and the customer should know of it. */
function cancelled(t, { knows = 'customer', customer = '/my', deposit = '120' } = {}) {
  const s = played(t);
  s.open();
  s.owes('work', 'workshop', 'customer', 'make the table', { day: '1', after: 'the order was opened, and a deposit was paid' });
  s.places('/orders, /payments', 'office');
  s.places('/orders/1042', 'office', { own: true });
  if (customer) s.places(customer, 'customer');
  s.done('work', { day: '3', after: 'the customer cancelled the order' });
  s.owes('deposit', 'office', 'customer', 'give the deposit back', { amount: deposit, knows });
  s.ask();
  return s;
}

// ---- open, and on nobody's list

test('nobody: what is open stands on no list of anybody, and the note says what, how much, by whom, and where it was looked for', (t) => {
  const s = cancelled(t);
  s.rest('no');
  assert.deepEqual(s.kinds(), ['nobody']);
  const [{ says, n }] = s.notes();
  for (const part of ['day 3', 'the customer cancelled the order', 'give the deposit back', '120', 'office to customer', '/orders, /payments and /orders/1042, as office', '/my, as customer']) assert.ok(says.includes(part), `${part}\n${says}`);
  assert.equal(n, s.q('open', 'deposit', '/orders'));
});

test('nobody, and it is not: one list shows it; or the record itself is still open and its own page shows it', (t) => {
  const s = cancelled(t);
  s.saw(s.q('open', 'deposit', '/payments'), 'yes', 'To pay back: 120');
  s.saw(s.q('open', 'deposit', '/my'), 'yes', 'You will get 120 back');
  s.rest('no');
  assert.deepEqual(s.kinds(), []);
  const own = cancelled(t);
  own.saw(own.q('open', 'deposit', '/orders/1042'), 'yes', 'To pay back 120');
  own.saw(own.q('open', 'deposit', '/my'), 'yes', 'You will get 120 back');
  own.rest('no');
  assert.deepEqual(own.kinds(), []);
});

test('nobody, with an answer missing: it is not said, and the place that was not looked at is told', (t) => {
  const s = cancelled(t), left = s.q('open', 'deposit', '/payments');
  s.saw(judge(readStory(s.run, 'S1')).now.map((x) => x.n).filter((n) => n !== left).join(','), 'no');
  assert.deepEqual(s.kinds(), ['untold'], 'the one page of the customer was looked at, and that much is known');
  assert.deepEqual(s.missed().map((x) => [x.at, x.as, x.n]), [['/payments', 'office', left]]);
});

// ---- closed while something is open

test('closed: the record says that it is over, and what is open stands on no list', (t) => {
  const s = cancelled(t);
  s.saw(s.q('over'), 'yes', 'Cancelled');
  s.rest('no');
  assert.deepEqual(s.kinds(), ['closed'], 'one thing that is wrong is one note');
  assert.match(s.notes()[0].says, /"Cancelled".*give the deposit back.*120/);
});

test('closed: it stands on the page of the closed record alone, which nobody opens any more', (t) => {
  const s = cancelled(t);
  s.saw(s.q('over'), 'yes', 'Cancelled');
  s.saw(s.q('open', 'deposit', '/orders/1042'), 'yes', 'Deposit 120, to be paid back');
  s.saw(s.q('open', 'deposit', '/my'), 'no');
  s.rest('no');
  assert.deepEqual(s.kinds(), ['closed', 'untold']);
  assert.match(s.notes()[0].says, /only on its own page/);
});

test('closed, and it is right: the record is over, and what is left stands on the list of whoever has to do it', (t) => {
  const s = cancelled(t);
  s.saw(s.q('over'), 'yes', 'Cancelled');
  s.saw(s.q('open', 'deposit', '/payments'), 'yes', '120 to be paid back');
  s.saw(s.q('open', 'deposit', '/my'), 'yes', '120 on its way to you');
  s.rest('no');
  assert.deepEqual(s.kinds(), []);
});

test('closed, with an answer missing: whether the record is over was not looked at, so nothing is concluded of its own page', (t) => {
  const s = cancelled(t), over = s.q('over');
  s.saw(s.q('open', 'deposit', '/orders/1042'), 'yes', 'Deposit 120, to be paid back');
  s.saw(s.q('open', 'deposit', '/my'), 'yes', '120 on its way to you');
  s.saw(judge(readStory(s.run, 'S1')).now.filter((x) => !x.said && x.n !== over).map((x) => x.n).join(','), 'no');
  assert.deepEqual(s.kinds(), []);
  assert.deepEqual(s.missed().map((x) => x.n), [over]);
});

// ---- settled, and still said to wait

test('waits: it is settled, and a list still says that it waits', (t) => {
  const s = cancelled(t);
  s.saw(s.q('open', 'deposit', '/payments'), 'yes', '120 to be paid back');
  s.saw(s.q('open', 'deposit', '/my'), 'yes', '120 on its way to you');
  s.saw(s.q('waits', 'work', '/orders'), 'yes', 'Waits for the workshop');
  s.rest('no');
  assert.deepEqual(s.kinds(), ['waits']);
  assert.match(s.notes()[0].says, /\/orders, as office.*"Waits for the workshop".*make the table.*day 3/);
});

test('waits, and it is right: the list said so while the thing was still open, and does not say it any more', (t) => {
  const s = played(t);
  s.open('ordinary');
  s.owes('work', 'workshop', 'customer', 'make the table', { day: '1', after: 'the order was opened' });
  s.places('/orders', 'workshop');
  s.places('/orders/1042', 'workshop', { own: true });
  s.ask();
  s.saw(s.q('open', 'work', '/orders'), 'yes', 'Waits for the workshop');
  s.rest('no');
  s.done('work', { day: '4', after: 'the table was handed over' });
  s.ask();
  s.rest('no');
  assert.deepEqual(s.kinds(), []);
  assert.deepEqual(s.missed(), []);
});

test('waits, with an answer missing: it is told as not looked at, and not as right', (t) => {
  const s = cancelled(t), left = s.q('waits', 'work', '/orders');
  s.saw(s.q('open', 'deposit', '/payments'), 'yes', '120 to be paid back');
  s.saw(s.q('open', 'deposit', '/my'), 'yes', '120 on its way to you');
  s.saw(judge(readStory(s.run, 'S1')).now.filter((x) => !x.said && x.n !== left).map((x) => x.n).join(','), 'no');
  assert.deepEqual(s.kinds(), []);
  assert.deepEqual(s.missed().map((x) => [x.ask, x.at]), [['waits', '/orders']]);
});

// ---- another amount

test('amount: it stands there with another amount, and an old one is told as the old one', (t) => {
  const s = cancelled(t);
  s.saw(s.q('open', 'deposit', '/payments'), 'yes', 'To pay back: ₪90', 'amount=90');
  s.saw(s.q('open', 'deposit', '/my'), 'yes', '120 on its way to you');
  s.rest('no');
  assert.deepEqual(s.kinds(), ['amount']);
  assert.match(s.notes()[0].says, /\/payments, as office.*90.*120/);
  const old = cancelled(t);
  old.owes('deposit', undefined, undefined, undefined, { amount: '150', day: '4', after: 'the office found a second payment' });
  old.ask();
  old.saw(old.q('open', 'deposit', '/payments'), 'other', '120 to be paid back', 'amount=120');
  old.saw(old.q('open', 'deposit', '/my'), 'yes', '150 on its way to you');
  old.rest('no');
  assert.deepEqual(old.kinds(), ['amount']);
  assert.match(old.notes()[0].says, /as it was before/);
});

test('amount, and it is right: another writing of the same number, or the total of what one has to give the other', (t) => {
  const s = cancelled(t, { deposit: '1,200' });
  s.owes('key', 'office', 'customer', 'give back what the key cost', { amount: '30' });
  s.ask();
  s.saw(s.q('open', 'deposit', '/payments'), 'yes', 'To pay back: 1200.00 ₪');
  s.saw(s.q('open', 'deposit', '/my'), 'yes', 'You will get 1,230 back');
  s.saw(s.q('open', 'key', '/my'), 'yes', 'You will get 1,230 back');
  s.saw(s.q('open', 'key', '/payments'), 'yes', 'Key: 30');
  s.rest('no');
  assert.deepEqual(s.kinds(), []);
});

test('amount, with an answer missing: words whose number may be something else are asked back, and never judged', (t) => {
  const s = cancelled(t), n = s.q('open', 'deposit', '/payments');
  assert.throws(() => s.saw(n, 'yes', 'Order 1042: to pay back'), /120.*1042.*amount=none/);
  s.saw(n, 'yes', 'Order 1042: to pay back', 'amount=none');
  s.saw(s.q('open', 'deposit', '/my'), 'yes', 'It is on its way');
  s.rest('no');
  assert.deepEqual(s.kinds(), []);
});

test('a total: what it says against what its rows make, by the numbers and not by the word', (t) => {
  const s = cancelled(t);
  s.places('/payments', 'office', { sum: 'To pay back' });
  s.ask();
  const n = s.q('sum');
  assert.throws(() => s.saw(n, 'yes', 'To pay back 480'), /amount=.*rows=/);
  assert.throws(() => s.saw(n, 'yes', 'To pay back 480', 'amount=480', 'rows=360'), /480.*360/);
  s.saw(n, 'no', 'To pay back 480', 'amount=480', 'rows=360');
  s.saw(s.q('open', 'deposit', '/payments'), 'yes', '120');
  s.saw(s.q('open', 'deposit', '/my'), 'yes', '120');
  s.rest('no');
  assert.deepEqual(s.kinds(), ['amount']);
  assert.match(s.notes()[0].says, /"To pay back" says 480.*360/);
  s.saw(n, 'yes', 'To pay back 480.00', 'amount=480.00', 'rows=480');
  assert.deepEqual(s.kinds(), []);
});

// ---- who should know, and does not

test('untold: it stands on the list of whoever has to do it, and whoever should hear of it sees nothing', (t) => {
  const s = cancelled(t);
  s.saw(s.q('open', 'deposit', '/payments'), 'yes', '120 to be paid back');
  s.rest('no');
  assert.deepEqual(s.kinds(), ['untold']);
  assert.match(s.notes()[0].says, /customer.*give the deposit back.*\/my/);
});

test('untold, and it is not: one of the places where they look says it', (t) => {
  const s = cancelled(t, { customer: '/my, the messages to the customer' });
  s.saw(s.q('open', 'deposit', '/payments'), 'yes', '120 to be paid back');
  s.saw(s.q('open', 'deposit', 'the messages to the customer'), 'yes', 'We will send 120 back');
  s.rest('no');
  assert.deepEqual(s.kinds(), []);
});

test('untold, with an answer missing: the other place of theirs was not opened', (t) => {
  const s = cancelled(t, { customer: '/my, the messages to the customer' }), left = s.q('open', 'deposit', 'the messages to the customer');
  s.saw(s.q('open', 'deposit', '/payments'), 'yes', '120 to be paid back');
  s.saw(judge(readStory(s.run, 'S1')).now.filter((x) => !x.said && x.n !== left).map((x) => x.n).join(','), 'no');
  assert.deepEqual(s.kinds(), []);
  assert.deepEqual(s.missed().map((x) => x.at), ['the messages to the customer']);
});

test('untold: nobody named a place where they would see it, so that is asked, and "there is none" is an answer', (t) => {
  const s = cancelled(t, { customer: '' }), n = s.q('where');
  s.saw(s.q('open', 'deposit', '/payments'), 'yes', '120 to be paid back');
  s.saw(judge(readStory(s.run, 'S1')).now.filter((x) => !x.said && x.n !== n).map((x) => x.n).join(','), 'no');
  assert.deepEqual([s.kinds(), s.missed().map((x) => [x.ask, x.as])], [[], [['where', 'customer']]]);
  assert.throws(() => s.saw(n, 'yes', 'in the mail'), /story places S1 .* --as "?customer/);
  s.saw(n, 'no');
  assert.deepEqual(s.kinds(), ['untold']);
});

test('untold: somebody should hear that a thing happened, and it is asked until they do', (t) => {
  const s = played(t);
  s.open('refused');
  s.owes('answer', 'manager', 'technician', 'say yes or no to the part', { day: '1', after: 'the technician asked for a part' });
  s.places('/approvals', 'manager');
  s.places('/calls', 'technician');
  s.done('answer', { day: '2', after: 'the manager refused it: too dear', knows: 'technician' });
  s.ask();
  s.rest('no');
  assert.deepEqual(s.kinds(), ['untold']);
  assert.match(s.notes()[0].says, /technician.*the manager refused it: too dear/);
  s.did('the technician opened the call again', '3');
  s.ask();
  s.saw(s.q('heard'), 'yes', 'Refused: too dear');
  s.rest('no');
  assert.equal(s.notes().length, 1);
  assert.match(s.notes()[0].says, /On day 3 it was right/);
  s.did('the technician went home', '4');
  s.ask();
  assert.deepEqual(judge(readStory(s.run, 'S1')).now.filter((x) => x.ask === 'heard'), [], 'who heard of it is not asked again');
});

// ---- over the days

test('a thing that stays wrong for days is one note, with the number that it had at first', (t) => {
  const s = cancelled(t);
  s.rest('no');
  const [first] = s.notes();
  s.did('two weeks went by', '17');
  s.ask();
  s.rest('no');
  assert.deepEqual(s.notes().map((x) => [x.kind, x.n]), [['nobody', first.n]]);
  assert.match(s.notes()[0].says, /Still so on day 17/);
});

test('an answer belongs to its day: after something else happened the old question takes none, and is told as not looked at', (t) => {
  const s = cancelled(t), old = s.q('open', 'deposit', '/payments');
  s.did('two weeks went by', '17');
  assert.throws(() => s.saw(old, 'no'), /was asked on day 3.*story ask S1/);
  assert.ok(s.missed().some((x) => x.n === old && x.day === 3));
  assert.ok(s.missed().some((x) => x.day === 17), 'the end was not looked at, though nobody asked');
});

test('asked twice, nothing is asked anew: each question keeps its number, and a place that is named later adds its own', (t) => {
  const s = cancelled(t), numbers = () => judge(readStory(s.run, 'S1')).now.map((x) => x.n), before = numbers();
  s.ask();
  assert.deepEqual(numbers(), before);
  s.places('/home', 'office');
  s.ask();
  assert.deepEqual(before.filter((n) => numbers().includes(n)), before);
  assert.ok(numbers().length > before.length);
});

test('a line that was forgotten and written after the question was asked asks for itself, and what was answered stays answered', (t) => {
  const s = cancelled(t), n = s.q('open', 'deposit', '/payments');
  s.saw(n, 'yes', '120 to be paid back');
  s.owes('key', 'customer', 'office', 'bring the key back', {});
  s.ask();
  const now = judge(readStory(s.run, 'S1')).now;
  assert.equal(now.find((x) => x.n === n).said.is, 'yes');
  assert.ok(now.some((x) => x.ask === 'open' && x.lines[0] === 'key' && !x.said));
});

test('a settled thing that a place does not call open is not asked about there again', (t) => {
  const s = cancelled(t);
  s.saw(s.q('waits', 'work', '/orders'), 'yes', 'Waits for the workshop');
  s.rest('no');
  s.did('two weeks went by', '17');
  s.ask();
  assert.deepEqual(judge(readStory(s.run, 'S1')).now.filter((x) => x.ask === 'waits').map((x) => x.at), ['/orders']);
});

test('what stands there and is neither yes nor no is a note of its own, and nothing is concluded from it', (t) => {
  const s = cancelled(t);
  s.saw(s.q('open', 'deposit', '/payments'), 'other', 'Waits for Dan', 'amount=none');
  s.rest('no');
  assert.deepEqual(s.kinds(), ['other', 'untold']);
  assert.match(s.notes()[0].says, /Waits for Dan/);
});

// ---- the account

test('settled in part: the rest is owed, and more than the whole has to say who owes it now', (t) => {
  const s = played(t);
  s.open('part');
  s.owes('pay', 'customer', 'office', 'pay for the table', { amount: '200', day: '1', after: 'the order was opened' });
  s.places('/debts', 'office');
  s.places('/orders/1042', 'office', { own: true });
  assert.match(s.done('pay', { amount: '120', day: '3', after: 'the customer paid a part' }), /80/);
  s.ask();
  s.saw(s.q('open', 'pay', '/debts'), 'yes', 'Owes 80');
  assert.throws(() => s.done('pay', { amount: '100', day: '5', after: 'the customer paid again' }), /20 more than[^]*--amount 80[^]*story owes S1/);
  s.done('pay', { amount: '80', day: '5', after: 'the customer paid again' });
  assert.throws(() => s.done('pay', { day: '5' }), /pay is settled since day 5/);
});

test('the days go forward, the names are known, and what is missing is said', (t) => {
  const s = played(t);
  assert.throws(() => s.did('x', '1'), /S1: no such story/);
  s.open();
  assert.throws(() => s.owes('work', 'workshop', 'customer', 'make it', { day: '1' }), /--after/);
  assert.throws(() => s.owes('work', undefined, 'customer', 'make it', { day: '1', after: 'opened' }), /--who/);
  s.owes('work', 'workshop', 'customer', 'make it', { day: '4', after: 'opened' });
  assert.throws(() => s.did('x', '2'), /day 4/);
  for (const day of ['0', '-1', '1.5', 'today']) assert.throws(() => s.did('x', day), /--day/);
  assert.throws(() => s.done('wrok', {}), /wrok.*work/);
  assert.throws(() => s.ask(), /story places/);
  s.places('/orders', 'workshop');
  s.ask();
  assert.throws(() => s.saw('99', 'no'), /99/);
  assert.throws(() => s.saw(s.q('open', 'work'), 'maybe'), /yes, no, other/);
  assert.throws(() => s.saw(s.q('open', 'work'), 'yes'), /exact words/);
  assert.throws(() => STORY.owes(s.run, ['S1', 'pay'], { who: 'a', to: 'b', what: 'pay', amount: 'a lot' }), /--amount/);
});

test('one page is one command: several answers, each with its words, and the picture of the page', (t) => {
  const s = cancelled(t), at = '/payments', ns = judge(readStory(s.run, 'S1')).now.filter((x) => x.at === at).map((x) => x.n);
  assert.equal(ns.length, 2);
  STORY.saw(s.run, ['S1', String(ns[0]), 'yes', '120', String(ns[1]), 'no'], { shot: 'shots/a.png' });
  const now = judge(readStory(s.run, 'S1')).now.filter((x) => x.at === at);
  assert.deepEqual(now.map((x) => [x.said.is, x.said.words ?? '', x.said.shot]), [['yes', '120', 'shots/a.png'], ['no', '', 'shots/a.png']]);
  assert.throws(() => STORY.saw(s.run, ['S1', String(ns[1]), 'no'], { shot: 'shots/none.png' }), /shots\/none\.png/);
  assert.throws(() => STORY.saw(s.run, ['S1', String(ns[1]), 'no'], { shot: '../a.png' }), /shots\//);
});

test('a story with nothing owed and nowhere to look is told as not looked at', (t) => {
  const s = played(t);
  s.open('ordinary');
  s.did('the order was opened', '1');
  assert.equal(s.missed().length, 1);
});

test('the questions are few: a page is asked only of what concerns whoever looks there, and says in one line what it asks of several things', (t) => {
  const s = cancelled(t);
  s.places('/bench', 'workshop');
  s.owes('chair', 'office', 'customer', 'give the sample chair back');
  const now = () => judge(readStory(s.run, 'S1')).now, asked = s.ask();
  assert.deepEqual(now().filter((q) => q.at === '/bench').map((q) => q.ask), ['waits'], 'the deposit is between the office and the customer');
  assert.deepEqual(now().filter((q) => q.at === '/my').map((q) => [q.ask, ...q.lines]), [['open', 'deposit'], ['open', 'chair'], ['waits', 'work']], 'whoever gets it is asked too');
  const page = asked.split('\n\n').find((part) => part.startsWith('/payments, as office'));
  assert.equal(page.split('\n').length, 3, page);
  assert.match(page, /^ +\d+ deposit, \d+ chair: does it stand here that it is still to be done\?$/m);
  assert.match(page, /^ +\d+ work: does anything here still say that it waits, or offer to do it\?$/m);
});

test('where none of those who look is a side of it, all of them are asked: the names may be two for one', (t) => {
  const s = played(t);
  s.open();
  s.owes('deposit', 'cashier', 'guest', 'give the deposit back', { day: '1', after: 'cancelled' });
  s.places('/orders', 'office');
  s.ask();
  assert.equal(judge(readStory(s.run, 'S1')).now.filter((q) => q.ask === 'open' && q.at === '/orders').length, 1);
});

test('a question that was asked and then was needed no more does not come back as one that nobody looked at, when the next thing happens', (t) => {
  const s = played(t);
  s.open();
  s.owes('deposit', 'cashier', 'guest', 'give the deposit back', { day: '1', after: 'cancelled' });
  s.places('/orders', 'office');
  s.ask();
  s.places('/till', 'cashier');
  s.places('/orders/7', 'cashier', { own: true });
  s.ask();
  s.saw(s.q('over'), 'yes', 'cancelled');
  s.rest('no');
  const told = () => s.notes().map((x) => [x.kind, x.n]);
  const before = told();
  assert.equal(before[0][0], 'closed');
  assert.deepEqual(s.missed(), []);
  s.did('a week went by', '8');
  assert.deepEqual(told(), before, 'what was seen on that day stays as it was');
  assert.deepEqual(s.missed().filter((x) => x.day === 1), []);
});
