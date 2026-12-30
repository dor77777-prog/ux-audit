// The quick look in a browser, on small pages that this file serves: each fault has a page, and each has a silent twin that looks like it and is none.
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { decode as readPng } from '../skills/ux-audit/scripts/lib/person/png.mjs';
import { openBrowser, openFor } from '../skills/quick-look/scripts/lib/browser.mjs';

const base = realpathSync(mkdtempSync(path.join(tmpdir(), 'quick look בדיקה ')));
const PHONE = 'phone', COMPUTER = 'computer';
const page = (body, { style = '', attrs = '', head = '<meta name="viewport" content="width=device-width,initial-scale=1">' } = {}) => `<!doctype html><html ${attrs}><head><meta charset="utf-8">${head}<title>x</title><style>body{font:16px/1.4 sans-serif;margin:16px;background:#fff;color:#111}button,input,select{font:inherit;min-height:44px}${style}</style></head><body>${body}</body></html>`;

const DOT = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const got = [], outsideGot = [];
let IN = '', OUT = '';
const PAGES = {
  '/': () => page('<h1>Home</h1><a href="/quiet">Quiet</a> <a href="/logout">Log out</a> <a href="OUT/x">Outside</a>'),
  '/quiet': () => page('<h1>All is well</h1><button>Save</button>'),
  '/broken': () => page('<h1>Broken</h1><script>fetch("/api/missing");fetch("/api/fell");setTimeout(()=>{null.x},20);console.error("noise")</script>'),
  '/alert': () => page('<h1>Read me</h1><script>alert("Welcome")</script>'),
  '/leave': () => page('<h1>Draft</h1><input oninput="1"><script>addEventListener("beforeunload",(e)=>{e.preventDefault();e.returnValue="x"})</script>'),
  '/poll': () => page('<h1>Live</h1><script>setInterval(()=>fetch("/api/tick?"+Math.random()),200)</script>'),
  '/sends': () => page('<h1>Sends</h1><script>fetch("/api/orders",{method:"POST",body:"{}",headers:{"content-type":"application/json"}});fetch("OUT/steal",{method:"POST",mode:"no-cors",body:"x"}).catch(()=>{});new Image().src="OUT/pixel.png"</script><script src="OUT/lib.js"></script>'),
  '/redir': () => null,
  '/stays': () => page('<h1>Stays</h1><script>fetch("/api/slow")</script>'),
  '/leads-on': () => page('<h1>Leads on</h1><script>fetch("/next");new Worker(URL.createObjectURL(new Blob(["try{new WebSocket(\'ws://"+location.host+"/line\')}catch(e){}"])))</script>'),
  '/login': () => page('<h1>Come in</h1><label>Who<input id="u"></label><button onclick="document.cookie=\'who=\'+u.value+\';path=/\';localStorage.setItem(\'seen\',\'1\');location.href=\'/inside\'">Enter</button>'),
  '/inside': (q) => page(/who=dana/.test(q.headers.cookie ?? '') ? '<h1>Inside</h1><p>Hello Dana</p><ul><li>one</li></ul>' : '<h1>Stranger</h1>'),

  /* each fault, and beside it what looks like it and is none */
  '/value': () => page('<p>Total: NaN</p><p>Hello undefined</p><table><tr><td>[object Object]</td></tr></table><p>Due Invalid Date</p><p>Phone: null</p><input aria-label="City" placeholder="undefined"><p>Dear {{ customer.name }}</p><p>סכום undefined ש״ח</p>'),
  '/value-not': () => page('<pre>x = undefined</pre><p>Write <code>NaN</code> here</p><p>In this language a variable that got no value is undefined, and a sum that is no number is NaN, which surprises many people.</p><p>Nullable things</p><p>Mr. Null and Nan Smith</p><textarea aria-label="Code">undefined</textarea><p hidden>undefined</p><template>{{ x }}</template><script>var a = "[object Object]"</script>'),
  '/cut': () => page('<div class="name">A long sentence that nobody can read to its end</div><table style="table-layout:fixed;width:60px"><tr><td class="sum">1,234,567.00</td></tr></table><div class="tall">One line and here comes a second line that is cut in its middle</div>', { style: '.name{width:93px;overflow:hidden;white-space:nowrap}.sum{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tall{width:120px;height:32px;overflow:hidden}' }),
  '/cut-not': () => page(`<div class="dots">A long name that ends with dots</div><span class="reader">Only for whoever hears the page read</span><div class="view"><div class="track">${'<div class="card"><p>A card that peeks from the side</p></div>'.repeat(4)}</div></div>
    <div class="scroll"><div style="white-space:nowrap">A wide line in a box that scrolls sideways when somebody wants to</div></div><div class="closed"><p>Closed for now</p></div><h2 class="tight">Tight gypsy line</h2><p class="clamp">Three lines at the most and then dots, for a text that goes on and on, in a card that shows only how it begins and not how it ends, as cards do.</p>
    <div class="more">${'<p>A long story that is shown in part.</p>'.repeat(8)}</div><button>Read more</button>`, { style: '.dots{width:90px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.reader{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}.view{width:300px;overflow:hidden}.track{display:flex;transform:translateX(-40px)}.card{flex:0 0 200px;white-space:nowrap}.scroll{overflow-x:auto;width:200px}.closed{height:0;overflow:hidden}.tight{line-height:1;overflow:hidden;height:1em}.clamp{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;width:200px}.more{height:101px;overflow:hidden}' }),
  '/chosen': () => page('<label>Class <select class="class"><option>Ballet for beginners, Sunday 17:00, with Dana, 6 places left</option><option>Clay</option></select></label>', { style: 'select{width:220px;padding:8px 10px}' }),
  '/chosen-rtl': () => page('<label>חוג <select class="class"><option>בחירה</option><option selected>בלט למתחילות, יום ראשון 17:00, נשארו 6 מקומות פנויים</option></select></label>', { attrs: 'dir="rtl" lang="he"', style: 'select{width:100%;max-width:240px;appearance:none;padding:8px 10px 8px 32px}' }),
  '/chosen-not': () => page(`<label>Class <select><option>Clay</option><option>Ballet for beginners, Sunday 17:00, with Dana, 6 places left</option></select></label>
    <label>Many <select multiple><option selected>Ballet for beginners, Sunday 17:00, with Dana, 6 places left</option></select></label><label>All of it <select class="auto"><option>Ballet for beginners, Sunday 17:00</option></select></label>
    <label>Nearly <select id="nearly"><option>Ballet for beginners</option></select></label><div style="display:none"><select><option>Ballet for beginners, Sunday 17:00, with Dana</option></select></div>
    <script>const pen = document.createElement('canvas').getContext('2d'), s = getComputedStyle(nearly); pen.font = s.fontSize + ' ' + s.fontFamily; const w = pen.measureText('Ballet for beginners').width; nearly.style.cssText = 'box-sizing:content-box;padding:0;width:' + (w + 16 - 1.5 * w / 20) + 'px'</script>`, { style: 'select{width:160px}.auto{width:auto}' }),
  '/covered': () => page('<div style="height:1500px">Long</div><button>Pay now</button><nav class="bar"><a href="/quiet">Home</a></nav>', { style: 'body{margin:16px 16px 0}.bar{position:fixed;left:0;right:0;bottom:0;height:80px;background:#222}.bar a{color:#fff}' }),
  '/covered-2': () => page('<div style="position:relative"><button>Save the call</button><div class="promo">New!</div></div>', { style: '.promo{position:absolute;left:0;top:0;width:200px;height:50px;background:#ffe}' }),
  '/covered-not': () => page(`<header class="top">Bar</header><button>First</button><label class="check"><input type="checkbox"><span class="box"></span>I agree</label><div class="tile"><a href="/quiet" class="all"></a><a href="/quiet">The same place</a></div><div class="veil"></div><button><span>Inner</span></button><div style="height:1400px">Long</div><button>Last</button>
    <div class="off"><button>In a closed drawer</button></div><div class="cookies">We use cookies <button>Fine</button></div>`, { style: 'body{padding:60px 0 120px}.top{position:sticky;top:0;height:50px;background:#eee}.check{position:relative;display:block}.check input{position:absolute;opacity:0;width:24px;height:24px}.box{position:absolute;left:0;width:24px;height:24px;background:#ddd}.tile{position:relative;padding:20px}.all{position:absolute;inset:0;z-index:1}.veil{position:fixed;inset:0;pointer-events:none;background:rgba(0,0,0,.02)}.off{position:fixed;top:0;left:0;width:200px;transform:translateX(-100%)}.cookies{position:fixed;bottom:0;left:0;right:0;height:160px;background:#eee}' }),
  '/dialog': () => page('<button>Behind</button><button>Behind too</button><div class="dim"><div role="dialog" aria-modal="true"><p>Sure?</p><button>Yes</button></div></div>', { style: '.dim{position:fixed;inset:0;background:rgba(0,0,0,.5)}[role=dialog]{background:#fff;margin:80px 20px;padding:20px}' }),
  '/nameless': () => page('<button class="bin"><svg width="20" height="20"><path d="M0 0h20v20H0z"/></svg></button> <a href="/quiet" class="pic"><img src="/dot.png" width="30" height="30"></a> <label>Phone</label><input class="tel">'),
  '/nameless-not': () => page('<button aria-label="Delete"><svg width="20" height="20"></svg></button><button title="Close"><svg width="20" height="20"></svg></button><button><svg width="20" height="20"><title>Search</title></svg></button><a href="/quiet"><img src="/dot.png" alt="Home" width="30" height="30"></a><button><span class="reader">Menu</span></button><button>×</button><p id="n">Name</p><input aria-labelledby="n"><label>Mail <input></label><label for="c">City</label><input id="c"><input placeholder="Search"><input type="submit"><input type="hidden"><a name="here"></a><a href="/quiet" aria-hidden="true" tabindex="-1"><svg width="9" height="9"></svg></a>', { style: '.reader{position:absolute;width:1px;height:1px;overflow:hidden}' }),
  '/wide': () => page('<a class="skip" href="#main" style="position:absolute;inset-inline-start:-999px">To the content</a><h1>Calls</h1><table class="calls" style="width:700px"><tr><td>One</td></tr></table>'),
  '/wide-not': () => page('<h1>Calls</h1><div style="overflow-x:auto"><table style="width:700px"><tr><td>One</td></tr></table></div><div class="blob"></div>', { style: 'body{overflow-x:hidden}.blob{position:absolute;left:300px;top:0;width:300px;height:80px;background:#eef;z-index:-1}' }),
  '/wide-rtl': () => page('<a class="skip" href="#main" style="position:absolute;inset-inline-start:-999px">To the content</a><header style="background:#eee">Calls</header><h1>Calls</h1><table class="calls" style="width:700px"><tr><td>One</td></tr></table>', { attrs: 'dir="rtl" lang="he"' }),
  '/wide-old': () => page('<h1>Made for a computer</h1><p>And never for a phone.</p>', { head: '' }),
  '/faint': () => page('<p class="pale">Your visit is on Monday at nine</p><button class="sun">Order now</button>', { style: '.pale{color:#ccc}.sun{background:#ffeb3b;color:#fff;border:0}' }),
  '/faint-not': () => page('<p class="grey">Small print</p><button disabled class="pale">Save</button><div class="photo"><p>On a photo</p></div><div class="stage"><img src="/dot.png" width="300" height="80"><p class="over">Over a picture</p></div><p class="fade">Gradient letters</p><p aria-hidden="true" class="pale">Ornament</p><p class="pale" style="visibility:hidden">Hidden</p><p class="pale">·</p><p class="dark"><span>White on dark</span></p><div class="behind"><p>White on what lies behind</p></div><input aria-label="x" placeholder="Pale by the browser">',
    { style: '.grey{color:#767676}.pale{color:#ccc}.photo{background:linear-gradient(#333,#111);color:#fff}.stage{position:relative;height:80px}.stage img{position:absolute;pointer-events:none}.over{position:absolute;color:#fff}.fade{background:linear-gradient(red,blue);-webkit-background-clip:text;background-clip:text;color:transparent}.dark{background:#111}.dark span{color:#fff}.behind{position:relative;color:#fff}.behind::before{content:"";position:absolute;inset:0;background:#123;z-index:-1}' }),
  '/blank': () => page('<div id="root"></div>'),
  '/blank-not': () => page('<canvas width="300" height="200"></canvas>'),
  '/seven': () => page(`<h1>Calls</h1><ul>${'<li><a href="/call/1">A <b>call</b></a></li>'.repeat(7)}</ul>`),
  '/eight': () => page(`<h1>Visits</h1><ul>${'<li><a href="/call/2">A <b>visit</b></a></li>'.repeat(8)}</ul>`),
  '/none': () => page('<h1>Calls</h1><p>Nothing yet</p>'),
  '/opens': () => page('<button aria-expanded="false" onclick="this.setAttribute(\'aria-expanded\',true);m.hidden=false;fetch(\'/api/orders\',{method:\'POST\',body:\'{}\'}).catch(()=>{})">Menu</button><div id="m" hidden><a href="/hidden-way">A way in the menu</a><p>Hello undefined</p></div><button onclick="fetch(\'/api/orders\',{method:\'POST\'})">Order</button>'),
};

const servers = [];
const listen = (handler) => new Promise((done) => { const s = http.createServer(handler); servers.push(s); s.listen(0, '127.0.0.1', () => done(`http://127.0.0.1:${s.address().port}`)); });
const answer = (r, code, value) => { r.writeHead(code, { 'content-type': 'application/json' }); r.end(JSON.stringify(value)); };
const API = {
  '/api/missing': (q, r) => answer(r, 404, { error: 'no' }), '/api/fell': (q, r) => answer(r, 500, { error: 'no' }), '/api/tick': (q, r) => answer(r, 200, 1),
  '/api/orders': (q, r) => answer(r, 200, { id: 1 }), '/api/slow': (q, r) => setTimeout(() => answer(r, 200, 1), 3000),
};
let browser = null;

before(async () => {
  OUT = await listen((q, r) => { outsideGot.push(`${q.method} ${q.url}`); r.end('outside'); });
  IN = await listen((q, r) => {
    const url = new URL(q.url, 'http://x');
    got.push(`${q.method} ${q.url}`);
    if (url.pathname === '/next') { r.writeHead(302, { location: '/calls/18/delete' }); return r.end(); }
    if (url.pathname === '/redir') { r.writeHead(302, { location: `${OUT}/oauth` }); return r.end(); }
    if (API[url.pathname]) return API[url.pathname](q, r);
    if (url.pathname === '/dot.png') { r.writeHead(200, { 'content-type': 'image/png' }); return r.end(DOT); }
    const make = PAGES[url.pathname];
    if (!make) { r.writeHead(404, { 'content-type': 'text/html' }); return r.end('<h1>Not found</h1>'); }
    r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    r.end(make(q, url).replaceAll('OUT', OUT));
  });
  browser = await openBrowser({ folder: path.join(base, 'run'), origins: [IN] });
});
after(async () => {
  await browser?.close();
  for (const s of servers) { s.closeAllConnections(); s.close(); }
  rmSync(base, { recursive: true, force: true });
});

/** Where the ring stands in a picture, by its colour: left, top, right and bottom, and how wide the picture is. */
function ringIn(png) {
  const { width, height, data } = readPng(Buffer.from(png, 'base64')), box = [Infinity, Infinity, -1, -1], step = data.length / (width * height);
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
    const at = (y * width + x) * step;
    if (Math.abs(data[at] - 0xe5) < 8 && data[at + 1] < 10 && Math.abs(data[at + 2] - 0x6d) < 8) { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); }
  }
  return { box, width };
}

let count = 0;
/** One screen in a context of its own. */
async function see(url, { device = PHONE, places, with: use = browser, ...more } = {}) {
  const name = `t${count += 1}`;
  await use.enter({ name, device, address: `${IN}/`, places: places ?? { [IN]: { level: 'trial' } }, ...more });
  try { return await use.visit({ name, url: IN + url }); } finally { await use.leave(name); }
}

test('a call that failed, one that fell and an error of the page are written down; what the console says is kept apart', async () => {
  const seen = await see('/broken');
  assert.equal(seen.status, 200);
  assert.deepEqual(seen.calls.filter((c) => c.status >= 400).map((c) => `${c.method} ${new URL(c.url).pathname} ${c.status}`).sort(), ['GET /api/fell 500', 'GET /api/missing 404']);
  assert.equal(seen.errors.length, 1);
  assert.match(seen.errors[0], /null/);
  assert.deepEqual(seen.console, ['noise']);
});

test('a window of the page and one that asks before it is left do not stop the walk', async () => {
  const name = 'walks';
  await browser.enter({ name, device: PHONE, address: `${IN}/`, places: { [IN]: { level: 'trial' } } });
  const first = await browser.visit({ name, url: `${IN}/alert` });
  assert.deepEqual(first.dialogs, ['alert: Welcome']);
  await browser.visit({ name, url: `${IN}/leave` });
  const after = await browser.visit({ name, url: `${IN}/quiet` });
  assert.equal(after.at, `${IN}/quiet`);
  assert.deepEqual(after.dialogs, []);
  await browser.leave(name);
});

test('a page that asks for ever is judged after its time', async () => {
  const from = Date.now(), seen = await see('/poll');
  assert.equal(seen.status, 200);
  assert.ok(Date.now() - from < 12000, `${Date.now() - from} ms`);
});

test('nothing reaches an address that was not given: not from a page, and not by a server that sends on', async () => {
  const seen = await see('/sends');
  assert.deepEqual(seen.outside.map((o) => o.type).sort(), ['fetch', 'image', 'script']);
  assert.ok(got.includes('POST /api/orders'), 'on a place for trying a page sends as it does');
  await see('/redir');
  assert.deepEqual(outsideGot, []);
});

test('in a place that real people use nothing that would be saved goes out, and it is said', async () => {
  const before = got.filter((g) => g.startsWith('POST')).length, seen = await see('/sends', { places: { [IN]: { level: 'look' } }, real: true });
  assert.equal(got.filter((g) => g.startsWith('POST')).length, before, 'a POST arrived at a real place');
  assert.deepEqual(seen.held, ['POST /api/orders']);
});

test('in a place that real people use an address that leads on to an erasing, and a line out of a worker, do not arrive either', async () => {
  const places = { [IN]: { level: 'look' } }, erased = () => got.filter((g) => g.includes('/calls/18/delete')).length, lines = () => got.filter((g) => g.includes('/line')).length;
  await see('/leads-on');
  const before = [erased(), lines()];
  assert.ok(before[0] && before[1], `in a place for trying both arrive: ${before}`);
  await see('/leads-on', { places, real: true });
  assert.deepEqual([erased(), lines()], before);
  assert.equal((await see('/quiet', { places, real: true })).title, 'All is well', 'and the next one comes in as before');
});

test('in a place that real people use, what one device sent is held at its own screen, and not at that of the other which is open beside it', async () => {
  const look = { [IN]: { level: 'look' } }, { browser: both, iphone } = await openFor({ folder: path.join(base, 'both'), place: { origins: [IN], trial: false }, devices: ['computer', 'phone'] });
  try {
    for (const device of [COMPUTER, PHONE]) await both.enter({ name: `dana-${device}`, device, address: `${IN}/`, places: look });
    const [computer, phone] = await Promise.all([both.visits('dana-computer', [{ url: `${IN}/stays` }, { url: `${IN}/stays` }]), both.visits('dana-phone', [{ url: `${IN}/quiet` }, { url: `${IN}/leads-on` }, { url: `${IN}/leads-on` }])]);
    assert.deepEqual([iphone, computer.map((s) => s.title), computer.flatMap((s) => s.held)], [false, ['Stays', 'Stays'], []]);
    assert.deepEqual(phone.map((s) => s.held.filter((h) => h.includes('delete')).length), [0, 1, 1]);
  } finally { await both.close(); }
});

test('a place that real people use has two browsers at the most', async () => {
  await assert.rejects(openFor({ folder: path.join(base, 'three'), place: { origins: [IN], trial: false }, devices: ['computer', 'phone', 'tablet'] }), /two devices/);
});

test('somebody comes in by steps, and by a state that was saved at another copy', async () => {
  const name = 'dana';
  await browser.enter({ name, device: COMPUTER, address: `${IN}/`, places: { [IN]: { level: 'trial' } }, steps: [{ open: '/login' }, { type: 'dana', into: 'Who' }, { press: 'Enter' }] });
  assert.equal((await browser.visit({ name, url: `${IN}/inside` })).title, 'Inside');
  const state = await browser.stateOf(name);
  assert.ok(state.cookies.some((c) => c.name === 'who') && state.origins[0].localStorage.length);
  await browser.leave(name);
  assert.equal((await see('/inside', { state })).title, 'Inside');
  assert.equal((await see('/inside')).title, 'Stranger');
  await assert.rejects(browser.enter({ name: 'lost', device: COMPUTER, address: `${IN}/`, places: { [IN]: { level: 'trial' } }, steps: [{ press: 'No such thing' }] }), /No such thing/);
});

/** What is told of the screen itself, as "kind: words", and nothing at all for a twin. */
const told = async (url, more) => (await see(url, more)).odd.map((o) => `${o.kind}: ${o.words}`);

test('a value that never came: told where a person reads it, and not in code, in prose about code or in a name', async () => {
  const { odd } = await see('/value'), found = odd.map((o) => `${o.kind}: ${o.words}`);
  assert.equal(found.length, 7, found.join('\n'));
  assert.deepEqual(odd.find((o) => o.words === 'Hello undefined').more, ['סכום undefined ש״ח'], 'a second one of the same kind and place goes with the first');
  for (const one of ['NaN', 'undefined', '[object Object]', 'Invalid Date', 'null', '{{']) assert.ok(found.some((f) => f.startsWith('value: ') && f.includes(one)), `${one}\n${found.join('\n')}`);
  assert.deepEqual(await told('/value-not'), []);
});

test('letters that are cut: told in a box that hides them, and a sum also when it ends with dots', async () => {
  const found = await told('/cut');
  assert.equal(found.length, 3, found.join('\n'));
  assert.ok(found.every((f) => f.startsWith('cut: ')));
  assert.deepEqual(await told('/cut-not'), []);
});

test('what is chosen in a closed list, and is wider than its field: told, and not when only another line of the list is, or when a sign is lost', async () => {
  const [one, ...more] = (await see('/chosen')).odd;
  assert.deepEqual([one?.what, one?.words, more.length], ['cut: select.class', 'Ballet for beginners, Sunday 17:00, with Dana, 6 places left', 0]);
  assert.deepEqual(await told('/chosen-rtl'), ['cut: בלט למתחילות, יום ראשון 17:00, נשארו 6 מקומות פנויים']);
  assert.deepEqual(await told('/chosen-not'), []);
});

test('something lies over a button: told when no scrolling frees it, and not under a dialog, a label or a sticky bar that lets go', async () => {
  assert.deepEqual(await told('/covered'), ['covered: Pay now']);
  assert.deepEqual(await told('/covered-2'), ['covered: Save the call']);
  assert.deepEqual(await told('/covered-not'), []);
  assert.deepEqual(await told('/dialog'), []);
});

test('a button with no name, and a field whose name is not tied to it', async () => {
  const seen = await see('/nameless');
  assert.deepEqual(seen.odd.map((o) => o.kind), ['nameless', 'nameless', 'untied']);
  assert.equal(seen.odd[2].words, 'Phone');
  assert.deepEqual(await told('/nameless-not'), []);
});

test('wider than the phone: told on a phone alone, and not when only a box in it scrolls', async () => {
  const [one, ...more] = (await see('/wide')).odd;
  assert.deepEqual([one.what, more.length], ['wide: table.calls', 0], 'what stands out on the side to which the page does not go, as a link for the keyboard, does not make it wider');
  assert.match(one.what, /table\.calls/);
  assert.deepEqual(await told('/wide', { device: COMPUTER }), []);
  assert.deepEqual(await told('/wide-not'), []);
  assert.deepEqual((await see('/wide-old')).odd.map((o) => o.what), ['wide: no phone']);
  const right = (await see('/wide-rtl')).odd;
  assert.deepEqual(right.map((o) => o.what), ['wide: table.calls'], 'from right to left too it is the table that sticks out, and not what stands beside it');
  for (const url of ['/wide', '/wide-rtl']) {
    const name = `pictured ${url}`;
    await browser.enter({ name, device: PHONE, address: `${IN}/`, places: { [IN]: { level: 'trial' } } });
    const { pictures } = await browser.visit({ name, url: IN + url, shots: ['wide: table.calls'] }), { box, width } = ringIn(pictures['wide: table.calls']);
    await browser.leave(name);
    assert.ok((box[2] - box[0]) / width > 0.9, `${url}: the ring goes around the whole table: ${box} of ${width}`);
  }
});

test('colours that nobody can read, and not where what lies behind is a picture, or a thing that is off', async () => {
  assert.deepEqual(await told('/faint'), ['faint: Your visit is on Monday at nine', 'faint: Order now']);
  assert.deepEqual(await told('/faint-not'), []);
});

test('a page with nothing on it', async () => {
  assert.deepEqual((await see('/blank')).odd.map((o) => o.kind), ['blank']);
  assert.deepEqual(await told('/blank-not'), []);
});

test('the same screen with other data has one shape, an empty list has another', async () => {
  const [seven, eight, none] = [await see('/seven'), await see('/eight'), await see('/none')];
  assert.equal(seven.shape, eight.shape);
  assert.notEqual(seven.shape, none.shape);
});

test('what says that it opens something is opened, and nothing is saved by it', async () => {
  const seen = await see('/opens'), posts = () => got.filter((g) => g === 'POST /api/orders').length, before = posts();
  assert.deepEqual(seen.opens.map((o) => o.words), ['Menu']);
  const name = 'opener';
  await browser.enter({ name, device: PHONE, address: `${IN}/`, places: { [IN]: { level: 'trial' } } });
  const inner = await browser.visit({ name, url: `${IN}/opens`, press: seen.opens[0] });
  await browser.leave(name);
  assert.ok(inner.pressed);
  assert.deepEqual(inner.held, ['POST /api/orders']);
  assert.deepEqual(inner.odd.map((o) => o.kind), ['value']);
  assert.equal(posts(), before, 'what was opened saved something');
});
