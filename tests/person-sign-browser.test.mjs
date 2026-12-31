// `sign`: pads of three kinds, and where they are hard to reach.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { kit, page } from './hands-kit.mjs';

const got = [];
const PADS = {
  pointer: ['pointerdown', 'pointermove', 'pointerup'],
  mouse: ['mousedown', 'mousemove', 'mouseup'],
  touch: ['touchstart', 'touchmove', 'touchend'],
};
/* a pad that tells what reached it: the points of each stroke, in shares of its own box, and whether one fell outside */
const script = (kind, id, tag = 'canvas') => `<script>(() => {
  const pad = document.getElementById('${id}'), strokes = []; let now = null;
  const at = (e) => { const p = e.touches?.[0] ?? e, r = pad.getBoundingClientRect(); return [(p.clientX - r.left) / r.width, (p.clientY - r.top) / r.height]; };
  pad.addEventListener('${PADS[kind][0]}', (e) => { e.preventDefault(); now = [at(e)]; strokes.push(now); }, { passive: false });
  pad.addEventListener('${PADS[kind][1]}', (e) => { e.preventDefault(); if (!now) return; const [x, y] = at(e); now.push([x, y]);
    const c = pad.getContext?.('2d'); if (c) { const a = now.at(-2); c.lineWidth = 2; c.beginPath(); c.moveTo(a[0] * pad.width, a[1] * pad.height); c.lineTo(x * pad.width, y * pad.height); c.stroke(); } }, { passive: false });
  addEventListener('${PADS[kind][2]}', () => { if (!now) return; now = null; fetch('/signed?' + encodeURIComponent(JSON.stringify({ kind: '${kind}', id: '${id}', strokes }))); });
})();</script>`;
const canvas = (id, style = '') => `<canvas id="${id}" width="300" height="140" style="border:1px solid;touch-action:none;width:300px;height:140px;${style}"></canvas>`;
/* a thing that is moved by a finger, and tells how far it went */
const moved = (id) => `<script>{ const it = document.getElementById('${id}'); let from = null; it.addEventListener('pointerdown', (e) => { from = e.clientX; }); addEventListener('pointerup', (e) => { if (from !== null) tell('moved ' + (e.clientX - from)); from = null; }); }</script>`;
const tells = [];
const PAGES = {
  '/pointer': () => page(`<h1>Delivery</h1><p>Sign here</p>${canvas('a')}${script('pointer', 'a')}<p><button>Send</button></p>`),
  '/mouse': () => page(`<p>Sign here</p>${canvas('a')}${script('mouse', 'a')}`),
  '/touch': () => page(`<p>Sign here</p>${canvas('a')}${script('touch', 'a')}`),
  '/two': () => page(`<p>Your signature</p>${canvas('a')}<div style="height:30px"></div><p>Witness signature</p>${canvas('b')}${script('pointer', 'a')}${script('pointer', 'b')}`),
  '/rtl': () => page(`<p>חתימה כאן</p>${canvas('a')}${script('pointer', 'a')}`, 'dir="rtl" lang="he"'),
  '/framed': () => page(`<h1>Outer</h1><iframe src="/pointer" style="width:340px;height:330px;margin-top:80px"></iframe>`),
  '/below': () => page(`<div style="height:520px"></div><p>Sign here</p><div style="height:200px"></div>${canvas('a')}${script('pointer', 'a')}<div style="height:600px"></div>`),
  '/svg': () => page(`<p>Sign here</p><svg id="a" style="border:1px solid;width:300px;height:140px;touch-action:none"></svg>${script('pointer', 'a')}`),
  '/listens': () => page(`<p>Sign here</p><div id="a" style="border:1px solid;width:300px;height:140px;touch-action:none"></div>${script('pointer', 'a')}`),
  /* what listens to a finger and is no pad: a control that is slid, and a card that is moved */
  '/slider': () => page(`<p>Sign here</p><p>The contract is not ready yet.</p><div id="s" style="width:320px;height:50px;background:#ccc">Slide to approve the payment</div>${moved('s')}`),
  '/bare-slider': () => page(`<p>Sign here</p><div id="s" style="width:320px;height:56px;background:#ccc"></div>${moved('s')}`),
  '/card': () => page(`<p>Sign here</p><div id="k" style="width:260px;height:90px;border:1px solid">Call 18, open</div><div style="height:20px"></div>${canvas('a')}${script('pointer', 'a')}${moved('k')}`),
  '/picture': () => page(`<p>Sign here</p><svg width="300" height="140" style="border:1px solid"><circle cx="70" cy="70" r="50"/></svg><button style="width:300px;height:120px" onclick="tell('paid')"><svg width="260" height="90"><rect width="260" height="90"/></svg></button>`),
  '/hint': () => page(`<p>Your line</p><div style="position:relative;width:300px;height:140px;border:1px solid" id="a"><canvas width="300" height="140" style="position:absolute;left:0;top:0"></canvas><canvas width="300" height="140" style="position:absolute;left:0;top:0"></canvas><span style="position:absolute;left:0;top:0;width:300px;height:140px">Sign here</span></div>${script('pointer', 'a')}`),
  /* a button that lies over the lower part of the pad, and one that lies over all of it */
  '/sticky': () => page(`<p>Sign here</p><div style="position:relative;width:300px;height:140px">${canvas('a')}<button style="position:absolute;left:0;bottom:0;width:300px;height:60px;opacity:.9" onclick="tell('paid')">Confirm and pay</button></div>${script('pointer', 'a')}`),
  '/covered': () => page(`<p>Sign here</p><div style="position:relative;width:300px;height:140px">${canvas('a')}<div style="position:absolute;inset:0;background:#fffc;cursor:pointer" onclick="tell('paid')">Read it first</div></div>${script('pointer', 'a')}`),
  /* the pen is lifted, it is taken, and the next question stands where the pad was */
  '/next': () => page(`<div id="box"><p>Sign here</p>${canvas('a')}</div>${script('pointer', 'a')}<script>addEventListener('pointerup', () => { document.getElementById('box').innerHTML = '<button style="width:300px;height:260px" onclick="tell(\\'paid\\')">Approve the payment</button>'; }, { once: true })</script>`),
  '/ask': () => page(`<div id="box"><p>Sign here</p>${canvas('a')}</div>${script('pointer', 'a')}<script>addEventListener('pointerup', () => { if (confirm('Is that all?')) document.getElementById('box').innerHTML = '<button style="width:300px;height:260px" onclick="tell(\\'paid\\')">Pay now</button>'; }, { once: true })</script>`),
  '/none': () => page(`<p>Sign here</p><p><input placeholder="Your name"></p><button onmousedown="1">Send</button>`),
};

const hands = kit((url, q, r) => {
  if (url.pathname === '/tell') { tells.push(decodeURIComponent(url.search.slice(1))); return r.end('ok'); }
  if (url.pathname === '/signed') { got.push(JSON.parse(decodeURIComponent(url.search.slice(1)))); return r.end('ok'); }
  const make = PAGES[url.pathname];
  if (!make) { r.writeHead(404); return r.end('no'); }
  r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  r.end(make().replace('<body>', "<body><script>window.tell = (what) => fetch('/tell?' + encodeURIComponent(what))</script>"));
});
before(() => hands.start());
after(() => hands.stop());

/** The strokes that came in by one `sign`. */
async function signs(member, ...args) {
  const from = got.length, out = await hands.ok('sign', member, ...args);
  for (let i = 0; i < 20 && got.length < from + 2; i += 1) await new Promise((r) => setTimeout(r, 100));
  return { out, strokes: got.slice(from) };
}
const points = (strokes) => strokes.flatMap((s) => s.strokes.flat());
function drewInside(strokes, at = 'a') {
  assert.ok(strokes.length >= 1, 'nothing reached the pad');
  assert.ok(strokes.every((s) => s.id === at), strokes.map((s) => s.id).join());
  assert.ok(points(strokes).length > 15, `${points(strokes).length} points`);
  assert.ok(points(strokes).every(([x, y]) => x >= 0 && x <= 1 && y >= 0 && y <= 1), 'a point outside the box');
}

test('a pad that listens to the pointer gets a line from a finger on a phone and from a mouse on a computer: one move, one picture, one line in the record', async () => {
  for (const [member, device] of [['dana', 'phone'], ['noa', 'computer']]) {
    await hands.enter(member, '/pointer', device);
    const { out, strokes } = await signs(member, 'Sign here');
    drewInside(strokes);
    assert.match(out, /^picture: /m);
    assert.match(out, /^left: 39 of 40 moves/m);
    const acts = hands.record(member).jobs[0].entries.filter((e) => e.act === 'sign');
    assert.equal(acts.length, 1);
    assert.equal(acts[0].words, 'Sign here');
  }
});

test('a pad that listens to the mouse gets a line on a computer, and one that listens to touch on a phone', async () => {
  await hands.enter('omer', '/mouse', 'computer');
  drewInside((await signs('omer', 'Sign here')).strokes);
  await hands.enter('tali', '/touch', 'phone');
  drewInside((await signs('tali', 'Sign here')).strokes);
});

test('the same member signs the same way every time, and another one differently', async () => {
  const shape = async (member) => { await hands.enter(member, '/pointer', 'computer'); return points((await signs(member, 'Sign here')).strokes).map((p) => p.map((v) => Math.round(v * 20)).join(':')); };
  const first = await shape('dana'), again = await shape('dana'), other = await shape('noa');
  assert.deepEqual(first, again);
  assert.notDeepEqual(first, other);
});

test('the box is the one beside the words, or the one at the point', async () => {
  await hands.enter('dana', '/two', 'phone');
  drewInside((await signs('dana', 'Witness signature')).strokes, 'b');
  drewInside((await signs('dana', 'Your signature')).strokes, 'a');
  const shot = /^picture: (.+)$/m.exec(await hands.ok('look', 'dana'))[1];
  assert.ok(shot);
  drewInside((await signs('dana', '--at', '150,200')).strokes, 'a');
});

test('right to left, inside a frame, an svg, and a box that only listens', async () => {
  for (const [path, words] of [['/rtl', 'חתימה כאן'], ['/framed', 'Sign here'], ['/svg', 'Sign here'], ['/listens', 'Sign here']]) {
    await hands.enter('dana', path, 'phone');
    drewInside((await signs('dana', words)).strokes);
  }
});

test('a box that stands below the edge of the window is brought up and signed', async () => {
  await hands.enter('dana', '/below', 'phone');
  drewInside((await signs('dana', 'Sign here')).strokes);
});

test('where no box stands it says so in one line, and it counts as when words are not found', async () => {
  await hands.enter('dana', '/none', 'phone');
  const out = await hands.ok('sign', 'dana', 'Sign here');
  assert.match(out, /^there is no box to sign in by "Sign here"$/m);
  assert.match(out, /^left: 39 of 40 moves, 4 of 4 wrong turns$/m);
  assert.match(await hands.ok('sign', 'dana', 'Not written anywhere'), /is not in the picture/);
  assert.match(await hands.ok('sign', 'dana', '--at', '20,600'), /^there is no box to sign in at 20,600$/m);
});

/** Nothing but a pad was touched. */
const untouched = async () => { await new Promise((r) => setTimeout(r, 300)); assert.deepEqual(tells.splice(0), []); };

test('what only listens to a finger and is no pad is not drawn on: a control that is slid, a card, a picture, a button with a drawing in it', async () => {
  for (const path of ['/slider', '/bare-slider', '/picture']) {
    await hands.enter('dana', path, 'computer');
    assert.match(await hands.ok('sign', 'dana', 'Sign here'), /^there is no box to sign in by "Sign here"$/m, path);
    await untouched();
  }
  await hands.enter('dana', '/slider', 'phone');
  assert.match(await hands.ok('sign', 'dana', 'Slide to approve the payment'), /^there is no box to sign in by "Slide to approve the payment"$/m);
  await untouched();
  await hands.enter('dana', '/card', 'phone');
  const { out, strokes } = await signs('dana', 'Sign here');
  drewInside(strokes);
  await untouched();
  assert.match(out, /^signed in the box at \d+,\d+ of the picture, 529 by 249$/m, 'it says which box');
});

test('a pad of several layers, with a word lying over it that nobody presses, is signed', async () => {
  await hands.enter('dana', '/hint', 'computer');
  drewInside((await signs('dana', 'Your line')).strokes);
});

test('what lies over the pad is not pressed: a stroke that would begin on it is not drawn, and where all is covered nothing is', async () => {
  await hands.enter('dana', '/sticky', 'computer');
  const { out, strokes } = await signs('dana', 'Sign here');
  drewInside(strokes);
  await untouched();
  assert.match(out, /^signed in the box at \d+,\d+ of the picture, 302 by 142; the pen was lifted after line 1 of 2: something else stood under it$/m);
  await hands.enter('dana', '/covered', 'computer');
  assert.match(await hands.ok('sign', 'dana', 'Sign here'), /^something lies over the box to sign in by "Sign here": nothing was drawn$/m);
  await untouched();
});

test('where the pad went after the first stroke the pen stops, also when a window of the system asked in between', async () => {
  await hands.enter('dana', '/next', 'computer');
  assert.match((await signs('dana', 'Sign here')).out, /^signed in the box at .*; the pen was lifted after line 1 of 2: something else stood under it$/m);
  await untouched();
  await hands.enter('dana', '/ask', 'computer');
  assert.match(await hands.ok('sign', 'dana', 'Sign here'), /asks \(confirm\): "Is that all\?"/);
  assert.match(await hands.ok('answer', 'dana', 'ok'), /^signed in the box at .*; the pen was lifted after line 1 of 2: a window of the system opened$/m);
  await untouched();
});

test('whoever uses the keyboard alone may not sign', async () => {
  await hands.enter('dana', '/pointer', 'computer', '--hands', 'keyboard');
  const said = await hands.person('sign', 'dana', 'Sign here');
  assert.equal(said.code, 1);
  assert.match(said.out, /keyboard alone/);
});

test('a finger on a computer draws as a finger does', async () => {
  await hands.enter('lior', '/pointer', 'computer', '--hands', 'finger');
  drewInside((await signs('lior', 'Sign here')).strokes);
});
