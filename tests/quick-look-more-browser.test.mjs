// The quick look in a browser, the second part: sums, what opens on a low phone, a count of a visitor that goes out twice, a refusal for haste, and the phone of the other maker.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import http from 'node:http';
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { openBrowser } from '../skills/quick-look/scripts/lib/browser.mjs';

const base = realpathSync(mkdtempSync(path.join(tmpdir(), 'quick more בדיקה ')));
const page = (body, { style = '', attrs = '' } = {}) => `<!doctype html><html ${attrs}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>x</title><style>body{font:16px/1.4 sans-serif;margin:16px;background:#fff;color:#111}button,input,select{font:inherit;min-height:44px}td,th{padding:4px 8px}${style}</style></head><body>${body}</body></html>`;
const table = (head, rows, foot) => `<table><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}<tr>${foot.map((c) => (Array.isArray(c) ? `<td colspan="${c[1]}">${c[0]}</td>` : `<td>${c}</td>`)).join('')}</tr></table>`;
const stack = (rows) => `<div class="sum">${rows.map(([a, b]) => `<div style="display:flex;justify-content:space-between"><span>${a}</span><b>${b}</b></div>`).join('')}</div>`;
const LINES = [['Rice', '2', '₪35.00', '₪70.00'], ['Oil', '1', '₪41.50', '₪41.50'], ['Salt', '3', '₪4.00', '₪12.00']], HEAD = ['What', 'How many', 'Price', 'Sum'];
const sheet = (rows, high) => `<button aria-haspopup="dialog" onclick="document.querySelector('.sheet').hidden=false">Filter</button><div class="sheet" hidden role="dialog" aria-label="Filter" style="position:fixed;left:0;right:0;top:0;background:#fff;${high}">${'<label style="display:block;height:60px"><input type="checkbox"> One of them</label>'.repeat(rows)}<button>Show the results</button></div>`;

let hurry = 0;
const PAGES = {
  '/sum': () => page(`<h1>Order</h1>${table(HEAD, LINES, [['Total', 3], '₪133.50'])}`),
  '/sum-he': () => page(`<h1>חשבונית</h1>${table(['מה', 'סכום'], [['אורז', '1,200.00 ₪'], ['שמן', '300.00 ₪']], ['סה״כ', '1,560.00 ₪'])}`, { attrs: 'dir="rtl" lang="he"' }),
  '/sum-stack': () => page(`<h1>Basket</h1>${stack([['Rice', '₪70.00'], ['Oil', '₪41.50'], ['Delivery', '₪25.00'], ['Total', '₪111.50']])}${stack([['Rice', '₪70.00'], ['Oil', '₪41.50'], ['Delivery', '₪25.00'], ['Total', '₪129.90']])}`),
  /* right sums, and things that only look like a sum: a part of a list, an average, cards of numbers, tax that is told and not added, a discount, a column of prices */
  '/sum-not': () => page(`<h1>Order</h1>${table(HEAD, LINES, [['Total', 3], '₪123.50'])}${table(['What', 'Sum'], [['Rice', '₪100.00'], ['Oil', '₪50.00']], ['Total with VAT 18%', '₪177.00'])}
    ${table(['Name', 'Rate'], [['A', '40%'], ['B', '20%']], ['Total', '31%'])}${table(['Name', 'Sum'], [['A', '10'], ['B', '20']], ['Average', '15'])}
    ${stack([['Rice', '₪70.00'], ['Oil', '₪41.50'], ['Coupon', '₪11.50'], ['Delivery', '₪25.00'], ['Of it VAT', '₪19.07'], ['Total', '₪125.00']])}
    ${stack([['Today', '₪300'], ['An average basket', '₪75'], ['Total this year', '₪9,100']])}
    <div class="cards"><p>Orders <b>₪300</b></p><p>Total <b>₪9,000</b></p></div>`),
  '/sum-part': () => page(`<h1>Orders</h1>${table(['Order', 'Sum'], [['1001', '₪100.00'], ['1002', '₪50.00']], ['Total', '₪4,410.00'])}<nav><a href="?page=2">2</a> <a href="?page=3">3</a> <a href="?page=2" rel="next">Next</a></nav>`),

  '/low': () => page(`<h1>Goods</h1>${sheet(9, '')}`),
  '/low-not': () => page(`<h1>Goods</h1>${sheet(9, 'max-height:100vh;overflow:auto')}`),
  '/low-short': () => page(`<h1>Goods</h1>${sheet(3, '')}`),

  '/twice': () => page('<h1>Shop</h1><script>window.dataLayer=[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","G-AAAA1111");gtag("config","G-AAAA1111")</script>'),
  '/twice-pixel': () => page('<h1>Shop</h1><script>window.fbq=function(){fbq.queue.push(arguments)};fbq.queue=[];fbq("init","1");fbq("track","PageView");fbq("track","PageView")</script>'),
  '/twice-own': () => page('<h1>Shop</h1><script>for(const i of [1,2])fetch("/api/track",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({event:"page_view",page:"/"})})</script>'),
  '/twice-not': () => page('<h1>Shop</h1><script>window.dataLayer=[{event:"gtm.js"}];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","G-AAAA1111");gtag("config","AW-22222");gtag("event","view_item",{id:1});gtag("event","view_item",{id:2});dataLayer.push({event:"seen",item:1},{event:"seen",item:2});window.fbq=function(){fbq.queue.push(arguments)};fbq.queue=[];fbq("init","1");fbq("init","2");fbq("track","PageView");for(const page of ["/a","/b"])fetch("/api/track",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({event:"seen",page})})</script>'),

  '/live': () => page('<h1>Live</h1><p id="s"></p><script>const w=new WebSocket(`ws://${location.host}/ws`);w.onopen=()=>{s.textContent="It is open"};w.onclose=()=>{s.textContent="Total: NaN"}</script>'),
  '/closed': () => page('<h1>Not for you</h1><p>Ask your manager.</p>'),
  '/human': () => page('<h1>One moment</h1><p>Verify you are human by completing the action below.</p>'),
  '/asks-much': () => page('<h1>Calls</h1><script>fetch("/api/much")</script>'),
};
const lines = new Set(), sockets = new Set();
const server = http.createServer((q, r) => {
  lines.add(q.url);
  const at = q.url.split('?')[0], say = (code, body, more) => { r.writeHead(code, { 'content-type': 'text/html; charset=utf-8', ...more }); r.end(body); };
  if (at === '/away' || at === '/away-later') return say(302, '', { location: at === '/away' ? `${OUT}/x` : '/away' });
  if (at === '/sent-on') return say(302, '', { location: '/sum' });
  if (at === '/hurry') { hurry += 1; return say(429, page('Slow down'), { 'retry-after': '2' }); }
  if (at === '/api/much') return say(429, '{}');
  if (at.startsWith('/api/')) return say(200, '{}', { 'content-type': 'application/json' });
  return PAGES[at] ? say(['/closed', '/human'].includes(at) ? 403 : 200, PAGES[at]()) : say(404, page('<h1>None</h1>'));
});
server.on('upgrade', (q, socket) => {
  lines.add(q.url);
  sockets.add(socket);
  socket.on('error', () => undefined);
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(`${q.headers['sec-websocket-key']}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64')}\r\n\r\n`);
});
const outsideGot = [], outside = http.createServer((q, r) => { outsideGot.push(q.url); r.end('x'); });
let OUT = '';
let IN = '', browser = null, count = 0;
before(async () => {
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  IN = `http://127.0.0.1:${server.address().port}`;
  await new Promise((done) => outside.listen(0, '127.0.0.1', done));
  OUT = `http://127.0.0.1:${outside.address().port}`;
  browser = await openBrowser({ folder: base, origins: [IN] });
});
after(async () => { await browser?.close(); outside.closeAllConnections(); outside.close(); server.closeAllConnections(); server.close(); sockets.forEach((x) => x.destroy()); rmSync(base, { recursive: true, force: true }); });
async function see(url, { device = 'phone', opens = false } = {}) {
  const name = `m${count += 1}`;
  await browser.enter({ name, device, address: `${IN}/`, places: { [IN]: { level: 'trial' } } });
  try {
    const seen = await browser.visit({ name, url: IN + url });
    return opens ? await browser.visit({ name, url: IN + url, press: seen.opens[0] }) : seen;
  } finally { await browser.leave(name); }
}
const whats = async (url, more) => (await see(url, more)).odd.map((o) => o.what);

test('a total that no way of adding its lines gives: in a table, in an invoice in Hebrew, in the summary of a basket', async () => {
  const one = (await see('/sum')).odd;
  assert.deepEqual(one.map((o) => o.kind), ['sum']);
  assert.match(one[0].words, /133\.50/);
  assert.match(one[0].words, /123\.50/, 'and what the lines come to');
  assert.equal((await see('/sum-he')).odd.filter((o) => o.kind === 'sum').length, 1);
  const stacks = (await see('/sum-stack')).odd.filter((o) => o.kind === 'sum');
  assert.equal(stacks.length, 1);
  assert.match(stacks[0].words, /129\.90/);
});

test('a sum that is right, one that a tax or a discount explains, and what only looks like one are told nothing', async () => {
  assert.deepEqual(await whats('/sum-not'), []);
  assert.deepEqual(await whats('/sum-part'), [], 'the lines are one page of many');
});

test('what opens on a low phone: told when its last button cannot be reached, and not when it scrolls or fits', async () => {
  assert.deepEqual((await see('/low', { opens: true })).odd.map((o) => o.kind), ['low']);
  assert.deepEqual(await whats('/low-not', { opens: true }), []);
  assert.deepEqual(await whats('/low-short', { opens: true }), []);
  assert.deepEqual(await whats('/low', { opens: true, device: 'computer' }), []);
});

test('the same count of a visitor twice for one opening of a page: told of the makers of counts and of a count of its own, and not of two that differ', async () => {
  for (const url of ['/twice', '/twice-pixel', '/twice-own']) assert.deepEqual((await see(url)).odd.map((o) => o.kind), ['counted'], url);
  assert.deepEqual(await whats('/twice-not'), []);
});

test('a refusal for haste is ours: known by its number, by a page that asks for a human, and by a call; a plain refusal is none', async () => {
  assert.deepEqual((await see('/hurry')).haste, { wait: 2 });
  assert.ok((await see('/human')).haste);
  assert.ok((await see('/asks-much')).haste);
  assert.equal((await see('/closed')).haste, undefined);
  assert.equal((await see('/sum')).haste, undefined);
});

test('the phone of the other maker: judged by the same list when its browser is there, and its lack is known as such', async (t) => {
  let other;
  try { other = await openBrowser({ folder: base, origins: [IN], engine: 'webkit' }); } catch (error) { assert.equal(error.missing, true, error.message); return t.skip('WebKit is not installed here'); }
  try {
    await other.enter({ name: 'x-iphone', device: 'iphone', address: `${IN}/`, places: { [IN]: { level: 'trial' } } });
    const seen = await other.visit({ name: 'x-iphone', url: `${IN}/sum` });
    assert.deepEqual([seen.status, seen.odd.map((o) => o.kind)], [200, ['sum']]);
    assert.equal((await other.visit({ name: 'x-iphone', url: `${IN}/sum-not` })).odd.length, 0);
    assert.deepEqual((await other.visit({ name: 'x-iphone', url: `${IN}/live` })).odd, [], 'a line that stays open does');
    assert.ok(lines.has('/ws'));
    assert.deepEqual((await other.visit({ name: 'x-iphone', url: `${IN}/sent-on` })).odd.map((o) => o.kind), ['sum']);
    for (const way of ['/away', '/away-later']) assert.equal((await other.visit({ name: 'x-iphone', url: IN + way })).outside.length, 1, way);
    assert.deepEqual(outsideGot, [], 'where a server sends on is held outside here too');
    await assert.rejects(other.enter({ name: 'y-iphone', device: 'iphone', address: `${IN}/`, places: { [IN]: { level: 'look' } } }), /place for trying/);
    assert.deepEqual([...lines].filter((l) => !l.startsWith('/')), [], 'the server is asked by its path, as by every browser');
  } finally { await other.close(); }
});

test('a browser that is not installed is said to be missing, and nothing is installed for it', async () => {
  const kept = process.env.PLAYWRIGHT_BROWSERS_PATH;
  process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(base, 'no browsers');
  try { await assert.rejects(openBrowser({ folder: base, origins: [IN], engine: 'webkit' }), (error) => error.missing === true); } finally { if (kept === undefined) delete process.env.PLAYWRIGHT_BROWSERS_PATH; else process.env.PLAYWRIGHT_BROWSERS_PATH = kept; }
});
