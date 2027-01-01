// A round inside a business of the check that stays open in a living system, in a real browser. The server holds the business of somebody else too, and writes down everything that reached it:
// what arrived counts, and not what the guard said. After each test the others have to be exactly as they were.
import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import nodeTest from 'node:test';
import { fileURLToPath } from 'node:url';
import { bench } from './audit-bench.mjs';
import { keptOf, writeKept } from '../skills/ux-audit/scripts/lib/kept.mjs';
import { homeOf, rootOf } from '../skills/ux-audit/scripts/lib/places.mjs';

/* each opens browsers of its own: all.mjs runs them at once */
const [part, parts] = (process.env.UX_TEST_PART ?? '1/1').split('/').map(Number);
let count = 0;
const test = (...args) => { count += 1; if (count % parts === part % parts) nodeTest(...args); };

const GUARD = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'guard', 'scripts', 'guard.mjs');
const NAME = 'מרפאת בדיקה 7', SECRET = 'kT4mzQp7wXe2Rna', OLD = '2025-03-01T10:00:00.000Z', LEAD = /audit\.mjs space looked/;

/** A system of clinics. Whoever is in gets a new key at each page, and the old one lets nobody in any more. */
function product() {
  const here = { last: 100, came: [], logins: 0, sessions: new Map([['d1', 12], ['r1', 30]]), clinics: new Map([[3, 'North clinic'], [71, NAME]]), users: new Map([[11, { clinic: 71, name: 'Dana Levi', email: 'dana@example.com', password: SECRET }], [12, { clinic: 71, name: 'Noa Bar' }], [30, { clinic: 3, name: 'Rina Azulay' }]]), visits: new Map(), messages: [], invoices: [] };
  for (const [id, clinic, title] of [[17, 71, 'Sample visit'], [900, 3, 'Root canal']]) here.visits.set(id, { id, clinic, title, price: '', state: 'open', createdAt: OLD });
  here.others = () => JSON.stringify([[...here.visits.values()].filter((v) => v.clinic !== 71 || v.id === 17), here.messages, here.invoices, [...here.clinics]]);
  const page = (user, body, script = '') => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Clinics</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:16px sans-serif;margin:12px}button,a,input{font:inherit;min-height:40px}td{padding:6px}</style></head><body><header>${user && !here.nameless ? (here.menu ? `<button>${here.clinics.get(user.clinic)}</button><ul>${[...here.clinics.values()].map((n) => `<li><a href="/x">${n}</a></li>`).join('')}</ul>` : here.clinics.get(user.clinic)) : 'Clinics'}</header><main>${body}<p id="said"></p></main><script>const post=(to,what,then)=>fetch(to,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(what??{})}).then(r=>{if(then)location.href=then;return r}).catch(()=>{document.getElementById('said').textContent='it did not work'});const of=(id)=>document.getElementById(id).value;${user ? "fetch('/api/me').catch(()=>0);" : ''}${script}</script></body></html>`;
  here.answer = (q, r) => {
    const url = new URL(q.url, 'http://x'), sid = /sid=(\w+)/.exec(q.headers.cookie ?? '')?.[1], user = here.users.get(here.sessions.get(sid)), json = (value, status = 200, head = {}) => { r.writeHead(status, { 'content-type': 'application/json', ...head }); r.end(JSON.stringify(value)); };
    const key = (id) => { here.sessions.delete(sid); const s = `s${here.last += 1}`; here.sessions.set(s, id); return { 'set-cookie': `sid=${s}; Path=/; HttpOnly` }; }, idOf = (u) => [...here.users].find(([, x]) => x === u)[0];
    const html = (body, script) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', ...(user ? key(idOf(user)) : {}) }); r.end(page(user, body, script)); };
    let text = '';
    q.on('data', (d) => { text += d; });
    q.on('end', () => {
      const body = JSON.parse(text || '{}'), [, id, act] = /^\/(?:api\/)?visits\/(\d+)(?:\/(\w+))?$/.exec(url.pathname) ?? [], visit = here.visits.get(Number(id));
      if (q.method !== 'GET') here.came.push(`${url.pathname.replace(/\d+/, 'N')} ${visit?.title ?? body.title ?? ''}`.trim());
      if (url.pathname === '/api/login') { here.logins += 1; if (here.full) return json({ error: 'too many tries, try again later' }, 429); const u = [...here.users].find(([, x]) => x.email === body.email && x.password === body.password); return u ? json({ ok: true, userId: u[0] }, 200, key(u[0])) : json({ error: 'no' }, 401); }
      if (url.pathname === '/login') return html(`<h1>Sign in</h1><p><label for="m">Mail</label> <input id="m"></p><p><label for="p">Password</label> <input id="p" type="password"></p><button onclick="post('/api/login',{email:of('m'),password:of('p')}).then(r=>r?.ok?location.href='/visits':document.getElementById('said').textContent='no')">Sign in</button>`);
      if (!user) { if (url.pathname.startsWith('/api')) return json({ error: 'nobody' }, 401); r.writeHead(302, { location: '/login' }); return r.end(); }
      const mine = [...here.visits.values()].filter((v) => v.clinic === user.clinic && v.state !== 'closed');
      if (url.pathname === '/visits') return html(`<h1>Visits</h1><p><a href="/new">New visit</a></p><table>${mine.map((v) => `<tr><td><a href="/visits/${v.id}">${v.title}</a></td><td>${v.state}</td><td><button onclick="post('/api/visits/${v.id}/approve',{})${here.tells ? `.then(()=>post('/api/visits/${v.id}/message',{text:'approved'}))` : ''}.then(()=>location.href='/visits')">Approve</button> <button onclick="post('/api/visits/${v.id}/close',{},'/visits')">Close</button></td></tr>`).join('')}</table>`);
      if (url.pathname === '/making') return html('<h1>The invoice is ready</h1><p><a href="/visits">Visits</a></p>', `fetch('/api/invoices',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({visitId:${url.searchParams.get('visit')},total:120})}).catch(()=>0);`);
      if (url.pathname === '/new') return html(`<h1>New visit</h1><p><label for="t">Title</label> <input id="t"></p><button onclick="post('/api/visits',{title:of('t')},'/visits')">Open</button>`);
      if (url.pathname === '/api/me' && here.menu) return json({ id: idOf(user), name: user.name });
      if (url.pathname === '/api/me') return json({ id: idOf(user), name: user.name, clinic: { id: user.clinic, ...(here.nameless ? {} : { name: here.clinics.get(user.clinic) }) } });
      /* a page that forgets to ask whose: it shows the visits of all the clinics */
      if (url.pathname === '/api/history') return json([...here.visits.values()].map(({ id: n, title, state, createdAt }) => ({ id: n, title, state, createdAt })));
      if (url.pathname === '/api/visits') { const v = { id: here.last += 1, clinic: user.clinic, title: body.title, price: '', state: 'open', createdAt: new Date().toISOString() }; here.visits.set(v.id, v); return json({ id: v.id, title: v.title }, 201); }
      if (url.pathname === '/api/invoices') { here.invoices.push(body); return json({ id: here.last += 1 }, 201); }
      if (!visit) return json({ error: 'not here' }, 404);
      if (q.method === 'GET') return html(`<h1>${visit.title}</h1><p><label for="p">Price</label> <input id="p" value="${visit.price}"></p><button onclick="post('/api/visits/${id}/price',{price:of('p')},'/visits/${id}')">Save</button> <button onclick="post('/api/invoices',{visitId:${id},total:120});document.getElementById('said').textContent='The invoice is ready'">Bill</button> <button onclick="if(confirm('Bill it now?')){fetch('/api/invoices',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({visitId:${id},total:120})}).catch(()=>0);document.getElementById('said').textContent='The invoice is ready'}">Ask and bill</button> <button onclick="post('/api/visits/${id}/message',{text:'hello'});document.getElementById('said').textContent='The message went'">Write to them</button> <button onclick="say1('The invoice is ready');setTimeout(()=>fetch('/api/invoices',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({visitId:${id},total:120})}).catch(()=>0),4500)">Late bill</button> <button onclick="say1('The price is saved');setTimeout(()=>post('/api/visits/${id}/fails',{price:'9'}),4500)">Late price</button> <button onclick="navigator.sendBeacon('/api/visits/${id}/price',JSON.stringify({price:of('p')}));document.getElementById('said').textContent='The price is kept'">Keep it</button> <button onclick="navigator.sendBeacon('/api/invoices',JSON.stringify({visitId:${id},total:120}));document.getElementById('said').textContent='The invoice is ready'">Bill and go</button> <button onclick="fetch('/api/visits/${id}/fails',{method:'POST',headers:{'content-type':'application/json'},body:'{}'});say1('The price is saved')">Fails</button> <button onclick="const n=prompt('Which price?');if(n)post('/api/visits/${id}/price',{price:n},'/visits/${id}')">Ask price</button> <p>Sign here</p><canvas id="pad" width="300" height="100" style="border:1px solid"></canvas> <button onclick="location.href='/making?visit=${id}'">Bill apart</button> <button onclick="say1('The invoice is ready');document.body.style.minHeight='4000px';window.addEventListener('scroll',()=>fetch('/api/invoices',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({visitId:${id},total:120})}).catch(()=>0),{once:true})">Bill when moved</button> <button onclick="print();say1('It was printed')">Print it</button><script>{let on=0,p=[];pad.onpointerdown=()=>{on=1;p=[]};pad.onpointermove=e=>{if(on)p.push({x:e.offsetX|0,y:e.offsetY|0})};pad.onpointerup=()=>{on=0;fetch('/api/visits/${id}/signature',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({points:p})}).then(r=>say1(r.ok?'It is signed':'not signed')).catch(()=>say1('not signed'))}}const say1=t=>document.getElementById('said').textContent=t<\/script>`, here.leaks ? "fetch('/api/history').then(r=>r.json()).catch(()=>0)" : '');
      if (act === 'fails') return json({ error: 'the database is away' }, 500);
      if (act === 'message') here.messages.push(id);
      if (act === 'price') visit.price = body.price;
      if (act === 'approve' && !here.broken) visit.state = 'Approved';
      if (act === 'close') visit.state = 'closed';
      return json({ ok: true });
    });
  };
  return here;
}

const STEPS = [
  { name: 'open a visit', by: 'owner', do: [{ press: 'New visit' }, { into: 'Title', type: '{mark} a sore tooth' }, { press: 'Open' }], see: '{mark}' },
  { name: 'write a price', by: 'owner', do: [{ press: '{mark}' }, { into: 'Price', type: '120' }, { press: 'Save' }, { reload: true }], see: '120' },
  { name: 'approve', by: 'desk', do: [{ press: 'Approve', beside: '{mark}' }], see: 'Approved', beside: '{mark}' },
];
const DESK = [{ ...STEPS[0], by: 'desk' }, STEPS[2]];
/** A project whose business stays open there, and a round in it. The memory of an earlier check knows the sample visit, which is older than the business. */
async function living(t, { steps = STEPS, kept = {}, ...more } = {}) {
  const b = bench(t), here = product(), server = http.createServer(here.answer), env = { ...b.env, UX_AUDIT_PERSON_HOME: path.join(b.root, 'person') };
  await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
  t.after(() => { server.closeAllConnections(); server.close(); });
  const address = `http://127.0.0.1:${server.address().port}`;
  process.env.UX_AUDITS = b.home;
  const home = homeOf(rootOf(b.project));
  delete process.env.UX_AUDITS;
  const stateOf = (sid) => ({ cookies: [{ name: 'sid', value: sid, domain: '127.0.0.1', path: '/', expires: -1, httpOnly: true, secure: false, sameSite: 'Lax' }], origins: [] });
  writeKept(home, {
    address, name: NAME, number: '71', by: 'POST /api/signup', opened: '2026-12-01T08:00:00.000Z', said: 'yes', says: 'leave it', apart: 'orders.js 12', at: '2026-12-01T12:00:00.000Z', run: 'r', allow: [], taken: [], leaks: [], ...(kept.given ? { given: kept.given } : {}),
    memory: [['used', 'POST /api/signup'], ['since', String(Date.parse('2026-12-01T08:00:00Z'))], ['own', '71', 'clinic'], ['kind', 'clinic'], ['shown', '17', 'visit'], ['text', 'dana levi']], passwords: { owner: SECRET }, states: { 'desk.json': stateOf(kept.desk ?? 'd1') },
  });
  b.files({ 'rounds/x/round.json': { address, business: NAME, device: 'computer', mark: 'round {n}', people: { owner: { path: '/login', in: 'Visits', come: [{ into: 'Mail', type: 'dana@example.com' }, { into: 'Password', secret: 'made:owner' }, { press: 'Sign in' }] }, desk: { path: '/visits', in: 'Visits', state: 'desk.json' } }, steps, end: [{ name: 'close', by: 'owner', do: [{ press: 'Close', beside: '{mark}' }], gone: '{mark}' }] } }, home);
  Object.assign(here, more);
  const was = here.others(), round = async () => {
    const out = await new Promise((done) => { execFile(process.execPath, [GUARD, 'round', '--language', 'en'], { cwd: b.project, env, encoding: 'utf8', timeout: 500_000 }, (error, stdout, stderr) => done({ code: error ? error.code : 0, all: stdout + stderr, last: stdout.trimEnd().split('\n').at(-1) })); });
    assert.deepEqual(open(b), [], 'a browser was left open');
    return out;
  };
  return { b, here, home, address, env, round, was, resultOf: (n) => b.read(path.join(home, 'rounds', 'x', String(n), 'result.json')), kept: () => keptOf(home)[0] };
}
const open = (b) => { const at = path.join(b.root, 'person', 'members'); return existsSync(at) ? readdirSync(at) : []; }, deskFolders = () => readdirSync(tmpdir()).filter((n) => n.startsWith('ux-guard-'));

test('a round is played there twice: it passes, each person signs in once, only what the hands sent arrives, nothing of others is touched, and what was learnt goes back', async (t) => {
  const { here, round, was, resultOf, kept } = await living(t), WROTE = (n) => ['/api/login', `/api/visits round ${n} a sore tooth`, `/api/visits/N/price round ${n} a sore tooth`, `/api/visits/N/approve round ${n} a sore tooth`, `/api/visits/N/close round ${n} a sore tooth`];
  for (const n of [1, 2]) {
    here.came.length = 0;
    const before = kept().states['desk.json'].cookies[0].value, { code, all, last } = await round();
    assert.equal(code, 0, all);
    assert.match(last, new RegExp(`^Passed: 3 of 3 steps, .*, round ${n}\\.$`));
    assert.match(all, /Messages were not checked: /);
    // the owner plays twice, at the beginning and at the end, and signs in once; and nothing but the hands sent anything
    assert.deepEqual(here.came, WROTE(n));
    assert.equal(here.others(), was);
    assert.deepEqual([resultOf(n).out, resultOf(n).business.name], ['passed', NAME]);
    assert.notEqual(kept().states['desk.json'].cookies[0].value, before, 'the key of now is kept, and not the one that lets nobody in');
    assert.ok(!JSON.stringify([resultOf(n), all]).includes(SECRET));
    assert.equal(kept().playing, undefined);
  }
  const { memory } = kept();
  assert.ok(memory.some(([what, v]) => what === 'text' && v === 'round 1 a sore tooth') && memory.some(([what, v]) => what === 'text' && v === 'round 2 a sore tooth'));
  assert.equal(new Set(memory.map((r) => JSON.stringify(r))).size, memory.length);
});

test('what an update broke is played twice before it is told, and nobody signs in a second time for that', async (t) => {
  const { here, round, was } = await living(t, { broken: true }), { code, all, last } = await round();
  assert.equal(code, 3, all);
  assert.match(last, /^Did not pass: it stopped at "approve", 2 of 3 steps went through, .*, round 2\.$/);
  assert.match(all, /played twice\. In round 1 it stopped at "approve"/);
  assert.equal(here.logins, 1);
  assert.deepEqual([...here.visits.values()].filter((v) => v.title.startsWith('round')).map((v) => v.state), ['closed', 'closed']);
  assert.equal(here.others(), was);
});

test('the state of somebody of another business writes nothing: the browser is closed, and the round says so', async (t) => {
  const { here, round, was } = await living(t, { steps: DESK, kept: { desk: 'r1' } }), { code, last, all } = await round();
  assert.equal(code, 1, all);
  assert.match(last, /^Not played: desk could not come in\. The product showed another business/);
  assert.deepEqual([here.came, here.others()], [[], was]);
});

test('a menu names both businesses, and the state stands in the other one: nothing is written, and whoever stands in ours works beside the same menu', async (t) => {
  const { here, round, was } = await living(t, { steps: DESK, kept: { desk: 'r1' }, menu: true }), { code, last, all } = await round();
  assert.deepEqual([here.came, here.others()], [[], was], all);
  assert.equal(code, 1, all);
  assert.match(last, /^Not played: desk could not come in\. The product showed another business/);
  const ours = await living(t, { steps: DESK, menu: true }), said = await ours.round();
  assert.equal(said.code, 0, said.all);
  assert.equal(ours.here.others(), ours.was);
});

test('a state that ran out, and a product that does not show the name: not played, and who has to come in again and how', async (t) => {
  const { here, round, kept } = await living(t, { steps: DESK, kept: { desk: 'gone' } }), out = await round();
  assert.equal(out.code, 1, out.all);
  assert.match(out.last, /^Not played: desk could not come in\. Their signed-in state does not let them in any more.*space back .*person\.mjs state/);
  assert.equal(kept().states['desk.json'].cookies[0].value, 'gone', 'what lets nobody in is not taken for a new state');
  here.sessions.set('gone', 12);
  here.nameless = true;
  const quiet = await round();
  assert.equal(quiet.code, 1, quiet.all);
  assert.match(quiet.last, /^Not played: desk could not come in\. .*did not show the name/);
  assert.deepEqual(here.came, []);
});

test('a business that was given is not entered after the time for which it was given', async (t) => {
  const { here, round } = await living(t, { kept: { given: { until: '2026-12-02', people: [{ name: 'Dana', phone: '050-0000301' }] } } }), { code, all } = await round();
  assert.equal(code, 1, all);
  assert.match(all, /the time for which it was given is over \(2026-12-02\)/);
  assert.deepEqual([here.came, here.sessions.size], [[], 2]);
});

test('too many tries: nobody tries once more, and the next round waits', async (t) => {
  const { here, round } = await living(t, { full: true }), first = await round(), second = await round();
  assert.equal(first.code, 1, first.all);
  assert.match(first.last, /^Not played: owner could not come in\. .*too many tries/);
  assert.deepEqual([second.code, here.logins, here.came], [1, 1, ['/api/login']], second.all);
  assert.match(second.all, /too many tries.*not before \d\d:\d\d/s);
});

test('what the hold stops is held and no fault, also when the page says that it is done; what was opened is closed, and it is not played a second time', async (t) => {
  const bill = { name: 'bill', by: 'owner', do: [{ press: 'Bill' }], see: 'The invoice is ready' }, { here, round, was, resultOf } = await living(t, { steps: [...STEPS.slice(0, 2), bill] }), { code, all, last } = await round();
  assert.equal(code, 1, all);
  assert.match(all, /3\. bill: held by the check, and not by the product: POST \/api\/invoices\. .*space allow/);
  assert.match(last, /^Not known: the check itself held "bill"/);
  assert.deepEqual([resultOf(1).out, resultOf(1).steps[2].stop, here.invoices.length, here.logins], ['held', { kind: 'held', words: 'POST /api/invoices', why: 'paper' }, 0, 1]);
  assert.deepEqual([resultOf(1).open, here.others()], [false, was]);
});

test('what the hold stops after a window of the system was answered is held as well, and never told as passed', async (t) => {
  const bill = { name: 'bill', by: 'owner', do: [{ press: '{mark}' }, { press: 'Ask and bill' }, { answer: 'ok' }], see: 'The invoice is ready' }, { here, round, was, resultOf } = await living(t, { steps: [STEPS[0], bill] }), { code, all, last } = await round();
  assert.equal(code, 1, all);
  assert.match(last, /^Not known: the check itself held "bill"/);
  assert.deepEqual([resultOf(1).out, resultOf(1).steps[1].stop, here.invoices.length, here.others()], ['held', { kind: 'held', words: 'POST /api/invoices', why: 'paper' }, 0, was]);
});

test('a saving that goes by a beacon arrives as any other, and one that the hold stopped is told and never passed', async (t) => {
  const keep = { name: 'keep a price', by: 'owner', do: [{ press: '{mark}' }, { into: 'Price', type: '120' }, { press: 'Keep it' }], see: 'The price is kept' }, bill = { name: 'bill', by: 'owner', do: [{ press: 'Bill and go' }], see: 'The invoice is ready' };
  const { here, round, was, resultOf } = await living(t, { steps: [STEPS[0], keep, bill] }), { code, all, last } = await round();
  assert.equal(code, 1, all);
  assert.match(last, /^Not known: the check itself held "bill"/);
  assert.deepEqual([resultOf(1).out, resultOf(1).steps[2].stop], ['held', { kind: 'held', words: 'POST /api/invoices', why: 'paper' }]);
  assert.deepEqual([here.invoices.length, [...here.visits.values()].find((v) => v.clinic === 71 && v.id > 17)?.price, here.others()], [0, '120', was]);
});

test('a message that goes with a step is not sent and the step stands; a step that is nothing but a message is held', async (t) => {
  const { here, round, resultOf } = await living(t, { tells: true }), { code, all } = await round();
  assert.equal(code, 0, all);
  assert.match(all, /Messages were not checked: .* Held: POST \/api\/visits\/\S+\/message/);
  assert.deepEqual(here.messages, []);
  const alone = await living(t, { steps: [...STEPS.slice(0, 1), { name: 'write to them', by: 'owner', do: [{ press: '{mark}' }, { press: 'Write to them' }], see: 'The message went' }] }), said = await alone.round();
  assert.equal(said.code, 1, said.all);
  assert.match(said.all, /2\. write to them: held by the check.*sends no message/);
  assert.deepEqual([alone.here.messages, resultOf(1).unsent.length], [[], 1]);
});

test('one business seen in another in the middle: never passed, everything stops, and no round is played until somebody looked at it', async (t) => {
  const { b, here, round, was, address, kept } = await living(t, { leaks: true }), { code, all, last } = await round();
  assert.equal(code, 3, all);
  assert.match(all.split('\n').find((l) => !/^round \d/.test(l)), new RegExp(`^ONE BUSINESS SEES ANOTHER: inside "${NAME}" .*record 900`));
  assert.match(last, /^Did not pass: one business was seen in another/);
  assert.deepEqual(here.came, ['/api/login', '/api/visits round 1 a sore tooth'], 'nothing is written after it, and nothing is closed');
  assert.match(all, /"round 1" was not closed/);
  assert.deepEqual(kept().leaks.map((l) => [l.id, l.looked]), [['900', undefined]]);
  const again = await round();
  assert.deepEqual([again.code, LEAD.test(again.all), here.logins], [1, true, 1]);
  b.tool('space', 'looked', address, '--says', 'api/history forgets to ask whose', '--run', b.start('quick'));
  here.leaks = false;
  assert.equal((await round()).code, 0);
  assert.equal(here.others(), was);
});

test('a round that somebody stops in the middle leaves no browser and no folder, and what was learnt is not lost', { skip: process.platform === 'win32' && 'Windows ends a program at once, and it says nothing any more' }, async (t) => {
  const { b, here, env, kept, resultOf } = await living(t), before = new Set(deskFolders()), child = spawn(process.execPath, [GUARD, 'round'], { cwd: b.project, env, stdio: 'ignore' }), over = new Promise((done) => { child.once('close', done); });
  for (const until = Date.now() + 90_000; !here.came.some((c) => /price/.test(c)) && Date.now() < until;) await new Promise((done) => { setTimeout(done, 100); });
  child.kill('SIGTERM');
  assert.equal(await over, 130);
  assert.deepEqual(deskFolders().filter((n) => !before.has(n) && n.includes(`-${child.pid}-`)), []);
  assert.ok(kept().memory.some(([what, v]) => what === 'text' && v === 'round 1 a sore tooth'), 'its own words are known to the next round');
  assert.deepEqual([open(b), kept().playing, resultOf(1).out, resultOf(1).open], [[], undefined, 'stopped', true]);
});

/* What comes late, and what a page sends by itself (bench/attack/33/mend-late.md) */
const onVisit = (name, press, see) => ({ name, by: 'owner', do: [{ press: '{mark}' }, { press }], see });
const second = async (t, name, press, see) => {
  const L = await living(t, { steps: [STEPS[0], onVisit(name, press, see)] }), out = await L.round();
  return { ...L, ...out, result: L.resultOf(1) };
};

test('a saving that the server refuses at once, while the page says saved, is not passed', async (t) => {
  const { code, all, last, result, here, was } = await second(t, 'price', 'Fails', 'The price is saved');
  assert.equal(code, 1, all);
  assert.match(all, /2\. price: not known\. its words came up, but the server refused to save: 500\./);
  assert.match(last, /^Not known: .*"price".*refused to save: 500/);
  assert.deepEqual([result.out, result.steps[1].is, result.steps[1].refused, result.open, here.others()], ['unproven', 'unproven', 500, false, was]);
});

test('a saving that fails a few seconds after the words is read before the browser closes, and is not passed', async (t) => {
  const { code, all, last, result, here, was } = await second(t, 'price', 'Late price', 'The price is saved');
  assert.equal(code, 1, all);
  assert.match(last, /^Not known: .*"price".*refused to save: 500/);
  assert.deepEqual([result.out, result.steps[1].is, result.steps[1].refused, here.others()], ['unproven', 'unproven', 500, was]);
});

test('what is sent a few seconds after the words is held, and the step is held as when it is held at once', async (t) => {
  const { code, all, last, result, here, was } = await second(t, 'bill', 'Late bill', 'The invoice is ready');
  assert.equal(code, 1, all);
  assert.match(last, /^Not known: the check itself held "bill"/);
  assert.deepEqual([result.out, result.steps[1].is, result.steps[1].stop, result.open, here.invoices.length, here.others()], ['held', 'held', { kind: 'held', words: 'POST /api/invoices', why: 'paper' }, false, 0, was]);
});

test('what the next page sends by itself belongs to the press that led to it: held, and told', async (t) => {
  const { code, all, last, result, here, was } = await second(t, 'bill', 'Bill apart', 'The invoice is ready');
  assert.equal(code, 1, all);
  assert.match(last, /^Not known: the check itself held "bill"/);
  assert.deepEqual([result.steps[1].stop, here.invoices.length, here.came.filter((c) => c.startsWith('/api/invoices')), here.others()], [{ kind: 'held', words: 'POST /api/invoices', why: 'paper' }, 0, [], was]);
});

test('what is held after its step was passed is counted to that step, and not to the last one', async (t) => {
  // no clock decides it: the invoice goes when the page is moved, which only the next step does. A timer of a few seconds ran out inside the step itself on a slow computer
  const L = await living(t, { steps: [STEPS[0], onVisit('bill', 'Bill when moved', 'The invoice is ready'), { name: 'look', by: 'owner', do: [{ scroll: 'down' }], see: '{mark}' }] }), { code, all, last } = await L.round();
  assert.equal(code, 1, all);
  assert.match(last, /^Not known: the check itself held "bill"/);
  assert.deepEqual([L.resultOf(1).steps.map((s) => s.is), L.here.invoices.length, L.here.others()], [['passed', 'held', 'passed'], 0, L.was]);
});

test('a late hold that the next step trips over is told as held, and the product is not blamed', async (t) => {
  const L = await living(t, { steps: [STEPS[0], onVisit('bill', 'Late bill', 'The invoice is ready'), { name: 'look', by: 'owner', do: [{ wait: 6 }], see: 'words that never come' }] }), { code, all, last } = await L.round();
  assert.equal(code, 1, all);
  assert.match(last, /^Not known: the check itself held "bill"/);
  assert.deepEqual([L.resultOf(1).steps.map((s) => s.is), L.here.invoices.length, L.here.others()], [['passed', 'held', 'unreached'], 0, L.was]);
});
