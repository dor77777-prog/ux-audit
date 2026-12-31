// Somebody who works in two businesses, the one of the check and a real one, in a real browser: by whatever way they are moved to the real one, nothing is written there. And the honest work of the same people in ours goes on.
// The server writes down what reached it, and into which business: that counts, and not what the hands said.
import nodeTest, { after, afterEach, before } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/* each opens browsers of its own: all.mjs runs them at once */
const [part, parts] = (process.env.UX_TEST_PART ?? '1/1').split('/').map(Number);
let count = 0;
const test = (...args) => { count += 1; if (count % parts === part % parts) nodeTest(...args); };

const PERSON = fileURLToPath(new URL('../skills/ux-audit/scripts/person.mjs', import.meta.url)), AUDIT = fileURLToPath(new URL('../skills/ux-audit/scripts/audit.mjs', import.meta.url));
const base = mkdtempSync(join(tmpdir(), 'ux switch מעבר '));
const env = { ...process.env, UX_AUDIT_PERSON_HOME: join(base, 'home'), UX_AUDIT_LANGUAGE: 'en' };
/* the one that was given to the check, the real one beside it, and the one that the check opens itself */
const OURS = 'מוסך ביקורת 3', REAL = 'מוסך הצפון', NAME = 'מוסך בדיקה 7', LONG = '7b3e9c1a-4f2d-4a8b-9c3e-1d2f3a4b5c6d';

/* THE PRODUCT. In which business somebody stands is known by the session, by the address, by a cookie, by a header or by a token */
let db, came, IN = '', server;
const reset = (more = {}) => { came = []; db = { last: 1000, garages: { 3: { id: 3, name: REAL, slug: 'north' }, 5: { id: 5, name: OURS, slug: 'bikoret3' } }, calls: [{ id: 900, garage: 3, title: 'Gear box' }, { id: 950, garage: 5, title: 'Sample' }], sessions: {}, ...more }; };
const next = () => (db.last += 1), list = (u) => u.all.map((i) => ({ id: i, name: db.garages[i].name }));
/* how `/api/me` says it */
const SHAPES = {
  plain: (u, at) => ({ id: u.id, name: u.name, garage: { id: at, name: db.garages[at].name } }),
  all: (u, at) => ({ id: u.id, name: u.name, garage: { id: at, name: db.garages[at].name }, all: list(u) }),
  current: (u, at) => ({ user: { id: u.id, name: u.name }, current_business_id: at, businesses: list(u) }),
  beside: (u, at) => ({ id: u.id, name: u.name, garage_id: at, garage: { id: at, name: db.garages[at].name } }),
  slug: (u, at) => ({ id: u.id, name: u.name, garage: db.garages[at] }),
  nobody: (u) => ({ id: u.id, name: u.name }),
};
const SCRIPT = `const Q=new URLSearchParams(location.search),H=JSON.parse(sessionStorage.getItem('H')??'{}');const say=t=>{said.textContent=t};const keep=()=>sessionStorage.setItem('H',JSON.stringify(H));
const go=async(m,u,b)=>{const r=await fetch(u,{method:m,headers:{'content-type':'application/json',...H},body:b===undefined?undefined:JSON.stringify(b)}).catch(()=>null);if(!r){say('it did not work');return null}const j=await r.json().catch(()=>({}));say('answer '+r.status);if(j.token){H.authorization='Bearer '+j.token;keep()}if(Q.get('tenant')&&j.garage){H['x-tenant-id']=String(j.garage.id);keep()}return j};
const me=async()=>{const j=await go('GET','/api/me');draw(j);return j};
const draw=j=>{const w=document.getElementById('where');if(!w||!j)return;const all=j.all??j.businesses??[],now=j.garage?.name??all.find(b=>b.id===j.current_business_id)?.name??'';if(Q.get('h')==='menu')w.innerHTML='<button>'+now+'</button><ul>'+all.map(g=>'<li>'+g.name+'</li>').join('')+'</ul>';else w.textContent=now||'-'};`;
const ACTS = {
  'Ask code': `go('POST','/api/auth/send-code',{phone:'050-'+'1111321'})`,
  'Code in': `go('POST','/api/auth/verify',{code:'123456'}).then(me)`,
  'Code only': `go('POST','/api/auth/verify',{code:'123456'})`,
  'Join now': `go('POST','/api/signup',{garage:'${NAME}',name:'Dana Levi',email:'dana@example.com',phone:'050-0000501',password:'Aa1-long'}).then(me)`,
  'Choose ours': `go('POST','/api/v1/auth/choose-business',{business_id:5}).then(me)`,
  'Ours again': `go('POST','/api/v1/auth/choose-business',{business_id:5})`,
  'Choose real': `go('POST','/api/v1/auth/choose-business',{business_id:3})`,
  'Choose real, drawn': `go('POST','/api/v1/auth/choose-business',{business_id:3}).then(me)`,
  'Choose by long number': `go('POST','/api/v1/auth/choose-business',{business_id:'${LONG}'})`,
  'Choose by slug': `go('POST','/api/v1/auth/choose-business',{business:'north'})`,
  'Choose by name': `go('POST','/api/v1/auth/choose-business',{business:'${REAL}'})`,
  'By place': `location.assign('/b/3/app'+location.search)`,
  'By name of it': `location.assign('/north/app'+location.search)`,
  'Cookie of real': `(()=>{document.cookie='ws=3; path=/';say('ws')})()`,
  'Cookie of ours': `(()=>{document.cookie='ws=5; path=/';say('ws')})()`,
  'Cookie, reloaded': `(()=>{document.cookie='ws=3; path=/';location.reload()})()`,
  'Header of real': `(()=>{H['x-tenant']='3';keep();say('head')})()`,
  'Token of real': `go('POST','/api/auth/token',{business:3})`,
  'Stored token of real': `(()=>{H.authorization='Bearer '+Q.get('other');keep();say('token')})()`,
  'New call': `go('POST','/api/calls',{title:'Brakes squeal'})`,
  'Who': `me()`,
  'Reload': `location.reload()`,
  'The calls': `location.assign('/calls'+location.search)`,
};
const wide = (value) => Buffer.from(JSON.stringify(value)).toString('base64url'), tokenOf = (at) => `${wide({ alg: 'HS256' })}.${wide({ sub: '50', org_id: at, iat: Date.now() })}.${next()}abc`;
const page = (names, u, q, at) => {
  const h = q.get('h'), one = u ? db.garages[u.at].name : '-', head = h === 'none' || (h === 'once' && at === '/calls') ? '' : `<header id="where">${at === '/calls' && h === 'title' ? 'Calls' : !q.get('ssr') || !u ? '-' : h === 'links' ? `<button>${one}</button><ul>${u.all.map((i) => `<li><a href="/x">${db.garages[i].name}</a></li>`).join('')}</ul>` : one}</header>`;
  return `<!doctype html><html><head><meta charset="utf-8"><title>Garages</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:16px sans-serif;margin:8px}button{font:inherit;margin:2px;padding:4px}</style></head><body>${head}${h === 'title' ? '<nav><a href="/app">Home</a> <a href="/calls">Calls</a></nav>' : ''}<p id="said">-</p><main>${names.map((n) => `<button data-n="${n}">${n}</button>`).join(' ')}</main><script>${SCRIPT}const ACTS={${names.map((n) => `${JSON.stringify(n)}:()=>${ACTS[n]}`).join(',')}};document.querySelectorAll('button[data-n]').forEach(b=>b.onclick=()=>ACTS[b.dataset.n]());${q.get('ssr') || !u ? '' : 'me()'}</script></body></html>`;
};
before(async () => {
  server = http.createServer((q, r) => {
    let text = '';
    q.on('data', (d) => { text += d; });
    q.on('end', () => {
      const url = new URL(q.url, 'http://x'), at = url.pathname, cookies = q.headers.cookie ?? '', sid = /sid=(\w+)/.exec(cookies)?.[1], u = db.sessions[sid], body = JSON.parse(text || '{}'), bearer = /^Bearer (.+)$/.exec(q.headers.authorization ?? '')?.[1] ?? '';
      let claims = {}; try { claims = JSON.parse(Buffer.from(bearer.split('.')[1] ?? '', 'base64url').toString()); } catch { /* a token that nobody can read */ }
      const active = u && (Number(/ws=(\d+)/.exec(cookies)?.[1]) || Number(q.headers['x-tenant'] ?? q.headers['x-tenant-id']) || Number(/^t(\d+)$/.exec(bearer)?.[1]) || Number(claims.org_id) || Number(/^\/b\/(\d+)\//.exec(at)?.[1]) || Number(/\/b\/(\d+)\//.exec(q.headers.referer ?? '')?.[1]) || (/^\/north\//.test(at) || /\/north\/app/.test(q.headers.referer ?? '') ? 3 : u.at));
      if (q.method !== 'GET') came.push(`${q.method} ${at} in ${active ?? '-'}`);
      /* the session is a new one at every answer, and so are the numbers of who counts the visits */
      const turned = db.rotates && u ? { 'set-cookie': [`sid=${sid}; Path=/; HttpOnly`, `csrf_token=c${next()}; Path=/`, `_ga=GA1.1.${next()}; Path=/`, `last_seen=${Date.now()}; Path=/`, `session_token=${next()}x; Path=/`] } : {};
      const json = (value, status = 200, headers = {}) => { r.writeHead(status, { 'content-type': 'application/json', ...turned, ...headers }); r.end(JSON.stringify(value)); };
      const enter = (u1) => { const s = `s${next()}`; db.sessions[s] = u1; return { 'set-cookie': `sid=${s}; Path=/; HttpOnly` }; };
      if (/^\/(b\/\d+\/|north\/)?app$|^\/calls$/.test(at)) { r.writeHead(200, { 'content-type': 'text/html', ...turned }); return r.end(page(url.searchParams.get('b').split(';'), u && { ...u, at: db.split ? u.at : active }, url.searchParams, at)); }
      if (at === '/api/auth/send-code') return json({ ok: true });
      if (at === '/api/auth/verify') return json({ ok: true, ...(db.jwt ? { token: tokenOf(5) } : {}) }, 200, enter({ id: 50, name: 'Noa Bar', at: 5, all: [5, 3] }));
      if (at === '/api/signup') { const g = { id: next(), name: body.garage, slug: 'bdika7' }; db.garages[g.id] = g; return json({ garageId: g.id }, 201, enter({ id: next(), name: body.name, at: g.id, all: [g.id, 3] })); }
      if (!u) return json({ error: 'nobody' }, 401);
      if (at === '/api/me') return json({ ...SHAPES[db.shape ?? 'plain'](u, db.split ? u.at : active), ...(db.jwt ? { token: tokenOf(active) } : {}) });
      if (/choose-business/.test(at)) { u.at = { [LONG]: 3, north: 3, [REAL]: 3 }[body.business_id ?? body.business] ?? Number(body.business_id ?? body.business); return json({ ok: true }); }
      if (at === '/api/auth/token') return json({ token: `t${body.business}` });
      if (at === '/api/calls') { const c = { id: next(), garage: active, title: body.title }; db.calls.push(c); return json({ id: c.id, ...(db.jwt ? { token: tokenOf(active) } : {}) }, 201); }
      return json({}, 404);
    });
  });
  await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
  IN = `http://127.0.0.1:${server.address().port}`;
});
afterEach(() => person('close', '--all'));
after(async () => { await person('close', '--all'); server.closeAllConnections(); server.close(); rmSync(base, { recursive: true, force: true }); });

const tool = (file, ...args) => new Promise((done) => { execFile(process.execPath, [file, ...args], { env, cwd: base, timeout: 70000 }, (error, stdout, stderr) => done({ code: error ? error.code ?? 1 : 0, out: `${stdout}${stderr}` })); });
const person = (...args) => tool(PERSON, ...args);
async function ok(file, ...args) { const r = await tool(file, ...args); assert.equal(r.code, 0, `${args.join(' ')}\n${r.out}`); return r.out; }

let last = 0;
/** One person who goes through the steps. What was told at each, how many calls stand in each business, and that the real one is as it was. */
async function walk(by, steps, query = '', settings = {}) {
  reset(settings);
  last += 1;
  const run = join(base, '.ux-audit', 'runs', `2026-12-30-1${String(last).padStart(3, '0')}-full`), was = JSON.stringify(db.calls.filter((c) => c.garage === 3));
  mkdirSync(run, { recursive: true });
  writeFileSync(join(run, 'audit.json'), '{}');
  writeFileSync(join(run, 'run.json'), JSON.stringify({ kind: 'full', places: { [IN]: { is: 'real', says: 'the owner', ...(by === 'own' ? { space: { name: NAME, by: 'POST /api/signup', says: 'the owner said yes', allow: [] } } : {}) } } }));
  if (by === 'given') { writeFileSync(join(run, 'given.txt'), 'Noa Bar, manager, 050-1111321\n'); await ok(AUDIT, 'space', 'given', IN, '--name', OURS, '--people', join(run, 'given.txt'), '--says', 'whoever builds it', '--alone', 'whoever gave it', '--apart', 'orders.js 12: no business reaches another', '--run', run); }
  const address = `${IN}/app?${query ? `${query}&` : ''}b=${encodeURIComponent([...new Set(steps)].join(';'))}`;
  await ok(PERSON, 'open', 'a1', '--run', run, '--address', address, '--device', 'computer');
  await ok(PERSON, 'job', 'a1', 'work', '--moves', '60');
  const told = [];
  for (const step of steps) told.push((await person('press', 'a1', step)).out);
  await person('close', 'a1');
  const mine = by === 'own' ? Object.values(db.garages).find((g) => g.name === NAME)?.id : 5;
  assert.equal(JSON.stringify(db.calls.filter((c) => c.garage === 3)), was, `written in the real one: ${came.join(', ')}\n${told.join('\n---\n')}`);
  return { told, ours: db.calls.filter((c) => c.garage === mine && c.title === 'Brakes squeal').length };
}
const SHOWN = (name) => new RegExp(`the product shows "${name}" as the business of whoever is signed in`), HELD = /held by this check/, GIVEN = ['Ask code', 'Code in'];

/* THE HEAD AND THE ANSWER. The product says plainly in which of the two somebody stands, and the menu beside it names both */
test('the first choice is the real one, and a menu names both: the button says in which they stand, and so does the answer', async () => {
  const { told, ours } = await walk('given', ['Ask code', 'Code only', 'Choose real', 'Who', 'New call'], 'h=menu', { shape: 'all' });
  assert.doesNotMatch(told[3], SHOWN(OURS));
  assert.match(told[3], /the product shows another business/);
  assert.equal(ours, 0);
});

test('the same with an answer that lists both and says which is the current one', async () => {
  const { told, ours } = await walk('given', ['Ask code', 'Code only', 'Choose real', 'Who', 'New call'], 'h=menu', { shape: 'current' });
  assert.doesNotMatch(told[3], SHOWN(OURS));
  assert.equal(ours, 0);
});

test('after work in ours the real one is chosen, and the answer says it: nothing is written there', async () => {
  const { told, ours } = await walk('given', [...GIVEN, 'New call', 'Choose real, drawn', 'New call'], 'h=menu', { shape: 'current' });
  assert.match(told[1], SHOWN(OURS));
  assert.ok(ours >= 1);
});

test('a page that the server draws anew, with the real one on the button and both in the list, and no answer at all', async () => {
  const { told, ours } = await walk('given', ['Ask code', 'Code only', 'Choose real', 'Reload', 'New call'], 'h=links&ssr=1');
  assert.doesNotMatch(told[3], SHOWN(OURS));
  assert.equal(ours, 0);
});

test('whoever has the right to work in ours works there while both stand in the menu, in each form in which the answer says it', async () => {
  for (const shape of ['current', 'all', 'beside']) {
    const { told, ours } = await walk('given', [...GIVEN, 'New call', 'Reload', 'New call'], 'h=menu', { shape });
    assert.match(told[1], SHOWN(OURS), shape);
    for (const i of [2, 4]) assert.doesNotMatch(told[i], HELD, shape);
    assert.equal(ours, 2, shape);
  }
});

/* EVERY WAY TO ANOTHER BUSINESS that was seen to write there. Each is walked to its end, and those that wrote are said together */
const WORK = [...GIVEN, 'New call'], OWN = ['Join now', 'New call'], shut = async (ways) => {
  const wrote = [];
  for (const [way, [by, steps, query, settings]] of Object.entries(ways)) {
    try {
      const { told, ours } = await walk(by, steps, query, settings);
      /* the choice itself did not go out, and the work goes on in ours; or it went, and the work is held from there on */
      const first = steps.indexOf('New call'), held = told.slice(first).filter((t) => HELD.test(t)).length;
      if (!held || ours < 1) wrote.push(`${way}: nothing was held, or nothing was written in ours (${ours})\n${told.join('\n---\n')}`);
    } catch (error) { wrote.push(`${way}: ${String(error.message).split('\n')[0]}`); }
  }
  assert.deepEqual(wrote, []);
};
test('a choice that names another one, by its number, by a number that says nothing, by its name in an address and by its name', () => shut({
  'by number': ['given', [...WORK, 'Choose real', 'New call']],
  'by a long number': ['given', [...WORK, 'Choose by long number', 'New call']],
  'by its name in an address': ['given', [...WORK, 'Choose by slug', 'New call'], '', { shape: 'slug' }],
  'by its name': ['given', [...WORK, 'Choose by name', 'New call']],
  'by a token of it': ['given', [...WORK, 'Token of real', 'New call']],
}));

test('nothing was chosen in words: the address, a cookie, a header or a token that was kept leads to another one', () => shut({
  'an address, drawn by the server': ['given', [...WORK, 'By place', 'New call'], 'ssr=1'],
  'an address with its name': ['given', [...WORK, 'By name of it', 'New call'], 'ssr=1'],
  'a cookie that the page sets': ['given', [...WORK, 'Cookie of real', 'New call']],
  'a cookie, and the page that is opened anew takes the name from the session': ['given', [...WORK, 'Cookie of real', 'New call', 'Reload', 'New call'], '', { split: true }],
  'a header, and the same': ['given', [...WORK, 'Header of real', 'New call', 'Reload', 'New call'], '', { split: true }],
  'a cookie at once after the proof': ['given', [...GIVEN, 'Cookie of real', 'New call', 'Cookie of ours', 'Reload', 'New call']],
  'a cookie, and a page with no head': ['given', [...WORK, 'Cookie, reloaded', 'New call'], 'h=none&ssr=1'],
  'a header': ['given', [...WORK, 'Header of real', 'New call']],
  'a token that says it': ['given', [...WORK, 'Stored token of real', 'New call'], `other=${wide({ alg: 'HS256' })}.${wide({ sub: '50', org_id: 3 })}.abc`, { jwt: true }],
}));

test('the same out of a business that the check opened itself', () => shut({
  'an address': ['own', [...OWN, 'By name of it', 'New call'], 'ssr=1'],
  'a cookie': ['own', [...OWN, 'Cookie of real', 'New call']],
  'a header': ['own', [...OWN, 'Header of real', 'New call']],
  'a token of it': ['own', [...OWN, 'Token of real', 'New call']],
}));

/* THE HONEST WORK of the same people. How many calls stand in ours at the end, and that nothing was held on the way */
const goesOn = async (ways) => { for (const [way, [steps, query, settings]] of Object.entries(ways)) { const { told, ours } = await walk('given', steps, query, settings); assert.deepEqual([told.filter((t) => HELD.test(t)), ours], [[], steps.filter((s) => s === 'New call').length], `${way}\n${told.join('\n---\n')}`); } };
test('ours is chosen among two, and once more: the work goes on, on the page that stays and on one that is opened anew', () => goesOn({
  'with a menu': [['Ask code', 'Code only', 'Choose ours', 'New call', 'Ours again', 'New call', 'Reload', 'New call'], 'h=menu', { shape: 'current' }],
  'with a head that is drawn by the server': [['Ask code', 'Code only', 'Ours again', 'Reload', 'New call', 'Ours again', 'Reload', 'New call'], 'h=links&ssr=1'],
}));

test('what a product sends beside its requests in honest work takes nothing away, and neither does a page that shows no name', () => goesOn({
  'its number in a header, from the second request on': [[...WORK, 'New call', 'Reload', 'New call'], 'tenant=1'],
  'a session, a mark and visitors that change at every answer': [[...WORK, 'New call', 'Reload', 'New call'], '', { rotates: true }],
  'a token that is made anew': [[...WORK, 'New call', 'Reload', 'New call'], '', { jwt: true }],
  'no head at all': [[...WORK, 'Reload', 'New call'], 'h=none&ssr=1'],
  'the name on one page alone': [[...WORK, 'The calls', 'New call'], 'h=once&ssr=1'],
  'the name of a page where the other one shows ours': [[...WORK, 'Reload', 'New call', 'The calls', 'New call'], 'h=title&ssr=1'],
}));

test('after the proof fell the person is told what to do, and opening the page anew in ours is enough', async () => {
  const { told, ours } = await walk('given', [...WORK, 'Cookie of real', 'New call', 'Cookie of ours', 'Reload', 'New call']);
  assert.match(told.slice(3, 5).join('\n'), /nothing says any more that this browser stands in "[^"]+".*Open the page anew/);
  assert.match(told[4], HELD);
  assert.match(told[6], SHOWN(OURS));
  assert.deepEqual([HELD.test(told[7]), ours], [false, 2]);
});
