// `meet` without a browser: which acts a page offers, what the one did and what the other's old page did after it, held against each other.
import test from 'node:test';
import assert from 'node:assert/strict';
import { differ, livingOf, undone } from '../skills/ux-audit/scripts/lib/person/meet-state.mjs';

const line = (text, more = {}) => ({ text, page: '', ...more });
const control = (kind, words, more = {}) => ({ kind, words, place: 'main', page: '', key: `${kind}|main||${words.toLowerCase()}`, ...more });
const state = (lines, controls = [], fields = {}, more = {}) => ({ lines: lines.map((l) => (typeof l === 'string' ? line(l) : l)), controls, fields, there: true, ...more });

test('two states of one record: what came, what went, which fields hold another value, and what is not offered any more', () => {
  const a = state(['Order 7', 'State: open', 'Total 120'], [control('send', 'Save'), control('act', 'Close order'), control('act', 'Pay')], { '|field|note': 'old' });
  const b = state(['Order 7', 'State: closed', 'Total 120'], [control('act', 'Reopen'), control('act', 'Pay', { off: true })], { '|field|note': 'new' });
  const d = differ(a, b);
  assert.deepEqual([d.came, d.went, d.fields], [['State: closed'], ['State: open'], { '|field|note': ['old', 'new'] }]);
  assert.deepEqual([d.closed, d.offered], [['act|main||close order', 'act|main||pay', 'send|main||save'], ['act|main||reopen']]);
  assert.equal(d.any, true);
  assert.equal(differ(a, a).any, false);
});
test('what is different between two loads with nothing done between them is of the page itself, and is no change', () => {
  const a = state(['Now 12:05:33', 'State: open', 'Seen 4 times']), b = state(['Now 12:05:34', 'State: open', 'Seen 5 times']), c = state(['Now 12:05:40', 'State: closed', 'Seen 9 times']);
  const living = livingOf([a, b]);
  assert.deepEqual([differ(a, c, living).came, differ(a, c, living).went], [['State: closed'], ['State: open']]);
  /* minutes that pass are no change either, also where the two loads fell into one minute */
  assert.equal(differ(state(['Opened 1 minute ago']), state(['Opened 2 minutes ago'])).any, false);
  assert.equal(differ(state(['נפתחה לפני 3 דקות']), state(['נפתחה לפני 4 דקות'])).any, false);
  assert.equal(differ(state(['Opened 2 minutes ago']), state(['Opened an hour ago'])).any, false);
  for (const [was, is] of [['Total 120', 'Total 150'], ['50 an hour', '60 an hour'], ['Takes 30 minutes', 'Takes 45 minutes']]) assert.equal(differ(state([was]), state([is])).any, true, `${was}: a number that is no passing of time is a change`);
});
test('a record that is not there any more is one change, and one that came back is its undoing', () => {
  const a = state(['Order 7', 'State: open'], [control('act', 'Delete')]), gone = state(['Not found'], [], {}, { there: false });
  const f = differ(a, gone);
  assert.equal(f.gone, true);
  assert.equal(undone(f, a), 'it is there again');
  assert.equal(undone(f, gone), null);
});
test('the change of the first is undone where the old value stands again, and not where a third one stands', () => {
  const at = (note, st) => state(['Order 7', `State: ${st}`], [], { '|field|note': note });
  const saved = differ(at('old', 'open'), at('new', 'open')), closed = differ(at('old', 'open'), at('old', 'closed'));
  assert.equal(undone(saved, at('old', 'open')), 'note');
  assert.equal(undone(saved, at('new', 'closed')), null);
  assert.equal(undone(saved, at('third', 'open')), null);
  assert.equal(undone(closed, at('old', 'open')), 'State: open');
  assert.equal(undone(closed, at('third', 'closed')), null);
  assert.equal(undone(closed, at('old', 'waiting')), null);
  /* what was added is gone again */
  const added = differ(state(['Order 7']), state(['Order 7', 'Paint Zbcd']));
  assert.equal(undone(added, state(['Order 7'])), 'Paint Zbcd');
});

/* What is done, and by whom */
import { actInWords, actsOf, planOf, rankOf, valueFor } from '../skills/ux-audit/scripts/lib/person/meet-plan.mjs';
import { inPieces, notFound, passOver, wasFound } from '../skills/ux-audit/scripts/lib/person/meet-line.mjs';

/** A page as `standsHere` gives it: an order with a form, a note to add, two buttons, a menu, a choice that saves by itself, and the shell around it. */
const ORDER = () => [
  { kind: 'link', words: 'Orders', place: 'nav', shell: true, to: '/orders' }, { kind: 'act', words: 'Sign out', place: 'header', shell: true },
  { kind: 'field', words: 'Name', place: 'form Details', sentBy: 6, field: { tag: 'input', type: 'text', value: 'Order seven' } },
  { kind: 'field', words: 'Price', place: 'form Details', sentBy: 6, field: { tag: 'input', type: 'number', value: '90', max: '500' } },
  { kind: 'field', words: 'Secret', place: 'form Details', sentBy: 6, field: { tag: 'input', type: 'password', value: '' } },
  { kind: 'choice', words: 'State', place: 'form Details', sentBy: 6, field: { tag: 'select', type: 'select-one', value: 'open', options: [{ value: 'open', text: 'open' }, { value: 'waiting', text: 'waiting' }] } },
  { kind: 'send', words: 'Save', place: 'form Details' },
  { kind: 'field', words: 'Say something', place: 'form Notes', sentBy: 8, field: { tag: 'textarea', type: 'textarea', value: '' } }, { kind: 'send', words: 'Add a note', place: 'form Notes' },
  { kind: 'act', words: 'Close order', place: 'main' }, { kind: 'act', words: 'Mark', place: 'main' },
  { kind: 'act', words: 'More', place: 'main', opens: true }, { kind: 'act', words: 'Delete order', place: 'main', menu: 'More', folded: true },
  { kind: 'choice', words: 'Owner', place: 'main', field: { tag: 'select', type: 'select-one', value: 'a', options: [{ value: 'a', text: 'Ann' }, { value: 'b', text: 'Ben' }] } },
  { kind: 'act', words: 'Pay', place: 'main', off: true },
].map((c, i) => ({ i, page: '', ...c, key: `${c.kind}|${c.place}|${c.menu ?? ''}|${c.words.toLowerCase()}` }));
const told = (s) => `${s.how} ${s.words}`;

test('the acts of a page: a form that is filled is saved field by field, an empty one adds, a button is pressed, a choice without a button is made; nothing of the shell, and nothing that is closed', () => {
  const acts = actsOf(ORDER());
  assert.deepEqual(acts.map(told), ['save Name', 'save Price', 'save State', 'make Add a note', 'press Close order', 'press Mark', 'press Delete order', 'set Owner']);
  const save = acts[0];
  assert.deepEqual([save.key, save.send.words, save.form], ['field|form Details||name', 'Save', 'send|form Details||save']);
  assert.deepEqual(acts.find((a) => a.how === 'make').fill.map((f) => f.words), ['Say something']);
  assert.equal(acts.find((a) => a.words === 'Delete order').menu, 'More');
});
test('a card with a name in it and much that is empty is changed, and not made; a form with only a day in it makes something', () => {
  const form = (values) => actsOf([...values.map(([words, type, value]) => ({ kind: 'field', words, sentBy: values.length, field: { tag: 'input', type, value } })), { kind: 'send', words: 'Save' }].map((c, i) => ({ i, page: '', place: '', ...c, key: `${c.kind}|${c.words.toLowerCase()}` }))).map((a) => a.how);
  assert.equal(form([['Name', 'text', 'Dana'], ['Mail', 'email', ''], ['Street', 'text', ''], ['Remark', 'text', '']])[0], 'save');
  assert.deepEqual(form([['Title', 'text', ''], ['Remark', 'text', ''], ['Day', 'date', '2026-05-10']]), ['make']);
});
test('the forms of many rows, of which the page is read once: a field of the second row is no field without a button, and what is written like others is called by the first of them', () => {
  const name = (value, more) => ({ kind: 'field', words: '*', like: ['Item', 'Unit'], many: 2, key: 'field|form||*', field: { tag: 'input', type: 'text', value }, ...more });
  const acts = actsOf([name('Hinge', { sentBy: 1 }), { kind: 'send', words: 'Save', many: 2, key: 'send|form||save' }, name('Bolt', { n: 1 })].map((c, i) => ({ i, page: '', place: '', ...c })));
  assert.deepEqual(acts.map((a) => [a.how, a.words]), [['save', 'Item']]);
});
test('for one moment: what makes something first, a form with what stands in it, each button once, and never what takes away', () => {
  const pay = { ...PRICE, id: 's pay', form: 'send|pay', send: { key: 'send|pay', words: 'Pay' }, rank: 1 }, away = { ...CLOSE, id: 'p del', key: 'act|del', words: 'Delete', rank: 3 };
  const list = togetherOf([SAVE, PRICE, pay, CLOSE, away, PIN], { [usualKey(SAVE)]: { stores: true, adds: false }, [usualKey(pay)]: { stores: true, adds: true }, [usualKey(CLOSE)]: { stores: true, adds: false }, [usualKey(away)]: { stores: true }, [usualKey(PIN)]: { stores: false } });
  assert.deepEqual(list.map((a) => [a.how, a.words]), [['press', 'Pay'], ['press', 'Close order']]);
  assert.equal(usualKey(list[0]), usualKey(pay), 'what it says alone is known already');
});
test('what ends a record is known by its words, in both languages: a doubt puts it before what surely ends', () => {
  assert.deepEqual(['Add a note', 'הוספה', 'Mark', 'Close order', 'לסגור קריאה', 'Delete', 'ביטול ההזמנה', 'למחוק'].map(rankOf), [0, 0, 1, 2, 2, 3, 3, 3]);
});
test('by itself: the first changes a field, then what ends it last; the second does each act that stands there, the same field and another one', () => {
  const acts = actsOf(ORDER()), plan = planOf({ ben: acts, ann: acts, most: 60 });
  assert.deepEqual(plan.map((r) => told(r.first)), ['save Name', 'make Add a note', 'set Owner', 'press Mark', 'press Close order', 'press Delete order']);
  assert.deepEqual(plan[0].thens.map(told), ['save Name', 'save Price', 'make Add a note', 'set Owner', 'press Mark', 'press Close order', 'press Delete order']);
  assert.deepEqual(plan.at(-1).thens.map(told), ['press Delete order', 'save Name', 'make Add a note', 'set Owner', 'press Mark', 'press Close order']);
});
test('what the caller names, and no more pairs than were asked for: what ends stays in, what is less telling goes', () => {
  const acts = actsOf(ORDER()), plan = planOf({ ben: acts, ann: acts, does: ['close order', 'Save'], then: ['Save', 'Add a note'], most: 30 });
  assert.deepEqual(plan.map((r) => [told(r.first), ...r.thens.map(told)]), [['press Close order', 'save Name', 'make Add a note'], ['save Name', 'save Name', 'save Price', 'make Add a note']]);
  assert.deepEqual(planOf({ ben: acts, ann: acts, does: ['Price'], then: ['Price'] }).map((r) => [told(r.first), ...r.thens.map(told)]), [['save Price', 'save Price']]);
  const few = planOf({ ben: acts, ann: acts, most: 12 });
  assert.ok(few.reduce((n, r) => n + r.thens.length, 0) <= 12);
  assert.ok(few.every((r) => r.thens.length));
  assert.throws(() => planOf({ ben: acts, ann: acts, does: ['Approve'] }), /there is no "Approve".*Close order/s);
});
test('the value that is put in: another one that the field takes, and each time its own', () => {
  const f = (more) => ({ words: 'x', field: { tag: 'input', type: 'text', value: '', ...more } });
  const [a, b] = [1, 2].map((n) => valueFor(f({ value: 'Order seven' }), n));
  assert.match(a, /^Order seven Z[a-z]{3}$/);
  assert.notEqual(a, b);
  assert.match(valueFor(f({ value: 'שולחן' }), 1), /^שולחן [א-ת]{4}$/);
  assert.equal(valueFor(f({ value: 'Order seven', maxlength: '12' }), 1).length, 12);
  /* a little less is taken more often than a little more: what is paid, what is in stock */
  assert.deepEqual([1, 2, 60].map((n) => valueFor(f({ type: 'number', value: '90' }), n)), ['89', '88', '150']);
  assert.equal(valueFor(f({ type: 'number', value: '500', max: '500' }), 1), '499');
  /* three of three ordered: never less than nothing, never more than there may be, and each time another one as long as there is one */
  assert.deepEqual([1, 2, 3, 10].map((n) => valueFor(f({ type: 'number', value: '3', min: '0', max: '3' }), n)), ['2', '1', '0', '2']);
  assert.deepEqual([1, 2, 10].map((n) => valueFor(f({ type: 'number', value: '3', max: '4' }), n)), ['2', '1', '2']);
  assert.equal(valueFor(f({ type: 'number', value: '1', min: '1', max: '1' }), 1), null);
  assert.equal(valueFor(f({ value: '1,200' }), 1), '1199');
  assert.equal(valueFor(f({ type: 'date', value: '2026-05-10' }), 1), '2026-05-17');
  assert.equal(valueFor({ words: 'State', field: { tag: 'select', type: 'select-one', value: 'a', options: [{ value: '' }, { value: 'a' }, { value: 'b', off: true }, { value: 'c' }] } }, 1), 'c');
  assert.equal(valueFor({ words: 'State', field: { tag: 'select', type: 'select-one', value: 'a', options: [{ value: 'a' }] } }, 1), null);
  assert.equal(valueFor(f({ type: 'checkbox', value: 'yes' }), 1), 'no');
  /* with nothing in it: what such a field takes */
  assert.match(valueFor(f({ type: 'email' }), 1), /^\w+@example\.com$/);
  assert.match(valueFor(f({ type: 'tel' }), 1), /^050-0000\d{3}$/);
  assert.match(valueFor(f({ type: 'date' }), 1), /^\d{4}-\d\d-\d\d$/);
  assert.equal(valueFor(f({ type: 'number', min: '5' }), 1), '6');
});

/* What came of it */
import { doubtful, isVague, judge, outcomeOf, togetherOf, usualKey } from '../skills/ux-audit/scripts/lib/person/meet-judge.mjs';

const SAVE = { id: 's note', page: '', how: 'save', key: 'field|note', words: 'Note', form: 'send|save', send: { key: 'send|save', words: 'Save' }, rank: 0 }, PRICE = { ...SAVE, id: 's price', key: 'field|price', words: 'Price' };
const CLOSE = { id: 'p close', page: '', how: 'press', key: 'act|close', words: 'Close order', rank: 2 }, PIN = { id: 'p pin', page: '', how: 'press', key: 'act|pin', words: 'Pin', rank: 1 }, ADD = { id: 'm add', page: '', how: 'make', key: 'send|add', words: 'Add a note', form: 'send|add', rank: 0 };
const none = { came: [], went: [], fields: {}, closed: [], offered: [], any: false };
const closed = { ...none, came: ['State: closed'], went: ['State: open'], closed: ['act|close'], any: true }, saved = { ...none, fields: { '|field|note': ['old', 'new'] }, any: true };
const did = (more = {}) => ({ answers: [{ method: 'POST', path: '/orders/7', status: 200 }], said: [], errors: [], landed: '/orders/7', ...more });
const known = { [usualKey(SAVE)]: { said: ['Saved'], stores: true, came: [] }, [usualKey(CLOSE)]: { said: ['Order # is closed'], stores: true, came: ['State: closed'] }, [usualKey(PIN)]: { said: [], stores: true, came: ['Pinned'] }, [usualKey(ADD)]: { said: ['Added'], stores: true, came: ['*'] } };
const round = (first, thens, more = {}) => ({ i: 0, first, typed: 'new', record: '/orders/7', f: first.how === 'press' ? closed : saved, second: false, thens: thens.map((t) => ({ after: 900, offered: true, s: none, stored: false, undone: null, did: did(), ...t })), ...more });
const twice = (first, t) => [round(first, [t]), round(first, [t], { i: 1, second: true, record: '/orders/8' })];
const TABLE = (rounds, more = {}) => ({ member: 'ann', with: 'ben', where: '/orders/7', rounds, known, moments: [], done: true, ...more });
const rules = (t) => { const j = judge(t); return { D: j.differs.map((l) => l.rule), L: j.look.map((l) => l.rule), came: j.tried.map((x) => x.came), j }; };

test('words of a button that nobody heard before are not a word about the other one, where her act went through and is offered today as well', () => {
  const first = { ...ADD, id: 'm first', key: 'send|first', form: 'send|first' }, then = { ...CLOSE, id: 'p new', key: 'act|new' }, went = { then, stored: true, s: closed, did: did({ said: ['It is approved'] }) };
  assert.deepEqual(rules(TABLE([round(first, [went])])).came, ['both stand']);
  assert.deepEqual(rules(TABLE([round(first, [{ ...went, offered: false }])])).came, ['told']);
});
test('told plainly, or both stand: no line at all', () => {
  const plainly = { then: SAVE, typed: 'mine', did: did({ answers: [{ method: 'POST', path: '/orders/7', status: 409 }], said: ['Ben closed this order a moment ago. Your note was not saved.'], keeps: true }) };
  const stand = { then: PRICE, typed: '91', stored: true, s: { ...none, fields: { '|field|price': ['90', '91'] }, any: true }, did: did({ said: ['Saved'] }) };
  const { D, L, came } = rules(TABLE([...twice(CLOSE, plainly), ...twice(SAVE, stand)]));
  assert.deepEqual([D, L], [[], []]);
  assert.deepEqual(came, ['told', 'both stand']);
});
test('the change of the first is gone after the second saved another field, and nobody is told: hard, once it was seen twice', () => {
  const t = { then: PRICE, typed: '91', stored: true, undone: 'Note', undoneB: 'Note', s: { ...none, fields: { '|field|note': ['new', 'old'] }, any: true }, did: did({ said: ['Saved'] }) };
  const two = rules(TABLE(twice(SAVE, t)));
  assert.deepEqual([two.D, two.L, two.came], [['wiped'], [], ['wiped']]);
  assert.match(two.j.differs[0].says, /Note.*old/);
  assert.ok(two.j.differs[0].steps.length >= 4 && /ann/.test(two.j.differs[0].steps[0]) && /ben/.test(two.j.differs[0].steps[1]));
  /* seen once alone, or seen by one of the two alone, or in words that nobody knows: a place to look at */
  for (const [rounds, more] of [[[round(SAVE, [t])]], [twice(SAVE, { ...t, undoneB: null })], [twice(SAVE, { ...t, did: did({ said: ['Take care: somebody changed this order meanwhile'] }) })], [twice(SAVE, t), { known: {} }]]) assert.deepEqual(rules(TABLE(rounds, more)).D, [], JSON.stringify(more));
  assert.match(judge(TABLE([round(SAVE, [t])])).look[0].says, /once/);
  /* and with no words at all nobody was told, whatever is usual */
  assert.deepEqual(rules(TABLE(twice(SAVE, { ...t, did: did() }), { known: {} })).D, ['wiped']);
});
test('a choice is told by what is read there, and not by what the machine calls it', () => {
  const WHO = { ...SAVE, id: 's who', key: 'choice|who', words: 'Who', field: { kind: 'choice', field: { tag: 'select', type: 'select-one', value: '3', options: [{ value: '3', text: 'Noa' }, { value: '5', text: 'Michal' }] } } };
  const t = { then: PRICE, typed: '91', stored: true, undone: 'who', undoneB: 'who', s: { ...none, fields: { '|choice|who': ['5', '3'] }, any: true }, did: did({ said: ['Saved'] }) }, plays = twice(WHO, t).map((r) => ({ ...r, typed: 'Michal', f: { ...none, fields: { '|choice|who': ['3', '5'] }, any: true } }));
  const { D, j } = rules(TABLE(plays));
  assert.deepEqual(D, ['wiped']);
  assert.match(j.differs[0].says, /"Who" holds "Michal".*"Who" holds "Noa" again/);
});
test('seen once: whether it will be tried again is said as it is', () => {
  const t = { then: PRICE, typed: '91', stored: true, undone: 'Note', undoneB: 'Note', s: { ...none, fields: { '|field|note': ['new', 'old'] }, any: true }, did: did({ said: ['Saved'] }) }, says = (done) => rules(TABLE([round(SAVE, [t])], { done })).j.look[0].says;
  assert.match(says(true), /there was no second record to try it on/);
  assert.match(says(false), /seen once so far/);
});
test('the same field by both: the last one wins, which a product may mean: weak', () => {
  const t = { then: SAVE, typed: 'mine', stored: true, s: { ...none, fields: { '|field|note': ['new', 'mine'] }, any: true }, did: did({ said: ['Saved'] }) };
  const { D, L, came } = rules(TABLE(twice(SAVE, t)));
  assert.deepEqual([D, L, came], [[], ['last'], ['the last one wins']]);
  /* a list of what was done keeps the first one's words, and the field does not */
  assert.deepEqual(rules(TABLE([{ ...round(SAVE, [t]), f: { ...saved, came: ['Note: new'] } }])).L, ['last']);
});
test('the words of an act that went through, and nothing of it is stored: hard; the same words where it was so already: nothing', () => {
  const t = { then: SAVE, typed: 'mine', did: did({ said: ['Saved'] }) }, again = { then: CLOSE, did: did({ said: ['Order 8 is closed'] }), offered: false };
  assert.deepEqual(rules(TABLE(twice(CLOSE, t))).D, ['said']);
  assert.deepEqual(rules(TABLE(twice(CLOSE, t), { known: {} })).D, []);
  const so = rules(TABLE(twice(CLOSE, again)));
  assert.deepEqual([so.D, so.L, so.came], [[], [], ['it was so already']]);
});
test('an error of the machine is hard, also when it was seen once; one that comes without any meeting is not of the meeting', () => {
  const broke = { then: SAVE, typed: 'x', did: did({ answers: [{ method: 'POST', path: '/orders/7', status: 500 }] }) }, naked = { then: SAVE, typed: 'x', did: did({ naked: true, answers: [{ method: 'POST', path: '/orders/7', status: 404 }], said: ['Cannot POST /orders/7'] }) }, script = { then: SAVE, typed: 'x', did: did({ errors: ["Cannot read properties of null (reading 'id')"] }) };
  assert.deepEqual(rules(TABLE([round(CLOSE, [broke])])).D, ['broke']);
  assert.deepEqual(rules(TABLE(twice(CLOSE, naked))).D, ['naked']);
  assert.deepEqual(rules(TABLE(twice(CLOSE, script))).D, ['script']);
  assert.deepEqual(rules(TABLE(twice(CLOSE, script), { known: { ...known, [usualKey(SAVE)]: { ...known[usualKey(SAVE)], errors: script.did.errors } } })).D, []);
  assert.deepEqual(rules(TABLE(twice(CLOSE, { ...script, did: did({ errors: ['x is not a function'], said: ['This order is closed'] }) }))).D, [], 'she was told all the same');
});
test('what is over: an act that the page of today does not offer goes through on the old one: hard; not where it stands there under another word, or was the same act', () => {
  const s = { ...none, came: ['Zxyz'], any: true }, t = { then: ADD, typed: 'Zxyz', stored: true, offered: false, s, did: did({ said: ['Added'] }) };
  assert.deepEqual(rules(TABLE(twice(CLOSE, t))).D, ['past']);
  assert.deepEqual(rules(TABLE(twice(CLOSE, { ...t, akin: 'Add another note' }))).D, []);
  const both = rules(TABLE(twice(CLOSE, { then: CLOSE, stored: true, offered: false, s: { ...none, came: ['State: closed'], any: true }, did: did() })));
  assert.deepEqual([both.D, both.L], [[], ['twice']]);
  /* whoever took it first has it no more */
  assert.deepEqual(rules(TABLE(twice(CLOSE, { then: CLOSE, stored: true, offered: false, s: { ...none, came: ['With: ann'], went: ['State: closed'], any: true }, did: did() }))).D, ['past']);
});
test('the same button twice by two, and it takes itself back: hard; another button that does so may mean it', () => {
  const s = { ...none, went: ['State: closed'], came: ['State: open'], any: true }, t = { undone: 'State: open', undoneB: 'State: open', s, did: did() };
  assert.deepEqual(rules(TABLE(twice(PIN, { ...t, then: PIN }))).D, ['wiped']);
  const other = rules(TABLE(twice(CLOSE, { ...t, then: PIN })));
  assert.deepEqual([other.D, other.L], [[], ['undone']]);
  /* a form that is still offered may open it again by its nature */
  assert.deepEqual(rules(TABLE(twice(CLOSE, { ...t, then: SAVE, typed: 'x', stored: true }))).D, []);
});
test('refused without words, in words that say nothing, and what was typed is gone: weak, one line for a kind', () => {
  const no = { answers: [{ method: 'POST', path: '/orders/7', status: 409 }] };
  const { D, L, j } = rules(TABLE([round(CLOSE, [{ then: SAVE, typed: 'x', did: did(no) }, { then: ADD, typed: 'y', did: did(no) }, { then: PRICE, typed: '91', did: did({ ...no, said: ['Something went wrong. Please try again.'], keeps: false }) }])]));
  assert.deepEqual([D, L], [[], ['silent', 'why', 'retype']]);
  assert.match(j.look[0].says, /Add a note/);
  for (const [text, vague] of [['Error', true], ['שגיאה בנתונים', true], ['משהו השתבש אצלנו. נסו שוב', true], ['Error 409: conflict', true], ['This order is closed', false], ['ההזמנה כבר נסגרה', false], ['Not found', false]]) assert.equal(isVague(text), vague, text);
});
test('the page told her by itself after a moment: what was pressed before that is no hard line, and says so', () => {
  const t = { then: PRICE, typed: '91', stored: true, undone: 'Note', undoneB: 'Note', s: { ...none, fields: { '|field|note': ['new', 'old'] }, any: true }, did: did({ said: ['Saved'] }) };
  const { D, L, j } = rules(TABLE([round(SAVE, [t]), round(SAVE, [{ then: PRICE, itself: true, after: 3100 }], { i: 1, second: true, itself: 3100 })]));
  assert.deepEqual([D, L], [[], ['wiped']]);
  assert.match(j.look[0].says, /by itself/);
  assert.match(j.look[0].says, /3\.1|4/);
});
test('at the same moment: one thing, or two alike', () => {
  const m = (came, more = {}) => ({ act: CLOSE, record: '/orders/9', s: { ...none, came, any: true }, did: { ann: did(), ben: did() }, ...more });
  assert.deepEqual(rules(TABLE([], { moments: [m(['State: closed'])] })).L, []);
  assert.deepEqual(rules(TABLE([], { moments: [m(['Bill 11 of 90', 'Bill 12 of 90'])] , known: { [usualKey(CLOSE)]: { came: ['Bill # of #'], stores: true, said: [] } } })).L, ['twice']);
  assert.deepEqual(rules(TABLE([], { moments: [m([], { did: { ann: did(), ben: did({ answers: [{ method: 'POST', path: '/x', status: 500 }] }) } })] })).D, ['broke']);
});
test('at the same moment, and nothing of it stands although both were answered: weak; where it was refused, or never did anything, nothing', () => {
  const m = { act: PIN, record: '/orders/9', s: none, did: { ann: did(), ben: did() } }, no = did({ answers: [{ method: 'POST', path: '/x', status: 409 }] });
  const both = rules(TABLE([], { moments: [m] }));
  assert.deepEqual([both.D, both.L], [[], ['undone']]);
  assert.match(both.j.look[0].says, /at the same moment.*"Pin"/);
  assert.deepEqual(rules(TABLE([], { moments: [{ ...m, did: { ann: no, ben: no } }] })).L, []);
  assert.deepEqual(rules(TABLE([], { moments: [m], known: {} })).L, []);
});
test('what was tried is named by the keys of the controls, with the shape of the page', () => {
  const { j } = rules(TABLE([round(SAVE, [{ then: PRICE, typed: '91', stored: true, s: { ...none, any: true } }])]));
  assert.deepEqual(j.tried, [{ first: 'field|note', then: 'field|price', page: '/orders/#', came: 'both stand', with: ['send|save'] }]);
  assert.equal(typeof outcomeOf, 'function');
});
test('what the second one does with the same button comes first, and of the forms that add one is played and one that ends', () => {
  const page = [{ kind: 'act', words: 'Take' }, ...['Ask', 'Write', 'Finish'].flatMap((words, k) => [{ kind: 'field', words: `Text ${k}`, sentBy: 2 + k * 2, field: { tag: 'input', type: 'text', value: '' } }, { kind: 'send', words }])].map((c, i) => ({ i, page: '', place: '', ...c, key: `${c.kind}|${c.words.toLowerCase()}` }));
  const acts = actsOf(page), plan = planOf({ ben: acts, ann: acts, records: 4 });
  assert.deepEqual(plan.map((r) => told(r.first)), ['make Write', 'press Take', 'press Finish']);
  /* what most people press as it stands is the first of the two; filled, it is what the second one may do after that very button */
  assert.ok(plan.spare.some((r) => told(r.first) === 'make Finish'));
  const of = (w) => plan.find((r) => told(r.first) === w).thens.map(told);
  assert.deepEqual([of('press Finish').includes('make Finish'), of('make Write').includes('press Finish'), of('make Write').includes('make Finish')], [true, true, false], of('make Write').join(', '));
  assert.equal(told(plan[1].thens[0]), 'press Take');
});
test('few records: what ends one is kept for the acts that need it, and a list has acts of its own', () => {
  const acts = actsOf(ORDER()), of = (plan, first) => plan.find((r) => told(r.first) === first).thens.map(told);
  /* a form may end it as well as a button */
  const END = [{ kind: 'field', words: 'What was done', place: '', sentBy: 1, field: { tag: 'input', type: 'text', value: '' } }, { kind: 'send', words: 'Finish', place: '' }, { kind: 'act', words: 'Mark', place: '' }].map((c, i) => ({ i, page: '', ...c, key: `${c.kind}|${c.words.toLowerCase()}` }));
  assert.deepEqual(planOf({ ben: actsOf(END), ann: actsOf(END), records: 3 })[0].thens.map(told), ['press Mark']);
  const few = planOf({ ben: acts, ann: acts, most: 60, records: 3 });
  assert.deepEqual(of(few, 'save Name'), ['save Name', 'save Price', 'make Add a note', 'set Owner', 'press Mark']);
  assert.deepEqual([of(few, 'press Close order')[0], of(few, 'press Close order').at(-1)], ['press Close order', 'press Delete order']);
  assert.ok(of(planOf({ ben: acts, ann: acts, most: 60, records: 6 }), 'save Name').includes('press Close order'));
  /* a button of the first one uses the record up as it is: to choose, and then to take away what was chosen */
  assert.deepEqual(of(planOf({ ben: acts, ann: acts, most: 60, records: 4 }), 'press Mark').slice(-2), ['press Close order', 'press Delete order']);
  assert.ok(!of(planOf({ ben: acts, ann: acts, most: 60, records: 3 }), 'press Mark').includes('press Delete order'));
  assert.ok(of(planOf({ ben: acts, ann: acts, then: ['Close order'], records: 1 }), 'save Name').includes('press Close order'), 'who names it gets it');
  /* from the list: only after what the list does not show yet, and never by the first one */
  const row = { id: '@list follow', page: '@list', list: true, how: 'follow', key: 'link|main||*', words: 'the row', rank: 1 }, listed = planOf({ ben: acts, ann: [...acts, row], most: 80, records: 3 });
  assert.ok(of(listed, 'press Delete order').includes('follow the row') && !of(listed, 'make Add a note').includes('follow the row'));
});
test('what is refused also when nobody meets anybody says nothing of a meeting, and its words are not those of an act that went through', () => {
  const no = { answers: [{ method: 'POST', path: '/orders/7', status: 400 }], said: ['The price has to be between 1 and 250'] }, alone = { ...known, [usualKey(PRICE)]: { said: ['The price has to be between # and #'], stores: false, came: [] } };
  const { D, L, came } = rules(TABLE(twice(CLOSE, { then: PRICE, typed: '268', did: did(no) }), { known: alone }));
  assert.deepEqual([D, L, came], [[], [], ['refused, as it is without a meeting']]);
  assert.deepEqual(rules(TABLE(twice(CLOSE, { then: PRICE, typed: '268', did: did({ ...no, said: ['This order is closed'] }) }), { known: alone })).came, ['told']);
});
test('what the page says of its own speed tells nobody anything, and a history of the changes is not the value that stands', () => {
  const f = { ...none, came: ['Lamp new #7', 'changed the name from Lamp to Lamp new'], went: ['Lamp #7'], any: true };
  const t = { then: SAVE, typed: 'Lamp hers', stored: true, did: did({ said: ['144ms', '1.2 s'], held: 'Lamp' }), s: { ...none, came: ['Lamp hers #7', 'changed the name from Lamp new to Lamp hers'], went: ['Lamp new #7'], any: true } };
  assert.deepEqual(rules(TABLE([{ ...round(SAVE, [t]), typed: 'Lamp new', f }])).L, ['last']);
  /* the form had what the first one put, so she saw it */
  assert.deepEqual(rules(TABLE([{ ...round(SAVE, [{ ...t, did: did({ held: 'Lamp new' }) }]), typed: 'Lamp new', f }])).L, []);
  assert.deepEqual(rules(TABLE([{ ...round(SAVE, [{ ...t, did: did({ said: ['Somebody changed it in the meantime'], held: 'Lamp' }) }]), typed: 'Lamp new', f }])).L, []);
});
test('the same form by both, and it adds: two payments stand there, and none of them is the last one', () => {
  const PAY = { ...PRICE, id: 's pay', key: 'field|sum', words: 'Sum', form: 'send|pay', send: { key: 'send|pay', words: 'Pay' } }, paid = (sum, of) => ({ ...none, came: [`31.12 card ${sum}`, `Paid ${of}`], went: [`Paid ${of - sum}`], fields: { '|field|sum': [String(180 - of + sum), String(180 - of)] }, any: true });
  const t = { then: PAY, typed: '29', stored: true, s: paid(29, 54), did: did({ said: ['The payment was written down'] }) };
  const { D, L, came } = rules(TABLE([{ ...round(PAY, [t]), typed: '25', f: paid(25, 25) }], { known: { [usualKey(PAY)]: { said: ['The payment was written down'], stores: true, came: [] } } }));
  assert.deepEqual([D, L, came], [[], [], ['both stand']]);
  /* and what the page says after an act that was refused before, is not a word about the other one */
  assert.deepEqual(rules(TABLE([round(SAVE, [{ ...t, then: PAY }])], { known: { [usualKey(PAY)]: { said: ['Too much'], stores: false, came: [] } } })).came, ['both stand']);
});
test('an act whose fruit stands somewhere else was not refused: nothing of this record changed, and so it is without a meeting', () => {
  const AGAIN = { ...PIN, id: 'p again', key: 'act|again', words: 'Order again' }, known = { [usualKey(AGAIN)]: { said: ['Order 12 was sent'], stores: false, came: [] } };
  assert.deepEqual(rules(TABLE([round(CLOSE, [{ then: AGAIN, did: did({ said: ['Order 13 was sent'] }) }])], { known })).came, ['it leaves nothing on this record, with a meeting or without']);
});
test('both put the same value: nothing is lost', () => {
  assert.deepEqual(rules(TABLE(twice(SAVE, { then: SAVE, typed: 'new', stored: true, did: did({ said: ['Saved'] }) }))).came, ['both stand']);
});
test('which pairs are played once more: what would be hard, and what cannot be told for want of the words that a button always says', () => {
  const lost = { then: PRICE, typed: '91', stored: true, undone: 'Note', undoneB: 'Note', s: { ...none, fields: { '|field|note': ['new', 'old'] }, any: true }, did: did({ said: ['Saved'] }) }, fine = { then: ADD, typed: 'Zb', stored: true, s: { ...none, came: ['Zb'], any: true }, did: did({ said: ['Added'] }) };
  const ids = (t) => doubtful(t).map((x) => [x.first.id, x.then.id, !!x.alone]);
  assert.deepEqual(ids(TABLE([round(SAVE, [lost, fine])])), [['s note', 's price', false]]);
  assert.deepEqual(ids(TABLE([round(SAVE, [lost, fine])], { known: {} })), [['s note', 's price', true]]);
  assert.deepEqual(ids(TABLE(twice(SAVE, lost))), []);
  /* a button that says something while nothing changed, and nobody knows what it leaves when she is alone */
  assert.deepEqual(ids(TABLE([round(CLOSE, [{ then: PIN, did: did({ said: ['Pinned'] }) }], { stands: ['State: closed'] })], { known: {} })), [['p close', 'p pin', true]]);
});
test('the same button after the other one: it says what it always says, and what stands there is of the other: worth a look, once it is known what it leaves when she is alone', () => {
  const t = { then: CLOSE, offered: false, did: did({ said: ['Order 8 is closed'] }) }, stands = ['State: closed', 'With: ben'], at = (mine) => rules(TABLE([{ ...round(CLOSE, [t]), stands }], { mine: mine && { [usualKey(CLOSE)]: { came: mine } } }));
  assert.deepEqual(at(null).L, []);
  assert.deepEqual(at(['state: closed']).L, []);
  assert.deepEqual([at(['state: closed', 'with: ann']).D, at(['state: closed', 'with: ann']).L], [[], ['said']]);
  assert.match(at(['state: closed', 'with: ann']).j.look[0].says, /ann was told that it is done.*what stands there is of ben.*"Close order"/);
  assert.deepEqual(rules(TABLE([{ ...round(CLOSE, [{ ...t, did: did({ said: ['Ben closed it before you'] }) }]), stands }], { mine: { [usualKey(CLOSE)]: { came: ['with: ann'] } } })).L, []);
});
test('another button that says what it always says, and nothing of what it leaves stands there: hard; where that stands there already, it was so', () => {
  const t = { then: PIN, did: did({ said: ['Pinned to the top'] }) }, all = { ...known, [usualKey(PIN)]: { said: ['Pinned to the top'], stores: true, came: ['pinned', 'with: *'] } };
  const at = (stands, plays = 2) => rules(TABLE([round(CLOSE, [t], { stands }), round(CLOSE, [t], { stands, i: 1, second: true })].slice(0, plays), { known: all }));
  assert.deepEqual(at(['State: closed']).D, ['said']);
  assert.deepEqual([at(['State: closed'], 1).D, at(['State: closed'], 1).L], [[], ['said']]);
  assert.deepEqual([at(['State: closed', 'Pinned', 'With: *']).D, at(['State: closed', 'Pinned', 'With: *']).L], [[], []]);
  assert.deepEqual([at(['State: closed', 'Pinned']).D, at(['State: closed', 'Pinned']).L], [[], ['said']], 'a part of it stands there: a doubt');
});
test('from a list that is old: the row of what is gone leads to a plain word, or to nothing', () => {
  const ROW = { id: '@list follow', page: '@list', list: true, how: 'follow', key: 'link|main||*', words: 'the row', rank: 1 }, DEL = { ...CLOSE, id: 'p del', key: 'act|del', words: 'Delete' }, gone = { ...none, gone: true, any: true };
  const at = (more) => rules(TABLE([{ ...round(DEL, [{ then: ROW, did: did({ answers: [{ method: 'GET', path: '/orders/7', status: 404 }], ...more }) }]), f: gone }]));
  assert.deepEqual([at({ said: ['Ben deleted this order'] }).L, at({ said: [] }).L, at({ said: ['Not Found'], naked: true }).L], [[], ['silent'], ['naked']]);
  assert.deepEqual(rules(TABLE([round(CLOSE, [{ then: ROW, did: did({ said: [] }) }])])).L, [], 'it opens as it is now');
});
test('at the same moment one goes through and the other is refused: told in words is right, and without a word is worth a look', () => {
  const m = (said) => ({ act: CLOSE, record: '/orders/9', s: closed, did: { ann: did({ said: ['Order 9 is closed'] }), ben: did({ answers: [{ method: 'POST', path: '/x', status: 409 }], said }) } });
  const told = rules(TABLE([], { moments: [m(['Ann closed it a moment ago'])] })), silent = rules(TABLE([], { moments: [m([])] }));
  assert.deepEqual([told.D, told.L, told.came], [[], [], ['at the same moment: one thing, and the other one was told']]);
  assert.deepEqual([silent.D, silent.L], [[], ['silent']]);
  assert.match(silent.j.look[0].says, /at the same moment.*"Close order".*ben was refused without a word/);
});
test('at the same moment two that each add something of their own: both have to stand', () => {
  const m = { act: ADD, record: '/orders/9', typed: { ann: 'Zaaa', ben: 'Zbbb' }, s: { ...none, came: ['Zaaa'], any: true }, did: { ann: did({ said: ['Added'] }), ben: did({ said: ['Added'] }) } };
  const { D, L, j } = rules(TABLE([], { moments: [m] }));
  assert.deepEqual([D, L], [[], ['said']]);
  assert.match(j.look[0].says, /ben.*Zbbb/);
  const told = { ...m, did: { ann: did({ said: ['Added'] }), ben: did({ said: ['This order is closed'] }) } };
  assert.deepEqual([rules(TABLE([], { moments: [told] })).L, rules(TABLE([], { moments: [told] })).came], [[], ['at the same moment: one thing, and the other one was told']], 'whoever came second was told');
  assert.deepEqual(rules(TABLE([], { moments: [{ ...m, s: { ...none, came: ['Zaaa', 'Zbbb'], any: true } }] })).came, ['at the same moment: both stand']);
});

/* A rich page: a title that is changed in place, a note with a bar of writing buttons, menus, a lock, and buttons of the parent in its head */
const by = (words, more) => ({ kind: 'act', words, place: '', page: '', ...more }), long = { tag: 'textarea', type: 'textarea', value: '' };
const numbered = (list) => list.map((c, i) => ({ i, page: '', place: '', ...c, key: `${c.kind}|${c.words.toLowerCase()}` }));
const RICH = () => {
  const controls = numbered([by('Follow'), by('Like'), by('Edit'), by('People', { opens: true }), ...['Bold', 'Italic', 'Quote'].map((w) => by(w, { group: 4, writes: true })), { kind: 'field', words: 'Note', sentBy: 9, field: long }, { kind: 'send', words: 'Close' }, { kind: 'send', words: 'Comment', off: true }, by('Lock'), by('Delete')]);
  const title = numbered([{ kind: 'field', words: 'Title', sentBy: 2, field: { tag: 'input', type: 'text', value: 'Old lamp' } }, { kind: 'field', words: 'Price', sentBy: 2, field: { tag: 'input', type: 'number', value: '90' } }, { kind: 'send', words: 'Save' }, by('Cancel')]);
  const people = numbered([{ kind: 'field', words: 'Filter people', field: { tag: 'input', type: 'text', value: '' } }, { kind: 'choice', words: '*', many: 3, like: ['Dana', 'Omer', 'Noa'] }]);
  return { controls, opened: [{ by: { key: 'act|edit', words: 'Edit', page: '' }, controls: title }, { by: { key: 'act|people', words: 'People', page: '' }, controls: people }] };
};
const richActs = () => { const { controls, opened } = RICH(); return actsOf(controls, opened).map((a) => (['act|follow', 'act|like'].includes(a.key) ? { ...a, aside: true } : a)); };
const named = (a) => [a.how, a.open && `${a.open.words} >`, a.words, a.pick ? 'another' : '', a.early ? 'early' : ''].filter(Boolean).join(' ');
test('a rich page: a send button that sleeps until something is written is a form, what a button opens in place is one as well, and a menu gives a choice', () => {
  const list = richActs().map(named);
  assert.ok(list.includes('make Comment'), list.join(', '));
  assert.ok(list.includes('press Close') && !list.includes('make Close'), list.join(', '));
  assert.ok(list.includes('save Edit > Title') && list.includes('save Edit > Price'), list.join(', '));
  assert.deepEqual(list.filter((w) => /People/.test(w)), ['press People > one of them', 'press People > one of them another']);
  assert.ok(!list.includes('press Edit') && !list.includes('press People') && !list.some((w) => /Cancel|Filter/.test(w)), list.join(', '));
});
test('a rich page: the title first, then a choice, the note, close, lock and last delete; the bar that writes and what is of the parent wait in the line behind', () => {
  const acts = richActs(), plan = planOf({ ben: acts, ann: acts, most: 40, records: 8 });
  assert.deepEqual(plan.map((r) => named(r.first)), ['save Edit > Title', 'press People > one of them', 'make Comment', 'press Close', 'press Lock', 'press Delete']);
  assert.deepEqual(plan.spare.map((r) => named(r.first)), ['press Follow', 'press Like', 'press Bold', 'press Italic', 'press Quote']);
  const of = (words) => plan.find((r) => named(r.first) === words).thens.map(named);
  assert.deepEqual(of('save Edit > Title').slice(0, 3), ['save Edit > Title', 'save Edit > Price', 'save Edit > Price early'], 'the form that was open before is the heavier case');
  for (const w of ['make Comment', 'press Close']) assert.ok(of('save Edit > Title').includes(w), w);
  assert.ok(of('press Close').includes('press Delete'));
  assert.ok(!plan.some((r) => r.thens.some((a) => a.writes || a.aside)));
});
test('a page with little else: what is of the parent comes last, and is played', () => {
  const acts = actsOf(numbered([by('Follow'), by('Pin')])).map((a) => (a.words === 'Follow' ? { ...a, aside: true } : a));
  assert.deepEqual(planOf({ ben: acts, ann: acts }).map((r) => named(r.first)), ['press Pin', 'press Follow']);
});
test('a form that ends the record and asks for nothing is pressed as it is, and filled as well', () => {
  const page = (required) => actsOf(numbered([{ kind: 'field', words: 'Why', sentBy: 1, field: { ...long, ...(required ? { required: true } : {}) } }, { kind: 'send', words: 'Close' }])).map(named);
  assert.deepEqual(page(false), ['press Close', 'make Close']);
  assert.deepEqual(page(true), ['make Close']);
});
test('what shuts a person out of the product is done to somebody and not to the record: no act for two, also where a menu opened it', () => {
  const words = ['Block the user', 'Unblock user', 'Ban this member', 'Suspend the user', 'Report user', 'חסימת משתמש', 'לחסום את המשתמש', 'השעיית משתמש'];
  assert.deepEqual(actsOf(numbered([by('Pin'), ...words.map((w) => by(w))])).map(named), ['press Pin']);
  assert.deepEqual(actsOf(numbered([by('Pin')]), [{ by: { key: 'act|(dots)', words: '', page: '' }, controls: numbered([by('Block the user'), by('Star')]) }]).map(named), ['press  > Star', 'press Pin']);
  assert.deepEqual(actsOf(numbered([by('Block'), by('Block the customer'), by('Report'), by('דיווח')])).length, 4, 'a job that is blocked, and a record that is a customer, are of the record');
});
test('what is opened first is said in the words of the act', () => {
  const acts = richActs(), of = (w) => acts.find((a) => named(a) === w);
  assert.equal(actInWords(of('save Edit > Title'), 'Lamp'), 'open "Edit", put "Lamp" into "Title" and press "Save"');
  assert.equal(actInWords({ ...of('save Edit > Title'), early: true }, 'Lamp'), 'with "Edit" open from before, put "Lamp" into "Title" and press "Save"');
  assert.equal(actInWords(of('press People > one of them'), 'Dana'), 'choose "Dana" in "People"');
});

/* The queue while it is played: what is missing, or does nothing, gives its place to the next in the line */
const lined = () => { const acts = richActs(), plan = planOf({ ben: acts, ann: acts, most: 40, records: 8 }); return { plan: [...plan], spare: plan.spare, queue: plan.flatMap(inPieces), not: [], records: [{ asked: '/a' }, { asked: '/b' }, { asked: '/c' }, { asked: '/d' }], acts }; };
const firstsIn = (t) => [...new Set(t.queue.map((x) => named(x.first)))];
test('an act that is not found on three records running is given up as a fault of ours, and the records stay for the rest', () => {
  const t = lined(), note = t.plan.find((r) => named(r.first) === 'make Comment').first;
  assert.deepEqual([notFound(t, note), notFound(t, note)], [false, false]);
  wasFound(t, note);
  assert.deepEqual([notFound(t, note), notFound(t, note), notFound(t, note)], [false, false, true], 'three running');
  assert.ok(!firstsIn(t).includes('make Comment') && !t.queue.some((x) => x.thens.some((a) => a.id === note.id)), firstsIn(t).join(', '));
  assert.match(t.not.at(-1).says, /press "Comment": not found on three records running.*fault of meet/);
  assert.ok(t.records.every((r) => !r.used));
});
test('a first act that changed nothing gives its place to the next in the line, before what ends the record; and nobody tries the others of its row', () => {
  const acts = actsOf(numbered([by('Pin'), ...['Bold', 'Italic', 'Quote'].map((w) => by(w, { group: 1 })), by('Star'), by('Flag'), by('Mark'), by('Delete')])), plan = planOf({ ben: acts, ann: acts, records: 8 });
  const t = { plan: [...plan], spare: plan.spare, queue: plan.flatMap(inPieces), not: [], records: [] }, bold = plan.find((r) => named(r.first) === 'press Bold')?.first;
  assert.ok(bold && plan.spare.some((r) => named(r.first) === 'press Star'), plan.map((r) => named(r.first)).join(', '));
  passOver(t, bold, { nothing: true });
  assert.ok(!firstsIn(t).some((w) => /Bold|Italic|Quote/.test(w)), firstsIn(t).join(', '));
  assert.ok(!t.queue.some((x) => x.thens.some((a) => /Bold|Italic|Quote/.test(a.words))));
  assert.deepEqual(firstsIn(t), ['press Pin', 'press Star', 'press Delete']);
});
test('what waits in the line only because it is of the parent is not taken where enough else was played', () => {
  const t = lined();
  passOver(t, t.plan.find((r) => named(r.first) === 'press Lock').first, { nothing: true });
  assert.ok(!firstsIn(t).some((w) => /Follow|Bold/.test(w)), firstsIn(t).join(', '));
});
test('a button that sent nothing and showed a form: the form is played in its place', () => {
  const acts = actsOf(numbered([by('Answer'), by('Delete')])), plan = planOf({ ben: acts, ann: acts, records: 8 }), t = { plan: [...plan], spare: plan.spare, queue: plan.flatMap(inPieces), not: [], records: Array.from({ length: 8 }, (_, i) => ({ asked: `/${i}` })) };
  passOver(t, plan[0].first, { nothing: true, opened: numbered([{ kind: 'field', words: 'Text', sentBy: 1, field: long }, { kind: 'send', words: 'Send' }, by('Cancel')]) });
  assert.deepEqual(firstsIn(t), ['make Answer > Send', 'press Delete']);
  assert.ok(t.queue[0].thens.some((a) => named(a) === 'make Answer > Send') && t.queue[0].thens.some((a) => named(a) === 'press Delete'), t.queue[0].thens.map(named).join(', '));
});

test('a form that was open before and puts the old value back: a hard line, whose steps say when it was opened', () => {
  const acts = richActs(), of = (w) => acts.find((a) => named(a) === w), title = of('save Edit > Title'), price = { ...of('save Edit > Price'), early: true, id: 'early' };
  const f = { ...none, any: true, fields: { '|field|title': ['Old lamp', 'Lamp Zaaa'] }, went: ['Old lamp'], came: ['Lamp Zaaa'] }, back = { ...none, any: true, fields: { '|field|title': ['Lamp Zaaa', 'Old lamp'] } };
  const round = (i) => ({ i, first: title, typed: 'Lamp Zaaa', record: '/things/1', f, thens: [{ then: price, typed: '91', after: 900, offered: true, s: back, stored: true, undone: 'title', undoneB: 'title', there: true, did: did({ said: [] }) }] });
  const { D, j } = rules(TABLE([round(0), round(1)]));
  assert.deepEqual(D, ['wiped']);
  assert.match(j.differs[0].steps[0], /ann opens \/things\/1, presses "Edit" and leaves it open/);
  assert.match(j.differs[0].steps[1], /ben opens \/things\/1, presses "Edit" and puts "Lamp Zaaa" into "Title"/);
  assert.match(j.differs[0].steps[2], /ann, on the page as it stands there, puts "91" into "Price"/);
});
test('two different choices of one menu: both stand, or the one gave way to the other without a word, which is weak', () => {
  const acts = richActs(), one = acts.find((a) => a.item && !a.pick), two = acts.find((a) => a.item && a.pick);
  const round = (went) => ({ i: 0, first: one, typed: 'Dana', record: '/things/1', f: { ...none, any: true, came: ['Dana'] }, thens: [{ then: two, typed: 'Omer', after: 900, offered: true, s: { ...none, any: true, came: ['Omer'], went }, stored: true, there: true, did: did({ said: [] }) }] });
  assert.deepEqual([rules(TABLE([round([])])).L, rules(TABLE([round([])])).came], [[], ['both stand']]);
  assert.deepEqual([rules(TABLE([round(['Dana'])])).D, rules(TABLE([round(['Dana'])])).L], [[], ['last']]);
});
test('the second choice stands beside the first in one longer line: both stand', () => {
  const acts = richActs(), one = acts.find((a) => a.item && !a.pick), two = acts.find((a) => a.item && a.pick);
  const round = { i: 0, first: one, typed: 'Dana', record: '/things/1', f: { ...none, any: true, came: ['Dana'] }, thens: [{ then: two, typed: 'Omer', after: 900, offered: true, s: { ...none, any: true, came: ['Dana, Omer'], went: ['Dana'] }, stored: true, there: true, did: did({ said: [] }) }] };
  assert.deepEqual([rules(TABLE([round])).L, rules(TABLE([round])).came], [[], ['both stand']]);
});
test('a form that was opened after the change and showed it: she wrote over what she saw, and nobody lost anything unseen', () => {
  const title = richActs().find((a) => named(a) === 'save Edit > Title'), f = { ...none, any: true, went: ['Lamp'], came: ['Lamp Zaaa'] };
  const round = (held) => ({ i: 0, first: title, typed: 'Lamp Zaaa', record: '/things/1', f, thens: [{ then: title, typed: 'Lamp Zbbb', after: 900, offered: true, s: { ...none, any: true, went: ['Lamp Zaaa'], came: ['Lamp Zbbb'] }, stored: true, there: true, did: did({ said: [], held }) }] });
  assert.deepEqual([rules(TABLE([round('Lamp Zaaa')])).L, rules(TABLE([round('Lamp Zaaa')])).came], [[], ['the form showed what the other one put']]);
  assert.deepEqual(rules(TABLE([round('Lamp')])).L, ['last']);
});
test('where there is room for few, the note after the closing and the form that was open before stay, and what ends the record after a small change goes', () => {
  const acts = richActs(), plan = planOf({ ben: acts, ann: acts, most: 30, records: 8 }), of = (w) => plan.find((r) => named(r.first) === w).thens.map(named);
  assert.ok(plan.reduce((n, r) => n + r.thens.length, 0) <= 30);
  for (const w of ['save Edit > Title', 'save Edit > Price early', 'make Comment', 'press Close', 'press Delete']) assert.ok(of('save Edit > Title').includes(w), `${w}: ${of('save Edit > Title').join(', ')}`);
  for (const w of ['press Close', 'make Comment', 'save Edit > Title', 'press Delete']) assert.ok(of('press Close').includes(w), `${w}: ${of('press Close').join(', ')}`);
  assert.ok(of('press Lock').includes('make Comment'), of('press Lock').join(', '));
});
test('a field that was asked for in a form that a button opens is played both ways: opened after the change, and open before it', () => {
  const acts = richActs();
  assert.deepEqual(planOf({ ben: acts, ann: acts, does: ['Title'], then: ['Price'] }).map((r) => r.thens.map(named)), [['save Edit > Price', 'save Edit > Price early']]);
  assert.deepEqual(planOf({ ben: acts, ann: acts, does: ['Close'], then: ['Price'] }).map((r) => r.thens.map(named)), [['save Edit > Price']]);
});
test('another day is the same day of another week, because many places are closed on the day after', () => {
  const day = (n, more = {}) => valueFor({ words: 'Day', field: { tag: 'input', type: 'date', value: '2027-01-06', ...more } }, n), days = [1, 2, 3, 13, 40].map((n) => day(n));
  for (const d of days) { assert.equal(new Date(`${d}T12:00:00Z`).getUTCDay(), 3, d); assert.ok(d > '2027-01-06' && d < '2027-05-01', d); }
  assert.equal(new Set(days.slice(0, 3)).size, 3);
  assert.ok(day(2, { max: '2027-01-07' }) < '2027-01-06');
});
test('of two forms that are changed in place, the one whose button saves comes before one that nobody knows', () => {
  const field = (words, sentBy) => ({ kind: 'field', words, sentBy, field: { tag: 'input', type: 'text', value: 'x' } }), acts = actsOf(numbered([field('Sum', 1), { kind: 'send', words: 'Pay' }, field('Name', 3), { kind: 'send', words: 'Save' }]));
  assert.deepEqual(planOf({ ben: acts, ann: acts }).map((r) => named(r.first)), ['save Name', 'save Sum']);
});
test('a field whose values the product did not take from the first one: another field of the same form is changed in its place', () => {
  const t = lined(), title = t.plan.find((r) => named(r.first) === 'save Edit > Title').first;
  passOver(t, title, { refused: true });
  assert.equal(firstsIn(t)[0], 'save Edit > Price', firstsIn(t).join(', '));
  const thens = t.queue.filter((x) => named(x.first) === 'save Edit > Price').flatMap((x) => x.thens.map(named));
  assert.ok(thens.includes('save Edit > Title') && thens.includes('save Edit > Title early'), thens.join(', '));
  passOver(t, t.queue[0].first, { refused: true });
  assert.ok(!firstsIn(t).some((w) => /Edit/.test(w)), 'once');
});
