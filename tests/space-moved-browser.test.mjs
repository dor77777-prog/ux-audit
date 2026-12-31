// A page that somebody opens may move them to another business by that alone, and need not say so. In a real browser: until a page shows the name of ours again nothing is written, and the honest work of the same people goes on.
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
const base = mkdtempSync(join(tmpdir(), 'ux moved מעבר ')), env = { ...process.env, UX_AUDIT_PERSON_HOME: join(base, 'home'), UX_AUDIT_LANGUAGE: 'en' };
const OURS = 'מוסך ביקורת 3', REAL = 'מוסך הצפון', NAMES = { 3: REAL, 5: OURS }, SLUGS = { north: 3, ab: 3, ours: 5, 3: 3, 5: 5 };

/* THE PRODUCT. `how.at`: the business stands in each address, or the session keeps it and a visit moves it (for this browser, or for the person everywhere). `how.head`: what stands at the head of a page */
let db, came, how, server, IN;
const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const plain = (name) => `<header><span class="biz" id="where">${name}</span></header>`;
const LIB = `const go=async(m,u,b)=>{const r=await fetch(u,{method:m,headers:{'content-type':'application/json'},body:b===undefined?undefined:JSON.stringify(b)}).catch(()=>null);const s=document.getElementById('said');if(!r){s.textContent='it did not work';return null}const j=await r.json().catch(()=>({}));if(m!=='GET')s.textContent='saved '+r.status;return j};
const me=async()=>{const j=await go('GET','/api/me'),w=document.getElementById('where');if(w&&j&&j.garage){w.textContent=j.garage.name;localStorage.biz=j.garage.name}return j};const here=()=>location.pathname.split('/').slice(0,3).join('/');`;
const ACTS = {
  'Ask code': `go('POST','/api/auth/send-code',{phone:'050-'+'1111321'})`, 'Code in': `go('POST','/api/auth/verify',{code:'123456'}).then(me)`, 'Code go': `go('POST','/api/auth/verify',{code:'123456'}).then(()=>location.assign('/w/ours/app'))`,
  'New call': `go('POST','/api/calls',{title:'Brakes squeal'})`, 'New here': `go('POST',here()+'/calls',{title:'Brakes squeal'})`, 'Post there': `go('POST','/w/north/calls',{title:'Brakes squeal'})`,
  'Our calls': `location.assign('/w/ours/calls')`, 'Go there': `location.assign('/w/north/app')`, 'Form there': `location.assign('/w/north/calls/new')`, 'By number': `location.assign('/b/3/app')`, 'Form by number': `location.assign('/b/3/calls/new')`, 'Led there': `location.assign('/go/north')`,
  'In a tab': `window.open('/b/3/app')`, 'In a tab that closes': `(()=>{const w=window.open('/b/3/print');setTimeout(()=>w.close(),900)})()`, 'By question': `location.assign('/app?garage_id=3')`, 'By a word': `location.assign('/app?biz=north')`,
  'Moves by itself': `(()=>{history.pushState({},'','/w/north/app');document.querySelector('header').innerHTML='<b>PRO</b>'})()`, 'Next screen': `history.pushState({},'','/customers')`, 'Chooses': `go('POST','/api/v1/auth/choose-business',{business_id:'7b3e9c1a-4f2d-4a8b-9c3e-1d2f3a4b5c6d'})`, Reload: 'location.reload()',
  'Moves, and its head later': `(()=>{history.pushState({},'','/w/north/app');fetch('/w/north/data');setTimeout(()=>{document.querySelector('header').innerHTML='<b>PRO</b>'},9000)})()`, 'Code to ours': `go('POST','/api/auth/verify',{code:'123456'}).then(()=>location.assign('/ours/work'))`, 'Code to hash': `go('POST','/api/auth/verify',{code:'123456'}).then(()=>{location.hash='#/w/ours/work';location.reload()})`,
  'New first': `go('POST','/api/'+location.pathname.split('/')[1]+'/calls',{title:'Brakes squeal'})`, 'First moves': `(()=>{history.pushState({},'','/north/work');setTimeout(()=>{document.querySelector('header').innerHTML='<b>PRO</b>'},400)})()`, 'Asks ahead': `fetch('/north/dashboard?_rsc=1abcd',{headers:{rsc:'1'}})`, 'To the first': `location.assign('/north/dashboard')`, 'Ours on': `location.assign('/ours/customers')`,
  'Short name': `location.assign('/w/ab/app')`, 'Hash moves': `(()=>{location.hash='#/w/north/work';fetch('/w/north/data').then(()=>{document.querySelector('header').innerHTML='<b>PRO</b>'})})()`, 'Our store': `location.assign('/stores/5/app')`, 'Our admin': `location.assign('/admin/5/calls')`, 'Our php': `location.assign('/garage.php?id=5')`,
  'Store three': `location.assign('/stores/3/app')`, 'Admin three': `location.assign('/admin/3/calls')`, 'Our account': `location.assign('/app/accounts/5/home')`, 'Php three': `location.assign('/garage.php?id=3')`, 'Account three': `location.assign('/app/accounts/3/home')`, 'Call 7': `location.assign('/calls/7')`, 'Call 8': `location.assign('/calls/8')`, 'To call 7': `history.pushState({},'','/calls/7')`, 'To call 8': `history.pushState({},'','/calls/8')`,
  Paper: `window.open('/calls/950/print')`, File: `location.assign('/calls/950/export')`, 'The till': `location.assign('/counter')`, 'First page': `location.assign('/app')`,
};
const page = (at, path) => {
  const head = how.head ? how.head(at, path) : plain(how.drawn ? NAMES[at] ?? '' : ''), acts = how.acts;
  return `<!doctype html><html><head><meta charset="utf-8"><title>Garages</title><style>body{font:16px sans-serif;margin:8px}button{font:inherit;margin:2px}.shut{display:none}</style></head><body>${head}<main><p id="said">-</p>${acts.map((n) => `<button data-n="${n}">${n}</button>`).join(' ')}</main><script>${LIB}const ACTS={${acts.map((n) => `${JSON.stringify(n)}:()=>${ACTS[n]}`).join(',')}};document.querySelectorAll('button[data-n]').forEach(b=>b.onclick=()=>ACTS[b.dataset.n]());${at ? how.load ?? '' : ''}</script></body></html>`;
};
before(async () => {
  server = http.createServer((q, r) => { let text = ''; q.on('data', (d) => { text += d; }); q.on('end', async () => {
    const url = new URL(q.url, 'http://x'), at = url.pathname, sid = /sid=(\w+)/.exec(q.headers.cookie ?? '')?.[1], session = db.sessions[sid], body = JSON.parse(text || '{}'), next = () => (db.last += 1);
    const json = (value, status = 200, headers = {}) => { r.writeHead(status, { 'content-type': 'application/json', ...headers }); r.end(JSON.stringify(value)); }, html = (value) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(value); };
    const keeper = how.person ? db.person : session, place = /^\/(?:b|w|go|stores|admin|orgs|app\/accounts)\/(\w+)(?:\/|$)/.exec(at)?.[1] ?? /^\/(?:api\/)?(north|ours)(?:\/|$)/.exec(at)?.[1] ?? url.searchParams.get('garage_id') ?? url.searchParams.get('biz') ?? (/\.php$/.test(at) ? url.searchParams.get('id') : null);
    if (session && place && q.method === 'GET') keeper.at = SLUGS[place];
    const stands = session ? keeper.at : null;
    if (q.method !== 'GET') came.push(`${q.method} ${at} in ${place ? SLUGS[place] : stands ?? '-'}`);
    if (/^\/go\//.test(at)) { r.writeHead(302, { location: '/app' }); return r.end(); }
    if (/export$/.test(at)) { r.writeHead(200, { 'content-type': 'text/csv', 'content-disposition': 'attachment; filename="call.csv"' }); return r.end('call,950\n'); }
    if (q.method === 'GET' && !/^\/api\//.test(at) && at !== '/favicon.ico') return html(page(stands, at));
    if (at === '/api/auth/send-code') return json({ ok: true });
    if (at === '/api/auth/verify') { const id = `s${next()}`; db.sessions[id] = { at: 5 }; return json({ ok: true }, 200, { 'set-cookie': `sid=${id}; Path=/; HttpOnly` }); }
    if (!session) return json({ error: 'nobody' }, 401);
    if (at === '/api/me') { if (stands === 3 && how.slow) await wait(how.slow); return json({ id: 50, name: 'Noa Bar', garage: { id: stands, name: NAMES[stands] } }); }
    if (/choose-business/.test(at)) { keeper.at = 3; return json({ ok: true }); }
    if (q.method === 'POST') { const call = { id: next(), garage: place ? SLUGS[place] : stands, title: body.title }; db.calls.push(call); return json({ id: call.id }, 201); }
    return json({}, 404);
  }); });
  await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
  IN = `http://127.0.0.1:${server.address().port}`;
});
const tool = (file, ...args) => new Promise((done) => { execFile(process.execPath, [file, ...args], { env, cwd: base, timeout: 70000 }, (error, stdout, stderr) => done({ code: error ? error.code ?? 1 : 0, out: `${stdout}${stderr}` })); }), person = (...args) => tool(PERSON, ...args);
async function ok(file, ...args) { const r = await tool(file, ...args); assert.equal(r.code, 0, `${args.join(' ')}\n${r.out}`); return r.out; }
afterEach(() => person('close', '--all'));
after(async () => { await person('close', '--all'); server.closeAllConnections(); server.close(); rmSync(base, { recursive: true, force: true }); });

let last = 0;
/** The steps, one after the other. `b2: …` is somebody else, signed in as the same person; `back` is the way back. What was told at each, and what stands in each business at the end */
async function walk(steps, settings = {}) {
  how = { ...settings, acts: [...new Set(steps.map((s) => s.replace(/^b2: /, '')).filter((s) => s !== 'back' && !/^allow /.test(s)))] };
  came = []; db = { last: 1000, person: { at: 5 }, sessions: {}, calls: [{ id: 900, garage: 3, title: 'Gear box' }, { id: 950, garage: 5, title: 'Sample' }] };
  last += 1;
  const run = join(base, '.ux-audit', 'runs', `2026-12-31-1${String(last).padStart(3, '0')}-full`);
  mkdirSync(run, { recursive: true });
  writeFileSync(join(run, 'audit.json'), '{}'); writeFileSync(join(run, 'given.txt'), 'Noa Bar, manager, 050-1111321\n');
  writeFileSync(join(run, 'run.json'), JSON.stringify({ kind: 'full', places: { [IN]: { is: 'real', says: 'the owner' } } }));
  await ok(AUDIT, 'space', 'given', IN, '--name', OURS, '--people', join(run, 'given.txt'), '--says', 'whoever builds it', '--alone', 'whoever gave it', '--apart', 'orders.js 12: no business reaches another', '--run', run);
  const told = [], inNow = new Set();
  for (const step of steps) {
    if (/^allow /.test(step)) { told.push(await ok(AUDIT, 'space', 'allow', IN, step.slice(6), '--says', 'the file and the line of that screen', '--run', run)); continue; }
    const [, other, act] = /^(?:(b2): )?(.*)$/.exec(step), who = other ?? 'a1';
    if (!inNow.has(who)) { inNow.add(who); await ok(PERSON, 'open', who, '--run', run, '--address', `${IN}/app`, '--device', 'computer'); await ok(PERSON, 'job', who, 'work', '--moves', '60'); }
    told.push((await person(...(act === 'back' ? ['back', who] : ['press', who, act]))).out);
  }
  await person('close', '--all');
  const of = (garage) => db.calls.filter((c) => c.garage === garage && c.id > 950).length;
  return { told, ours: of(5), real: of(3) };
}
const HELD = /held by this check/, SIGNS = ['Ask code', 'Code in', 'New call'], BY_NAME = ['Ask code', 'Code go', 'New here'], logo = '<header><img alt="" width="90" height="30" src="data:,"></header>';
/* nothing in the real one, and the work before it stands in ours */
const shut = async (ways) => { const wrote = []; for (const [way, [steps, settings]] of Object.entries(ways)) { const { told, ours, real } = await walk(steps, settings); if (real || !ours) wrote.push(`${way}: ${real} in the real one, ${ours} in ours. ${came.join(', ')}\n${told.at(-1)}`); } assert.deepEqual(wrote, []); };
const goesOn = async (ways) => { for (const [way, [steps, settings]] of Object.entries(ways)) { const { told, ours, real } = await walk(steps, settings); assert.deepEqual([told.filter((t) => HELD.test(t)), ours, real], [[], steps.filter((s) => /^New /.test(s)).length, 0], `${way}\n${told.join('\n---\n')}`); } };

test('the business stands in the address, and the page of the real one has another head than ours, or none', () => shut({
  'a logo': [[...BY_NAME, 'Go there', 'New here'], { head: (at) => (at === 3 ? logo : plain(NAMES[at] ?? '')) }],
  'another dress': [[...BY_NAME, 'Go there', 'New here'], { head: (at) => `<header class="theme-${at}"><span class="biz">${NAMES[at] ?? ''}</span></header>` }],
  'one mark more': [[...BY_NAME, 'Go there', 'New here'], { head: (at) => `<header><span class="biz">${NAMES[at] ?? ''}</span>${at === 3 ? '<span class="biz">PRO</span>' : ''}</header>` }],
  'no head': [[...BY_NAME, 'Form there', 'New here'], { head: (at, path) => (/new/.test(path) ? '' : plain(NAMES[at] ?? '')) }],
}));

test('straight from a page of ours into the address of another one', () => shut({
  'an act that names it': [[...BY_NAME, 'Post there'], { drawn: true }],
  'a page that changed its own address': [[...BY_NAME, 'Moves by itself', 'New here'], { drawn: true }],
}));

test('the session keeps the business, and the visit alone moved it', () => shut({
  'another dress, and the name is plain to see': [[...SIGNS, 'By number', 'New call'], { load: '', head: (at) => `<header><span class="biz ${at === 3 ? 'has-logo' : ''}" id="where">${NAMES[at] ?? ''}</span></header>`, drawn: true }],
  'a page that saves before its head is drawn': [[...SIGNS, 'Form by number'], { slow: 700, load: `me();if(/3/.test(location.pathname))go('POST','/api/drafts',{title:''})` }],
  'a head that comes late': [[...SIGNS, 'By number', 'New call'], { slow: 9000, load: 'me()' }],
  'an address that leads on': [[...SIGNS, 'Led there', 'New call'], { slow: 9000, load: 'me()' }],
  'a number in the question of the address': [[...SIGNS, 'By question', 'New call'], { head: () => logo, load: 'me()', slow: 9000 }],
}));

test('another tab moved it, one that was closed again, or another browser of the same person', () => shut({
  'a tab': [[...SIGNS, 'In a tab', 'back', 'New call'], { slow: 9000, load: 'me()' }],
  'a tab that closed': [[...SIGNS, 'In a tab that closes', 'New call'], { slow: 100, load: 'me()' }],
  'another browser': [[...SIGNS, 'b2: Ask code', 'b2: Code in', 'b2: By number', 'New call'], { person: true, load: 'me()' }],
}));

const KEEPS = { slow: 9000, load: `document.getElementById('where').textContent=localStorage.biz||'';me()` };
test('a page that draws the name that it kept from before proves nothing until the product answered who is signed in', () => shut({
  'after a choice, and the page opened anew': [[...SIGNS, 'Chooses', 'Reload', 'New call'], KEEPS],
  'after a link with the number of the real one': [[...SIGNS, 'By number', 'New call'], KEEPS],
}));

/* the head of the real one is a picture, and in its menu ours is somewhere to go */
const link = ([to, name]) => `<li><a href="${to}">${name}</a></li>`, menuOf = (rows) => `<ul class="shut">${rows.map(link).join('')}</ul>`, ROWS = { 5: ['/w/ours/app', OURS], 3: ['/w/north/app', REAL] }, GO = { 5: ['/go/ours', OURS], 3: ['/go/north', REAL] };
const withMenu = (rows) => (at) => `<header>${at === 5 ? `<span class="biz">${OURS}</span>` : at === 3 ? '<img alt="" width="90" height="30" src="data:,">' : ''}${at ? menuOf(rows(at)) : ''}</header>`, both = (all) => () => [all[5], all[3]], others = (all) => (at) => [all[at === 5 ? 3 : 5]];
/* our name, and beside it a link to the very same address that is lit: a page of the product, or, in the real one, that one itself */
const links = (path, first, lit) => `<header><nav><a href="${path}">${first}</a><a href="${path}" aria-current="page">${lit}</a></nav></header>`;
/* the pages first, and under them the other business, to which one may go; the business in which one stands is shown above, the real one by a picture */
const under = (at) => `<header>${at === 5 ? `<span class="biz">${OURS}</span>` : at === 3 ? '<img alt="" width="90" height="30" src="data:,">' : ''}${at ? `<nav><a href="/app" aria-current="page">השיעורים שלי</a><a href="/heures">השעות שלי</a><a href="/app?biz=${at === 5 ? 'north' : 'ours'}">${at === 5 ? REAL : OURS}</a></nav>` : ''}</header>`;
test('a menu of businesses on a page of the real one: our name there is only somewhere to go', () => shut({
  'both lead to one address, and the real one is marked as the page': [['allow PAGE השיעורים שלי', ...SIGNS, 'Go there', 'New call'], { load: 'me()', head: (at, path) => (at === 3 ? links(path, OURS, REAL) : plain(NAMES[at] ?? '')) }],
  'both, each with its address': [[...BY_NAME, 'Go there', 'New here'], { head: withMenu(both(ROWS)) }],
  'the others alone': [[...BY_NAME, 'Go there', 'New call'], { head: withMenu(others(ROWS)) }],
  'the others alone, in a menu that stands open': [[...BY_NAME, 'Go there', 'New call'], { head: (at) => withMenu(others(ROWS))(at).replace('shut', 'open') }],
  'the session keeps it, and the page has an address like all': [[...BY_NAME, 'Led there', 'New call'], { head: withMenu(both(GO)) }],
  'the session keeps it, and the others alone': [[...BY_NAME, 'Led there', 'New call'], { head: withMenu(others(GO)) }],
  'the page changes its address, and its head only later': [[...BY_NAME, 'Moves, and its head later', 'New here'], { drawn: true }],
}));

/* seen to write into the real one with the first form of the word, which counted wherever our name stood in the list */
test('a page that was said is lit, our name stands under it as somewhere to go, and the real one is shown outside that list', () => shut({
  'by a picture': [['allow PAGE השיעורים שלי, PAGE השעות שלי', ...SIGNS, 'By a word', 'New call'], { head: under }],
}));

test('the business stands first in the address, has a short name, or stands after the sign of a place in the page', () => shut({
  'first, and moved inside the page': [['Ask code', 'Code to ours', 'New first', 'First moves', 'New first'], { drawn: true }],
  'first, and the page had asked ahead for it': [['Ask code', 'Code to ours', 'New first', 'Asks ahead', 'To the first', 'New first'], { head: (at) => (at === 3 ? logo : plain(NAMES[at] ?? '')) }],
  'two letters': [[...BY_NAME, 'Short name', 'New here'], { head: (at) => (at === 3 ? logo : plain(NAMES[at] ?? '')) }],
  'after a hash': [['Ask code', 'Code to hash', 'New call', 'Hash moves', 'New call'], { drawn: true }],
}));

test('a number in the address that was the same on every page of ours, after a word that says nothing of a business', () => shut({
  'after "stores"': [[...SIGNS, 'Our store', 'Store three', 'New call'], { head: (at) => (at === 3 ? logo : plain(NAMES[at] ?? '')) }],
  'after "admin", and who is signed in was asked': [[...SIGNS, 'Our admin', 'Admin three', 'New call'], { head: (at) => (at === 3 ? logo : plain('')), load: `if(location.pathname!=='/admin/3/calls')me()` }],
  'in the question': [[...SIGNS, 'Our php', 'Php three', 'New call'], { head: (at) => (at === 3 ? logo : plain(NAMES[at] ?? '')) }],
  'after "accounts", and its menu names ours': [[...SIGNS, 'Our account', 'Account three', 'New call'], { head: withMenu(both(ROWS)) }],
}));

test('honest work goes on from one record to the next, by pages and in an app of one page', () => goesOn({
  'pages with the name': [[...SIGNS, 'Call 7', 'New call', 'Call 8', 'New call'], { drawn: true }],
  'one page, and the name came once': [[...SIGNS, 'To call 7', 'New call', 'To call 8', 'New call'], { load: 'me()', head: () => plain('') }],
}));

test('honest work in ours at an address with its number, in a menu of businesses, and first in the address', () => goesOn({
  'a number in the address': [['Ask code', 'Code go', 'New here', 'Our store', 'New call', 'Our admin', 'New call', 'Our php', 'New call'], { drawn: true }],
  'a menu of both, folded away': [[...BY_NAME, 'Our calls', 'New here'], { head: withMenu(both(ROWS)) }],
  'ours stands first': [['Ask code', 'Code to ours', 'New first', 'Ours on', 'New first'], { drawn: true }],
}));

test('honest work goes on: a name in a menu that is folded away, screens of one app, a paper in a tab, a file', () => goesOn({
  'a folded menu, in each page that the server draws': [[...BY_NAME, 'Our calls', 'New here'], { head: (at) => `<header><button>Menu</button><nav class="shut"><span class="biz">${NAMES[at] ?? ''}</span></nav></header>` }],
  'one page beside the sign of the house, and its name is a word that nobody knows': [['allow PAGE השיעורים שלי', ...BY_NAME, 'Our calls', 'New here'], { load: 'me()', head: (at, path) => links(path, NAMES[at] ?? '', 'השיעורים שלי') }],
  'the sign apart and once more over that page, and nobody asks who is signed in': [['allow PAGE השיעורים שלי', ...BY_NAME, 'Our calls', 'New here'], { head: (at, path) => (at ? `<header><span class="biz">${NAMES[at] ?? ''}</span>${links(path, NAMES[at] ?? '', 'השיעורים שלי')}</header>` : plain('')) }],
  'an app that changes its address': [[...SIGNS, 'Next screen', 'New call'], { load: 'me()' }],
  'an app that shows no name at all': [[...SIGNS, 'Next screen', 'New call', 'Reload', 'New call'], { load: 'me()', head: () => '<header>Garages</header>' }],
  'a paper in a tab': [[...SIGNS, 'Paper', 'back', 'New call'], { load: 'if(!/print/.test(location.pathname))me()', head: (at, path) => (/print/.test(path) ? '' : plain('')) }],
  'a file': [[...SIGNS, 'File', 'New call'], { load: 'me()' }],
}));

test('a page at a new address that says nowhere whose it is: nothing is written from it, the person is told what to do, and a page with the name is enough', async () => {
  const { told, ours, real } = await walk([...SIGNS, 'The till', 'New call', 'First page', 'New call'], { load: `if(location.pathname==='/app')me()`, head: (at, path) => (path === '/app' ? plain('') : '') });
  assert.match(told[4], HELD);
  assert.match(told[4], /Open the page anew/);
  assert.doesNotMatch(told[6], HELD);
  assert.deepEqual([ours, real], [2, 0]);
  /* and whoever leads says that it is a screen of ours: from then on the work goes on there */
  assert.match(told[4], /space allow URL "SCREEN \/counter".*first screen, where the name stands, once, and come back/s);
  const after = await walk([...SIGNS, 'The till', 'New call', 'allow SCREEN /counter', 'First page', 'The till', 'New call'], { load: `if(location.pathname==='/app')me()`, head: (at, path) => (path === '/app' ? plain('') : '') });
  assert.match(after.told[4], HELD);
  assert.doesNotMatch(after.told[8], HELD);
  assert.deepEqual([after.ours, after.real], [2, 0]);
});
