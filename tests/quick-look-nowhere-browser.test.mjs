// A way that is not there, in products that answer 200 to everything and draw "not found" themselves: told of a link that a person meets, and of nothing else.
// Four small products, each looked over from beginning to end on a phone by somebody who did not sign in.
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { look } from '../skills/quick-look/scripts/lib/look.mjs';
import { readPlace } from '../skills/quick-look/scripts/lib/place.mjs';
import { groupsInWords } from '../skills/quick-look/scripts/lib/words.mjs';

const base = realpathSync(mkdtempSync(path.join(tmpdir(), 'quick nowhere אין דף '))), servers = [];
after(() => { for (const s of servers) { s.closeAllConnections(); s.close(); } rmSync(base, { recursive: true, force: true }); });

const HEAD = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>x</title><style>body{font:16px sans-serif;margin:16px}a,button,input{display:inline-block;min-height:32px;margin:4px}label{display:block}</style></head><body>';
let count = 0;
async function lookOver({ html, answer = () => null, code = '' }) {
  const got = [], server = http.createServer((q, r) => {
    got.push(q.url);
    const said = answer(new URL(q.url, 'http://x').pathname) ?? { status: 200, body: html };
    r.writeHead(said.status, { 'content-type': 'text/html; charset=utf-8' }); r.end(said.body);
  });
  servers.push(server);
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const folder = path.join(base, `product ${count += 1}`), file = path.join(folder, 'place.json');
  mkdirSync(path.join(folder, 'code'), { recursive: true });
  writeFileSync(path.join(folder, 'code', 'app.js'), code);
  writeFileSync(file, JSON.stringify({ address: `http://127.0.0.1:${server.address().port}/`, project: 'code' }));
  const made = await look({ place: readPlace(file), run: path.join(folder, 'run'), minutes: 3, most: 40, devices: ['phone'], say: () => undefined });
  return { made, got, dead: made.groups.filter((g) => g.kind === 'deadlink'), screens: made.screens.map((s) => s.screen) };
}

test('a product with "#/…" that draws "not found" itself: the link that leads nowhere is told, with where it stands and what it says; what a page handles by itself and what was only read in the code are not', async () => {
  const { made, dead, screens } = await lookOver({
    code: "go('#/class'); go('#/receipt'); go('#/calls');",
    html: `${HEAD}<a class="skip" href="#main">To the content</a><nav><a href="#/">Home</a> <a href="#/calls">Calls</a> <a href="#panel" id="help">Help</a> <a href="#/window" id="window">Open a window</a></nav><main id="main"></main><div id="more"></div><script>
      const pages = { '#/': '<h1>Good morning</h1><p>Two calls wait for you today.</p>', '#/calls': '<h1>Calls</h1><ul><li>A tap that drips</li></ul><p><a href="#/prices-of-2019">Prices of last year</a></p>' };
      const draw = () => { document.querySelector('main').innerHTML = pages[location.hash || '#/'] ?? '<h1>Page not found</h1><p><a href="#/">To the first page</a></p>'; };
      for (const [name, words] of [['help', 'Call us at the desk'], ['window', 'A window that opens here']]) document.getElementById(name).addEventListener('click', (e) => { e.preventDefault(); document.getElementById('more').textContent = words; });
      document.querySelector('.skip').addEventListener('click', (e) => { e.preventDefault(); document.querySelector('main').tabIndex = -1; document.querySelector('main').focus(); });
      addEventListener('hashchange', draw); draw();</script></body></html>`,
  });
  assert.deepEqual(dead.map((g) => [g.what, g.words, g.from.screen, g.from.title]), [['deadlink: /#/prices-of-2019 draws "not found"', 'Prices of last year', '/#/calls', 'Calls']]);
  assert.deepEqual(screens, ['/', '/#/calls']);
  assert.match(groupsInWords(made), /"Prices of last year" on the screen \/#\/calls/);
  assert.doesNotMatch(JSON.stringify(made), /nth-of-type|"link":/);
});

test('a product with ways of its own and one page for all of them: also when "not found" says the address, and not when a link works by pressing and only its address does not open', async () => {
  const { dead, screens } = await lookOver({
    answer: (at) => (at === '/deep' ? { status: 404, body: `${HEAD}<h1>404</h1></body></html>` } : null),
    html: `${HEAD}<nav><a href="/">Home</a> <a href="/calls">Calls</a> <a href="/deep">Reports</a> <a href="/lost">Archive</a></nav><main></main><script>
      const pages = { '/': '<h1>Good morning</h1><p>Two calls wait.</p>', '/calls': '<h1>Calls</h1><p>One call.</p>', '/deep': '<h1>Reports</h1><p>All of the year.</p>' };
      const draw = () => { const at = location.pathname; document.querySelector('main').innerHTML = pages[at] ?? '<h1>Nothing here</h1><p>There is no page at ' + at + '</p>'; };
      addEventListener('click', (e) => { const a = e.target.closest('a'); if (a) { e.preventDefault(); history.pushState(null, '', a.href); draw(); } }); addEventListener('popstate', draw); draw();</script></body></html>`,
  });
  assert.deepEqual(dead.map((g) => [g.what, g.words]), [['deadlink: /lost draws "not found"', 'Archive']]);
  assert.ok(!screens.includes('/lost'), String(screens));
});

test('a product that sends whatever it does not know to its first page, or to the sign-in: nothing is said of any link', async () => {
  const home = await lookOver({
    html: `${HEAD}<nav><a href="#/">Home</a> <a href="#/calls">Calls</a> <a href="#/old">Old</a></nav><main></main><script>
      const pages = { '#/': '<h1>Good morning</h1>', '#/calls': '<h1>Calls</h1><p>One call.</p>' };
      const draw = () => { document.querySelector('main').innerHTML = pages[location.hash] ?? pages['#/']; }; addEventListener('hashchange', draw); draw();</script></body></html>`,
  });
  assert.deepEqual(home.dead, []);
  const door = await lookOver({
    html: `${HEAD}<main></main><script>
      const pages = { '#/': '<h1>Good morning</h1><p><a href="#/mine">My own page</a> <a href="#/come-in">Come in</a></p>' };
      const draw = () => { document.querySelector('main').innerHTML = pages[location.hash || '#/'] ?? '<h1>Come in</h1><label>Mail <input type="email"></label><button>Send me a code</button>'; }; addEventListener('hashchange', draw); draw();</script></body></html>`,
  });
  assert.deepEqual(door.dead, []);
});
