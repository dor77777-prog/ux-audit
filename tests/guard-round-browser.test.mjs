// The round after an update, played: in a business that is full of what was opened before, with nobody beside it.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { PNG, bench } from './audit-bench.mjs';
import { homeOf, rootOf } from '../skills/ux-audit/scripts/lib/places.mjs';

const SKILLS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills'), GUARD = path.join(SKILLS, 'guard', 'scripts', 'guard.mjs'), PERSON = path.join(SKILLS, 'ux-audit', 'scripts', 'person.mjs');
const page = (body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:16px sans-serif;margin:12px}button,a,input{font:inherit;min-height:40px}td{padding:6px}</style></head><body>${body}<script>const send=(to,what,then)=>fetch(to,{method:'POST',body:what}).then(()=>{location.href=then})</script></body></html>`;
const listen = async (t, answer) => { const server = http.createServer(answer); await new Promise((done) => { server.listen(0, '127.0.0.1', done); }); t.after(() => { server.closeAllConnections(); server.close(); }); return `http://127.0.0.1:${server.address().port}`; };
const run = (file, args, { cwd, env }) => new Promise((done) => { execFile(process.execPath, [file, ...args], { cwd, env, encoding: 'utf8', timeout: 500_000 }, (error, stdout, stderr) => done({ code: error ? error.code : 0, said: stdout, beside: stderr })); });

/* Calls that are there for good, each new one at the end of a long list. The manager is let in by a key that is changed at each page, as many products do. */
function product() {
  const here = { calls: [...Array.from({ length: 30 }, (_, i) => `a tap ${i + 1}`), 'round 1 a leak', 'round 16 a leak'].map((title, i) => ({ id: i + 1, title, price: '', state: 'open' })), key: 'k0', keys: 0, broken: false, wrote: [] };
  const row = (c, more) => `<tr><td><a href="/call/${c.id}">${c.title}</a></td><td>${c.state}</td>${more}</tr>`;
  here.answer = (q, r) => {
    const [, what, id] = /^\/(\w*)\/?(\d*)/.exec(q.url), call = here.calls.find((c) => c.id === Number(id)), out = (body, head = {}) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', ...head }); r.end(page(body)); };
    if (q.method === 'POST') {
      let body = '';
      q.on('data', (d) => { body += d; });
      q.on('end', () => {
        here.wrote.push(`${what} ${call?.title ?? body}`);
        if (what === 'open') here.calls.push({ id: here.calls.length + 1, title: body, price: '', state: 'open' });
        if (what === 'price') call.price = body;
        if (what === 'picture') call.picture = body;
        // broken: it answers well and keeps nothing
        if (what === 'approve' && !here.broken) call.state = 'Approved';
        if (what === 'close') call.state = 'closed';
        setTimeout(() => r.end('ok'), what === 'open' && here.broken ? 5000 : 0);
      });
      return undefined;
    }
    const open = here.calls.filter((c) => c.state !== 'closed');
    if (what === 'calls') return out(`<h1>My calls</h1><p><a href="/new">New call</a></p><table>${open.map((c) => row(c, '')).join('')}</table>`);
    if (what === 'new') return out('<p><label for="t">Title</label> <input id="t"></p><button onclick="send(\'/open\',document.getElementById(\'t\').value,\'/calls\')">Open</button>');
    if (what === 'call') return out(`<h1>${call.title}</h1><p><label for="p">Price</label> <input id="p" value="${call.price}"></p><button onclick="send('/price/${id}',document.getElementById('p').value,'/call/${id}')">Save</button><p>${call.picture ?? ''}</p><p><button onclick="document.getElementById('f').click()">Add a picture</button><input id="f" type="file" style="display:none" onchange="send('/picture/${id}',this.files[0].name,'/call/${id}')"></p>`);
    if (what === 'all') {
      if (!new RegExp(`(^|; )key=${here.key}($|;)`).test(q.headers.cookie ?? '')) return out('<h1>Who are you?</h1>');
      here.key = `k${here.keys += 1}`;
      return out(`<h1>All calls</h1><table>${open.map((c) => row(c, `<td>${c.state === 'open' ? `<button onclick="send('/approve/${c.id}','','/all')">Approve</button>` : ''} <button onclick="if(confirm('Sure?'))send('/close/${c.id}','','/all')">Close</button></td>`)).join('')}</table>`, { 'set-cookie': `key=${here.key}; Path=/` });
    }
    r.writeHead(404);
    return r.end('');
  };
  return here;
}

test('a round opens its own among all that is there, finds it by its mark, closes it, and says in one line whether it passed; what broke is played twice before it is told', async (t) => {
  const b = bench(t), here = product(), address = await listen(t, here.answer), env = { ...b.env, UX_AUDIT_PERSON_HOME: path.join(b.root, 'person') };
  process.env.UX_AUDITS = b.home;
  const home = homeOf(rootOf(b.project));
  delete process.env.UX_AUDITS;
  const state = path.join(home, 'states', 'manager.json'), folder = path.join(home, 'rounds', 'after an update');
  b.files({
    'states/manager.json': { cookies: [{ name: 'key', value: 'k0', domain: '127.0.0.1', path: '/', expires: -1, httpOnly: false, secure: false, sameSite: 'Lax' }], origins: [] },
    'rounds/after an update/files/leak.png': PNG,
    // a round that fell in the middle left its number behind
    'rounds/after an update/16/result.json': { n: 16, mark: 'round 16', at: '2026-12-29 09:00' },
    'rounds/after an update/round.json': {
      address, device: 'phone', mark: 'round {n}', people: { dana: { path: '/calls', in: 'My calls' }, manager: { path: '/all', state: 'manager.json', in: 'All calls' } },
      steps: [
        { name: 'open a call', by: 'dana', do: [{ press: 'New call' }, { into: 'Title', type: '{mark} a leak' }, { press: 'Open' }], see: '{mark}' },
        { name: 'write a price', by: 'dana', do: [{ press: '{mark}' }, { into: 'Price', type: '120' }, { press: 'Save' }, { reload: true }], see: '120' },
        { name: 'add a picture', by: 'dana', do: [{ press: 'Add a picture' }, { choose: 'leak.png' }], see: 'leak.png' },
        { name: 'approve', by: 'manager', do: [{ press: 'Approve', beside: '{mark}' }], see: 'Approved', beside: '{mark}' },
      ],
      end: [{ name: 'close', by: 'manager', do: [{ press: 'Close', beside: '{mark}' }, { answer: 'ok' }], gone: '{mark}' }],
    },
  }, home);
  const round = () => run(GUARD, ['round', '--language', 'en'], { cwd: b.project, env }), lastOf = (said) => said.trimEnd().split('\n').at(-1), own = (n) => here.calls.find((c) => c.title === `round ${n} a leak`);

  const good = await round();
  assert.equal(good.code, 0, good.said + good.beside);
  assert.match(lastOf(good.said), /^Passed: 4 of 4 steps, .*, round 17\.$/);
  assert.match(good.said, /2\. write a price: went through\. .*scroll/, 'its own stands at the end of a long list');
  assert.match(good.said, /"round 16" of an earlier round may still stand there/);
  assert.doesNotMatch(good.said, /prove nothing/);
  assert.deepEqual(here.wrote, ['open round 17 a leak', 'price round 17 a leak', 'picture round 17 a leak', 'approve round 17 a leak', 'close round 17 a leak']);
  assert.deepEqual([own(17).state, own(17).price, own(17).picture], ['closed', '120', 'leak.png']);

  here.broken = true;
  const bad = await round();
  assert.equal(bad.code, 3, bad.said + bad.beside);
  assert.match(lastOf(bad.said), /^Did not pass: it stopped at "approve", 3 of 4 steps went through, .*, round 19\.$/);
  assert.match(bad.said, /played twice\. In round 18 it stopped at "approve"/);
  assert.match(bad.said, /Since round 17\n- broke: approve\n- slower: open a call, 5\.\d seconds instead of 0\.\d/);
  assert.deepEqual(readdirSync(path.join(folder, '19')).sort(), ['1.png', '2.png', '3.png', '4.png', 'end-1.png', 'result.json']);
  assert.ok(bad.said.includes(path.join(folder, '19', '4.png')));
  assert.deepEqual([own(18).state, own(19).state], ['closed', 'closed'], 'also what did not pass is closed');

  // the state of the manager does not let them in any more: that is no fault of the product, and what was opened is named
  writeFileSync(state, readFileSync(state, 'utf8').replace(/k\d+/, 'old'));
  const out = await round();
  assert.equal(out.code, 1, out.said + out.beside);
  assert.match(lastOf(out.said), /^Not played: manager could not come in\. "All calls" did not come up/);
  assert.match(out.said, /"round 20" was not closed/);
  assert.ok(here.calls.slice(0, 32).every((c) => c.state === 'open' && c.price === ''), 'nothing of anybody else was touched');
  assert.deepEqual(readdirSync(path.join(b.root, 'person', 'members')), []);
});

test('a round is played also behind the password window of the browser, by the variable that it names', async (t) => {
  const b = bench(t), here = product(), right = `Basic ${Buffer.from('keeper:very-hidden-31').toString('base64')}`, address = await listen(t, (q, r) => { if (q.headers.authorization === right) return here.answer(q, r); r.writeHead(401, { 'www-authenticate': 'Basic realm="x"' }); return r.end('closed'); });
  const env = { ...b.env, UX_AUDIT_PERSON_HOME: path.join(b.root, 'person'), TRIAL_GATE: 'keeper:very-hidden-31' };
  process.env.UX_AUDITS = b.home;
  const home = homeOf(rootOf(b.project));
  delete process.env.UX_AUDITS;
  const round = { address, gate: 'TRIAL_GATE', device: 'phone', mark: 'round {n}', people: { dana: { path: '/calls', in: 'My calls' } },
    steps: [{ name: 'open a call', by: 'dana', do: [{ press: 'New call' }, { into: 'Title', type: '{mark} a leak' }, { press: 'Open' }], see: '{mark}' }],
    end: [{ name: 'see it', by: 'dana', do: [{ reload: true }], see: '{mark}' }] };
  b.files({ 'rounds/gate/round.json': round }, home);
  const good = await run(GUARD, ['round', '--language', 'en'], { cwd: b.project, env });
  assert.equal(good.code, 0, good.said + good.beside);
  assert.match(good.said, /Passed: 1 of 1 steps/);
  assert.doesNotMatch(good.said + good.beside, /very-hidden/);
  const none = await run(GUARD, ['round', '--language', 'en'], { cwd: b.project, env: { ...env, TRIAL_GATE: '' } });
  assert.equal(none.code, 1, none.said + none.beside);
  assert.match(none.said + none.beside, /TRIAL_GATE/);
  b.files({ 'rounds/gate/round.json': { ...round, gate: 'keeper:very-hidden-31' } }, home);
  const written = await run(GUARD, ['round', '--language', 'en'], { cwd: b.project, env });
  assert.equal(written.code, 1);
  assert.match(written.said + written.beside, /"gate" is the name of a variable/);
  assert.doesNotMatch(written.said + written.beside, /very-hidden/);
});

test('a round comes in with a code on a pad of buttons, and says so when the pad has not all its keys any more', async (t) => {
  const b = bench(t), here = product(), pad = { keys: '1234567890' }, address = await listen(t, (q, r) => {
    if (q.url !== '/pad') return here.answer(q, r);
    r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    return r.end(page(`<h1>Your code</h1><div>${[...pad.keys].map((d) => `<button style="min-width:60px;min-height:44px" onclick="window.t=(window.t??'')+'${d}';if(window.t.length===4)window.t==='7294'?location.assign('/calls'):document.body.append('Wrong code')">${d}</button>`).join('')}</div>`));
  });
  const env = { ...b.env, UX_AUDIT_PERSON_HOME: path.join(b.root, 'person'), DANA_CODE: '7294' };
  process.env.UX_AUDITS = b.home;
  const home = homeOf(rootOf(b.project));
  delete process.env.UX_AUDITS;
  b.files({ 'rounds/pad/round.json': { address, device: 'phone', mark: 'round {n}', people: { dana: { path: '/pad', in: 'Your code' } },
    steps: [{ name: 'come in', by: 'dana', do: [{ secret: 'DANA_CODE', pad: true }], see: 'My calls' }, { name: 'open a call', by: 'dana', do: [{ press: 'New call' }, { into: 'Title', type: '{mark} a leak' }, { press: 'Open' }], see: '{mark}' }],
    end: [{ name: 'see it', by: 'dana', do: [{ secret: 'DANA_CODE', pad: true }], see: '{mark}' }] } }, home);
  const good = await run(GUARD, ['round', '--language', 'en'], { cwd: b.project, env });
  assert.equal(good.code, 0, good.said + good.beside);
  assert.match(good.said, /Passed: 2 of 2 steps/);
  pad.keys = '123567890';
  const gone = await run(GUARD, ['round', '--language', 'en'], { cwd: b.project, env });
  assert.equal(gone.code, 3, gone.said + gone.beside);
  assert.match(gone.said, /could not be written on the pad of buttons any more/);
  assert.doesNotMatch(good.said + good.beside + gone.said + gone.beside, /7294/);
});

const cards = (name, rows) => rows.map(([title, has]) => `<div class="rounded border p-4 ${has ? 'open' : 'done'}"><div class="flex justify-between">${title}</div><div class="flex gap-2">${has ? `<button>${name}</button>` : ''}</div></div>`).join('');
const FULL = page(`<table>${[['round 1 x', 1], ['round 16 x', 1], ['round 17 x', 0]].map(([title, open]) => `<tr><td>${title}</td><td>${open ? '<button>Approve</button>' : 'Approved'} <button>Refuse</button></td></tr>`).join('')}</table>
<section class="list">${cards('Send', [['round 16 y', 1], ['round 17 y', 1], ['a tap', 1]])}</section><section class="list">${cards('Ship', [['round 17 z', 0], ['a tap', 1]])}</section>
<div class="column">${cards('Move', [['round 17 w', 0]])}</div><div class="column">${cards('Move', [['a tap', 1]])}</div>
<p><label for="f">Name</label> <input id="f"></p><p><label><input type="checkbox"> Urgent</label></p><button>Alone</button> <button onclick="const p=document.createElement('p');p.textContent='It is kept';document.body.append(p);setTimeout(()=>p.remove(),900)">Flash</button>`);

test('its own is the one in whose row its mark stands; where that row has no such button, nobody else\'s is taken for it', async (t) => {
  const base = mkdtempSync(path.join(tmpdir(), 'ux guard סבב '));
  process.env.UX_AUDIT_PERSON_HOME = path.join(base, 'home');
  const { runTool } = await import('../skills/ux-audit/scripts/lib/person/tool.mjs'), { memberFile } = await import('../skills/ux-audit/scripts/lib/person/store.mjs'), { ears, eyeOf, inside, look, passing, queues } = await import('../skills/guard/scripts/lib/eyes.mjs');
  const address = await listen(t, (q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(q.url === '/' ? FULL : ''); }), folder = path.join(base, 'run');
  mkdirSync(folder);
  writeFileSync(path.join(folder, 'run.json'), '{}');
  const hands = async (...args) => { const r = await run(PERSON, args, { cwd: base, env: process.env }); assert.equal(r.code, 0, r.said + r.beside); };
  await hands('open', 'r1', '--run', folder, '--address', `${address}/`, '--device', 'computer');
  // on Windows a folder in which a browser is open cannot be removed, and an ending that fails keeps the next ones from being played: so the browser first, and the folder last
  t.after(async () => { await run(PERSON, ['close', '--run', folder, 'r1'], { cwd: base, env: process.env }); rmSync(base, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 }); });
  const { session } = JSON.parse(readFileSync(memberFile('r1', folder), 'utf8')), cwd = path.join(base, 'home', 'work', session);
  const ask = async (fn, what, fns) => { writeFileSync(path.join(cwd, 'ask.js'), `async page => (${fn})(page, ${JSON.stringify(what)}, { ${Object.entries(fns).map(([k, f]) => `${k}: ${f}`).join(', ')} })`); return JSON.parse((await runTool([`-s=${session}`, '--raw', 'run-code', '--filename=ask.js'], { cwd, timeout: 90_000 })).out); };
  await ask(ears, { origins: [address] }, { queues, passing, inside });
  const mark = { own: 'round 17', any: 'round (\\d+)' }, seek = async (words, within, kind = 'any') => (await ask(look, { seek: { kind, words, mark, ...(within ? { within } : {}) }, wait: 0 }, { inside, eyeOf })).found;
  const is = async (words, within) => { const { x, count, nomark, theirs } = await seek(words, within); return x !== undefined ? 'found' : nomark ? 'nomark' : theirs ? 'theirs' : count; };
  assert.deepEqual([await is('Approve', 'round 17'), await is('Refuse', 'round 17'), await is('Approve', 'round 16')], ['nomark', 'found', 'found']);
  assert.ok((await seek('Refuse', 'round 1')).y < (await seek('Refuse', 'round 16')).y && (await seek('Refuse', 'round 16')).y < (await seek('Refuse', 'round 17')).y);
  assert.deepEqual([await is('Send', 'round 17'), await is('Ship', 'round 17'), await is('Move', 'round 17')], ['found', 'nomark', 'nomark']);
  assert.deepEqual([await is('Approve'), await is('Send'), await is('round 17'), await is('Alone'), await is('Urgent'), await is('Nobody')], ['theirs', 3, 4, 'found', 'found', 0]);

  // a word that was there for a moment and went is a message; what has to stay is looked for as it stands
  await hands('job', 'r1', 'one');
  const flash = await seek('Flash');
  await hands('press', 'r1', '--at', `${Math.round(flash.x)},${Math.round(flash.y)}`);
  await new Promise((done) => { setTimeout(done, 1500); });
  const moment = [await ask(look, { words: 'It is kept', wait: 0 }, { inside, eyeOf }), await ask(look, { words: 'It is kept', wait: 0, stays: true }, { inside, eyeOf })];
  assert.deepEqual(moment.map((m) => [m.holds, m.fine]), [[false, true], [false, false]]);
  assert.ok(moment[0].ms >= 0 && moment[0].ms < 1000, `${moment[0].ms} ms, by the clock of the browser`);

  // what was only typed is no word of the product
  const says = async (words, more = {}) => ask(look, { words, wait: 0, ...more }, { inside, eyeOf });
  const field = await seek('Name', null, 'field');
  await hands('press', 'r1', '--at', `${Math.round(field.x)},${Math.round(field.y)}`);
  await hands('type', 'r1', 'round 17 typed');
  assert.deepEqual([(await says('round 17 typed')).fine, (await says('round 17 y')).fine, (await says('round 17 y', { gone: true, wait: 700 })).fine, (await says('round 99', { gone: true, wait: 3000 })).fine], [false, true, false, true]);
  assert.deepEqual([(await says('Approved', { within: 'round 17' })).fine, (await says('Approved', { within: 'round 16' })).fine], [true, false]);
});
