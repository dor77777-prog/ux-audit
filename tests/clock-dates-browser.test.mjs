// The dates that the hands invent by themselves (drive, meet) are days of the copy: after a move of the clock they go by it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { kit, page } from './hands-kit.mjs';
import { moveClock } from '../skills/ux-audit/scripts/lib/clock/command.mjs';

const DAY = 86_400_000;
const got = [];
/* a record with a date that is kept, and a button after which a window asks for one */
const RECORD = (path) => page(`<h1>Order ${path.slice(3)}</h1>
<form method="post" action="${path}"><label>Due <input type="date" name="due"></label> <button>Save</button></form>
<form id="p" method="post" action="${path}"><button>Postpone</button></form>
<dialog id="d"><label>New day <input type="date" id="day"></label> <button type="button" id="yes">Confirm</button></dialog>
<script>document.getElementById('p').addEventListener('submit', (e) => { e.preventDefault(); document.getElementById('d').showModal(); });
document.getElementById('yes').addEventListener('click', async () => { await fetch('${path}', { method: 'POST', body: new URLSearchParams({ postponed: document.getElementById('day').value }) }); location.reload(); });</script>`);
const k = kit((url, request, response) => {
  if (request.method === 'POST') {
    let body = '';
    request.on('data', (d) => { body += d; }).on('end', () => {
      for (const [name, value] of new URLSearchParams(body)) if (value) got.push({ name, value });
      response.writeHead(303, { location: url.pathname }); response.end();
    });
    return;
  }
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  response.end(RECORD(url.pathname));
});
test.before(() => k.start());
test.after(() => k.stop());

/** How many days from the real today the invented days stand. A step of a field is a few days, and of meet a few weeks. */
const off = (name) => got.filter((g) => g.name === name).map((g) => Math.round((Date.parse(g.value) - Date.now()) / DAY));
const all = async (...args) => { let out = await k.ok(...args); for (let n = 0; /--more/.test(out) && n < 8; n += 1) out = await k.ok(...args.slice(0, args[0] === 'meet' ? 2 : 2), '--more', /(?:drive|meet) (\d+) of/.exec(out)?.[1] ?? '1'); return out; };

test('drive: the days that it types are days of the copy', async () => {
  await k.enter('kim', '/r/1', 'computer');
  moveClock(k.run, '+400d');
  got.length = 0;
  await all('drive', 'kim', '--only', 'Due, Save');
  const days = off('due');
  assert.ok(days.length && days.every((d) => d > 300 && d < 500), JSON.stringify(got));
});

test('meet: the day that it puts into a field, and the one that it gives a window which asks, are days of the copy', async () => {
  await k.ok('close', '--all');
  rmSync(join(k.run, 'clock.json'), { force: true });
  for (const member of ['ann', 'ben']) await k.ok('open', member, '--run', k.run, '--address', `${k.address}/r/1`, '--device', 'computer');
  moveClock(k.run, '+400d');
  got.length = 0;
  await all('meet', 'ann', '--with', 'ben', '--on', '/r/1, /r/2');
  for (const name of ['due', 'postponed']) {
    const days = off(name);
    assert.ok(days.length && days.every((d) => d > 300 && d < 600), `${name}: ${JSON.stringify(got)}`);
  }
});
