// How the hands hold one record against itself: what each address says of it, to each member, and what is different since. No browser here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { holdPlaces, movedSince, said } from '../skills/ux-audit/scripts/lib/person/trace.mjs';

const row = (facts, more = {}) => ({ facts, buttons: [], links: ['/orders/7'], ...more });
const list = (state, more = {}) => ({ member: 'desk', asked: '/orders', landed: '/orders', status: 200, heading: 'Orders', rows: [row({ Name: 'Dana Example', State: state, Total: '$120.00' })], columns: { State: ['Open', 'Closed', 'Paid'] }, numbers: [{ by: 'Open', n: '5' }], lines: [], ...more });
const own = (state, more = {}) => ({ member: 'desk', asked: '/orders/7', landed: '/orders/7', status: 200, heading: 'Dana Example', rows: [], page: true, facts: { State: state, Total: '120' }, lines: [], numbers: [], buttons: ['Close'], ...more });

test('two places that say the same, each in its writing, give nothing', () => {
  assert.deepEqual(holdPlaces([list('Open'), own('open')]), { differs: [], look: [] });
  assert.deepEqual(holdPlaces([list('Open'), own('Open since May')]).differs, []);
  assert.deepEqual(holdPlaces([list('Open'), own('Open', { facts: { State: 'Open', Date: '31/12/2026' } }), { ...list('Open'), rows: [row({ Date: '2026-12-31' })] }]).differs, []);
});

test('hard: under one name two places say two things, where both are words of that list; a word that the list never shows is weak', () => {
  const { differs } = holdPlaces([list('Open'), own('Closed')]);
  assert.deepEqual([differs.length, differs[0].rule], [1, 'two']);
  assert.match(differs[0].says, /State.*Open.*\/orders.*Closed.*\/orders\/7/s);
  const weak = holdPlaces([list('Open'), own('On its way')]);
  assert.deepEqual([weak.differs.length, weak.look.length], [0, 1]);
  assert.equal(holdPlaces([list('Open'), own('Open', { facts: { Total: '95' } })]).differs.length, 1, 'another sum');
});

test('hard: an address that broke. A role that may open a page or may not is told, and is no line', () => {
  const broke = holdPlaces([list('Open'), { ...own(''), status: 500, facts: {}, broke: true }]);
  assert.deepEqual(broke.differs.map((d) => d.rule), ['broke']);
  assert.deepEqual(holdPlaces([own('Open'), { ...own('Open'), member: 'guest' }, { ...own('Open'), member: 'other', landed: '/login', status: 200, rows: [], page: false, facts: {} }]), { differs: [], look: [] });
});

test('cells without a name are held against each other only at the same address, for two members, and are never hard', () => {
  const cards = (cells, more = {}) => list('Open', { rows: [row(cells)], columns: {}, ...more });
  assert.deepEqual(holdPlaces([cards({ 1: '3', 2: 'Dana Example' }), cards({ 1: '12', 2: 'Paid' }, { asked: '/b', landed: '/b' })]), { differs: [], look: [] });
  const roles = holdPlaces([cards({ 1: 'Approved' }), cards({ 1: 'Waiting' }, { member: 'owner' }), cards({ 1: '3' }, { asked: '/b', landed: '/b' }), cards({ 1: '12' }, { asked: '/b', landed: '/b', member: 'owner' })]);
  assert.deepEqual(roles.differs, []);
  assert.match(roles.look[0].says, /^its row: "Approved" at \/orders, desk, and "Waiting" at \/orders, owner$/);
});

test('weak: two things of one person under one name. Hard only where the row leads to that very page, or the page is the same one for two members', () => {
  const far = { rows: [row({ State: 'Closed', Total: '95' }, { links: ['/people/7'] })], asked: '/invoices', landed: '/invoices' };
  assert.deepEqual(holdPlaces([list('Open'), list('Closed', far)]).differs, [], 'an order and an invoice of the same person');
  assert.equal(holdPlaces([list('Open'), list('Closed', far)]).look.length, 2);
  assert.deepEqual(holdPlaces([list('Open', { rows: [row({ State: 'Open' }, { links: ['/orders/7', '/people/7'] })] }), own('Closed')]).differs, [], 'a row that leads to two pages');
  assert.equal(holdPlaces([list('Open', { rows: [row({ State: 'Open' }, { links: ['/orders/7', '/orders/7/edit'] })] }), own('Closed')]).differs.length, 1);
  assert.equal(holdPlaces([own('Open', { columns: { State: ['Open', 'Closed'] } }), own('Closed', { member: 'owner' })]).differs.length, 1);
  const byNumber = (id) => holdPlaces([list('Open', { rows: [row({ State: 'Open' }, { links: ['/order?id=7'] })] }), own('Closed', { asked: `/order?id=${id}`, landed: `/order?id=${id}` })]).differs.length;
  assert.deepEqual([byNumber(7), byNumber(8)], [1, 0], 'a page that is known by what is asked of its address');
  /* two lists of words that are each full, and no list that holds both */
  assert.deepEqual(holdPlaces([list('Waiting', { columns: { State: ['Waiting', 'Sent'] } }), own('Approved', { columns: { State: ['Approved', 'Done'] } })]).differs, []);
});

test('since: a cell without a name is "its row", what changed in a long one is the word that changed, and buttons are told once and together', () => {
  const card = (state, more = {}) => ({ member: 'desk', asked: '/today', landed: '/today', status: 200, heading: 'Today', rows: [{ facts: { 1: `09:00 Dana Example ${state}` }, cells: [`09:00 Dana Example ${state}`], buttons: [], links: ['/orders/7'] }], numbers: [], ...more });
  const hour = list('Waiting', { asked: '/hours', landed: '/hours', rows: [row({ Hour: '09:00', Name: 'Dana Example' }, { cells: ['09:00', 'Dana Example'] })] });
  const full = own('Open', { rows: [row({ 1: 'x' }, { buttons: ['Cancel', 'Pay'] })], buttons: ['Cancel', 'Pay', 'Print'] }), bare = own('Open', { rows: [row({ 1: 'x' })], buttons: ['Print'] });
  const since = movedSince([card('Approved'), hour, full], [card('Came'), hour, bare]);
  assert.match(since.told.join('\n'), /\/today, desk: its row: "09:00 Dana Example Approved" -> "09:00 Dana Example Came"/);
  assert.deepEqual(since.told.filter((l) => /button/.test(l)), ['/orders/7, desk: buttons went: Cancel, Pay']);
  assert.deepEqual([since.differs, since.look], [[], []], 'an hour and a name that are still the same say nothing');
  const late = movedSince([card('Approved'), own('Approved')], [card('Came'), own('Approved')]);
  assert.deepEqual(late.look.map((l) => l.rule), ['maybe old']);
  assert.match(late.look[0].says, /it still says "Approved", and "Came" stands now/);
});

test('since: another thing of the same person that still says the same is weak', () => {
  const bill = (more = {}) => list('Open', { asked: '/bills', landed: '/bills', rows: [row({ State: 'Open' }, { links: ['/people/7'] })], ...more });
  const since = movedSince([list('Open'), own('Open'), bill()], [list('Closed'), own('Closed'), bill()]);
  assert.deepEqual(since.differs, []);
  assert.equal(since.look.length, 1);
  assert.deepEqual(movedSince([own('Open', { facts: { State: 'Open', Payment: 'Open' } }), list('Open')], [own('Closed', { facts: { State: 'Closed', Payment: 'Open' } }), list('Closed')]).differs, [], 'the same word under another name');
});

test('several rows of the same words are not held against anything', () => {
  const two = list('Open', { rows: [row({ State: 'Open' }), row({ State: 'Closed' })] });
  assert.deepEqual(holdPlaces([two, own('Closed')]).differs, []);
});

test('since: only what is different is told, and what it was before', () => {
  const since = movedSince([list('Open'), own('Open')], [list('Closed', { numbers: [{ by: 'Open', n: '4' }] }), own('Closed', { buttons: ['Open again'] })]);
  const text = since.told.join('\n');
  assert.match(text, /\/orders, desk: State: "Open" -> "Closed"/);
  assert.match(text, /Open: 5 -> 4/);
  assert.match(text, /button went: Close/);
  assert.match(text, /button came: Open again/);
  assert.deepEqual(since.differs, []);
  assert.deepEqual(movedSince([list('Open')], [list('Open')]).told, []);
});

test('since: a list that still shows the old word, where its page says another now, is hard; a place that tells the history of it is not', () => {
  const since = movedSince([list('Open'), own('Open')], [list('Open'), own('Closed')]);
  assert.deepEqual(since.differs.map((d) => d.rule), ['old']);
  assert.match(since.differs[0].says, /\/orders.*still.*Open.*Closed.*\/orders\/7/s);
  /* its button went and its number moved, and the word itself did not */
  assert.deepEqual(movedSince([list('Open', { rows: [row({ Name: 'Dana Example', State: 'Open' }, { buttons: ['Cancel'] })] }), own('Open')], [list('Open', { numbers: [{ by: 'Open', n: '4' }] }), own('Closed')]).differs.map((d) => d.rule), ['old']);
  const history = { member: 'desk', asked: '/history', landed: '/history', status: 200, rows: [], page: true, facts: {}, lines: ['10:00 Dana Example: Open'], numbers: [], buttons: [] };
  assert.deepEqual(movedSince([own('Open'), history], [own('Closed'), { ...history, lines: [...history.lines, '10:20 Dana Example: Closed'] }]).differs, []);
  const quiet = movedSince([own('Open'), history], [own('Closed'), history]);
  assert.deepEqual([quiet.differs.length, quiet.look.length], [0, 1], 'a line that keeps the old word may be of that time');
});

test('since: a row that went and a number beside it that did not move is weak, and the numbers that stand are told', () => {
  const gone = list('Open', { rows: [] });
  const since = movedSince([list('Open')], [gone]);
  assert.match(since.told.join('\n'), /the row went/);
  assert.deepEqual([since.differs.length, since.look.map((l) => l.rule)], [0, ['number']]);
  assert.match(since.look[0].says, /Open 5/);
});

test('since: a page that opened and does not open any more, and the other way', () => {
  const shut = { ...own('Open'), landed: '/login', page: false, facts: {}, buttons: [], heading: 'Sign in' };
  assert.match(movedSince([own('Open')], [shut]).told.join('\n'), /led to \/login/);
});

test('the lines for whoever reads: each address, each member, and members who see the same are told once', () => {
  const lines = said([list('Open'), { ...list('Open'), member: 'owner' }, { ...own('Open'), member: 'desk' }, { ...own('Open'), member: 'owner', landed: '/login', page: false, facts: {}, heading: 'Sign in' }]).join('\n');
  assert.match(lines, /desk, owner: opened.*Name: Dana Example \| State: Open/);
  assert.match(lines, /numbers: Open 5/);
  assert.match(lines, /owner: led to \/login, "Sign in"/);
});
