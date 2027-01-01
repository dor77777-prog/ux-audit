// What the browser tests of the hands share: pages served here, a run and a home of their own, and the command of the person.
import assert from 'node:assert/strict';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PERSON = fileURLToPath(new URL('../skills/ux-audit/scripts/person.mjs', import.meta.url));

export const page = (body, attrs = '') => `<!doctype html><html ${attrs}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Trial page</title><style>body{font:18px sans-serif;margin:16px}button,a,input{font:inherit;min-height:44px}</style></head><body>${body}</body></html>`;

/** `serve(url, request, response)` answers; the rest is a run of its own, taken away at the end. */
export function kit(serve) {
  const base = mkdtempSync(join(tmpdir(), 'ux hands בדיקה '));
  const run = join(base, 'run');
  const env = { ...process.env, UX_AUDIT_PERSON_HOME: join(base, 'home') };
  const server = http.createServer((q, r) => serve(new URL(q.url, 'http://x'), q, r));
  const person = (...args) => new Promise((done) => {
    execFile(process.execPath, [PERSON, ...args], { env, cwd: base, timeout: 70_000 }, (error, stdout, stderr) => done({ code: error ? error.code ?? 1 : 0, out: `${stdout}${stderr}` }));
  });
  const ok = async (...args) => {
    const said = await person(...args);
    assert.equal(said.code, 0, `${args.join(' ')}\n${said.out}`);
    return said.out;
  };
  const it = {
    base, run, person, ok,
    address: '',
    async start() {
      mkdirSync(run, { recursive: true });
      /* a run of the tool holds one from its first moment, and the hands come in to no folder without it */
      writeFileSync(join(run, 'run.json'), '{}');
      await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
      it.address = `http://127.0.0.1:${server.address().port}`;
    },
    async stop() {
      await person('close', '--all');
      server.closeAllConnections();
      server.close();
      rmSync(base, { recursive: true, force: true });
    },
    /** Comes in on a page, with a job that is open. Whoever was in under this name leaves first. */
    async enter(member, path, device = 'phone', ...more) {
      await person('end', member, 'done', 'next');
      await person('close', '--all');
      await ok('open', member, '--run', run, '--address', `${it.address}${path}`, '--device', device, ...more);
      /* a job left open in an earlier test, by one whom `close --all` took out, is ended now that they are in again */
      await person('end', member, 'done', 'next');
      await ok('job', member, 'one');
    },
    record: (member) => JSON.parse(readFileSync(join(run, 'people', member, 'record.json'), 'utf8')),
  };
  return it;
}
