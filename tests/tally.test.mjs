import test from 'node:test';
import assert from 'node:assert/strict';
import { judge, next, numberIn } from '../skills/ux-audit/scripts/lib/person/tally.mjs';

const at = (text, more = {}) => numberIn({ url: 'http://x.example/orders?state=open', text, trail: 'nav>a', ...more });

test('the number that a link says of what it opens, and the words that go with it', () => {
  assert.deepEqual(at('Open 8'), { n: 8, words: 'Open' });
  assert.deepEqual(at('8 open'), { n: 8, words: 'open' });
  assert.deepEqual(at('Orders (1,204)'), { n: 1204, words: 'Orders' });
  assert.deepEqual(at('פתוחות 12'), { n: 12, words: 'פתוחות' });
  /* the number stands beside the link, and nothing else does */
  assert.deepEqual(at('paint', { beside: '7' }), { n: 7, words: 'paint' });
  assert.deepEqual(at('paint', { beside: '(7)' }), { n: 7, words: 'paint' });
  /* a number alone, with a name that is not seen */
  assert.deepEqual(at('3', { label: 'Tasks' }), { n: 3, words: 'Tasks' });
});

test('a number that counts nothing is left alone: a name, a time, a price, a size, a version, a page, a part of a name', () => {
  for (const text of ['#64', 'Order 1042 for Dana', '5 minutes ago', 'לפני 3 ימים', '12:30', '14 Mar 2026', '₪120', '45 KB', '1.24.7', 'v2', '30%', 'Room 3B', '3 of 9', '050-0000123', 'Open', '']) assert.equal(at(text), null, text);
  assert.equal(numberIn({ url: 'http://x.example/orders?page=2', text: '2', trail: 'a' }), null);
  assert.equal(numberIn({ url: 'http://x.example/orders?page=9', text: 'Last 9', trail: 'a' }), null);
  assert.equal(numberIn({ url: 'http://x.example/orders/8', text: 'Order 8', trail: 'a' }), null, 'the number is the name of the record that it opens');
});

const item = (words, n, query, more = {}) => ({ url: `http://x.example/orders?${query}`, words, n, kind: 'tabs', on: '/orders', ...more });
const list = (count, more = {}) => ({ found: true, sign: 'main>table rows', whole: true, keys: Array.from({ length: count }, (_, i) => `/orders/${i + 1}`), ...more });
const opened = (o) => Object.fromEntries(Object.entries(o).map(([q, l]) => [`http://x.example/orders?${q}`, l]));

test('a number is held against the rows that its link opens: where others of its kind are right, it differs', () => {
  const { differs, look, right } = judge({ items: [item('Open', 8, 'a'), item('Closed', 6, 'b'), item('Mine', 3, 'c')], opened: opened({ a: list(8), b: list(5), c: list(3) }) });
  assert.equal(right, 2);
  assert.deepEqual(look, []);
  assert.equal(differs.length, 1);
  assert.match(differs[0].says, /^"Closed 6" on \/orders opens 5 rows/);
  assert.match(differs[0].says, /2 other numbers of its kind are right/);
});

test('where all of one kind are not the rows, they may count something else: a look, once for the kind', () => {
  const { differs, look } = judge({ items: [item('Dana', 8, 'a'), item('Omer', 6, 'b')], opened: opened({ a: list(3), b: list(5) }) });
  assert.deepEqual(differs, []);
  assert.equal(look.length, 1);
  assert.match(look[0].says, /"Dana 8" opens 3 rows/);
  assert.match(look[0].says, /count something else\?/);
});

test('what was not read whole, what opens no list, and another list than the others is not held against a number', () => {
  const items = [item('A', 8, 'a'), item('B', 900, 'b'), item('C', 4, 'c'), item('D', 0, 'd'), item('E', 5, 'e')];
  const { differs, look } = judge({ items, opened: opened({ a: list(8), b: list(400, { whole: false }), c: { found: false, keys: [], whole: true }, d: { found: false, keys: [], whole: true }, e: list(2, { sign: 'aside>ul names' }) }) });
  assert.deepEqual(differs, []);
  /* but a number above nothing where no row came at all is asked about */
  assert.equal(look.length, 1);
  assert.match(look[0].says, /"C 4".*no list/);
  assert.match(look[0].says, /"E 5"/);
});

test('fewer rows than were said, or more, also where the list was not read to its end', () => {
  const { differs } = judge({ items: [item('A', 8, 'a'), item('B', 20, 'b')], opened: opened({ a: list(8), b: list(400, { whole: false }) }) });
  assert.equal(differs.length, 1);
  assert.match(differs[0].says, /"B 20" on \/orders opens more than 400 rows/);
});

test('one address with two numbers under the same words: one of them is not true', () => {
  const { differs } = judge({ items: [item('Tasks', 4, 'a', { kind: 'head' }), item('Tasks', 3, 'a', { kind: 'side', on: '/clients' })], opened: {} });
  assert.equal(differs.length, 1);
  assert.match(differs[0].says, /"Tasks" says 4 on \/orders and 3 on \/clients/);
});

test('a link in a row that opens a list: the row has to stand in it', () => {
  const links = [['/orders/1', 'a'], ['/orders/2', 'a'], ['/orders/9', 'b']].map(([key, q]) => ({ key, row: `Row ${key}`, words: q, url: `http://x.example/orders?${q}`, kind: 'row label', on: '/orders' }));
  const { differs, look } = judge({ items: [], links, opened: opened({ a: list(5), b: list(3) }) });
  assert.deepEqual(differs, []);
  assert.equal(look.length, 1);
  assert.match(look[0].says, /"b" in the row "Row \/orders\/9" on \/orders opens a list of 3 rows, and that row is not in it/);
  assert.match(look[0].says, /2 others are/);
});

test('who is opened next: one of each kind before a second, small numbers first, no address twice, and none that acts', () => {
  const items = [item('Open', 800, 'a'), item('Closed', 6, 'b'), item('Mine', 3, 'c'), item('Tasks', 4, 'd', { kind: 'head' }), item('Tasks', 4, 'd', { kind: 'side' }), item('Export 5', 5, 'export=1', { kind: 'side' })];
  assert.deepEqual(next({ items, links: [], opened: {} }, 3).map((u) => u.split('?')[1]), ['c', 'd', 'b']);
  assert.deepEqual(next({ items, links: [], opened: opened({ c: list(3), d: list(4) }) }, 9).map((u) => u.split('?')[1]), ['b', 'a']);
});

test('a number at the end of the name of a record counts nothing: what a list holds as its row is never opened for it', () => {
  const items = [{ url: 'http://x.example/orders/1', words: 'Mend the gate', n: 4, kind: 'names', on: '/orders' }, { url: 'http://x.example/orders/1?part=lines', words: 'Lines', n: 2, kind: 'names', on: '/orders' }];
  assert.deepEqual(next({ items, links: [], opened: opened({ a: list(3) }) }, 9), ['http://x.example/orders/1?part=lines']);
});

test('links that forget what is chosen on their page: their numbers hold it and what they open does not. One line for all of them', () => {
  const on = '/orders?label=2&page=', page = `http://x.example${on}`, own = (words, n, q) => item(words, n, q, { on, page });
  const { differs, look } = judge({ items: [item('Mine', 18, 'who=me', { page: 'http://x.example/orders' }), item('All', 40, 'who=', { page: 'http://x.example/orders' }), own('Mine', 3, 'who=me'), own('All', 17, 'who='), own('Closed', 2, 'state=closed&label=2')],
    opened: opened({ 'who=me': list(18), 'who=': list(40), 'state=closed&label=2': list(2) }) });
  assert.equal(differs.length, 1, JSON.stringify(differs));
  assert.match(differs[0].says, /^2 links on \/orders\?label=2&page= forget "label=2", which is chosen there, and their numbers do not: "Mine 3" opens 18 rows, "All 17" opens 40 rows/);
  assert.deepEqual(look, []);
});

test('a choice that is on already may lead out of itself: once, as a question', () => {
  const { differs, look } = judge({ items: [item('Open', 8, 'state=any', { chosen: true }), item('Closed', 5, 'state=closed'), item('Mine', 3, 'who=me')], opened: opened({ 'state=any': list(13), 'state=closed': list(5), 'who=me': list(3) }) });
  assert.deepEqual(differs, []);
  assert.equal(look.length, 1);
  assert.match(look[0].says, /"Open 8" is chosen already, and pressed again it opens 13 rows/);
});

test('two or three things on a page of a kind that was opened once are no list that a number is held against', () => {
  const { differs, look } = judge({ items: [item('Notes', 1, 'x', { url: 'http://x.example/notes' })], opened: { 'http://x.example/notes': list(2) } });
  assert.deepEqual([differs, look], [[], []]);
});

test('the part of the product that is marked as the one where one stands is held to its number like any other', () => {
  const nav = (words, n, path) => ({ url: `http://x.example${path}`, words, n, kind: 'nav', on: '/clients', page: 'http://x.example/clients', chosen: words === 'Orders' });
  const { differs, look } = judge({ items: [nav('Orders', 7, '/orders'), nav('Tasks', 4, '/tasks')], opened: { 'http://x.example/orders': list(8), 'http://x.example/tasks': list(4) } });
  assert.match(differs[0].says, /"Orders 7" on \/clients opens 8 rows/);
  assert.deepEqual(look, []);
});
