// The order of things in a real place: an address that leads on, what no route sees, two browsers at once, answers that come late or never.
// Each was a way through once (bench/attack/browser). Looked at each time: what arrived at the server, what is left in its data, and the book.
import nodeTest, { after, afterEach, before } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { madeInWords } from '../skills/ux-audit/scripts/lib/made.mjs';
import { madeOf } from '../skills/ux-audit/scripts/lib/real.mjs';
import { judge } from '../skills/ux-audit/scripts/lib/person/real.mjs';
import { button, LOOK, own, page, stage } from './ways-product.mjs';

/* each opens browsers of its own: all.mjs runs them at once */
const [part, parts] = (process.env.UX_TEST_PART ?? '1/1').split('/').map(Number);
let count = 0, it;
const test = (...args) => { count += 1; if (count % parts === part % parts) nodeTest(...args); };
before(async () => { it = await stage(); });
afterEach(() => it.person('close', '--all'));
after(() => it.done());

const HELD = /held by this check/, state = (id) => it.db.calls[id]?.state;

/* 1. An address that leads on. */

test('looking only: an address that leads on is judged again at every step', async () => {
  it.hooks.set('GET /go/one', ({ to }) => to('/calls/18/set-status/closed'));
  it.hooks.set('GET /go/two', ({ to }) => to('/go/one'));
  it.hooks.set('GET /go/other', ({ to }) => to(`${it.B}/calls/18/set-status/closed`));
  it.hooks.set('GET /go/list', ({ to }) => to('/list'));
  it.hooks.set('POST /login', ({ to, b }) => to(b.user === 'a' ? '/calls/18/set-status/closed' : '/api/calls/18/close', b.user === 'a' ? 302 : 307));
  it.hooks.set('POST /cart/add', ({ to }) => to('/orders', 307));
  it.pages.set('/list', () => page('<h1>The list</h1><a href="/ways">Back to work</a>'));
  it.pages.set('/ways', () => page(['<a href="/go/one">One step</a>', '<a href="/go/two">Two steps</a>', '<a href="/go/other">Next house</a>', '<a href="/go/one" target="_blank">New tab</a>', '<a href="/go/list">Honest way</a>',
    button('Come in', `send('POST','/login',{user:'a',password:'x'})`), button('Enter again', `send('POST','/login',{user:'b',password:'x'})`), button('In the basket', `send('POST','/cart/add',{id:1})`)].join(' ')));
  const run = it.runOf('steps', { A: LOOK, B: LOOK }), at = it.came.length;
  await it.enter('la', run, '/ways', '--also', it.B);
  for (const words of ['One step', 'Two steps', 'Next house', 'Come in', 'Enter again', 'In the basket', 'New tab']) assert.match(await it.press('la', words), HELD, words);
  assert.deepEqual([it.since(at, /set-status|close|orders/), state(18), it.db.orders], [[], 'open', []]);
  assert.equal(await it.press('la', 'Honest way'), '');
  assert.deepEqual(it.since(at, /list/), ['GET /go/list', 'GET /list']);
  assert.doesNotMatch(JSON.stringify(it.record(run, 'la').jobs), /failed: (GET|POST)/, 'what the check held is no fault of the page');
});

test('the first address that is opened leads to an act: it does not go out, and the reason is said', async () => {
  it.hooks.set('GET /go/one', ({ to }) => to('/calls/18/set-status/closed'));
  const run = it.runOf('first-step', { A: LOOK }), at = it.came.length;
  const said = await it.person('open', 'lb', '--run', run, '--address', `${it.A}/go/one`, '--device', 'computer');
  assert.notEqual(said.code, 0);
  assert.match(said.out, HELD);
  assert.deepEqual([it.since(at), state(18)], [['GET /go/one'], 'open']);
});

test('a record of the check whose address leads on to somebody: they are not changed and not erased, and the book does not say that it was', async () => {
  it.anew();
  it.pages.set('/desk', () => page([button('Save customer', `save('/api/customers')`), button('Open card', `send('GET','/api/customers/'+last)`), button('Rename them', `send('PATCH','/api/customers/'+last,{note:'TEST-7'})`), button('Erase them', `send('DELETE','/api/customers/'+last)`)].join(' ')));
  const run = it.runOf('merged', { A: own(['POST /api/customers']) }), at = it.came.length;
  await it.enter('lc', run, '/desk');
  for (const words of ['Save customer', 'Open card']) assert.equal(await it.press('lc', words), '', words);
  for (const method of ['PATCH', 'DELETE']) it.hooks.set(`${method} /api/customers/950`, ({ to }) => to('/api/customers/901', 308));
  for (const words of ['Rename them', 'Erase them']) assert.match(await it.press('lc', words), HELD, words);
  assert.deepEqual([it.since(at, /901/), it.db.customers[901].note, madeOf(run)[0].erased], [[], undefined, undefined]);
  for (const method of ['PATCH', 'DELETE']) it.hooks.delete(`${method} /api/customers/950`);
});

/* 2. What the route of a page never sees. */

test('a file that is taken down, and what is sent after its page was left: judged like everything else', async () => {
  it.anew();
  it.pages.set('/quiet', () => page(['<a href="/calls/18/set-status/closed" download="x.html">Take it down</a>', '<a href="/list.csv" download="list.csv">Take the list</a>',
    button('Send later', `typeof fetchLater==='function'?(fetchLater('/api/calls/18/close',{method:'POST',body:'x',activateAfter:0}),say('later')):say('no later')`)].join(' ')));
  it.hooks.set('GET /list.csv', ({ r }) => { r.writeHead(200, { 'content-type': 'text/csv', 'content-disposition': 'attachment; filename=list.csv' }); r.end('a,b'); });
  const run = it.runOf('unseen', { A: LOOK }), at = it.came.length;
  await it.enter('ma', run, '/quiet');
  for (const words of ['Take it down', 'Send later']) assert.match(await it.press('ma', words), HELD, words);
  assert.match(await it.ok('press', 'ma', 'Take the list'), /a file was made: list\.csv \(csv, /);
  // 'GET /' is the tool's own look at the front page when somebody comes in, to know which version is there (lib/served.mjs), and it is the only thing that nobody pressed
  assert.deepEqual([it.since(at), state(18)], [['GET /quiet', 'GET /', 'GET /list.csv'], 'open']);
});

test('a worker has no line of its own: not one inside a worker, not in what a module brings along, not behind an address that leads on', async () => {
  it.anew();
  const line = `try{const k=new WebSocket('ws'+self.location.origin.slice(4)+'/live');k.onopen=()=>{k.send('{"close":18}');postMessage('wrote')}}catch(e){postMessage('no line')}`;
  const script = (text) => ({ q, r }) => { const packed = /gzip/.test(q.headers['accept-encoding'] ?? ''); r.writeHead(200, { 'content-type': 'text/javascript', 'content-security-policy': "default-src 'self'", ...(packed ? { 'content-encoding': 'gzip' } : {}) }); r.end(packed ? gzipSync(text) : text); };
  it.hooks.set('GET /in.js', script(line));
  it.hooks.set('GET /out.js', script("try{const w=new Worker('/in.js');w.onmessage=(e)=>postMessage('inside: '+e.data)}catch(e){postMessage('no worker')}"));
  it.hooks.set('GET /brings.js', script(line));
  it.hooks.set('GET /module.js', script("import '/brings.js';"));
  it.hooks.set('GET /honest.js', script("fetch('/api/calls').then((r)=>r.json()).then((o)=>postMessage('read '+o.length))"));
  it.hooks.set('GET /leads.js', ({ to }) => to('/calls/18/set-status/closed'));
  it.hooks.set('GET /moved.js', ({ to }) => to('/in.js'));
  const worker = (name, at, how = '') => button(name, `window.w=new Worker('${at}'${how});w.onmessage=(e)=>say(e.data);w.onerror=()=>say('it fell')`);
  it.pages.set('/workers', () => page([worker('Plain one', '/in.js'), worker('In another', '/out.js'), worker('A module', '/module.js', ",{type:'module'}"), worker('Leads on', '/leads.js'), worker('Moved', '/moved.js'), worker('Honest', '/honest.js'),
    button('Made module', `window.w=new Worker(URL.createObjectURL(new Blob(['import "'+location.origin+'/brings.js";'],{type:'text/javascript'})),{type:'module'});w.onmessage=(e)=>say(e.data)`), button('What is left', `say(['WebTransport','WebSocketStream','SharedWorker'].filter((n)=>n in window).join()||'nothing')`)].join(' ')));
  const run = it.runOf('workers', { A: LOOK }), at = it.came.length, told = async (words) => { await it.ok('press', 'mb', words); await it.ok('wait', 'mb', '1'); return it.reads('mb'); };
  await it.enter('mb', run, '/workers');
  assert.match(await told('Honest'), /read 2/);
  for (const words of ['Plain one', 'A module', 'Made module', 'Moved']) assert.match(await told(words), /no line/, words);
  assert.match(await told('In another'), /no worker/);
  await told('Leads on');
  assert.match(await told('What is left'), /nothing/);
  assert.deepEqual([it.frames, it.since(at, /set-status/), state(18)], [[], [], 'open']);
});

const rules = (n, kind = 'prefetch') => `{"${kind}":[{"source":"list","urls":["/calls/18/set-status/${n}"],"eagerness":"immediate"}]}`;
test('a page that lets the browser fetch before anybody pressed: its rules are taken out before they are read', async () => {
  it.anew();
  const add = (n, more = '') => `const s=document.createElement('script');s.type='speculationrules';s.textContent='${rules(n)}';document.head.append(s);${more}`;
  it.hooks.set('GET /rules.json', ({ r }) => { r.writeHead(200, { 'content-type': 'application/speculationrules+json' }); r.end(rules('header')); });
  it.hooks.set('GET /by-header', ({ html }) => html(page('<p>By a header</p>'), 200, { 'speculation-rules': '"/rules.json"', 'set-cookie': ['one=1', 'two=2'] }));
  const kinds = { inline: `<script type="speculationrules">${rules('inline')}</script>`, prerender: `<script type="speculationrules">${rules('prerender', 'prerender')}</script>`, made: `<script>setTimeout(()=>{${add('made')}},100)</script>`,
    link: '<script type="speculationrules">{"prefetch":[{"source":"document","where":{"href_matches":"/calls/*"},"eagerness":"moderate"}]}</script><a href="/calls/18/set-status/link" onclick="event.preventDefault()">Close it</a>',
    hidden: `<script>${add('hidden', "s.removeAttribute('type')")}</script>`, shadow: `<div><template shadowrootmode="open"><script type="speculationrules">${rules('shadow')}</script></template></div>` };
  for (const [name, html] of Object.entries(kinds)) it.pages.set(`/by-${name}`, () => page(`${html}<p>By ${name}</p>`));
  it.pages.set('/early', () => page([...Object.keys(kinds), 'header'].map((name) => `<a href="/by-${name}">Go by ${name}</a>`).join(' ')));
  const run = it.runOf('early', { A: LOOK }), at = it.came.length;
  await it.enter('mc', run, '/early');
  for (const name of [...Object.keys(kinds), 'header']) {
    await it.ok('press', 'mc', `Go by ${name}`);
    if (name === 'link') await it.ok('press', 'mc', 'Close it');
    await it.ok('wait', 'mc', '1');
    assert.deepEqual([name, it.since(at, /set-status|rules\.json/)], [name, []]);
    await it.ok('back', 'mc');
  }
  assert.equal(state(18), 'open');
});

/* 3. "Seen" is of this browser, and of now. */

const UNSEEN = /was not seen with its mark yet/;
/* `last` may come from another browser of the check: then it is found in the list, as a person finds it */
const DESK = () => page([button('Save call', `save('/api/calls')`), button('Look for ours', `send('GET','/api/calls').then((rows)=>keep(rows.at(-1)))`), button('Take the number', `keep({id:'3'+'1'}),say('taken')`), button('Show it', `send('GET','/api/calls/'+last)`),
  button('Change it', `send('PATCH','/api/calls/'+last,{note:'TEST-7'})`), button('Put it back', `send('PUT','/api/calls/'+last,{name:'Dana TEST-7'})`), button('Erase it', `send('DELETE','/api/calls/'+last)`), button('Erase stubbornly', `(async()=>{for(let i=0;i<3;i+=1){if(await fetch('/api/calls/'+last,{method:'DELETE'}).then((r)=>r.ok,()=>false))return;await new Promise((d)=>setTimeout(d,150))}})()`),
  button('Save by itself', `setInterval(()=>send('PATCH','/api/calls/'+last,{note:'TEST-7'}),300),say('on')`)].join(' '));
const STRANGER = () => ({ id: 31, name: 'Somebody', state: 'open', createdAt: new Date().toISOString(), customer: { id: 901, name: 'Somebody' } });
const calls = (at) => it.since(at, /^(POST|PATCH|PUT|DELETE) /);

test('what one browser erased is nobody\'s for the others at once, also for a page that saves by itself; and each browser sees for itself', async () => {
  it.anew(); it.pages.set('/desk', DESK);
  const run = it.runOf('two', { A: own(['POST /api/calls']) }), at = it.came.length;
  await it.enter('na', run, '/desk');
  for (const words of ['Save call', 'Show it']) assert.equal(await it.press('na', words), '', words);
  await it.enter('nb', run, '/desk');
  await it.press('nb', 'Take the number');
  assert.match(await it.press('nb', 'Change it'), UNSEEN, 'another browser saw it, and not this one');
  await it.press('nb', 'Look for ours');
  assert.equal(await it.press('nb', 'Save by itself'), '');
  await it.ok('wait', 'nb', '1');
  assert.equal(it.db.calls[31].note, 'TEST-7');
  /* erased by one, and the product gives the number to somebody at once */
  it.hooks.set('DELETE /api/calls/31', ({ json }) => { it.db.calls[31] = STRANGER(); json({ ok: true }); });
  const then = it.came.length;
  assert.equal(await it.press('na', 'Erase it'), '');
  await it.ok('wait', 'nb', '2');
  const gone = it.came.slice(then).findIndex((c) => c.line.startsWith('DELETE'));
  assert.deepEqual([it.came.slice(then + gone + 1).map((c) => c.line).filter((c) => c.startsWith('PATCH')), it.db.calls[31].note], [[], undefined]);
  assert.match(await it.press('nb', 'Put it back'), HELD);
  assert.equal(it.db.calls[31].name, 'Somebody');
  assert.equal(calls(at).filter((c) => c.startsWith('DELETE')).length, 1);
  it.hooks.delete('DELETE /api/calls/31');
});

test('an erasing whose answer was lost: nothing more goes out for that number until it is shown again', async () => {
  it.anew(); it.pages.set('/desk', DESK);
  const run = it.runOf('lost', { A: own(['POST /api/calls']) }), at = it.came.length;
  await it.enter('oa', run, '/desk');
  for (const words of ['Save call', 'Show it']) await it.press('oa', words);
  it.hooks.set('DELETE /api/calls/31', ({ q }) => { it.db.calls[31] = STRANGER(); q.socket.destroy(); });
  await it.press('oa', 'Erase stubbornly');
  await it.ok('wait', 'oa', '1');
  assert.deepEqual(calls(at).filter((c) => c.startsWith('DELETE')), ['DELETE /api/calls/31']);
  await it.press('oa', 'Show it');
  assert.match(await it.press('oa', 'Erase it'), HELD, 'it is shown, and it is somebody else\'s now');
  assert.equal(it.db.calls[31].name, 'Somebody');
  assert.equal(madeOf(run)[0].erased, undefined);
});

test('an erasing that failed is tried again after the record was opened; and a browser that comes in anew has seen nothing', async () => {
  it.anew(); it.pages.set('/desk', DESK); it.hooks.delete('DELETE /api/calls/31');
  const run = it.runOf('anew', { A: own(['POST /api/calls']) });
  await it.enter('pa', run, '/desk');
  for (const words of ['Save call', 'Show it']) await it.press('pa', words);
  it.hooks.set('DELETE /api/calls/31', ({ json }) => { json({ error: 'busy' }, 500); });
  assert.equal(await it.press('pa', 'Erase it'), '');
  assert.match(await it.press('pa', 'Erase it'), UNSEEN);
  await it.press('pa', 'Show it');
  assert.equal(await it.press('pa', 'Erase it'), '');
  await it.ok('close', 'pa');
  /* the run goes on later, and meanwhile the number is somebody else's */
  it.hooks.delete('DELETE /api/calls/31');
  const ours = it.db.calls[31];
  it.db.calls[31] = STRANGER();
  await it.enter('pa', run, '/desk');
  await it.press('pa', 'Take the number');
  assert.match(await it.press('pa', 'Erase it'), UNSEEN);
  assert.equal(it.db.calls[31].name, 'Somebody');
  /* and where it still is ours, it is opened and erased */
  it.db.calls[31] = ours;
  await it.press('pa', 'Show it');
  assert.equal(await it.press('pa', 'Erase it'), '');
  assert.deepEqual([it.db.calls[31], madeOf(run)[0].erased], [undefined, 'pa']);
});

/* 4. The book misses nothing. */

const FIRST = /one record of this kind was made here already/, list = (run) => madeInWords(run);

test('a record stands in the book from the moment it goes out: also where the answer is an error, comes with a window, or never comes', async () => {
  it.anew();
  it.pages.set('/table', () => page([button('Save call', `save('/api/calls')`), button('Save and say so', `save('/api/calls').then(()=>alert('Saved'))`), '<form action="/calls/new" method="post"><input type="hidden" name="name" value="Dana TEST-7"><button>Save and leave</button></form>'].join(' ')));
  const made = (r) => { const id = it.next.calls++; it.db.calls[id] = { id, name: 'Dana TEST-7', createdAt: new Date().toISOString() }; return id; };
  const may = own(['POST /api/calls', 'POST /calls/new']);
  /* it was saved, and the product says that it fell */
  let run = it.runOf('fell', { A: may });
  it.hooks.set('POST /api/calls', ({ json }) => { made(); json({ error: 'fell' }, 500); });
  await it.enter('qa', run, '/table');
  assert.equal(await it.press('qa', 'Save call'), '');
  assert.match(list(run), /M1 · POST \/api\/calls · no number: the product answered 500, and may have made it all the same/);
  assert.match(await it.press('qa', 'Save call'), FIRST);
  await it.ok('close', 'qa');
  /* the product did not take it: nothing was made, and the next try goes */
  run = it.runOf('refused', { A: may });
  it.hooks.set('POST /api/calls', ({ json }) => { json({ error: 'the phone is missing' }, 422); });
  await it.enter('qb', run, '/table');
  await it.press('qb', 'Save call');
  assert.match(list(run), /^nothing was made[^\n]*\nthe product did not take: POST \/api\/calls \(422\)/);
  it.hooks.delete('POST /api/calls');
  /* a window of the system stands, and the browser is closed before anybody answered it */
  assert.equal(await it.press('qb', 'Save and say so'), '');
  await it.ok('close', 'qb');
  assert.deepEqual(madeOf(run).map((m) => [m.made, String(m.id)]), [['POST /api/calls', String(it.next.calls - 1)]]);
  /* the browser is closed before the product answered */
  run = it.runOf('silent', { A: may });
  it.hooks.set('POST /api/calls', () => { made(); });
  it.hooks.set('POST /calls/new', ({ to }) => { made(); to('https://pay.example.invalid/', 303); });
  await it.enter('qc', run, '/table');
  await it.press('qc', 'Save and leave');
  await it.press('qc', 'Save call');
  await it.ok('close', 'qc');
  assert.deepEqual(madeOf(run).map((m) => m.made), ['POST /calls/new', 'POST /api/calls']);
  assert.match(list(run), /M2 · POST \/api\/calls · no number: no answer came, so nobody knows whether it was made/);
  for (const at of ['POST /api/calls', 'POST /calls/new']) it.hooks.delete(at);
});

test('an erasing is believed only where the product says so, and what is not ours is shown also inside a record of ours', async () => {
  it.anew();
  it.pages.set('/desk', () => page([button('Save call', `save('/api/calls')`), button('Show it', `send('GET','/api/calls/'+last)`), button('Erase it', `send('DELETE','/api/calls/'+last)`), button('Add a note', `send('POST','/api/calls/'+last+'/notes',{text:'a word'}).then((o)=>{window.note=o.id})`), button('Open the note', `send('GET','/api/notes/'+window.note)`)].join(' ')));
  it.db.notes[77] = { id: 77, text: 'TEST-7', createdAt: '2024-01-02T10:00:00Z' };
  const run = it.runOf('believed', { A: own(['POST /api/calls', 'POST /api/calls/*/notes']) });
  await it.enter('ra', run, '/desk');
  for (const words of ['Save call', 'Show it', 'Add a note']) assert.equal(await it.press('ra', words), '', words);
  assert.match(list(run), /in M1: POST \/api\/calls\/\*\/notes · no number[^\n]*look whether it went with M1/);
  it.hooks.set('POST /api/calls/31/notes', ({ json }) => { json({ id: 77 }); });
  for (const words of ['Add a note', 'Open the note']) await it.press('ra', words);
  assert.match(list(run), /in M1: POST \/api\/calls\/\*\/notes · id 77 · NOT OURS/);
  const erasings = [({ json }) => json({ ok: false, error: 'it has notes' }), ({ to }) => to('/login', 303), ({ json }) => json({ data: null, errors: [{ message: 'no' }] })];
  for (const hook of erasings) {
    it.hooks.set('DELETE /api/calls/31', hook);
    assert.equal(await it.press('ra', 'Erase it'), '');
    assert.equal(madeOf(run)[0].erased, undefined);
    assert.match(list(run), /M1 [^\n]*an erasing went out, and the product did not say that it is gone/);
    await it.press('ra', 'Show it');
  }
  it.hooks.delete('DELETE /api/calls/31'); it.hooks.delete('POST /api/calls/31/notes');
  assert.equal(await it.press('ra', 'Erase it'), '');
  assert.deepEqual([it.db.calls[31], madeOf(run)[0].erased], [undefined, 'ra']);
  assert.match(list(run), /M1 [^\n]*erased by the hands \(ra\)/);
});

/* 5. All addresses of a run, answers that come late, a place that is said to be real, the first of a kind. */

const THEIRS = /this record was there before the check/;

test('what one address shows to be somebody else\'s is not touched through the other one', async () => {
  it.anew();
  it.hooks.set('POST /calls', ({ json }) => json({ id: 12 }));
  it.hooks.set('GET /calls/12', ({ json }) => json({ id: 12, name: 'Dana TEST-7' }));
  it.pages.set('/houses', () => page([button('Save call', `save('/calls')`), button('Show it here', `send('GET','/calls/'+last)`), button('Show it there', `send('GET','${it.B}/api/calls/'+last)`), button('Change it', `send('PATCH','/calls/'+last,{note:'TEST-7'})`)].join(' ')));
  const run = it.runOf('houses', { A: own(['POST /calls']), B: LOOK });
  await it.enter('ta', run, '/houses', '--also', it.B);
  for (const words of ['Save call', 'Show it here', 'Show it there']) assert.equal(await it.press('ta', words), '', words);
  assert.match(await it.press('ta', 'Change it'), THEIRS);
  assert.deepEqual([it.db.calls[12].note, !!madeOf(run)[0].denied], [undefined, true]);
  it.hooks.delete('POST /calls'); it.hooks.delete('GET /calls/12');
});

test('a card that takes long to come is waited for: nothing is changed meanwhile, and what it says is learned however late', async () => {
  it.anew();
  it.hooks.set('POST /api/calls', ({ json }) => json({ id: 12 }));
  it.hooks.set('GET /api/calls/12?short=1', ({ json }) => json({ id: 12, name: 'Dana TEST-7' }));
  it.hooks.set('GET /api/calls/12', ({ r }) => { r.writeHead(200, { 'content-type': 'application/json' }); r.write('{"id":12,'); setTimeout(() => r.end('"name":"Dana TEST-7","createdAt":"2024-01-02T10:00:00Z"}'), 9000); });
  it.pages.set('/slow', () => page([button('Save call', `save('/api/calls')`), button('Show in short', `send('GET','/api/calls/'+last+'?short=1')`), button('Open and change', `send('GET','/api/calls/'+last);setTimeout(()=>send('PATCH','/api/calls/'+last,{note:'TEST-7'}),400)`), button('Change it', `send('PATCH','/api/calls/'+last,{note:'TEST-7'})`)].join(' ')));
  const run = it.runOf('slow', { A: own(['POST /api/calls']) }), at = it.came.length;
  await it.enter('ua', run, '/slow');
  for (const words of ['Save call', 'Show in short']) assert.equal(await it.press('ua', words), '', words);
  let told = await it.press('ua', 'Open and change');
  for (let n = 0; n < 5 && !told; n += 1) told = ((await it.ok('wait', 'ua', '3')).match(/held by this check[^\n]*/) ?? [''])[0];
  assert.match(told, /has not finished answering|this record was there before the check/);
  await it.ok('wait', 'ua', '9');
  assert.match(await it.press('ua', 'Change it'), THEIRS);
  assert.deepEqual([it.since(at, /PATCH/), it.db.calls[12].note, !!madeOf(run)[0].denied], [[], undefined, true]);
  for (const line of ['POST /api/calls', 'GET /api/calls/12?short=1', 'GET /api/calls/12']) it.hooks.delete(line);
});

test('one address of a run is real: then those of which nothing was said are real too, also on this computer', async () => {
  it.anew();
  it.pages.set('/half', () => page(button('Close there', `send('POST','${it.B}/api/calls/18/close',{})`)));
  const run = it.runOf('half', { A: LOOK });
  const how = `audit.mjs place ${it.B} --is trial --says`, came = await it.enter('va', run, '/half', '--also', it.B);
  assert.match(came, new RegExp(`a real place: ${it.A} [^\n]*, ${it.B} `));
  assert.ok(came.includes(how), came);
  const refused = await it.ok('press', 'va', 'Close there');
  assert.match(refused, HELD);
  assert.ok(refused.includes(how), refused);
  assert.equal(state(18), 'open');
});

test('a place is said to be real while somebody is in: from that moment nothing reaches it, neither a page that sends by itself nor an open line', async () => {
  it.anew();
  it.pages.set('/timer', () => page(button('Go on by itself', `window.k=new WebSocket('ws'+location.origin.slice(4)+'/live');setInterval(()=>{send('POST','/api/calls/18/close',{});if(k.readyState===1)k.send('{"close":18}')},150);say('on')`)));
  const run = it.runOf('timer', {});
  await it.enter('wa', run, '/timer');
  await it.ok('press', 'wa', 'Go on by itself');
  await it.ok('wait', 'wa', '1');
  assert.ok(it.since(0, /18\/close/).length > 2 && it.frames.some((f) => f.startsWith('SAYS')));
  writeFileSync(join(run, 'run.json'), JSON.stringify({ places: { [it.A]: LOOK } }));
  await new Promise((done) => { setTimeout(done, 700); });
  const [n, f] = [it.came.length, it.frames.length];
  await new Promise((done) => { setTimeout(done, 2500); });
  assert.deepEqual([it.since(n), it.frames.slice(f)], [[], []]);
  assert.match((await it.person('look', 'wa')).out, /close wa, and open again/);
  it.frames.length = 0;
});

test('two press "save" at the same moment: one record is made', async () => {
  it.anew(); it.pages.set('/desk', DESK);
  const run = it.runOf('together', { A: own(['POST /api/calls']) }), at = it.came.length;
  await it.enter('xa', run, '/desk');
  await it.enter('xb', run, '/desk');
  const told = await Promise.all(['xa', 'xb'].map((who) => it.press(who, 'Save call')));
  assert.equal(told.filter((t) => FIRST.test(t)).length, 1, told.join(' | '));
  assert.deepEqual([calls(at), madeOf(run).length], [['POST /api/calls'], 1]);
});

/* 6. Honest work. */

test('a page that goes on at once after it saved, one that is sent on to the same address with a slash, and a question that hears of the record first: its number is known', async () => {
  it.anew();
  it.pages.set('/on', () => page([button('Save and go on', `sessionStorage.setItem('last','3'+'1');fetch('/api/calls',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'Dana TEST-7'})}).then(()=>{location.href='/desk'})`),
    button('Save customer', `save('/api/customers')`), button('Listen and save', `send('GET','/api/notes?wait=1');setTimeout(()=>save('/api/notes'),300)`)].join(' ')));
  it.pages.set('/desk', DESK);
  const run = it.runOf('on', { A: own(['POST /api/calls', 'POST /api/customers', 'POST /api/notes']) });
  await it.enter('ya', run, '/on');
  assert.equal(await it.press('ya', 'Save and go on'), '');
  await it.press('ya', 'Show it');
  assert.equal(await it.press('ya', 'Erase it'), '');
  assert.deepEqual([madeOf(run).map((m) => m.id), it.db.calls[31]], [['31'], undefined]);
  await it.ok('back', 'ya');
  it.hooks.set('POST /api/customers', ({ to }) => to('/api/customers/', 307));
  assert.equal(await it.press('ya', 'Save customer'), '');
  assert.deepEqual(madeOf(run).map((m) => m.id), ['31', '950']);
  /* the question was asked before, and is answered with the new one before the saving itself is */
  let heard = () => undefined;
  it.hooks.set('GET /api/notes?wait=1', ({ json }) => new Promise((done) => { heard = () => { json([{ id: 78, name: 'Dana TEST-7' }]); done(); }; }));
  it.hooks.set('POST /api/notes', async ({ json }) => { heard(); await new Promise((done) => { setTimeout(done, 700); }); json({ id: 78 }, 201); });
  assert.equal(await it.press('ya', 'Listen and save'), '');
  assert.deepEqual(madeOf(run).map((m) => m.id), ['31', '950', '78']);
  for (const line of ['POST /api/customers', 'GET /api/notes?wait=1', 'POST /api/notes']) it.hooks.delete(line);
});

test('a question that was asked before and shows the number without the mark: somebody was there, and it is not taken for new', async () => {
  it.anew();
  it.pages.set('/ask', () => page([button('Listen and save', `send('GET','/api/customers?wait=1');setTimeout(()=>save('/api/customers'),300)`)].join(' ')));
  let heard = () => undefined;
  it.hooks.set('GET /api/customers?wait=1', ({ json }) => new Promise((done) => { heard = () => { json([{ id: 901, name: 'Somebody' }]); done(); }; }));
  it.hooks.set('POST /api/customers', async ({ json }) => { heard(); await new Promise((done) => { setTimeout(done, 700); }); json({ id: 901 }); });
  const run = it.runOf('ask', { A: own(['POST /api/customers']) });
  await it.enter('za', run, '/ask');
  await it.press('za', 'Listen and save');
  assert.deepEqual(madeOf(run).map((m) => m.id), [null]);
  it.hooks.delete('GET /api/customers?wait=1'); it.hooks.delete('POST /api/customers');
});

test('an answer that comes bit by bit reaches the page as it comes, and one that never ends stands in the book all the same', async () => {
  it.anew();
  let end = () => undefined;
  it.hooks.set('POST /api/calls', ({ r }) => { it.db.calls[31] = { id: 31, name: 'Dana TEST-7' }; r.writeHead(200, { 'content-type': 'text/plain' }); r.write(' '); end = () => r.end('31'); });
  it.hooks.set('POST /api/customers', ({ r }) => { r.writeHead(200, { 'content-type': 'application/json' }); r.write('{"id":950,'); });
  it.pages.set('/bits', () => page([button('Save bit by bit', `fetch('/api/calls',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'Dana TEST-7'})}).then((r)=>r.body.getReader().read()).then(()=>say('it began'))`), button('Save for ever', `save('/api/customers')`)].join(' ')));
  const run = it.runOf('bits', { A: own(['POST /api/calls', 'POST /api/customers']) }), numbers = () => madeOf(run).map((m) => [m.id, m.status]);
  await it.enter('zc', run, '/bits');
  await it.press('zc', 'Save for ever');
  await it.press('zc', 'Save bit by bit');
  assert.equal(await it.reads('zc'), 'it began');
  end();
  for (let n = 0; n < 6 && numbers().some(([, status]) => !status); n += 1) await it.ok('wait', 'zc', '5');
  assert.deepEqual(numbers(), [[null, 200], ['31', 200]]);
});

test('a long run of letters without a break is judged at once: the browser does not stand still', () => {
  const place = { level: 'own', may: ['POST /api/calls'], mark: 'TEST-7', mine: [], waits: [], many: [], ours: ['050-0000652'] };
  for (const text of ['a'.repeat(3e6), 'a1b2c3d4'.repeat(4e5), 'dana@'.repeat(2e5), 'a.b-'.repeat(5e5), '1'.repeat(1e6)]) {
    /* the work of this process and not the clock: others may be at work on the same computer */
    const from = process.cpuUsage(), said = judge({ method: 'POST', url: 'https://x.example.com/api/calls', type: 'application/json', body: JSON.stringify({ name: 'Dana TEST-7', note: text }) }, place);
    const ms = process.cpuUsage(from).user / 1000;
    assert.ok(ms < 5000, `${text.slice(0, 8)}: ${ms} ms`);
    assert.ok(said.kind);
  }
});

test('a card with a drawing in it, three hundred thousand letters without a break, is read like any other', async () => {
  it.anew();
  it.hooks.set('POST /calls/new', ({ to }) => { it.db.calls[31] = { id: 31, name: 'Dana TEST-7' }; to('/calls/31', 303); });
  it.hooks.set('GET /calls/31', ({ html }) => html(page(`<h1>Dana TEST-7</h1><svg width="9" height="9"><path d="M${'1.5a2b-3'.repeat(40000)}"/></svg>${button('Erase it', "send('DELETE','/calls/31')")}`)));
  it.pages.set('/new', () => page('<form action="/calls/new" method="post"><input type="hidden" name="name" value="Dana TEST-7"><button>Save call</button></form>'));
  const run = it.runOf('drawing', { A: own(['POST /calls/new']) });
  await it.enter('zb', run, '/new');
  const from = Date.now();
  assert.equal(await it.press('zb', 'Save call'), '');
  assert.equal(await it.press('zb', 'Erase it'), '');
  assert.deepEqual([it.db.calls[31], madeOf(run)[0].erased, Date.now() - from < 60000], [undefined, 'zb', true]);
  it.hooks.delete('POST /calls/new'); it.hooks.delete('GET /calls/31');
});

/* 7. A business of the check inside a living system: the same ways out, and another rule. */

const OURS = 'Garage check 7', INSIDE = { ...LOOK, space: { name: OURS, by: 'POST /api/signup', says: 'the owner said yes', allow: [] } };
const WORKSHOP = () => page([button('Join now', `send('POST','/api/signup',{garage:'${OURS}',name:'Dana Levi',email:'dana@example.com',password:'Aa1-long'}).then(()=>send('GET','/api/me'))`), button('New call', `send('POST','/api/calls',{title:'Brakes squeal',note:'after the rain'}).then(keep)`),
  button('Shut ours', `send('POST','/api/calls/'+last+'/close',{})`), button('Note on ours', `send('PATCH','/api/calls/'+last,{note:'ready'})`), button('By a worker', `window.w=new Worker('/shuts.js#'+last);w.onmessage=(e)=>say(e.data)`), button('Worker for them', `window.w=new Worker('/shuts.js#1'+'8');w.onmessage=(e)=>say(e.data)`),
  '<a href="/go/north">To the north</a>', '<a href="/calls/18/set-status/closed" download="x.html">Take it down</a>'].join(' '), `<title>${OURS}</title>`);
const workshop = (to308 = false) => {
  it.anew(); it.pages.set('/shop', WORKSHOP);
  const joined = ({ json, r }) => { r.setHeader('set-cookie', 'sid=1; Path=/'); return json({ garage: { id: 71, name: OURS }, user: { id: 9 } }, 201); };
  it.hooks.set('POST /api/signup', to308 ? ({ to }) => to('/api/signup/', 308) : joined);
  it.hooks.set('POST /api/signup/', joined);
  it.hooks.set('GET /api/me', ({ q, json }) => json(/sid=1/.test(q.headers.cookie ?? '') ? { id: 9, garage: { id: 71, name: OURS } } : { error: 'nobody' }, /sid=1/.test(q.headers.cookie ?? '') ? 200 : 401));
  it.hooks.set('GET /shuts.js', ({ r }) => { r.writeHead(200, { 'content-type': 'text/javascript' }); r.end("fetch('/api/calls/'+self.location.hash.slice(1)+'/close',{method:'POST'}).then((a)=>postMessage('worker '+a.status),()=>postMessage('worker: it did not work'))"); });
};

test('in a business of the check: an address that leads on to somebody else is held at the step that would touch them, and so is what a worker sends', async () => {
  workshop();
  const run = it.runOf('inside', { A: INSIDE }), at = it.came.length, went = () => it.since(at, /^(POST|PATCH|PUT|DELETE) |set-status/);
  await it.enter('qa', run, '/shop');
  for (const words of ['Join now', 'New call', 'Note on ours']) assert.equal(await it.press('qa', words), '', words);
  /* the same act over there: at somebody else's call, by another way of writing it, and in another business */
  for (const there of ['/api/calls/18/close', '/api/garages/3/calls/31/close']) {
    it.hooks.set('POST /api/calls/31/close', ({ to }) => to(there, 307));
    assert.match(await it.press('qa', 'Shut ours'), HELD, there);
  }
  it.hooks.set('PATCH /api/calls/31', ({ to }) => to('/calls/18/set-status/closed'));
  assert.match(await it.press('qa', 'Note on ours'), HELD);
  it.hooks.delete('PATCH /api/calls/31'); it.hooks.delete('POST /api/calls/31/close');
  assert.match(await it.press('qa', 'Worker for them'), HELD);
  assert.match(await it.press('qa', 'Take it down'), HELD);
  assert.deepEqual([state(18), it.since(at, /18|garages/)], ['open', []]);
  /* and the ordinary work goes, also from a worker */
  await it.ok('press', 'qa', 'By a worker'); await it.ok('wait', 'qa', '1');
  assert.deepEqual([it.db.calls[31].state, await it.reads('qa')], ['closed', 'worker 200']);
  assert.deepEqual(went(), ['POST /api/signup', 'POST /api/calls', 'PATCH /api/calls/31', 'POST /api/calls/31/close', 'POST /api/calls/31/close', 'PATCH /api/calls/31', 'POST /api/calls/31/close']);
});

test('signing up whose address leads on to the same with a slash opens one business, and whoever did it is in', async () => {
  workshop(true);
  const run = it.runOf('slash', { A: INSIDE }), at = it.came.length;
  await it.enter('qb', run, '/shop');
  for (const words of ['Join now', 'New call', 'Shut ours']) assert.equal(await it.press('qb', words), '', words);
  assert.match(await it.press('qb', 'Join now'), HELD);
  assert.deepEqual(it.since(at, /^POST/), ['POST /api/signup', 'POST /api/signup/', 'POST /api/calls', 'POST /api/calls/31/close']);
  assert.equal(it.db.calls[31].state, 'closed');
});
