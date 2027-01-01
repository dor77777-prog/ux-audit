// One way in a real browser, on small pages that this file serves in two versions: how it was, and how it is now.
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, describe, test } from 'node:test';

const base = mkdtempSync(path.join(tmpdir(), 'ux guard דפדפן '));
process.env.UX_AUDIT_PERSON_HOME = path.join(base, 'home');
const { walkWay, learned } = await import('../skills/guard/scripts/lib/walk.mjs');
const { keptOf, verdict } = await import('../skills/guard/scripts/lib/facts.mjs');
const { decode } = await import('../skills/ux-audit/scripts/lib/person/png.mjs');
const { patchOf } = await import('../skills/ux-audit/scripts/lib/ways.mjs');

const page = (body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:18px sans-serif;margin:16px}button,a,input,select{font:inherit;min-height:44px}td{padding:8px}</style></head><body>${body}<script>window.hit=(n)=>fetch('/hit?'+encodeURIComponent(n))</script></body></html>`;
const row = (name) => `<tr><td>${name}</td><td><button onclick="hit('yes:${name}')">Approve</button> <button>Refuse</button></td></tr>`;
/** Each page is given whether it is the version now. */
const PAGES = {
  '/list': (now) => page(`<h1>Waiting</h1><table>${(now ? ['Eve', 'Carl', 'Bella', 'Adam'] : ['Adam', 'Bella', 'Carl']).map(row).join('')}</table>`),
  '/form': (now, s) => page(`${now ? '<p style="height:1200px">A long word of welcome</p>' : ''}<h1>Card</h1><p><label for="p">Phone</label> <input id="p" value="${s.phone}"></p><p><button onclick="fetch('/save?'+document.getElementById('p').value).then(()=>{document.getElementById('said').textContent='Saved'})">${now ? 'Keep it' : 'Save'}</button></p><p id="said"></p><p><a href="/list">Back to the list</a></p>`),
  '/lids': (now) => page(`<p><button id="a" ${now ? 'disabled' : ''}>Print</button></p><p><button onclick="hit('under')">Order</button></p>${now ? '<div style="position:fixed;inset:0;background:#222">We use cookies</div>' : ''}`),
  '/off': (now) => page(`<p><button ${now ? 'disabled' : ''}>Print</button></p>`),
  '/ask': (now) => page(`<button onclick="${now ? '' : "if(confirm('Sure to erase?'))"}hit('erased')">Erase</button> <button onclick="${now ? "if(confirm('Really send?'))" : ''}hit('sent')">Send</button>`),
  '/frame': () => page('<h1>Outer</h1><iframe src="/inner" style="width:320px;height:200px;border:2px solid;margin-top:40px"></iframe>'),
  '/inner': () => page(`<button onclick="hit('inner')">Inside</button>`),
  '/bare': (now) => (now ? page('<script>throw new Error("it fell")</script>') : page('<h1>Here it is</h1><p>And more</p>')),
  '/door': (now) => page(`<p><a href="/bare">Open</a></p><p>${now ? 'Good evening' : 'Good morning'}</p>`),
  '/keys': (now) => page(`${now ? '<a href="/list">News</a> ' : ''}<button onclick="hit('one')">One</button> <button onclick="hit('two')">Two</button>`),
  // from right to left and wider than the phone: it begins at its right end, and what went to the left end or further down has to be brought there first
  '/wide': (now) => page(`<style>html{direction:rtl}</style><div style="width:900px;height:3000px;position:relative">${['near', 'far'].map((n, i) => `<button onclick="hit('${n}')" style="position:absolute;${(i === 0) === !now ? 'right' : 'left'}:20px;top:${now ? 1500 : 100}px;width:80px;height:50px">${n}</button>`).join('')}</div>`),
  '/shop': (now) => page(`<script>window.dataLayer=[];window.px=function(){px.queue.push(arguments)};px.queue=[];px('track','PageView');function add(){${now ? '' : "dataLayer.push({event:'add_to_cart',value:245});"}for(let i=0;i<${now ? 2 : 1};i+=1)navigator.sendBeacon('/count?id=77',JSON.stringify({event:'basket',mail:'dana@example.com',value:245}));fetch('/hit?basket',{method:'POST',keepalive:true});location.href='/list'}</script><button onclick="add()">Add to basket</button>`),
  // a message that goes away by itself: too quickly for any look in the version before, slowly now
  '/toast': (now) => page(`<style>#t{display:none}#t.on{display:block}</style><button onclick="const c=document.getElementById('t').classList;c.add('on');setTimeout(()=>c.remove('on'),${now ? 6000 : 300})">Apply</button><div id="t">The coupon <b>works</b></div>`),
  '/sign': (now) => page(`<p>Sign here</p>${now ? '<p><input placeholder="Your name"></p>' : '<canvas id="c" width="300" height="140" style="border:1px solid;touch-action:none"></canvas>'}`),
  '/slip': (now) => page(now ? '<button>Get the slip</button>' : `<button onclick="const a=document.createElement('a');a.href=window.URL.createObjectURL(new Blob(['%PDF-1.4 x'],{type:'application/pdf'}));a.download='slip.pdf';a.click()">Get the slip</button>`),
  '/enter': () => page(`<p><label for="n">Name</label> <input id="n"></p><p><label for="w">Word</label> <input id="w" type="password"></p><button onclick="document.body.textContent=document.getElementById('w').value==='Kq7-secret-55'?'Welcome':'No'">Enter</button>`),
};
/** A place of its own for each try: the page as it was and as it is now, what is stored in each, and what was pressed in each. */
const servers = [];
async function place() {
  const here = { states: {}, hits: {} };
  here.reset = (which) => { here.states[which] = { phone: '050-0000101' }; here.hits[which] = []; };
  for (const which of ['old', 'now']) {
    here.reset(which);
    const server = http.createServer((q, r) => {
      const url = new URL(q.url, 'http://x'), said = decodeURIComponent(url.search.slice(1));
      if (url.pathname === '/count') return r.end('');
      if (url.pathname === '/hit') { here.hits[which].push(said); return r.end('ok'); }
      // the version now says "Saved" and does not
      if (url.pathname === '/save') { if (which === 'old') here.states.old.phone = said; return r.end('ok'); }
      const make = PAGES[url.pathname];
      if (!make) { r.writeHead(404); return r.end(''); }
      r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return r.end(make(which === 'now', here.states[which]));
    });
    await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
    servers.push(server);
    here[which] = `http://127.0.0.1:${server.address().port}`;
  }
  return here;
}
after(() => { for (const s of servers) { s.closeAllConnections(); s.close(); } rmSync(base, { recursive: true, force: true, maxRetries: 5 }); });

let runs = 0;
const newRun = () => { const run = path.join(base, `run ${runs += 1}`); mkdirSync(run); writeFileSync(path.join(run, 'run.json'), '{}'); return run; };
const open = (where, more = {}) => ({ act: 'open', path: where, origin: 'http://localhost:4600', origins: ['http://localhost:4600'], device: 'phone', hands: 'both', zoom: 100, ...more });
const way = (where, ...steps) => ({ id: 's1', chain: 's1', steps: [open(where), ...steps.map((s) => ({ job: 'one', ...s }))] });
const walk = (here, w, which, more = {}) => walkWay({ way: w, origins: [here[which]], run: newRun(), ...more });
/** Kept on the version before, and walked on the version now. */
async function through(w, more = {}) {
  const here = await place(), first = await walk(here, w, 'old', more), known = learned(w, first);
  here.reset('old');
  const [second, now] = await Promise.all([walk(here, known, 'old', more), walk(here, known, 'now', more)]);
  const kept = { ways: [keptOf(known, [first, second])], findings: [] };
  return { kept, first, now, said: verdict(kept, new Map([['s1', [now, now]]])), known, hits: here.hits };
}

/** Where the button of a row stands on the picture of the old version, as a person would have pressed it. */
async function pointOf(where, name) {
  const seen = await walk(await place(), way(where, { act: 'press', words: name }), 'old');
  return `${seen.steps[1].point.x + 100},${seen.steps[1].point.y}`;
}

describe('one way', { concurrency: 3 }, () => {
  test('the button of the right row is pressed when the rows changed their places, and nothing of it is told as a stop', async () => {
    const { kept, said, first, hits } = await through(way('/list', { act: 'press', words: 'Approve', several: true, point: await pointOf('/list', 'Bella') }));
    assert.equal(first.stopped, null);
    assert.equal(kept.ways[0].until, 2);
    assert.deepEqual(hits.now, ['yes:Bella']);
    assert.deepEqual([said.stops, said.faults], [[], []]);
  });

  test('a button that went far down is found, one that has another name is gone on by and told, and a save that only says so is found out', async () => {
    const { said, now, kept } = await through(way('/form', { act: 'press', words: 'Phone' }, { act: 'type', text: '050-0000417', over: true }, { act: 'press', words: 'Save' }));
    assert.equal(kept.ways[0].until, 4);
    assert.ok(now.steps[1].moved, 'the field had to be scrolled to');
    assert.deepEqual(said.stops.map((s) => [s.kind, s.words, s.guess]), [['gone', 'Save', 'Keep it']]);
    assert.deepEqual(said.faults.map((f) => [f.kind, f.text]), [['lost', '050-0000417']]);
    assert.ok(now.steps[3].lines.includes('Saved'), now.steps[3].lines.join('|'));
  });

  test('a button that is switched off, one that something lies over, and one that is not there are three different things', async () => {
    const off = await through(way('/off', { act: 'press', words: 'Print' }));
    assert.deepEqual(off.said.stops.map((s) => [s.kind, s.words]), [['off', 'Print']]);
    const lid = await through(way('/lids', { act: 'press', words: 'Order' }));
    assert.deepEqual(lid.said.stops.map((s) => [s.kind, s.words]), [['covered', 'Order']]);
    assert.deepEqual(lid.hits.now, []);
  });

  test('a window that does not ask any more is told and the way goes on; one that began to ask stops it', async () => {
    const quiet = await through(way('/ask', { act: 'press', words: 'Erase' }, { act: 'answer', way: 'ok' }, { act: 'press', words: 'Erase' }, { act: 'answer', way: 'ok' }));
    assert.deepEqual(quiet.said.stops.map((s) => [s.kind, s.words]), [['quiet', 'confirm: Sure to erase?'], ['quiet', 'confirm: Sure to erase?']]);
    assert.deepEqual(quiet.hits.now, ['erased', 'erased']);
    const asks = await through(way('/ask', { act: 'press', words: 'Send' }, { act: 'press', words: 'Erase' }));
    assert.deepEqual(asks.said.stops.map((s) => [s.kind, s.words]), [['asks', 'confirm: Really send?']]);
    assert.deepEqual(asks.hits.now, []);
  });

  test('a press on a point finds its button inside a frame, and a screen that is empty now is a fault with its error', async () => {
    const seen = await walk(await place(), way('/frame', { act: 'press', words: 'Inside' }), 'old'), { x, y } = seen.steps[1].point;
    const { known, said, hits } = await through(way('/frame', { act: 'press', point: `${x},${y}` }));
    assert.equal(known.steps[1].target.name, 'Inside');
    assert.deepEqual([hits.now, said.stops], [['inner'], []]);
    const bare = await through(way('/door', { act: 'press', words: 'Open' }));
    assert.deepEqual(bare.said.faults.map((f) => [f.kind, f.text]).sort(), [['empty', ''], ['error', 'page error: it fell']]);
    assert.deepEqual(bare.said.words.map((w) => [w.at, w.gone, w.came]), [['/door', ['Good morning'], ['Good evening']]]);
  });

  test('words that are gone are told as gone, and the buttons that stood there all the time are not called new', async () => {
    const gone = await through(way('/door', { act: 'press', words: 'Good morning' }));
    assert.deepEqual(gone.said.stops.map((s) => [s.kind, s.words, s.now]), [['gone', 'Good morning', []]]);
  });

  test('on a page that is wider and higher than the phone the same button is found again where it went, and pressed there', async () => {
    const { known, said, hits, now } = await through(way('/wide', { act: 'press', point: '577,219' }));
    assert.equal(known.steps[1].target.name, 'near');
    assert.deepEqual([hits.old, hits.now, said.stops], [['near'], ['near'], []]);
    assert.ok(now.steps[1].moved);
  });

  test('a point where something else stands than the person pressed is not believed, and the way is not kept further', async () => {
    const here = await place(), seen = await walk(here, way('/list', { act: 'press', words: 'Bella' }), 'old'), { x, y } = seen.steps[1].point;
    const patch = patchOf(decode(readFileSync(seen.steps[0].shot)), x, y);
    const same = await walk(here, way('/list', { act: 'press', point: `${x},${y}`, patch }), 'old');
    assert.equal(same.stopped, null);
    const other = await walk(here, way('/list', { act: 'press', point: `${x},${y}`, patch }), 'now');
    assert.deepEqual([other.stopped.kind, other.stopped.step], ['other', 1]);
    assert.deepEqual((await walk(here, way('/list', { act: 'press', words: 'Nobody' }), 'old')).stopped, { step: 1, kind: 'gone', words: 'Nobody', now: [] });
  });

  test('somebody who uses the keyboard alone gets to the same button when one more thing stands before it', async () => {
    const { said, now, hits } = await through({ ...way('/keys', { act: 'key', key: 'Tab', times: 2 }, { act: 'key', key: 'Enter' }), steps: [open('/keys', { hands: 'keyboard' }), { act: 'key', job: 'one', key: 'Tab', times: 2 }, { act: 'key', job: 'one', key: 'Enter' }] });
    assert.deepEqual([hits.now, said.stops], [['two'], []]);
    assert.ok(now.steps[1].moved);
  });

  test('what goes out for each act is known by name alone: a count of visitors that fell silent, and one that goes out twice', async () => {
    const { said, first, kept } = await through(way('/shop', { act: 'press', words: 'Add to basket' }));
    assert.deepEqual(first.steps.map((s) => [...s.calls].sort()), [['PageView|px'], ['POST /hit', 'add_to_cart|dataLayer', 'basket|/count']]);
    assert.deepEqual(first.again['/shop'].calls, ['PageView|px']);
    assert.deepEqual(said.counts.map((c) => [c.kind, c.name, c.was, c.now, c.step]).sort(), [['more', 'basket|/count', 1, 2, 1], ['silent', 'add_to_cart|dataLayer', 1, 0, 1]]);
    assert.ok(!/dana|245/.test(JSON.stringify(kept)));
  });

  test('a message that went away before anybody looked is known all the same, and is no other word', async () => {
    const { first, now, said } = await through(way('/toast', { act: 'press', words: 'Apply' }));
    assert.deepEqual([first.steps[1].lines, first.steps[1].passed], [['Apply'], ['The coupon works']]);
    assert.deepEqual([now.steps[1].lines, now.steps[1].passed ?? []], [['Apply', 'The coupon works'], []]);
    assert.deepEqual([said.words, first.end.lines], [[], ['Apply']]);
  });

  test('a signature is walked again, and a box that is gone is told', async () => {
    const { first, said } = await through(way('/sign', { act: 'sign', words: 'Sign here' }));
    assert.equal(first.stopped, null);
    assert.deepEqual(said.stops.map((s) => [s.kind, s.step, s.words]), [['nobox', 1, 'Sign here']]);
  });

  test('a round signs by the words beside the box and proves it on the screen', async () => {
    const steps = [{ act: 'sign', words: 'Sign here', of: 0 }, { act: 'see', words: 'Sign here', of: 0 }];
    const walked = await walk(await place(), way('/sign', ...steps), 'old', { round: true });
    assert.equal(walked.stopped, null);
    assert.equal((await walk(await place(), way('/sign', ...steps), 'now', { round: true })).stopped.kind, 'nobox');
  });

  test('a file that was made in a way is looked for by its kind, and its bytes are nobody\'s matter', async () => {
    const { first, said } = await through(way('/slip', { act: 'press', words: 'Get the slip' }));
    assert.deepEqual(first.steps[1].gave, ['pdf']);
    assert.deepEqual(said.faults.filter((f) => f.kind === 'nofile').map((f) => [f.step, f.text]), [[1, 'pdf']]);
  });

  test('a password comes from the environment or not at all, and stands nowhere in what is kept', async () => {
    const steps = [{ act: 'press', words: 'Word' }, { act: 'fill-secret', from: 'GUARD_TEST_WORD' }, { act: 'press', words: 'Enter' }];
    delete process.env.GUARD_TEST_WORD;
    assert.deepEqual((await walk(await place(), way('/enter', ...steps), 'old')).stopped, { step: 2, kind: 'secret', words: 'GUARD_TEST_WORD', now: [] });
    process.env.GUARD_TEST_WORD = 'Kq7-secret-55';
    const { said, kept } = await through(way('/enter', ...steps));
    assert.deepEqual([said.stops, kept.ways[0].until], [[], 4]);
    assert.ok(kept.ways[0].walks[0].steps[3].lines.includes('Welcome'));
    assert.ok(!JSON.stringify(kept).includes('Kq7-secret-55'));
    // typed as plain words into a field for a password: from the moment that the field is known for what it is, the words are not kept
    const typed = await through(way('/enter', { act: 'press', words: 'Word' }, { act: 'type', text: 'horse battery' }));
    assert.ok(!JSON.stringify(typed.kept).includes('horse'));
    assert.equal(typed.known.steps[2].hidden, true);
  });
});

test('nobody stays in when a way is over', () => {
  assert.deepEqual(readdirSync(path.join(base, 'home', 'members')), []);
});
