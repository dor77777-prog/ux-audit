// The browser of a member goes by the clock of the run from its next page on, also in a tab that it opens; the hands keep the real time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { kit, page } from './hands-kit.mjs';
import { moveClock } from '../skills/ux-audit/scripts/lib/clock/command.mjs';
import { clockFile, clockOf } from '../skills/ux-audit/scripts/lib/clock/record.mjs';

const DAY = 86_400_000;
const seen = [];
const SAYS = `<p>clock</p><a href="/other" target="_blank">other</a><script>new Image().src = '/clock.png?page=' + encodeURIComponent(location.pathname) + '&a=' + Date.now() + '&b=' + new Date().getTime()</script>`;
const k = kit((url, request, response) => {
  if (url.pathname === '/clock.png') seen.push({ on: url.searchParams.get('page'), now: Number(url.searchParams.get('a')), made: Number(url.searchParams.get('b')) });
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  response.end(url.pathname === '/clock.png' ? '' : page(SAYS));
});
test.before(() => k.start());
test.after(() => k.stop());

/** What the last page at this path said of today, in days from the real one. */
async function days(on) {
  for (let turn = 0; turn < 100 && !seen.some((s) => s.on === on); turn += 1) await new Promise((done) => setTimeout(done, 100));
  const said = seen.findLast((s) => s.on === on);
  assert.ok(said, `no word from ${on}`);
  seen.length = 0;
  assert.ok(Math.abs(said.now - said.made) < 5000);
  return Math.round((said.now - Date.now()) / DAY) + 0;
}

test('a move reaches the next page and a new tab, a further move takes its place, and now takes it away; the record keeps the real time', async () => {
  await k.enter('ben', '/');
  assert.equal(await days('/'), 0);
  moveClock(k.run, '+14d');
  await k.ok('reload', 'ben');
  assert.equal(await days('/'), 14);
  await k.ok('press', 'ben', 'other');
  assert.equal(await days('/other'), 14);
  moveClock(k.run, '+7d');
  await k.ok('reload', 'ben');
  assert.equal(await days('/other'), 21, 'the moves do not add up a second time');
  moveClock(k.run, 'now');
  await k.ok('reload', 'ben');
  assert.equal(await days('/other'), 0);
  const last = k.record('ben').jobs.at(-1).entries.at(-1);
  assert.ok(Math.abs(Date.parse(last.at) - Date.now()) < 120_000);
});

test('one who comes in after the move sees it from the first page', async () => {
  moveClock(k.run, '+2d');
  seen.length = 0;
  await k.enter('dana', '/');
  assert.equal(await days('/'), 2);
});

test('a copy with a clock of its own: whoever works there goes by it, also when the clock of the run stands elsewhere', async () => {
  await k.ok('close', '--all');
  moveClock(k.run, 'now');
  moveClock(k.run, '+9d', { copy: k.address });
  seen.length = 0;
  await k.enter('noa', '/');
  assert.equal(await days('/'), 9);
  moveClock(k.run, '+1d', { copy: k.address });
  await k.ok('reload', 'noa');
  assert.equal(await days('/'), 10);
  assert.equal(clockOf(k.run).shift, 0);
  rmSync(clockFile(k.run, k.address));
});

test('at a place that real people use the browser keeps the real time, whatever the file of the run says', async () => {
  await k.ok('close', '--all');
  writeFileSync(join(k.run, 'run.json'), JSON.stringify({ places: { [k.address]: { is: 'real' } } }));
  writeFileSync(join(k.run, 'clock.json'), JSON.stringify({ shift: 30 * DAY, moves: [{}] }));
  seen.length = 0;
  assert.throws(() => moveClock(k.run, '+1d'), /real people use this place/);
  await k.ok('open', 'ron', '--run', k.run, '--address', `${k.address}/`, '--device', 'phone');
  assert.equal(await days('/'), 0);
});
