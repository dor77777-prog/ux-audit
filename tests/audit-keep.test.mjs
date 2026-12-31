// A business of the check that stays open for the round after each update: the question, what is kept of it and what is not, and how it comes back to be closed.
import assert from 'node:assert/strict';
import { appendFileSync, chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { audit, bench } from './audit-bench.mjs';
import { makePage } from '../skills/ux-audit/scripts/lib/page.mjs';
import { atTheDoor, keepState, noteUnread } from '../skills/ux-audit/scripts/lib/person/business.mjs';
import { insideOfRun } from '../skills/ux-audit/scripts/lib/space.mjs';
import { levelOf } from '../skills/ux-audit/scripts/lib/real.mjs';

const APP = 'https://app.example', NAME = 'מרפאת בדיקה 7', SECRET = 'kT4!mzQp7wXe2Rna', YES = 'the owner chose to leave it open, in the chat';
const ran = (t) => { const b = bench(t); return { b, run: b.start() }; };
const runFile = (run) => path.join(run, 'run.json');
const spaceIn = (b, run, at = APP) => b.read(runFile(run)).places[at].space;
const open = (b, ...more) => b.tool('space', 'open', APP, '--name', NAME, '--by', 'POST /api/signup', '--apart', 'orders.js 12: no business reaches another', '--says', 'the owner said yes, in the chat', ...more);
/** What the hands write once the product showed the business. */
const opened = (b, run, more = {}) => { const about = b.read(runFile(run)); Object.assign(about.places[APP].space, { opened: '2026-12-30T08:00:00.000Z', number: '71', names: ['bdika7'], ...more }); b.files({ 'run.json': about }, run); };
const wrote = (run, row) => appendFileSync(path.join(run, 'made.jsonl'), `${JSON.stringify({ at: '2026-12-30T09:00:00Z', ...row })}\n`);
const LEAK = { space: APP, leak: 'visit older', id: '900', what: 'GET /api/history', by: 'a1' };
const knows = (b, run, member, ...rows) => b.files({ [`people/${member}/inside.jsonl`]: rows.map((r) => `${JSON.stringify([APP, ...r])}\n`).join('') }, run);
const inHome = (b, ...at) => path.join(b.projectHome(), ...at);
const keptFiles = (b) => (existsSync(inHome(b, 'spaces')) ? readdirSync(inHome(b, 'spaces')).filter((f) => f.endsWith('.json')) : []);
const keptOf = (b) => b.read(inHome(b, 'spaces', keptFiles(b)[0]));
/** A business in which the check worked: somebody signed up and has a made password, and it learnt a few things there. */
function lived(t, ...more) {
  const { b, run } = ran(t);
  open(b, ...more);
  opened(b, run);
  b.files({ 'passwords.json': { owner: SECRET } }, run);
  knows(b, run, 'a1', ['used', 'POST /api/signup'], ['since', '1767081600000'], ['own', '71', 'clinic'], ['in', '1767081600000'], ['text', 'dana levi']);
  return { b, run };
}
const keep = (b, ...more) => b.tool('space', 'keep', APP, '--says', YES, ...more);

test('a business that stays open is an end for this run: the report is made, tidy tidies, start does not warn, and the hands only look from then on', (t) => {
  const { b, run } = lived(t);
  b.fill(run, audit());
  assert.match(b.refused('check'), new RegExp(`${NAME}.*is still open.*space keep`));
  assert.match(keep(b), new RegExp(`${NAME}.*stays open`));
  assert.equal(levelOf(run, APP).level, 'look');
  assert.deepEqual(Object.keys(spaceIn(b, run).kept), ['at', 'says']);
  assert.equal(spaceIn(b, run).kept.says, YES);
  b.tool('report', run);
  assert.deepEqual(b.read(path.join(run, 'audit.json')).place.spaces, [{ name: NAME, number: '71', kept: YES }]);
  b.tool('tidy', run);
  assert.ok(!existsSync(path.join(run, 'passwords.json')) && !existsSync(path.join(run, 'people')), 'tidy takes what the people left');
  const said = b.tool('start', '--mode', 'quick');
  assert.doesNotMatch(said, /WARNING/);
  assert.match(said, new RegExp(`^${NAME.replace(/^/, '"')}" at ${APP} stays open since \\S+ .*audit\\.mjs space back ${APP} --name`, 'm'));
});

test('the page says that it stays open, for what, and how one ends it, in both languages', (t) => {
  const { b, run } = lived(t), plain = (html) => html.replace(/<style[^]*?<\/style>|<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/\s+/g, ' ');
  keep(b);
  b.fill(run, audit());
  b.tool('report', run);
  const he = plain(b.page(run)), { place } = b.read(path.join(run, 'audit.json')), en = plain(makePage(audit({ language: 'en', place }), { picture: () => ({ width: 1, height: 1, data: '' }) }));
  assert.match(he, /ועבדה רק בתוכו\. הוא נשאר פתוח, כמו שביקשתם, .*אחרי כל עדכון\./);
  assert.match(he, new RegExp(`מה שנשאר שם העסק "${NAME}" \\(מספר 71\\): .*לסגור אותו מספיק לכתוב`));
  assert.match(en, /worked only inside it\. It was left open, as you asked, .*after each update\./);
  assert.match(en, /What stayed there The business .*\(number 71\): .*To close it, it is enough to write/);
  assert.doesNotMatch(he + en, /בסוף העסק נסגר|At the end it was closed/);
});

test('what is kept of it: the business, what was learnt there, the passwords, and who asked for it', (t) => {
  const { b, run } = lived(t, '--also', 'https://api.app.example');
  b.tool('place', APP, '--reads', 'POST /visits/data', '--says', 'visits.js, line 40');
  b.tool('space', 'allow', APP, 'POST /api/invoices', '--says', 'lib/invoices.js:12');
  knows(b, run, 'b2', ['used', 'POST /api/signup'], ['own', '71', 'clinic'], ['shown', '88', 'visit'], ['locked', '900', 'visit', 'older'], ['other', '3', 'clinic'], ['heard', '6f1c2a52-9a1e-4f0e-8a51-0c3b7c1d2e3f'], ['unsure', '91', 'visit'], ['out', '1767081700000'], ['refused', 'x'], ['opened', '2026-12-30T08:00:00.000Z'], ['state', 'abc'], ['tries', '1']);
  wrote(run, { origin: APP, taken: '050-0000417' });
  keep(b);
  const kept = keptOf(b), { memory, at, ...rest } = kept;
  assert.match(at, /^20/);
  assert.deepEqual(rest, {
    address: APP, name: NAME, number: '71', names: ['bdika7'], also: ['https://api.app.example'], by: 'POST /api/signup', opened: '2026-12-30T08:00:00.000Z', says: YES, run: path.basename(run),
    allow: [{ what: 'POST /api/invoices', says: 'lib/invoices.js:12' }], reads: ['POST /visits/data'], taken: ['050-0000417'], leaks: [], passwords: { owner: SECRET }, states: {}, said: 'the owner said yes, in the chat', apart: 'orders.js 12: no business reaches another',
  });
  assert.deepEqual(memory, [['used', 'POST /api/signup'], ['since', '1767081600000'], ['own', '71', 'clinic'], ['text', 'dana levi'], ['shown', '88', 'visit'], ['locked', '900', 'visit', 'older'], ['other', '3', 'clinic'], ['heard', '6f1c2a52-9a1e-4f0e-8a51-0c3b7c1d2e3f']]);
});

test('a yes for the check is no yes for rounds that nobody watches: what sends and what ends the plan is left out, and it is said', (t) => {
  const { b } = lived(t);
  b.tool('space', 'allow', APP, 'POST /api/invoices, POST /api/visits/*/message, POST /api/invoices/*/send, sendReminder, POST /api/plan, cancelSubscription', '--says', 'the yes of the owner');
  const said = keep(b);
  assert.deepEqual(keptOf(b).allow.map((a) => a.what), ['POST /api/invoices']);
  assert.match(said, /left out.*POST \/api\/visits\/\*\/message.*POST \/api\/invoices\/\*\/send.*sendReminder.*POST \/api\/plan.*cancelSubscription/);
});

test('the name of a page stays with a business that stays, in any language, also where it sounds like an act, and is there again when it comes back', (t) => {
  const { b, run } = lived(t), PAGES = ['PAGE השיעורים שלי', 'PAGE My messages', 'PAGE Send reminders', 'PAGE Billing', 'PAGE My plan'];
  b.tool('space', 'allow', APP, PAGES.join(', '), '--says', 'menu.js:91');
  b.tool('space', 'allow', APP, 'POST /api/plan', '--says', 'the yes of the owner');
  assert.match(keep(b), /left out(?!.*PAGE).*POST \/api\/plan/);
  assert.deepEqual(keptOf(b).allow.map((a) => a.what), PAGES);
  b.fill(run, audit());
  b.tool('report', run);
  const later = b.start('quick');
  b.tool('space', 'back', APP, '--name', NAME, '--run', later);
  assert.deepEqual(b.read(path.join(later, 'run.json')).places[APP].space.allow.map((a) => a.what), PAGES);
});

test('the file is for this user alone, also where something wider stood there before, and it moves with the home', { skip: process.platform === 'win32' ? 'Windows has no such rights' : false }, (t) => {
  const { b, run } = lived(t), rights = (file) => (statSync(file).mode & 0o777).toString(8);
  mkdirSync(inHome(b, 'spaces'));
  chmodSync(inHome(b, 'spaces'), 0o755);
  keep(b);
  const [name] = keptFiles(b);
  assert.deepEqual([rights(inHome(b, 'spaces')), rights(inHome(b, 'spaces', name))], ['700', '600']);
  b.tool('space', 'back', APP, '--name', NAME);
  assert.equal(rights(path.join(run, 'passwords.json')), '600');
  assert.equal(keptFiles(b).length, 0);
  writeFileSync(inHome(b, 'spaces', name), '{}', { mode: 0o644 });
  keep(b);
  assert.equal(rights(inHome(b, 'spaces', name)), '600');
  b.tool('home', '--set', path.join(b.root, 'elsewhere'));
  assert.equal(inHome(b), path.join(b.root, 'elsewhere'));
  assert.deepEqual([keptOf(b).name, rights(inHome(b, 'spaces')), rights(inHome(b, 'spaces', name))], [NAME, '700', '600']);
});

test('it is refused where nobody got in, while a leak was not looked at, without a yes, and where a given one is over; and nothing is kept then', (t) => {
  const { b, run } = ran(t), no = (why, ...more) => { assert.match(b.refused('space', 'keep', APP, ...(more.length ? more : ['--says', YES])), why); assert.deepEqual(keptFiles(b), []); };
  no(/no business of the check/);
  open(b);
  no(/was not opened.*space failed/s);
  opened(b, run);
  no(/--says/, '--run', run);
  no(/--says/, '--says', ' ');
  wrote(run, LEAK);
  no(/one business was seen in another.*space looked/s);
  assert.equal(spaceIn(b, run).kept, undefined);
  b.tool('space', 'looked', APP, '--says', 'routes/history.js:4 asks for no clinic');
  keep(b);
  assert.deepEqual(keptOf(b).leaks.map((l) => [l.leak, l.id, l.what, l.looked]), [['visit older', '900', 'GET /api/history', 'routes/history.js:4 asks for no clinic']]);
  assert.match(b.refused('space', 'gone', APP, 'closed'), /stays open.*space back/s);
  assert.match(b.refused('space', 'keep', APP, '--says', YES), /stays open/);
});

const give = (b, run, until) => { b.files({ 'given.txt': 'Noa Bar, manager, 050-1111321\nYossi Cohen\tfront desk\tyossi@studio.invalid\n' }, run); return b.tool('space', 'given', APP, '--name', NAME, '--people', path.join(run, 'given.txt'), '--says', 'whoever builds the system gave it', '--apart', 'orders.js 12: no business reaches another', '--alone', 'whoever gave it', '--until', until); };
test('one that was given stays as well, with its people and its last hour; after that hour it is not kept', (t) => {
  const { b, run } = ran(t);
  give(b, run, '2099-01-01T00:00:00Z');
  assert.match(b.refused('space', 'keep', APP, '--says', YES), /nobody of the check got into/);
  opened(b, run);
  keep(b);
  assert.deepEqual(keptOf(b).given, { people: [{ name: 'Noa Bar', role: 'manager', phone: '050-1111321' }, { name: 'Yossi Cohen', role: 'front desk', mail: 'yossi@studio.invalid' }], alone: 'whoever gave it', until: '2099-01-01T00:00:00Z' });
  b.tool('space', 'back', APP, '--name', NAME);
  b.tool('space', 'returned', APP, 'it was switched off');
  give(b, run, '2020-01-01T00:00:00Z');
  opened(b, run);
  assert.match(b.refused('space', 'keep', APP, '--says', YES), /is over.*space returned/s);
});

test('the state of somebody who was in goes along, the last one of a name, and of nobody else', (t) => {
  const { b, run } = lived(t), state = (sid) => JSON.stringify({ cookies: [{ name: 'sid', value: sid }], origins: [] });
  const save = (member, file, sid, isIn) => { b.files({ [file]: state(sid) }, run); keepState({ run, member, isIn }, path.join(run, file)); };
  for (const member of ['b2', 'c3']) knows(b, run, member, ['in', '1767081600000']);
  save('a1', 'owner.json', 'one', [APP]);
  save('b2', 'results/front desk.json', 'two', [APP]);
  save('c3', 'stranger.json', 'three', []);
  save('a1', 'owner.json', 'four', [APP]);
  /* another file came in its place: nothing says any more who that is */
  save('b2', 'gone.json', 'five', [APP]);
  b.files({ 'gone.json': state('six') }, run);
  const said = keep(b);
  assert.deepEqual(Object.fromEntries(Object.entries(keptOf(b).states).map(([k, v]) => [k, v.cookies[0].value])), { 'owner.json': 'four', 'front desk.json': 'two' });
  assert.match(said, /front desk\.json/);
  assert.doesNotMatch(said, /four|two/);
});

test('where nobody has a way in that is kept, it is said, for no round can be played there', (t) => {
  const { b, run } = ran(t);
  open(b);
  opened(b, run);
  assert.match(keep(b), /nobody.*come in/);
});

test('one that was kept before anybody was asked whether businesses reach each other there comes back with that word, or only to be closed', (t) => {
  const { b } = lived(t); keep(b);
  const file = inHome(b, 'spaces', keptFiles(b)[0]), { apart, ...older } = b.read(file); writeFileSync(file, JSON.stringify(older));
  assert.match(apart, /no business reaches/);
  const first = b.start('quick');
  assert.match(b.refused('space', 'back', APP, '--name', NAME, '--run', first), /order, book, bid or write to another.*--apart.*--closing/s);
  assert.equal(b.read(path.join(first, 'run.json')).places?.[APP], undefined);
  assert.equal(keptFiles(b).length, 1);
  assert.match(b.tool('space', 'back', APP, '--name', NAME, '--closing', '--run', first), /only to close it: nobody works there/);
  /* said when it comes back it is kept with it, and nothing more is asked */
  b.tool('space', 'keep', APP, '--says', 'x', '--run', first);
  const second = b.start('quick'), said = b.tool('space', 'back', APP, '--name', NAME, '--apart', 'orders.js 12', '--run', second);
  assert.doesNotMatch(said, /only to close it/);
  b.tool('space', 'keep', APP, '--says', 'x', '--run', second);
  assert.equal(b.read(inHome(b, 'spaces', keptFiles(b)[0])).apart, 'orders.js 12');
});

test('it comes back into a later run as it was, with its passwords and what was learnt, and is closed like any other', (t) => {
  const { b, run } = lived(t);
  b.tool('space', 'allow', APP, 'POST /api/invoices', '--says', 'lib/invoices.js:12');
  knows(b, run, 'b2', ['shown', '88', 'visit'], ['locked', '900', 'visit', 'older']);
  wrote(run, LEAK);
  wrote(run, { origin: APP, taken: '050-0000417' });
  b.tool('space', 'looked', APP, '--says', 'routes/history.js:4');
  b.tool('place', APP, '--ours', '10-000-9**, 050-1111111', '--says', 'the phone of the person');
  keep(b);
  b.fill(run, audit());
  b.tool('report', run);
  b.tool('tidy', run);
  const later = b.start('quick');
  assert.match(b.refused('space', 'back', APP, '--name', 'another 8'), new RegExp(`${NAME}`));
  assert.match(b.tool('space', 'back', APP, '--name', NAME), new RegExp(`${NAME}.*space gone`, 's'));
  const at = levelOf(later, APP), space = spaceIn(b, later);
  assert.deepEqual([at.level, at.space.home, at.space.name, at.space.by, at.space.allow, at.space.leaks, at.space.looked, at.ours], ['space', APP, NAME, ['POST /api/signup'], ['POST /api/invoices'], ['visit older'], ['visit older'], ['10-000-9**', '050-1111111']]);
  assert.deepEqual([space.number, space.names, space.opened, space.kept], ['71', ['bdika7'], '2026-12-30T08:00:00.000Z', undefined]);
  assert.deepEqual(b.read(path.join(later, 'passwords.json')), { owner: SECRET });
  const rows = insideOfRun(later).flatMap((m) => m.rows);
  for (const row of [['used', 'POST /api/signup'], ['since', '1767081600000'], ['locked', '900', 'visit', 'older'], ['text', 'dana levi']]) assert.ok(rows.some((r) => JSON.stringify(r) === JSON.stringify([APP, ...row])), row.join(' '));
  assert.deepEqual(keptFiles(b), [], 'there is one of it, and it is in the run');
  assert.match(b.refused('check', later), new RegExp(`${NAME}.*is still open`));
  b.tool('space', 'gone', APP, 'signing in says that there is no such clinic');
  assert.doesNotMatch(b.tool('start', '--mode', 'quick'), new RegExp(NAME));
});

test('a state that was kept comes back as a file of the run, for this user alone', (t) => {
  const { b, run } = lived(t);
  b.files({ 'owner.json': { cookies: [], origins: [] } }, run);
  keepState({ run, member: 'a1', isIn: [APP] }, path.join(run, 'owner.json'));
  keep(b);
  const later = b.start('quick');
  const said = b.tool('space', 'back', APP, '--name', NAME, '--run', later), [, file] = /(\S+owner\.json)/.exec(said) ?? [];
  assert.ok(file && file.startsWith(later) && existsSync(file), said);
  if (process.platform !== 'win32') assert.equal(statSync(file).mode & 0o777, 0o600);
});

test('what a browser could not read stays in the state that it saved, through a business that stays and one that comes back; where nobody could hear, or nothing is said, it is taken for unread', async (t) => {
  const { b, run } = lived(t), file = path.join(run, 'owner.json'), places = { [APP]: { level: 'space', space: { home: APP, name: NAME } } }, at = (f, r = run) => atTheDoor({ run: r }, places, f).unread;
  const save = async (who, ask) => { b.files({ 'owner.json': { cookies: [], origins: [] } }, run); await noteUnread(who, places, file, ask); return at(file); };
  assert.deepEqual(await save({ unread: [] }, async () => ({ sent: [] })), []);
  assert.deepEqual(await save({ unread: [] }, async () => { throw new Error('the browser is gone'); }), [APP]);
  assert.deepEqual(await save({ unread: [] }, async () => ({ dialog: {} })), [APP]);
  assert.deepEqual(await save({ unread: [], dialog: {} }, async () => ({ sent: [] })), [APP]);
  assert.deepEqual(await save({ unread: [APP] }, async () => ({ sent: [] })), [APP]);
  keepState({ run, member: 'a1', isIn: [APP] }, file);
  b.files({ 'plain.json': { cookies: [], origins: [] } }, run);
  assert.deepEqual(at(path.join(run, 'plain.json')), [APP]);
  keep(b);
  assert.deepEqual(keptOf(b).states['owner.json'].uxAudit, { unread: [APP] });
  const later = b.start('quick'), [, back] = /(\S+owner\.json)/.exec(b.tool('space', 'back', APP, '--name', NAME, '--run', later)) ?? [];
  assert.deepEqual(at(back, later), [APP]);
});

test('it does not come back over a business that is open there, nor over another password of the same name; then nothing changes', (t) => {
  const { b, run } = lived(t);
  keep(b);
  b.fill(run, audit());
  b.tool('report', run);
  const later = b.start('quick'), was = () => [readFileSync(runFile(later), 'utf8'), readFileSync(inHome(b, 'spaces', keptFiles(b)[0]), 'utf8')], back = () => b.refused('space', 'back', APP, '--name', NAME);
  assert.match(b.refused('space', 'open', APP, '--name', NAME, '--by', 'POST /api/signup', '--apart', 'orders.js 12: no business reaches another', '--says', 'yes'), /stays open.*another name/s);
  b.tool('space', 'open', APP, '--name', 'מרפאת בדיקה 8', '--by', 'POST /api/signup', '--apart', 'orders.js 12: no business reaches another', '--says', 'yes');
  let before = was();
  assert.match(back(), /מרפאת בדיקה 8.*one at a time/s);
  assert.deepEqual(was(), before);
  b.tool('space', 'failed', APP, '--at', 'closed', '--says', 'x');
  b.files({ 'passwords.json': { owner: 'aB3!another' } }, later);
  before = was();
  const said = back();
  assert.match(said, /"owner".*a run of its own/s);
  assert.doesNotMatch(said, /aB3|kT4/);
  assert.deepEqual(was(), before);
  assert.deepEqual(b.read(path.join(later, 'passwords.json')), { owner: 'aB3!another' });
  assert.match(b.refused('space', 'back', 'https://other.example', '--name', NAME), /stays open.*https:\/\/app\.example/s);
});

test('nothing that is said of it holds a password', (t) => {
  const { b, run } = lived(t), said = [];
  const say = (...args) => { const r = b.raw(...args); said.push(r.stdout, r.stderr); return r.status; };
  assert.equal(say('space', 'keep', APP, '--says', YES), 0);
  say('space');
  say('space', 'keep', APP, '--says', YES);
  say('start', '--mode', 'quick');
  say('space', 'back', APP, '--name', 'x', '--run', run);
  assert.equal(say('space', 'back', APP, '--name', NAME, '--run', run), 0);
  say('space', '--run', run);
  assert.ok(said.join('').length > 500);
  assert.doesNotMatch(said.join(''), /kT4/);
});

test('space alone says of a run in which it stayed that it stays, since when, and how one closes it; also where no run is left', (t) => {
  const { b, run } = lived(t);
  keep(b);
  const line = new RegExp(`"${NAME}" at ${APP} stays open since 2026-12-30.*space back ${APP} --name "${NAME}"`);
  assert.match(b.tool('space'), line);
  rmSync(run, { recursive: true });
  assert.match(b.tool('space'), line);
});

const ask = (b, language, ...more) => b.tool('space', 'ask', '--keep', APP, '--language', language, ...more);
test('the question is asked once at the end: closing comes first and is what happens when nobody answers, and it says what stays and when it begins to cost', (t) => {
  const { b, run } = ran(t);
  assert.match(b.refused('space', 'ask', '--keep', APP), /no business of the check/);
  open(b);
  assert.match(b.refused('space', 'ask', '--keep', APP), /was not opened/);
  opened(b, run);
  const he = ask(b, 'he', '--costs', 'ב־14 בינואר'), rows = he.trim().split('\n');
  assert.match(rows[0], /^header: .{2,12}$/);
  assert.match(rows[1], new RegExp(`^question: .*"${NAME}".*ב־14 בינואר.*\\?$`));
  assert.match(rows[1], /הסיסמאות.*במחשב הזה/);
  assert.match(rows[2], /^1\. לסגור.*\(מומלץ\): .*אם לא תענו/);
  assert.match(rows[3], /^2\. להשאיר.*: .*אחרי כל עדכון.*הודעות/);
  assert.equal(rows.length, 4);
  assert.doesNotMatch(he.replace(/^(header|question): /gm, ''), /[A-Za-z{}]/);
  assert.doesNotMatch(he, /שרת|בקוד|פונקצי|ממשק|סבב|מוסך/);
  assert.match(ask(b, 'he', '--costs', 'nothing'), /לא עולה כסף/);
  assert.match(ask(b, 'he'), /לא מצאנו אם/);
  const en = ask(b, 'en', '--costs', 'on 14 January');
  assert.match(en, /on 14 January/);
  assert.match(en, /^1\. Close it.*recommended.*if you do not answer/m);
  assert.doesNotMatch(en, /[{}]|undefined/);
  wrote(run, LEAK);
  assert.match(b.refused('space', 'ask', '--keep', APP), /space looked/);
  assert.match(b.refused('space', 'ask', '--costs', 'nothing', '--name', NAME, '--sets', 'nothing', '--sends', 'nothing'), /--costs.*--keep/s);
});

test('of a business that was given, closing is asking whoever gave it, and leaving it open says until when', (t) => {
  const { b, run } = ran(t);
  give(b, run, '2099-01-01T12:00:00Z');
  opened(b, run);
  assert.match(ask(b, 'he'), /^1\. .*מי שהכין/m);
  assert.match(ask(b, 'en'), /^1\. .*whoever prepared it/im);
  assert.match(ask(b, 'en'), /1 January 2099/);
  /* an hour that was said in words is told in these words */
  b.tool('space', 'returned', APP, 'switched off');
  give(b, run, 'the end of the month');
  opened(b, run);
  assert.match(ask(b, 'en'), /open until the end of the month\./);
});
