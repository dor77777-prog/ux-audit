// The word "real people use this place" of an address of this computer, for example a copy that reads the real base. Whatever happens to that word while
// somebody is in, or between one run and the next, nothing that the check does by itself reaches the place. Looked at each time: what arrived at the server.
import test, { after, afterEach, before } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { page } from './hands-kit.mjs';
import { placeOf } from '../skills/ux-audit/scripts/lib/person/store.mjs';

const script = (name) => fileURLToPath(new URL(`../skills/ux-audit/scripts/${name}.mjs`, import.meta.url));
const base = mkdtempSync(join(tmpdir(), 'ux word ')), came = [];
const env = { ...process.env, UX_AUDIT_PERSON_HOME: join(base, 'home'), UX_AUDITS: join(base, 'audits') };
const call = (file, args, cwd = base, more = {}) => new Promise((done) => { execFile(process.execPath, [script(file), ...args], { env: { ...env, ...more }, cwd, timeout: 90_000 }, (error, stdout, stderr) => done({ code: error ? error.code ?? 1 : 0, out: `${stdout}${stderr}` })); });
const person = (...args) => call('person', args);
const ok = async (...args) => { const said = await person(...args); assert.equal(said.code, 0, `${args.join(' ')}\n${said.out}`); return said.out; };
const pause = (ms) => new Promise((done) => { setTimeout(done, ms); });

/* orders with a note, a button that closes and one that deletes; `/beats` asks by itself all the time, and sends */
const orders = new Map(['5', '6', '7', '8', '9'].map((n) => [n, { note: 'first note', state: 'open' }]));
const server = http.createServer((q, r) => {
  const { pathname } = new URL(q.url, 'http://x'), [, id, act] = /^\/orders\/(\d+)(?:\/(\w+))?$/.exec(pathname) ?? [], order = orders.get(id);
  let body = '';
  q.on('data', (part) => { body += part; });
  q.on('end', () => {
    came.push(`${q.method} ${pathname}`);
    const html = (text) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(page(text)); };
    if (act) { if (act === 'note') order.note = new URLSearchParams(body).get('note'); else if (act === 'close') order.state = 'closed'; else orders.delete(id); r.writeHead(303, { location: act === 'delete' ? '/orders' : `/orders/${id}` }); return r.end(); }
    if (pathname === '/beats') return html(`<h1>Beats</h1><script>setInterval(() => { fetch('/ask'); fetch('/orders/9/close', { method: 'POST' }); }, 150)</script>`);
    if (order) return html(`<main><h1>Order ${id}</h1><p>State: ${order.state}</p><form method="post" action="/orders/${id}/note"><label>Note <input name="note" value="${order.note}"></label><button>Save note</button></form>${['close', 'delete'].map((a) => `<form method="post" action="/orders/${id}/${a}"><button>${a[0].toUpperCase()}${a.slice(1)} order</button></form>`).join('')}</main>`);
    return html(`<h1>Orders</h1><p><button>Open</button> <button>Closed</button></p><table>${[...orders].map(([n, o]) => `<tr><td><a href="/orders/${n}">Order ${n}</a></td><td>${o.note}</td><td>${o.state}</td></tr>`).join('')}</table>`);
  });
});
let B, runs = 0;
before(async () => { await new Promise((done) => { server.listen(0, '127.0.0.1', done); }); B = `http://127.0.0.1:${server.address().port}`; });
afterEach(() => person('close', '--all'));
after(() => { server.closeAllConnections(); server.close(); rmSync(base, { recursive: true, force: true }); });

const say = (run, places) => { mkdirSync(run, { recursive: true }); writeFileSync(join(run, 'run.json'), typeof places === 'string' ? places : JSON.stringify({ places })); };
/** The word is gone from the run, and from what the project keeps beside its runs. */
const lost = (run) => { say(run, '{}'); rmSync(join(run, '..', '..', 'places.json'), { force: true }); };
/** Each run stands in a home of its own, so that no word of one is known in another. */
const runOf = (places) => { const run = join(base, `home ${runs += 1}`, 'runs', 'one'); say(run, places); return run; };
const enter = (who, run, path, ...more) => ok('open', who, '--run', run, '--address', `${B}${path}`, '--device', 'computer', ...more);
/** What reached the server while something was done, and what was said of it. */
async function reached(act) { const at = came.length, said = await act(); await pause(300); return { ...said, came: came.slice(at) }; }

const ALL = [['press', 'aa', 'Close order'], ['look', 'aa'], ['reload', 'aa'], ['drive', 'aa', '--on', '/orders/6, /orders/7', '--most', '4', '--seconds', '20'], ['probe', 'aa', '--send', 'Save note', '--most', '3', '--seconds', '20'], ['sift', 'aa', '--most', '4'], ['roam', 'aa', '--most', '3'], ['trace', 'aa', 'Note', '--on', '/orders/6', '--seconds', '20']];
const LOSSES = {
  'the folder of the run is moved': (run) => renameSync(run, `${run}-elsewhere`),
  'run.json is taken away': (run) => rmSync(join(run, 'run.json')),
  'run.json is written anew without its places, and the project keeps nothing of them': lost,
  'run.json is a list': (run) => say(run, '[]'),
};
for (const [name, lose] of Object.entries(LOSSES)) test(`somebody is in at a real place of this computer, and ${name}: no command reaches the place, and they can be closed`, async () => {
  const run = runOf({ [B]: { is: 'real' } });
  assert.match(await enter('aa', run, '/orders/5'), /a real place/);
  await ok('job', 'aa', 'one');
  lose(run);
  const said = [];
  for (const command of ALL) {
    const { code, out, came: got } = await reached(() => person(...command));
    said.push([command[0], code, got.length, /close aa, and open again|run\.json does not hold what was said/.test(out) || out]);
  }
  assert.deepEqual(said, ALL.map(([name]) => [name, 1, 0, true]));
  // they leave, and write nothing into a folder that is no run any more
  const there = existsSync(join(run, 'run.json')), left = await ok('close', 'aa');
  assert.match(left, /closed: aa/);
  assert.equal(/could not be written down/.test(left), !there, left);
  if (/moved/.test(name)) assert.deepEqual(existsSync(run) ? readdirSync(run, { recursive: true }) : [], []);
});

test('a place became real while somebody was in, and is said to be for trying again: their browser stays closed, and that is said', async () => {
  const run = runOf({});
  await enter('fa', run, '/orders/7');
  await ok('job', 'fa', 'one');
  say(run, { [B]: { is: 'real' } });
  await pause(700);
  say(run, { [B]: { is: 'trial', says: 'the owner' } });
  await pause(700);
  const { out, came: got } = await reached(() => person('press', 'fa', 'Close order'));
  assert.match(out, /close fa, and open again/);
  assert.deepEqual(got, []);
  await ok('close', 'fa');
  await enter('fa', run, '/orders/7');
  await ok('press', 'fa', 'Close order');
  assert.equal(orders.get('7').state, 'closed');
});

test('the word stood in run.json alone, and is lost while somebody is in: whoever comes in after that only looks, and nothing that is done by itself reaches the place', async () => {
  const run = runOf({ [B]: { is: 'real', says: 'it reads the real base' } });
  await enter('aa', run, '/orders/5');
  await ok('job', 'aa', 'one');
  say(run, '{}');
  // for whoever is in it stays the real place that it was
  const pressed = await reached(() => person('press', 'aa', 'Close order'));
  assert.match(pressed.out, /held by this check, because real people use this place/);
  assert.deepEqual(pressed.came.filter((line) => !line.startsWith('GET ')), []);
  const { came: read, out } = await reached(() => person('open', 'bb', '--run', run, '--address', `${B}/orders/5`, '--device', 'computer'));
  assert.match(out, /a real place/);
  assert.match(out, /it reads the real base/);
  assert.deepEqual(read.filter((line) => !line.startsWith('GET ')), []);
  for (const command of [['probe', 'bb', '--send', 'Save note', '--most', '3', '--seconds', '20'], ['drive', 'bb', '--on', '/orders/6', '--most', '3', '--seconds', '20']]) {
    const { code, out: said, came: got } = await reached(() => person(...command));
    assert.deepEqual([code, got, /for trying alone/.test(said) || said], [1, [], true]);
  }
});

test('two are in at a real place, the word is lost, and they are told to meet: nothing reaches the place', async () => {
  const run = runOf({ [B]: { is: 'real' } });
  await enter('ba', run, '/orders');
  await enter('bb', run, '/orders');
  lost(run);
  const { code, out, came: got } = await reached(() => person('meet', 'ba', '--with', 'bb', '--on', '/orders/7', '--most', '2', '--seconds', '20'));
  assert.deepEqual([code !== 0, got], [true, []], out);
  assert.match(out, /close ba, and open again/);
  for (const who of ['ba', 'bb']) await ok('close', who);
});

test('a page at a real place asks and sends by itself, and the word is lost: from that moment nothing passes', async () => {
  const run = runOf({ [B]: { is: 'real' } });
  await enter('ca', run, '/beats');
  await pause(800);
  assert.ok(came.filter((c) => c === 'GET /ask').length > 1, 'what only reads goes out');
  assert.equal(came.includes('POST /orders/9/close'), false);
  lost(run);
  await pause(700);
  const { came: got } = await reached(() => pause(1500));
  assert.deepEqual(got, []);
  await ok('close', 'ca');
});

test('it is said openly that the place is for trying: one sentence asks to come in anew, and then everything works', async () => {
  const run = runOf({ [B]: { is: 'real' } });
  await enter('da', run, '/orders/8');
  await ok('job', 'da', 'one');
  writeFileSync(join(run, 'audit.json'), '{}');
  const said = await call('audit', ['place', B, '--is', 'trial', '--says', 'the owner', '--run', run]);
  assert.match(said.out, /close, and open again/);
  const first = await reached(() => person('press', 'da', 'Close order'));
  assert.match(first.out, /is a place for trying now.*close da, and open again/);
  assert.deepEqual(first.came, []);
  await ok('close', 'da');
  await enter('da', run, '/orders/8');
  await ok('press', 'da', 'Close order');
  assert.equal(orders.get('8').state, 'closed');
  await ok('close', 'da');
});

test('a folder that is no run is not opened: nothing was ever said there', async () => {
  const run = join(base, 'home of a wrong name', 'runs', 'onee');
  mkdirSync(run, { recursive: true });
  for (const folder of [run, `${run}-that-is-not-there`]) {
    const { code, out, came: got } = await reached(() => person('open', 'ea', '--run', folder, '--address', `${B}/orders/6`, '--device', 'computer'));
    assert.deepEqual([code !== 0, got], [true, []], out);
    assert.match(out, /holds no run\.json/);
    assert.equal(existsSync(join(folder, 'people')), false);
  }
});

/** A project of its own with the tool of the audits: `start` opens a run and gives what it said. */
function project() {
  const at = join(base, `project ${runs += 1}`);
  mkdirSync(at);
  const T = async (...args) => { const said = await call('audit', args, at); assert.equal(said.code, 0, said.out); return said.out; };
  const start = async () => { const out = await T('start', '--mode', 'full', '--language', 'en'); return { out, run: /^run: (.+)$/m.exec(out)[1] }; };
  return { T, start };
}

test('said to be real in one run: whoever comes in at the next one only looks, is told so, and nothing that is done by itself reaches the place', async () => {
  const { T, start } = project(), first = await start();
  await T('place', B, '--is', 'real', '--says', 'it reads the real base');
  const { run } = await start();
  const came1 = await enter('ga', run, '/orders/5');
  assert.match(came1, /a real place: .*looking only/);
  assert.ok(came1.includes(`said in the run ${first.run.split(/[\\/]/).pop()}: "it reads the real base"`), came1);
  await ok('job', 'ga', 'one');
  for (const command of [['drive', 'ga', '--on', '/orders/6', '--seconds', '20'], ['probe', 'ga', '--send', 'Save note', '--seconds', '20'], ['sift', 'ga'], ['roam', 'ga', '--most', '3']]) {
    const { code, out, came: got } = await reached(() => person(...command));
    assert.deepEqual([command[0], code, got], [command[0], 1, []], out);
    assert.match(out, /real/);
  }
  const pressed = await reached(() => person('press', 'ga', 'Close order'));
  assert.match(pressed.out, /held by this check, because real people use this place/);
  assert.deepEqual(pressed.came.filter((c) => c.startsWith('POST')), []);
  assert.equal(JSON.parse(readFileSync(join(run, 'run.json'), 'utf8')).places[B].is, 'real', 'the run knows on what place it was');
  await ok('close', 'ga');
  // taken back by an open word, everything works there again
  await T('place', B, '--is', 'trial', '--says', 'the copy has a base of its own', '--run', run);
  await enter('ga', run, '/orders/5');
  assert.match(await ok('drive', 'ga', '--on', '/orders/6', '--most', '2', '--seconds', '20'), /^drive 1 of ga/);
});

test('somebody of another run is in at the same address, and it is said to be real in this one: nothing reaches it from there either', async () => {
  const { T, start } = project(), one = await start(), two = await start();
  await enter('ha', one.run, '/beats');
  await pause(600);
  await T('place', B, '--is', 'real', '--run', two.run);
  await pause(700);
  assert.deepEqual((await reached(() => pause(1200))).came, []);
  const { code, out, came: got } = await reached(() => person('drive', 'ha', '--on', '/orders/6', '--seconds', '20'));
  assert.deepEqual([code, got], [1, []]);
  assert.match(out, /^real people use this place, and drive/);
});

test('somebody sleeps, and their place is said to be real meanwhile: what works in a place for trying alone is refused before they are woken, and nothing is read', async () => {
  const run = runOf({}), other = runOf({}), file = join(base, 'home', 'members', `${placeOf('ia', run)}.json`), long = new Date(Date.now() - 11 * 60_000);
  await enter('ia', run, '/orders/6');
  utimesSync(file, long, long);
  // one seat alone on this computer: whoever comes in next puts them to sleep
  const next = await call('person', ['open', 'ib', '--run', other, '--address', `${B}/orders`, '--device', 'computer'], base, { UX_AUDIT_BROWSERS: '1' });
  assert.equal(next.code, 0, next.out);
  await ok('close', 'ib');
  assert.match(await ok('list'), /^ia {2}asleep/m);
  say(run, { [B]: { is: 'real' } });
  for (const command of [['drive', 'ia', '--on', '/orders/6', '--seconds', '20'], ['probe', 'ia', '--send', 'Save note', '--seconds', '20'], ['sift', 'ia'], ['roam', 'ia', '--most', '3'], ['meet', 'ia', '--with', 'ib', '--on', '/orders/6', '--seconds', '20']]) {
    const { code, out, came: got } = await reached(() => person(...command));
    assert.deepEqual([command[0], code, got], [command[0], 1, []], out);
    assert.match(out, /real/);
  }
  assert.match(await ok('list'), /^ia {2}asleep/m);
  // what a person does by hand wakes them, and there they only look
  assert.match(await ok('look', 'ia'), /ia was asleep/);
  assert.match((await person('drive', 'ia', '--on', '/orders/6', '--seconds', '20')).out, /^real people use this place, and drive/);
});
