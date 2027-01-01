// The seats of one computer with real browsers: two checks share them, who did not move sleeps and wakes, who waits gets the seat, and nobody is left behind.
// They open browsers, two at the most: `UX_TEST_PART=2/4` runs every fourth of them, from the second.
import nodeTest, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { execFile, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, realpathSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { placeOf } from '../skills/ux-audit/scripts/lib/person/store.mjs';
import { audit, bench } from './audit-bench.mjs';
import { page } from './hands-kit.mjs';

const [part, parts] = (process.env.UX_TEST_PART ?? '1/1').split('/').map(Number);
let count = 0;
const test = (...args) => { count += 1; if (count % parts === part % parts) nodeTest(...args); };

const PERSON = fileURLToPath(new URL('../skills/ux-audit/scripts/person.mjs', import.meta.url));
const MIN = 60_000;
/* what each load of the form was: whether whoever came was signed in, and what stood in the field */
let loads = [];
let address = '';
/* who asked for the page behind the gate, by which name of the server, and whether with the password */
let gated = [];
const server = http.createServer((q, r) => {
  const url = new URL(q.url, 'http://x');
  if (url.pathname === '/loaded') { loads.push({ signed: /in=1/.test(q.headers.cookie ?? ''), value: url.searchParams.get('value') }); return r.end('ok'); }
  const given = q.headers.authorization === `Basic ${Buffer.from('keeper:Gate-31').toString('base64')}`, other = `http://localhost:${server.address().port}`;
  if (url.pathname === '/gated') gated.push({ host: q.headers.host.split(':')[0], given });
  if (url.pathname === '/gated' && !given) { r.writeHead(401, { 'www-authenticate': 'Basic realm="x"' }); return r.end('closed'); }
  r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  if (url.pathname === '/gated') return r.end(page(`<a href="${other}/over">Go over</a>`));
  if (url.pathname === '/over') return r.end(page(`<a href="${address}/gated">Come back</a>`));
  if (url.pathname === '/frame') return r.end(page(`<iframe srcdoc="<input aria-label='In the frame' style='width:280px;height:60px'>" style="position:fixed;top:0;left:0;width:320px;height:120px"></iframe>`));
  if (url.pathname === '/shadow') return r.end(page(`<div id="h"></div><script>h.attachShadow({mode:'open'}).innerHTML="<input placeholder='In the shadow' style='width:280px;height:60px'>"</script>`));
  if (url.pathname === '/select') return r.end(page(`<label>Who <select><option>Noa</option><option>Omer</option></select></label>`));
  if (url.pathname === '/login') return r.end(page(`<button onclick="document.cookie='in=1';location.href='/form'">Enter</button>`));
  r.end(page(`<p><input id="v" placeholder="Name of the thing" style="width:280px"></p><button>Keep</button><script>fetch('/loaded?value='+encodeURIComponent(v.value))</script>`));
});
before(async () => { await new Promise((done) => { server.listen(0, '127.0.0.1', done); }); address = `http://127.0.0.1:${server.address().port}`; });
after(() => { server.closeAllConnections(); server.close(); });

/** A computer of its own with so many seats, and two checks on it. */
function stage(t, limit, more = {}) {
  const base = mkdtempSync(join(tmpdir(), 'ux seats מקום ')), home = join(base, 'home'), A = join(base, 'run a'), B = join(base, 'run b');
  for (const run of [A, B]) { mkdirSync(run); writeFileSync(join(run, 'run.json'), '{}'); }
  // every run that somebody came in for here: what a test adds is closed with the two
  const runs = [A, B];
  const env = { ...process.env, UX_AUDIT_PERSON_HOME: home, UX_AUDIT_BROWSERS: String(limit), ...more };
  const person = (args, extra = env) => new Promise((done) => {
    execFile(process.execPath, [PERSON, ...args], { env: extra, cwd: base, timeout: 70_000 }, (error, stdout, stderr) => done({ code: error ? error.code ?? 1 : 0, out: `${stdout}${stderr}` }));
  });
  const ok = async (...args) => { const said = await person(args); assert.equal(said.code, 0, `${args.join(' ')}\n${said.out}`); return said.out; };
  const file = (kind, member, run, end = '.json') => join(home, kind, `${placeOf(member, run)}${end}`);
  const it = {
    base, home, A, B, runs, env, person, ok, file,
    open: (member, run, path = '/form', ...args) => ['open', member, '--run', run, '--address', `${address}${path}`, '--device', 'phone', ...args],
    member: (member, run) => JSON.parse(readFileSync(file('members', member, run), 'utf8')),
    record: (member, run) => JSON.parse(readFileSync(join(run, 'people', member, 'record.json'), 'utf8')),
    /** As if the person did not move for so long. */
    still(member, run, minutes) { const at = new Date(Date.now() - minutes * MIN); utimesSync(file('members', member, run), at, at); },
    inside: () => (existsSync(join(home, 'members')) ? readdirSync(join(home, 'members')).filter((f) => f.endsWith('.json')) : []),
    asleep: () => (existsSync(join(home, 'asleep')) ? readdirSync(join(home, 'asleep')) : [])
  };
  t.after(async () => {
    for (const run of runs) await person(['close', '--all', '--run', run]);
    // nobody is left in: on Windows the folder cannot go while somebody stands in it, and elsewhere their browser would stay behind
    assert.deepEqual(it.inside(), [], 'somebody is still in');
    rmSync(base, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  });
  return it;
}
const picture = (out) => /picture: (.+\.png)/.exec(out)?.[1];
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const pause = (ms) => new Promise((done) => { setTimeout(done, ms); });
const until = async (is, ms = 10_000) => { for (const end = Date.now() + ms; !is() && Date.now() < end;) await pause(100); assert.ok(is(), 'it did not come so far'); };

test('two checks share the seats: when none is free an opening waits, and then says who is in and what to do', async (t) => {
  const s = stage(t, 1);
  await s.ok(...s.open('dana', s.A));
  const other = await s.person(s.open('omer', s.B));
  assert.notEqual(other.code, 0);
  assert.match(other.out, /1 browsers of the checks on this computer are in, and 1 fit, because UX_AUDIT_BROWSERS says so/);
  assert.match(other.out, /None of this run/);
  const mine = await s.person(s.open('noa', s.A));
  assert.match(mine.out, /Of this run: dana \(did not move for 0 min\)/);
  assert.match(mine.out, /give the same command again at once: the command waits by itself, 1 waits before you/);
  assert.equal(s.inside().length, 1);
  const bad = await s.person(s.open('noa', s.A), { ...s.env, UX_AUDIT_BROWSERS: 'all' });
  assert.match(bad.out, /UX_AUDIT_BROWSERS is a whole number from 1 to 64/);
});

test('who did not move for ten minutes sleeps for another, and wakes at the next command: signed in, at the same address, the job open', async (t) => {
  const s = stage(t, 1);
  await s.ok(...s.open('dana', s.A, '/login', '--lang', 'he-IL', '--dark', '--moves', '9', '--most', '3'));
  await s.ok('job', 'dana', 'one', '--run', s.A);
  loads = [];
  await s.ok('press', 'dana', 'Enter', '--run', s.A);
  await until(() => loads.length === 1);
  await s.ok('press', 'dana', 'Name of the thing', '--run', s.A);
  await s.ok('type', '--run', s.A, 'dana', 'half a word');
  const was = s.member('dana', s.A);
  s.still('dana', s.A, 17);
  await s.ok(...s.open('omer', s.B));
  assert.ok(!alive(was.browserPid), 'the browser of who sleeps is closed');
  assert.ok(!existsSync(s.file('members', 'dana', s.A)));
  assert.match(await s.ok('list'), /^dana {2}asleep {2}/m);
  if (process.platform !== 'win32') for (const end of ['.json', '.state']) assert.equal(statSync(s.file('asleep', 'dana', s.A, end)).mode & 0o777, 0o600);
  await s.ok('close', 'omer', '--run', s.B);
  loads = [];
  const woke = await s.ok('press', 'dana', 'Keep', '--run', s.A);
  assert.match(woke, /dana was asleep: the browser was closed after 17 minutes without use/);
  assert.ok(existsSync(picture(woke)), woke);
  await until(() => loads.length === 1);
  assert.deepEqual(loads[0], { signed: true, value: '' });
  assert.deepEqual(s.asleep(), []);
  const record = s.record('dana', s.A), now = s.member('dana', s.A);
  assert.equal(record.jobs.length, 1);
  assert.equal(record.jobs[0].moves, 3, 'waking is no move, and what was asked was not done');
  assert.equal(record.jobs[0].end, undefined);
  assert.equal(record.sessions.length, 1, 'it is the same coming in');
  assert.deepEqual([now.run, now.from, now.patience, now.viewport], [was.run, was.from, was.patience, was.viewport]);
  assert.deepEqual([now.asked.lang, now.asked.dark, now.asked.most], ['he-IL', true, 3]);
  assert.match(await s.ok('look', 'dana', '--run', s.A), /^left: 6 of 9 moves/m);
});

test('more than --most of one check: who did not move for a minute and a half and typed nothing sleeps for the next, who typed stays, and else it is waited for', async (t) => {
  const s = stage(t, 6);
  await s.ok(...s.open('dana', s.A));
  await s.ok(...s.open('omer', s.A));
  await s.ok('job', 'omer', 'one', '--run', s.A);
  await s.ok('press', 'omer', 'Name of the thing', '--run', s.A);
  await s.ok('type', '--run', s.A, 'omer', 'half a word');
  s.still('dana', s.A, 4);
  s.still('omer', s.A, 6);
  await s.ok(...s.open('noa', s.A, '/form', '--most', '2'));
  assert.match(await s.ok('list'), /^dana {2}asleep {2}/m);
  assert.match(await s.ok('list'), /^omer {2}phone {2}/m);
  const late = s.person(s.open('gil', s.A, '/form', '--most', '2'));
  await pause(3000);
  await s.ok('close', 'noa', '--run', s.A);
  const came = await late;
  assert.equal(came.code, 0, came.out);
});

test('what stands in a frame, in a shadow root or in a list with no marked choice is not lost after a minute and a half; a page of them that nobody touched is let go', async (t) => {
  const s = stage(t, 1), asleep = () => s.asleep().length > 0;
  for (const [path, touch] of [['/frame', ['type', 'half a word']], ['/shadow', ['type', 'half a word']], ['/select', ['choose', 'Omer']]]) {
    for (const touched of [true, false]) {
      await s.ok(...s.open('dana', s.A, path));
      if (path === '/frame' && touched) await s.ok('job', 'dana', 'one', '--run', s.A);
      if (touched && touch[0] === 'type') await s.ok('press', 'dana', ...(path === '/frame' ? ['--at', '100,40'] : ['In the shadow']), '--run', s.A);
      if (touched && touch[0] === 'choose') await s.ok('press', 'dana', 'Noa', '--run', s.A);
      if (touched) assert.doesNotMatch(await s.ok(touch[0], '--run', s.A, 'dana', touch[1]), /nothing is written|is not in the picture/);
      s.still('dana', s.A, 4);
      const late = s.person(s.open('omer', s.B));
      if (touched) { await pause(4000); assert.equal(asleep(), false, `${path}: what was put in is gone`); await s.ok('close', 'dana', '--run', s.A); }
      assert.equal((await late).code, 0, path);
      if (!touched) assert.equal(asleep(), true, path);
      await s.ok('close', '--all', '--run', s.A);
      await s.ok('close', '--all', '--run', s.B);
    }
  }
});

test('where real people work two may be in and no more, whatever --most says; who is at the copy does not count there', async (t) => {
  const s = stage(t, 6);
  const places = (is) => writeFileSync(join(s.A, 'run.json'), JSON.stringify({ places: { [address]: { is, says: 'x' } } }));
  places('trial');
  for (const who of ['ann', 'ben']) await s.ok(...s.open(who, s.A));
  await s.ok(...s.open('gil', s.A, '/form', '--most', '6'));
  /* gil came in with a number of her own, and sleeps */
  s.still('gil', s.A, 12);
  await s.ok(...s.open('kim', s.A, '/form', '--most', '3'));
  assert.equal(s.asleep().some((f) => f.includes('gil')), true);
  for (const who of ['ben', 'kim']) await s.ok('close', who, '--run', s.A);
  places('real');
  /* ann stands there since it was a copy, and it is real now: she counts */
  await s.ok(...s.open('dan', s.A));
  for (const more of [[], ['--most', '6']]) { const third = await s.person(s.open('eva', s.A, '/form', ...more)); assert.notEqual(third.code, 0); assert.match(third.out, /at most 2 may be in a place where real people work/); }
  const woken = await s.person(['look', 'gil', '--run', s.A]);
  assert.notEqual(woken.code, 0);
  assert.match(woken.out, /at most 2 may be in a place where real people work/);
});

test('where real people work a third is kept out also when two come at the same moment', async (t) => {
  const s = stage(t, 6);
  writeFileSync(join(s.A, 'run.json'), JSON.stringify({ places: { [address]: { is: 'real', says: 'x' } } }));
  await s.ok(...s.open('ann', s.A));
  const came = await Promise.all(['ben', 'kim'].map((who) => s.person(s.open(who, s.A))));
  assert.deepEqual(came.map((c) => c.code === 0).sort(), [false, true], came.map((c) => c.out).join('\n'));
  assert.match(came.find((c) => c.code !== 0).out, /at most 2 may be in a place where real people work/);
  assert.equal(s.inside().length, 2);
});

test('who waits with a smaller number of their own keeps out nobody behind them', async (t) => {
  const s = stage(t, 3);
  for (const who of ['ann', 'ben']) await s.ok(...s.open(who, s.A));
  const gil = s.person(s.open('gil', s.A), { ...s.env, UX_AUDIT_BROWSERS: '2' });
  await pause(1500);
  const began = Date.now();
  await s.ok(...s.open('omer', s.B));
  assert.ok(Date.now() - began < 15_000, `${Date.now() - began} ms`);
  assert.notEqual((await gil).code, 0);
});

test('only the computer says how many may be in at a place for trying, and whoever waited first comes in first', async (t) => {
  const s = stage(t, 5), names = ['ann', 'ben', 'cid', 'dov', 'eli'];
  for (const who of names) await s.ok(...s.open(who, s.A));
  assert.equal(s.inside().length, 5, 'nobody named a number, and none was asked for');
  /* gil waits for a seat and stands in the line also between two of her commands; omer comes later, and asks at the moment in which a seat is free */
  const gil = await s.person(s.open('gil', s.A));
  assert.notEqual(gil.code, 0);
  const omer = s.person(s.open('omer', s.B));
  await pause(1500);
  await s.ok('close', 'ann', '--run', s.A);
  await pause(4000);
  assert.equal(s.inside().length, 4, 'the seat is kept for gil');
  assert.equal((await s.person(s.open('gil', s.A))).code, 0);
  await s.ok('close', 'ben', '--run', s.A);
  assert.equal((await omer).code, 0, 'and the next one is for omer');
});

test('open of one who sleeps wakes them; close of one who sleeps forgets them, and so does close --all', async (t) => {
  const s = stage(t, 1);
  const sleep = async () => { s.still('dana', s.A, 11); await s.ok(...s.open('omer', s.B)); await s.ok('close', 'omer', '--run', s.B); assert.equal(s.asleep().length, 2); };
  await s.ok(...s.open('dana', s.A));
  await sleep();
  assert.match(await s.ok(...s.open('dana', s.A, '/login')), /dana was asleep/);
  await sleep();
  assert.match(await s.ok('close', 'dana', '--run', s.A), /^closed: dana$/m);
  assert.deepEqual(s.asleep(), []);
  await s.ok(...s.open('dana', s.A));
  await sleep();
  assert.match(await s.ok('close', '--all', '--run', s.A), /^closed: dana$/m);
  assert.deepEqual(s.asleep(), []);
  assert.match(await s.ok('list'), /nobody is in/);
  /* a check that broke off: what was kept of its sleeper goes after two hours */
  await s.ok(...s.open('dana', s.A));
  await sleep();
  const file = s.file('asleep', 'dana', s.A), kept = JSON.parse(readFileSync(file, 'utf8'));
  writeFileSync(file, JSON.stringify({ ...kept, moved: Date.now() - 121 * MIN }));
  await s.ok(...s.open('omer', s.B));
  assert.deepEqual(s.asleep(), []);
});

test('a gate whose variable is not set any more refuses the waking in the words of open, and the sleeper stays', async (t) => {
  const s = stage(t, 1, { UX_GATE: 'keeper:Gate-31' });
  await s.ok(...s.open('dana', s.A, '/gated', '--gate-from-env', 'UX_GATE'));
  s.still('dana', s.A, 11);
  await s.ok(...s.open('omer', s.B));
  assert.ok(!readFileSync(s.file('asleep', 'dana', s.A), 'utf8').includes('Gate-31'), 'the name of the variable, never its value');
  await s.ok('close', 'omer', '--run', s.B);
  const { UX_GATE: gone, ...bare } = s.env;
  const said = await s.person(['look', 'dana', '--run', s.A], bare);
  assert.notEqual(said.code, 0);
  assert.match(said.out, /the variable UX_GATE is not set, or empty/);
  assert.match(await s.ok('look', 'dana', '--run', s.A), /dana was asleep/);
});

test('one who wakes at another of the addresses stands there again, and the gate stays with the address it was given for', async (t) => {
  const s = stage(t, 1, { UX_GATE: 'keeper:Gate-31' }), other = address.replace('127.0.0.1', 'localhost');
  await s.ok(...s.open('dana', s.A, '/gated', '--also', other, '--gate-from-env', 'UX_GATE'));
  await s.ok('job', 'dana', 'one', '--run', s.A);
  await s.ok('press', 'dana', 'Go over', '--run', s.A);
  const was = s.member('dana', s.A);
  s.still('dana', s.A, 11);
  await s.ok(...s.open('omer', s.B));
  await s.ok('close', 'omer', '--run', s.B);
  assert.match(await s.ok('look', 'dana', '--run', s.A), /dana was asleep/);
  assert.deepEqual(s.member('dana', s.A).origins, was.origins);
  gated = [];
  await s.ok('press', 'dana', 'Come back', '--run', s.A);
  await until(() => gated.some((g) => g.given));
  assert.ok(gated.every((g) => g.host === '127.0.0.1'));
});

/** The folder in which a program stands, where this system tells it. */
function standsIn(pid) {
  if (process.platform === 'linux') return readlinkSync(`/proc/${pid}/cwd`);
  if (process.platform !== 'darwin') return null;
  return /^n(.*)$/m.exec(execFileSync('lsof', ['-a', '-p', String(pid), '-d', 'cwd', '-Fn'], { encoding: 'utf8' }))[1];
}

test('nothing that stays open stands in the folder from which it was opened', async (t) => {
  const s = stage(t, 1), project = join(s.base, 'a project');
  mkdirSync(project);
  const said = await new Promise((done) => { execFile(process.execPath, [PERSON, ...s.open('dana', s.A)], { env: { ...s.env, UX_AUDIT_PERSON_HOME: join('..', 'home') }, cwd: project, timeout: 70_000 }, (error, stdout, stderr) => done({ code: error ? error.code ?? 1 : 0, out: `${stdout}${stderr}` })); });
  assert.equal(said.code, 0, said.out);
  const who = s.member('dana', s.A), there = [who.doorPid, who.browserPid].map(standsIn);
  // the folder and whatever is beneath it: on Windows none of them could be renamed or removed while somebody is in
  for (const at of there.filter(Boolean)) assert.ok(!at.startsWith(realpathSync.native(project)), at);
  // and it keeps to the same home, although that was named from the folder of the command
  if (process.platform !== 'win32') {
    const told = /UX_AUDIT_PERSON_HOME=(.*?)(?= [A-Za-z_]\w*=|$)/m.exec(execFileSync('ps', ['eww', '-o', 'command=', '-p', String(who.doorPid)], { encoding: 'utf8' }))[1];
    assert.equal(realpathSync.native(resolve(s.home, told)), realpathSync.native(s.home), told);
    assert.ok(isAbsolute(told), told);
  }
  renameSync(project, `${project} of yesterday`);
});

test('a run whose folder cannot be read keeps nobody else from a seat', async (t) => {
  const s = stage(t, 2);
  await s.ok(...s.open('dana', s.A));
  await s.ok(...s.open('omer', s.B));
  s.still('dana', s.A, 11);
  s.still('omer', s.B, 30);
  writeFileSync(join(s.B, 'run.json'), '{ half');
  assert.match(await s.ok(...s.open('noa', s.A)), /noa is in/);
  assert.match(await s.ok('list'), /^dana {2}asleep/m);
  writeFileSync(join(s.B, 'run.json'), '{}');
});

test('a waking by fill-secret puts the password in the environment of nothing that lives on', { skip: process.platform === 'win32' }, async (t) => {
  const s = stage(t, 1, { UX_SECRET: 'Zq9-very-secret-77' });
  const { UX_SECRET: secret, ...bare } = s.env;
  assert.equal((await s.person(s.open('dana', s.A), bare)).code, 0);
  s.still('dana', s.A, 11);
  assert.equal((await s.person(s.open('omer', s.B), bare)).code, 0);
  assert.equal((await s.person(['close', 'omer', '--run', s.B], bare)).code, 0);
  assert.match(await s.ok('fill-secret', 'dana', '--from-env', 'UX_SECRET', '--run', s.A), /dana was asleep/);
  const who = s.member('dana', s.A);
  const seen = [who.doorPid, who.browserPid].map((pid) => execFileSync('ps', ['eww', '-o', 'command=', '-p', String(pid)], { encoding: 'utf8' }));
  assert.ok(seen[0].includes('UX_AUDIT_PERSON_HOME='), 'the environment of the door is seen here');
  for (const one of seen) assert.ok(!one.includes(secret), 'the password went along');
});

test('who waits gets the seat when another closes', async (t) => {
  const s = stage(t, 1);
  await s.ok(...s.open('dana', s.A));
  let over = false;
  const waiting = s.person(s.open('omer', s.B)).then((said) => { over = true; return said; });
  await pause(4000);
  assert.ok(!over, 'it waits');
  await s.ok('close', 'dana', '--run', s.A);
  const said = await waiting;
  assert.equal(said.code, 0, said.out);
  assert.match(said.out, /omer is in/);
});

test('six open at once never exceed the seats', async (t) => {
  const s = stage(t, 1);
  let most = 0;
  const watch = setInterval(() => { most = Math.max(most, s.inside().length); }, 50);
  const six = await Promise.all(Array.from({ length: 6 }, (_, i) => s.person(s.open(`p${i}`, s.A, '/form', '--most', '16'))));
  clearInterval(watch);
  assert.equal(six.filter((r) => r.code === 0).length, 1, six.map((r) => r.out).join('\n'));
  for (const r of six.filter((x) => x.code !== 0)) assert.match(r.out, /and 1 fit/);
  assert.equal(most, 1);
});

test('the door closes a browser whose member did not move for two hours, and nobody has to ask', async (t) => {
  const s = stage(t, 1);
  await s.ok(...s.open('dana', s.A));
  const who = s.member('dana', s.A);
  s.still('dana', s.A, 121);
  await until(() => !existsSync(s.file('members', 'dana', s.A)) && !alive(who.browserPid) && !alive(who.doorPid), 90_000);
  assert.ok(!existsSync(join(s.home, 'work', who.session)));
});

test('the report closes who did not move for five minutes, says who is still in, and is built whatever happens there', async (t) => {
  const s = stage(t, 2), b = bench(t), run = b.whole(audit());
  b.env.UX_AUDIT_PERSON_HOME = s.home;
  // not a hook of this test: hooks run in the order in which they were asked for, and the stage takes its folder away first
  s.runs.push(run);
  await s.ok(...s.open('dana', run));
  await s.ok(...s.open('omer', run));
  s.still('dana', run, 6);
  // the two came in and did nothing on the screen where they stand: a report asks who took that, and here it is left, by its line
  b.fill(run, audit({ not_tried: [{ left: ['acts:1'], what: 'what stands on the first screen', why: 'the two only came in' }] }));
  const said = b.tool('report', run).trim().split('\n');
  assert.ok(said.some((line) => /did not move for five minutes.*closed: dana$/.test(line)), said.join('\n'));
  assert.ok(said.some((line) => /still in: omer\b.*close --all --run/.test(line)), said.join('\n'));
  assert.match(said.at(-1), /ScheduleWakeup/, 'what is said last stays last');
  assert.deepEqual(s.inside(), [`${placeOf('omer', run)}.json`]);
  const broken = join(s.base, 'no folder');
  writeFileSync(broken, 'a file');
  b.env.UX_AUDIT_PERSON_HOME = broken;
  assert.match(b.tool('report', run), /report\.html/);
});
