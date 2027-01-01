// How long a move waits: until the page rests. A page that listens all day long for news rests like any other, and one that waits for its answer is waited for.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { kit, page } from './hands-kit.mjs';

const hands = kit((url, q, r) => {
  const at = url.pathname, html = (text) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(page(text)); };
  /* an answer that began and never ends, and one that never even begins */
  if (at === '/stream') { r.writeHead(200, { 'content-type': 'text/event-stream' }); r.write('data: 1\n\n'); return undefined; }
  if (at === '/news.worker.js') { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end("onconnect = () => { new EventSource('/stream'); }"); }
  if (at === '/late') { setTimeout(() => { r.writeHead(200); r.end('It came'); }, 3000); return undefined; }
  if (at === '/events') return html("<h1>News</h1><button>Go on</button><script>new EventSource('/stream')</script>");
  if (at === '/worker') return html("<h1>News</h1><button>Go on</button><script>new SharedWorker('/news.worker.js').port.start()</script>");
  if (at === '/read') return html("<h1>News</h1><button>Go on</button><script>fetch('/stream').then(async (a) => { for await (const x of a.body); })</script>");
  if (at === '/slow') return html("<h1>Slow</h1><p id=p>Wait</p><script>fetch('/late').then((a) => a.text()).then((t) => { p.textContent = t; })</script>");
  return html('<h1>Home</h1>');
});
const { ok } = hands;
before(() => hands.start());
after(() => hands.stop());

test('a page that listens all day long rests as soon as nothing on it moves, from the first time that it is opened', async () => {
  for (const [i, path] of ['/events', '/worker', '/read'].entries()) {
    const m = `news${i}`;
    await hands.enter(m, path, 'computer');
    const from = Date.now(), said = await ok('reload', m), took = Date.now() - from;
    assert.match(said, /page: ready/, `${path}: ${said}`);
    assert.doesNotMatch(await ok('record', m), /s to rest/, path);
    assert.ok(took < 5500, `${path}: ${took} ms`);
  }
});

test('a page that waits for its answer is waited for', async () => {
  await hands.enter('slow', '/slow', 'computer');
  const from = Date.now();
  await ok('reload', 'slow');
  assert.ok(Date.now() - from >= 3000, `${Date.now() - from} ms`);
  assert.match(await ok('record', 'slow'), /took 3\.\ds to rest/);
});
