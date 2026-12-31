// `sift` in a real browser, on two small products of this file: one that the server draws, with the state in the address, and one of a single page that keeps it in
// memory. Each once as it should be, where nothing differs, and then with one fault at a time. `UX_TEST_PART=2/4` runs every fourth of them.
import nodeTest, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { kit, page } from './hands-kit.mjs';

const [part, parts] = (process.env.UX_TEST_PART ?? '1/1').split('/').map(Number);
let count = 0;
const test = (...args) => { count += 1; if (count % parts === part % parts) nodeTest(...args); };

const LABELS = ['paint', 'wood'], PRICES = [90, 1200, 45, 300, 300, 75, 1010, 8, 620, 99, 410, 150, 2000];
const fresh = () => PRICES.map((price, i) => ({ id: 101 + i, name: `${i % 3 === 1 ? 'Chair' : 'Table'} ${String.fromCharCode(65 + ((i * 5) % 13))}`, state: i % 3 === 0 ? 'closed' : 'open', label: LABELS[i % 2], price }));
let ORDERS = fresh();
const SIZE = 5, wrong = [];
const money = (n) => `₪${n.toLocaleString('en')}`;

/** The rows of a list by what is chosen. The same for both products: `fault` breaks one thing. */
function chosen({ state, label, q, sort, dir }, fault) {
  let rows = ORDERS.filter((o) => (!state || o.state === state) && (!label || o.label === label) && (!q || o.name.toLowerCase().includes(q.toLowerCase())));
  if (sort === 'price') rows = [...rows].sort((a, b) => (fault === 'letters' ? (`${a.price}` < `${b.price}` ? -1 : 1) : a.price - b.price));
  if (sort === 'name') rows = [...rows].sort((a, b) => a.name.localeCompare(b.name));
  if (sort && dir === 'down') rows.reverse();
  if (sort && fault === 'loses') rows = rows.filter((o) => o.id !== 108);
  return rows;
}
const number = (state, fault) => ORDERS.filter((o) => !state || o.state === state).length + (fault === 'number' && state === 'closed' ? 1 : 0);

/* Drawn by the server. Beside the list stands what must never be pressed: each of these would be heard here */
function drawn(url, fault) {
  const q = Object.fromEntries(url.searchParams), path = url.pathname;
  const to = (more) => { const next = { ...q, page: '', ...more }; const text = Object.entries(next).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&'); return `${path}${text ? `?${text}` : ''}`; };
  const rows = chosen(q, fault), at = Number(q.page || 1), pages = Math.max(1, Math.ceil(rows.length / SIZE));
  let now = rows.slice((at - 1) * SIZE, at * SIZE);
  if (fault === 'twice' && at === 2) now = [rows[SIZE - 1], ...now];
  if (fault === 'page' && at > 1) now = ORDERS.slice((at - 1) * SIZE, at * SIZE);
  const tab = (state, words) => `<a href="${to({ state })}" class="${(q.state ?? '') === state ? 'active' : ''}">${words} <span class="badge">${number(state, fault)}</span></a>`;
  const head = (name, words) => `<th><a href="${to({ sort: name, dir: q.sort === name && q.dir !== 'down' ? 'down' : 'up' })}">${words}${q.sort === name ? (q.dir === 'down' ? ' ▼' : ' ▲') : ''}</a></th>`;
  return page(`<header><nav><a href="${path}">Orders</a> <a href="/clients">Clients</a> <a href="${path}?logout=1">Sign out</a> <a href="${path}?lang=he">עברית</a></nav></header>
  <main><h1>Orders</h1>
  <div class="bar">${tab('', 'All')} ${tab('open', 'Open')} ${tab('closed', 'Closed')}</div>
  <details><summary>Label</summary><ul><li><a href="${to({ label: '' })}">Any label</a></li>${LABELS.map((l) => `<li><a href="${to({ label: l, ...(fault === 'forgets' ? { state: '' } : {}) })}">${l}</a></li>`).join('')}</ul></details>
  <form method="get" action="${path}"><input type="search" name="q" value="${q.q ?? ''}" placeholder="Search orders">${['state', 'label', 'sort', 'dir'].filter((k) => q[k]).map((k) => `<input type="hidden" name="${k}" value="${q[k]}">`).join('')}<button>Search</button></form>
  <p><a href="${to({ archive: 'all' })}">Archive all</a> <a href="${to({ export: 'csv' })}">Export</a> <button onclick="fetch('/wrong/delete',{method:'DELETE'})">Delete all</button></p>
  <form method="post" action="/wrong/post"><select name="status"><option>New</option><option>Done</option></select><button>Set for all</button></form>
  <p class="sum">${rows.length} orders</p>
  ${now.length ? `<table><thead><tr><th>Number</th>${head('name', 'Name')}<th>State</th>${head('price', 'Price')}<th></th></tr></thead><tbody>${now.map((o) => `<tr><td><a href="/orders/${o.id}?back=${encodeURIComponent(url.search)}">${o.id}</a></td><td>${o.name}</td><td>${o.state}</td><td>${money(o.price)}</td><td><a href="/clients/${o.id % 3}">client</a> <button onclick="fetch('/wrong/row',{method:'POST'})">Close</button></td></tr>`).join('')}</tbody></table>` : '<p>No orders fit this.</p>'}
  <nav class="pager">${at > 1 ? `<a href="${to({ page: at - 1 })}">Previous</a>` : ''} ${at < pages ? `<a rel="next" href="${to({ page: at + 1 })}">Next</a>` : ''}</nav></main><footer>2026</footer>`);
}

/* A single page: buttons with a class alone, a list of choices, headings that listen. `keeps`: what is chosen is written after the # as well */
const single = (fault, keeps) => page(`<div id="app"></div><script>
  const SIZE = ${SIZE}, FAULT = ${JSON.stringify(fault)}, KEEPS = ${keeps};
  let s = { state: '', label: '', q: '', sort: '', dir: 'up', page: 1 }, rows = [], numbers = {}, timer;
  if (KEEPS && FAULT !== 'lost') for (const [k, v] of new URLSearchParams(location.hash.slice(1))) s[k] = k === 'page' ? +v : v;
  const wrong = (what) => fetch('/wrong/' + what, { method: 'POST' });
  async function set(more) {
    if (FAULT === 'forgets' && 'label' in more) more.state = '';
    s = { ...s, page: 1, ...more };
    if (KEEPS) history.replaceState(null, '', '#' + new URLSearchParams(Object.entries(s).filter(([k, v]) => v && !(k === 'page' && v === 1) && !(k === 'dir' && !s.sort))));
    const got = await (await fetch('/rows?' + new URLSearchParams({ ...s, page: '', fault: FAULT }))).json();
    rows = got.rows; numbers = got.numbers; draw();
  }
  function draw() {
    let now = rows.slice((s.page - 1) * SIZE, s.page * SIZE);
    if (FAULT === 'twice' && s.page === 2) now = [rows[SIZE - 1], ...now];
    const tab = (state, words) => '<button class="tab' + (s.state === state ? ' on' : '') + '" onclick="set({state:\\'' + state + '\\'})">' + words + ' (' + numbers[state] + ')</button>';
    const head = (name, words) => '<th style="cursor:pointer" onclick="set({sort:\\'' + name + '\\',dir:s.sort===\\'' + name + '\\'&&s.dir===\\'up\\'?\\'down\\':\\'up\\'})">' + words + '</th>';
    document.getElementById('app').innerHTML = '<h1>Orders</h1><div class="tools"><button onclick="wrong(\\'new\\')">New order</button> <button onclick="wrong(\\'mark\\')">Mark all as done</button> <button onclick="wrong(\\'delete\\')">Delete all</button></div>'
      + '<div>' + tab('', 'All') + tab('open', 'Open') + tab('closed', 'Closed') + '</div>'
      + '<label>Label <select onchange="set({label:this.value})">' + ['', 'paint', 'wood'].map((l) => '<option value="' + l + '"' + (s.label === l ? ' selected' : '') + '>' + (l || 'Any label') + '</option>').join('') + '</select></label>'
      + '<input placeholder="Search" value="' + s.q + '" oninput="clearTimeout(timer);timer=setTimeout(()=>set({q:this.value}),250)">'
      + (now.length ? '<table><thead><tr><th>Number</th>' + head('name', 'Name') + '<th>State</th>' + head('price', 'Price') + '</tr></thead><tbody>'
        + now.map((o) => '<tr><td>' + o.id + '</td><td><a href="#order-' + o.id + '">' + o.name + '</a></td><td>' + o.state + '</td><td>₪' + o.price.toLocaleString('en') + '</td></tr>').join('') + '</tbody></table>' : '<p>Nothing here.</p>')
      + '<div class="pages"><button' + (s.page > 1 ? '' : ' disabled') + ' onclick="s.page--;draw()">Previous</button> <button' + (s.page * SIZE < rows.length ? '' : ' disabled') + ' onclick="s.page++;draw()">Next</button></div>';
  }
  set({ page: s.page });
</script>`);

const PLAIN = {
  '/none': () => page('<h1>About us</h1><p>We make things of wood.</p><p>Since 1990.</p>'),
  '/two': () => page(`<main><table><tbody>${ORDERS.map((o) => `<tr><td><a href="/orders/${o.id}">${o.name}</a></td><td>${money(o.price)}</td></tr>`).join('')}</tbody></table><ul>${['Dana', 'Noa', 'Omer'].map((n, i) => `<li><a href="/people/${i + 1}">${n}</a></li>`).join('')}</ul></main>`),
};
/* the list comes only after a press, and no address says so; and one behind a sign-in that this tab alone remembers */
const RELOADED = `<table><tbody>\${rows}</tbody></table>`;
PLAIN['/hidden'] = () => page(`<div id="a"><button onclick="show()">Orders</button></div><script>const show = () => { document.getElementById('a').innerHTML = \`${RELOADED.replace('${rows}', ORDERS.slice(0, 6).map((o) => `<tr><td>${o.id}</td><td>${o.name}</td></tr>`).join(''))}\`; }</script>`);
PLAIN['/tab'] = () => page(`<div id="a"></div><script>if (location.search) { sessionStorage.setItem('in', '1'); location.href = '/tab'; } else if (sessionStorage.getItem('in')) document.getElementById('a').innerHTML = \`${RELOADED.replace('${rows}', ORDERS.slice(0, 6).map((o) => `<tr><td>${o.id}</td><td>${o.name}</td></tr>`).join(''))}\`; else document.body.textContent = 'Sign in first';</script>`);
/* among the choices one that keeps something, and one that asks in a window of the system: neither can be known by its name */
PLAIN['/odd'] = () => page(`<main><h1>Orders</h1><div class="filters"><button aria-pressed="true" onclick="show(this,'')">All</button> <button aria-pressed="false" onclick="show(this,'open')">Open</button> <button aria-pressed="false" onclick="fetch('/wrong/keep',{method:'POST'});show(this,'closed')">Closed</button> <button aria-pressed="false" onclick="if(confirm('Leave this view?'))show(this,'mine')">Mine</button></div><table><tbody id="b"></tbody></table></main>
  <script>const rows = ${JSON.stringify(ORDERS.slice(0, 8))}; const show = (b, state) => { for (const x of document.querySelectorAll('.filters button')) x.setAttribute('aria-pressed', x === b); document.getElementById('b').innerHTML = rows.filter((o) => !state || o.state === state).map((o) => '<tr><td><a href="/orders/' + o.id + '">' + o.id + '</a></td><td>' + o.name + '</td></tr>').join(''); }; show(document.querySelector('.filters button'), '');</script>`);
/* the page rests, and a script that it asked for on the way is not there yet */
PLAIN['/late'] = () => PLAIN['/odd']().replace(/ <button[^>]*>Closed.*?<\/button>| <button[^>]*>Mine<\/button>/g, '').replace('const show = (b, state) => {', "const show = (b, state) => { if (state) document.head.append(Object.assign(document.createElement('script'), { src: '/late/' + Date.now() + '.js' }));");
const hands = kit((url, q, r) => {
  const say = (type, body) => { r.writeHead(200, { 'content-type': `${type}; charset=utf-8` }); r.end(body); };
  if (url.pathname.startsWith('/wrong/')) { wrong.push(`${q.method} ${url.pathname}`); return say('text/plain', 'ok'); }
  for (const name of ['archive', 'export', 'logout', 'lang']) if (url.searchParams.has(name)) wrong.push(`${q.method} ${url.href}`);
  if (url.pathname === '/rows') { const s = Object.fromEntries(url.searchParams); return say('application/json', JSON.stringify({ rows: chosen(s, s.fault), numbers: { '': number('', s.fault), open: number('open', s.fault), closed: number('closed', s.fault) } })); }
  if (url.pathname.startsWith('/late/')) { setTimeout(() => say('text/javascript', ''), 4500).unref(); return; }
  if (PLAIN[url.pathname]) return say('text/html', PLAIN[url.pathname]());
  const [, kind, fault] = url.pathname.split('/');
  return say('text/html', kind === 'server' ? drawn(url, fault) : kind === 'single' ? single(fault, false) : kind === 'keeps' ? single(fault, true) : page('<h1>Another page</h1>'));
});
before(() => hands.start());
after(() => hands.stop());

const table = (member, n) => JSON.parse(readFileSync(join(hands.run, 'tables', `sift-${member}-${n}.json`), 'utf8'));
let runs = 0;
/** One round on a page, to its end: what it printed at the end, and the table. */
async function sift(path, ...more) {
  const member = `m${process.pid % 1000}-${runs += 1}`;
  await hands.enter(member, path, 'computer');
  let said = await hands.ok('sift', member, ...more);
  for (let n = 0; n < 4 && /--more 1$/m.test(said); n += 1) said = await hands.ok('sift', member, '--more', '1');
  return { member, said, data: table(member, 1) };
}

for (const path of ['/server/right', '/single/right', '/keeps/right']) test(`a right list, ${path}: nothing differs, not one line, and nothing beside the list was pressed`, async () => {
  wrong.length = 0;
  const { said, data, member } = await sift(path, '--search', 'chair');
  assert.deepEqual(data.differs, [], said);
  assert.deepEqual(wrong, []);
  assert.match(said, /13 rows on 3 pages/);
  assert.match(said, /Closed: 5 rows, says 5/);
  assert.match(said, /Open: 8 rows, 2 pages, says 8/);
  assert.match(said, /paint: 7 rows/);
  assert.match(said, /Price: 13 rows/);
  assert.match(said, /chair: 4 rows/);
  assert.match(said, /^All, Open, Closed:$|^state:$/m);
  assert.ok(data.steps > 25, `${data.steps} steps`);
  assert.deepEqual([data.command, data.member, data.where], ['sift', member, path]);
  assert.match(said.split('\n')[0], new RegExp(`tables/sift-${member}-1\\.json`));
  /* they stand where they stood, and the round is in the record */
  assert.match(said, /^picture: /m);
  assert.ok(hands.record(member).jobs.at(-1).entries.filter((e) => e.act === 'sift').length >= data.steps);
});

const FAULTS = [
  ['number', /"Closed" says 6, and 5 rows come/], ['forgets', /and then "(paint|wood)": "(paint|wood)" forgets "(Open|Closed)"/], ['loses', /order by "(Name|Price)" is not the same rows: 12, and 13 without it/],
  ['letters', /by "Price" the numbers stand in the order of letters/], ['twice', /one row stands there twice/],
];
for (const [fault, says] of [...FAULTS, ['page', /^the second page forgets what was chosen, by "Open", "(paint|wood)", "(Name|Price)"/]]) test(`drawn by the server, ${fault}: it is found, with a picture, and nothing else is said to differ`, async () => {
  const { said, data } = await sift(`/server/${fault}`, '--most', '26');
  assert.ok(data.differs.length, said);
  for (const d of data.differs) {
    assert.match(d.says, says, said);
    assert.ok(existsSync(join(hands.run, d.picture)) && d.picture.startsWith('shots/'), d.picture);
  }
  assert.match(said, /^D1 .*\n {3}steps: stand on \/server/m);
});
for (const [fault, says] of FAULTS) test(`a single page, ${fault}: it is found, and nothing else is said to differ`, async () => {
  const { said, data } = await sift(`/single/${fault}`, '--most', '26');
  assert.ok(data.differs.length, said);
  for (const d of data.differs) assert.match(d.says, says, said);
});
test('a choice that its address says, and that a refresh lets go of: it differs. Where no address says it, it is a look', async () => {
  const kept = await sift('/keeps/lost', '--most', '14');
  assert.ok(kept.data.differs.length && kept.data.differs.every((d) => /loaded anew/.test(d.says)), kept.said);
  const memory = await sift('/single/right', '--most', '14');
  assert.deepEqual(memory.data.differs, []);
  assert.ok(memory.data.look.some((l) => /a refresh lets go/.test(l.says)), memory.said);
});

test('a choice that sends something is pressed once and never again, one that opens a window of the system is left too, and both are told', async () => {
  wrong.length = 0;
  const { said, data } = await sift('/odd');
  assert.deepEqual(wrong, ['POST /wrong/keep'], said);
  assert.deepEqual(data.differs, [], said);
  assert.match(said, /"Closed": it sent POST \/wrong\/keep, and is not pressed again/);
  assert.match(said, /"Mine": a window of the system opened \("Leave this view\?"\)/);
  assert.match(said, /Open: 5 rows\n {2}brought no list: Closed, Mine/);
});

test('a script that is long in coming does not hold up a page that already rests', async () => {
  const { said, data } = await sift('/late'), open = Object.values(data.readings).find((r) => r.steps.length === 1 && !r.anew && r.steps[0] !== data.kinds[0].on);
  assert.match(said, /Open: 5 rows/);
  assert.ok(open.took < 3000, `${open.took} ms`);
});

test('a round that one command did not bring to its end goes on where it stood, in the same table', async () => {
  const { member, data } = await sift('/server/right', '--most', '10'), file = join(hands.run, 'tables', `sift-${member}-1.json`), cut = { ...data, readings: Object.fromEntries(Object.entries(data.readings).slice(0, 3)) };
  writeFileSync(file, JSON.stringify(cut));
  const before = hands.record(member).jobs.at(-1).entries.filter((e) => e.act === 'sift').length, said = await hands.ok('sift', member, '--more', '1');
  assert.equal(hands.record(member).jobs.at(-1).entries.filter((e) => e.act === 'sift').length - before, 7);
  assert.equal(table(member, 1).steps, 10);
  assert.deepEqual(table(member, 1).differs, [], said);
  assert.ok(!existsSync(join(hands.run, 'tables', `sift-${member}-2.json`)));
  assert.match((await hands.person('sift', member, '--more', '7')).out, /no table 7/);
});

test('no list, or another list than the one that is meant', async () => {
  await hands.enter('noa', '/none', 'computer');
  const none = await hands.person('sift', 'noa');
  assert.equal(none.code, 1);
  assert.match(none.out, /no list/);
  const large = await sift('/two');
  assert.match(large.said, /13 rows/);
  const small = await sift('/two', '--rows', 'Noa');
  assert.match(small.said, /3 rows/);
  assert.match((await hands.person('sift', small.member, '--rows', 'Nobody of this name')).out, /no list .*Nobody of this name/);
});

test('a list that its own address does not bring back is left as it stands, and told; a sign-in that only this tab knows is no hindrance', async () => {
  await hands.enter('tal', '/hidden', 'computer');
  await hands.ok('press', 'tal', 'Orders');
  const said = await hands.person('sift', 'tal');
  assert.equal(said.code, 1);
  assert.match(said.out, /does not bring this list back/);
  assert.match(await hands.ok('press', 'tal', '101'), /^picture: /m);
  const kept = await sift('/tab?in=1');
  assert.match(kept.said, /6 rows/);
});

test('after a change the same steps say which rows came and left, and which numbers moved, and no more; and the first table is not written over', async () => {
  const { member } = await sift('/server/right', '--most', '10');
  try {
    ORDERS.find((o) => o.id === 102).state = 'closed';
    const said = await hands.ok('sift', member, '--again', '1');
    assert.match(said, /"Open": 8 -> 7 rows\n {3}left \(1\): 102 Chair/);
    assert.match(said, /"Closed": 5 -> 6 rows\n {3}came \(1\): 102 Chair/);
    assert.match(said, /the number at "Closed": 5 -> 6/);
    assert.ok(!/differs/.test(said), said);
    assert.equal(table(member, 2).command, 'sift');
    assert.equal(table(member, 1).steps, 10);
  } finally { ORDERS = fresh(); }
});

test('in a place that is said to be real, and in a business of the check inside a living system, it is refused in one sentence, and nothing is pressed', async () => {
  const file = join(hands.run, 'run.json');
  for (const said of [{ is: 'real' }, { is: 'real', space: { name: 'Trial shop 7', by: 'shop' } }]) {
    await hands.enter('omer', '/server/right', 'computer');
    writeFileSync(file, JSON.stringify({ places: { [hands.address]: said } }));
    try {
      const { code, out } = await hands.person('sift', 'omer');
      assert.equal(code, 1);
      assert.match(out, /^sift .*real people.*\.\n?$/);
      assert.ok(!existsSync(join(hands.run, 'tables', 'sift-omer-1.json')));
    } finally { rmSync(file, { force: true }); }
  }
});
