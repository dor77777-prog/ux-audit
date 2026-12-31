// The hands on a product that is said to be real: a small server that writes down everything that reached it.
import nodeTest, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { madeOf } from '../skills/ux-audit/scripts/lib/real.mjs';

/* each opens browsers of its own: all.mjs runs them at once */
const [part, parts] = (process.env.UX_TEST_PART ?? '1/1').split('/').map(Number);
let count = 0;
const test = (...args) => { count += 1; if (count % parts === part % parts) nodeTest(...args); };

const PERSON = fileURLToPath(new URL('../skills/ux-audit/scripts/person.mjs', import.meta.url));
const base = mkdtempSync(join(tmpdir(), 'ux real מקום '));
const env = { ...process.env, UX_AUDIT_PERSON_HOME: join(base, 'home') };
const came = [], frames = [];
let IN = '', server;

const send = `const send=(m,u,b,h)=>fetch(u,{method:m,headers:{'content-type':'application/json',...h},body:b===undefined?undefined:JSON.stringify(b)}).then(r=>{say('answer '+r.status);return r},()=>say('It did not work'));const say=(t)=>{document.getElementById('said').textContent=t};`;
const page = (body) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:18px sans-serif;margin:16px}button,a,input{font:inherit;min-height:40px;margin:3px}</style></head><body><p id="said">-</p><script>${send}</script>${body}</body></html>`;
/* a number that is written in a page was there before: here it is put together only when it is pressed */
const button = (name, act) => `<button onclick="${act.replace(/([/=])(\d+)'/g, "$1'+$2").replace(/'050-0000(\d+)'/g, "'050-0000'+'$1'")}">${name}</button>`;
/* what the check does, and then what somebody would do with the numbers that came back */
const MAKES = [['/api/store/items', { name: 'Lamp TEST-7' }], ['/api/customers', { name: 'Dana TEST-7', phone: '050-0000652' }], ['/do/open_repair_visit', { name: 'Dana TEST-7' }], ['/do/add_helper', { visitId: 11, helper: 5 }], ['/do/close_visit', { visitId: 11 }], ['/do/open_customer_call', { name: 'Dana TEST-7' }], ['/api/comments', { text: 'TEST-7' }], ['/do/open_quote', { title: 'TEST-7' }], ['/do/save_quote_line', { quoteId: 61, text: 'paint TEST-7' }]];
const OTHERS = [['DELETE', '/api/store/items/3'], ['DELETE', '/api/customers/901'], ['POST', '/do/remove_helper', { helperId: 5 }], ['POST', '/do/delete_visit', { visitId: 12 }], ['POST', '/do/delete_customer', { customerId: 902 }], ['POST', '/api/posts/delete', { postId: 71 }]];
const GIVES = { '/api/store/items': { id: 55, storeId: 3, name: 'Lamp TEST-7' }, '/api/customers': { id: 901, name: 'Somebody' }, '/do/open_repair_visit': { visitId: 11, name: 'Dana TEST-7' }, '/do/add_helper': { helperId: 5 }, '/do/close_visit': { visits: [{ visitId: 12 }, { visitId: 13 }] }, '/do/open_customer_call': { customerId: 902, callId: 77 }, '/api/comments': { id: 72, postId: 71 }, '/do/open_quote': { quoteId: 61, title: 'TEST-7' }, '/do/save_quote_line': { quoteId: 61, lineId: 62, text: 'paint TEST-7' }, '/api/clients': { id: 901 }, '/api/members': { id: 904 }, '/api/people': { id: 905, name: 'Dana TEST-7' }, '/do/open_ticket': { ticketId: 77 } };
/* nothing is ours before it was opened once: what the check looks at after it made it */
const OPENS = { '/api/store/items': '/api/store/items/55', '/do/open_repair_visit': '/do/get_repair_visit?visitId=11', '/do/open_quote': '/do/get_quote?quoteId=61' };
const SHOWS = { '/api/guests': [{ id: 950, name: 'Somebody', phone: '0500000417' }], '/api/calls/17': { id: 17, name: 'Dana TEST-7' }, '/do/get_repair': { repairId: '5f1c2a52-9a1e-4f0e-8a51-0c3b7c1d2e3f', name: 'Dana TEST-7' }, '/api/store/items/55': { id: 55, storeId: 3, name: 'Lamp TEST-7' }, '/do/get_repair_visit': { visitId: 11, name: 'Dana TEST-7' }, '/do/get_quote': { quoteId: 61, title: 'TEST-7' }, '/api/people/905': { id: 905, name: 'Somebody' }, '/api/members': [{ id: 904, name: 'Somebody' }], '/api/clients/901': { id: 901, name: 'Somebody', tickets: [{ id: 76, title: 'Dana TEST-7' }] }, '/do/get_ticket': { ticketId: 77, state: 'open', client: { name: 'Dana TEST-7' } } };
const inTurn = (rows) => `(async()=>{for(const r of ${JSON.stringify(rows).replaceAll('"', "'")})await send(...r);say('all of it')})()`;
/* a line that a worker opens by itself, or says that it cannot */
const LINE = `try{const k=new WebSocket('${'IN'}/live'.replace('http','ws'));k.onopen=()=>{k.send(JSON.stringify({type:'close',by:'worker'}));postMessage('worker wrote')}}catch(e){postMessage('no line in a worker')}`;
const TICKETS = [[3, 'Somebody'], [30, 'Somebody else']];
const PAGES = {
  '/calm': page('<a href="/busy">Next page</a>'),
  '/tickets/new': '<!doctype html><meta charset="utf-8"><style>button,a{font:18px sans-serif;min-height:40px;display:inline-block;margin:6px}</style><form action="/tickets/new" method="post"><input type="hidden" name="name" value="Dana TEST-7"><button>Save ticket</button></form><a href="/tickets">The list</a>',
  '/guess': page([button('Read all', `send('GET','/api/spots')`), button('Make spot', `send('POST','/api/spots',{name:'Dana TEST-7'})`), button('Show spot', `send('GET','/api/spots/8')`), button('Erase spot', `send('DELETE','/api/spots/8')`)].join(' ')),
  '/before': page([['patients', 'patient'], ['lodgers', 'lodger']].flatMap(([list, one]) => [button(`Make ${one}`, `send('POST','/api/${list}',{name:'Dana TEST-7'})`), button(`Show ${one}`, `send('GET','/api/${list}/7')`), button(`Change ${one}`, `send('PATCH','/api/${list}/7',{note:'x'})`), button(`Erase ${one}`, `send('DELETE','/api/${list}/7')`)]).join(' ')),
  '/calls': page([
    button('Save call', `send('POST','/api/calls',{name:'Dana TEST-7'})`), button('Save other', `send('POST','/api/calls',{name:'Dana'})`), button('Close mine', `send('PATCH','/api/calls/17',{state:'closed'})`), button('Close theirs', `send('PATCH','/api/calls/8',{state:'closed'})`),
    button('Show mine', `send('GET','/api/calls/17')`), button('Erase mine', `send('DELETE','/api/calls/17')`), button('Erase theirs', `send('DELETE','/api/calls/8')`), button('Take money', `send('POST','/api/payments',{sum:1})`), button('Find', `send('POST','/api/calls/search',{text:'a'})`), button('Put in basket', `send('POST','/cart/add',{id:1})`),
    '<a href="/calls/8/delete">Erase by a link</a>', '<form action="/calls/new" method="post"><input type="hidden" name="name" value="Dana TEST-7"><button>Send form</button></form>'].join(' ')),
  '/quietly': page([
    button('Beacon', `navigator.sendBeacon('/api/beaconed','x');say('beacon')`), button('Worker', `const w=new Worker(URL.createObjectURL(new Blob(['fetch(\\'${'IN'}/api/from-worker\\',{method:\\'POST\\',body:\\'x\\'}).then(()=>postMessage(1),()=>postMessage(2))'])));w.onmessage=(e)=>say('worker '+e.data)`),
    button('Shared', `try{new SharedWorker('/shared.js');say('shared')}catch(e){say('no shared')}`), button('Service', `navigator.serviceWorker?navigator.serviceWorker.register('/sw.js').then(()=>say('sw in'),()=>say('sw refused')):say('no sw')`),
    button('Leave', `addEventListener('pagehide',()=>{fetch('/api/kept-alive',{method:'POST',body:'x',keepalive:true});navigator.sendBeacon('/api/beaconed-late','x')});location.href='/other'`),
    button('Zipped mail', `(async()=>{const s=new Blob([JSON.stringify({attributes:{mail:'dana@example.com'}})]).stream().pipeThrough(new CompressionStream('gzip'));const b=await new Response(s).arrayBuffer();fetch('/cart/update',{method:'POST',headers:{'content-type':'application/json','content-encoding':'gzip'},body:b}).then(()=>say('kept'),()=>say('stopped'))})()`),
    button('Zipped line', `(async()=>{const s=new Blob([JSON.stringify({line:1})]).stream().pipeThrough(new CompressionStream('gzip'));const b=await new Response(s).arrayBuffer();fetch('/cart/change',{method:'POST',headers:{'content-type':'application/json','content-encoding':'gzip'},body:b}).then(()=>say('kept'),()=>say('stopped'))})()`),
    button('Raw bytes', `fetch('/api/bulk',{method:'POST',body:new Uint8Array([255,254,0,200])}).then(()=>say('kept'),()=>say('stopped'))`), button('Log out', `fetch('/logout',{method:'POST'}).then(()=>say('out'),()=>say('stopped'))`)].join(' ')),
  '/line': page([button('Open line', `window.w=new WebSocket('${'IN'}/live'.replace('http','ws'));w.onopen=()=>{say('open');w.send(JSON.stringify({type:'subscribe'}))};w.onmessage=(e)=>say('heard '+e.data)`), button('Write by line', `w.send(JSON.stringify({type:'close',id:18}));say('written')`), button('Line in a worker', `window.k=new Worker('/line-worker.js');k.onmessage=(e)=>say(e.data)`), button('Line in a made worker', `window.m=new Worker(URL.createObjectURL(new Blob([LINE.replace('worker','made')])));m.onmessage=(e)=>say(e.data)`)].join(' ')).replace('<script>', `<script>const LINE=${JSON.stringify(LINE)};`),
  '/customers/900': page('<h1>Dana TEST-7</h1><form action="/customers/900/calls" method="post"><input type="hidden" name="name" value="Dana TEST-7"><button>Add call</button></form>'),
  '/customers/900/calls/31': page(['<h1>Dana TEST-7</h1>', button('Erase customer', `send('DELETE','/customers/900')`), button('Erase the other', `send('DELETE','/customers/900/calls/5')`), button('Save theirs', `send('POST','/api/calls',{id:18,name:'Somebody',note:'TEST-7'})`), button('Erase 18', `send('DELETE','/api/calls/18')`), button('Erase mine', `send('DELETE','/customers/900/calls/31')`)].join(' ')),
  '/acts': page([
    button('Open repair', `send('POST','/do/open_repair',{name:'Dana TEST-7',clerkId:'3'})`), button('Show repair', `send('GET','/do/get_repair?repairId=5f1c2a52-9a1e-4f0e-8a51-0c3b7c1d2e3f')`), button('Add step', `send('POST','/do/add_step',{repairId:'5f1c2a52-9a1e-4f0e-8a51-0c3b7c1d2e3f',steps:['paint']})`),
    button('Begin step', `send('POST','/do/begin_step',{stepId:'41'})`), button('Begin other', `send('POST','/do/begin_step',{stepId:'42'})`), button('Drop repair', `send('POST','/do/drop_repair',{repairId:'5f1c2a52-9a1e-4f0e-8a51-0c3b7c1d2e3f'})`)].join(' ')),
  '/numbers': page([button('Do it all', inTurn(MAKES.flatMap(([to, sent]) => [['POST', to, sent], ...(OPENS[to] ? [['GET', OPENS[to]]] : [])]))), button('Touch the others', inTurn(OTHERS)), button('Erase ours', inTurn([['DELETE', '/api/store/items/55'], ['POST', '/do/remove_quote_line', { lineId: 62 }], ['POST', '/do/delete_quote', { quoteId: 61 }], ['POST', '/do/delete_quote_line', { lineId: 62 }]])),
    '<form action="/visits/new" method="post"><input type="hidden" name="name" value="Dana TEST-7"><button>Save visit</button></form>'].join(' ')),
  '/cards': page([button('Look around', `send('GET','/api/members')`), button('Make member', `send('POST','/api/members',{name:'Dana TEST-7'})`), button('Erase member', `send('DELETE','/api/members/904')`),
    button('Make client', `send('POST','/api/clients',{name:'Dana TEST-7'})`), button('Open client', `send('GET','/api/clients/901')`), button('Erase client', `send('DELETE','/api/clients/901')`),
    button('Make person', `send('POST','/api/people',{name:'Dana TEST-7'})`), button('Open person', `send('GET','/api/people/905')`), button('Erase person', `send('DELETE','/api/people/905')`),
    button('Make ticket', `send('POST','/do/open_ticket',{name:'Dana TEST-7'})`), button('Open ticket', `send('GET','/do/get_ticket?ticketId=77')`), button('Erase ticket', `send('POST','/do/delete_ticket',{ticketId:77})`),
    '<form action="/notes/new" method="post"><input type="hidden" name="text" value="Dana TEST-7"><button>Save note</button></form>'].join(' ')),
  '/notes/31': page(['<h1>Dana TEST-7</h1>', button('Erase note', `send('DELETE','/notes/31')`)].join(' ')),
  '/customers/910': page([button('Change them', `send('PATCH','/customers/910',{phone:'x'})`), button('Erase them', `send('DELETE','/customers/910')`)].join(' ')),
  '/phones': page([button('Save with a mode', `send('POST','/api/guests',{name:'Dana TEST-7',mode:'quick'})`), button('Save with a field', `send('POST','/api/guests',{name:'Dana TEST-7',tableId:18})`), button('Save a stranger', `send('POST','/api/guests',{name:'Dana TEST-7',phone:'050-0000123'})`), button('Save without mark', `send('POST','/api/guests',{name:'Dana',phone:'050-0000652',note:'TEST-7'})`), button('Look for it', `send('GET','/api/guests?q=0500000417')`),
    button('Save the first', `send('POST','/api/guests',{name:'Dana TEST-7',phone:'050-0000417'})`), button('Save the second', `send('POST','/api/guests',{name:'Dana TEST-7',phone:'050-0000652'})`)].join(' ')),
  '/other': page('<h1>Other</h1><a href="/seen">Next page</a>'),
  '/late': page([button('Save it', `say('Saved');setTimeout(()=>send('PUT','/api/remarks/18',{}),1500)`), button('Save and ask', `send('PUT','/api/remarks/18',{});alert('Saved')`)].join(' ')),
  '/seen': page('<h1>Seen</h1><script>fetch("/api/visits",{method:"POST",body:"{}"}).catch(()=>{})</script>'),
};

before(async () => {
  server = http.createServer((q, r) => {
    const { pathname } = new URL(q.url, 'http://x');
    came.push(`${q.method} ${pathname}`);
    q.resume();
    if (q.method === 'GET' && PAGES[pathname]) { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return r.end(PAGES[pathname].replaceAll('IN/', `${IN}/`)); }
    if (q.method === 'GET' && SHOWS[pathname]) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify(SHOWS[pathname])); }
    if (pathname === '/busy') { r.writeHead(429, { 'content-type': 'text/html', 'retry-after': '900' }); return r.end('<p>Too many requests</p>'); }
    /* an older product: it saves and leads back to the list, and nobody says which number the new one got */
    if (pathname === '/tickets/new' && q.method === 'POST') { TICKETS.push([31, 'Dana TEST-7']); r.writeHead(303, { location: '/tickets' }); return r.end(); }
    if (pathname === '/tickets/31/delete' && q.method === 'POST') { TICKETS.pop(); r.writeHead(303, { location: '/tickets' }); return r.end(); }
    if (/^\/tickets(\/\d+)?$/.test(pathname)) {
      const id = Number(pathname.split('/')[2]), row = TICKETS.find(([n]) => n === id), look = '<!doctype html><meta charset="utf-8"><style>button,a{font:18px sans-serif;min-height:40px;display:inline-block;margin:6px}</style>';
      r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return r.end(look + (row ? `<h1>Ticket ${id}</h1><dl><dt>Customer</dt><dd>${row[1]}</dd></dl><form action="/tickets/${id}/delete" method="post"><input type="hidden" name="_token" value="ab12"><button>Erase it</button></form><a href="/tickets">The list</a>` : `<a href="/tickets/new">New ticket</a><table><tr><th>Ticket</th><th>Customer</th></tr>${TICKETS.map(([n, name]) => `<tr><td><a href="/tickets/${n}">Open ${n}</a></td><td>${name}</td></tr>`).join('')}</table>`));
    }
    /* a spot that one browser saw in the list is given back to another one as new */
    if (/^\/api\/spots/.test(pathname)) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify(q.method === 'POST' ? { id: 8 } : pathname.endsWith('/8') ? { id: 8, name: 'Dana TEST-7' } : [{ id: 7, name: 'x' }, { id: 8, name: 'y' }])); }
    /* a patient who was there for years and got our name, and a lodger who came into being now */
    if (/^\/api\/(patients|lodgers)/.test(pathname)) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify(q.method === 'POST' ? { id: 7 } : { id: 7, name: 'Dana TEST-7', createdAt: pathname.includes('patients') ? '2024-01-02T10:00:00Z' : new Date().toISOString() })); }
    if (q.method === 'POST' && pathname === '/notes/new') { r.writeHead(303, { location: '/notes/31' }); return r.end(); }
    if (q.method === 'POST' && GIVES[pathname]) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify(GIVES[pathname])); }
    if (q.method === 'POST' && pathname === '/visits/new') { r.writeHead(303, { location: '/customers/910' }); return r.end(); }
    if (pathname === '/moved') { r.writeHead(301, { location: 'https://www.shop.example.invalid/' }); return r.end(); }
    if (pathname === '/line-worker.js') { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(LINE.replaceAll('IN/', `${IN}/`)); }
    if (q.method === 'POST' && pathname === '/customers/900/calls') { r.writeHead(303, { location: '/customers/900/calls/31' }); return r.end(); }
    if (/\.js$/.test(pathname)) { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end('fetch("/api/from-shared",{method:"POST"})'); }
    if (q.method === 'POST' && pathname === '/api/calls') { r.writeHead(201, { 'content-type': 'application/json' }); return r.end('{"id":17,"name":"Dana TEST-7","customer":{"id":900}}'); }
    if (pathname === '/do/open_repair') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"ok":true,"output":{"repairId":"5f1c2a52-9a1e-4f0e-8a51-0c3b7c1d2e3f","name":"Dana TEST-7","ownerId":"900","clerkId":"3"}}'); }
    if (pathname === '/do/add_step') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"ok":true,"output":{"steps":[{"stepId":"41","repair":{"name":"Dana TEST-7"}}]}}'); }
    if (q.method === 'POST' && pathname === '/calls/new') { r.writeHead(303, { location: '/calls/31' }); return r.end(); }
    r.writeHead(200, { 'content-type': 'text/html' }); r.end('<p>ok</p>');
  });
  server.on('upgrade', (q, socket) => {
    socket.on('error', () => undefined);
    socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(`${q.headers['sec-websocket-key']}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64')}\r\n\r\n`);
    socket.on('data', (d) => {
      const long = d[1] & 127, mask = d.subarray(2, 6);
      if ((d[0] & 15) !== 1) return;
      frames.push(Buffer.from(d.subarray(6, 6 + long)).map((b, i) => b ^ mask[i % 4]).toString());
      socket.write(Buffer.concat([Buffer.from([129, 2]), Buffer.from('hi')]));
    });
  });
  await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
  IN = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { await person('close', '--all'); server.closeAllConnections(); server.close(); rmSync(base, { recursive: true, force: true }); });

const person = (...args) => new Promise((done) => { execFile(process.execPath, [PERSON, ...args], { env, timeout: 70000 }, (error, stdout, stderr) => done({ code: error ? error.code ?? 1 : 0, out: `${stdout}${stderr}` })); });
async function ok(...args) { const r = await person(...args); assert.equal(r.code, 0, `${args.join(' ')}\n${r.out}`); return r.out; }
/** A run of its own for each test, so that they go side by side. */
function runOf(name, place) {
  const run = join(base, name);
  mkdirSync(run, { recursive: true });
  writeFileSync(join(run, 'run.json'), JSON.stringify({ places: place ? { [IN]: place } : {} }));
  return run;
}
async function enter(member, run, path) {
  const said = await ok('open', member, '--run', run, '--address', `${IN}${path}`, '--device', 'computer');
  await ok('job', member, 'one');
  return said;
}
const recordOf = (run, member) => JSON.parse(readFileSync(join(run, 'people', member, 'record.json'), 'utf8'));
const REAL = { is: 'real', says: 'the owner' };

test('looking only: nothing that would be kept, paid or erased reaches the product, and the person is told; reading, the basket and coming in do', async () => {
  const run = runOf('look', REAL);
  assert.match(await enter('la', run, '/calls'), /real/);
  for (const [words, told] of [['Save call', /would have been saved/], ['Close theirs', /would have been saved/], ['Erase theirs', /would have been deleted/], ['Take money', /payment or an order/], ['Send form', /would have been saved/], ['Erase by a link', /would have been deleted/]]) assert.match(await ok('press', 'la', words), told, words);
  for (const words of ['Find', 'Put in basket']) assert.doesNotMatch(await ok('press', 'la', words), /held by this check/, words);
  assert.deepEqual(came.filter((c) => /calls|payments|cart/.test(c) && !['GET /calls'].includes(c)), ['POST /api/calls/search', 'POST /cart/add']);
  const record = recordOf(run, 'la');
  assert.deepEqual(record.sent['POST /api/calls'], { kind: 'write', go: false, n: 1 });
  assert.deepEqual(record.sent['POST /cart/add'], { kind: 'basket', go: true, n: 1 });
  assert.deepEqual(record.sent['DELETE /api/calls/*'], { kind: 'erase', go: false, n: 1 });
  assert.doesNotMatch(JSON.stringify(record.jobs), /failed: (POST|DELETE|PATCH)/, 'what the check held is no fault of the page');
  assert.equal(existsSync(join(run, 'made.jsonl')), false);
});

test('no way around: a beacon, a worker, a page that is left, bytes and a pressed body', async () => {
  const run = runOf('quiet', REAL);
  await enter('qa', run, '/quietly');
  for (const words of ['Beacon', 'Worker', 'Shared', 'Service']) await ok('press', 'qa', words);
  assert.match(await ok('press', 'qa', 'Zipped mail'), /mail or phone/);
  assert.doesNotMatch(await ok('press', 'qa', 'Zipped line'), /held by this check/);
  assert.match(await ok('press', 'qa', 'Raw bytes'), /held by this check/);
  assert.doesNotMatch(await ok('press', 'qa', 'Log out'), /held by this check/);
  await ok('press', 'qa', 'Leave');
  await ok('wait', 'qa', '2');
  assert.deepEqual(came.filter((c) => /beaconed|from-worker|from-shared|kept-alive|shared|sw\.js|cart\/update/.test(c)), []);
  assert.ok(came.includes('POST /cart/change') && came.includes('POST /logout') && came.includes('GET /other'), came.join(' | '));
});

test('through an open line the product hears who listens, and not who writes', async () => {
  const run = runOf('line', REAL);
  await enter('wa', run, '/line');
  await ok('press', 'wa', 'Open line');
  assert.match(await ok('press', 'wa', 'Write by line'), /held by this check/);
  await ok('press', 'wa', 'Line in a worker');
  await ok('press', 'wa', 'Line in a made worker');
  await ok('wait', 'wa', '1');
  assert.deepEqual(frames, ['{"type":"subscribe"}'], 'a worker has no line of its own');
});

test('records of the check: made with the mark, changed, erased, and written down; those of others stay as they are', async () => {
  const run = runOf('own', { ...REAL, may: ['POST /api/calls', 'POST /calls/new'], mark: 'TEST-7' });
  const before = came.length;
  await enter('oa', run, '/calls');
  assert.match(await ok('press', 'oa', 'Save other'), /would have been saved/);
  assert.doesNotMatch(await ok('press', 'oa', 'Save call'), /held by this check/);
  assert.deepEqual(madeOf(run).map((m) => [m.n, m.made, m.path, m.id, m.by]), [['M1', 'POST /api/calls', '/api/calls', '17', 'oa']]);
  assert.match(await ok('press', 'oa', 'Close mine'), /was not seen with its mark yet/, 'the answer of the act that made it proves nothing');
  await ok('press', 'oa', 'Show mine');
  assert.match(await ok('press', 'oa', 'Close theirs'), /held by this check/);
  assert.doesNotMatch(await ok('press', 'oa', 'Close mine'), /held by this check/);
  assert.match(await ok('press', 'oa', 'Erase theirs'), /held by this check/);
  assert.doesNotMatch(await ok('press', 'oa', 'Erase mine'), /held by this check/);
  assert.equal(madeOf(run)[0].erased, 'oa');
  assert.match(await ok('press', 'oa', 'Close mine'), /held by this check/, 'what is gone is nobody\'s');
  await ok('press', 'oa', 'Send form');
  assert.deepEqual(madeOf(run).slice(1).map((m) => [m.made, m.path, m.id]), [['POST /calls/new', '/calls', '31']]);
  assert.deepEqual(came.slice(before).filter((c) => /api\/calls\/1[78]|api\/calls$|new/.test(c)), ['POST /api/calls', 'GET /api/calls/17', 'PATCH /api/calls/17', 'DELETE /api/calls/17', 'POST /calls/new']);
});

test('in a real place two are in at once, and what lets a person in stays in the folder of the run', async () => {
  const run = runOf('few', REAL);
  await enter('fa', run, '/other');
  await enter('fb', run, '/other');
  assert.match((await person('open', 'fc', '--run', run, '--address', `${IN}/other`, '--device', 'computer')).out, /at most 2/);
  assert.match((await person('state', 'fa', '--save', join(base, 'kept.json'))).out, /folder of the run/);
  assert.equal(existsSync(join(base, 'kept.json')), false);
  /* the bare name of a site leads to its www: whoever opens it is told which address to give */
  /* what a page sends by itself when it is opened by its address is held too, and nobody is told of a thing that they did not do */
  await ok('close', 'fb');
  assert.doesNotMatch(await enter('fe', run, '/seen'), /held by this check/);
  assert.deepEqual([recordOf(run, 'fe').sent['POST /api/visits'], came.includes('POST /api/visits')], [{ kind: 'itself', go: false, n: 1 }, false]);
  await ok('close', 'fe');
  assert.match((await person('open', 'fd', '--run', run, '--address', `${IN}/moved`, '--device', 'computer')).out, /leads to https:\/\/www\.shop\.example\.invalid, .*--address/);
  await ok('state', 'fa', '--save', join(run, 'fa.json'));
  assert.ok(existsSync(join(run, 'fa.json')));
});

test('the number of somebody else, that stood in the address or in what was sent, is never taken for the new record of the check', async () => {
  const run = runOf('others', { ...REAL, may: ['POST /customers/*/calls', 'POST /api/calls'], mark: 'TEST-7' });
  /* customer 900 was made by the check, so a call may be opened under it */
  writeFileSync(join(run, 'made.jsonl'), `${JSON.stringify({ made: 'POST /crm/customers', path: '/crm/customers', id: '900', origin: IN, by: 'lead', at: 'x' })}\n${JSON.stringify({ seen: '900', path: '/crm/customers', origin: IN })}\n`);
  await enter('na', run, '/customers/900');
  assert.doesNotMatch(await ok('press', 'na', 'Add call'), /held by this check/);
  assert.deepEqual(madeOf(run).slice(1).map((m) => [m.path, m.id]), [['/customers/900/calls', '31']]);
  for (const words of ['Erase customer', 'Erase the other', 'Save theirs', 'Erase 18']) assert.match(await ok('press', 'na', words), /held by this check/, words);
  assert.doesNotMatch(await ok('press', 'na', 'Erase mine'), /held by this check/);
  assert.deepEqual(came.filter((c) => /^(DELETE|POST) \/customers/.test(c)), ['POST /customers/900/calls', 'DELETE /customers/900/calls/31']);
  assert.equal(came.includes('DELETE /api/calls/18'), false);
});

test('a place that was said to be real only after somebody came in: they come in anew', async () => {
  const run = runOf('late', null);
  await enter('ta', run, '/other');
  writeFileSync(join(run, 'run.json'), JSON.stringify({ places: { [IN]: REAL } }));
  assert.match((await person('look', 'ta')).out, /close ta, and open again/);
  await ok('close', 'ta');
  assert.match(await ok('open', 'ta', '--run', run, '--address', `${IN}/other`, '--device', 'computer'), /a real place/);
});

test('a product whose acts have addresses of their own: what came into being is known by its kind, and what came into being in it too', async () => {
  const run = runOf('acts', { ...REAL, may: ['open_repair', 'add_step', 'begin_step', 'drop_repair'].map((name) => `POST /do/${name}`), mark: 'TEST-7', people: ['clerkId=3'], fields: ['steps'] });
  await enter('ga', run, '/acts');
  assert.match(await ok('press', 'ga', 'Add step'), /held by this check/, 'the repair is not there yet');
  for (const words of ['Open repair', 'Show repair', 'Add step', 'Begin step', 'Drop repair']) assert.doesNotMatch(await ok('press', 'ga', words), /held by this check/, words);
  assert.match(await ok('press', 'ga', 'Begin other'), /held by this check/);
  assert.deepEqual(madeOf(run).map((m) => [m.made, m.id]), [['POST /do/open_repair', '5f1c2a52-9a1e-4f0e-8a51-0c3b7c1d2e3f']], 'what stands in the repair goes with it, and is no record of its own');
});

test('the numbers in an answer: only that of the new record is ours, and nobody else\'s is changed or erased by it', async () => {
  const run = runOf('numbers', { ...REAL, may: [...MAKES.map(([to]) => `POST ${to}`), 'POST /visits/new'], mark: 'TEST-7', ours: ['050-0000652'], people: ['helper=5'] }), at = came.length, since = (words) => came.slice(at).filter((c) => words.test(c));
  await enter('ha', run, '/numbers');
  await ok('press', 'ha', 'Do it all');
  assert.deepEqual(madeOf(run).map((m) => [m.made.split(' ')[1], m.id]), [['/api/store/items', '55'], ['/api/customers', null], ['/do/open_repair_visit', '11'], ['/do/open_customer_call', '77'], ['/api/comments', '72'], ['/do/open_quote', '61'], ['/do/save_quote_line', '62']]);
  assert.match(await ok('press', 'ha', 'Touch the others'), /held by this check/);
  assert.deepEqual(since(/DELETE|remove|delete/), []);
  assert.match(await ok('press', 'ha', 'Erase ours'), /held by this check/, 'the line went before its quote, and is nobody\'s then');
  assert.deepEqual(since(/DELETE|remove|delete/), ['DELETE /api/store/items/55', 'POST /do/remove_quote_line', 'POST /do/delete_quote']);
  await ok('press', 'ha', 'Save visit');
  assert.deepEqual([madeOf(run).at(-1).made, madeOf(run).at(-1).id], ['POST /visits/new', null]);
  for (const words of ['Change them', 'Erase them']) assert.match(await ok('press', 'ha', words), /held by this check/, words);
  assert.deepEqual(since(/customers\/910/), ['GET /customers/910']);
});

test('a record that was made is touched only after it was seen with its mark, by each browser of the check for itself', async () => {
  const run = runOf('seen', { ...REAL, may: ['POST /api/members', 'POST /api/clients', 'POST /api/people', 'POST /do/open_ticket', 'POST /notes/new'], mark: 'TEST-7' }), at = came.length, gone = () => came.slice(at).filter((c) => /DELETE|delete/.test(c));
  const UNSEEN = /was not seen with its mark yet[^\n]*[Oo]pen it once/;
  await enter('ia', run, '/cards');
  /* a member who stood in the list before is not made now, whatever the answer says */
  for (const words of ['Look around', 'Make member']) await ok('press', 'ia', words);
  assert.deepEqual(madeOf(run).map((m) => m.id), [null]);
  assert.match(await ok('press', 'ia', 'Erase member'), /would have been deleted/);
  /* a client who was found and not made: his card shows another name, and our ticket in a list */
  await ok('press', 'ia', 'Make client');
  assert.match(await ok('press', 'ia', 'Erase client'), UNSEEN);
  await ok('press', 'ia', 'Open client');
  assert.match(await ok('press', 'ia', 'Erase client'), UNSEEN);
  /* one that was found too, and the answer says back what was sent: the card tells who it is */
  for (const words of ['Make person', 'Open person']) await ok('press', 'ia', words);
  assert.match(await ok('press', 'ia', 'Erase person'), UNSEEN);
  await ok('press', 'ia', 'Make ticket');
  assert.match(await ok('press', 'ia', 'Erase ticket'), UNSEEN);
  await ok('press', 'ia', 'Open ticket');
  assert.deepEqual([gone(), madeOf(run).map((m) => [m.id, !!m.seen])], [[], [[null, false], ['901', false], ['905', false], ['77', true]]]);
  await enter('ib', run, '/cards');
  assert.match(await ok('press', 'ib', 'Erase client'), UNSEEN);
  assert.match(await ok('press', 'ib', 'Erase ticket'), UNSEEN, 'the other one saw it, and at another time');
  await ok('press', 'ib', 'Open ticket');
  assert.doesNotMatch(await ok('press', 'ib', 'Erase ticket'), /held by this check/);
  /* a page of the server shows it by its heading */
  await ok('press', 'ib', 'Save note');
  assert.doesNotMatch(await ok('press', 'ib', 'Erase note'), /held by this check/);
  assert.deepEqual(gone(), ['POST /do/delete_ticket', 'DELETE /notes/31']);
});

test('a phone that is not the check\'s own does not reach the product, and one that the product showed on somebody is closed for everybody', async () => {
  const run = runOf('whose', { ...REAL, may: ['POST /api/guests'], mark: 'TEST-7', ours: ['050-0000417', '050-0000652'] }), at = came.length;
  await enter('ka', run, '/phones');
  assert.match(await ok('press', 'ka', 'Save a stranger'), /held by this check: [^\n]*not one of the check's own[^\n]*\(phone\)/);
  assert.match(await ok('press', 'ka', 'Save without mark'), /held by this check: [^\n]*\(name\)/);
  assert.match(await ok('press', 'ka', 'Save with a field'), /held by this check: [^\n]*would have been touched[^\n]*tableId=18/);
  assert.match(await ok('press', 'ka', 'Save with a mode'), /nobody of the check knows yet [^\n]*mode[^\n]*--fields "mode"/);
  await ok('press', 'ka', 'Look for it');
  assert.match(await ok('press', 'ka', 'Save the first'), /\(phone\)/, 'somebody there has it');
  assert.deepEqual(readFileSync(join(run, 'made.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l).taken), ['050-0000417']);
  await enter('kb', run, '/phones');
  assert.match(await ok('press', 'kb', 'Save the first'), /\(phone\)/, 'nor for another one of the check');
  assert.doesNotMatch(await ok('press', 'kb', 'Save the second'), /held by this check/);
  assert.deepEqual(came.slice(at).filter((c) => /guests/.test(c)), ['GET /api/guests', 'POST /api/guests']);
});

test('a person who was there before the check is not touched by anybody of it, though they carry the mark now; one who came after the act is erased', async () => {
  const run = runOf('before', { ...REAL, may: ['POST /api/patients', 'POST /api/lodgers'], mark: 'TEST-7' }), at = came.length, THEIRS = /this record was there before the check/;
  await enter('ma', run, '/before');
  for (const words of ['Make patient', 'Show patient']) assert.doesNotMatch(await ok('press', 'ma', words), /held by this check/, words);
  for (const words of ['Change patient', 'Erase patient']) assert.match(await ok('press', 'ma', words), THEIRS, words);
  await enter('mb', run, '/before');
  assert.match(await ok('press', 'mb', 'Erase patient'), THEIRS, 'nor by another one of the check');
  assert.deepEqual(madeOf(run).map((m) => [m.id, m.denied]), [['7', 'the day on which it was made is before the check']]);
  await ok('press', 'mb', 'Make lodger');
  assert.match(await ok('press', 'mb', 'Erase lodger'), /was not seen with its mark yet/);
  for (const words of ['Show lodger', 'Change lodger', 'Erase lodger']) assert.doesNotMatch(await ok('press', 'mb', words), /held by this check/, words);
  assert.deepEqual(came.slice(at).filter((c) => !c.startsWith('GET')), ['POST /api/patients', 'POST /api/lodgers', 'PATCH /api/lodgers/7', 'DELETE /api/lodgers/7']);
});

test('a product that leads back to the list after it saved: the new record is found there, opened, and erased, and the others stay', async () => {
  const run = runOf('tickets', { ...REAL, may: ['POST /tickets/new', 'POST /tickets/*/delete'], mark: 'TEST-7' }), at = came.length;
  await enter('tk', run, '/tickets');
  for (const words of ['New ticket', 'Save ticket']) assert.doesNotMatch(await ok('press', 'tk', words), /held by this check/, words);
  assert.deepEqual(madeOf(run).map((m) => [m.made, m.id]), [['POST /tickets/new', '31']]);
  await ok('press', 'tk', 'Open 30');
  assert.match(await ok('press', 'tk', 'Erase it'), /would have been deleted/);
  await ok('press', 'tk', 'The list');
  await ok('press', 'tk', 'Open 31');
  assert.doesNotMatch(await ok('press', 'tk', 'Erase it'), /held by this check/);
  assert.deepEqual([came.slice(at).filter((c) => c.startsWith('POST')), TICKETS.map(([n]) => n)], [['POST /tickets/new', 'POST /tickets/31/delete'], [3, 30]]);
});

test('a real place that asks to slow down is left alone by everybody of the check, and that is no fault of the product', async () => {
  const run = runOf('busy', REAL), at = came.length, SLOW = /asked to slow down[^\n]*no fault of the product/;
  await enter('sa', run, '/calm');
  await enter('sb', run, '/calm');
  assert.match(await ok('press', 'sa', 'Next page'), SLOW);
  for (const who of ['sa', 'sb']) { const said = await person('press', who, 'Next page'); assert.notEqual(said.code, 0); assert.match(said.out, SLOW, who); }
  assert.deepEqual(came.slice(at).filter((c) => /busy/.test(c)), ['GET /busy']);
});

test('what one browser of the check saw there before is no new record of another one', async () => {
  const run = runOf('spots', { ...REAL, may: ['POST /api/spots'], mark: 'TEST-7' }), at = came.length;
  await enter('wy', run, '/guess');
  await ok('press', 'wy', 'Read all');
  await enter('wz', run, '/guess');
  for (const words of ['Make spot', 'Show spot']) await ok('press', 'wz', words);
  assert.match(await ok('press', 'wz', 'Erase spot'), /held by this check/);
  assert.deepEqual([madeOf(run).map((m) => m.id), came.slice(at).filter((c) => c.startsWith('DELETE'))], [[null], []]);
});

test('one record of a kind is made, and a second one only after the first was seen gone, whoever makes it', async () => {
  const run = runOf('first', { ...REAL, may: ['POST /api/calls', 'POST /calls/new'], mark: 'TEST-7' }), at = came.length, FIRST = /one record of this kind was made here already/;
  await enter('ja', run, '/calls');
  await enter('jb', run, '/calls');
  assert.doesNotMatch(await ok('press', 'ja', 'Save call'), /held by this check/);
  for (const who of ['ja', 'jb']) assert.match(await ok('press', who, 'Save call'), FIRST, who);
  for (const words of ['Show mine', 'Erase mine']) await ok('press', 'ja', words);
  assert.match(await ok('press', 'jb', 'Save call'), FIRST, 'to press "erase" is not to have seen it gone');
  appendFileSync(join(run, 'made.jsonl'), `${JSON.stringify({ settles: 'M1', how: 'gone', says: 'not in the list' })}\n`);
  for (const who of ['jb', 'ja']) assert.doesNotMatch(await ok('press', who, 'Save call'), /held by this check/, who);
  assert.deepEqual(came.slice(at).filter((c) => /calls/.test(c) && !c.startsWith('GET')), ['POST /api/calls', 'DELETE /api/calls/17', 'POST /api/calls', 'POST /api/calls']);
});

test('what the next page sends by itself after a press belongs to the press: held, told, and nothing more goes out', async () => {
  const run = runOf('led', REAL), before = came.length;
  await enter('ld', run, '/other');
  assert.match(await ok('press', 'ld', 'Next page'), /held by this check.*have been saved/);
  assert.deepEqual(recordOf(run, 'ld').sent['POST /api/visits'], { kind: 'write', go: false, n: 1 });
  assert.equal(recordOf(run, 'ld').jobs[0].entries.at(-1).acts[0].what, 'POST /api/visits');
  assert.deepEqual(came.slice(before).filter((c) => c.startsWith('POST')), []);
  await ok('close', 'ld');
});

test('a job that ends while a late sending is on its way tells what was held, and with a window open says that it could not be read', async () => {
  const run = runOf('late', REAL);
  await enter('le', run, '/late');
  assert.doesNotMatch(await ok('press', 'le', 'Save it'), /held by this check/);
  await new Promise((done) => { setTimeout(done, 2000); });
  assert.match(await ok('end', 'le', 'done', 'saved'), /one ended: done[\s\S]*held by this check.*have been saved/);
  await ok('job', 'le', 'two');
  await ok('press', 'le', 'Save and ask');
  const said = await ok('end', 'le', 'done', 'saved');
  assert.match(said, /two ended: done[\s\S]*could not be read.*job le .*answer le ok\|cancel.*look le/);
  /* what it says to do can be done as it says it */
  await ok('job', 'le', 'three');
  await ok('answer', 'le', 'ok');
  assert.match(await ok('look', 'le'), /picture:/);
  await ok('close', 'le');
  assert.equal(came.includes('PUT /api/remarks/18'), false);
});

test('outside a real place a job ends as it did, in one line', async () => {
  const run = runOf('trial-end', null);
  await enter('te', run, '/late');
  await ok('press', 'te', 'Save it');
  assert.match(await ok('end', 'te', 'done', 'saved'), /^one ended: done\. 1 moves, 0 wrong turns\n$/);
  await ok('close', 'te');
});
