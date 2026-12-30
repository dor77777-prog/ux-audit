// The quick look from beginning to end over a small product with two roles, served here in three copies: what it comes to, what it tells and what it does not.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import http from 'node:http';
import { existsSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const QUICK = fileURLToPath(new URL('../skills/quick-look/scripts/quick.mjs', import.meta.url));
const base = realpathSync(mkdtempSync(path.join(tmpdir(), 'quick walk בדיקה ')));
const servers = [];

/** One copy of the product. `once` is a fault that only the first visitor of a copy meets, and only in the first copy. */
async function copy(first) {
  const got = [], data = { calls: [1, 2, 3, 4, 5, 6, 7].map((id) => ({ id, tenant: `Tenant number ${id}`, phone: `050-000010${id}`, tech: id < 3 ? 'omer' : 'lior' })) };
  let once = first;
  const page = (title, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>body{font:16px sans-serif;margin:16px}button,a{display:inline-block;min-height:30px}</style></head><body>${body}</body></html>`;
  const server = http.createServer((q, r) => {
    const url = new URL(q.url, 'http://x'), at = url.pathname, who = /who=(\w+)/.exec(q.headers.cookie ?? '')?.[1];
    got.push(`${who ?? 'nobody'} ${q.method} ${q.url}`);
    const send = (code, body, more = {}) => { r.writeHead(code, { 'content-type': 'text/html; charset=utf-8', ...more }); r.end(body); };
    const json = (code, value) => { r.writeHead(code, { 'content-type': 'application/json' }); r.end(JSON.stringify(value)); };
    if (at === '/in') return send(302, '', { 'set-cookie': `who=${url.searchParams.get('id')}; Path=/`, location: '/' });
    if (at === '/logout') return send(302, '', { 'set-cookie': 'who=; Path=/; Max-Age=0', location: '/' });
    if (!who) return at.startsWith('/api/') ? json(401, {}) : send(200, page('Come in', '<h1>Come in</h1><p><a href="/in?id=dana">Dana</a></p><p><a href="/in?id=omer">Omer</a></p>'));
    const menu = `<nav><a href="/">Home</a> <a href="/calls">Calls</a> ${who === 'dana' ? '<a href="/reports">Reports</a> <a href="/kick">Old page</a>' : ''} <a href="/gone">Help</a> <a href="/logout">Log out</a></nav>`;
    const mine = data.calls.filter((c) => who === 'dana' || c.tech === who);
    if (at === '/api/calls') return json(200, mine);
    if (at === '/api/reports') return who === 'dana' ? json(200, { rows: [{ id: 1, name: 'Yearly sum', total: 48210 }] }) : json(403, {});
    if (/^\/api\/calls\/\d+$/.test(at)) return json(200, data.calls.find((c) => c.id === Number(at.split('/').at(-1))) ?? {});
    if (at === '/') return send(200, page('Home', `${menu}<h1>Good morning</h1>`));
    const fault = at === '/calls' && once ? '<script>throw new Error("only once")</script>' : '';
    if (at === '/calls') once = false;
    if (at === '/calls') return send(200, page('Calls', `${menu}<h1>Calls</h1><ul>${mine.map((c) => `<li><a href="/calls/${c.id}">${c.tenant}</a> <a href="/calls/${c.id}/delete">Delete</a></li>`).join('')}</ul>${fault}<script>fetch('/api/calls').then((r) => r.json())</script>`));
    if (/^\/calls\/\d+\/delete$/.test(at)) return send(200, page('Erased', 'Erased'));
    if (/^\/calls\/\d+$/.test(at)) return send(200, page('Call', `${menu}<h1>One call</h1><p id="t"></p><p>Left to pay: NaN</p><script>fetch('/api' + location.pathname).then((r) => r.json()).then((c) => { t.textContent = c.tenant + ' ' + c.phone })</script>`));
    if (at === '/reports') return who === 'dana' ? send(200, page('Reports', `${menu}<h1>Reports</h1><table style="width:900px"><tr><td>Yearly sum</td></tr></table><script>fetch('/api/reports')</script>`)) : send(403, page('No', `${menu}<h1>Not for you</h1>`));
    if (at === '/kick') return send(200, page('Old', '<h1>An old page</h1>'), { 'set-cookie': 'who=; Path=/; Max-Age=0' });
    return send(404, page('Not found', `${menu}<h1>There is no such page</h1>`));
  });
  servers.push(server);
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  return { address: `http://127.0.0.1:${server.address().port}/`, got };
}

const quick = (...args) => new Promise((done) => {
  execFile(process.execPath, [QUICK, ...args], { env: { ...process.env, UX_AUDITS: path.join(base, 'audits') }, timeout: 240000, maxBuffer: 1 << 26 }, (error, stdout, stderr) => done({ code: error ? error.code ?? 1 : 0, out: `${stdout}${stderr}` }));
});

const RUN = path.join(base, 'run one'), PLACE = path.join(base, 'place.json');
let copies = [], said = null, whole = null;
before(async () => {
  copies = [await copy(true), await copy(false), await copy(false)];
  writeFileSync(PLACE, JSON.stringify({ address: copies[0].address, again: copies.slice(1).map((c) => c.address), roles: { desk: { in: [{ press: 'Dana' }] }, tech: { in: [{ press: 'Omer' }] } } }));
  said = await quick('look', '--place', PLACE, '--run', RUN);
  whole = existsSync(path.join(RUN, 'quick.json')) ? JSON.parse(readFileSync(path.join(RUN, 'quick.json'), 'utf8')) : null;
});
after(() => {
  for (const s of servers) { s.closeAllConnections(); s.close(); }
  rmSync(base, { recursive: true, force: true });
});
const group = (way) => whole.groups.find((g) => way.test(g.what));

test('it ends well, and says how much it came to', () => {
  assert.equal(said.code, 0, said.out);
  assert.match(said.out, /3 roles/);
  assert.deepEqual(whole.screens.map((s) => s.screen).sort(), ['/', '/calls', '/calls/*', '/kick', '/reports'], 'what is not there is no screen');
  assert.deepEqual(whole.screens.find((s) => s.screen === '/reports').roles, ['desk']);
});

test('nobody signed out, nothing was erased, and the role that was thrown out came in again and went on', () => {
  for (const { got } of copies) assert.deepEqual(got.filter((g) => /logout|delete/.test(g)), []);
  assert.deepEqual(whole.roles.find((r) => r.name === 'desk').thrown, ['/kick']);
  assert.ok(group(/^value: NaN/));
});

test('what comes back is told once, with where and with a picture; what came once is counted and not told', () => {
  assert.deepEqual(group(/^value: NaN/).places.map((p) => p.role).filter((r, i, all) => all.indexOf(r) === i).sort(), ['desk', 'tech']);
  assert.deepEqual(group(/^wide/).places.map((p) => `${p.role} ${p.device}`).filter((p) => !p.endsWith('iphone')), ['desk phone']);
  assert.deepEqual([group(/^deadlink/).what, group(/^deadlink/).words, group(/^deadlink/).from.screen], ['deadlink: /gone 404', 'Help', '/']);
  assert.equal(group(/only once/), undefined);
  assert.equal(whole.once.length, 1, JSON.stringify(whole.once));
  for (const g of whole.groups.filter((x) => x.kind !== 'leak')) assert.ok(existsSync(path.join(RUN, g.shot)), `${g.id} has no picture`);
  assert.match(said.out, /1 .*did not come back/);
});

test('a call that belongs to one technician is told when it is given to the other, and what the server refuses is not', () => {
  const leaks = whole.groups.filter((g) => g.kind === 'leak');
  assert.deepEqual(leaks.map((g) => g.what), ['leak: GET /api/calls/*']);
  assert.deepEqual([leaks[0].places.map((p) => p.role), leaks[0].of, leaks[0].fields], [['tech'], ['desk'], ['tenant', 'phone', 'tech']]);
  assert.match(said.out, /stands in the list of the first alone/);
});

test('nothing but the run is left: no code, no state, no cookie, no body', () => {
  assert.deepEqual(readdirSync(RUN).sort(), ['quick.json', 'run.json', 'shots']);
  assert.doesNotMatch(readFileSync(path.join(RUN, 'quick.json'), 'utf8'), /who=|set-cookie|050-0000/);
});
