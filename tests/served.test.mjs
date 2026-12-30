// What tells one version of a product from another, from outside: the scripts and the styles that its front page sends.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { firstServed, noteServed, updatedSince, updatesOf } from '../skills/ux-audit/scripts/lib/served.mjs';

/** A product whose files can be changed while it runs. `asked` holds the addresses that were asked for, and what came with them. */
async function product(t, files) {
  const here = { files: { ...files }, asked: [] };
  const server = http.createServer((q, r) => {
    here.asked.push({ url: q.url, method: q.method, cookie: q.headers.cookie });
    const file = here.files[q.url.split('?')[0]], body = typeof file === 'function' ? file() : file;
    if (body === undefined) { r.writeHead(404); return r.end(''); }
    if (typeof body === 'object') { r.writeHead(body.status, body.head); return r.end(body.text ?? ''); }
    r.writeHead(200, { 'content-type': q.url.endsWith('.js') ? 'text/javascript' : q.url.endsWith('.css') ? 'text/css' : 'text/html; charset=utf-8' });
    return r.end(body);
  });
  await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
  t.after(() => { server.closeAllConnections(); server.close(); });
  here.at = `http://127.0.0.1:${server.address().port}`;
  return here;
}
const PAGE = '<!doctype html><link rel="stylesheet" href="/app.css"><script src="/app.js?v=1" defer></script><p>Hello</p>';
const plain = { '/': PAGE, '/app.js': 'one()', '/app.css': 'p{}' };

test('a script with another content, and a script with another name, are another version; the same files are the same one', async (t) => {
  const p = await product(t, plain), before = await firstServed(p.at);
  assert.equal(await updatedSince(p.at, before), false);
  p.files['/app.js'] = 'two()';
  assert.equal(await updatedSince(p.at, before), true);
  p.files = { ...plain, '/': PAGE.replace('/app.js', '/app-9f3c.js'), '/app-9f3c.js': 'one()' };
  assert.equal(await updatedSince(p.at, before), true);
});

test('what differs from one moment to the next by itself is no new version: words of the page, a number behind a question mark, a script that is written anew each time', async (t) => {
  let n = 0;
  const p = await product(t, { ...plain, '/': () => `${PAGE.replace('v=1', `v=${n += 1}`)}<script src="/now.js"></script><p>${n}</p>`, '/now.js': () => `at(${n += 1})` }), before = await firstServed(p.at);
  assert.ok(before);
  assert.equal(await updatedSince(p.at, before), false);
  p.files['/app.css'] = 'p{color:red}';
  assert.equal(await updatedSince(p.at, before), true);
});

test('where nothing tells the version, or the product does not answer, nothing is claimed', async (t) => {
  const p = await product(t, { '/': '<p>no script here</p>' });
  assert.equal(await firstServed(p.at), null);
  assert.equal(await updatedSince(p.at, null), false);
  const q = await product(t, plain), before = await firstServed(q.at);
  q.files = {};
  assert.equal(await updatedSince(q.at, before), false, 'an error page in the middle of an update is no version');
  q.files = { ...plain, '/app.js': { status: 503, head: {} } };
  assert.equal(await updatedSince(q.at, before), false);
  assert.equal(await firstServed('http://127.0.0.1:9'), null);
});

test('behind the password window of the browser the version is told with the password, and the password goes nowhere else', async (t) => {
  const p = await product(t, plain), other = await product(t, plain), open = { ...p.files }, seen = [];
  const door = http.createServer((q, r) => { seen.push(q.headers.authorization); if (q.headers.authorization !== `Basic ${Buffer.from('keeper:one:two').toString('base64')}`) { r.writeHead(401); return r.end(); } const body = open[q.url.split('?')[0]]; r.writeHead(body ? 200 : 302, body ? { 'content-type': 'text/html' } : { location: `${other.at}/` }); return r.end(body ?? ''); });
  await new Promise((done) => { door.listen(0, '127.0.0.1', done); });
  t.after(() => { door.closeAllConnections(); door.close(); });
  const at = `http://127.0.0.1:${door.address().port}`;
  assert.equal(await firstServed(at), null);
  const before = await firstServed(at, 'keeper:one:two');
  assert.ok(before);
  assert.equal(await updatedSince(at, before, 'keeper:one:two'), false);
  open['/app.js'] = 'two()';
  assert.equal(await updatedSince(at, before, 'keeper:one:two'), true);
  const run = mkdtempSync(path.join(tmpdir(), 'ux-served-'));
  t.after(() => rmSync(run, { recursive: true, force: true }));
  await noteServed(run, at, Date.now(), 'keeper:one:two');
  open['/app.js'] = 'three()';
  assert.equal(await noteServed(run, at, Date.now() + 6 * 60_000, 'keeper:one:two'), true);
  assert.equal(await firstServed(`${at}/away`, 'keeper:one:two'), null);
  assert.equal(other.asked.length, 0);
});

test('it only looks: GET, nobody\'s cookies, nothing at another address, and not whither the page leads to another place', async (t) => {
  const other = await product(t, { '/x.js': 'x()', '/': PAGE }), p = await product(t, { ...plain, '/': `${PAGE}<script src="${other.at}/x.js"></script>` });
  assert.ok(await firstServed(p.at));
  assert.deepEqual([...new Set(p.asked.map((a) => a.method))], ['GET']);
  assert.ok(p.asked.every((a) => a.cookie === undefined));
  assert.equal(other.asked.length, 0);
  p.files['/'] = { status: 302, head: { location: `${other.at}/` } };
  assert.equal(await firstServed(p.at), null);
  assert.equal(other.asked.length, 0);
});

test('it follows the front page to its form of signing in, at the same place', async (t) => {
  const p = await product(t, { ...plain, '/': { status: 302, head: { location: '/login' } }, '/login': PAGE });
  assert.ok(await firstServed(p.at));
});

test('a check notes the version whenever somebody comes in, and knows between which two hours it was updated', async (t) => {
  const run = mkdtempSync(path.join(tmpdir(), 'ux served '));
  t.after(() => rmSync(run, { recursive: true, force: true }));
  const p = await product(t, plain);
  await noteServed(run, p.at, Date.UTC(2027, 0, 1, 10, 0));
  await noteServed(run, p.at, Date.UTC(2027, 0, 1, 10, 30));
  assert.deepEqual(updatesOf(run), []);
  p.files['/app.js'] = 'two()';
  assert.equal(await noteServed(run, p.at, Date.UTC(2027, 0, 1, 11, 0)), true);
  assert.equal(await noteServed(run, p.at, Date.UTC(2027, 0, 1, 11, 20)), false);
  assert.deepEqual(updatesOf(run), [{ origin: p.at, from: '2027-01-01T10:30:00.000Z', to: '2027-01-01T11:00:00.000Z' }]);
  assert.deepEqual(updatesOf(path.join(run, 'nowhere')), []);
});

test('people who come in one after the other do not ask the product again and again', async (t) => {
  const run = mkdtempSync(path.join(tmpdir(), 'ux served '));
  t.after(() => rmSync(run, { recursive: true, force: true }));
  const p = await product(t, plain), at = Date.UTC(2027, 0, 1, 10, 0);
  await noteServed(run, p.at, at);
  const asked = p.asked.length;
  await noteServed(run, p.at, at + 60_000);
  assert.equal(p.asked.length, asked);
});
