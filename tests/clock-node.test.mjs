// The clock of a copy: what is put before a Node server, and before a Python one. The shift stands in a file of the run, and only "today" moves.
import assert from 'node:assert/strict';
import { execFile, spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const CLOCK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'ux-audit', 'scripts', 'lib', 'clock');
const DAY = 86_400_000;

/* the package and the run stand under a name with spaces and Hebrew */
function bench(t) {
  const base = mkdtempSync(path.join(tmpdir(), 'ux clock שעון '));
  t.after(() => rmSync(base, { recursive: true, force: true, maxRetries: 10 }));
  const pack = path.join(base, 'כלי שלי'), run = path.join(base, 'run אחת'), file = path.join(run, 'clock.json');
  cpSync(CLOCK, pack, { recursive: true });
  mkdirSync(run);
  const move = (shift) => writeFileSync(file, JSON.stringify({ shift, moves: [] }));
  const node = (code, env = {}) => spawnSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8', env: { ...process.env, UX_AUDIT_CLOCK: file, NODE_OPTIONS: `--import=${pathToFileURL(path.join(pack, 'shift.mjs')).href}`, ...env } });
  const said = (code, env) => { const r = node(code, env); assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout); };
  return { base, pack, run, file, move, node, said };
}
const near = (got, wanted, words) => assert.ok(Math.abs(got - wanted) < 60_000, `${words}: ${got} is not near ${wanted}`);

test('new Date(), Date.now(), Date() and what Intl says of nothing are moved; what was given a moment is not', (t) => {
  const b = bench(t);
  b.move(30 * DAY);
  const real = Date.now();
  const got = b.said(`
    const format = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'UTC' });
    console.log(JSON.stringify({ now: Date.now(), made: new Date().getTime(), words: Date.parse(Date()), format: format.format(), same: format.format === format.format,
      parts: format.formatToParts().map((p) => p.value).join(''), given: new Date(0).getTime(), text: new Date('2020-02-02T00:00:00Z').toISOString(), bad: String(new Date(undefined).getTime()),
      utc: Date.UTC(2020, 0, 1), parsed: Date.parse('2020-01-01T00:00:00Z'), formatGiven: format.format(0) }));`);
  near(got.now, real + 30 * DAY, 'Date.now');
  near(got.made, real + 30 * DAY, 'new Date');
  near(got.words, real + 30 * DAY, 'Date()');
  const day = new Date(real + 30 * DAY).toISOString().slice(0, 10);
  assert.equal(got.format, day);
  assert.equal(got.parts, day);
  assert.equal(got.same, true);
  assert.deepEqual([got.given, got.text, got.bad, got.utc, got.parsed, got.formatGiven], [0, '2020-02-02T00:00:00.000Z', 'NaN', Date.UTC(2020, 0, 1), Date.UTC(2020, 0, 1), '1970-01-01']);
});

test('Date stays a real Date for instanceof, subclasses, its prototype and structuredClone; timers and performance stay real', (t) => {
  const b = bench(t);
  b.move(365 * DAY);
  const got = b.said(`
    class Mine extends Date { day() { return this.getTime(); } }
    const d = new Date(), m = new Mine(), c = structuredClone(d), began = performance.now();
    await new Promise((done) => setTimeout(done, 30));
    console.log(JSON.stringify({ a: d instanceof Date, b: m instanceof Date, c: m instanceof Mine, d: c instanceof Date, e: d.constructor === Date, f: Object.getPrototypeOf(d) === Date.prototype,
      g: Object.prototype.toString.call(d), mine: m.day() - Date.now(), name: Date.name, waited: performance.now() - began, clone: c.getTime() === d.getTime(), mocks: (() => { const own = Date.now; Date.now = () => 5; const x = Date.now(); Date.now = own; return x; })() }));`);
  assert.deepEqual([got.a, got.b, got.c, got.d, got.e, got.f, got.g, got.name, got.clone, got.mocks], [true, true, true, true, true, true, '[object Date]', 'Date', true, 5]);
  assert.ok(Math.abs(got.mine) < 60_000);
  assert.ok(got.waited >= 25 && got.waited < 5000, String(got.waited));
});

test('a move of the clock reaches a server that runs, and a file that is gone or broken never fails it', async (t) => {
  const b = bench(t);
  const child = spawn(process.execPath, ['--input-type=module', '-e', 'process.stdin.on("data", () => console.log(Date.now() - performance.timeOrigin - performance.now()))'],
    { env: { ...process.env, UX_AUDIT_CLOCK: b.file, NODE_OPTIONS: `--import=${pathToFileURL(path.join(b.pack, 'shift.mjs')).href}` }, stdio: ['pipe', 'pipe', 'inherit'] });
  t.after(() => child.kill('SIGKILL'));
  const ask = async () => { await new Promise((done) => setTimeout(done, 400)); child.stdin.write('?\n'); const [said] = await once(child.stdout, 'data'); return Number(String(said).trim()); };
  near(await ask(), 0, 'no file yet');
  b.move(14 * DAY);
  near(await ask(), 14 * DAY, 'moved while it runs');
  writeFileSync(b.file, '{"shift":');
  near(await ask(), 14 * DAY, 'half a file keeps what was');
  b.move(0);
  near(await ask(), 0, 'back to now');
  b.move(DAY);
  await ask();
  rmSync(b.file);
  near(await ask(), 0, 'no file, no shift');
});

test('children and worker threads of the server are moved too, and each that took the clock leaves its mark', (t) => {
  const b = bench(t);
  b.move(7 * DAY);
  const real = Date.now();
  const got = b.said(`
    import { execFileSync, fork } from 'node:child_process';
    import { Worker } from 'node:worker_threads';
    const child = Number(execFileSync(process.execPath, ['-p', 'Date.now()'], { encoding: 'utf8' }));
    const worker = await new Promise((done) => new Worker('import("node:worker_threads").then((w) => w.parentPort.postMessage(Date.now()))', { eval: true }).once('message', done));
    console.log(JSON.stringify({ child, worker }));`);
  near(got.child, real + 7 * DAY, 'a child');
  near(got.worker, real + 7 * DAY, 'a worker');
  const marks = readFileSync(`${b.file}.seen`, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  assert.ok(marks.length >= 2 && marks.every((m) => m.pid > 1 && m.what === 'node'), JSON.stringify(marks));
});

test('without the variable that names the file, what is put before a server changes nothing', (t) => {
  const b = bench(t);
  const got = b.said('console.log(JSON.stringify({ own: String(Date).includes("native code"), now: Date.now() }))', { UX_AUDIT_CLOCK: '' });
  assert.equal(got.own, true);
  near(got.now, Date.now(), 'now');
});

const PYTHON = ['python3', 'python'].find((name) => /^Python 3\./.test(spawnSync(name, ['--version'], { encoding: 'utf8' }).stdout ?? ''));
const python = (b, code, path_ = [path.join(b.pack, 'py')]) => {
  const r = spawnSync(PYTHON, ['-c', code], { encoding: 'utf8', env: { ...process.env, UX_AUDIT_CLOCK: b.file, PYTHONPATH: path_.join(path.delimiter), PYTHONIOENCODING: 'utf-8', PYTHONDONTWRITEBYTECODE: '1' } });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
};
const skip = !PYTHON && 'there is no Python 3 on this computer: not tried';

test('Python: time, datetime and date say the moved today; a moment that was given stays', { skip }, (t) => {
  const b = bench(t);
  b.move(30 * DAY);
  const real = Date.now();
  const got = python(b, `
import json, time, datetime
from datetime import datetime as D, date, timezone, timedelta
mono = time.monotonic()
ms = lambda d: int(d.timestamp() * 1000)
print(json.dumps({
 'time': int(time.time() * 1000), 'ns': time.time_ns() // 1000000, 'now': ms(D.now()), 'aware': ms(D.now(timezone.utc)), 'today': ms(D.today()),
 'utc': ms(D.utcnow().replace(tzinfo=timezone.utc)), 'day': date.today().isoformat(), 'local': time.strftime('%Y-%m-%d'), 'loc': time.localtime().tm_year, 'gm': time.gmtime(0).tm_year,
 'given': D(2020, 1, 2, 3, 4).isoformat(), 'later': (D(2020, 1, 1) + timedelta(days=1)).isoformat(), 'mono': time.monotonic() - mono < 5}))`);
  for (const name of ['time', 'ns', 'now', 'aware', 'today', 'utc']) near(got[name], real + 30 * DAY, name);
  const local = new Date(real + 30 * DAY), two = (n) => String(n).padStart(2, '0'), day = `${local.getFullYear()}-${two(local.getMonth() + 1)}-${two(local.getDate())}`;
  assert.deepEqual([got.day, got.local, got.loc, got.gm, got.given, got.later, got.mono], [day, day, local.getFullYear(), 1970, '2020-01-02T03:04:00', '2020-01-02T00:00:00', true]);
});

test('Python: what a framework does with datetimes stays whole: instanceof of one made elsewhere, pickle, copy, sqlite, subclasses, repr', { skip }, (t) => {
  const b = bench(t);
  b.move(DAY);
  const got = python(b, `
import json, datetime, pickle, copy, sqlite3, _datetime
old = _datetime.datetime if hasattr(_datetime, 'datetime') else None
made = old(2020, 5, 5, 1, 2)
now = datetime.datetime.now()
class Mine(datetime.date): pass
db = sqlite3.connect(':memory:')
kept = db.execute('select ?, ?, ?', (made, now.replace(microsecond=0), datetime.date(2020, 1, 1))).fetchone()
print(json.dumps([isinstance(made, datetime.datetime), isinstance(made, datetime.date), isinstance(made.date(), datetime.date), isinstance(made.date(), datetime.datetime), isinstance(made.date(), Mine),
 issubclass(datetime.datetime, datetime.date), pickle.loads(pickle.dumps(made)) == made, pickle.loads(pickle.dumps(now)) == now, copy.deepcopy(made) == made, kept[0], kept[2],
 repr(datetime.datetime(2020, 1, 2)), isinstance(Mine.today(), Mine), datetime.datetime.strptime('2020-01-02', '%Y-%m-%d').year]))`);
  assert.deepEqual(got, [true, true, true, false, false, true, true, true, true, '2020-05-05 01:02:00', '2020-01-01', 'datetime.datetime(2020, 1, 2, 0, 0)', true, 2020]);
});

test('Python: a move reaches a program that runs, its own sitecustomize still runs, a child is moved too, and it leaves its mark', { skip }, (t) => {
  const b = bench(t), other = path.join(b.base, 'של הפרויקט');
  mkdirSync(other);
  writeFileSync(path.join(other, 'sitecustomize.py'), 'import builtins\nbuiltins.THEIRS = True\n');
  b.move(0);
  const got = python(b, `
import json, time, subprocess, sys, builtins
first = time.time()
open(${JSON.stringify(b.file)}, 'w', encoding='utf-8').write('{"shift": ${3 * DAY}}')
time.sleep(0.4)
child = float(subprocess.check_output([sys.executable, '-c', 'import time; print(time.time())']))
print(json.dumps([(time.time() - first) * 1000, (child - first) * 1000, getattr(builtins, 'THEIRS', False)]))`, [path.join(b.pack, 'py'), other]);
  near(got[0], 3 * DAY, 'while it runs');
  near(got[1], 3 * DAY, 'a child');
  assert.equal(got[2], true);
  assert.ok(readFileSync(`${b.file}.seen`, 'utf8').includes('"python"'));
});
