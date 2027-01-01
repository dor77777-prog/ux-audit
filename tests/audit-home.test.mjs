// Where the audits of a project are kept, and how a run opens.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { placeOf } from '../skills/ux-audit/scripts/lib/person/store.mjs';
import { audit, bench, finding, nameHere } from './audit-bench.mjs';

test('the home is outside the project, and the same for a worktree of it', (t) => {
  const b = bench(t);
  b.git('init', '-q', '.');
  b.git('commit', '-q', '--allow-empty', '-m', 'x');
  b.git('worktree', 'add', '-q', path.join(b.root, 'copy'));
  const first = b.projectHome();
  assert.ok(first.startsWith(b.home), first);
  assert.equal(b.tool('home', { cwd: path.join(b.root, 'copy') }).trim(), first);
  mkdirSync(path.join(b.project, 'src'));
  assert.equal(b.tool('home', { cwd: path.join(b.project, 'src') }).trim(), first);
  assert.deepEqual(readdirSync(b.project).sort(), ['.git', 'src']);
});

test('the home of a project is the one that the version before gave it', (t) => {
  const b = bench(t, { name: 'מוקד קריאות 2 ' });
  // sha256 of the whole path, six letters of it: what audit.py wrote stays where it is
  assert.match(b.projectHome(), /[\\/]audits[\\/]מוקד-קריאות-2-[0-9a-f]{6}$/);
});

test('one folder has one home, in whatever case its name was typed', (t) => {
  const b = bench(t), typed = path.join(b.root, path.basename(b.project).toUpperCase());
  if (!existsSync(typed)) return t.skip('here MY APP and my app are two folders');
  assert.equal(b.tool('--project', typed, 'home'), b.tool('home'));
});

// a link on the way, or on Windows the short name of a folder (RUNNER~1): a path that was told before the folder was made has to be told the same after it
test('one home is told the same before the shelf of the audits is there and after it', (t) => {
  const b = bench(t), real = path.join(b.root, 'real'), link = path.join(b.root, 'link');
  mkdirSync(real);
  // a junction needs no rights on Windows, and elsewhere the word is passed over
  symlinkSync(real, link, 'junction');
  const env = { UX_AUDITS: path.join(link, 'audits') }, before = b.tool('home', { env });
  mkdirSync(env.UX_AUDITS);
  assert.equal(b.tool('home', { env }), before);
});

test('two projects of one name do not share a home', (t) => {
  const b = bench(t);
  const other = path.join(b.root, 'x', nameHere('my app '));
  mkdirSync(other, { recursive: true });
  assert.notEqual(b.tool('home'), b.tool('home', { cwd: other }));
  assert.equal(b.tool('--project', other, 'home'), b.tool('home', { cwd: other }));
});

test('a project may keep its audits elsewhere, and what was there goes along', (t) => {
  const b = bench(t), run = b.start();
  b.tool('people', 'add', 'נועה', '--role', 'טבחית', '--via', 'הקישור במסמך ההפעלה', '--remove', 'מסך הצוות, הסרה');
  const place = path.join(b.project, '.private', 'ux');
  b.tool('home', '--set', place);
  assert.equal(b.projectHome(), place);
  assert.ok(existsSync(path.join(place, 'runs', path.basename(run), 'audit.json')));
  assert.ok(existsSync(path.join(place, 'people.json')));
  assert.match(b.tool('people', 'list'), /נועה/);
});

test('a folder that holds other things is not taken for a home', (t) => {
  const b = bench(t), place = path.join(b.root, 'full');
  mkdirSync(place);
  writeFileSync(path.join(place, 'letter.txt'), 'x');
  assert.match(b.refused('home', '--set', place), /other things/);
  assert.notEqual(b.projectHome(), place);
});

test('the audits do not move while somebody of the check is in, or asleep: what was said of the places would move away under them', (t) => {
  const b = bench(t), run = b.start(), place = path.join(b.root, 'elsewhere'), hands = path.join(b.root, 'hands'), env = { UX_AUDIT_PERSON_HOME: hands };
  mkdirSync(hands, { mode: 0o700 });
  // somebody of the hands, as their file stands while they are in: their door and their browser run
  const here = (kind, member, at, more) => { const file = path.join(hands, kind, `${placeOf(member, at)}.json`); b.files({ [path.relative(hands, file)]: { member, run: at, ...more } }, hands); return file; };
  const other = here('members', 'zoe', path.join(b.root, 'another', 'runs', 'one'), { since: new Date().toISOString(), doorPid: process.pid, browserPid: process.pid });
  const ann = here('members', 'ann', run, { since: new Date().toISOString(), doorPid: process.pid, browserPid: process.pid });
  const said = b.refused('home', '--set', place, { env });
  assert.match(said, /ann is in.*close ann/s);
  assert.doesNotMatch(said, /zoe/);
  rmSync(ann);
  const ben = here('asleep', 'ben', run, { asleep: true, moved: Date.now() });
  assert.match(b.refused('home', '--set', place, { env }), /ben.*close ben/s);
  assert.ok(existsSync(path.join(run, 'run.json')) && !existsSync(place));
  // one who was left behind by a check that broke off hours ago holds nobody up
  rmSync(ben);
  here('asleep', 'ben', run, { asleep: true, moved: Date.now() - 3 * 3600_000 });
  b.tool('home', '--set', place, { env });
  assert.ok(existsSync(path.join(place, 'runs', path.basename(run), 'run.json')));
  assert.ok(existsSync(other));
});

test('a run has its own folder, its own number and a draft to fill', (t) => {
  const b = bench(t), first = b.start(), second = b.start('quick');
  for (const name of ['plan.md', 'audit.json', 'run.json', 'shots']) assert.ok(existsSync(path.join(first, name)), name);
  assert.notEqual(first, second);
  assert.equal(b.read(path.join(first, 'audit.json')).number, 1);
  assert.equal(b.read(path.join(second, 'audit.json')).number, 2);
  assert.equal(b.read(path.join(second, 'audit.json')).version, 3);
  const said = b.tool('start', '--mode', 'quick', '--language', 'en');
  assert.match(said, /^number: 3$/m);
  assert.match(said, /^next id: U1\b/m);
  assert.match(said, /project\.md/);
});

test('a run keeps the commit and the files of the screens as they were', (t) => {
  const b = bench(t);
  b.git('init', '-q', '.');
  b.files({ 'app/orders/page.tsx': 'export default 1', 'app/orders/total.test.tsx': '1', 'lib/sum.ts': '1' });
  const commit = b.commit();
  b.files({ 'app/menu/page.tsx': 'new and not in git yet' });
  const run = b.start(), kept = b.read(path.join(run, 'run.json'));
  assert.equal(kept.commit, commit);
  assert.deepEqual(kept.screens, ['app/menu/page.tsx', 'app/orders/page.tsx']);
  assert.deepEqual(Object.keys(kept.dirty), ['app/menu/page.tsx']);
  assert.equal(b.read(path.join(run, 'audit.json')).commit, commit);
});

test('a part of the system is checked by its name, and a name is a must', (t) => {
  const b = bench(t);
  assert.match(b.refused('start', '--mode', 'area'), /--area/);
  const run = b.start('area', '--area', 'הזמנות');
  assert.equal(b.read(path.join(run, 'audit.json')).area, 'הזמנות');
});

test('the draft and the papers beside it speak the language that was asked for, and the next run goes on in it', (t) => {
  const b = bench(t), run = b.start('full', '--language', 'he');
  assert.equal(b.read(path.join(run, 'audit.json')).language, 'he');
  assert.match(readFileSync(path.join(run, 'plan.md'), 'utf8'), /תוכנית הבדיקה/);
  assert.match(readFileSync(path.join(b.projectHome(), 'project.md'), 'utf8'), /מה יודעים על הפרויקט הזה/);
  assert.equal(b.read(path.join(b.start('quick'), 'audit.json')).language, 'he');
  const c = bench(t);
  assert.match(readFileSync(path.join(c.start('full', '--language', 'en'), 'plan.md'), 'utf8'), /The plan of the audit/);
});

test('the first run does not guess in which language its person reads', (t) => {
  const b = bench(t);
  assert.match(b.refused('start', '--mode', 'full'), /--language he.*--language en/s);
  assert.equal(existsSync(path.join(b.projectHome(), 'runs')), false, 'and nothing was opened');
  b.tool('start', '--mode', 'full', '--language', 'he');
  assert.match(b.tool('start', '--mode', 'quick'), /^language: he$/m);
});

test('the next run is told what is open, what was refused, and who is still there from last time', (t) => {
  const b = bench(t);
  b.whole(audit());
  let said = b.tool('start', '--mode', 'retest', '--language', 'en');
  assert.match(said, /open:\n.*U1 P1 כתוב נשמר ולא נשמר/);
  assert.match(said, /^next id: U2\b/m);
  b.tool('settle', 'U1', 'refused', 'ככה סוכם');
  b.tool('people', 'add', 'נועה', '--role', 'טבחית', '--via', 'הקישור במסמך ההפעלה', '--remove', 'מסך הצוות, הסרה');
  said = b.tool('start', '--mode', 'full');
  assert.match(said, /do not raise again[^\n]*\n.*U1.*ככה סוכם/);
  assert.match(said, /people that exist[^\n]*\n.*נועה/);
});

test('what a person decided is written, and a wrong word is refused', (t) => {
  const b = bench(t);
  b.whole(audit());
  assert.match(b.refused('settle', 'U9', 'fixed', 'x'), /U9/);
  assert.match(b.refused('settle', 'U1', 'gone', 'x'), /fixed, accepted, refused/);
  assert.match(b.refused('settle', 'U1', 'fixed'), /why/);
  assert.match(b.tool('status'), /U1/);
  b.tool('settle', 'U1', 'accepted', 'אחרי החג');
  assert.doesNotMatch(b.tool('status'), /U1 P1/);
});

test('an audit that was filled by the version before is known to this one', (t) => {
  const b = bench(t), home = b.projectHome();
  mkdirSync(home, { recursive: true });
  writeFileSync(path.join(home, 'ledger.json'), JSON.stringify({
    version: 1,
    findings: { U3: { title: 'ישן', priority: 'P2', state: 'open', first: '2026-12-01-0900-full', last: '2026-12-01-0900-full' } },
    runs: [{ run: '2026-12-01-0900-full', build: '0.3', results: { pass: 1 } }],
  }));
  const said = b.tool('start', '--mode', 'quick', '--language', 'en');
  assert.match(said, /U3 P2 ישן/);
  assert.match(said, /^next id: U4\b/m);
  assert.match(said, /^number: 2$/m);
});

test('a ledger that cannot be read is said, and is not written over', (t) => {
  const b = bench(t), home = b.projectHome();
  mkdirSync(home, { recursive: true });
  writeFileSync(path.join(home, 'ledger.json'), '{"findings": ');
  assert.match(b.refused('start', '--mode', 'quick'), /ledger\.json/);
  assert.equal(readFileSync(path.join(home, 'ledger.json'), 'utf8'), '{"findings": ');
});

test('findings keep the order of their weight and number', (t) => {
  const b = bench(t);
  b.whole(audit({ findings: [finding({ id: 'U10', title: 'עשר', priority: 'P2' }), finding({ id: 'U9', title: 'תשע', priority: 'P2' }), finding({ id: 'U1', priority: 'P1' })] }));
  assert.match(b.tool('status'), /U1 [^]*U9 [^]*U10 /);
});
