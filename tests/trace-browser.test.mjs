// `trace` in a real browser: one record in a list, on its page and in its history, as two members, before an act and after it.
import nodeTest, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { kit, page } from './hands-kit.mjs';

const [part, parts] = (process.env.UX_TEST_PART ?? '1/1').split('/').map(Number);
let count = 0;
const test = (...args) => { count += 1; if (count % parts === part % parts) nodeTest(...args); };

const faults = new Set(), posts = [], pages = [];
let orders, history;
const reset = (...names) => {
  faults.clear(); for (const n of names) faults.add(n);
  posts.length = 0; pages.length = 0;
  orders = [['Dana Example', 'Open', 120], ['Omer Sample', 'Closed', 95], ['Rina Example', 'Open', 40]].map(([name, state, total], i) => ({ id: i + 1, name, state, listed: state, total }));
  history = ['10:00 Dana Example: Open'];
};
reset();
const open = () => orders.filter((o) => (faults.has('list is late') ? o.listed : o.state) === 'Open').length;
let counted = 2;
const nav = () => `<nav><a href="/orders">Orders ${faults.has('number stays') ? counted : open()}</a> <a href="/history">History</a></nav>`;
const SPA = `<main id="m"></main><script>const go=async()=>{const all=await (await fetch('/api/orders')).json(),id=location.hash.split('/')[2],m=document.getElementById('m');if(id){const o=all.find((x)=>x.id==id);m.innerHTML='<h1>'+o.name+'</h1><dl><dt>State</dt><dd>'+o.state+'</dd></dl><button>Close it</button>'}else m.innerHTML='<h1>Orders</h1><table><tr><th>Name</th><th>State</th></tr>'+all.map((o)=>'<tr><td><a href="#/orders/'+o.id+'">'+o.name+'</a></td><td>'+o.state+'</td></tr>').join('')+'</table>'};onhashchange=go;go()</script>`;
const hands = kit((url, q, r) => {
  const at = url.pathname, role = /role=(\w+)/.exec(q.headers.cookie ?? '')?.[1] ?? 'desk', html = (text, status = 200) => { r.writeHead(status, { 'content-type': 'text/html; charset=utf-8' }); r.end(page(text)); };
  if (q.method !== 'GET') { posts.push(at); return r.end(); }
  if (at !== '/favicon.ico' && !at.startsWith('/api')) pages.push(Date.now());
  if (at === '/in') { r.writeHead(303, { location: '/orders', 'set-cookie': `role=${url.searchParams.get('as')}; path=/` }); return r.end(); }
  if (at === '/api/orders') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify(orders)); }
  if (at === '/app') return html(SPA);
  if (at === '/login') return html('<h1>Sign in</h1><p>This page is for the office</p>');
  if (at === '/orders') return html(`${nav()}<h1>Orders</h1><table><tr><th>Name</th><th>State</th><th>Total</th><th></th></tr>${orders.map((o) => `<tr><td><a href="/orders/${o.id}">${o.name}</a></td><td>${faults.has('list is late') ? o.listed : o.state}</td><td>$${o.total}.00</td><td>${o.state === 'Open' ? '<button>Cancel</button>' : ''}</td></tr>`).join('')}</table>`);
  const o = orders.find((x) => at === `/orders/${x.id}`);
  if (o && role === 'guest' && !faults.has('guest gets in')) { r.writeHead(303, { location: '/login' }); return r.end(); }
  if (o && faults.has('page breaks')) return html('<h1>Internal error</h1>', 500);
  if (o) return html(`${nav()}<h1>${o.name}</h1><dl><dt>State</dt><dd>${o.state}</dd><dt>Total</dt><dd>${o.total}</dd></dl><form><label>Note <input name="n" value="Rings twice"></label></form><button>Close it</button>${faults.has('footer times') ? `<footer><span>Page: <strong>${counted += 7}ms</strong></span></footer>` : ''}`);
  if (at === '/board') return html(`${nav()}<h1>Today</h1><section><h2>Room 1</h2>${orders.map((o) => `<a href="/orders/${o.id}" style="display:block"><strong>09:0${o.id}</strong> ${o.name}<div>Delivery</div><span>${o.state}</span></a>`).join('')}</section>`);
  /* two pages that listen all day long: an answer that began and never ends */
  if (at === '/stream') { r.writeHead(200, { 'content-type': 'text/event-stream' }); r.write('data: 1\n\n'); return undefined; }
  /* and one whose listening goes through a worker that all tabs share: the browser never says that its script has come */
  if (at === '/shared.js') { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end("onconnect = () => { new EventSource('/stream'); }"); }
  if (at === '/live3') return html(`<h1>Live</h1><ul>${orders.map((o) => `<li>${o.name}: ${o.state}</li>`).join('')}</ul><script>new SharedWorker('/shared.js').port.start()</script>`);
  if (at === '/live' || at === '/live2') return html(`<h1>Live</h1><ul>${orders.map((o) => `<li>${o.name}: ${o.state}</li>`).join('')}</ul><script>${at === '/live' ? "new EventSource('/stream')" : "fetch('/stream').then(async (a) => { for await (const x of a.body); })"}</script>`);
  /* what is asked for slowly is waited for all the same */
  if (at === '/late') { setTimeout(() => { r.writeHead(200); r.end('Dana Example: Open'); }, 3000); return undefined; }
  if (at === '/slow') return html("<h1>Slow</h1><p id=p>Wait</p><script>fetch('/late').then((a) => a.text()).then((t) => { p.textContent = t; })</script>");
  if (at === '/draft') return html("<h1>Draft</h1><label>Note <input name=n></label><script>addEventListener('beforeunload', (e) => { if (document.querySelector('input').value) { e.preventDefault(); e.returnValue = 'x'; } })</script>");
  if (at === '/gone') return html('<h1>Internal error</h1>', 500);
  if (at === '/history') return html(`${nav()}<h1>History</h1><h2>Month 12.2026</h2><h2>Since 31.12.2026</h2><h2>Year 2026</h2><ul>${history.map((l) => `<li>${l}</li>`).join('')}<li>09:00 Somebody else: Open</li></ul>`);
  return html('<h1>Not found</h1>', 404);
});
const { ok, person } = hands;
before(() => hands.start());
after(() => hands.stop());
const table = (member, n = 1) => JSON.parse(readFileSync(join(hands.run, 'tables', `trace-${member}-${n}.json`), 'utf8'));
const close = () => { orders[0].state = 'Closed'; if (!faults.has('list is late')) orders[0].listed = 'Closed'; history.push('10:20 Dana Example: Closed'); };
let members = 0;
const come = async (...names) => { reset(...names); const m = `desk${members += 1}`; await hands.enter(m, '/orders', 'computer'); return m; };
const ON = ['--on', '/orders, /orders/1, /history'];

test('a right product: its row, its page, its history, the numbers and the buttons, and nothing differs; after an act only what is different is told', async () => {
  const m = await come(), out = await ok('trace', m, 'Dana Example', ...ON), t = table(m);
  assert.deepEqual([t.command, t.member, t.where, t.steps, t.differs, t.look], ['trace', m, '/orders, /orders/1, /history', 3, [], []], out);
  assert.equal(out.split('\n')[0], `trace 1 of ${m}: RUN/tables/trace-${m}-1.json`);
  assert.match(out, /Name: Dana Example \| State: Open \| Total: \$120\.00.*\[Cancel\]/);
  assert.match(out, /its page: State: Open \| Total: 120 \| Note: Rings twice/);
  assert.match(out, /\[Close it\]/);
  assert.match(out, /numbers: Orders 2/);
  assert.match(out, new RegExp(`look ${m}$`, 'm'), 'the last picture is not what stands there now');
  assert.doesNotMatch(out, /numbers: .*(Month|Since|Year)/, 'a day and a year in a heading count nothing');
  assert.match(out, /10:00 Dana Example: Open/);
  close();
  const since = await ok('trace', m, '--again', '1'), u = table(m, 2);
  assert.deepEqual([u.differs, u.look], [[], []], since);
  assert.match(since, /\/orders, .*State: "Open" -> "Closed"/);
  assert.match(since, /Orders: 2 -> 1/);
  assert.match(since, /button went: Cancel/);
  assert.match(since, /10:20 Dana Example: Closed/);
  assert.deepEqual(posts, [], 'nothing was pressed');
  assert.equal(table(m).steps, 3, 'the first table stands as it was');
  assert.equal(hands.record(m).jobs[0].entries.filter((e) => e.act === 'trace').length >= 6, true);
});

test('a card that is one link, with the name and a box right after it, is a row', async () => {
  const m = await come(), out = await ok('trace', m, 'Dana Example', '--on', '/board'), [place] = table(m).places;
  assert.equal(place.rows.length, 1, out);
  assert.match(out, /its row: 09:01 Dana Example Open \| Delivery/);
  assert.doesNotMatch(out, /Omer|Rina/);
});

test('--again does not say again what the table before it said already', async () => {
  const m = await come(), first = await ok('trace', m, 'Dana Example', '--on', '/orders/1, /gone');
  assert.match(first, /^D1 .*\/gone/m);
  const out = await ok('trace', m, '--again', '1');
  assert.deepEqual([table(m, 2).differs, table(m, 2).stands], [[], ['trace-' + m + '-1:D1']], out);
  assert.match(out, /stands as it was said in trace 1: D1/);
});

test('a list that still shows the old state is a hard line, with its picture', async () => {
  const m = await come('list is late');
  await ok('trace', m, 'Dana Example', ...ON);
  close();
  const out = await ok('trace', m, '--again', '1'), t = table(m, 2);
  assert.equal(t.differs.length, 1, out);
  assert.match(t.differs[0].says, /\/orders.*still says "Open".*"Closed".*\/orders\/1/s);
  assert.ok(existsSync(join(hands.run, t.differs[0].picture)) && /^shots\//.test(t.differs[0].picture));
  /* two places that say two things are found without a "before" too */
  assert.equal((await ok('trace', m, 'Dana Example', ...ON), table(m, 3)).differs.length, 1);
});

test('a number that did not move is told, and is not judged', async () => {
  const m = await come('number stays');
  await ok('trace', m, 'Dana Example', ...ON);
  close();
  const out = await ok('trace', m, '--again', '1');
  assert.match(out, /did not move:.*\/orders.*Orders 2/s);
  assert.deepEqual(table(m, 2).differs, []);
});

test('what the foot of every page says of the page itself is no part of the record', async () => {
  const m = await come('footer times');
  await ok('open', 'office', '--run', hands.run, '--address', `${hands.address}/in?as=office`, '--device', 'computer');
  await ok('trace', m, 'Dana Example', '--on', '/orders/1', '--as', 'office');
  const t = table(m);
  assert.deepEqual([...t.differs, ...t.look].map((d) => d.says), []);
  assert.doesNotMatch(JSON.stringify(t.places ?? t), /\dms/);
});

test('an address that broke is a hard line', async () => {
  const m = await come('page breaks');
  await ok('trace', m, 'Dana Example', ...ON);
  assert.deepEqual(table(m).differs.map((d) => d.rule), ['broke']);
});

test('a second member: where they were led elsewhere, and a page that they may open and should not is told and not judged; whoever is not in is told too', async () => {
  const m = await come();
  await ok('open', 'guest', '--run', hands.run, '--address', `${hands.address}/in?as=guest`, '--device', 'computer');
  const out = await ok('trace', m, 'Dana Example', ...ON, '--as', 'guest, nobody');
  assert.match(out, /guest: led to \/login, "Sign in"/);
  assert.match(out, /nobody: .*not in/);
  faults.add('guest gets in');
  const since = await ok('trace', m, '--again', '1');
  assert.match(since, /\/orders\/1, guest: led to \/login.* before, and now it opened/);
  assert.deepEqual(table(m, 2).differs, []);
  assert.match((await ok('look', 'guest')), /picture/);
});

test('addresses after the "#" of a single page are loaded anew each time', async () => {
  const m = await come(), on = ['--on', '/app#/orders, /app#/orders/1'];
  assert.match(await ok('trace', m, 'Dana Example', ...on), /its page: State: Open/);
  close();
  assert.match(await ok('trace', m, '--again', '1'), /\/app#\/orders\/1, .*State: "Open" -> "Closed"/);
});

test('a page that listens all day long is read as soon as it rests, and one that waits for its answer is waited for', async () => {
  const m = await come(), from = Date.now();
  await ok('trace', m, 'Dana Example', '--on', '/live, /live2, /live3');
  assert.ok(Date.now() - from < 15000, `${Date.now() - from} thousandths`);
  assert.match(await ok('trace', m, 'Dana Example', '--on', '/slow'), /Dana Example: Open/);
});

test('whoever stands in a half filled page that asks before it is left is not held by it', async () => {
  reset();
  const m = `desk${members += 1}`;
  await hands.enter(m, '/draft', 'computer');
  await ok('press', m, 'Note');
  await ok('type', m, 'Half');
  const out = await ok('trace', m, 'Dana Example', '--on', '/orders');
  assert.doesNotMatch(out, /window of the system/);
  assert.match(out, new RegExp(`${m}: opened`));
});

test('it goes on where its time was over; an address of another place is refused; in a real place it only opens pages', async () => {
  let m = await come();
  assert.match((await person('trace', m, 'Dana', '--on', 'https://example.com/a')).out, /not an address of/);
  await person('close', '--all');
  writeFileSync(join(hands.run, 'run.json'), JSON.stringify({ places: { [hands.address]: { is: 'real', says: 'a test' } } }));
  m = 'live';
  await ok('open', m, '--run', hands.run, '--address', `${hands.address}/orders`, '--device', 'computer');
  const out = await ok('trace', m, 'Dana Example', ...ON);
  assert.match(out, /State: Open/);
  assert.deepEqual(posts, []);
});
