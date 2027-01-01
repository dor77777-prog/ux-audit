// The door of one browser: every request of it, a redirect too, goes through here, and only the origins it was given pass.
// A process of its own that lives as long as the member is in. It is told by one word of JSON: { file, log, origins }, and for a person of a run also
// { run, member, session, eyes, window, open }. `open`: the origins that were for trying when the member came in, so that nothing is held there. When the places do not
// stand any more as they did then (movedFrom in ../real.mjs), nothing passes here, and lines that stand open are cut: a page may be sending by itself, and the
// member comes in anew.
// Beside the door lies the book of the run (keeper.mjs): the tool, and nobody else, writes and reads there, under an address that no page can know.
import { randomBytes } from 'node:crypto';
import http from 'node:http';
import net from 'node:net';
import { appendFileSync, existsSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { movedFrom } from '../real.mjs';
import { wordFile } from '../word.mjs';
import { keep } from './keeper.mjs';
import { alive, closedFile, isGoneBy, kill, leftBehind, placeOf, readJson, withLock } from './store.mjs';
import { runTool } from './tool.mjs';

const who = JSON.parse(process.argv[2]), { file: sessionFile, log, origins } = who, key = `/${randomBytes(24).toString('hex')}`, written = new Set();
const allowed = new Set(origins);
const hostports = new Set(origins.map((o) => { const u = new URL(o); return `${u.hostname}:${u.port || (u.protocol === 'https:' ? 443 : 80)}`; }));
const held = (url, navigation) => appendFileSync(log, `${JSON.stringify({ at: Date.now(), url, navigation })}\n`, { mode: 0o600 });

let said = null, over = false, real = false;
const passing = new Set();
/* the files are read again only when they were written anew. While they cannot be read nothing passes. A place that became real stays closed here for good, and the hands
   are told so */
const stampOf = (file) => { const at = statSync(file, { throwIfNoEntry: false }); return at ? `${at.mtimeMs} ${at.size} ${at.ino}` : 'none'; };
function isOver() {
  if (real || !who.run) return real;
  try {
    const now = [join(who.run, 'run.json'), wordFile(who.run)].map((file) => file && stampOf(file)).join();
    if (now === said) return over;
    const moved = movedFrom(who);
    over = !!moved;
    real = moved?.how === 'real';
    if (real) writeFileSync(closedFile(who.session), '');
    said = now;
  } catch { over = true; said = null; }
  if (over) for (const line of passing) line.destroy();
  return over;
}

/* one after the other: a line is written, and only then the next one is read */
let turn = Promise.resolve();
async function book(req, res) {
  const parts = [];
  for await (const part of req) parts.push(part);
  const said = JSON.parse(Buffer.concat(parts).toString('utf8'));
  turn = turn.catch(() => undefined).then(() => keep(who, said, written));
  const stands = await turn;
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(JSON.stringify(stands));
}

const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === key) return void book(req, res).catch(() => { if (!res.headersSent) res.writeHead(500); res.end(); });
  let url;
  try { url = new URL(req.url); } catch { res.writeHead(400); return res.end(); }
  if (!allowed.has(url.origin)) {
    const navigation = req.headers['sec-fetch-mode'] === 'navigate';
    held(url.href, navigation);
    /* "no content" leaves the person on the page they were on */
    res.writeHead(navigation ? 204 : 403);
    return res.end();
  }
  if (isOver()) { res.writeHead(503); return res.end(); }
  const up = http.request({ hostname: url.hostname.replace(/^\[|\]$/g, ''), port: url.port || 80, path: url.pathname + url.search, method: req.method, headers: req.headers, autoSelectFamily: true }, (answer) => {
    res.writeHead(answer.statusCode, answer.headers);
    answer.pipe(res);
  });
  passing.add(up);
  up.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end(); });
  res.on('close', () => { passing.delete(up); up.destroy(); });
  req.pipe(up);
});

/* https and web sockets come as a tunnel: only to a host and port that belong */
server.on('connect', (req, socket, head) => {
  socket.on('error', () => undefined);
  if (!hostports.has(req.url.replace(/^\[([^\]]+)\]/, '[$1]'))) {
    held(`https://${req.url}/`, false);
    return socket.end('HTTP/1.1 403 Forbidden\r\n\r\n');
  }
  if (isOver()) return socket.end('HTTP/1.1 503 Service Unavailable\r\n\r\n');
  const at = req.url.lastIndexOf(':');
  const up = net.connect({ host: req.url.slice(0, at).replace(/^\[|\]$/g, ''), port: Number(req.url.slice(at + 1)), autoSelectFamily: true }, () => {
    socket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
    if (head.length) up.write(head);
    up.pipe(socket).pipe(up);
  });
  passing.add(socket);
  up.on('error', () => socket.destroy());
  socket.on('close', () => { passing.delete(socket); up.destroy(); });
});

server.listen(0, '127.0.0.1', () => process.send?.({ port: server.address().port, key }, () => process.disconnect()));
if (who.run) setInterval(isOver, 300);
/* nobody is in any more: the door goes too */
setInterval(() => { if (!existsSync(sessionFile)) process.exit(0); }, 2000);

/* whoever did not move for two hours is forgotten: their browser goes, and the door with it, so that a check that broke off leaves nothing on the computer */
async function leave() {
  const state = readJson(sessionFile);
  if (!state?.session || state.opening || !leftBehind(state)) return;
  await withLock(`member-${placeOf(state.member, state.run)}`, async () => {
    if (!leftBehind(state)) return;
    const work = dirname(log);
    await runTool([`-s=${state.session}`, 'close'], { cwd: work, timeout: 10_000 });
    if (!isGoneBy(state) && alive(state.browserPid)) kill(state.browserPid);
    rmSync(sessionFile, { force: true });
    try { rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); } catch { /* the next command takes it */ }
    process.exit(0);
  }, () => 0);
}
if (who.member) setInterval(() => leave().catch(() => undefined), 60_000);
