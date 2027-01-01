// `sift`, what needs no browser: which choices are of one kind, what is looked at next, and what is held against what.
// The list here is a small product of its own, so that a right one and one with a single fault go through the very same rounds.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, TESTER } from '../skills/ux-audit/scripts/lib/person/args.mjs';
import { headOf, hold, idOf, keyRule, keysOf, kindsOf, moved, nextVisits, say, settle, valuesOf } from '../skills/ux-audit/scripts/lib/person/sift-hold.mjs';

/* 14 orders, five on a page. Two of them cost the same */
const STATES = ['open', 'closed'], LABELS = ['paint', 'wood', 'glass'];
const ORDERS = Array.from({ length: 14 }, (_, i) => ({ id: 101 + i, name: `Order ${String.fromCharCode(65 + ((i * 5) % 14))}`, state: STATES[i % 3 === 0 ? 1 : 0], label: LABELS[i % LABELS.length === 2 ? (i % 2) : i % 3], price: [90, 1200, 45, 300, 300, 75, 1010, 8, 620, 99, 410, 150, 2000, 31][i] }));
const SIZE = 5;

/** What the reader of the page would have found on the first page. */
const FOUND = [
  { how: 'link', group: 'nav.states', words: 'All', count: 14, countHow: 'badge', on: true, to: '/orders' },
  { how: 'link', group: 'nav.states', words: 'Open', count: 9, countHow: 'badge', on: false, to: '/orders?state=open' },
  { how: 'link', group: 'nav.states', words: 'Closed', count: 5, countHow: 'badge', on: false, to: '/orders?state=closed' },
  { how: 'select', group: 'select.label', label: 'Label', name: 'label', words: 'Any label', value: '', on: true },
  ...LABELS.map((l) => ({ how: 'select', group: 'select.label', label: 'Label', name: 'label', words: l, value: l, on: false })),
  { how: 'sort', group: 'thead', words: 'Name', column: 1, on: false, to: '/orders?sort=name' },
  { how: 'sort', group: 'thead', words: 'Price', column: 2, on: false, to: '/orders?sort=price' },
];

/** One reading of the product after these steps. `fault` breaks one thing and nothing else. */
function readAt(table, { steps, anew }, fault = {}) {
  let state = null, label = null, sort = table.choices.find((c) => c.label === 'Sort' && c.on)?.words ?? null, down = false, word = null;
  for (const id of steps) {
    const c = table.choices.find((x) => x.id === id);
    if (c.how === 'link') { state = c.words === 'All' ? null : c.words.toLowerCase(); if (fault.stateForgets) label = null; }
    if (c.how === 'select' && c.label === 'Sort') { sort = c.words; continue; }
    if (c.how === 'select') { label = c.words === 'Any label' ? null : c.words; if (fault.labelForgets) state = null; }
    if (c.how === 'sort') { down = sort === c.words && !down; sort = c.words; if (fault.sortForgets) { state = null; label = null; } }
    if (c.how === 'search') { word = c.words.toLowerCase(); if (fault.searchForgets) state = null; }
  }
  if (anew && fault.lost) state = null;
  let rows = ORDERS.filter((o) => (!state || o.state === state) && (!label || o.label === label) && (!word || `${o.name} ${o.label}`.toLowerCase().includes(word)));
  if (fault.strange && label === 'wood' && !state) rows = [...rows, { id: 999, name: 'Order Z', state: 'gone', label: 'wood', price: 5 }];
  if (fault.short && !state && !label && !word) rows = rows.slice(0, 8);
  if (sort === 'Price') rows = [...rows].sort((a, b) => (fault.letters ? (String(a.price) < String(b.price) ? -1 : 1) : a.price - b.price));
  if (sort === 'Name') rows = [...rows].sort((a, b) => a.name.localeCompare(b.name));
  const lines = (o) => (o.id * 7) % 11;
  if (sort === 'Newest') rows = [...rows].sort((a, b) => b.id - a.id);
  if (sort === 'Oldest') rows = [...rows].sort((a, b) => (fault.halfTurned ? (a.id % 5) - (b.id % 5) || a.id - b.id : a.id - b.id));
  if (sort === 'Most lines') rows = [...rows].sort((a, b) => lines(b) - lines(a) || b.id - a.id);
  if (sort === 'Least lines') rows = [...rows].sort((a, b) => lines(a) - lines(b) || b.id - a.id);
  if (fault.searchMisses && word) rows = rows.filter((o) => o.id !== 104);
  if (down) rows.reverse();
  if (sort && fault.sortLoses) rows = rows.filter((o) => o.id !== 108);
  let pages = [];
  for (let i = 0; i < rows.length || !i; i += SIZE) pages.push(rows.slice(i, i + SIZE));
  if (fault.twice && pages.length > 1) pages[1] = [pages[0].at(-1), ...pages[1]];
  if (fault.pageForgets && (state || label) && pages.length > 1) pages = [pages[0], ORDERS.slice(5, 10), ORDERS.slice(10)];
  if (fault.orderForgotten && sort && !state && !label && !word) pages = [pages[0], ORDERS.slice(5, 10), ORDERS.slice(10)];
  const column = fault.words ? undefined : steps.map((id) => table.choices.find((c) => c.id === id)).findLast((c) => c.how === 'sort')?.column;
  const on = [state ? `${state[0].toUpperCase()}${state.slice(1)}` : 'All', label ?? 'Any label'];
  const query = [state && !fault.quiet && `state=${state}`, label && !fault.quiet && `label=${label}`, sort && !fault.quiet && `sort=${sort}${down}`, word && `q=${word}`].filter(Boolean).join('&');
  /* `follows`: the numbers on the states count what the other filter leaves; `behind`: one of them does not */
  const under = (state) => ORDERS.filter((o) => (!state || o.state === state) && (!label || o.label === label)).length;
  const counts = fault.follows ? { Open: under('open'), Closed: under('closed') + (fault.behind && label ? 1 : 0), All: under('') } : { Open: 9, Closed: fault.number ? 6 : 5, All: 14 };
  const cells = (o) => [...(fault.words ? [] : [String(o.id)]), o.name, `₪${o.price.toLocaleString('en')}`, o.state];
  return {
    steps, anew, url: `/orders${query ? `?${query}` : ''}`, whole: true, says: rows.length ? [] : ['No orders here'],
    pages: pages.map((p) => p.map((o) => ({ links: fault.words ? [] : [`/orders/${o.id}`, `/clients/${o.id % 3}`], words: cells(o).join(' '), ...(column === undefined ? {} : { value: cells(o)[column] }) }))),
    stands: table.choices.filter((c) => !(fault.elsewhere && word && c.group === 'nav.states')).map((c) => c.id),
    on: table.choices.filter((c) => on.includes(c.words)).map((c) => c.id), counts: Object.fromEntries(table.choices.filter((c) => c.words in counts).map((c) => [c.id, counts[c.words]])),
    around: [{ where: 'p.total', text: '', numbers: [fault.total && label === 'wood' ? rows.length + 1 : rows.length] }],
  };
}

function round(fault = {}, { most = 60, search, found = FOUND } = {}) {
  const table = { address: '/orders', most, ...kindsOf(fault.number ? found.map((f) => (f.words === 'Closed' ? { ...f, count: 6 } : f)) : found, '/orders', search), readings: {}, second: {} };
  const read = (into) => (visit) => { into[idOf(visit)] = settle(table, readAt(table, visit, fault)); };
  for (let n = 0; n < 40; n += 1) {
    const next = nextVisits(table);
    if (!next.length) break;
    next.forEach(read(table.readings));
  }
  for (const line of hold(table).filter((l) => l.weight === 'differs')) line.of.map((id) => table.readings[id]).forEach(read(table.second));
  return table;
}
const hard = (table) => hold(table).filter((l) => l.weight === 'differs').map((l) => l.code);
const names = (table, line) => line.steps.map((id) => table.choices.find((c) => c.id === id).words);

test('the command: a member, what it takes, and never a tester', () => {
  assert.deepEqual(parse(['sift', 'swa']), { command: 'sift', member: 'swa', most: 60 });
  assert.deepEqual(parse(['sift', 'swa', '--rows', 'Order A', '--search', 'wood', '--most', '30']), { command: 'sift', member: 'swa', rows: 'Order A', search: 'wood', most: 30 });
  assert.equal(parse(['sift', 'swa', '--again', '2']).again, 2);
  assert.equal(parse(['sift', 'swa', '--more', '2']).more, 2);
  assert.throws(() => parse(['sift', 'swa', '--again', '2', '--more', '2']), /one of/);
  assert.throws(() => parse(['sift', 'swa', '--most', 'all']), /--most/);
  assert.ok(!TESTER.includes('sift'));
});

test('a row is known by the address of its own link, where that differs from row to row, and else by its words', () => {
  const rows = ORDERS.map((o) => ({ links: [`/clients/${o.id % 3}`, `/orders/${o.id}?back=%2Forders`, `/orders/${o.id}/edit`], words: `${o.name} ${o.price}` }));
  const rule = keyRule(rows);
  assert.deepEqual(keysOf(rows.slice(0, 2), rule), ['/orders/101', '/orders/102']);
  /* what the address of a row carries of the list it was opened from is no part of the row */
  assert.deepEqual(keysOf([{ links: ['/clients/1', '/orders/101?back=%2Forders%3Fstate%3Dopen'], words: 'x' }], rule), ['/orders/101']);
  assert.deepEqual(keysOf([{ links: ['/show?id=7&from=a', '/x'], words: 'x' }], keyRule([1, 2, 3].map((n) => ({ links: [`/show?id=${n}&from=a`, '/x'], words: 'same' })))), ['/show?id=7']);
  /* also where one row stands on two pages, and so with two ways back */
  const paged = [...rows.slice(0, 5).map((r) => ({ ...r, links: [`${r.links[1].split('?')[0]}?back=`] })), ...rows.slice(4, 9).map((r) => ({ ...r, links: [`${r.links[1].split('?')[0]}?back=%3Fpage%3D2`] }))];
  assert.equal(keysOf(paged, keyRule(paged))[5], '/orders/105');
  const slugs = ['red-shirt', 'blue-shirt', 'hat'].map((s) => ({ links: [`/shop/${s}`], words: s }));
  assert.deepEqual(keysOf(slugs, keyRule(slugs)), ['/shop/red-shirt', '/shop/blue-shirt', '/shop/hat']);
  const bare = rows.map(({ words }) => ({ links: [], words }));
  assert.equal(keyRule(bare).by, 'words');
  assert.equal(keysOf(bare, keyRule(bare))[0], 'Order A 90');
  /* one link for all of them says nothing of the row */
  assert.equal(keyRule(rows.map((r) => ({ ...r, links: ['/help'] }))).by, 'words');
});

test('one list over several places: a row whose link has another place in it is a row all the same, also where no place has most of them', () => {
  const row = (place, id) => ({ links: [`/yards/${place}/orders/${id}`, `/yards/${place}`, '/people/dana'], words: `${place} ${id}` });
  /* most in one place, and the numbers begin anew in each */
  const most = [...Array.from({ length: 21 }, (_, i) => row('north', i + 1)), row('south', 1), row('south', 2), row('south', 3)], rule = keyRule(most);
  assert.equal(new Set(keysOf(most, rule)).size, 24);
  assert.deepEqual(keysOf([row('east', 9)], rule), ['/yards/east/orders/9']);
  const even = ['north', 'south', 'east'].flatMap((p) => [1, 2, 3].map((n) => row(p, n)));
  assert.equal(keyRule(even).by, 'link');
  assert.equal(new Set(keysOf(even, keyRule(even))).size, 9);
  /* a list of one kind stays with its own link, and a sum that leads elsewhere is still no row */
  const plain = [...ORDERS.map((o) => ({ links: [`/clients/${o.id % 3}`, `/orders/${o.id}`], words: o.name })), { links: ['/orders/all/print'], words: 'Total 6438' }];
  assert.deepEqual(keysOf(plain, keyRule(plain)), ORDERS.map((o) => `/orders/${o.id}`));
  /* two kinds of record of one place, side by side */
  const mixed = [1, 2, 3, 4, 5, 6].map((n) => ({ links: [`/yards/north/${n % 2 ? 'orders' : 'calls'}/${n}`], words: `${n}` }));
  assert.equal(new Set(keysOf(mixed, keyRule(mixed))).size, 6);
});

test('with no link of its own, a row that begins with a number that no other row has is known by it: its other words may change', () => {
  const rows = ORDERS.map((o) => ({ links: [], words: `${o.id} · ${o.name} · ${o.state}` })), rule = keyRule(rows);
  assert.equal(rule.by, 'number');
  assert.deepEqual(keysOf([{ links: [], words: '103 · Order K · closed' }, { links: [], words: '#104 x' }, { links: [], words: 'Total 5' }], rule), ['103', '104']);
  /* hours, sums and short numbers are not that */
  for (const make of [(o, i) => `${i + 8}:00 ${o.name}`, (o) => `₪${o.id} ${o.name}`, (o, i) => `${i} ${o.name}`, (o) => `${o.price} ${o.name}`]) assert.equal(keyRule(ORDERS.map((o, i) => ({ links: [], words: make(o, i) }))).by, 'words');
});

test('a sum at the foot of a list is no row, where the rows are known by their links', () => {
  const rows = [...ORDERS.map((o) => ({ links: [`/orders/${o.id}`], words: o.name })), { links: [], words: 'Total 6438' }];
  assert.equal(keysOf(rows, keyRule(rows)).length, ORDERS.length);
});

test('a whole list that stops before its end is one line, and not one for every choice that brings what it left out', () => {
  const table = round({ short: true }), own = hold(table).filter((l) => l.code === 'part');
  assert.equal(own.length, 1);
  assert.equal(own[0].weight, 'differs');
  assert.match(own[0].text, /^the whole list holds 8 rows, and 6 more come by "Open", "Closed", "paint"/);
  assert.equal(own[0].extra.length, 6);
  assert.match(say(table).join('\n'), /too many \(6\)|not there \(6\)|missing \(6\)/);
});

test('what differed is counted in the table that saw it twice: the table of --again, which reads once, lists none', () => {
  const table = { member: 'swa', n: 1, ...round({ number: true }) };
  assert.equal(headOf(table).differs.length, 1);
  assert.deepEqual(headOf({ ...table, n: 2, again: 1, second: {}, ids: undefined }).differs, []);
});

test('one row is told as one', () => {
  const lines = hold(round({ searchForgets: true }, { search: 'order b' })).map((l) => l.text).join('\n');
  assert.match(lines, /1 row comes/);
  assert.doesNotMatch(lines, /\b1 rows/);
});

test('a second page that forgets all that was chosen is one line, whatever it was', () => {
  const own = hold(round({ pageForgets: true, orderForgotten: true })).filter((l) => l.weight === 'differs');
  assert.deepEqual(own.map((l) => l.code), ['page']);
  assert.match(own[0].text, /^the second page forgets what was chosen, by "Open", "paint", "Name"/);
  assert.equal(own[0].turned, 2);
});

test('choices are of one kind when they replace each other: by the part of the address that changes, by the select, by the group', () => {
  const { kinds, choices } = kindsOf(FOUND, '/orders');
  const of = (words) => kinds.find((k) => k.id === choices.find((c) => c.words === words).kind);
  assert.equal(of('Open'), of('Closed'));
  assert.equal(of('Open'), of('All'));
  assert.notEqual(of('Open'), of('paint'));
  assert.equal(of('Open').what, 'narrow');
  assert.equal(of('Price').what, 'order');
  assert.equal(of('Open').sure, true);
  assert.equal(of('paint').sure, true);
});

test('links that stand in one row and change different things are of different kinds, and one that carries the others along is of its own alone', () => {
  const found = [['Open', 'state=open&sort=new'], ['Closed', 'state=closed&sort=new'], ['Newest', 'state=open&sort=new'], ['Oldest', 'state=open&sort=old'], ['Mine', 'state=open&sort=new&who=me']]
    .map(([words, q]) => ({ how: 'link', group: words === 'Newest' || words === 'Oldest' ? 'div.sort' : 'div.bar', words, to: `/list?${q}`, on: ['Open', 'Newest'].includes(words) }));
  const { kinds, choices } = kindsOf(found, '/list?state=open&sort=new');
  const of = (words) => kinds.find((k) => k.id === choices.find((c) => c.words === words)?.kind);
  assert.equal(of('Closed').name, 'state');
  assert.equal(of('Oldest').name, 'sort');
  assert.equal(of('Oldest').what, 'order');
  assert.equal(of('Mine').name, 'who');
  /* the open ones are what is chosen when one comes in: the page as it stands is not everything */
  assert.equal(of('Closed').sure, false);
});

test('links that write down every default: what changes in their own group is what they are for, and the one that stands for nothing chosen is known without a mark', () => {
  const link = (group, words, q, on = false) => ({ how: 'link', group, words, on, to: `/list?q=&type=all&${q}` });
  const { kinds, choices } = kindsOf([link('tabs', 'Open', 'state=open&label=', true), link('tabs', 'Closed', 'state=closed&label='), link('menu', 'All labels', 'state=open&label='), link('menu', 'paint', 'state=open&label=3'), link('menu', 'wood', 'state=open&label=4')], '/list');
  const of = (words) => kinds.find((k) => k.id === choices.find((c) => c.words === words)?.kind);
  assert.deepEqual([of('Closed').name, of('Closed').clear, of('Closed').sure], ['state', true, false]);
  assert.equal(of('All labels'), of('paint'));
  assert.deepEqual([of('paint').name, of('paint').clear, of('paint').sure], ['label', true, true]);
});

test('two kinds of which the one takes the place of the other both ways, and nothing is chosen of them as the page opens: a look. It differs where something is always chosen of each', () => {
  const bare = FOUND.filter((f) => f.words !== 'Any label' && f.words !== 'All').map((f) => ({ ...f, on: false })), table = round({ labelForgets: true, stateForgets: true }, { found: bare });
  assert.deepEqual(hard(table), []);
  assert.ok(hold(table).some((l) => l.code === 'pair' && /takes the place/.test(l.text)));
  assert.ok(hard(round({ labelForgets: true, stateForgets: true })).includes('pair'));
});

test('a right list has no line that differs, whatever it is known by, with the state in the address or in memory alone', () => {
  for (const fault of [{}, { words: true }, { quiet: true }, { words: true, quiet: true }]) assert.deepEqual(hard(round(fault, { search: 'wood' })), [], JSON.stringify(fault));
});

test('the most telling comes first, and no more than was asked for', () => {
  const table = round({}, { most: 12 });
  assert.equal(Object.keys(table.readings).length, 12);
  const whole = round({}, { search: 'wood' });
  assert.ok(Object.keys(whole.readings).length > 25 && Object.keys(whole.readings).length <= 60);
  const ids = Object.keys(whole.readings);
  assert.equal(ids[0], '');
  const id = (words) => whole.choices.find((c) => c.words === words).id;
  assert.ok(ids.indexOf(id('Closed')) < ids.findIndex((i) => i.includes('>')));
});

for (const [name, fault, code, more] of [
  ['a number that is not the number of rows', { number: true }, 'number', (t, l) => { assert.deepEqual(names(t, l), ['Closed']); assert.match(l.text, /says 6.*5 rows/); }],
  ['a second choice that forgets the first', { labelForgets: true }, 'pair', (t, l) => { const [a, b] = names(t, l); assert.ok(['Open', 'Closed'].includes(a) && LABELS.includes(b)); assert.ok(l.extra.length); assert.match(l.text, /forgets/); }],
  ['a search that forgets the choice', { searchForgets: true }, 'pair', (t, l) => assert.equal(names(t, l)[1], 'wood')],
  ['an order that forgets the choice', { sortForgets: true }, 'order-rows', (t, l) => assert.equal(names(t, l).length, 2)],
  ['an order that loses a row', { sortLoses: true }, 'order-rows', (t, l) => assert.deepEqual(l.missing, ['/orders/108'])],
  ['an order by letters where the column is numbers', { letters: true }, 'order-letters', (t, l) => assert.equal(names(t, l)[0], 'Price')],
  ['a second page that forgets the choice', { pageForgets: true }, 'page', (t, l) => assert.match(l.text, /second page/)],
  ['a second page that forgets the order', { orderForgotten: true }, 'page', (t, l) => assert.match(l.text, /second page/)],
  ['a row twice', { twice: true }, 'twice', (t, l) => assert.equal(l.extra.length, 1)],
  ['a choice that is lost when the page is loaded anew, while its address says it', { lost: true }, 'anew', (t, l) => assert.ok(l.extra.length)],
  ['a choice that brings a row which is not in everything', { strange: true }, 'part', (t, l) => assert.deepEqual(l.extra, ['/orders/999'])],
  ['a number beside the list that went with the rows, and does not here', { total: true }, 'total', (t, l) => assert.ok(names(t, l).includes('wood'))],
]) test(`${name}: one line that differs, and it says how to come there`, () => {
  const table = round(fault, { search: 'wood' });
  const lines = hold(table).filter((l) => l.weight === 'differs');
  assert.ok(lines.length >= 1, 'nothing differs');
  assert.deepEqual([...new Set(lines.map((l) => l.code))], [code], JSON.stringify(lines.map((l) => [l.code, l.text])));
  more(table, lines[0]);
});

test('known by their words alone, two rows of the same words may be two records: that is a look', () => {
  const table = round({ twice: true, words: true });
  assert.ok(!hard(table).includes('twice'));
  assert.ok(hold(table).some((l) => l.code === 'twice' && l.weight === 'look'));
});

test('a search that leads to a page of its own, where the choice does not stand any more, is a look: nothing there says that it still holds', () => {
  const table = round({ searchForgets: true, elsewhere: true }, { search: 'wood' });
  assert.deepEqual(hard(table), []);
  assert.ok(hold(table).some((l) => l.code === 'pair' && /does not stand there any more/.test(l.text)));
  /* and where it stands, it differs, as before */
  assert.ok(hard(round({ searchForgets: true }, { search: 'wood' })).includes('pair'));
});

test('state in memory alone: that a refresh lets go of the choice is told once, and is no difference', () => {
  const table = round({ lost: true, quiet: true });
  assert.deepEqual(hard(table), []);
  assert.equal(hold(table).filter((l) => l.code === 'anew').length, 1);
});

test('an address that moved and says nothing of the choice (an empty #, or the same for every choice) does not say it', () => {
  for (const url of ['/orders#/', '/orders/?view=1']) {
    const table = round({ lost: true });
    for (const r of [...Object.values(table.readings), ...Object.values(table.second)]) if (r.steps.length) r.url = url;
    assert.deepEqual(hard(table), [], url);
    assert.ok(hold(table).some((l) => l.code === 'anew'));
  }
});

test('what differs the first time and not the second is a look', () => {
  const table = round({ number: true });
  for (const id of Object.keys(table.second)) table.second[id] = settle(table, readAt(table, table.readings[id], {}));
  assert.deepEqual(hard(table), []);
  assert.ok(hold(table).some((l) => l.weight === 'look' && /first time and not the second/.test(l.text)));
});

test('a page that was not read to its end, or a choice that stood there before, makes no difference of what is only not known', () => {
  const table = round({});
  for (const r of Object.values(table.readings)) if (r.pages.length > 1) { r.pages = r.pages.slice(0, 1); r.whole = false; }
  assert.deepEqual(hard(table), []);
  /* the page opens on the open ones, and there is no choice of all: the closed ones are no part of what stands there */
  const open = { ...round({}), kinds: undefined };
  const { kinds, choices } = kindsOf(FOUND.filter((f) => f.words !== 'All').map((f) => (f.words === 'Open' ? { ...f, on: true } : f)), '/orders');
  Object.assign(open, { kinds, choices, readings: {}, second: {} });
  const model = (visit) => { const steps = visit.steps, id = choices.find((c) => c.words === 'Open').id; return settle(open, { ...readAt(open, { ...visit, steps: [id, ...steps] }), steps, url: `/orders?${steps.join('&')}` }); };
  for (let n = 0; n < 40; n += 1) for (const v of nextVisits(open)) open.readings[idOf(v)] = model(v);
  assert.deepEqual(hard(open), []);
});

test('a number on a choice while another filter holds: it is held against the rows that both bring, where such numbers follow the other filter at all', () => {
  assert.deepEqual(hard(round({ follows: true })), []);
  /* a product whose numbers always say the whole is right in its own way: not one hard line */
  assert.deepEqual(hard(round()), []);
  const table = round({ follows: true, behind: true }), own = hold(table).filter((l) => l.code === 'number-with');
  assert.deepEqual(own.map((l) => l.weight), ['differs']);
  assert.match(own[0].text, /^with "(paint|wood|glass)" chosen, "Closed" says \d, and \d rows? comes?/);
});

test('what the search leaves out although its word stands there', () => {
  assert.ok(!hold(round({}, { search: 'wood' })).some((l) => l.code === 'words-missing'));
  const own = hold(round({ searchMisses: true }, { search: 'order' })).filter((l) => l.code === 'words-missing');
  assert.equal(own.length, 1);
  assert.match(own[0].text, /the search for "order" leaves out 1 row in which the word stands/);
});

test('two orders that are each other turned around by their names: the rows turn around too', () => {
  const found = [...FOUND.slice(0, 7), ...[['Newest', 'new'], ['Oldest', 'old'], ['Most lines', 'most'], ['Least lines', 'least']].map(([words, v], i) => ({ how: 'select', group: 'select.sort', label: 'Sort', name: 'sort', words, value: v, on: i === 0 }))];
  assert.deepEqual(hold(round({}, { found })).filter((l) => l.code === 'order-turned'), []);
  const own = hold(round({ halfTurned: true }, { found })).filter((l) => l.code === 'order-turned');
  assert.equal(own.length, 1);
  assert.match(own[0].text, /"Oldest" is not "Newest" turned around/);
});

test('a number that counts something else (none of its kind goes with the rows) is a look, and so is a number of days', () => {
  const found = FOUND.map((f) => ({ Open: { ...f, count: 2 }, Closed: { ...f, count: 1 }, All: { ...f, count: 3 } })[f.words] ?? f);
  const table = { address: '/orders', most: 20, ...kindsOf(found, '/orders'), readings: {}, second: {} };
  for (let n = 0; n < 9; n += 1) for (const v of nextVisits(table)) table.readings[idOf(v)] = settle(table, { ...readAt(table, v), counts: {} });
  assert.ok(!hard(table).includes('number'));
  assert.equal(hold(table).filter((l) => l.code === 'number').length, 1);
});

test('what stands in a column: numbers with a sign of money or a comma, dates of one form, and what is neither', () => {
  assert.deepEqual(valuesOf(['₪1,200', '₪8', '₪90']), { type: 'number', values: [1200, 8, 90] });
  assert.deepEqual(valuesOf(['12.5 kg', '3 kg', '']).values, [12.5, 3, null]);
  assert.equal(valuesOf(['2026-01-05', '2025-12-31']).type, 'date');
  assert.deepEqual(valuesOf(['05/01/2026', '31/12/2025']).values, [20260105, 20251231]);
  /* 03/04 may be April or March: where no day is above 12 the form is not known */
  assert.equal(valuesOf(['03/04/2026', '05/01/2026']).type, 'text');
  assert.equal(valuesOf(['2 h', '45 min', '3 days']).type, 'text');
  assert.equal(valuesOf(['3 of 10', '2 of 10']).type, 'text');
  assert.equal(valuesOf(['Dana', 'Noa']).type, 'text');
});

test('the same steps again after a change: only which rows came to or left which choice, and which numbers moved', () => {
  const before = round({}), after = round({});
  const id = (words) => before.choices.find((c) => c.words === words).id;
  after.readings[id('Open')].pages[0] = after.readings[id('Open')].pages[0].slice(1);
  after.readings[id('Closed')].pages[0] = ['/orders/102', ...after.readings[id('Closed')].pages[0]];
  after.choices.find((c) => c.words === 'Closed').count = 6;
  const text = moved(before, after).join('\n');
  assert.match(text, /"Open".*left.*Order/s);
  assert.match(text, /"Closed".*came.*Order/s);
  assert.match(text, /the number at "Closed": 5 -> 6/);
  assert.ok(!/Any label|"paint":/.test(text));
  assert.match(moved(before, before).join('\n'), /nothing moved/);
});

test('the head of the file is the same for every table of the hands: what, who, where, when, how many steps, and the lines by their numbers', () => {
  const table = Object.assign(round({ labelForgets: true, lost: true, quiet: true }), { member: 'desk', n: 1, at: '2026-12-31T08:00:00.000Z' });
  const line = hold(table).find((l) => l.weight === 'differs');
  table.pictures = { [line.key]: '/run/shots/desk-007.png' };
  const head = headOf(table), text = say(table);
  assert.deepEqual(Object.keys(head), ['command', 'member', 'where', 'at', 'steps', 'differs', 'look']);
  assert.deepEqual([head.command, head.member, head.where, head.at, head.steps], ['sift', 'desk', '/orders', '2026-12-31T08:00:00.000Z', Object.keys(table.readings).length]);
  assert.deepEqual(head.differs.map((d) => [d.n, d.picture]), [['D1', 'shots/desk-007.png']]);
  assert.match(head.differs[0].says, /forgets/);
  assert.ok(head.look.length && head.look.every((l, i) => l.n === `L${i + 1}` && l.says && !l.says.includes('\n')));
  assert.match(text[0], /tables\/sift-desk-1\.json/);
  for (const l of head.look) assert.ok(text.some((t) => t.startsWith(`${l.n} `)), l.n);
  /* a line keeps its number when the table goes on */
  assert.deepEqual(headOf(table), head);
});

test('what is printed: the choices with their rows, then what differs with its steps and both sides, then the looks, and never more than 120 lines', () => {
  const table = round({ labelForgets: true, number: true }, { search: 'wood' });
  const text = say(table).join('\n');
  assert.match(text, /Closed.*5 rows.*says 6/);
  assert.match(text, /^D1 /m);
  assert.match(text, /^D2 /m);
  assert.match(text, /steps: .*"Closed"/);
  assert.match(text, /too many \(\d+\): .*Order/);
  assert.ok(text.split('\n').length <= 120);
  assert.ok(say(round({ words: true, sortForgets: true, twice: true, labelForgets: true, lost: true, quiet: true }, { search: 'zzz' })).length <= 120);
});
