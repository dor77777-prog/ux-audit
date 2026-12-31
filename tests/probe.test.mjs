// How the hands judge a form that was sent with one other value at a time: what is tried, what came of it, and which lines are hard. No browser here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { digest, judge, kindOf, mayStandOnce, modeOf, outcomeOf, sameAs, tagged, toTry, whereSeen } from '../skills/ux-audit/scripts/lib/person/probe.mjs';

const field = (key, kind, more = {}) => ({ key, kind, label: key, value: 'x', ...more });
const NAME = field('Name', 'text', { value: 'Dana Example', required: true }), PRICE = field('Price', 'number', { value: '120' });
const names = (steps, key) => steps.filter((s) => s.key === key).map((s) => s.name);
/* a step as it comes from the browser: a form that changes a record, sent and opened again */
const step = (name, more = {}) => ({ key: 'Price', name, typed: '7', held: '7', before: '120', stands: '7', answers: [{ method: 'POST', path: '/items/#', status: 303 }], landed: '/items', form: false, said: [], emptied: [], ...more });
const BASE = { answers: [{ method: 'POST', path: '/items/#', status: 303 }], landed: '/items', form: false, said: ['Saved'], stands: '120', held: '120', before: '120' };
const REFUSED = { stands: '120', answers: [{ method: 'POST', path: '/items/#', status: 422 }], landed: '/items/#', form: true };
const run = (steps, more = {}) => judge({ mode: 'changes', base: BASE, fields: [NAME, PRICE], steps, ...more });
const kinds = (said) => said.differs.map((d) => d.rule);

test('what is tried goes by the kind of the field and by what it says of itself', () => {
  const steps = toTry([NAME, PRICE, field('Code', 'text', { value: 'AB', maxlength: 10 }), field('Count', 'number', { value: '5', min: '1', max: '20' })], { most: 200 });
  for (const n of ['nothing', 'only spaces', '300 letters', 'signs of code', 'another alphabet', 'spaces around']) assert.ok(names(steps, 'Name').includes(n), `${n}: ${names(steps, 'Name')}`);
  for (const n of ['nothing', 'zero', 'below zero', 'a part', 'a comma', 'letters', 'a very large one']) assert.ok(names(steps, 'Price').includes(n), n);
  assert.deepEqual(names(steps, 'Code').filter((n) => /most/.test(n)), ['the most, 10', 'one more than the most, 11']);
  assert.deepEqual(steps.filter((s) => s.key === 'Count' && /most|least/.test(s.name)).map((s) => s.typed), ['20', '21', '0']);
});

test('the most telling comes first, a turn to each field; a limit and the names of fields are kept', () => {
  const steps = toTry([NAME, PRICE], { most: 4 });
  assert.equal(steps.length, 4);
  assert.deepEqual(steps.map((s) => s.key), ['Name', 'Price', 'Name', 'Price']);
  assert.ok(toTry([NAME, PRICE], { most: 40, only: ['price'] }).every((s) => s.key === 'Price'));
  assert.throws(() => toTry([NAME, PRICE], { most: 40, only: ['colour'] }), /colour.*Name.*Price/s);
});

test('a password, a file and what is closed are never tried; an empty field is not emptied', () => {
  assert.deepEqual(toTry([field('Password', 'secret'), field('Paper', 'file'), field('Number', 'text', { off: true })], { most: 40 }), []);
  assert.ok(!names(toTry([field('Note', 'text', { value: '' })], { most: 40 }), 'Note').includes('nothing'));
});

test('dates: long past, far ahead, an end before its beginning; a list gives its other choices; a box is ticked the other way', () => {
  const from = field('From', 'date', { value: '2026-05-10' }), to = field('To', 'date', { value: '2026-05-20' });
  const steps = toTry([from, to, field('State', 'choice', { value: 'a', options: [{ value: '', text: 'Choose' }, { value: 'a', text: 'Open' }, { value: 'b', text: 'Closed' }] }), field('Active', 'tick', { value: 'yes' })], { most: 200 });
  assert.equal(steps.find((s) => s.key === 'To' && s.name === 'an end before its beginning').typed, '2026-05-09');
  assert.equal(steps.find((s) => s.key === 'From' && s.name === 'a beginning after its end').typed, '2026-05-21');
  assert.ok(names(steps, 'From').includes('long past') && names(steps, 'From').includes('far ahead'));
  assert.deepEqual(names(steps, 'State'), ['nothing', 'another choice: Closed']);
  assert.deepEqual(steps.filter((s) => s.key === 'Active').map((s) => s.typed), ['no']);
});

test('the same value in another writing is the same; spaces at the ends are told apart from another value', () => {
  assert.equal(sameAs('number', '1,500', '1500'), 'same');
  assert.equal(sameAs('number', '12.5', '12.50'), 'same');
  assert.equal(sameAs('number', '1,500', '1'), 'other');
  assert.equal(sameAs('number', '12.5', '12'), 'other');
  assert.equal(sameAs('text', '  Dana ', 'Dana'), 'spaces');
  assert.equal(sameAs('text', 'a\r\nb', 'a\nb'), 'same');
  assert.equal(sameAs('mail', 'Dana@example.com', 'dana@example.com'), 'look');
  assert.equal(sameAs('phone', '050-0000123', '0500000123'), 'look');
  assert.equal(sameAs('text', '<b>x</b>', '&lt;b&gt;x&lt;/b&gt;'), 'other');
  assert.equal(sameAs('text', 'xxxxxxxx', 'xxxx'), 'cut');
  assert.equal(sameAs('text', 'x', ''), 'other');
});

test('taken and stored, refused in words, broken: told apart by the server, the words and what stands there', () => {
  assert.equal(outcomeOf(step('a part'), BASE, 'changes'), 'taken');
  assert.equal(outcomeOf(step('a part', { ...REFUSED, said: [{ text: 'Price is wrong' }] }), BASE, 'changes'), 'refused');
  assert.equal(outcomeOf(step('a part', { ...REFUSED, answers: [{ method: 'POST', path: '/items/#', status: 500 }] }), BASE, 'changes'), 'broke');
  /* a 200 with the form drawn again and words that were not said at first is a refusal too */
  assert.equal(outcomeOf(step('a part', { ...REFUSED, answers: [{ method: 'POST', path: '/items/#', status: 200 }], said: [{ text: 'Price is wrong' }] }), BASE, 'changes'), 'refused');
  /* the page itself stopped it: nothing went out, though it went out at first */
  assert.equal(outcomeOf(step('a part', { ...REFUSED, answers: [] }), BASE, 'changes'), 'refused');
  assert.equal(outcomeOf(step('a part', { ...REFUSED, answers: [], bubble: 'Fill this in' }), BASE, 'changes'), 'browser');
});

test('a form that is right gives no line that differs', () => {
  const said = run([
    step('a part', { typed: '12.5', held: '12.5', stands: '12.50' }), step('below zero', { typed: '-1', held: '-1', ...REFUSED, said: [{ text: 'Price must be above zero', near: true }] }),
    step('letters', { typed: 'abc', held: '', notHeld: true, ...REFUSED, said: [{ text: 'Price is missing', near: true }] }),
    { ...step('only spaces'), key: 'Name', typed: '   ', held: '   ', before: 'Dana Example', ...REFUSED, stands: 'Dana Example', said: [{ text: 'Name is missing', near: true }] },
  ]);
  assert.deepEqual([said.differs, said.look], [[], []]);
});

test('hard: the server broke', () => {
  assert.deepEqual(kinds(run([step('letters', { ...REFUSED, answers: [{ method: 'POST', path: '/items/#', status: 500 }], said: [{ text: 'Internal error' }] })])), ['broke']);
});

test('hard: taken, and another value stands there', () => {
  const said = run([step('a comma', { typed: '1,500', held: '1,500', stands: '1' })]);
  assert.deepEqual(kinds(said), ['another']);
  assert.match(said.differs[0].says, /1,500.*"1"/s);
  assert.equal(run([step('spaces around', { key: 'Name', typed: ' a ', held: ' a ', before: 'x', stands: 'a' })]).differs.length, 0);
});

test('hard: it was said to be taken and the old value stands there, only where this field was seen to keep another one', () => {
  const lost = step('below zero', { typed: '-1', held: '-1', stands: '120', said: ['Saved'].map((text) => ({ text })) });
  assert.equal(run([lost]).differs.length, 0, 'nobody saw this field keep anything');
  assert.equal(run([lost]).look.length, 1);
  assert.deepEqual(kinds(run([step('a part', { held: '12.5', stands: '12.5' }), lost])), ['another']);
});

test('hard: a field that says it is required was taken empty; an ordinary one is not', () => {
  const empty = (key) => step('nothing', { key, typed: '', held: '', before: 'x', stands: '' });
  assert.deepEqual(kinds(run([empty('Name')])), ['required']);
  assert.deepEqual(kinds(run([empty('Price')])), []);
});

test('hard: refused, and nothing new is said anywhere; a field that was only marked, or a button that went dead, is weak', () => {
  assert.deepEqual(kinds(run([step('zero', REFUSED)])), ['silent']);
  for (const more of [{ marked: true }, { dead: true, answers: [] }]) {
    const said = run([step('zero', { ...REFUSED, ...more })]);
    assert.deepEqual([said.differs.length, said.look.length], [0, 1], JSON.stringify(more));
  }
});

test('hard: a refusal that emptied other fields; a form that was taken and stands empty again is none', () => {
  assert.deepEqual(kinds(run([step('zero', { ...REFUSED, said: [{ text: 'Price must be above zero' }], emptied: ['Name'] })])), ['wiped']);
  assert.deepEqual(kinds(run([step('a part', { emptied: ['Name'] })])), []);
});

test('weak: zero, below zero and an end before its beginning were taken; a refusal that names no field; the browser alone refused', () => {
  const look = (...steps) => { const said = run(steps); assert.deepEqual(said.differs, []); return said.look.map((l) => l.rule); };
  assert.deepEqual(look(step('zero', { held: '0', stands: '0' })), ['low']);
  assert.deepEqual(look(step('below zero', { held: '-1', stands: '-1' })), ['low']);
  assert.deepEqual(look(step('an end before its beginning', { held: '2026-05-09', stands: '2026-05-09' })), ['order']);
  assert.deepEqual(look(step('zero', { ...REFUSED, said: [{ text: 'Something is wrong' }] })), ['nameless']);
  assert.deepEqual(look(step('zero', { ...REFUSED, said: [{ text: 'Something is wrong', near: true }] })), []);
  /* one line for all that the browser refused */
  assert.deepEqual(look(step('zero', { ...REFUSED, answers: [], bubble: 'x' }), step('below zero', { ...REFUSED, answers: [], bubble: 'y' })), ['browser']);
});

test('signs that do not agree are weak: refused in words and stored all the same', () => {
  const said = run([step('zero', { ...REFUSED, stands: '7', said: [{ text: 'Price is wrong' }] })]);
  assert.deepEqual([said.differs.length, said.look.map((l) => l.rule)], [0, ['both']]);
});

const MAKES = { answers: [{ method: 'POST', path: '/items', status: 303 }], landed: '/items', form: false, said: [], made: true };
const made = (name, more = {}) => ({ key: 'Price', name, typed: '7', held: '7', made: true, stands: '7', by: 'row', answers: MAKES.answers, landed: '/items', form: false, said: [], emptied: [], ...more });
const runMade = (steps, more = {}) => judge({ mode: 'makes', base: MAKES, fields: [NAME, PRICE], steps, ...more });

test('a form that makes records: another value in the row is hard where it is another number, and weak where it may only be shown so', () => {
  assert.deepEqual(kinds(runMade([made('a comma', { typed: '1,500', held: '1,500', stands: '1' })])), ['another']);
  const weak = runMade([made('a part', { typed: '12.5', held: '12.5', stands: '13' }), made('300 letters', { key: 'Name', held: 'x'.repeat(300), stands: 'x'.repeat(40) })]);
  assert.deepEqual([weak.differs, weak.look.map((l) => l.rule)], [[], ['shown', 'shown']]);
  assert.deepEqual(kinds(runMade([made('300 letters', { key: 'Name', by: 'form', held: 'x'.repeat(300), stands: 'x'.repeat(40) })])), ['another'], 'the form of the record itself shows the whole of it');
  assert.deepEqual(runMade([made('a part', { stands: undefined })]).differs, [], 'what was not seen is not judged');
});

test('a form that makes records: gone the same way as the first and no row of it is weak, and so is a refusal because of what was made before', () => {
  const lost = runMade([made('zero', { made: false, stands: undefined })]);
  assert.deepEqual([lost.differs.length, lost.look.map((l) => l.rule)], [0, ['unseen']]);
  const taken = { made: false, stands: undefined, form: true, landed: '/items', answers: [{ method: 'POST', path: '/items', status: 409 }], said: [{ text: 'This hour is taken' }], emptied: ['Name'] };
  const said = runMade([made('zero', taken)], { twice: ['This hour is taken'] });
  assert.deepEqual([kinds(said), said.look], [['wiped'], []], 'nothing is known of the value; what the refusal emptied is a fault all the same');
  assert.equal(said.rows[0].came, 'not known');
});

test('each row says what was sent and what came of it, each line has its number, its steps, both sides and its picture', () => {
  const said = run([step('a comma', { typed: '1,500', held: '1,500', stands: '1', shot: 'a.png', checked: 'b.png' })]);
  assert.match(said.rows[0].came, /taken/);
  const [d] = said.differs;
  assert.deepEqual([d.n, d.shot, d.sent, d.stands], ['D1', 'b.png', '1,500', '1']);
  assert.ok(d.steps.length >= 3 && d.steps.some((s) => s.includes('1,500')), d.steps.join('\n'));
});

test('a mark that makes a record known again: letters of its own alphabet, another for each step and each probe', () => {
  const fields = [NAME, field('Mail', 'mail', { value: 'dana@example.com' }), field('Phone', 'phone', { value: '050-0000123' }), PRICE];
  const one = tagged(fields, 1, 3), two = tagged(fields, 1, 4), other = tagged(fields, 2, 3);
  assert.match(one.values.Name, /^Dana Example [A-Z][a-z]+$/);
  assert.match(one.values.Mail, /^dana\+?[\w.-]*@example\.com$/);
  assert.match(one.values.Phone, /^050-0000\d{3}$/);
  assert.equal(new Set([one, two, other].map((t) => t.values.Name)).size, 3);
  assert.equal(new Set([one, two].map((t) => t.values.Phone)).size, 2);
  assert.equal(one.values.Price, undefined);
  assert.ok(one.marks.includes(one.values.Mail));
  assert.match(tagged([field('שם', 'text', { value: 'דנה לדוגמה' })], 1, 1).values['שם'], /^דנה לדוגמה [א-ת]+$/);
});

test('the name is the surest mark and stands first; a phone of the samples may be somebody else\'s already, and is told as no sure one', () => {
  const fields = [NAME, field('Mail', 'mail', { value: 'dana@example.com' }), field('Phone', 'phone', { value: '050-0000123' })], tag = tagged(fields, 1, 3);
  assert.ok(tag.values.Name.endsWith(tag.marks[0]));
  assert.deepEqual(tag.unsure, [tag.values.Phone]);
  assert.ok(Number(tag.values.Phone.slice(-3)) > 500, 'far from the first numbers, which samples begin with');
});

test('a form that is empty when it is opened anew makes a record; one that holds what was there changes one', () => {
  const filled = [NAME, PRICE];
  assert.equal(modeOf([{ ...NAME, value: '' }, { ...PRICE, value: '1' }], filled), 'makes');
  assert.equal(modeOf([NAME, PRICE], filled), 'changes');
  assert.equal(modeOf([{ ...PRICE, value: '90' }], [PRICE]), 'changes');
});

/* what the browser gives back of one step */
const raw = (more = {}) => ({ opened: { fields: [{ key: 'Name', value: 'Dana Example' }, { key: 'Price', value: '120' }] }, held: '-1', sent: { Name: 'Dana Example', Price: '-1' }, answers: [{ method: 'POST', url: 'http://x/items/7', status: 422 }], landed: 'http://x/items/7', form: true, before: [{ text: 'Price' }, { text: 'Total 5' }], lines: [{ text: 'Price' }, { text: 'Total 5' }], came: [], asked: [], after: { Name: 'Dana Example', Price: '-1' }, stands: { Name: 'Dana Example', Price: '120' }, ...more });
const ask = { key: 'Price', fields: [NAME, PRICE], mode: 'changes' };

test('what is new on a page: not a number that moved, not the words of the label before it, but whatever came for a moment or in a window', () => {
  const saidOf = (more) => digest(raw(more), ask).said.map((s) => s.text);
  assert.deepEqual(saidOf({}), []);
  assert.deepEqual(saidOf({ lines: [{ text: 'Price Not below zero', near: true }, { text: 'Total 7' }] }), ['Not below zero']);
  assert.deepEqual(saidOf({ came: ['It did not go through'] }), ['It did not go through']);
  assert.deepEqual(saidOf({ asked: [{ kind: 'alert', text: 'Not below zero' }] }), ['Not below zero']);
});

test('a form that does not open any more after it was sent is broken; a field that a refusal emptied is told, one that was empty is not', () => {
  assert.equal(outcomeOf(digest(raw({ again: { gone: true, status: 500 }, stands: undefined }), ask), BASE, 'changes', 'number'), 'broke');
  assert.deepEqual(digest(raw({ after: { Name: '', Price: '-1' } }), ask).emptied, ['Name']);
  assert.deepEqual(digest(raw({ after: { Name: '', Price: '-1' }, sent: { Name: '', Price: '-1' } }), ask).emptied, []);
});

test('where a field is read in a row: only a cell that held its value in both of the first two records, and no other cell of the row did', () => {
  const made = (name, price, id) => ({ sent: { Name: name, Price: price }, made: { fields: [], row: { cells: [id, name, `$${price}.00`, '1'] } } });
  const where = whereSeen([NAME, PRICE], made('Dana A', '120', '1'), made('Dana B', '120', '2'));
  assert.deepEqual([where.Name.n, where.Price.n], [1, 2]);
  assert.equal(whereSeen([{ ...PRICE }], made('Dana A', '1', '1'), made('Dana B', '1', '1')).Price, undefined);
});

test('a form that leads to the page of what it made: its fields are read there, and the same form that only stayed open with what was typed in it says nothing', () => {
  const NOTE = field('Note', 'text', { name: 'note' });
  const raw = (n, landed, value = 'call back') => ({ sent: { Note: 'call back' }, held: 'call back', form: true, landed, opened: { address: 'http://x/calls/new', fields: [{ key: 'Note', value: '' }] }, lines: [], before: [], answers: [{ method: 'POST', url: 'http://x/calls/new', status: 303 }], made: { title: n > 0, fields: [{ name: 'note', value }] } });
  assert.deepEqual(whereSeen([NOTE], raw(1, 'http://x/calls/1'), raw(2, 'http://x/calls/2')).Note, { in: 'fields', name: 'note' });
  assert.equal(whereSeen([NOTE], raw(1, 'http://x/calls/new'), raw(2, 'http://x/calls/new')).Note, undefined);
  const way = { key: 'Note', fields: [NOTE], mode: 'makes', marks: ['Zcbf'], where: { Note: { in: 'fields', name: 'note' } }, base: { made: true, landed: '/calls/#' } };
  assert.equal(digest(raw(3, 'http://x/calls/3', 'call'), way).stands, 'call');
  /* a refusal that is drawn at another address holds what was typed too: nothing was made there */
  const refused = digest({ ...raw(0, 'http://x/calls', 'Zcbf call back'), answers: [{ method: 'POST', url: 'http://x/calls', status: 422 }] }, way);
  assert.deepEqual([refused.made, refused.stands], [false, undefined]);
});

test('a place that always shows the first value says nothing of a record that was made: weak, until it was seen to hold another one', () => {
  const KIND = field('Kind', 'choice', { value: '1', options: [{ value: '1', text: 'Red' }, { value: '2', text: 'Blue' }, { value: '3', text: 'Green' }] });
  const made = (held, stands) => step(`another choice: ${held}`, { key: 'Kind', typed: held, held, before: '1', stands, by: 'form', made: true });
  const both = (...steps) => judge({ mode: 'makes', base: { ...BASE, made: true }, fields: [KIND], steps });
  const one = both(made('2', '1'), made('3', '1'));
  assert.deepEqual([kinds(one), one.look.map((l) => l.rule)], [[], ['shown']]);
  assert.deepEqual(kinds(both(made('2', '2'), made('3', '1'))), ['another']);
  assert.deepEqual(kinds(both(made('2', '3'))), ['another'], 'neither the first one nor the one that was sent');
});

test('what stands only once: a day is moved before an hour, because a day has only so many hours', () => {
  const all = [field('Day', 'date', { value: '2027-01-12' }), field('Hour', 'time', { value: '10:00' })];
  assert.deepEqual(mayStandOnce(all, [{ text: 'This hour is taken (11:00)' }]).map((f) => f.key), ['Day', 'Hour']);
  assert.deepEqual(mayStandOnce([NAME, ...all], [{ text: 'This name is taken' }]).map((f) => f.key), ['Name', 'Day', 'Hour']);
});

test('where each has a day of its own, a refusal that comes back for several fields may be because of the day: nothing is known of the value, but what it emptied is', () => {
  const no = (key, text, more = {}) => step('nothing', { ...REFUSED, key, typed: '', held: '', said: [{ text }], made: false, ...more });
  const of = (once) => judge({ mode: 'makes', base: { ...BASE, made: true }, fields: [NAME, PRICE], once, steps: [no('Name', 'The clinic is closed on 12.1'), no('Price', 'The clinic is closed on 19.1', { emptied: ['Name'] }), no('Name', 'Write a name')] });
  assert.deepEqual(of(['Day']).rows.map((r) => r.came), ['not known', 'not known', 'refused']);
  assert.deepEqual([kinds(of(['Day'])), of(['Day']).look], [['wiped'], []]);
  assert.deepEqual(of(undefined).rows.map((r) => r.came), ['refused', 'refused', 'refused']);
});

test('a refusal that names what was chosen speaks of the field; an address that is new each time is no word', () => {
  const WHO = field('With', 'choice', { value: '1', options: [{ value: '1', text: 'Dana Example' }, { value: '2', text: 'Omer Sample' }] });
  const said = (more) => judge({ mode: 'changes', base: { ...BASE, said: ['http://x/a/1290-24aacf34'] }, fields: [WHO], steps: [step('another choice: Omer Sample', { key: 'With', typed: '2', held: '2', before: '1', ...more })] });
  assert.deepEqual(said({ ...REFUSED, stands: '1', said: [{ text: 'Omer Sample does not work then' }] }).look, []);
  assert.deepEqual(said({ stands: '2', said: [{ text: 'http://x/a/1293-7bddcf3e' }] }).rows[0].came, 'taken');
});

test('a day long past where a day ahead stood is worth a look', () => {
  const DAY = field('Day', 'date', { value: '2199-01-12' }), of = (value) => judge({ mode: 'changes', base: BASE, fields: [{ ...DAY, value }], steps: [step('long past', { key: 'Day', typed: '1950-01-01', held: '1950-01-01', before: value, stands: '1950-01-01' })] });
  assert.deepEqual([of('2199-01-12').look.map((l) => l.rule), of('1980-01-12').look], [['odd'], []]);
});

test('a refusal that empties the form is one line, and not one for each field that was tried', () => {
  const no = (key, name, emptied) => step(name, { ...REFUSED, key, said: [{ text: `Look at ${key}` }], emptied, held: '', stands: key === 'Name' ? 'Dana Example' : '120', before: key === 'Name' ? 'Dana Example' : '120' });
  const said = run([no('Name', 'nothing', ['Price']), no('Price', 'nothing', ['Name']), no('Price', 'zero', ['Name'])]);
  assert.deepEqual(kinds(said), ['wiped']);
  assert.match(said.differs[0].says, /Name, nothing: .* emptied what was filled in Price\. The same came of: Price \(nothing, zero\)/);
});

test('a form that adds something somewhere else and stands there as at first: what came of a value is not seen there, and that is what is said', () => {
  const QTY = field('Quantity', 'number', { value: '1' }), add = (name, held, said) => step(name, { key: 'Quantity', typed: held, held, before: '1', stands: '1', answers: [], said: said.map((text) => ({ text })) });
  const base = { answers: [], landed: '/items', form: false, said: ['Added', 'Cart (1)'] };
  const said = judge({ mode: 'changes', base, fields: [QTY], steps: [add('below zero', '-1', ['Added', 'Cart (0)']), add('a part', '12.5', ['Added', 'Cart (12.5)', '12.5']), add('a comma', '1,500', ['Added'])] });
  assert.deepEqual(said.differs, []);
  assert.deepEqual(said.rows.map((r) => r.came), ['went', 'went', 'went']);
  assert.match(said.rows[1].why, /Cart \(12\.5\)/, 'the words with their numbers are all that is seen of it');
  assert.deepEqual(said.look.map((l) => l.rule), ['went']);
  assert.match(said.look[0].says, /Quantity, below zero: .*does not show what came of it.* The same came of: a part, a comma/);
  assert.equal(said.unseen, true);
});

test('rows alike: every value of the first one comes before the same field of the other rows', () => {
  const day = (n) => [field(n > 1 ? `Open (${n})` : 'Open', 'time', { value: '08:00', label: 'Open' }), field(n > 1 ? `Note (${n})` : 'Note', 'text', { value: 'x', label: 'Note' })];
  const steps = toTry([...day(1), ...day(2), ...day(3), field('Buffer', 'number', { value: '5' })], { most: 200 }), first = steps.findIndex((s) => / \(\d\)$/.test(s.key));
  assert.ok(first > 10, `${first}`);
  assert.ok(steps.slice(first).every((s) => / \(\d\)$/.test(s.key)));
  assert.ok(names(steps, 'Note (3)').length > 0, 'and they are not left out');
});

test('words of another alphabet: a choice in Hebrew is no empty one, and a short word of the label names the field', () => {
  const SEASON = field('עונה', 'choice', { value: '1', required: true, options: [{ value: '1', text: 'עונת חורף' }, { value: '0', text: 'עונה חדשה' }] });
  assert.deepEqual(names(toTry([SEASON], { most: 20 }), 'עונה'), ['another choice: עונה חדשה']);
  const CLASS = field('שם החוג', 'text', { value: 'ציור', required: true }), no = (text) => run([{ ...step('nothing', { typed: '', held: '', ...REFUSED, stands: 'ציור', before: 'ציור' }), key: CLASS.key, said: [{ text }] }], { fields: [CLASS] }).look.map((l) => l.rule);
  assert.deepEqual(no('צריך לתת לחוג שם'), []);
  assert.deepEqual(no('משהו חסר'), ['nameless']);
});

test('the heading of a page that shows what was typed, also when it was cut, is no word of the product; a refusal that begins with the value is', () => {
  const held = 'x'.repeat(300), told = (text, more = {}) => digest({ held, sent: { Name: held }, form: true, before: [{ text: 'Dana Example' }], lines: [{ text }], answers: [], stands: { Name: held.slice(0, 120) }, ...more }, { key: 'Name', fields: [NAME], mode: 'changes' }).said.map((l) => l.text);
  assert.deepEqual([told(held.slice(0, 120)), told(`${held.slice(0, 40)}…`), told(`${held.slice(0, 40)}...`)], [[], [], []]);
  assert.deepEqual(told('abc is not a number', { held: 'abc', stands: {} }), ['abc is not a number']);
});

test('the kind of a field: a plain field that holds a number is a number, but for a number that is a name: a code, a card, a phone', () => {
  const kind = (label, value, more = {}) => kindOf({ tag: 'input', type: 'text', label, name: '', value, ...more });
  assert.deepEqual([kind('Credit limit', '300'), kind('Room', 'Blue'), kind('Zip code', '12345'), kind('Card number', '4242'), kind('Mobile phone', '0500000123'), kind('E-mail', ''), kind('Price', '', { inputmode: 'decimal' })], ['number', 'text', 'text', 'text', 'phone', 'mail', 'number']);
  assert.deepEqual([kind('Word', '', { type: 'password' }), kind('State', 'a', { tag: 'select' }), kind('Note', 'x', { tag: 'textarea' })], ['secret', 'choice', 'long']);
});
