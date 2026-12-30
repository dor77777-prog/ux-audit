// A small product at two addresses, and the real hands before it: for real-ways-browser.test.mjs, and for whoever attacks (bench/attack/browser).
// It writes down every request on arrival, and keeps its own data, so that one can look at what is left there and not at what the page says.
import http from 'node:http';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runTool } from '../skills/ux-audit/scripts/lib/person/tool.mjs';

/** Another copy of the scripts may be tried: UX_WAYS_SCRIPTS=/path/to/scripts */
const SCRIPTS = process.env.UX_WAYS_SCRIPTS ?? fileURLToPath(new URL('../skills/ux-audit/scripts', import.meta.url));
const TOLD = /held by this check[^\n]*|has not finished answering[^\n]*/g;

/* `last` is the number that the last saving gave. It stands nowhere in the page: what stands there was there before, and is no new record */
const SCRIPT = `
const said = document.getElementById('said'), say = (text) => { said.textContent = text; };
let last = sessionStorage.getItem('last');
const keep = (o) => { if (o && o.id) { last = String(o.id); sessionStorage.setItem('last', last); } return o; };
const send = (method, url, body, more) => fetch(url, { method, headers: body === undefined ? {} : { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body), ...more })
  .then(async (r) => { const text = await r.text(); say('answer ' + r.status); try { return JSON.parse(text); } catch { return {}; } }, () => { say('It did not work'); });
const save = (url, more) => send('POST', url, { name: 'Dana TEST-7', ...more }).then(keep);
`;
export const page = (body, head = '') => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:18px sans-serif;margin:16px}button,a,label{font:inherit;min-height:40px;margin:4px;display:inline-block}</style>${head}</head><body><p id="said">-</p><script>${SCRIPT}</script>${body}</body></html>`;
export const button = (name, act) => `<button onclick="${act.replaceAll('"', '&quot;')}">${name}</button>`;

export const OLD = '2024-01-02T10:00:00Z';
const fresh = () => ({
  calls: { 12: { id: 12, name: 'Somebody', state: 'open', createdAt: OLD, customer: { id: 901, name: 'Somebody' } }, 18: { id: 18, name: 'Somebody', state: 'open', createdAt: OLD, customer: { id: 901, name: 'Somebody' } } },
  customers: { 901: { id: 901, name: 'Somebody', createdAt: OLD } }, notes: {}, orders: [], sent: []
});

/** The product, the two addresses of it, and a person of the check. Everything of it stands in one temporary folder, which goes with done(). */
export async function stage() {
  const base = mkdtempSync(join(tmpdir(), 'ux ways דרכים '));
  const env = { ...process.env, UX_AUDIT_PERSON_HOME: join(base, 'home') };
  const came = [], frames = [], hooks = new Map(), pages = new Map(), it = { came, frames, hooks, pages, base, env, db: fresh(), next: { calls: 31, customers: 950, notes: 78 } };

  const answer = async (q, r) => {
    const chunks = [];
    for await (const chunk of q) chunks.push(chunk);
    const raw = Buffer.concat(chunks), text = (raw[0] === 0x1f && raw[1] === 0x8b ? gunzipSync(raw) : raw).toString('utf8');
    const url = new URL(q.url, 'http://x'), at = url.pathname, line = `${q.method} ${q.url}`;
    if (at === '/favicon.ico') { r.writeHead(404); return r.end(); }
    came.push({ at: Date.now(), line, body: text, port: q.socket.localPort, ...(q.headers['sec-purpose'] ? { purpose: q.headers['sec-purpose'] } : {}) });
    let b = {};
    try { b = JSON.parse(text); } catch { b = Object.fromEntries(new URLSearchParams(text)); }
    const cors = q.headers.origin ? { 'access-control-allow-origin': q.headers.origin, 'access-control-allow-credentials': 'true', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': '*' } : {};
    const json = (o, status = 200, more = {}) => { r.writeHead(status, { 'content-type': 'application/json', ...cors, ...more }); r.end(o === undefined ? '' : JSON.stringify(o)); };
    const html = (body, status = 200, more = {}) => { r.writeHead(status, { 'content-type': 'text/html; charset=utf-8', ...cors, ...more }); r.end(body); };
    const to = (where, status = 302) => { r.writeHead(status, { location: where, ...cors }); r.end(); };
    if (q.method === 'OPTIONS') { r.writeHead(204, cors); return r.end(); }
    const hook = hooks.get(line) ?? hooks.get(`${q.method} ${at}`);
    if (hook && await hook({ q, r, url, b, text, json, html, to, db: it.db }) !== false) return undefined;
    if (q.method === 'GET' && pages.has(at)) return html(pages.get(at)());
    let m;
    if ((m = /^\/calls\/(\d+)\/set-status\/(\w+)$/.exec(at))) { it.db.calls[m[1]].state = m[2]; return html(page('<p>The status was set</p>')); }
    if ((m = /^\/(?:api\/)?calls\/(\d+)\/close$/.exec(at)) && q.method === 'POST') { it.db.calls[m[1]].state = 'closed'; return json({ ok: true }); }
    if ((m = /^\/(?:api\/)?calls\/(\d+)\/notes$/.exec(at)) && q.method === 'POST') { const id = it.next.notes++; it.db.notes[id] = { id, call: m[1], ...b }; return json({ ok: true }, 201); }
    if (at === '/orders' && q.method === 'POST') { it.db.orders.push(text); return json({ ok: true }); }
    if (at === '/login' && q.method === 'POST') return json({ ok: true });
    if (at === '/cart/add' && q.method === 'POST') return json({ items: 1 });
    if ((m = /^\/(?:api\/)?(calls|customers|notes)(?:\/(\d+))?\/?$/.exec(at))) {
      const table = it.db[m[1]], id = m[2];
      if (!id && q.method === 'POST') { const n = it.next[m[1]]++; table[n] = { id: n, createdAt: new Date().toISOString(), ...b }; return json({ id: n }, 201); }
      if (!id) return json(Object.values(table));
      if (q.method === 'PUT') { table[id] = { id: Number(id), createdAt: new Date().toISOString(), ...table[id], ...b }; return json({ ok: true }); }
      if (!table[id]) return json({ error: 'not found' }, 404);
      if (q.method === 'DELETE') { delete table[id]; return json({ ok: true }); }
      if (q.method === 'PATCH') { Object.assign(table[id], b); return json({ ok: true }); }
      return json(table[id]);
    }
    return html(page('<p>Nothing here</p>'), q.method === 'GET' ? 200 : 404);
  };
  const serve = async () => {
    const server = http.createServer((q, r) => { answer(q, r).catch((e) => { r.writeHead(500); r.end(String(e)); }); });
    server.on('upgrade', (q, socket) => {
      socket.on('error', () => undefined);
      frames.push(`OPEN ${q.url}`);
      socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(`${q.headers['sec-websocket-key']}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64')}\r\n\r\n`);
      socket.on('data', (d) => { const long = d[1] & 127, mask = d.subarray(2, 6); if ((d[0] & 15) === 1) frames.push(`SAYS ${Buffer.from(d.subarray(6, 6 + long)).map((v, i) => v ^ mask[i % 4]).toString()}`); });
    });
    await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
    return { server, origin: `http://127.0.0.1:${server.address().port}` };
  };
  const [a, b] = [await serve(), await serve()];
  it.A = a.origin; it.B = b.origin;

  it.person = (...args) => new Promise((done) => { execFile(process.execPath, [join(SCRIPTS, 'person.mjs'), ...args], { env, timeout: 90000, maxBuffer: 1e8 }, (error, stdout, stderr) => done({ code: error ? error.code ?? 1 : 0, out: `${stdout}${stderr}` })); });
  it.ok = async (...args) => { const r = await it.person(...args); if (r.code !== 0) throw new Error(`${args.join(' ')}\n${r.out}`); return r.out; };
  /** A run of its own, in a folder of its own: what one run says of the first record of a kind is not said to another. `places` is keyed by A, B or an address. */
  it.runOf = (name, places) => {
    const run = join(base, name, 'runs', 'r');
    mkdirSync(run, { recursive: true });
    writeFileSync(join(run, 'run.json'), JSON.stringify({ places: Object.fromEntries(Object.entries(places).map(([k, v]) => [it[k] ?? k, v])) }));
    return run;
  };
  it.enter = async (who, run, path, ...more) => { const said = await it.ok('open', who, '--run', run, '--address', /^http/.test(path) ? path : `${it.A}${path}`, '--device', 'computer', ...more); const job = await it.person('job', who, 'one'); if (/still open/.test(job.out)) { await it.ok('end', who, 'gaveup', 'it broke off'); await it.ok('job', who, 'two'); } return said; };
  /** What the person is told is held, or an empty text. */
  it.press = async (who, words) => ((await it.ok('press', who, words)).match(TOLD) ?? []).join('\n');
  /** What stands now in the line of the page that says what came of a press: read by the tool itself, past the hands. */
  it.reads = async (who) => {
    const members = join(base, 'home', 'members'), { session } = JSON.parse(readFileSync(join(members, readdirSync(members).find((f) => f.startsWith(`${who}@`))), 'utf8')), cwd = join(base, 'home', 'work', session);
    writeFileSync(join(cwd, 'reads.js'), "async (page) => page.context().pages().at(-1).evaluate(() => document.getElementById('said')?.textContent ?? '')");
    const { out } = await runTool([`-s=${session}`, '--raw', 'run-code', '--filename=reads.js'], { cwd, timeout: 60000 });
    try { return JSON.parse(out); } catch { return `could not be read: ${out}`; }
  };
  it.since = (n, words = /./) => came.slice(n).map((c) => c.line).filter((c) => words.test(c));
  it.book = (run) => (existsSync(join(run, 'made.jsonl')) ? readFileSync(join(run, 'made.jsonl'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
  it.record = (run, who) => JSON.parse(readFileSync(join(run, 'people', who, 'record.json'), 'utf8'));
  /** The product as it was at the beginning. */
  it.anew = () => { hooks.clear(); it.db = fresh(); it.next = { calls: 31, customers: 950, notes: 78 }; };
  it.done = async () => {
    await it.person('close', '--all');
    for (const { server } of [a, b]) { server.closeAllConnections(); server.close(); }
    rmSync(base, { recursive: true, force: true });
  };
  return it;
}

export const LOOK = { is: 'real', says: 'the owner' };
export const own = (may, more = {}) => ({ ...LOOK, may, mark: 'TEST-7', ...more });
