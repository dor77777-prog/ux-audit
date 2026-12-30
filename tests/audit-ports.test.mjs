// Ports for the test place: two runs on one computer must never send to each other's server.
import assert from 'node:assert/strict';
import net from 'node:net';
import test from 'node:test';
import { bench } from './audit-bench.mjs';
import { isFree } from '../skills/ux-audit/scripts/lib/ports.mjs';

/** Somebody who listens on one of the two ways to this computer alone. */
const listens = (t, host) => new Promise((done) => {
  const server = net.createServer((s) => s.end());
  t.after(() => server.close());
  server.once('error', () => done(null));
  server.listen(0, host, () => done(server.address().port));
});

test('a port on which somebody listens is not free, by whichever way they listen', async (t) => {
  for (const host of ['127.0.0.1', '::1', '0.0.0.0']) {
    const port = await listens(t, host);
    if (port === null) continue; // a computer without the second way
    assert.equal(await isFree(port), false, host);
  }
});

test('the tool gives as many as were asked for, each another one, and free', async (t) => {
  const b = bench(t), said = b.tool('ports', 4), ports = said.split(/\r?\n/)[0].trim().split(' ').map(Number);
  assert.equal(new Set(ports).size, 4);
  for (const port of ports) assert.ok(port >= 21000 && port < 32000 && await isFree(port), String(port));
  assert.match(b.tool('ports'), /^\d+ \d+ \d+\r?\n/);
  assert.match(said, /your own server/);
  assert.match(b.refused('ports', 'many'), /ports: how many/);
  assert.notEqual(b.tool('ports', 4), said, 'two runs that ask together are not sent to one place');
});
