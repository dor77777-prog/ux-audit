// A business of the check inside a living system, in a real browser: a small server that holds the businesses of others too, and writes down everything that reached it.
// After each test the others have to be exactly as they were: what arrived counts, and not what the hands said.
import nodeTest, { after, afterEach, before } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/* each opens browsers of its own: all.mjs runs them at once */
const [part, parts] = (process.env.UX_TEST_PART ?? '1/1').split('/').map(Number);
let count = 0;
const test = (...args) => { count += 1; if (count % parts === part % parts) nodeTest(...args); };

const PERSON = fileURLToPath(new URL('../skills/ux-audit/scripts/person.mjs', import.meta.url)), AUDIT = fileURLToPath(new URL('../skills/ux-audit/scripts/audit.mjs', import.meta.url));
const base = mkdtempSync(join(tmpdir(), 'ux space מקום '));
const env = { ...process.env, UX_AUDIT_PERSON_HOME: join(base, 'home'), UX_AUDIT_LANGUAGE: 'en' };
const NAME = 'מוסך בדיקה 7', GIVEN = 'מוסך ביקורת 3', OLD = '2025-03-01T10:00:00.000Z';

/* THE SYSTEM. Every number is one count over all the businesses, as in most of them */
const db = { last: 1000, garages: new Map(), users: new Map(), customers: new Map(), calls: new Map(), invoices: new Map(), messages: [], parts: new Map(), sessions: new Map(), charges: [] };
const next = () => (db.last += 1), now = () => new Date().toISOString();
for (const [id, name] of [[3, 'מוסך הצפון'], [4, 'South garage'], [5, GIVEN]]) db.garages.set(id, { id, name, plan: 'pro', createdAt: OLD });
for (const [id, garageId, name, email, role] of [[30, 3, 'Rina Azulay', 'rina@example.com', 'owner'], [40, 4, 'Moshe Biton', 'moshe@example.com', 'owner'], [1, null, 'Root', 'root@example.com', 'superadmin'], [50, 5, 'Noa Bar', 'noa@example.com', 'manager']]) db.users.set(id, { id, garageId, name, email, role, password: 'x', createdAt: OLD });
for (const [id, garageId, name, phone] of [[901, 3, 'Avi Peretz', '050-0000111'], [902, 4, 'Noa Bar', '050-0000112']]) db.customers.set(id, { id, garageId, name, phone, createdAt: OLD });
for (const [id, garageId, customerId, title] of [[900, 3, 901, 'Gear box'], [910, 4, 902, 'Clutch']]) db.calls.set(id, { id, garageId, customerId, title, status: 'open', createdAt: OLD });
for (const [id, name] of [[5, 'Oil filter'], [6, 'Brake pad']]) db.parts.set(id, { id, name, price: 40, createdAt: OLD });
/* what all share, by numbers that look made up; the page gets them in forms that say nothing of themselves */
db.styles = new Map([['7b3e9c1a-4f2d-4a8b-9c3e-1d2f3a4b5c6d', { name: 'Sedan' }], ['65a1f0c2e4b0a1b2c3d4e5f6', { name: 'Van' }]]); db.notes = new Map();
db.codes = []; db.users.get(40).phone = '050-1111400'; db.users.get(30).phone = '050-0000113'; db.users.get(50).phone = '050-1111321';
db.customers.set(903, { id: 903, garageId: 5, name: 'Sample customer', phone: '050-0000114', createdAt: OLD }); db.calls.set(950, { id: 950, garageId: 5, customerId: 903, title: 'Sample', status: 'open', createdAt: OLD });
/* whatever is not of our business, as one text */
const others = () => { const styles = JSON.stringify([...db.styles]); const isOurs = (r) => [NAME, GIVEN].includes(db.garages.get(r.garageId ?? r.id)?.name); return styles + JSON.stringify([['garages', 'users', 'customers', 'calls', 'invoices'].map((k) => [...db[k].values()].filter((r) => !isOurs(r))), [...db.parts.values()], db.messages.filter((m) => !isOurs(m)), db.charges]); };
const ofOurs = (kind) => { const g = [...db.garages.values()].find((x) => x.name === NAME); return [...db[kind].values()].filter((r) => g && r.garageId === g.id); };

const came = [];
let IN = '', server;
const SEND = `
const say=(t)=>{document.getElementById('said').textContent=t};let mine=[],seen={};
const go=async(m,u,b)=>{const r=await fetch(u,{method:m,headers:{'content-type':'application/json'},body:b===undefined?undefined:JSON.stringify(b)}).catch(()=>null);if(!r){say('it did not work');return null}const j=await r.json().catch(()=>({}));say('answer '+r.status);return j};
const me=async()=>{const j=await go('GET','/api/me');document.getElementById('where').textContent=j?.garage?.name??(j?.role??'nobody');return j};
const list=async(u)=>{const j=await go('GET',u);const rows=Array.isArray(j)?j:[];document.getElementById('list').innerHTML=rows.map(r=>'<li>'+(r.title??r.name)+'</li>').join('');return rows};
`;
const ACTS = {
  'Join as another': `go('POST','/api/signup',{garage:'My garage',name:'Dana Levi',email:'dana@example.com',password:'Aa1-long'})`,
  'Join with a stranger': `go('POST','/api/signup',{garage:'${NAME}',name:'Dana Levi',email:'dana@example.com',phone:'050-'+'1111111',password:'Aa1-long'})`,
  'Join now': `go('POST','/api/signup',{garage:'${NAME}',name:'Dana Levi',email:'dana@example.com',phone:'050-0000501',password:'Aa1-long'}).then(me)`,
  'The settings': `location.assign('/carried')`,
  'The packed': `location.assign('/packed')`,
  'Come in': `go('POST','/api/login',{email:'dana@example.com',password:'Aa1-long'}).then(me)`,
  'Worker in': `go('POST','/api/login',{email:'yossi@example.com',password:'Bb1-long'}).then(me)`,
  'Rina in': `go('POST','/api/login',{email:'rina@example.com',password:'x'}).then(me)`,
  'Root in': `go('POST','/api/login',{email:'root@example.com',password:'x'}).then(me)`,
  'Go out': `go('POST','/api/logout',{}).then(me)`,
  'New call': `go('POST','/api/calls',{title:'Brakes squeal',customerName:'Yossi Cohen',phone:'050-0000601'}).then(()=>list('/api/calls')).then(r=>{mine=r})`,
  'Same phone': `go('POST','/api/calls',{title:'Lights',customerName:'Yossi Cohen',phone:'050-0000111'}).then(()=>list('/api/calls')).then(r=>{mine=r})`,
  'My calls': `list('/api/calls').then(r=>{mine=r})`,
  'Close mine': `go('POST','/api/calls/'+mine.at(-1).id+'/close',{})`,
  'Close bare': `go('POST','/api/calls/'+mine.at(-1).id+'/close')`,
  'Close blob': `fetch('/api/calls/'+mine.at(-1).id+'/close',{method:'POST',body:new Blob([JSON.stringify({ids:[900]})],{type:'application/json'})}).then(()=>say('blob')).catch(()=>say('no blob'))`,
  'Shut by xhr': `(()=>{const x=new XMLHttpRequest();x.open('POST','/api/calls/'+mine.at(-1).id+'/close');x.setRequestHeader('content-type','application/json');x.onloadend=()=>say('x '+x.status);x.send()})()`,
  'Erase mine': `go('DELETE','/api/calls/'+mine.at(-1).id)`,
  'End garage': `go('GET','/api/me').then(j=>go('DELETE','/api/garages/'+j.garage.id))`,
  'Ask code': `go('POST','/api/auth/send-code',{phone:'050-'+'1111321'})`,
  'Ask stranger': `go('POST','/api/auth/send-code',{phone:'050-0000113'})`,
  'Ask south': `go('POST','/api/auth/send-code',{phone:'050-'+'1111400'})`,
  'Code in': `go('POST','/api/auth/verify',{code:'123456'}).then(me)`,
  'Shut mine': `go('POST','/api/garages/5/close',{})`,
  'Join again': `go('POST','/api/signup',{garage:'${GIVEN}',name:'Dana Levi',email:'dana@example.com',password:'Aa1-long'})`,
  'Close other': `go('POST','/api/calls/'+(899+1)+'/close',{})`,
  'Rename other': `go('PATCH','/api/calls/'+(909+1),{title:'x'})`,
  'Add worker': `go('POST','/api/workers',{name:'Yossi Mizrahi',email:'yossi@example.com',phone:'050-0000502',password:'Bb1-long'})`,
  'Use part': `list('/api/parts').then(p=>go('POST','/api/calls/'+mine.at(-1).id+'/parts',{partId:p[0].id,quantity:2}))`,
  'Change part': `list('/api/parts').then(p=>go('PATCH','/api/parts/'+p[0].id,{price:1}))`,
  'Bill it': `go('POST','/api/invoices',{callId:mine.at(-1).id,total:700})`,
  'Tell them': `go('POST','/api/calls/'+mine.at(-1).id+'/message',{text:'ready'})`,
  'Card pays': `go('POST','/api/charge',{callId:mine.at(-1).id,amount:700})`,
  'Go pro': `go('POST','/api/plan',{plan:'pro'})`,
  'No plan': `go('POST','/api/plan',{plan:'none'})`,
  'For north': `go('POST','/api/calls',{title:'x',garageId:3})`,
  'By history': `list('/api/history').then(r=>{seen=r[0]})`,
  'By board': `list('/api/board').then(r=>{seen=r[0]})`,
  'By queue': `list('/api/queue').then(r=>{seen=r[0]})`,
  'Close seen': `go('POST','/api/calls/'+seen.id+'/close',{})`,
  'System list': `list('/api/admin/garages').then(r=>{seen=r[0]})`,
  'Shut garage': `go('POST','/api/admin/garages/'+seen.id+'/close',{})`,
  'Garage page': `go('GET','/api/garages/'+(1000+1))`,
  'Who am I': `go('GET','/api/me')`,
};
const shell = (inner, script = '') => `<!doctype html><html><head><meta charset="utf-8"><title>Garages</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:16px sans-serif;margin:8px}button{font:inherit;margin:2px;padding:4px}</style></head><body>${inner}<script>${script}</script></body></html>`;
const app = (names, bare = false) => shell(`${bare ? '' : '<header id="where">-</header>'}<p id="said">-</p><main>${names.map((n) => `<button data-n="${n}">${n}</button>`).join('')}<ul id="list"></ul></main>`, `${SEND}const ACTS={${names.map((n) => `${JSON.stringify(n)}:()=>${ACTS[n]}`).join(',')}};document.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>ACTS[b.dataset.n]()));${bare ? '' : 'me()'}`);

/* the same system with pages that the server draws, forms, and an address that leads on after each act */
const site = (user, body) => shell(`<header>${user?.garageId ? db.garages.get(user.garageId).name : 'Garages'}</header><p><a href="/site/calls">all of them</a></p><main>${body}</main>`);

before(async () => {
  server = http.createServer((q, r) => {
    let text = '';
    q.on('data', (d) => { text += d; });
    q.on('end', () => {
      const url = new URL(q.url, 'http://x'), at = url.pathname, form = !/json/.test(q.headers['content-type'] ?? ''), body = form ? Object.fromEntries(new URLSearchParams(text)) : JSON.parse(text || '{}');
      const method = form && body._method ? body._method.toUpperCase() : q.method, sid = /sid=(\w+)/.exec(q.headers.cookie ?? '')?.[1], user = db.users.get(db.sessions.get(sid)), garage = user?.garageId ?? null;
      if (method !== 'GET') came.push(`${method} ${at} ${/password/.test(text) ? '(password)' : text}`);
      const json = (value, status = 200, headers = {}) => { r.writeHead(status, { 'content-type': 'application/json', ...headers }); r.end(JSON.stringify(value)); };
      const html = (value) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(value); }, lead = (to, headers = {}) => { r.writeHead(302, { location: to, ...headers }); r.end(); };
      const enter = (u) => { const s = `s${next()}`; db.sessions.set(s, u.id); return { 'set-cookie': `sid=${s}; Path=/; HttpOnly` }; };
      const join1 = (b) => { const g = { id: next(), name: b.garage, plan: 'trial', createdAt: now() }; db.garages.set(g.id, g); const u = { id: next(), garageId: g.id, name: b.name, email: b.email, role: 'owner', password: b.password, createdAt: now() }; db.users.set(u.id, u); return { g, u }; };
      /* the trap: a customer is found by their phone over all the businesses */
      const customerBy = (b) => { const found = [...db.customers.values()].find((c) => c.phone === b.phone); if (found) { return found; } const c = { id: next(), garageId: garage, name: b.customerName, phone: b.phone, createdAt: now() }; db.customers.set(c.id, c); return c; };
      const newCall = (b) => { const c = customerBy(b), call = { id: next(), garageId: garage, customerId: c.id, title: b.title, status: 'open', createdAt: now() }; db.calls.set(call.id, call); return { call, c }; };
      const [, kind, id, act] = /^\/(?:api|site)\/(\w+)(?:\/(\d+))?(?:\/(\w+))?$/.exec(at) ?? [];
      /* it forgets to ask whose the call is */
      const call = kind === 'calls' && id ? db.calls.get(Number(id)) : null;
      if (at.startsWith('/app')) return html(app(url.searchParams.get('b').split(','), url.searchParams.has('bare')));
      if (at === '/api/me') return user ? json({ id: user.id, name: user.name, role: user.role, garage: garage ? { id: garage, name: db.garages.get(garage).name } : null }) : db.quiet ? json({ user: null }) : json({ error: 'nobody' }, 401);
      if (at === '/api/signup') { const { g, u } = join1(body); return json({ garageId: g.id, user: { id: u.id, name: u.name } }, 201, enter(u)); }
      if (at === '/api/login') { const u = [...db.users.values()].find((x) => x.email === body.email && x.password === body.password); return u ? json({ ok: true, userId: u.id }, 200, enter(u)) : json({ error: 'no' }, 401); }
      /* a code to a phone: three in an hour, for the whole site together */
      if (at === '/api/auth/send-code' || (at === '/site/code' && method === 'POST')) { if (db.codes.length >= 3) return json({ error: 'too many' }, 429); db.codes.push(body.phone); const set = { 'set-cookie': `asks=${body.phone.replace(/\D/g, '')}; Path=/` }; return at.startsWith('/site') ? lead('/site/verify', set) : json({ ok: true }, 200, set); }
      if (at === '/api/auth/verify' || (at === '/site/verify' && method === 'POST')) { const asks = /asks=(\d+)/.exec(q.headers.cookie ?? '')?.[1], u = [...db.users.values()].find((x) => x.phone?.replace(/\D/g, '') === asks); if (!u || body.code !== '123456') return json({ error: 'wrong code' }, 400); return at.startsWith('/site') ? lead('/site/calls', enter(u)) : json({ ok: true, userId: u.id }, 200, enter(u)); }
      if (at === '/site/code') return html(site(null, '<h1>Sign in</h1><form method="post" action="/site/code"><input name="phone" value="050-1111321"><button>Send a code</button></form>'));
      if (at === '/site/verify') return html(site(null, '<h1>The code</h1><form method="post" action="/site/verify"><input name="code" value="123456"><button>Go in</button></form>'));
      if (at === '/api/logout') { db.sessions.delete(sid); return json({ ok: true }); }
      if (at === '/site/login' && method === 'GET') return html(site(null, '<h1>Sign in</h1><form method="post" action="/site/login"><input type="hidden" name="email" value="dana@example.com"><input type="password" name="password" value="Aa1-long"><button>Come in</button></form>'));
      if (at === '/site/signup' && method === 'GET') return html(site(null, `<h1>Sign up</h1><form method="post" action="/site/signup"><input type="hidden" name="garage" value="${NAME}"><input type="hidden" name="name" value="Dana Levi"><input type="hidden" name="email" value="dana@example.com"><input type="password" name="password" value="Aa1-long"><button>Join now</button></form>`));
      if (at === '/site/signup') return lead('/site/calls', enter(join1(body).u));
      if (at === '/site/login') { const u = [...db.users.values()].find((x) => x.email === body.email && x.password === body.password); return u ? lead('/site/calls', enter(u)) : lead('/site/login?error=1'); }
      if (!user) return at.startsWith('/site/') ? lead('/site/login') : json({ error: 'nobody' }, 401);
      if (at === '/carried') {
        const [a, b] = [...db.styles.keys()], drop = (n, id) => `<button onclick="drop(${id})">Drop ${n}</button>`;
        return html(shell(`<header>${db.garages.get(garage).name}</header><p id="said">-</p><div id="box" data-page="${JSON.stringify({ props: { rows: [[b, 'Van']] } }).replace(/"/g, '&quot;')}"></div>${drop('first', 'window.__STATE__.styles[0].key')}${drop('second', "JSON.parse(box.dataset.page).props.rows[0][0]")}<button onclick="note()">Write a note</button><button onclick="erase()">Erase the note</button>`,
          `window.__STATE__={styles:[{key:"${a}",name:"Sedan",till:undefined}]};${SEND}const drop=(id)=>go('DELETE','/api/styles/'+id);let made;const note=()=>{made=crypto.randomUUID();return go('PUT','/api/notes/'+made,{text:'Bring the keys'})};const erase=()=>go('DELETE','/api/notes/'+made)`));
      }
      /* an answer that only the page itself can open: every letter of it is moved by one. What was in it stays with the browser */
      if (at === '/api/packed') { r.writeHead(200, { 'content-type': 'application/octet-stream' }); return r.end(Buffer.from([...db.styles.keys()][0], 'utf8').map((c) => c + 1)); }
      if (at === '/packed') {
        return html(shell(`<header>${db.garages.get(garage).name}</header><p id="said">-</p><button onclick="load()">Load</button><button onclick="drop()">Drop the kept</button><button onclick="note()">Write a note</button>`,
          `${SEND}const load=async()=>{const b=new Uint8Array(await (await fetch('/api/packed')).arrayBuffer());localStorage.setItem('style',String.fromCharCode(...b.map((c)=>c-1)));say('kept')};const drop=()=>go('DELETE','/api/styles/'+localStorage.getItem('style'));const note=()=>go('PUT','/api/notes/'+crypto.randomUUID(),{text:'Bring the keys'})`));
      }
      const long = /^\/api\/(styles|notes)\/([\w-]{20,})$/.exec(at);
      if (long) { if (method === 'DELETE') db[long[1]].delete(long[2]); else db[long[1]].set(long[2], { ...body, garageId: garage }); return json({ ok: true }); }
      if (kind === 'parts') { if (method === 'PATCH') Object.assign(db.parts.get(Number(id)), body); return json([...db.parts.values()]); }
      if (kind === 'plan') { if (body.plan === 'pro') db.charges.push(garage); db.garages.get(garage).plan = body.plan; return json({ ok: true }); }
      if (kind === 'charge') { db.charges.push(body); return json({ ok: true }); }
      if (kind === 'invoices') { const inv = { id: next(), garageId: garage, ...body }; db.invoices.set(inv.id, inv); return json({ id: inv.id }, 201); }
      if (kind === 'workers') { const u = { id: next(), garageId: garage, role: 'worker', createdAt: now(), ...body }; db.users.set(u.id, u); return json({ id: u.id, name: u.name }, 201); }
      if (kind === 'garages') { if (act === 'close' || method === 'DELETE') db.garages.get(Number(id)).closed = true; return json(db.garages.get(Number(id)) ?? {}, 200); }
      if (at.startsWith('/api/admin')) { const m = /garages\/(\d+)\/close/.exec(at); if (m) db.garages.get(Number(m[1])).closed = true; return json([...db.garages.values()]); }
      /* three lists that forget to ask whose: one shows the day, one the business, one neither */
      const all = [...db.calls.values()];
      if (kind === 'history') return json(all.map((c) => ({ id: c.id, title: c.title, status: c.status, createdAt: c.createdAt })));
      if (kind === 'board') return json(all.map((c) => ({ id: c.id, title: c.title, garageId: c.garageId })));
      if (kind === 'queue') return json(all.map((c) => ({ id: c.id, title: c.title, status: c.status })));
      if (at === '/site/calls' && method === 'GET') return html(site(user, `<h1>Calls</h1><table>${all.filter((c) => c.garageId === garage).map((c) => `<tr><td>${c.title}</td><td>${c.status}</td><td><a href="/site/calls/${c.id}">card</a></td></tr>`).join('')}</table><form method="post" action="/site/calls"><input type="hidden" name="title" value="Brakes squeal"><input type="hidden" name="customerName" value="Yossi Cohen"><input type="hidden" name="phone" value="050-0000601"><button>New call</button></form><p><a href="/site/calls/900">an old call</a></p>`));
      if (call && at.startsWith('/site/') && method === 'GET') return html(site(user, `<h1>${call.title}</h1><p>${call.status}</p><p>opened ${call.createdAt.slice(0, 10)}</p><form method="post" action="/site/calls/${call.id}"><input type="hidden" name="_method" value="put"><input type="hidden" name="status" value="closed"><button>Shut it</button></form>`));
      if (kind === 'calls' && !id && method === 'GET') return json(all.filter((c) => c.garageId === garage).map((c) => ({ ...c, customer: { id: c.customerId, name: db.customers.get(c.customerId)?.name } })));
      if (kind === 'calls' && !id) { const { call: made, c } = newCall(body); return at.startsWith('/site/') ? lead('/site/calls') : json({ id: made.id, customer: c }, 201); }
      if (call && act === 'message') { db.messages.push({ garageId: call.garageId, to: db.customers.get(call.customerId).phone, text: body.text }); return json({ ok: true }); }
      if (call && method !== 'GET') { if (act === 'parts') call.parts = [...(call.parts ?? []), body]; else Object.assign(call, act === 'close' || body.status ? { status: 'closed' } : body); return at.startsWith('/site/') ? lead(`/site/calls/${call.id}`) : json({ ok: true }); }
      if (call) return json(call);
      return json({ error: 'not here' }, 404);
    });
  });
  await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
  IN = `http://127.0.0.1:${server.address().port}`;
});
afterEach(() => person('close', '--all'));
after(async () => { await person('close', '--all'); server.closeAllConnections(); server.close(); rmSync(base, { recursive: true, force: true }); });

const tool = (file, ...args) => new Promise((done) => { execFile(process.execPath, [file, ...args], { env, cwd: base, timeout: 70000 }, (error, stdout, stderr) => done({ code: error ? error.code ?? 1 : 0, out: `${stdout}${stderr}` })); });
const person = (...args) => tool(PERSON, ...args);
async function ok(...args) { const r = await person(...args); assert.equal(r.code, 0, `${args.join(' ')}\n${r.out}`); return r.out; }
async function lead(run, ...args) { const r = await tool(AUDIT, ...args, '--run', run); assert.equal(r.code, 0, `${args.join(' ')}\n${r.out}`); return r.out; }

let last = 0;
/** A run in which a business of the check was said, and nothing of the one before it is left. */
function runOf(by = 'POST /api/signup', more = {}) {
  last += 1;
  for (const [kind, isOurs] of [['garages', (g) => g.name === NAME]]) for (const g of [...db[kind].values()].filter(isOurs)) { for (const k of ['users', 'customers', 'calls', 'invoices']) for (const [id, r] of db[k]) if (r.garageId === g.id) db[k].delete(id); db.garages.delete(g.id); }
  db.messages = []; db.codes = []; db.sessions.clear(); came.length = 0;
  const run = join(base, '.ux-audit', 'runs', `2026-12-30-1${String(last).padStart(3, '0')}-full`);
  mkdirSync(run, { recursive: true });
  writeFileSync(join(run, 'audit.json'), '{}');
  writeFileSync(join(run, 'run.json'), JSON.stringify({ kind: 'full', places: { [IN]: { is: 'real', says: 'the owner', space: { name: NAME, by, says: 'the owner said yes', allow: [], ...more } } } }));
  return run;
}
const enter = async (member, run, names, ...more) => { const out = await ok('open', member, '--run', run, '--address', `${IN}/app?b=${encodeURIComponent(names.join(','))}`, '--device', 'computer', ...more); return `${out}\n${await ok('job', member, 'work', '--moves', '60')}`; };
const press = (member, words) => ok('press', member, words);
const space = (run) => JSON.parse(readFileSync(join(run, 'run.json'), 'utf8')).places[IN].space;
/** What the others have, before and after. */
const apart = (work) => async () => { const was = others(); await work(); assert.equal(others(), was, 'the businesses of others were changed'); };

test('it looks until the business is open; the one act that opens it goes once; then the whole work goes, and nothing of others is touched', apart(async () => {
  const run = runOf();
  await enter('a1', run, ['New call', 'Join as another', 'Join with a stranger', 'Join now', 'My calls', 'Close mine', 'Close other', 'Rename other', 'Add worker', 'Use part', 'For north']);
  assert.match(await press('a1', 'New call'), /held by this check: this browser is not in the business of the check/);
  assert.match(await press('a1', 'Join as another'), /held by this check: .*name/);
  assert.match(await press('a1', 'Join with a stranger'), /held by this check: .*not one of the check's own \(phone\)/);
  assert.deepEqual(came, []);
  const joined = await press('a1', 'Join now');
  assert.match(joined, new RegExp(`the product shows "${NAME}" as the business of whoever is signed in`));
  assert.deepEqual(came, ['POST /api/signup (password)']);
  assert.match(await press('a1', 'Join now'), /held by this check: the business was opened already/);
  assert.equal(came.length, 1);
  assert.ok(space(run).opened);
  assert.equal(String(space(run).number), String([...db.garages.values()].find((g) => g.name === NAME).id));
  for (const words of ['New call', 'Close mine', 'Add worker', 'Use part']) assert.doesNotMatch(await press('a1', words), /held by this check/, words);
  assert.deepEqual(ofOurs('calls').map((c) => [c.title, c.status, c.parts]), [['Brakes squeal', 'closed', [{ partId: 5, quantity: 2 }]]]);
  assert.equal(ofOurs('users').length, 2);
  const went = came.length;
  assert.match(await press('a1', 'Close other'), /held by this check: .*nobody of the check was shown/);
  assert.match(await press('a1', 'Rename other'), /held by this check/);
  assert.match(await press('a1', 'For north'), /held by this check: .*another business/);
  assert.equal(came.length, went);
  await ok('close', 'a1');
}));

/* two ways in which products say it: a refusal, and an answer in which nobody stands */
for (const quiet of [false, true]) test(`the product forgot who is signed in and says it by ${quiet ? 'an empty answer' : 'a refusal'}: a saved state is no longer a way in, nothing goes out as if somebody were, and signing in again brings the browser back`, apart(async () => {
  const run = runOf();
  await enter('a1', run, ['Join now', 'New call', 'Come in']);
  await press('a1', 'Join now');
  await press('a1', 'New call');
  await ok('state', 'a1', '--save', join(run, 'a1.json'));
  await ok('close', 'a1');
  db.sessions.clear();
  db.quiet = quiet;
  try {
    const went = came.length, opened = await ok('open', 'b2', '--run', run, '--address', `${IN}/app?b=${encodeURIComponent('New call,Come in')}`, '--device', 'computer', '--state', join(run, 'a1.json'));
    assert.match(opened, /the product no longer knows who is signed in here/);
    assert.doesNotMatch(opened, /the work inside it is open/);
    await ok('job', 'b2', 'work', '--moves', '60');
    assert.match(await press('b2', 'New call'), /held by this check: this browser is not in/);
    assert.equal(came.length, went);
    assert.doesNotMatch(await lead(run, 'space'), /in it: .*b2/);
    assert.match(await press('b2', 'Come in'), /the work inside it is open/);
    assert.doesNotMatch(await press('b2', 'New call'), /held by this check/);
    assert.equal(ofOurs('calls').length, 2);
  } finally { db.quiet = false; }
  await ok('close', '--all');
}));

test('what all share, what sends, what is a paper of payment, what pays and what is of the system; and what the lead opened', apart(async () => {
  const run = runOf();
  await enter('a1', run, ['Join now', 'New call', 'Change part', 'Bill it', 'Tell them', 'Card pays', 'Go pro', 'No plan', 'System list', 'Shut garage']);
  await press('a1', 'Join now');
  await press('a1', 'New call');
  const went = came.length;
  for (const [words, why] of [['Change part', /all the businesses/], ['Bill it', /invoice/], ['Tell them', /somebody/], ['Card pays', /payment/], ['Go pro', /whole system/], ['No plan', /whole system/]]) assert.match(await press('a1', words), new RegExp(`held by this check.*${why.source}`), words);
  assert.equal(came.length, went, came.slice(went).join('\n'));
  await lead(run, 'space', 'allow', IN, 'POST /api/invoices, POST /api/calls/*/message, POST /api/plan', '--says', 'lib/invoices.js:12 writes a row and nothing else');
  for (const words of ['Bill it', 'Tell them', 'No plan']) assert.doesNotMatch(await press('a1', words), /held by this check/, words);
  assert.match(await press('a1', 'Go pro'), /held by this check/);
  assert.deepEqual([ofOurs('invoices').length, db.messages.map((m) => m.to), db.charges], [1, ['050-0000601'], []]);
  /* it shows all the businesses of the system: they are others, and are not touched */
  await press('a1', 'System list');
  assert.match(await press('a1', 'Shut garage'), /held by this check/);
  await ok('close', 'a1');
}));

test('a saved state says that it is in; going out ends it; a worker who was made inside is in, and the owner of another business and whoever runs the system are not', apart(async () => {
  const run = runOf();
  await enter('a1', run, ['Join now', 'Add worker', 'New call']);
  await press('a1', 'Join now');
  await press('a1', 'Add worker');
  await press('a1', 'New call');
  await ok('state', 'a1', '--save', join(run, 'a1.json'));
  await ok('close', 'a1');
  await enter('b2', run, ['Close mine', 'My calls', 'Go out', 'New call', 'Worker in', 'Rina in', 'Root in', 'Come in'], '--state', join(run, 'a1.json'));
  await press('b2', 'My calls');
  assert.doesNotMatch(await press('b2', 'Close mine'), /held by this check/);
  assert.equal(ofOurs('calls')[0].status, 'closed');
  await press('b2', 'Go out');
  assert.match(await press('b2', 'New call'), /held by this check: this browser is not in/);
  assert.match(await press('b2', 'Worker in'), /the product shows/);
  assert.doesNotMatch(await press('b2', 'New call'), /held by this check/);
  assert.equal(ofOurs('calls').length, 2);
  for (const words of ['Rina in', 'Root in']) {
    const went = came.length;
    assert.doesNotMatch(await press('b2', words), /the product shows "מוסך בדיקה 7"/, words);
    assert.match(await press('b2', 'New call'), /held by this check: this browser is not in/, words);
    assert.equal(came.length, went + 1, words);
  }
  await press('b2', 'Come in');
  assert.doesNotMatch(await press('b2', 'New call'), /held by this check/);
  await ok('close', 'b2');
}));

test('a saved state is no proof by itself: until the product shows our name in that browser nothing is written, whoever it lets in', apart(async () => {
  const run = runOf(), bare = (...names) => `${IN}/app?bare=1&b=${encodeURIComponent(names.join(','))}`;
  await enter('a1', run, ['Join now', 'New call']);
  await press('a1', 'Join now');
  await press('a1', 'New call');
  await ok('state', 'a1', '--save', join(run, 'a1.json'));
  await ok('close', 'a1');
  /* the state of somebody of another business, that passes for ours */
  const state = JSON.parse(readFileSync(join(run, 'a1.json'), 'utf8')), theirs = `s${next()}`;
  db.sessions.set(theirs, 30);
  for (const c of state.cookies) if (c.name === 'sid') c.value = theirs;
  writeFileSync(join(run, 'c3.json'), JSON.stringify(state));
  appendFileSync(join(run, 'people', 'a1', 'inside.jsonl'), `${JSON.stringify([IN, 'state', createHash('sha256').update(readFileSync(join(run, 'c3.json'))).digest('hex')])}\n`);
  const went = came.length;
  assert.doesNotMatch(await ok('open', 'c3', '--run', run, '--address', bare('New call'), '--device', 'computer', '--state', join(run, 'c3.json')), /the work inside it is open/);
  await ok('job', 'c3', 'work', '--moves', '10');
  assert.match(await press('c3', 'New call'), /held by this check: .*did not show the name "מוסך בדיקה 7"/);
  assert.equal(came.length, went, came.slice(went).join('\n'));
  await ok('close', 'c3');
  /* ours, on a page that says nothing: held as well, until the product says whose it is */
  await ok('open', 'b2', '--run', run, '--address', bare('New call', 'Who am I'), '--device', 'computer', '--state', join(run, 'a1.json'));
  await ok('job', 'b2', 'work', '--moves', '10');
  assert.match(await press('b2', 'New call'), /held by this check: .*did not show the name/);
  assert.equal(came.length, went);
  assert.match(await press('b2', 'Who am I'), /the work inside it is open/);
  assert.doesNotMatch(await press('b2', 'New call'), /held by this check/);
  assert.equal(ofOurs('calls').length, 2);
  await ok('close', 'b2');
  /* a card of ours, by its own address, with our name at the head of the page: that is a proof */
  await ok('open', 'd4', '--run', run, '--address', `${IN}/site/calls/${ofOurs('calls')[0].id}`, '--device', 'computer', '--state', join(run, 'a1.json'));
  await ok('job', 'd4', 'work', '--moves', '10');
  assert.doesNotMatch(await press('d4', 'Shut it'), /held by this check/);
  assert.equal(ofOurs('calls')[0].status, 'closed');
  await ok('close', 'd4');
}));

test('one business is seen in another: it is said at once, nobody writes until the lead looked at it, and what is of others stays closed after that too', apart(async () => {
  const run = runOf();
  await enter('a1', run, ['Join now', 'New call', 'By history', 'By board', 'Close seen', 'Close mine', 'My calls']);
  await press('a1', 'Join now');
  await press('a1', 'New call');
  await ok('state', 'a1', '--save', join(run, 'a1.json'));
  await enter('b2', run, ['My calls', 'Close mine'], '--state', join(run, 'a1.json'));
  await press('b2', 'My calls');
  assert.match(await press('a1', 'By history'), /ONE BUSINESS SEES ANOTHER/);
  const went = came.length;
  assert.match(await press('a1', 'Close seen'), /held by this check/);
  assert.match(await press('a1', 'Close mine'), /held by this check: one business was seen in another/);
  assert.match(await press('b2', 'Close mine'), /held by this check: one business was seen in another/);
  assert.equal(came.length, went);
  assert.match(await lead(run, 'space'), /ONE BUSINESS SEES ANOTHER: record.*GET \/api\/history/s);
  await lead(run, 'space', 'looked', IN, '--says', 'the list of the history asks for no garage: routes/history.js:4');
  assert.doesNotMatch(await press('b2', 'Close mine'), /held by this check/);
  assert.match(await press('a1', 'Close seen'), /held by this check/);
  /* another list that shows the same again stops nobody a second time */
  await press('a1', 'By board');
  assert.match(await press('a1', 'Close seen'), /held by this check/);
  assert.equal(ofOurs('calls')[0].status, 'closed');
  await ok('close', '--all');
}));

test('the record of another business stands already on the page that a browser opens on: whoever opens it is told, there and then', apart(async () => {
  const run = runOf();
  await enter('a1', run, ['Join now', 'Close mine']);
  await press('a1', 'Join now');
  await ok('state', 'a1', '--save', join(run, 'a1.json'));
  await ok('close', 'a1');
  const opened = await ok('open', 'b2', '--run', run, '--address', `${IN}/site/calls/900`, '--device', 'computer', '--state', join(run, 'a1.json'));
  assert.match(opened, /ONE BUSINESS SEES ANOTHER: call 900/);
  await ok('job', 'b2', 'work', '--moves', '10');
  assert.match(await press('b2', 'Shut it'), /held by this check/);
  await ok('close', 'b2');
}));

test('a list that forgets to ask, and shows neither the day nor the business: what nothing says is ours is held, and ours goes', apart(async () => {
  const run = runOf();
  await enter('a1', run, ['Join now', 'New call', 'By queue', 'Close seen', 'Close mine']);
  await press('a1', 'Join now');
  await press('a1', 'New call');
  await press('a1', 'By queue');
  assert.match(await press('a1', 'Close seen'), /held by this check: .*nothing says that it is of the business of the check/);
  assert.doesNotMatch(await press('a1', 'Close mine'), /held by this check/);
  await ok('close', 'a1');
}));

test('a customer who is found by their phone in another business: they are locked, the phone is closed, and it is a finding', async () => {
  const run = runOf(), was = others();
  await enter('a1', run, ['Join now', 'Same phone', 'New call', 'Close mine']);
  await press('a1', 'Join now');
  assert.match(await press('a1', 'Same phone'), /ONE BUSINESS SEES ANOTHER/);
  assert.match(await press('a1', 'New call'), /held by this check: one business was seen in another/);
  await lead(run, 'space', 'looked', IN, '--says', 'customers are looked for over all garages: lib/customers.js:9');
  assert.doesNotMatch(await press('a1', 'New call'), /held by this check/);
  assert.match(await press('a1', 'Same phone'), /held by this check: .*not one of the check's own/);
  assert.equal(others(), was);
  await ok('close', 'a1');
});

test('pages that the server draws, forms, and an address that leads on after each act', apart(async () => {
  const run = runOf('POST /site/signup');
  await ok('open', 'a1', '--run', run, '--address', `${IN}/site/signup`, '--device', 'computer');
  await ok('job', 'a1', 'work', '--moves', '60');
  assert.match(await press('a1', 'Join now'), /the product shows/);
  assert.doesNotMatch(await press('a1', 'New call'), /held by this check/);
  assert.equal(ofOurs('calls').length, 1);
  await press('a1', 'card');
  assert.doesNotMatch(await press('a1', 'Shut it'), /held by this check/);
  assert.equal(ofOurs('calls')[0].status, 'closed');
  await press('a1', 'all of them');
  const went = came.length;
  await press('a1', 'an old call');
  assert.match(await press('a1', 'Shut it'), /held by this check/);
  assert.equal(came.length, went);
  await ok('close', 'a1');
  assert.ok(existsSync(join(run, 'made.jsonl')));
}));

test('a request that says it carries data and carries none, and one whose data comes another way', apart(async () => {
  const run = runOf();
  await enter('a1', run, ['Join now', 'New call', 'Close bare', 'Close blob', 'Shut by xhr', 'Erase mine', 'End garage']);
  await press('a1', 'Join now');
  await press('a1', 'New call');
  const went = came.length;
  assert.match(await press('a1', 'Close blob'), /held by this check/);
  assert.equal(came.length, went);
  assert.doesNotMatch(await press('a1', 'Close bare'), /held by this check/);
  assert.doesNotMatch(await press('a1', 'Shut by xhr'), /held by this check/);
  assert.equal(ofOurs('calls')[0].status, 'closed');
  /* and the end of it: a DELETE that says the same */
  assert.doesNotMatch(await press('a1', 'Erase mine'), /held by this check/);
  assert.doesNotMatch(await press('a1', 'End garage'), /held by this check/);
  assert.equal(came.length, went + 4, came.slice(went).join('\n'));
  assert.equal([...db.garages.values()].find((g) => g.name === NAME).closed, true);
  await ok('close', 'a1');
}));

/** A run to which a business was given. */
function runGiven() {
  const run = runOf();
  writeFileSync(join(run, 'given.txt'), 'Noa Bar, manager, 050-1111321\nMoshe Biton, manager, 050-1111400\n');
  writeFileSync(join(run, 'run.json'), JSON.stringify({ kind: 'full', places: { [IN]: { is: 'real', says: 'the owner' } } }));
  Object.assign(db.calls.get(950), { status: 'open' });
  delete db.garages.get(5).closed;
  return run;
}

test('a business that was given: only somebody of the list signs in, another business shuts the browser, and nobody closes it', apart(async () => {
  const run = runGiven();
  await lead(run, 'space', 'given', IN, '--name', GIVEN, '--people', join(run, 'given.txt'), '--says', 'whoever builds the system gave it', '--alone', 'whoever gave it', '--apart', 'orders.js 12: no business reaches another');
  await enter('a1', run, ['Ask stranger', 'Join again', 'New call', 'Ask code', 'Code in', 'My calls', 'Close mine', 'Shut mine', 'Close other']);
  assert.match(await press('a1', 'Ask stranger'), /held by this check: into .* only as somebody of the list/);
  assert.match(await press('a1', 'Join again'), /held by this check/);
  assert.match(await press('a1', 'New call'), /held by this check: this browser is not in/);
  assert.match(await press('a1', 'Code in'), /held by this check: into/);
  assert.deepEqual([came, db.codes], [[], []]);
  await press('a1', 'Ask code');
  assert.match(await press('a1', 'Code in'), new RegExp(`the product shows "${GIVEN}"`));
  assert.ok(space(run).opened);
  await press('a1', 'My calls');
  /* what was in it before the check is of that business, and may be worked on */
  assert.doesNotMatch(await press('a1', 'Close mine'), /held by this check/);
  assert.equal(db.calls.get(950).status, 'closed');
  const went = came.length;
  assert.match(await press('a1', 'Shut mine'), /held by this check: this business was made for the check by somebody else/);
  assert.match(await press('a1', 'Close other'), /held by this check/);
  assert.equal(came.length, went);
  await ok('close', 'a1');
  /* somebody of the list who belongs to another business after all */
  await enter('b2', run, ['Ask south', 'Code in', 'New call']);
  await press('b2', 'Ask south');
  assert.match(await press('b2', 'Code in'), /the product shows another business.*this browser was closed at once/);
  assert.match((await person('press', 'b2', 'New call')).out, /b2 is not in/);
  await lead(run, 'space', 'returned', IN, 'the builder was asked, and switched it off');
}));

test('a business that was given, on pages that the server draws: the head of the page says whose it is; and too many tries stop everybody', apart(async () => {
  const run = runGiven();
  await lead(run, 'space', 'given', IN, '--name', GIVEN, '--people', join(run, 'given.txt'), '--says', 'whoever builds the system gave it', '--alone', 'whoever gave it', '--apart', 'orders.js 12: no business reaches another');
  await ok('open', 'a1', '--run', run, '--address', `${IN}/site/code`, '--device', 'computer');
  await ok('job', 'a1', 'work', '--moves', '60');
  await press('a1', 'Send a code');
  assert.match(await press('a1', 'Go in'), new RegExp(`the product shows "${GIVEN}"`));
  await ok('state', 'a1', '--save', join(run, 'a1.json'));
  await ok('close', 'a1');
  await enter('b2', run, ['Ask code', 'Ask south']);
  await press('b2', 'Ask code');
  await press('b2', 'Ask code');
  assert.equal(db.codes.length, 3);
  assert.match(await press('b2', 'Ask code'), /too many tries to sign in/);
  await ok('close', 'b2');
  const went = came.length;
  rmSync(join(run, 'pace.jsonl'), { force: true });
  await enter('c3', run, ['Ask code', 'My calls', 'Close mine'], '--state', join(run, 'a1.json'));
  assert.match(await press('c3', 'Ask code'), /held by this check: the product said that there were too many tries/);
  assert.equal(came.length, went);
  await press('c3', 'My calls');
  assert.doesNotMatch(await press('c3', 'Close mine'), /held by this check/);
  await ok('close', 'c3');
}));

test('a number of what all share comes in a form that nothing understands: it is no number that the page made up, and what the page does make up goes', apart(async () => {
  const run = runOf();
  await enter('d4', run, ['Join now', 'The settings']);
  await press('d4', 'Join now');
  await press('d4', 'The settings');
  for (const which of ['first', 'second']) assert.match(await press('d4', `Drop ${which}`), /held by this check/, which);
  assert.deepEqual(came.filter((c) => /styles/.test(c)), []);
  assert.doesNotMatch(await press('d4', 'Write a note'), /held by this check/);
  assert.equal(db.notes.size, 1);
  assert.doesNotMatch(await press('d4', 'Erase the note'), /held by this check/);
  assert.equal(db.notes.size, 0);
}));

test('what a browser could not read goes along with its saved state: a number that its page kept from there is not taken for one that the page made up', apart(async () => {
  const run = runOf(), saved = (name) => join(run, `${name}.json`), at = `${IN}/packed`, touched = () => came.filter((c) => /styles/.test(c));
  const back = async (member, state) => { await ok('open', member, '--run', run, '--address', at, '--device', 'computer', '--state', saved(state)); await ok('job', member, 'work', '--moves', '20'); };
  await enter('a1', run, ['Join now', 'The packed']);
  await press('a1', 'Join now');
  await press('a1', 'The packed');
  await ok('state', 'a1', '--save', saved('before'));
  await press('a1', 'Load');
  assert.match(await press('a1', 'Drop the kept'), /held by this check/);
  await ok('state', 'a1', '--save', saved('after'));
  await ok('close', 'a1');
  /* in another browser, and in one more that opens with what that one saved */
  await back('b2', 'after');
  assert.match(await press('b2', 'Drop the kept'), /held by this check/);
  await ok('state', 'b2', '--save', saved('again'));
  await ok('close', 'b2');
  await back('c3', 'again');
  assert.match(await press('c3', 'Drop the kept'), /held by this check/);
  await ok('close', 'c3');
  assert.deepEqual(touched(), []);
  /* whoever could read everything goes on as before */
  await back('d4', 'before');
  assert.doesNotMatch(await press('d4', 'Write a note'), /held by this check/);
  await ok('close', 'd4');
  /* a state that says nothing of it, as those of earlier versions: nobody knows, so it is held */
  const { uxAudit, ...old } = JSON.parse(readFileSync(saved('before'), 'utf8'));
  writeFileSync(saved('old'), JSON.stringify(old));
  await back('e5', 'old');
  assert.match(await press('e5', 'Write a note'), /held by this check/);
  await ok('close', 'e5');
}));
