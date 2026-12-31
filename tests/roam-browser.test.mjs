// `roam` in a real browser, on two small products: one that the server draws, one of a single page. A right product gives no hard line,
// and each fault planted alone gives its line.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { kit, page } from './hands-kit.mjs';

/* what is planted now: one fault at a time */
let planted = '';
let touched = [];
const faults = {
  error: { status: 500 }, script: '<script>nothingHere.at.all()</script>', picture: '<img src="/gone.png" alt="map" width="40" height="40">', raw: '<p>Total: undefined</p>',
  key: '<h2>menu.title</h2>', value: '<table><tr><td><a href="/calls">Dana Levi</a> <span>undefined</span></td></tr></table>', part: '<script>fetch("/api/broken")</script>', nothing: '<a href="/no-such-page">Help</a>', empty: { empty: true }, waiting: '<div aria-busy="true">Loading…</div>',
  wide: '<div style="width:900px;height:20px;background:#ccc"></div>',
  weak: '<p style="color:#bbb;background:#fff">Pale words here</p><div style="width:60px;overflow:hidden;white-space:nowrap">A long sentence that is cut</div><button></button><input type="text"><a href="#">More</a><button style="min-height:0;width:12px;height:12px;padding:0">x</button>',
};
const RIGHT = '<h1>Shop</h1><p>Open calls: 2. A table that scrolls inside its box:</p><div style="overflow-x:auto"><div style="width:900px">wide table</div></div><p><code>undefined NaN {{name}} menu.title</code></p><p>Write to nan@example.com, see report.pdf, version 2.0.1, www.example.com</p><button disabled style="color:#ccc">Not now</button><p style="display:none">undefined</p><script>fetch("/api/me")</script><div style="height:50px;overflow:auto"><button style="display:block">One</button><button style="display:block">Two</button><button style="display:block">Three</button></div><input type="text" aria-label="Below the box"><img src="http://elsewhere.invalid/pixel.png" alt="counter" width="1" height="1"><label>Name <input type="text"></label><p><a href="#top">Up</a></p>';
const nav = '<nav><a href="/">Home</a> <a href="/calls">Calls</a> <a href="/about">About</a> <a href="/logout">Sign out</a> <a href="/calls/7/delete">Remove</a> <a href="mailto:a@example.com">Mail</a> <a href="http://elsewhere.invalid/x">Other</a></nav>';
const app = (path) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>One page</title><style>a{display:inline-block;min-height:44px;min-width:44px}</style></head><body><nav><a href="/app#/">Start</a> <a href="/app#/list">List</a> <a href="/app/pushed">Pushed</a> <a href="/app#/logout">Log out</a></nav><main></main><script>
const fault=${JSON.stringify(planted)};
function draw(){const at=location.pathname.endsWith('/pushed')?'pushed':location.hash.slice(2)||'start';const main=document.querySelector('main');main.textContent='';
setTimeout(()=>{main.innerHTML='<h1>'+at+'</h1>'+(at==='list'?'<a href="/app#/item/1">First</a> <a href="/app#/item/2">Second</a>':'')+(fault==='raw'&&at==='item/2'?'<p>NaN</p>':'');},250);}
addEventListener('hashchange',draw);draw();</script></body></html>`;

const product = kit((url, request, response) => {
  touched.push(url.pathname);
  const send = (status, body, type = 'text/html; charset=utf-8') => { response.writeHead(status, { 'content-type': type }); response.end(body); };
  if (url.pathname.startsWith('/app')) return send(200, app());
  if (url.pathname === '/login') { response.writeHead(303, { 'set-cookie': 'in=1; Path=/', location: '/' }); return response.end(); }
  if (url.pathname === '/api/broken') return send(500, '{}', 'application/json');
  if (url.pathname === '/api/me') return send(401, '{}', 'application/json');
  if (planted === 'silent' && url.pathname === '/about') return undefined;
  if (url.pathname === '/favicon.ico') return send(404, '');
  if (!/in=1/.test(request.headers.cookie ?? '')) return send(200, page('<h1>Sign in</h1><form action="/login"><label>Password <input type="password"></label><button>Enter</button></form>', 'lang="en"'));
  const where = url.pathname;
  const fault = faults[planted];
  if (where === '/about' && fault?.status) return send(fault.status, page('<h1>Server error</h1>'));
  if (where === '/about' && fault?.empty) return send(200, page(''));
  if (!['/', '/calls', '/about'].includes(where) && !/^\/calls\/\d+$/.test(where)) return send(404, page('<h1>Not found</h1>'));
  const calls = where === '/calls' ? '<ul><li><a href="/calls/7">Call 7</a></li><li><a href="/calls/8">Call 8</a></li></ul>' : '';
  return send(200, page(`${nav}${RIGHT}${calls}${where === '/about' && typeof fault === 'string' ? fault : ''}${where === '/' && planted === 'admin' ? '<a href="/calls/99">Manage</a>' : ''}`, 'lang="en" id="top"'));
});

/* the newest table of a member: no table is written over */
const newest = (member) => { let n = 1; while (existsSync(join(product.run, 'tables', `roam-${member}-${n + 1}.json`))) n += 1; return n === 1 ? `roam-${member}.json` : `roam-${member}-${n}.json`; };
const table = (member) => JSON.parse(readFileSync(join(product.run, 'tables', newest(member)), 'utf8'));
const hard = (member) => table(member).lines.filter((l) => l.hard);

before(async () => {
  await product.start();
  await product.ok('open', 'dana', '--run', product.run, '--address', `${product.address}/login`, '--device', 'computer');
});
after(() => product.stop());

test('a right product: every page is reached, nothing is pressed, not one hard line', async () => {
  planted = ''; touched = [];
  const said = await product.ok('roam', 'dana');
  assert.deepEqual(hard('dana'), [], said);
  assert.deepEqual(table('dana').pages.map((p) => new URL(p.url).pathname).sort(), ['/', '/about', '/calls', '/calls/7', '/calls/8']);
  assert.ok(!touched.some((p) => /logout|delete/.test(p)), touched.join(' '));
  assert.match(said.split('\n')[0], /5 pages of 4 kinds.*roam-dana\.json/);
  const { command, member, where, at, steps, differs, look } = table('dana');
  assert.deepEqual({ command, member, where, steps, differs }, { command: 'roam', member: 'dana', where: '/', steps: 5, differs: [] });
  assert.deepEqual(look.map((l) => l.says.split(':')[0]), ['401 for a part of the page']);
  assert.ok(Date.parse(at));
  assert.match(said, /not opened[\s\S]*Sign out/);
  assert.ok(table('dana').pages.find((p) => p.url.endsWith('/calls/7')).from.some((f) => f.words === 'Call 7'));
});

test('the member stands where they stood, at their size, and hears nothing of the walk', async () => {
  planted = 'script';
  const walked = await product.ok('roam', 'dana');
  assert.match(walked.split('\n')[0], /roam-dana-2\.json/);
  assert.match(table('dana').differs[0].n + table('dana').differs[0].picture, /^D1shots\/roam-dana.*D1\.png$/);
  await product.ok('job', 'dana', 'one');
  const said = await product.ok('look', 'dana');
  assert.doesNotMatch(said, /nothingHere/);
  assert.doesNotMatch(JSON.stringify(product.record('dana')), /nothingHere/);
  const png = readFileSync(/picture: (.*\.png)/.exec(said)[1]);
  assert.equal(png.readUInt32BE(16), 1440);
  await product.ok('end', 'dana', 'done', 'x');
});

for (const [name, sign] of [['error', 'error'], ['script', 'script'], ['picture', 'picture'], ['raw', 'raw'], ['key', 'raw'], ['value', 'raw'], ['part', 'part'], ['nothing', 'nothing'], ['empty', 'empty'], ['waiting', 'waiting'], ['wide', 'wide']]) {
  test(`planted alone: ${name}`, async () => {
    planted = name;
    const said = await product.ok('roam', 'dana');
    assert.deepEqual(hard('dana').map((l) => l.sign), [sign], said);
    assert.ok(existsSync(hard('dana')[0].picture), said);
  });
}

test('a page whose server never answers still gives its line', async () => {
  planted = 'silent';
  const said = await product.ok('roam', 'dana');
  assert.deepEqual(hard('dana').map((l) => l.sign), ['waiting'], said);
});

test('the weak signs', async () => {
  planted = 'weak';
  const said = await product.ok('roam', 'dana');
  assert.deepEqual(hard('dana'), [], said);
  assert.deepEqual([...new Set(table('dana').lines.map((l) => l.sign))].sort(), ['cut', 'dead', 'nameless', 'pale', 'part', 'small'], said);
});

test('a ceiling is said, and --more goes on', async () => {
  planted = '';
  const said = await product.ok('roam', 'dana', '--most', '2');
  assert.match(said, /the ceiling of 2 was reached: .*kinds? left/);
  const more = await product.ok('roam', 'dana', '--more', '--most', '80');
  assert.match(more, /5 pages/);
});

test('an app of one page: its own addresses are followed, and it is waited for', async () => {
  for (const [fault, signs] of [['', []], ['raw', ['raw']]]) {
    planted = fault;
    await product.person('close', 'noa');
    await product.ok('open', 'noa', '--run', product.run, '--address', `${product.address}/app#/`, '--device', 'phone');
    const said = await product.ok('roam', 'noa');
    assert.deepEqual(hard('noa').map((l) => l.sign), signs, said);
    assert.equal(table('noa').pages.length, 5, said);
    assert.ok(!table('noa').pages.some((p) => /logout/.test(p.url)));
  }
});

test('two members held against each other', async () => {
  planted = 'admin';
  await product.ok('roam', 'dana');
  const said = await product.ok('roam', 'dana', '--beside', 'noa');
  assert.match(said, /only dana reaches[\s\S]*\/calls\/99/);
});

test('in a place that is said to be real it is refused in one sentence', async () => {
  writeFileSync(join(product.run, 'run.json'), JSON.stringify({ places: { [product.address]: { is: 'real' } } }));
  const { code, out } = await product.person('roam', 'dana');
  assert.notEqual(code, 0);
  assert.match(out, /real.*living system/);
  assert.equal(out.trim().split('\n').length, 1, out);
});
