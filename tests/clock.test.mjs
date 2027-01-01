// `T clock`: a copy that runs here alone, forward alone, nothing at a real place, and no shift left after `stop`. No browser is opened here.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';
import { audit, bench, calendar, scenario } from './audit-bench.mjs';
import { clock } from '../skills/ux-audit/scripts/lib/base.mjs';
import { movedOf } from '../skills/ux-audit/scripts/lib/calendar.mjs';
import { hearWords } from '../skills/ux-audit/scripts/lib/clock/command.mjs';
import { todayOf } from '../skills/ux-audit/scripts/lib/clock/record.mjs';
import { valueFor } from '../skills/ux-audit/scripts/lib/person/meet-plan.mjs';
import { judge } from '../skills/ux-audit/scripts/lib/person/probe.mjs';

const DAY = 86_400_000;
const HERE = 'http://localhost:4101';

function opened(t) {
  const b = bench(t);
  b.env.UX_AUDIT_PERSON_HOME = path.join(b.root, 'person');
  const run = b.start('quick'), file = path.join(run, 'clock.json');
  const shift = () => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).shift : 0);
  return { b, run, file, shift };
}

/** A server of the test's own, started as `clock` says: it answers with its own today. */
async function server(t, b, run, copy) {
  const said = b.tool('clock', ...(copy ? ['--copy', copy] : []), '--run', run), [, file] = /UX_AUDIT_CLOCK='([^']+)'/.exec(said);
  const [, url] = /--import=(file:\S+?)["' ]/.exec(said);
  const child = spawn(process.execPath, ['-e', 'const s = require("node:http").createServer((q, r) => r.end(String(Date.now()))); s.listen(0, "127.0.0.1", () => console.log(s.address().port))'],
    { env: { ...process.env, UX_AUDIT_CLOCK: file, NODE_OPTIONS: `--import=${url}` }, stdio: ['ignore', 'pipe', 'inherit'] });
  t.after(() => child.kill('SIGKILL'));
  const [port] = await once(child.stdout, 'data');
  const today = () => new Promise((done, failed) => { http.get(`http://127.0.0.1:${String(port).trim()}`, (r) => { let text = ''; r.on('data', (d) => { text += d; }).on('end', () => done(Number(text))); }).on('error', failed); });
  return { child, today, address: `http://127.0.0.1:${String(port).trim()}` };
}

test('it says how to start the copy so that its today can be moved, and what cannot be moved; nothing is written by asking', (t) => {
  const { b, run, file } = opened(t), said = b.tool('clock');
  assert.match(said, /not moved/i);
  assert.match(said, /NODE_OPTIONS=.*--import=file:\/\//);
  assert.match(said, /PYTHONPATH=/);
  assert.ok(said.includes(file), 'the file of the run that holds the shift');
  assert.match(said, /NOW\(\)/);
  assert.match(said, /older by the project's own functions/);
  assert.ok(!existsSync(file));
  assert.ok(existsSync(path.join(run, 'clock-py', 'sitecustomize.py')), 'Python writes beside what it reads: a copy in the run, not the package');
});

test('a server that was started so goes by each move, back to now, and after stop', async (t) => {
  const { b, run, shift } = opened(t), s = await server(t, b, run);
  const near = async (days, words) => assert.ok(Math.abs(await s.today() - Date.now() - days * DAY) < 2 * 3600_000 + 60_000, words);
  await near(0, 'at first');
  const said = b.tool('clock', '+14d', '--address', s.address);
  assert.match(said, /1 program that was started with it/);
  assert.match(said, /next page/);
  assert.match(said, /NOW\(\)/, 'what cannot be moved is said each time');
  await near(14, 'moved');
  b.tool('clock', '+1w', '--address', s.address);
  await near(21, 'from where it stood');
  assert.ok(Math.abs(shift() - 21 * DAY) <= 3600_000);
  b.tool('clock', 'now');
  await near(0, 'back');
  b.tool('clock', '+3d', '--address', s.address);
  const stopped = b.tool('stop', run);
  assert.match(stopped, /back to now/);
  assert.equal(shift(), 0);
  await near(0, 'after stop, also a server that stop did not know');
});

test('a day and an hour by name; going back is refused and says what a product may do then', (t) => {
  const { b, file, shift } = opened(t), year = new Date().getFullYear() + 1;
  b.tool('clock', `${year}-03-31`, '08:00', '--address', HERE);
  const moves = JSON.parse(readFileSync(file, 'utf8')).moves;
  assert.equal(new Date(Date.now() + shift()).getFullYear(), year);
  assert.match(moves[0].to, new RegExp(`^${year}-03-31 08:00`));
  const before = shift();
  for (const back of [['2001-01-01'], [`${year}-03-30`, '08:00'], ['-3d']]) {
    assert.match(b.refused('clock', ...back, '--address', HERE), /going back is refused.*only "?clock now/i, back.join(' '));
    assert.equal(shift(), before);
  }
  for (const word of ['tomorrow', `${year}-02-30`, '+3', '+2m']) assert.match(b.refused('clock', word, '--address', HERE), /\+14d/, word);
});

test('where nobody started a server with it, the move says so', (t) => {
  const { b } = opened(t);
  assert.match(b.tool('clock', '+1d', '--address', HERE), /no program that was started with it/i);
});

test('no address of the run is known: nothing is moved', (t) => {
  const { b, file } = opened(t);
  assert.match(b.refused('clock', '+1d'), /--address/);
  assert.ok(!existsSync(file));
});

test('at a place that real people use, and at one that is not on this computer, nothing is moved and nothing is written', async (t) => {
  const { b, run, file } = opened(t);
  let asked = 0;
  const far = http.createServer((q, r) => { asked += 1; r.end(); });
  await new Promise((done) => far.listen(0, '127.0.0.1', done));
  t.after(() => far.close());
  const real = `http://127.0.0.1:${far.address().port}`;
  for (const words of [['clock', '+1d', '--address', 'https://app.example.com'], ['clock', '--address', 'https://app.example.com']]) assert.match(b.refused(...words), /real people use this place, and clock was not made for that/);
  b.tool('place', 'https://staging.example.com', '--is', 'trial', '--says', 'the owner');
  assert.match(b.refused('clock', '+1d'), /staging\.example\.com is not on this computer/);
  b.tool('place', real, '--is', 'real');
  /* a copy beside a real one: the clock of the browsers is of the whole run */
  for (const words of [['clock', '+1d', '--address', HERE], ['clock', '+1d', '--address', real], ['clock']]) assert.match(b.refused(...words), /real people use this place/, words.join(' '));
  assert.ok(!existsSync(file));
  assert.equal(asked, 0, 'no request went to it');
  assert.ok(run);
});

test('what a line of the calendar says of the clock is filled from what was moved, in the language of the report', async (t) => {
  const { b, run } = opened(t), s = await server(t, b, run);
  const line = { every: 'month', what: 'תזכורת אחרי שלושים יום', who: ['מוקדנית'], played: ['S1'], clock: true };
  b.fill(run, audit({ mode: 'quick', calendar: calendar([line]), scenarios: [scenario(), scenario({ id: 'WORK1', period: 'day' }), scenario({ id: 'WORK1-END', period: 'month' })] }));
  const before = b.raw('check', run);
  assert.match(before.stdout + before.stderr, /calendar\[3\]\.moved/, 'nothing was moved yet');
  b.tool('clock', '+31d', '--address', s.address);
  const after = b.raw('check', run);
  assert.doesNotMatch(after.stdout + after.stderr, /calendar\[3\]\.moved/);
  b.tool('report', run);
  assert.match(b.page(run).replace(/<\/?bdi[^>]*>/g, ''), /שעון העותק הוזז קדימה, עד \d{4}-\d\d-\d\d/);
});

test('a move that no server took fills nothing, also when one had taken the clock before; one that was started after it counts', async (t) => {
  const { b, run } = opened(t), line = { every: 'month', what: 'תזכורת אחרי שלושים יום', who: ['מוקדנית'], played: ['S1'], clock: true };
  b.fill(run, audit({ mode: 'quick', calendar: calendar([line]), scenarios: [scenario(), scenario({ id: 'WORK1', period: 'day' }), scenario({ id: 'WORK1-END', period: 'month' })] }));
  const asks = () => { const r = b.raw('check', run); return /calendar\[3\]\.moved/.test(r.stdout + r.stderr); };
  const gone = await server(t, b, run), over = once(gone.child, 'exit');
  gone.child.kill('SIGKILL');
  await over;
  b.tool('clock', '+31d', '--address', gone.address);
  assert.ok(asks(), 'the server that had it was gone by then');
  await server(t, b, run);
  assert.ok(!asks(), 'one that was started under the move goes by it');
});

test('the report ends the run: the clock is back to now, and what was moved still stands in it', async (t) => {
  const { b, run, shift } = opened(t), s = await server(t, b, run);
  b.fill(run, audit({ mode: 'quick', calendar: calendar([{ every: 'month', what: 'תזכורת', who: ['מוקדנית'], played: ['S1'], clock: true }]), scenarios: [scenario(), scenario({ id: 'WORK1', period: 'day' }), scenario({ id: 'WORK1-END', period: 'month' })] }));
  b.tool('clock', '+31d', '--address', s.address);
  const words = () => b.page(run).replace(/<\/?bdi[^>]*>/g, '');
  assert.match(b.tool('report', run), /שעון העותק חזר להיום/);
  assert.equal(shift(), 0);
  assert.match(words(), /שעון העותק הוזז/);
  b.tool('report', run);
  assert.match(words(), /שעון העותק הוזז/, 'the page made again says it still');
});

test('the day of the copy, for whatever the hands invent: with no clock moved it is the day it always was', (t) => {
  const { run, file } = opened(t), real = (more) => { const d = new Date(Date.now() + more * DAY); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((x) => String(x).padStart(2, '0')).join('-'); };
  assert.deepEqual([todayOf(run), todayOf(run, 1)], [real(0), real(1)]);
  writeFileSync(file, JSON.stringify({ shift: 400 * DAY, moves: [] }));
  assert.deepEqual([todayOf(run), todayOf(run, 1)], [real(400), real(401)]);
  const date = { tag: 'input', type: 'date', value: '', name: 'due', words: 'Due' };
  assert.equal(valueFor({ kind: 'field', field: date }, 1, '2030-03-04'), '2030-03-11');
  const look = (today) => judge({ mode: 'changes', base: { fields: {} }, fields: [{ key: 'Day', kind: 'date', label: 'Day', value: '2199-01-12' }], today,
    steps: [{ key: 'Day', name: 'long past', typed: '1950-01-01', held: '1950-01-01', stands: '1950-01-01', before: '2199-01-12', sent: true, answers: [{ status: 200 }], said: [] }] }).look.map((l) => l.rule);
  assert.deepEqual([look(undefined).length, look('2200-01-01')], [1, []], 'what was "a day ahead" is so by the day of the copy');
});

test('the day of the copy is the day of this computer, also in the first hours after midnight', () => {
  const lib = new URL('../skills/ux-audit/scripts/lib/clock/record.mjs', import.meta.url).href;
  const code = `const { todayOf } = await import(${JSON.stringify(lib)}); const real = Date.now; Date.now = () => Date.UTC(2027, 0, 14, 23, 30); console.log(todayOf('/no such run'), todayOf('/no such run', 1)); Date.now = real;`;
  const said = spawnSync(process.execPath, ['--input-type=module', '-e', code], { env: { ...process.env, TZ: 'Asia/Jerusalem' }, encoding: 'utf8' });
  assert.equal(said.stdout.trim(), '2027-01-15 2027-01-16', said.stderr);
});

test('a second copy has a clock of its own: its server moves, the one that everybody works on does not, and stop brings it back too', async (t) => {
  const { b, run, shift } = opened(t), all = await server(t, b, run), own = await server(t, b, run, 'http://localhost:4951');
  const near = async (s, days, words) => assert.ok(Math.abs(await s.today() - Date.now() - days * DAY) < 2 * 3600_000 + 60_000, words);
  const said = b.tool('clock', '+14d', '--copy', 'http://localhost:4951');
  assert.match(said, /1 program that was started with it/);
  assert.match(said, /localhost:4951/, 'whose today it is');
  await near(own, 14, 'the copy moved');
  await near(all, 0, 'whoever works beside it keeps the real day');
  assert.equal(shift(), 0);
  assert.equal(todayOf(run, 0, ['http://127.0.0.1:4951']), clock(new Date(Date.now() + 14 * DAY)).day, 'the hands there go by it, by whatever name of this computer');
  assert.equal(todayOf(run, 0, ['http://localhost:4101']), clock(new Date()).day);
  b.tool('clock', '+2d', '--address', all.address);
  await near(all, 2, 'the first one moves by itself');
  await near(own, 14, 'and takes the copy nowhere');
  assert.match(b.tool('stop', run), /back to now/);
  await near(own, 0, 'after stop');
  await near(all, 0, 'after stop');
});

test('a clock of its own is for a copy on this computer alone, and never where real people are', (t) => {
  const { b, run } = opened(t);
  const far = 'https://trial.example.com';
  assert.match(b.refused('clock', '+1d', '--copy', far), /real people use this place/, 'nobody said what it is');
  b.tool('place', far, '--is', 'trial', '--says', 'the owner');
  assert.match(b.refused('clock', '+1d', '--copy', far), /not on this computer/);
  assert.match(b.refused('clock', '--copy', far), /not on this computer/);
  assert.match(b.refused('clock', '+1d', '--copy', 'nowhere'), /not an address/);
  b.tool('place', HERE, '--is', 'real', '--says', 'the owner');
  assert.match(b.refused('clock', '+1d', '--copy', HERE), /real people use this place/);
  assert.deepEqual(readdirSync(run).filter((f) => /^clock-\d/.test(f)), [], 'nothing was written');
});

test('days that passed in the copy alone fill the line of the calendar as well', async (t) => {
  const { b, run } = opened(t), line = { every: 'month', what: 'תזכורת', who: ['מוקדנית'], played: ['S1'], clock: true };
  await server(t, b, run, 'http://localhost:4951');
  b.tool('clock', '+30d', '--copy', 'http://localhost:4951');
  const data = movedOf(run, { language: 'he', calendar: [{ ...line }] });
  assert.ok(data.calendar[0].moved.includes(clock(new Date(Date.now() + 30 * DAY)).day), data.calendar[0].moved);
});

test('a place that is said to be real gets its day back at once, whichever run of the project moved it, and that is said', async (t) => {
  const { b, run, shift } = opened(t), all = await server(t, b, run), own = await server(t, b, run, 'http://localhost:4951'), port = new URL(all.address).port;
  const near = async (s, days, words) => assert.ok(Math.abs(await s.today() - Date.now() - days * DAY) < 2 * 3600_000 + 60_000, words);
  /* nobody of the run was there yet: the address is known by the move alone */
  b.tool('clock', '+30d', '--address', all.address);
  b.tool('clock', '+5d', '--copy', 'http://localhost:4951');
  const later = b.start('quick');
  const other = b.tool('place', 'http://localhost:4777', '--is', 'real', '--run', later);
  assert.doesNotMatch(other, /back to now/);
  await near(all, 30, 'a place that has nothing to do with it');
  /* by another name of this computer */
  const said = b.tool('place', `http://localhost:${port}`, '--is', 'real', '--run', later);
  assert.match(said, /30 days ahead.*back to now/s);
  assert.ok(said.includes(path.basename(run)), 'which run had moved it');
  assert.equal(shift(), 0);
  await near(all, 0, 'the server that is real now');
  await near(own, 5, 'the copy beside it is still for trying');
  assert.match(b.tool('place', 'http://127.0.0.1:4951', '--is', 'real', '--run', later), /5 days ahead.*back to now/s);
  await near(own, 0, 'a copy with a clock of its own as well');
});

/* The word "real" is said of one address, and the server whose day was moved is behind it: under its outside name, or behind a screen at another port */
for (const [title, real] of [['the name by which people come from outside', 'https://shop.example.com'], ['the screen in front of it, at another port', 'http://localhost:29613']]) for (const apart of [false, true]) {
  test(`a server that counts as real beside ${title} gets its day back too${apart ? ', also by a clock of its own' : ''}, and that is said`, async (t) => {
    const { b, run } = opened(t), copy = 'http://localhost:4951', s = await server(t, b, run, apart ? copy : undefined);
    b.tool('clock', '+30d', ...(apart ? ['--copy', copy] : ['--address', s.address]));
    assert.ok(await s.today() - Date.now() > 29 * DAY);
    const said = b.tool('place', real, '--is', 'real', '--says', 'the shop works on this server');
    assert.match(said, /30 days ahead.*back to now/s);
    assert.ok(Math.abs(await s.today() - Date.now()) < 60_000, 'the server writes the day of today');
  });
}

test('a copy that somebody called one for trying keeps its day beside a real place, and so does one of another run: that is said, with the way back', async (t) => {
  const { b, run, shift } = opened(t), s = await server(t, b, run);
  b.tool('place', s.address, '--is', 'trial', '--says', 'our copy');
  b.tool('clock', '+30d');
  /* what a computer leaves between the folders is no run */
  writeFileSync(path.join(path.dirname(run), '.DS_Store'), 'x');
  for (const more of [[], ['--run', b.start('quick')]]) {
    const said = b.tool('place', 'https://shop.example.com', '--is', 'real', '--says', 'the owner', ...(more.length ? more : ['--run', run]));
    assert.ok(said.includes(s.address) && said.includes(path.basename(run)), said);
    assert.match(said, /30 days ahead.*clock now --run/s);
    assert.ok(shift() > 29 * DAY);
  }
});

test('"clock now" is refused nowhere, for it only takes a shift away, and it names the copies whose own clock still stands ahead', (t) => {
  const { b, run } = opened(t);
  b.tool('place', HERE, '--is', 'real', '--says', 'the owner');
  assert.match(b.tool('clock', 'now'), /not moved/);
  writeFileSync(path.join(run, 'clock-4951.json'), JSON.stringify({ shift: 3 * DAY, moves: [] }));
  assert.match(b.tool('clock', 'now'), /4951.*3 days ahead.*clock now --copy 4951/s);
  b.tool('clock', 'now', '--copy', '4951');
  assert.doesNotMatch(b.tool('clock', 'now'), /4951/);
});

test('the word of an earlier run that is heard only when somebody comes in takes the day back as well, and says so', async (t) => {
  const { b, run } = opened(t), q = 'http://localhost:4777';
  b.tool('place', q, '--is', 'real', '--says', 'the owner');
  const later = b.start('quick'), s = await server(t, b, later), today = async () => Math.round((await s.today() - Date.now()) / DAY) || 0;
  b.tool('clock', '+30d', '--address', s.address, '--run', later);
  assert.equal(await today(), 30);
  const said = hearWords(later, [q]);
  assert.match(said.join('\n'), /real people use http:\/\/localhost:4777.*30 days ahead.*back to now/s);
  assert.equal(await today(), 0);
  assert.equal(hearWords(later, [q]).length, 1, 'the second who comes in hears the word alone');
  assert.deepEqual(hearWords(run, ['http://localhost:4102']), []);
});
