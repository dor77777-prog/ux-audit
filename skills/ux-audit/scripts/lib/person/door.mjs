// The door of one browser: every request of it, a redirect too, goes through here, and only the origins it was given pass.
// A process of its own that lives as long as the member is in: `node door.mjs <member file> <log>`.
import http from 'node:http';
import net from 'node:net';
import { appendFileSync, existsSync } from 'node:fs';

const [, , sessionFile, log, ...origins] = process.argv;
const allowed = new Set(origins);
const hostports = new Set(origins.map((o) => { const u = new URL(o); return `${u.hostname}:${u.port || (u.protocol === 'https:' ? 443 : 80)}`; }));
const held = (url, navigation) => appendFileSync(log, `${JSON.stringify({ at: Date.now(), url, navigation })}\n`, { mode: 0o600 });

const server = http.createServer((req, res) => {
  let url;
  try { url = new URL(req.url); } catch { res.writeHead(400); return res.end(); }
  if (!allowed.has(url.origin)) {
    const navigation = req.headers['sec-fetch-mode'] === 'navigate';
    held(url.href, navigation);
    /* "no content" leaves the person on the page they were on */
    res.writeHead(navigation ? 204 : 403);
    return res.end();
  }
  const up = http.request({ hostname: url.hostname.replace(/^\[|\]$/g, ''), port: url.port || 80, path: url.pathname + url.search, method: req.method, headers: req.headers, autoSelectFamily: true }, (answer) => {
    res.writeHead(answer.statusCode, answer.headers);
    answer.pipe(res);
  });
  up.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end(); });
  res.on('close', () => up.destroy());
  req.pipe(up);
});

/* https and web sockets come as a tunnel: only to a host and port that belong */
server.on('connect', (req, socket, head) => {
  socket.on('error', () => undefined);
  if (!hostports.has(req.url.replace(/^\[([^\]]+)\]/, '[$1]'))) {
    held(`https://${req.url}/`, false);
    return socket.end('HTTP/1.1 403 Forbidden\r\n\r\n');
  }
  const at = req.url.lastIndexOf(':');
  const up = net.connect({ host: req.url.slice(0, at).replace(/^\[|\]$/g, ''), port: Number(req.url.slice(at + 1)), autoSelectFamily: true }, () => {
    socket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
    if (head.length) up.write(head);
    up.pipe(socket).pipe(up);
  });
  up.on('error', () => socket.destroy());
  socket.on('close', () => up.destroy());
});

server.listen(0, '127.0.0.1', () => process.send?.(server.address().port, () => process.disconnect()));
/* nobody is in any more: the door goes too */
setInterval(() => { if (!existsSync(sessionFile)) process.exit(0); }, 2000);
