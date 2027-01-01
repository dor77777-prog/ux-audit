// A system that is updated while a round works in it: what fell in the middle is no fault that is told.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { bench } from './audit-bench.mjs';
import { homeOf, rootOf } from '../skills/ux-audit/scripts/lib/places.mjs';
import { updatesOf } from '../skills/ux-audit/scripts/lib/served.mjs';

const GUARD = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'guard', 'scripts', 'guard.mjs');

/** One list, one field, one button. `comes(n)`: what happens at the n-th saving: `updated` puts another version there, `lost` keeps nothing. */
async function system(t, comes, sees = 'My calls') {
  const calls = [], looks = []; let version = 1, saved = 0;
  const server = http.createServer((q, r) => {
    if (q.url === '/app.js') { looks.push(!q.headers.referer); r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(`const version = ${version}; const send = async (to, body) => { await fetch(to, { method: 'POST', body }); location.href = '/calls'; };`); }
    if (q.method === 'POST') {
      let body = '';
      q.on('data', (d) => { body += d; });
      q.on('end', () => { if (q.url === '/close') { calls.splice(calls.indexOf(body), 1); return r.end('ok'); } const { updated, lost } = comes(saved += 1); if (updated) version += 1; if (!lost) calls.push(body); return r.end('ok'); });
      return undefined;
    }
    r.writeHead(q.url === '/favicon.ico' ? 404 : 200, { 'content-type': 'text/html; charset=utf-8' });
    return r.end(`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><script src="/app.js"></script><h1>My calls</h1><p><label for="t">Title</label> <input id="t"></p><button onclick="send('/open', document.getElementById('t').value)">Open</button><table>${calls.map((c) => `<tr><td>${c}</td><td><button onclick="send('/close', '${c}')">Close</button></td></tr>`).join('')}</table>`);
  });
  await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
  t.after(() => { server.closeAllConnections(); server.close(); });
  const b = bench(t);
  process.env.UX_AUDITS = b.home;
  const home = homeOf(rootOf(b.project));
  delete process.env.UX_AUDITS;
  b.files({ 'rounds/after an update/round.json': {
    address: `http://127.0.0.1:${server.address().port}`, device: 'phone', mark: 'round {n}', people: { dana: { path: '/calls', in: sees } },
    steps: [{ name: 'open a call', by: 'dana', do: [{ into: 'Title', type: '{mark} a leak' }, { press: 'Open' }], see: '{mark} a leak' }], end: [{ name: 'close', by: 'dana', do: [{ press: 'Close', beside: '{mark}' }], gone: '{mark} a leak' }],
  } }, home);
  const round = () => new Promise((done) => { execFile(process.execPath, [GUARD, 'round', '--language', 'en'], { cwd: b.project, env: { ...b.env, UX_AUDIT_PERSON_HOME: path.join(b.root, 'person') }, encoding: 'utf8', timeout: 500_000 }, (error, stdout, stderr) => done({ code: error ? error.code : 0, said: stdout, all: stdout + stderr, last: stdout.trimEnd().split('\n').at(-1) })); });
  return { round, looks: () => looks.filter(Boolean).length, result: (n) => JSON.parse(readFileSync(path.join(home, 'rounds', 'after an update', String(n), 'result.json'), 'utf8')) };
}

test('an update came in the middle of a round: it is played again on what is there now, and only that one counts', async (t) => {
  const { round, result } = await system(t, (n) => (n === 1 ? { updated: true, lost: true } : {})), said = await round();
  assert.equal(said.code, 0, said.all);
  assert.match(said.said, /The system was updated while round 1 worked/);
  assert.match(said.last, /^Passed: 1 of 1 steps, .*, round 2\.$/);
  assert.equal(result(1).updated, true);
  assert.equal(result(2).updated, undefined);
  // the one after it is held to the round that counted
  const next = await round();
  assert.equal(next.code, 0, next.all);
  assert.match(next.said, /As in round 2\./);
});

test('also what went through is played again, for nobody knows which version it met; and when an update comes every time, nothing is claimed', async (t) => {
  const { round, result } = await system(t, (n) => ({ updated: true, lost: n === 2 })), said = await round();
  assert.equal(said.code, 1, said.all);
  assert.match(said.last, /^Not known: the system was updated while the round worked/);
  assert.doesNotMatch(said.said, /broke:|Did not pass/);
  assert.deepEqual([result(1).out, result(2).out], ['passed', 'updated']);
});

test('a round that stopped for another reason asks the product nothing more: it may be the product that asked to wait', async (t) => {
  const { round, looks } = await system(t, () => ({}), 'Words that are not there'), said = await round();
  assert.equal(said.code, 1, said.all);
  assert.match(said.last, /^Not played: dana could not come in/);
  assert.equal(looks(), 2, 'the two looks of the beginning');
});

test('a check notes the version of a real place whenever somebody comes in; a copy on this computer is asked nothing more', async (t) => {
  let version = 1;
  const server = http.createServer((q, r) => { r.writeHead(200, { 'content-type': q.url === '/app.js' ? 'text/javascript' : 'text/html; charset=utf-8' }); r.end(q.url === '/app.js' ? `const version = ${version}` : '<!doctype html><script src="/app.js"></script><h1>Shop</h1>'); });
  await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
  t.after(() => { server.closeAllConnections(); server.close(); });
  const b = bench(t), address = `http://127.0.0.1:${server.address().port}`, env = { ...b.env, UX_AUDIT_PERSON_HOME: path.join(b.root, 'person') }, PERSON = path.join(path.dirname(GUARD), '..', '..', 'ux-audit', 'scripts', 'person.mjs');
  const hands = (...args) => new Promise((done, fell) => { execFile(process.execPath, [PERSON, ...args], { cwd: b.root, env, encoding: 'utf8', timeout: 300_000 }, (error, stdout, stderr) => (error ? fell(new Error(stdout + stderr)) : done(stdout))); });
  const visit = async (run) => { const said = await hands('open', 'dana', '--run', run, '--address', `${address}/`, '--device', 'phone'); await hands('close', '--run', run, 'dana'); return said; };
  // each in a home of its own: what one run says of an address of this computer holds for the others of its home
  const [real, copy] = [{ [address]: { is: 'real' } }, {}].map((places, n) => { const run = path.join(b.root, `home ${n + 1}`, 'runs', 'one'); mkdirSync(run, { recursive: true }); writeFileSync(path.join(run, 'run.json'), JSON.stringify({ places })); return run; }), file = path.join(real, 'served.jsonl');
  await visit(real);
  // the first of them came in an hour ago
  writeFileSync(file, readFileSync(file, 'utf8').replace(/"at":"[^"]+"/, `"at":"${new Date(Date.now() - 3_600_000).toISOString()}"`));
  version = 2;
  assert.doesNotMatch(await visit(real), /updated/, 'whoever plays a person hears nothing of it');
  assert.equal(updatesOf(real).length, 1);
  await visit(copy);
  assert.ok(!existsSync(path.join(copy, 'served.jsonl')));
});
