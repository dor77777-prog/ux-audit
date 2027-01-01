// The tester's hands on small pages that this file serves, each with one trap.
// They are many and each opens a browser: `UX_TEST_PART=2/4` runs every fourth of them, from the second, and all.mjs runs the four at once.
import nodeTest, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decode } from '../skills/ux-audit/scripts/lib/person/png.mjs';

const [part, parts] = (process.env.UX_TEST_PART ?? '1/1').split('/').map(Number);
let count = 0;
const test = (...args) => { count += 1; if (count % parts === part % parts) nodeTest(...args); };

const PERSON = fileURLToPath(new URL('../skills/ux-audit/scripts/person.mjs', import.meta.url));
const base = mkdtempSync(join(tmpdir(), 'ux audit בדיקה '));
const RUN = join(base, 'run');
const env = { ...process.env, UX_AUDIT_PERSON_HOME: join(base, 'home'), UX_SECRET: 'Zq9-very-secret-77', UX_GATE: 'keeper:Gate:very-hidden-31', UX_GATE_OLD: 'keeper:Gate:very-hidden-30', UX_GATE_ODD: 'very-hidden-29' };

const hits = [];
const outsideHits = [];
let OUT = '';
let IN = '';
let OUT2 = '';
const page = (body, attrs = '') => `<!doctype html><html ${attrs}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:18px sans-serif;margin:16px}button,a,input,select{font:inherit;min-height:44px}</style></head><body>${body}<script>window.hit=(n)=>fetch('/hit?'+encodeURIComponent(n))</script></body></html>`;
const PAGES = {
  '/sticky': () => page(`<div style="height:2000px"><button style="position:absolute;top:800px" onclick="hit('under')">Under bar</button></div><div style="position:fixed;left:0;right:0;bottom:0;height:120px;background:#222;color:#fff">A bar</div><span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Secret words</span><button style="opacity:0;position:absolute;top:300px">Ghost</button>`),
  '/two': () => page(`<p><button onclick="hit('first')">Save</button></p><p><button onclick="hit('second')">Save</button></p>`),
  '/dialog': () => page(`<button onclick="if(confirm('Delete for ever?'))hit('deleted');else hit('kept')">Delete</button> <button onclick="hit('name:'+prompt('Your name?'))">Ask me</button>`),
  '/links': () => page(`<p><a href="OUT/pay">Pay now</a></p><p><a href="/redir">Sign in with them</a></p><p><button onclick="window.open('OUT/popup')">Pay window</button></p><p><form action="OUT/post" method="post"><button>Send form</button></form></p><p><button onclick="location.href='OUT/js'">Script go</button></p><p><a href="mailto:a@example.com">Write us</a></p><img src="OUT/pixel.png" alt=""><iframe src="OUT/frame" title="x"></iframe>`),
  '/slow': () => page(`<button onclick="this.textContent='Sending';fetch('/slow-answer').then(()=>this.textContent='Sent')">Send</button><button onclick="fetch('/missing');console.error('it broke')">Break</button>`),
  '/poll': () => page(`<p id="n">0</p><button onclick="this.textContent='Pressed'">Press me</button><script>setInterval(()=>fetch('/tick?'+Date.now()),300)</script>`),
  '/rtl': () => page(`<p style="text-align:start"><button onclick="hit('rtl')">שמירת ההזמנה</button></p><div dir="rtl" style="width:100%;height:30px"></div>`, 'dir="rtl" lang="he"'),
  // wider than the phone: a real phone shows where it begins, and what is seen there is what a press reaches
  '/wide': (q) => page(`<div style="width:900px;height:3000px;position:relative">${[['begin', 20, 100], ['middle', 200, 100], ['below', 20, 1300]].map(([n, x, y]) => `<button onclick="hit('wide-${n}')" style="position:absolute;inset-inline-start:${x}px;top:${y}px;width:110px;height:50px">${n}</button>`).join('')}</div>`, q.url.includes('rtl') ? 'dir="rtl" lang="he"' : ''),
  '/frame': () => page(`<h1>Outer</h1><iframe src="/inner" style="width:320px;height:200px;border:2px solid;margin-top:40px"></iframe><div id="h"></div><script>const s=document.getElementById('h').attachShadow({mode:'open'});s.innerHTML='<button style="min-height:44px">In shadow</button>';s.querySelector('button').onclick=()=>hit('shadow')</script>`),
  '/inner': () => page(`<button onclick="hit('inner')">Inside frame</button> <input placeholder="Card holder" oninput="if(this.value==='Dana')hit('typed-in-frame')">`),
  '/tabs': () => page(`<a href="/second" target="_blank">Open details</a>`),
  '/second': () => page(`<h1>The second page</h1><button onclick="hit('second-tab')">Confirm here</button>`),
  '/file': () => page(`<input type="file" id="f" onchange="hit('file:'+this.files[0].name)" hidden><label for="f" style="display:inline-block;padding:12px;border:1px solid">Attach a paper</label><p><label for="s">Colour</label> <select id="s" onchange="hit('colour:'+this.value)"><option>White</option><option>Grey</option></select></p>`),
  '/replaced': () => page(`<div id="r"></div><script>let i=0;setInterval(()=>{document.getElementById('r').innerHTML='<button onclick="hit(\\'replaced\\')">Moving target</button><p>'+(i++)+'</p>'},60)</script>`),
  '/login': () => page(`<p><input id="u" placeholder="Name"></p><p><input id="p" type="text" placeholder="Code" style="width:240px" oninput="document.getElementById('echo').textContent=this.value;if(this.value==='Zq9-very-secret-77')hit('secret-arrived')"></p><p id="echo"></p><button onclick="document.cookie='in=1;max-age=999';location.href='/home'">Enter</button>`),
  '/join': () => page(`<p><input id="a" type="password" placeholder="Choose a password" style="width:300px"></p><p><input id="b" type="password" placeholder="Once more" style="width:300px"></p><p id="echo"></p><button onclick="document.getElementById('echo').textContent='Yours: '+a.value;hit('joined:'+a.value+':'+b.value)">Join</button>`),
  '/home': (q) => page(/in=1/.test(q.headers.cookie ?? '') ? '<h1>Welcome inside</h1>' : '<h1>Stranger</h1>'),
  '/more': () => page(`<p><a href="/redir-tls">Pay by card</a></p><button onclick="fetch('OUT/api?card=4111').catch(()=>{});try{new WebSocket('OUT/ws'.replace('http','ws'))}catch(e){};navigator.sendBeacon('OUT/beacon','x');hit('tried')">Call them</button>`),
  '/onload': () => page(`<h1>Behind</h1><script>alert('Welcome, read this first')</script>`),
  '/stuck': () => page(`<button onclick="setTimeout(()=>{for(;;){}},50)">Freeze</button>`),
  '/turn': () => page(`<p id="s"></p><p><a href="/keys">Next page</a></p><script>const p=()=>{document.getElementById('s').textContent=(innerWidth>innerHeight?'Wide':'Tall')+' '+innerWidth+' '+(matchMedia('(prefers-color-scheme: dark)').matches?'Night':'Day')+' '+navigator.language};p();onresize=p</script>`),
  '/twice': () => page(`<p><button onclick="hit('eager')">Order now</button></p><p><button onclick="this.disabled=true;hit('careful')">Pay once</button></p><p><input value="old words" aria-label="Name" oninput="hit('name:'+this.value)"></p>`),
  '/quick': () => page(`<p><button onclick="fetch('/hit?ordered').then(()=>{document.body.textContent='Thank you'})">Order now</button></p><p><button onclick="this.disabled=true;fetch('/hit?paid').then(()=>{this.textContent='Paid'})">Pay once</button></p>`),
  '/quick-form': () => page(`<form action="/hit" method="get"><input type="hidden" name="sent" value="1"><button>Send it</button></form>`),
  '/two-sites': () => page(`<iframe src="OUT2/part" style="width:320px;height:120px"></iframe>`),
  '/leave': () => page(`<input aria-label="x" placeholder="Draft"><p><a href="/keys">Leave the page</a></p><script>addEventListener('beforeunload',e=>{e.preventDefault();e.returnValue=''})</script>`),
  '/picker': () => page(`<p><button onclick="document.getElementById('f').showPicker()">Scan it</button> <input type="file" id="f" hidden onchange="hit('picked:'+this.files[0].name)"></p><p><button onclick="window.showOpenFilePicker().then(()=>hit('opened'),()=>hit('no-picker'))">Open a paper</button></p>`),
  '/keys': () => page(`<button onclick="hit('k-one')">One</button> <button onclick="hit('k-two')">Two</button>`)
};

let servers = [];
const listen = (handler) => new Promise((resolve) => { const s = http.createServer(handler); s.listen(0, '127.0.0.1', () => { servers.push(s); resolve(`http://127.0.0.1:${s.address().port}`); }); });

before(async () => {
  OUT = await listen((q, r) => { outsideHits.push(q.url); r.end('outside'); });
  servers[0].on('upgrade', (q, socket) => { outsideHits.push(q.url); socket.destroy(); });
  IN = await listen((q, r) => {
    const url = new URL(q.url, 'http://x');
    if (url.pathname === '/hit') { hits.push(decodeURIComponent(url.search.slice(1))); return r.end('ok'); }
    if (url.pathname === '/redir') { r.writeHead(302, { location: `${OUT}/oauth` }); return r.end(); }
    if (url.pathname === '/redir-tls') { r.writeHead(302, { location: 'https://pay.example.invalid/card' }); return r.end(); }
    if (url.pathname === '/slow-answer') return setTimeout(() => r.end('ok'), 2600);
    if (url.pathname === '/tick') return setTimeout(() => r.end('ok'), 900); // the next one is asked before this one ends: there is always one on the way
    const make = PAGES[url.pathname];
    if (!make) { r.writeHead(404); return r.end('no'); }
    r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    r.end(make(q).replaceAll('OUT2', OUT2).replaceAll('OUT', OUT));
  });
  OUT2 = await listen((q, r) => { r.setHeader('content-type', 'text/html'); r.end(`<button onclick="fetch('${IN}/hit?second-site',{mode:'no-cors'})">From the second site</button>`); });
  mkdirSync(RUN, { recursive: true });
  writeFileSync(join(RUN, 'run.json'), '{}');
});

after(async () => {
  await person('close', '--all');
  for (const s of servers) { s.closeAllConnections(); s.close(); }
  rmSync(base, { recursive: true, force: true });
});

function person(...args) {
  const started = Date.now();
  return new Promise((resolve) => {
    execFile(process.execPath, [PERSON, ...args], { env, timeout: 70000, ...(this?.cwd ? { cwd: this.cwd } : {}) }, (error, stdout, stderr) => {
      resolve({ code: error ? error.code ?? 1 : 0, out: `${stdout}${stderr}`, ms: Date.now() - started });
    });
  });
}
async function ok(...args) {
  const r = await person(...args);
  assert.equal(r.code, 0, `${args.join(' ')}\n${r.out}`);
  return r;
}
let open = null;
async function at(path, ...more) {
  if (open) await ok('close', open);
  open = null;
  const name = `m${path.replace(/[^a-z]/g, '')}`;
  await ok('open', name, '--run', RUN, '--address', `${IN}${path}`, '--device', 'phone', ...more);
  open = name;
  await ok('job', open, 'one');
  return open;
}
const picture = (out) => out.match(/^picture: (.+)$/m)[1];
const settle = () => new Promise((r) => setTimeout(r, 300));
const got = async (name) => { for (let i = 0; i < 20 && !hits.includes(name); i += 1) await settle(); assert.ok(hits.includes(name), `the page never said ${name}: ${hits}`); };

test('a button under a sticky bar, a hidden text and a ghost are not pressed by their words; after a scroll the button is', async () => {
  const m = await at('/sticky');
  for (const words of ['Under bar', 'Secret words', 'Ghost']) assert.match((await ok('press', m, words)).out, /not in the picture/);
  assert.ok(!hits.includes('under'));
  const first = await ok('look', m);
  assert.match(first.out, /^left: 37 of 40 moves, 4 of 4 wrong turns$/m);
  assert.ok(existsSync(picture(first.out)));
  await ok('scroll', m, 'down');
  await ok('press', m, 'Under bar');
  await got('under');
});

test('two buttons alike are not chosen for the person', async () => {
  const m = await at('/two');
  const r = await ok('press', m, 'Save');
  assert.match(r.out, /2 places/);
  const points = [...r.out.matchAll(/--at (\d+,\d+)/g)].map((x) => x[1]);
  assert.equal(points.length, 2);
  await ok('press', m, '--at', points[1]);
  await got('second');
  assert.ok(!hits.includes('first'));
});

test('a window of the system says its words, blocks the hands until it is answered, and is answered', async () => {
  const m = await at('/dialog');
  const r = await ok('press', m, 'Delete');
  assert.match(r.out, /Delete for ever\?/);
  assert.match(r.out, /answer .* ok\|cancel/);
  assert.match((await person('press', m, 'Ask me')).out, /answer/);
  await ok('answer', m, 'cancel');
  await got('kept');
  assert.match((await ok('press', m, 'Ask me')).out, /Your name\?/);
  await ok('answer', m, 'ok', '--dana & co');
  await got('name:--dana & co');
});

test('nothing outside is ever reached, and the person is told', async () => {
  const m = await at('/links');
  for (const words of ['Pay now', 'Sign in with them', 'Pay window', 'Send form', 'Script go']) {
    const r = await ok('press', m, words);
    assert.match(r.out, /this leads outside: http:\/\/127\.0\.0\.1:\d+/, words);
    assert.match((await ok('press', m, 'Write us')).out, /another program/, `${words}: the page stayed`);
  }
  await settle();
  assert.deepEqual(outsideHits, []);
  const record = JSON.parse((await ok('record', m, '--json')).out);
  assert.ok(record.outside.some((o) => o.includes('pixel.png')), 'the lead sees what was held back');
});

test('what a script sends out by itself does not arrive, and a redirect to another site over https leaves the person where they were', async () => {
  const m = await at('/more');
  await ok('press', m, 'Call them');
  await got('tried');
  const r = await ok('press', m, 'Pay by card');
  assert.match(r.out, /this leads outside: https:\/\/pay\.example\.invalid/);
  assert.doesNotMatch(r.out, /no connection/);
  assert.match((await ok('press', m, 'Call them')).out, /picture:/);
  await settle();
  assert.deepEqual(outsideHits, []);
  const record = (await ok('record', m, '--json')).out;
  assert.ok(!record.includes('4111'), 'what was sent out is not kept, only where to');
  assert.doesNotMatch(record, /Failed to load resource/);
});

test('a window that opens with the page is told, answered, and the page goes on', async () => {
  const m = await at('/onload');
  const r = await ok('look', m);
  assert.match(r.out, /Welcome, read this first/);
  await ok('answer', m, 'ok');
  assert.match((await ok('press', m, 'Behind')).out, /page: ready/);
});

test('zoom, dark, language, the phone on its side, the network off, and back', async () => {
  const m = await at('/turn', '--zoom', '200', '--dark', '--lang', 'he-IL');
  assert.doesNotMatch((await ok('press', m, 'Tall 195 Night he-IL')).out, /not in the picture/);
  await ok('turn', m);
  assert.doesNotMatch((await ok('press', m, 'Wide 422 Night he-IL')).out, /not in the picture/);
  /* on its side the picture is wider than it was: a point far to the right is on it */
  await ok('press', m, '--at', '1200,20');
  await ok('net', m, 'off');
  assert.match((await ok('press', m, 'Next page')).out, /no connection/);
  await ok('net', m, 'on');
  await ok('back', m);
  await ok('press', m, 'Next page');
  await ok('back', m);
  assert.doesNotMatch((await ok('press', m, 'Next page')).out, /not in the picture/);
});

test('a page that is stuck ends the command within a minute, and says why', async () => {
  const m = await at('/stuck');
  const first = await person('press', m, 'Freeze');
  const r = first.code ? first : await person('look', m);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /did not answer|too long/);
  const job = JSON.parse((await ok('record', m, '--json')).out).jobs[0];
  assert.equal(job.moves, 1, 'an act that failed is a move');
  assert.match(job.entries.at(-1).failed, /did not answer/);
  assert.ok(r.ms < 60000, `took ${r.ms}`);
  const closed = await ok('close', m);
  assert.ok(closed.ms < 30000);
  open = null;
});

test('without the browser tool: one line that says how to install it', async () => {
  const r = await new Promise((resolve) => execFile(process.execPath, [PERSON, 'open', 'zz', '--run', RUN, '--address', `${IN}/keys`, '--device', 'phone'], { env: { ...env, PATH: base, UX_AUDIT_PLAYWRIGHT_CLI: '' } }, (error, stdout, stderr) => resolve({ code: error?.code, out: `${stdout}${stderr}`.trim() })));
  assert.equal(r.code, 1);
  assert.equal(r.out, 'The browser tool is missing. Install it with: npm install -g @playwright/cli');
});

test('a slow answer is waited for and written down, and so are errors', async () => {
  const m = await at('/slow');
  await ok('press', m, 'Send');
  await ok('press', m, 'Break');
  const record = JSON.parse((await ok('record', m, '--json')).out);
  const said = JSON.stringify(record.jobs[0].entries.map((e) => e.said ?? []));
  assert.match(said, /slow.*slow-answer/);
  assert.match(said, /404.*missing/);
  assert.match(said, /it broke/);
});

test('a page that never stops asking does not hold the hands', async () => {
  const m = await at('/poll');
  const r = await ok('press', m, 'Press me');
  assert.match(r.out, /^page: ready$/m, 'whoever waits for the asking to stop gives up after six seconds and says "still loading"');
});

test('right to left', async () => {
  const m = await at('/rtl', '--lang', 'he-IL');
  await ok('press', m, 'שמירת ההזמנה');
  await got('rtl');
});

for (const way of ['ltr', 'rtl']) test(`a page wider than the phone: what is seen is what is pressed, and it scrolls (${way})`, async () => {
  hits.length = 0;
  const m = await at(`/wide?${way}`);
  await ok('press', m, 'middle');
  await got('wide-middle');
  await ok('scroll', m, 'down');
  await ok('press', m, 'below');
  await got('wide-below');
});

test('a frame and a shadow root are part of the picture', async () => {
  const m = await at('/frame');
  await ok('press', m, 'Inside frame');
  await got('inner');
  await ok('press', m, 'Card holder');
  await ok('type', m, 'Dana');
  await got('typed-in-frame');
  await ok('press', m, 'In shadow');
  await got('shadow');
});

test('a new tab is where the person now is, and back returns', async () => {
  const m = await at('/tabs');
  assert.match((await ok('press', m, 'Open details')).out, /new tab/);
  await ok('press', m, 'Confirm here');
  await got('second-tab');
  await ok('back', m);
  assert.match((await ok('press', m, 'Open details')).out, /picture:/);
});

test('a file is chosen by its name from the folder the lead gave, and never by a path; a list is chosen by its words', async () => {
  const files = join(base, 'files');
  mkdirSync(files, { recursive: true });
  writeFileSync(join(files, 'invoice.pdf'), 'x');
  writeFileSync(join(base, 'private.txt'), 'x');
  const m = await at('/file', '--files', files);
  const r = await ok('press', m, 'Attach a paper');
  assert.match(r.out, /invoice\.pdf/);
  for (const bad of ['../private.txt', join(base, 'private.txt')]) assert.equal((await person('choose', m, bad)).code, 1, bad);
  await ok('choose', m, 'invoice.pdf');
  await got('file:invoice.pdf');
  assert.match((await ok('press', m, 'White')).out, /White \| Grey/);
  await ok('choose', m, 'Grey');
  await got('colour:Grey');
});

test('a page that is replaced under the press neither hangs nor breaks the tool', async () => {
  const m = await at('/replaced');
  const r = await ok('press', m, 'Moving target');
  assert.ok(r.ms < 20000);
  await got('replaced');
});

test('a site that stands whole behind the password window of the browser: said plainly, opened by a variable that is named, and the password goes to that address alone and stays in no file', async () => {
  const right = `Basic ${Buffer.from('keeper:Gate:very-hidden-31').toString('base64')}`, asked = [], elsewhere = [], went = [];
  const gated = (log) => (q, r) => {
    log.push(q.headers.authorization);
    if (log === elsewhere) went.push(q.url);
    if (log === elsewhere || q.headers.authorization !== right) { r.writeHead(401, { 'www-authenticate': 'Basic realm="x"', 'access-control-allow-origin': '*' }); return r.end('closed'); }
    r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    return r.end(page(`<h1>Inside the gate</h1><p><a href="${other}/visit">Go there</a></p><button onclick="fetch('/data').then((a)=>hit2(a.status))">Ask</button><p id="n"></p><script>const hit2=(s)=>{document.getElementById('n').textContent='Answered '+s};fetch('${other}/x').catch(()=>{})</script>`));
  };
  const other = await listen(gated(elsewhere)), site = await listen(gated(asked)), to = (name, ...more) => person('open', name, '--run', RUN, '--address', `${site}/`, '--also', other, '--device', 'phone', ...more);
  if (open) await ok('close', open);
  open = null;
  const said = [await to('gate'), await to('gate', '--gate-from-env', 'UX_GATE_OLD'), await to('gate', '--gate-from-env', 'UX_GATE_ODD'), await to('gate', '--gate-from-env', 'UX_NOT_THERE')];
  assert.deepEqual(said.map((r) => r.code), [1, 1, 1, 1]);
  assert.match(said[0].out, /password .*in front of .*--gate-from-env NAME/);
  assert.match(said[1].out, /UX_GATE_OLD .*not taken/);
  assert.match(said[2].out, /UX_GATE_ODD .*"name:password"/);
  assert.match(said[3].out, /UX_NOT_THERE is not set/);
  // whatever breaks in the middle is told without it: here the password is also the number of an address where nobody answers
  const gone = http.createServer();
  await new Promise((done) => { gone.listen(0, '127.0.0.1', done); });
  const number = String(gone.address().port);
  await new Promise((done) => { gone.close(done); });
  env.UX_GATE_NUMBER = `keeper:${number}`;
  const broke = await person('open', 'gate', '--run', RUN, '--address', `https://127.0.0.1:${number}/`, '--device', 'phone', '--gate-from-env', 'UX_GATE_NUMBER');
  assert.equal(broke.code, 1);
  assert.match(broke.out, /did not open: .*\[hidden\]/);
  assert.ok(!broke.out.includes(number));
  assert.doesNotMatch((await ok('list')).out, /gate/, 'nobody stays in before a closed gate');
  const came = await to('gate', '--gate-from-env', 'UX_GATE');
  assert.equal(came.code, 0, came.out);
  open = 'gate';
  await ok('job', 'gate', 'one');
  const pressed = await ok('press', 'gate', 'Ask');
  await ok('press', 'gate', 'Answered 200');
  assert.ok(asked.includes(right));
  const record = await ok('record', 'gate', '--json');
  assert.equal(JSON.parse(record.out).sessions.at(-1).gate, 'UX_GATE', 'only the name of the variable is kept');
  const everything = [...said.map((r) => r.out), came.out, pressed.out, record.out];
  const walk = (dir) => { for (const e of readdirSync(dir, { withFileTypes: true })) { const p = join(dir, e.name); if (e.isDirectory()) walk(p); else if (!p.endsWith('.png')) everything.push(readFileSync(p, 'latin1')); } };
  walk(RUN);
  walk(join(base, 'home'));
  // a page of another address is asked for whole: there a browser would answer the window, if the password were not of one address
  await ok('press', 'gate', 'Go there');
  assert.ok(went.includes('/visit'), 'it was really there');
  assert.ok(elsewhere.every((h) => h === undefined), 'another address asks for a password too, and gets none');
  await ok('close', 'gate');
  open = null;
  // the same where real people work: every request passes the hold there, and what it writes down is looked through as well
  const living = join(base, 'living');
  mkdirSync(living, { recursive: true });
  writeFileSync(join(living, 'run.json'), JSON.stringify({ places: { [site]: { is: 'real', says: 'x' }, [other]: { is: 'real', says: 'x' } } }));
  const inside = await person('open', 'gate', '--run', living, '--address', `${site}/`, '--also', other, '--device', 'phone', '--gate-from-env', 'UX_GATE');
  assert.equal(inside.code, 0, inside.out);
  assert.match(inside.out, /a real place/);
  await ok('job', 'gate', 'one', '--run', living);
  await ok('press', 'gate', 'Ask', '--run', living);
  everything.push(inside.out, (await ok('press', 'gate', 'Answered 200', '--run', living)).out);
  await ok('close', 'gate', '--run', living);
  assert.ok(elsewhere.every((h) => h === undefined));
  walk(living);
  walk(join(base, 'home'));
  assert.ok(!everything.some((text) => text.includes('very-hidden') || text.includes(right.slice(6))));
});

test('a password is typed from the environment, shows in no text and in no picture, and the signed-in state is saved for this user alone', async () => {
  const m = await at('/login');
  await ok('press', m, 'Code');
  const filled = await ok('fill-secret', m, '--from-env', 'UX_SECRET');
  await got('secret-arrived');
  const after = await ok('look', m);
  const png = decode(readFileSync(picture(after.out)));
  const masked = [];
  for (let i = 0; i < png.data.length; i += 4) if (png.data[i] === 255 && png.data[i + 1] === 0 && png.data[i + 2] === 255) masked.push(i);
  assert.ok(masked.length > 2000, 'the field and its echo are covered');
  assert.equal((await person('fill-secret', m, '--from-env', 'UX_NOT_THERE')).code, 1);
  await ok('press', m, 'Enter');
  const state = join(base, 'state.json');
  await ok('state', m, '--save', state);
  if (process.platform !== 'win32') assert.equal(statSync(state).mode & 0o777, 0o600);
  const record = await ok('record', m, '--json');
  const everything = [filled.out, after.out, record.out];
  const walk = (dir) => { for (const e of readdirSync(dir, { withFileTypes: true })) { const p = join(dir, e.name); if (e.isDirectory()) walk(p); else if (p !== state && !p.endsWith('.png')) everything.push(readFileSync(p, 'utf8')); } };
  walk(RUN);
  walk(join(base, 'home'));
  assert.ok(!everything.join('\n').includes('very-secret'));
  await ok('close', m);
  open = null;
  await ok('open', 'again', '--run', RUN, '--address', `${IN}/home`, '--device', 'computer', '--state', state);
  await ok('job', 'again', 'one');
  assert.match((await ok('press', 'again', 'Welcome inside')).out, /picture:/);
  assert.ok(!(await ok('press', 'again', 'Welcome inside')).out.includes('not in the picture'));
  await ok('close', 'again');
});

test('a password that the tool made up is the same in both fields and in another browser, shows in no text and in no picture, and lies in one file of this user alone', async () => {
  const joined = async (m, ...names) => {
    const said = [];
    for (const [field, name] of [['Choose a password', names[0]], ['Once more', names[1]]]) {
      await ok('press', m, field);
      said.push((await ok('fill-secret', m, '--made', name)).out);
    }
    const before = hits.length, last = await ok('press', m, 'Join');
    for (let i = 0; i < 20 && hits.length === before; i += 1) await settle();
    return { words: hits.at(-1).split(':').slice(1), said: [...said, last.out], shot: picture(last.out) };
  };
  const maker = await at('/join'), first = await joined(maker, 'owner', 'owner');
  assert.equal(first.words[0], first.words[1]);
  assert.match(first.words[0], /^[A-Za-z][A-Za-z\d!]{15}$/);
  const png = decode(readFileSync(first.shot));
  let masked = 0;
  for (let i = 0; i < png.data.length; i += 4) if (png.data[i] === 255 && png.data[i + 1] === 0 && png.data[i + 2] === 255) masked += 1;
  assert.ok(masked > 6000, 'both fields and what the page says of them are covered');
  assert.match((await ok('record', maker)).out, /fill-secret from made up for owner/);
  await ok('close', maker);
  open = null;
  await ok('open', 'other', '--run', RUN, '--address', `${IN}/join`, '--device', 'computer');
  open = 'other';
  await ok('job', 'other', 'one');
  const second = await joined('other', 'owner', 'worker');
  assert.equal(second.words[0], first.words[0]);
  assert.notEqual(second.words[1], first.words[0]);
  const file = join(RUN, 'passwords.json'), all = [...first.said, ...second.said, (await ok('record', 'other', '--json')).out];
  if (process.platform !== 'win32') assert.equal(statSync(file).mode & 0o777, 0o600);
  const walk = (dir) => { for (const e of readdirSync(dir, { withFileTypes: true })) { const p = join(dir, e.name); if (e.isDirectory()) walk(p); else if (p !== file && !p.endsWith('.png')) all.push(readFileSync(p, 'utf8')); } };
  walk(RUN);
  walk(join(base, 'home'));
  for (const word of [...first.words, ...second.words]) assert.ok(!all.join('\n').includes(word));
});

test('the keyboard alone, the patience, the notes, the end, and the row of pictures', async () => {
  const m = 'keys';
  await ok('open', m, '--run', RUN, '--address', `${IN}/keys`, '--device', 'computer', '--hands', 'keyboard', '--moves', '3', '--wrong', '2');
  /* the patience comes with the person: whoever plays forgets to say it, or says more */
  await ok('job', m, 'tabbing', '--wrong', '9');
  assert.match((await person('press', m, 'One')).out, /keyboard/);
  await ok('key', m, 'Tab', '3');
  await ok('note', m, 'expected a mark on the button; got none');
  await ok('key', m, 'Shift+Tab');
  const last = await ok('key', m, 'Enter');
  await got('k-two');
  assert.match(last.out, /gaveup/);
  assert.equal((await person('key', m, 'Tab')).code, 1);
  await ok('end', m, 'gaveup', 'I ran out');
  const record = JSON.parse((await ok('record', m, '--json')).out);
  assert.equal(record.jobs[0].end.sentence, 'I ran out');
  assert.equal(record.jobs[0].wrong, 1);
  const strip = (await ok('strip', m, 'tabbing')).out.trim().split('\n').at(-1);
  assert.ok(decode(readFileSync(strip)).width > 600);
  await ok('close', m);
});

test('two quick presses are one move, and type --over replaces what was there', async () => {
  const m = await at('/twice');
  assert.match((await ok('press', m, 'Order now', '--twice')).out, /^left: 39 of 40 moves/m);
  await ok('press', m, 'Pay once', '--twice');
  await settle();
  assert.equal(hits.filter((h) => h === 'eager').length, 2);
  assert.equal(hits.filter((h) => h === 'careful').length, 1);
  await ok('press', m, 'old words');
  assert.match((await ok('type', m, 'Dana', '--over')).out, /^left: 36 of 40 moves/m);
  await got('name:Dana');
  assert.match((await ok('record', m)).out, /press "Order now".* twice/);
  assert.match((await ok('record', m)).out, /type "Dana" over/);
});

test('two quick presses are quicker than the answer, also where the server stands on this computer and answers at once', async () => {
  const m = await at('/quick');
  await ok('press', m, 'Pay once', '--twice');
  await got('paid');
  await ok('press', m, 'Order now', '--twice');
  await settle();
  assert.equal(hits.filter((h) => h === 'paid').length, 1, 'a button that closes itself is pressed once');
  assert.equal(hits.filter((h) => h === 'ordered').length, 2, 'the page was gone before the second press');
  const form = await at('/quick-form');
  await ok('press', form, 'Send it', '--twice');
  await settle();
  assert.equal(hits.filter((h) => h === 'sent=1').length, 2, 'a form that leaves the page');
  const before = Date.now();
  await ok('reload', form);
  assert.ok(Date.now() - before < 8000);
});

test('a second address that was given is reached, and its frame is seen', async () => {
  const m = await at('/two-sites', '--also', OUT2);
  await ok('press', m, 'From the second site');
  await got('second-site');
});

test('one finger has no Tab', async () => {
  const m = await at('/keys', '--hands', 'finger');
  assert.match((await person('key', m, 'Tab')).out, /with a finger/);
  await ok('press', m, 'One');
  await got('k-one');
});

test('the question before leaving a page is told and can be answered', async () => {
  const m = await at('/leave');
  await ok('press', m, 'Draft');
  await ok('type', m, 'a');
  assert.match((await ok('press', m, 'Leave the page')).out, /asks \(beforeunload\)/);
  await ok('answer', m, 'cancel');
  assert.match((await ok('press', m, 'Leave the page')).out, /asks \(beforeunload\)/);
  await ok('answer', m, 'ok');
  await ok('press', m, 'Two');
  await got('k-two');
});

test('a chooser that a script opens does not leave the person stuck', async () => {
  const files = join(base, 'files2');
  mkdirSync(files, { recursive: true });
  writeFileSync(join(files, 'scan.pdf'), 'x');
  const m = await at('/picker', '--files', files);
  assert.match((await ok('press', m, 'Scan it')).out, /scan\.pdf/);
  await ok('choose', m, 'scan.pdf');
  await got('picked:scan.pdf');
  await ok('press', m, 'Open a paper');
  await got('no-picker');
  assert.match((await ok('press', m, 'Scan it')).out, /picture:/);
});

const heldFile = (member) => join(env.UX_AUDIT_PERSON_HOME, 'members', readdirSync(join(env.UX_AUDIT_PERSON_HOME, 'members')).find((f) => f.startsWith(`${member}@`)));

test('two checks at once, in two projects, do not meet: one name, two people, and each closes its own', async () => {
  if (open) { await ok('close', open); open = null; }
  const [shop, clinic] = ['shop', 'clinic'].map((n) => { const dir = join(base, n); mkdirSync(join(dir, 'run'), { recursive: true }); writeFileSync(join(dir, 'run', 'run.json'), '{}'); return dir; });
  const at = (dir, ...args) => person.call({ cwd: dir }, ...args);
  const opened = await Promise.all([shop, clinic].map((dir) => at(dir, 'open', 'dana', '--run', join(dir, 'run'), '--address', `${IN}/${dir === shop ? 'keys' : 'two'}`, '--device', 'phone', '--most', '1')));
  assert.deepEqual(opened.map((o) => o.code), [0, 0], opened.map((o) => o.out).join('\n'));
  await at(shop, 'job', 'dana', 'buy');
  hits.length = 0;
  assert.equal((await at(shop, 'press', 'dana', 'Two')).code, 0);
  assert.deepEqual(hits, ['k-two']);
  assert.match((await at(clinic, 'press', 'dana', 'Two')).out, /no job is open/);
  assert.match((await at(clinic, 'record', 'dana')).out, /clinic/);
  const closed = await at(shop, 'close', '--all');
  assert.match(closed.out, /closed: dana/);
  assert.match(closed.out, /1 of another check/);
  const left = (await at(shop, 'list')).out;
  assert.ok(left.includes(join(clinic, 'run')) && !left.includes(join(shop, 'run')), left);
  /* whoever did not move for hours was left behind by a check that ended: the next one to come in anywhere puts them out */
  const file = heldFile('dana');
  const long = new Date(Date.now() - 3 * 3600_000);
  utimesSync(file, long, long);
  await ok('open', 'aa', '--run', RUN, '--address', `${IN}/keys`, '--device', 'phone');
  assert.doesNotMatch((await ok('list')).out, /dana/);
  await ok('close', '--all');
});

test('at most so many are in at once, and the place of one that died is free again', async () => {
  if (open) { await ok('close', open); open = null; }
  await ok('open', 'aa', '--run', RUN, '--address', `${IN}/keys`, '--device', 'phone', '--most', '1');
  const full = await person('open', 'bb', '--run', RUN, '--address', `${IN}/keys`, '--device', 'phone', '--most', '1');
  assert.equal(full.code, 1);
  assert.match(full.out, /aa/);
  assert.match((await ok('list')).out, /aa/);
  const held = JSON.parse(readFileSync(heldFile('aa'), 'utf8'));
  process.kill(held.doorPid, 'SIGKILL');
  await settle();
  await ok('open', 'bb', '--run', RUN, '--address', `${IN}/keys`, '--device', 'phone', '--most', '1');
  assert.match((await ok('close', '--all', '--run', join(base, 'another-run'))).out, /nobody/);
  assert.match((await ok('list')).out, /bb/);
  await ok('close', '--all', '--run', RUN);
  assert.doesNotMatch((await ok('list')).out, /aa|bb/);
});
