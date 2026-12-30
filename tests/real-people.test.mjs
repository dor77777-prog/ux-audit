// Real people beside the simulated ones: jobs that give nothing away, what came back beside the findings, and a shop's own numbers.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { SKILL, audit, bench, finding, scenario } from './audit-bench.mjs';

const OURS = path.join(SKILL, '..', 'real-people'), PEOPLE = path.join(OURS, 'scripts', 'people.mjs');

/** One finished run of an office that takes calls, and the tool of real people beside it. */
function office(t, data = calls(), cards = {}) {
  const b = bench(t), run = b.whole(data);
  b.files(Object.fromEntries(Object.entries(cards).map(([id, jobs]) => [`cards/${id}.md`, `ID: ${id}\nWho: somebody\nJobs, in their own words, each with the name it is opened by:\n${jobs.map((j, i) => `${i + 1}. job-${i + 1}: "${j}"`).join('\n')}\nPatience for each job: 60 moves.\n`])), run);
  const ask = (...args) => {
    const r = spawnSync(process.execPath, [PEOPLE, ...args.map(String)], { encoding: 'utf8', cwd: b.project, env: { ...process.env, UX_AUDITS: b.home, UX_CLAUDE: '' } });
    assert.doesNotMatch(r.stderr, /\n\s+at .+:\d+:\d+/, 'it fell instead of refusing');
    return { ok: r.status === 0, said: r.stdout + r.stderr };
  };
  const file = (name) => path.join(run, 'results', 'real-people', name);
  return {
    b, run, ask, file, read: (name) => JSON.parse(readFileSync(file(name), 'utf8')),
    /** What the lead changes in the jobs before the page is made. */
    edit(act) { const all = this.read('jobs.json'); act(all); writeFileSync(file('jobs.json'), JSON.stringify(all)); return all; },
    fine(...args) { const r = ask(...args, ...(args.length === 1 ? [run] : [])); assert.ok(r.ok, r.said); return r.said; },
    refused(...args) { const r = ask(...args, ...(args.length === 1 ? [run] : [])); assert.ok(!r.ok, `was expected to refuse: ${r.said}`); return r.said; },
  };
}

const calls = (more = {}) => audit({
  scenarios: [
    scenario({ id: 'P1-A', goal: 'דיירת על הקו, אין לה מים חמים. לרשום ולשלוח מישהו', findings: ['U1'] }),
    scenario({ id: 'P1-B', goal: 'דיירת על הקו, אין לה מים חמים. לרשום ולשלוח מישהו', findings: ['U2'] }),
    scenario({ id: 'S2', role: 'טכנאי', goal: 'להודיע למשרד שיש בעיה', findings: ['U3', 'U4', 'U5'] }),
    scenario({ id: 'S3', goal: 'למצוא קריאה מלפני שבוע, לפי טלפון', status: 'pass', findings: [] }),
  ],
  findings: [
    finding({ from: undefined }),
    finding({ id: 'U2', priority: 'P2', title: 'אין איפה לכתוב מספר שני', where: 'קריאה חדשה, "טלפון"', fix: 'שדה לטלפון נוסף.' }),
    finding({ id: 'U3', title: 'איש אינו מתבשר', where: 'המשלוחים שלי, "יש בעיה"', fix: 'סימן אצל המוקדנית.' }),
    finding({ id: 'U4', kind: 'access', title: 'במקלדת אי אפשר להגיע' }),
    finding({ id: 'U5', kind: 'growth', title: 'עם מאה שורות הדף איטי' }),
  ],
  ...more,
});

test('the jobs come from what was asked before anybody played: one for a group, the heavy first, and none where nothing was found', (t) => {
  const o = office(t);
  o.fine('draft', o.run);
  const { jobs, place } = o.read('jobs.json');
  assert.deepEqual(jobs.map((j) => [j.id, j.who, j.say, j.of]), [
    ['J1', 'מוקדנית', 'דיירת על הקו, אין לה מים חמים. לרשום ולשלוח מישהו', ['P1-A', 'P1-B']],
    ['J2', 'טכנאי', 'להודיע למשרד שיש בעיה', ['S2']],
  ]);
  assert.deepEqual(jobs[0].findings, ['U1', 'U2'], 'what any of the group met');
  assert.deepEqual(jobs[1].findings, ['U3'], 'nobody at a job meets what is of the keyboard alone, or of a hundred lines');
  assert.equal(place, '…');
  assert.ok(jobs.every((j) => j.ready === '…'), 'what has to be there before is nobody\'s guess');
});

test('a card says each job by itself, and then which finding came of which is not guessed', (t) => {
  const o = office(t, calls(), { S2: ['אין מי שיפתח. (תן לו דקה, עם wait) שבמשרד ידעו', 'סיימתי, שירשמו'] });
  const said = o.fine('draft', o.run), jobs = o.read('jobs.json').jobs.filter((j) => j.of.includes('S2'));
  assert.deepEqual(jobs.map((j) => j.say), ['אין מי שיפתח. שבמשרד ידעו', 'סיימתי, שירשמו'], 'a remark to the tester is no part of a job');
  for (const j of jobs) assert.deepEqual([j.findings, j.maybe], ['…', ['U3']]);
  assert.match(said, /J2[^]*maybe/);
  assert.equal(said.split('איש אינו מתבשר').length, 2, 'the same list is not told again under every job of one person');
  assert.match(o.refused('page', o.run), /J2\.findings/);
});

test('what was mended is asked of nobody, and with nothing left there is no job', (t) => {
  const o = office(t);
  const data = o.b.read(path.join(o.run, 'audit.json'));
  for (const f of data.findings) f.state = 'fixed';
  writeFileSync(path.join(o.run, 'audit.json'), JSON.stringify(data));
  assert.match(o.refused('draft', o.run), /no job/);
});

test('a draft that the lead worked on is not written over', (t) => {
  const o = office(t);
  o.fine('draft', o.run);
  o.edit((all) => { all.place = 'העותק לניסיון'; });
  assert.match(o.refused('draft', o.run), /jobs\.json is there already/);
  assert.equal(o.read('jobs.json').place, 'העותק לניסיון');
  o.fine('draft', o.run, '--again');
  assert.equal(o.read('jobs.json').place, '…');
});

test('no run was named: it is the last one that has a report, also when another was begun after it', (t) => {
  const o = office(t);
  o.b.start('quick');
  const r = o.ask('draft');
  assert.ok(r.ok, r.said);
  assert.ok(r.said.includes(path.join(path.basename(o.run), 'results', 'real-people', 'jobs.json')), r.said);
  assert.ok(existsSync(o.file('jobs.json')));
});

test('a run without its report has nothing to ask of people yet', (t) => {
  const o = office(t), open = o.b.start('quick');
  assert.match(o.refused('draft', open), /report/);
});

/** A run whose jobs are finished but for what the test changes. */
function ready(t, change = () => {}, data = calls()) {
  const o = office(t, data);
  o.fine('draft', o.run);
  o.edit((all) => {
    all.place = 'העותק לניסיון, במחשב של המשרד';
    for (const j of all.jobs) j.ready = '';
    if (all.jobs[1]) all.jobs[1].say = 'אתה אצל הדיירת ואף אחד לא פותח. שבמשרד ידעו';
    change(all);
  });
  return o;
}

test('no page is made while something is open, and everything that is open is said at once', (t) => {
  const o = ready(t, (all) => { all.place = '…'; all.jobs[0].ready = '…'; all.jobs[1].findings = ['U99']; });
  const said = o.refused('page', o.run);
  for (const at of [/place/, /J1\.ready/, /U99/]) assert.match(said, at);
  assert.ok(!existsSync(o.file('real-people.html')));
});

test('words that stand on the screen are not said to a person, unless it is said why', (t) => {
  const of = (say, change = () => {}) => ready(t, (all) => { all.jobs[1].say = say; change(all.jobs[1]); });
  assert.match(of('להודיע למשרד שיש בעיה').refused('page'), /J2\.say: "יש בעיה" stands on the screen/);
  of('להודיע למשרד שיש בעיה', (j) => { j.kept = { 'יש בעיה': 'כך כולם אומרים, ואין לזה מילה אחרת' }; }).fine('page');
  // the name of a button is one, whichever finding it was written down in
  const other = calls();
  other.findings[0].where = 'כרטיס קריאה, "לשלוח טכנאי"';
  assert.match(ready(t, (all) => { all.jobs[1].say = 'אתה אצל הדיירת ואין לך מפתח. לשלוח טכנאי אחר'; }, other).refused('page'), /J2\.say: "לשלוח טכנאי" stands on the screen/);
  // one word alone is a word of the work as well: it is told, and nobody is held up
  const one = ready(t, (all) => { all.jobs[0].say = 'דיירת על הקו, אין לה מים חמים. לרשום טלפון ולשלוח מישהו'; });
  assert.match(one.fine('page', one.run), /J1.*"טלפון"/);
});

test('a hint that came in with the rewriting is seen: it stands in the finding, and in no job as it was played', (t) => {
  const o = ready(t, (all) => { all.jobs[0].say = 'דיירת על הקו, אין לה מים חמים. לרשום, ולוודא שהשמירה לא נכשלה'; });
  const said = o.refused('page', o.run);
  assert.match(said, /J1\.say: "שהשמירה".*U1/);
  assert.match(said, /"נכשלה"/);
});

test('a job is heard once: a long one is parted, no more than four for one person, and no more than three kinds of people', (t) => {
  assert.match(ready(t, (all) => { all.jobs[0].say = 'דיירת על הקו ואין לה מים חמים. '.repeat(9); }).refused('page'), /J1\.say:.*letters/);
  const more = (all, who) => all.jobs.push(...who.map((w, i) => ({ ...all.jobs[0], id: `J${i + 3}`, who: w })));
  assert.match(ready(t, (all) => more(all, ['מוקדנית', 'מוקדנית', 'מוקדנית', 'מוקדנית'])).refused('page'), /five|5 jobs/);
  assert.match(ready(t, (all) => more(all, ['נהג', 'מנהלת'])).refused('page'), /kinds of people/);
});

// ---- the page

const words = (language) => JSON.parse(readFileSync(path.join(OURS, 'words', `${language}.json`), 'utf8'));
/** The page of a run whose jobs are finished, with what stands in it. */
function sheet(t, change, data) {
  const o = ready(t, change, data);
  o.fine('page');
  return { ...o, html: readFileSync(o.file('real-people.html'), 'utf8') };
}
const count = (all, what) => all.split(what).length - 1;

test('the page holds the jobs word for word, and nothing at all of what was found, not in its source either', (t) => {
  const { html, read } = sheet(t, (all) => { all.jobs[0].ready = 'אין אף קריאה של הדיירת'; all.jobs[0].kept = { כלשהו: 'הסבר שנשאר בינינו' }; all.jobs[1].maybe = ['U3']; });
  for (const job of read('jobs.json').jobs) assert.ok(html.includes(job.say), job.say);
  assert.ok(html.includes('אין אף קריאה של הדיירת') && html.includes('העותק לניסיון, במחשב של המשרד'));
  assert.doesNotMatch(html, /\bU\d+\b/, 'the name of a finding');
  assert.doesNotMatch(html, /P1-A|\bS2\b/, 'the name of a simulated person');
  for (const f of calls().findings) for (const v of [f.title, f.fix, f.where, f.happened]) if (v) assert.ok(!html.includes(v), `it says: ${v}`);
  assert.ok(!html.includes('הסבר שנשאר בינינו'));
  assert.doesNotMatch(html, /\{\{|\{\w+\}\s*</, 'a place that nothing was put in');
});

test('it asks nothing of any network, and its script is the only one that may run', (t) => {
  const { html } = sheet(t), script = /<script>([^]*?)<\/script>/.exec(html)[1];
  assert.doesNotMatch(html, /https?:|\bsrc=|@import|url\(/);
  assert.match(html, /default-src 'none'/);
  assert.ok(html.includes(`script-src 'sha256-${createHash('sha256').update(script).digest('base64')}'`));
  assert.equal(count(html, '<script'), 1);
  assert.doesNotMatch(html, /\son\w+=/, 'the script stands in one place');
});

test('its colours are those of the report, and no colour and no size stands outside the tokens', (t) => {
  const { html } = sheet(t), style = /<style>([^]*?)<\/style>/.exec(html)[1], report = readFileSync(path.join(SKILL, 'report.html'), 'utf8');
  const tokens = (css) => [...css.matchAll(/(--[a-z0-9-]+):\s*(#[0-9a-f]{3,8})\b/g)].map((m) => `${m[1]} ${m[2]}`);
  const theirs = tokens(report.slice(0, report.indexOf('.t-red')));
  assert.ok(theirs.length > 50);
  assert.deepEqual(tokens(style), theirs, 'light and dark, every one of them');
  const rest = style.replace(/:root\s*\{[^}]*\}/g, '').replace(/@media[^{]+\{/g, '').replace(/\/\*[^]*?\*\//g, '');
  assert.deepEqual(rest.match(/#[0-9a-f]{3,8}\b(?![^{};]*\{)|\b(?:rgb|hsl|oklch)a?\([^)]*\)|(?<![\w-])\d*\.?\d+(?:px|rem|em|ch|[ds]?v[wh])\b/g) ?? [], []);
});

test('what an owner writes stands as he wrote it: a sign of HTML is a letter', (t) => {
  const { html } = sheet(t, (all) => { all.place = 'עותק <b>ראשון</b> & "שני"'; });
  assert.ok(html.includes('עותק &lt;b&gt;ראשון&lt;/b&gt; &amp; &quot;שני&quot;'));
});

test('a job gets its share of a quarter of an hour, and never more than five minutes', (t) => {
  const minutes = (n) => { const { html } = sheet(t, (all) => { all.jobs = Array.from({ length: n }, (_, i) => ({ ...all.jobs[0], id: `J${i + 1}` })); }); return Number(/data-minutes="(\d+)"/.exec(html)[1]); };
  assert.deepEqual([1, 4].map(minutes), [5, 3]);
});

test('what was asked is kept beside the page, so that what comes back later is read by the jobs it was asked with', (t) => {
  const o = sheet(t), kept = () => readdirSync(path.dirname(o.file('x'))).filter((n) => n.startsWith('asked-'));
  assert.equal(kept().length, 1);
  o.fine('page');
  assert.equal(kept().length, 1, 'the same jobs are the same page');
  o.edit((all) => { all.jobs[1].say = 'אתה אצל הדיירת, ואין מי שיפתח. שבמשרד ידעו'; });
  o.fine('page');
  assert.equal(kept().length, 2);
});

/** The same audit in the other language: its words are nothing much, and none of them is Hebrew. */
function inEnglish(data) {
  const turn = (v) => (Array.isArray(v) ? v.map(turn) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, turn(x)])) : typeof v === 'string' && /[\u05d0-\u05ea]/.test(v) ? 'Something of the office' : v);
  return turn(data);
}

test('both languages hold the same words, each page is in one of them, and reads from its own side', (t) => {
  const keys = (o, at = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) && !('other' in v) ? keys(v, `${at}${k}.`) : [`${at}${k}`]));
  assert.deepEqual(keys(words('he')).sort(), keys(words('en')).sort());
  assert.match(sheet(t).html, /<html lang="he" dir="rtl">/);
  const english = inEnglish(calls({ language: 'en' }));
  english.scenarios.forEach((s) => { s.goal = 'A tenant is on the line and has no hot water. Write it down and send somebody'; s.role = 'office'; });
  english.next.order.forEach((step) => { step.why = `What happened there: ${step.findings.join(', ')}`; });
  const { html } = sheet(t, (all) => { all.place = 'the copy for trying'; all.jobs.forEach((j) => { j.say = 'A tenant is on the line and has no hot water. Write it down and send somebody'; }); }, english);
  assert.match(html, /<html lang="en" dir="ltr">/);
  assert.doesNotMatch(html, /[\u05d0-\u05ea]{2}/, 'a Hebrew word in an English page');
});

// ---- what came back

/** What the page saves, for the jobs of this run. */
function back(o, people, more = {}) {
  const jobs = readdirSync(path.dirname(o.file('x'))).filter((n) => n.startsWith('asked-')).map((n) => n.slice(6, -5))[0], name = path.join(o.b.project, `חזר ${Math.random().toString(36).slice(2)}.json`);
  const all = { kind: 'ux-audit real people', version: 1, run: path.basename(o.run), jobs, sheet: '00112233445566aa', saved: '2026-12-30T10:00:00.000Z', people, ...more };
  writeFileSync(name, typeof more === 'string' ? more : JSON.stringify(all));
  return name;
}
const person = (n, who, jobs, more = {}) => ({ n, who, device: 'phone', knows: 'first', jobs: jobs.map(([id, ended, stopped = '', said = '']) => ({ id, ended, stopped, said })), ...more });
/** Two people at the same job and a third at another: one stopped, one went through, one had trouble. */
const three = [person(1, 'מוקדנית', [['J1', 'gave_up', 'חיפשה איפה כותבים את הדירה', 'אין לי מושג אם זה נשמר']]), person(2, 'מוקדנית', [['J1', 'reached']]), person(3, 'טכנאי', [['J2', 'trouble', 'לא ידע אם קיבלו']])];

test('what came back is taken once: every stop waits for a word, and one who simply got there waits for none', (t) => {
  const o = sheet(t), file = back(o, three), said = o.fine('take', o.run, file);
  assert.match(said, /1\.J1.*gave_up[^]*חיפשה איפה[^]*3\.J2/);
  assert.doesNotMatch(said, /2\.J1/);
  assert.match(said, /U1[^]*U2/, 'the findings that the job goes through stand beside it');
  assert.match(o.fine('take', o.run, file), /3 people/, 'the same file again is the same three');
  const more = back(o, [person(1, 'מוקדנית', [['J1', 'reached']])], { sheet: 'ffffffffffffffff' });
  assert.match(o.fine('take', o.run, more), /4 people/, 'another page is other people');
  // the same page, saved again after one more person: the later one stands, and an older copy changes nothing
  const later = back(o, [three[0]], { saved: '2026-12-30T12:00:00.000Z' });
  assert.match(o.fine('take', o.run, later), /2 people/);
  assert.match(o.fine('take', o.run, file), /older/);
  assert.match(o.fine('waiting'), /1\.J1/);
});

test('a file that is not of this run, or not of this page, is refused, and nothing is taken of it', (t) => {
  const o = sheet(t), no = (more, why, people = three) => assert.match(o.refused('take', o.run, back(o, people, more)), why);
  no({ run: '2026-01-01-0900-full' }, /2026-01-01-0900-full/);
  no({ jobs: 'aaaaaaaaaa' }, /page/);
  no({ kind: 'else' }, /not a file/);
  no('{ "half', /not a file/);
  no({}, /J9/, [person(1, 'מוקדנית', [['J9', 'reached']])]);
  no({}, /ended/, [person(1, 'מוקדנית', [['J1', 'well']])]);
  no({}, /nobody/, []);
  assert.ok(!existsSync(o.file('came.json')));
});

/** What has the look of a key, put together here so that no key stands in this file. */
const KEY = ['sk', 'live', 'abcdef123456'].join('_');

test('a mail, a phone number and what nobody asked for stay outside, also when the page did not take them out', (t) => {
  const o = sheet(t);
  o.fine('take', o.run, back(o, [{ ...three[0], name: 'אורית', jobs: [{ id: 'J1', ended: 'gave_up', stopped: 'חיפשה, 050-0000123, ב-2026-12-30 14:20', said: `תכתבו לי ל-a@example.com, או +972 50 000 0123, עם ${KEY}`, age: 40 }] }], { computer: 'שלי' }));
  const kept = readFileSync(o.file('came.json'), 'utf8');
  for (const word of ['אורית', '050', 'example.com', 'שלי', 'age', '0123', KEY]) assert.ok(!kept.includes(word), word);
  assert.ok(kept.includes('2026-12-30 14:20'), 'a day and an hour are nobody\'s telephone');
  // the page takes out by the same signs
  const page = readFileSync(path.join(OURS, 'people.html'), 'utf8'), tool = readFileSync(path.join(OURS, 'scripts', 'lib', 'came.mjs'), 'utf8'), signs = (all) => [/\/\[\^\\s@.+?\/gu/, /\/\\\+\?\\d.+?\/g/, /DATE = (.+);/].map((r) => r.exec(all)?.[0]);
  assert.ok(signs(page).every(Boolean));
  assert.deepEqual(signs(page), signs(tool));
});

test('beside each finding: seen by them, not seen by them, or not tried; nothing is joined while a stop waits', (t) => {
  const o = sheet(t), audit = () => o.b.read(path.join(o.run, 'audit.json')), of = (id) => audit().findings.find((f) => f.id === id).real_people;
  o.fine('take', o.run, back(o, three));
  assert.match(o.refused('join'), /1\.J1/);
  assert.match(o.refused('match', o.run, '1.J1', 'U99'), /U99/);
  assert.match(o.refused('match', o.run, '9.J1', 'U1'), /9\.J1/);
  o.fine('match', o.run, '1.J1', 'U1');
  o.fine('match', o.run, '3.J2', 'new', 'אין מי שיענה אחרי חמש');
  const said = o.fine('join');
  assert.match(said, /report\.html/);
  assert.deepEqual(['U1', 'U2', 'U3', 'U4'].map(of), [{ is: 'seen', saw: 1, tried: 2 }, { is: 'not_seen', saw: 0, tried: 1 }, { is: 'not_seen', saw: 0, tried: 1 }, { is: 'not_tried', saw: 0, tried: 0 }],
    'whoever gave up on the way did not go through the rest of it');
  const all = audit().real_people;
  assert.equal(all.people, 3);
  assert.deepEqual(all.jobs.map((j) => [j.id, j.people.map((p) => [p.n, p.ended])]), [['J1', [[1, 'gave_up'], [2, 'reached']]], ['J2', [[3, 'trouble']]]]);
  assert.deepEqual(all.only_they, [{ what: 'אין מי שיענה אחרי חמש', saw: 1, job: 'J2' }]);
  // the check itself takes the audit as it is now, and tidying takes nothing of it away
  o.b.tool('check', o.run);
  o.b.tool('tidy', o.run);
  assert.ok(existsSync(o.file('came.json')) && existsSync(o.file('real-people.html')));
});

test('a stop that is nothing of the product is said to be so; and what was said of a stop falls when the stop itself changed', (t) => {
  const o = sheet(t);
  o.fine('take', o.run, back(o, three));
  o.fine('match', o.run, '1.J1', 'U1', 'U2');
  o.fine('match', o.run, '3.J2', 'nothing', 'הטלפון צלצל באמצע');
  assert.match(o.fine('waiting'), /nothing waits/);
  o.fine('take', o.run, back(o, [three[0], three[1], person(3, 'טכנאי', [['J2', 'gave_up', 'לא מצא לאן']])], { saved: '2026-12-30T11:00:00.000Z' }));
  const waits = o.fine('waiting');
  assert.match(waits, /3\.J2/);
  assert.doesNotMatch(waits, /1\.J1/);
});

test('a finding that was mended is told only when they met it all the same', (t) => {
  const o = office(t), file = path.join(o.run, 'audit.json'), data = o.b.read(file);
  data.findings[1].state = 'fixed';
  data.next.order = data.next.order.filter((step) => !step.findings.includes(data.findings[1].id));
  writeFileSync(file, JSON.stringify(data));
  o.fine('draft');
  o.edit((all) => { all.place = 'העותק לניסיון'; all.jobs.forEach((j) => { j.ready = ''; }); all.jobs = all.jobs.slice(0, 1); });
  o.fine('page');
  o.fine('take', o.run, back(o, [three[0]]));
  o.fine('match', o.run, '1.J1', 'U2');
  o.fine('join');
  const audit = o.b.read(path.join(o.run, 'audit.json'));
  assert.deepEqual(audit.findings.map((f) => f.real_people?.is), ['not_tried', 'seen', 'not_tried', 'not_tried', 'not_tried']);
});

test('nobody came: there is nothing to join, and the audit is as it was', (t) => {
  const o = sheet(t), before = readFileSync(path.join(o.run, 'audit.json'), 'utf8');
  assert.match(o.refused('join'), /nothing came back/);
  assert.equal(readFileSync(path.join(o.run, 'audit.json'), 'utf8'), before);
});

test('a run whose report cannot be made again stays as it was, and what there is to tell is said all the same', (t) => {
  const o = sheet(t), file = path.join(o.run, 'audit.json'), data = o.b.read(file);
  o.fine('take', o.run, back(o, three));
  o.fine('match', o.run, '1.J1', 'U1');
  o.fine('match', o.run, '3.J2', 'new', 'אין מי שיענה אחרי חמש');
  // as a run of an earlier version is: something that is asked for today is not in it
  delete data.round;
  writeFileSync(file, JSON.stringify(data));
  const before = readFileSync(file, 'utf8'), said = o.refused('join');
  assert.equal(readFileSync(file, 'utf8'), before);
  assert.match(said, /Nothing was joined/);
  assert.match(said, /they met too: U1[^]*did not meet: U2, U3[^]*only they: אין מי שיענה אחרי חמש/);
});

// ---- a shop's own numbers

/** A run of a shop, and a table that its owner took out of it. */
const shop = (o, text, ...more) => { const file = path.join(o.b.project, 'טבלה מהחנות.csv'); writeFileSync(file, text); return ['shop', o.run, file, ...more]; };
const kept = (o) => o.read('shop.json');

test('a table of the shop is read by the names of its columns, in English and in Hebrew, day by day, with a line of totals or without', (t) => {
  const o = office(t);
  const said = o.fine(...shop(o, '\ufeffDay,Sessions,Sessions with cart additions,Sessions that reached checkout,Sessions that completed checkout,Conversion rate\n2026-12-01,"1,200",90,40,12,0.01\n2026-12-02,800,60,20,8,0.01\n'));
  assert.deepEqual(kept(o).stages, { came: 2000, basket: 150, checkout: 60, paid: 20 });
  assert.match(said, /came: "Sessions"[^]*2,?000/, 'which column was taken for what is said');
  assert.match(said, /first page.*device.*source.*country/, 'what the table does not part by is said in one line');
  o.fine(...shop(o, 'תאריך;ביקורים;הוספות לעגלה;הגיעו לתשלום;הזמנות;שווי הזמנה ממוצע\n01.12;1200;90;40;12;199.9\n02.12;800;60;20;8;180\nסה"כ;2000;150;60;20;190\n'));
  assert.deepEqual(kept(o).stages, { came: 2000, basket: 150, checkout: 60, paid: 20 });
  o.fine(...shop(o, 'שלב\tכמה\nנכנסו לחנות\t2000\nשמו בסל\t150\nהגיעו לקופה\t60\nקנו\t20\n'));
  assert.deepEqual(kept(o).stages, { came: 2000, basket: 150, checkout: 60, paid: 20 });
});

test('when it is not sure which column is which, it says so and guesses nothing', (t) => {
  const o = office(t), two = 'Sessions,Online store visitors,Added to cart,Reached checkout,Orders\n1000,900,90,40,12\n';
  const said = o.refused(...shop(o, two));
  assert.match(said, /came[^]*"Sessions"[^]*"Online store visitors"[^]*--came/);
  assert.ok(!existsSync(o.file('shop.json')));
  o.fine(...shop(o, two, '--came', 'Sessions'));
  assert.equal(kept(o).stages.came, 1000);
  assert.match(o.refused(...shop(o, two, '--came', 'Visits')), /no column "Visits"/);
  assert.match(o.refused(...shop(o, 'Thing,Count\na,1\nb,2\n')), /"Thing", "Count"/);
  assert.match(o.refused(...shop(o, 'Sessions,Added to cart,Reached checkout,Orders\n100,many,40,12\n')), /many/);
  assert.match(o.refused(...shop(o, 'Sessions,Added to cart,Reached checkout,Orders\n100,40,30,140\n')), /140/, 'more paid than came');
  // a stage that is not there is told, and the rest stands
  assert.match(o.fine(...shop(o, 'Sessions,Added to cart,Orders\n1000,90,12\n')), /checkout/);
  assert.deepEqual(kept(o).stages, { came: 1000, basket: 90, paid: 12 });
});

test('a table of the advertising, and one that holds customers or orders by name, are refused, and nothing of them is said or kept', (t) => {
  const o = office(t);
  assert.match(o.refused(...shop(o, 'Campaign name,Impressions,Clicks (all),Amount spent,Purchases\nחורף,1000,30,50,2\n')), /advertis/);
  const orders = o.refused(...shop(o, 'Name,Email,Total,Billing Name\n#1001,orit@example.com,120,אורית\n'));
  assert.match(orders, /visits by stage/);
  assert.doesNotMatch(orders, /orit|אורית|1001/);
  assert.match(o.refused(...shop(o, 'Sessions,Added to cart,Orders,Note\n1000,90,12,orit@example.com\n')), /mail/);
  assert.ok(!existsSync(o.file('shop.json')));
});

test('parted by first page, device, source and country where the table has them; small parts are told as small', (t) => {
  const o = office(t);
  const said = o.fine(...shop(o, 'Landing page path,Device type,Sessions,Sessions with cart additions,Sessions that reached checkout,Sessions that completed checkout\n/products/one?utm=1,mobile,900,40,10,1\n/products/one,desktop,300,60,40,20\n/,mobile,50,2,1,0\n'));
  const { splits, no_split } = kept(o);
  assert.deepEqual(splits.map((s) => s.by), ['page', 'device']);
  assert.deepEqual(splits[0].rows[0], { name: '/products/one', came: 1200, basket: 100, checkout: 50, paid: 21 }, 'the same page with another tail is one page');
  assert.deepEqual(splits[1].rows.map((r) => [r.name, r.came, r.paid]), [['mobile', 950, 1], ['desktop', 300, 20]]);
  assert.deepEqual(no_split, ['source', 'country']);
  assert.match(said, /few/);
});

test('beside it: how far each simulated person got, counted and never made into a rate; it is joined also when nobody real came', (t) => {
  const o = office(t);
  assert.match(o.refused('left', o.run, 'S3=paid'), /shop/, 'first the table');
  o.fine(...shop(o, 'Sessions,Added to cart,Reached checkout,Orders\n40,9,4,1\n', '--period', 'שבוע אחד בדצמבר'));
  assert.match(o.refused('left', o.run, 'S9=paid'), /S9/);
  assert.match(o.refused('left', o.run, 'S3=door'), /came, basket, checkout, paid/);
  o.fine('left', o.run, 'P1-A=basket', 'P1-B=checkout', 'S3=paid');
  o.fine('join');
  const audit = o.b.read(path.join(o.run, 'audit.json')), { shop: told } = audit.real_people;
  assert.deepEqual(told.stages, { came: 40, basket: 9, checkout: 4, paid: 1 });
  assert.deepEqual(told.simulated, { of: 3, came: 3, basket: 3, checkout: 2, paid: 1 });
  assert.equal(told.period, 'שבוע אחד בדצמבר');
  assert.ok(audit.findings.every((f) => f.real_people === undefined), 'numbers are nobody who met a finding');
  assert.equal(audit.real_people.people, undefined);
});

test('a table in the old writing of Hebrew on Windows, and one saved with two bytes for a letter, are read as well', (t) => {
  const o = office(t), words = 'ביקורים,הוספות לעגלה,הזמנות\n1000,90,12\n';
  const old = Buffer.from([...words].map((c) => (/[א-ת]/.test(c) ? c.charCodeAt(0) - 0x5d0 + 0xe0 : c.charCodeAt(0))));
  for (const bytes of [old, Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(words, 'utf16le')])]) {
    o.fine(...shop(o, bytes));
    assert.deepEqual(kept(o).stages, { came: 1000, basket: 90, paid: 12 });
  }
  assert.match(o.refused(...shop(o, Buffer.from('PK\u0003\u0004 a workbook'))), /CSV/);
});

// ---- on the report's page

const { besideReal } = await import('../skills/real-people/scripts/lib/beside.mjs');
/** The helpers that the report's page hands over, as plain as they can be. */
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const hands = { esc, text: esc, tag: (name, said) => `<i class="${name}">${esc(said)}</i>`, named: (ids) => `<ul>${ids.map((id) => `<li>${id}</li>`).join('')}</ul>`,
  table: (name, heads, all) => `<table class="${name}"><tr>${heads.join('')}</tr>${all.map((r) => `<tr>${r}</tr>`).join('')}</table>`, cell: (label, inside) => `<td data-label="${esc(label)}">${inside}</td>`, head: (inside) => `<th>${inside}</th>` };
const joined = (more = {}) => {
  const data = calls({ real_people: { people: 3, only_they: [{ what: 'אין מי שיענה <b>אחרי</b> חמש', saw: 1, job: 'J2' }], jobs: [{ id: 'J1', who: 'מוקדנית', say: 'דיירת על הקו', people: [{ n: 1, ended: 'gave_up', stopped: 'חיפשה & לא מצאה', said: 'איפה זה', findings: ['U1'] }, { n: 2, ended: 'reached', findings: [] }] }] }, ...more });
  [['seen', 1, 2], ['not_seen', 0, 2]].forEach(([is, saw, tried], i) => { data.findings[i].real_people = { is, saw, tried }; });
  data.findings.slice(2).forEach((f) => { f.real_people = { is: 'not_tried', saw: 0, tried: 0 }; });
  return data;
};

test('where nobody real was there: nothing beside any finding, no part of its own, and one line that offers the page', (t) => {
  const real = besideReal(calls());
  assert.deepEqual(calls().findings.map(real.said), ['', '', '', '', '']);
  assert.deepEqual(real.parts(hands), []);
  assert.equal(count(real.offer, '<p'), 1);
  assert.match(real.offer, /תכין דף לאנשים אמיתיים/);
  // with nothing left to ask there is nothing to offer
  const done = calls();
  done.findings.forEach((f) => { f.state = 'fixed'; });
  assert.equal(besideReal(done).offer, '');
});

test('where they were there: each finding says which of the three it is, the part tells the rest, and the offer is gone', (t) => {
  const data = joined(), real = besideReal(data), [part, ...more] = real.parts(hands);
  assert.deepEqual(more, []);
  assert.deepEqual(data.findings.map((f) => real.said(f).replace(/<[^>]+>/g, '')), [' · נראה גם אצל אדם אמיתי אחד, מתוך 2 שעברו שם', ' · לא נראה אצל אנשים אמיתיים', ...Array(3).fill(' · לא נוסה עם אנשים אמיתיים')]);
  assert.equal(part.id, 'people');
  assert.match(part.html, /<section id="people" aria-labelledby="people-title">/);
  assert.match(part.html, /3 ממצאים לא נוסו/);
  assert.match(part.html, /אין מי שיענה &#60;b&#62;אחרי/, 'what somebody wrote is words and not HTML');
  assert.match(part.html, /חיפשה &#38; לא מצאה[^]*&#34;איפה זה&#34;/, 'what was said stands as said');
  const all = joined();
  all.findings[0].real_people = { is: 'seen', saw: 2, tried: 2 };
  assert.match(besideReal(all).said(all.findings[0]), /נראה גם אצל שני אנשים אמיתיים</);
  assert.match(part.html, /class="blocked">[^<]*הפסיק באמצע[^]*class="pass">[^<]*הגיע לסוף/);
  assert.equal(real.offer, '');
});

test('the numbers of a shop stand beside how far simulated people got, with on how many they stand, and few are called few', (t) => {
  const splits = [{ by: 'device', rows: [{ name: 'mobile', came: 1950, basket: 90, checkout: 40, paid: 9 }, { name: 'desktop', came: 50, basket: 20, checkout: 10, paid: 5 }], more: 0 }];
  const real = besideReal(calls({ real_people: { shop: { period: 'שבוע בדצמבר', stages: { came: 2000, basket: 110, checkout: 50, paid: 14 }, splits, no_split: ['page', 'source'], simulated: { of: 4, came: 4, basket: 3, checkout: 3, paid: 1 } } } }));
  const [part, ...more] = real.parts(hands), words = part.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.deepEqual([part.id, more], ['shop', []]);
  assert.match(words, /שבוע בדצמבר, על 2,000 ביקורים/);
  assert.match(words, /שמו בעגלה 110 3 מתוך 4/);
  assert.doesNotMatch(words, /%|אחוז /);
  assert.match(words, /desktop[^m]*מעט מדי/);
  assert.match(words, /אין חלוקה לפי: דף ראשון, מאיפה באו/);
  assert.equal(calls().findings.map(real.said).join(''), '');
  assert.match(real.offer, /אנשים אמיתיים/, 'numbers are not people: the page is still offered');
  assert.match(besideReal(calls({ real_people: { shop: { stages: { came: 40, paid: 1 }, splits: [], no_split: [] } } })).parts(hands)[0].html, /לא מוכיח כלום/);
});

test('the instructions are short, name every command and none that is not there, and lead to no file that is missing', () => {
  const words = readFileSync(path.join(OURS, 'SKILL.md'), 'utf8'), [, head, body] = /^---\n([^]*?)\n---\n([^]*)$/.exec(words);
  assert.match(head, /^name: real-people$/m);
  assert.match(head, /description: ".*Use when .*[\u05d0-\u05ea]/);
  assert.ok(head.length < 1500 && body.split('\n').length < 80, `${head.length} letters, ${body.split('\n').length} lines`);
  const help = spawnSync(process.execPath, [PEOPLE, '--help'], { encoding: 'utf8' }).stdout, there = new Set([...help.matchAll(/^people\.mjs (\w+)/gm)].map((m) => m[1]));
  const named = new Set([...body.matchAll(/`P (\w+)/g)].map((m) => m[1]));
  assert.deepEqual([...named].sort(), [...there].sort());
  for (const [, option] of body.matchAll(/(--[a-z]+)/g)) assert.ok(help.includes(option), option);
  for (const [, to] of body.matchAll(/\]\((?!http)([^)#]+)/g)) assert.ok(existsSync(path.join(OURS, to)), to);
});

test('nothing of anybody stands in the new files: no mail, no telephone, no path of a computer', () => {
  const walk = (at) => readdirSync(at, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(at, e.name)) : [path.join(at, e.name)]));
  for (const file of walk(OURS)) assert.doesNotMatch(readFileSync(file, 'utf8'), /\/Users\/|\/home\/\w|[\w.]+@(?!example\.com)[a-z]+\.[a-z]{2,}\b|\b05\d-?\d{7}\b/, file);
});

// ---- joined to the report's page

test('the page of the report offers real people in one line, and after they came it says beside each finding whether they met it', (t) => {
  const o = sheet(t), page = () => o.b.page(o.run);
  assert.equal(count(page(), 'תכין דף לאנשים אמיתיים'), 1);
  assert.doesNotMatch(page(), /id="people"|נראה גם אצל/);
  o.fine('take', o.run, back(o, three));
  o.fine('match', o.run, '1.J1', 'U1');
  o.fine('match', o.run, '3.J2', 'nothing', 'הטלפון צלצל באמצע');
  o.fine('join');
  assert.doesNotMatch(page(), /תכין דף לאנשים אמיתיים/);
  assert.match(page(), /<bdi>U1<\/bdi> ·[^\n]*נראה גם אצל אדם אמיתי אחד, מתוך 2 שעברו שם/);
  assert.match(page(), /<bdi>U3<\/bdi> ·[^\n]*לא נראה אצל אנשים אמיתיים/);
  assert.match(page(), /<section id="people"[^]*<section id="method"/);
  assert.match(page(), /<a href="#people">אנשים אמיתיים<\/a>/, 'and the way through the page leads there');
});

test('where only the check itself was copied, its report is whole, and offers nothing that is not there', async (t) => {
  const o = office(t), alone = path.join(o.b.project, 'עותק'), { cpSync } = await import('node:fs');
  cpSync(SKILL, path.join(alone, 'skills', 'ux-audit'), { recursive: true });
  const made = spawnSync(process.execPath, [path.join(alone, 'skills', 'ux-audit', 'scripts', 'audit.mjs'), 'report', o.run], { encoding: 'utf8', cwd: o.b.project, env: { ...process.env, UX_AUDITS: o.b.home, UX_CLAUDE: '' } });
  assert.equal(made.status, 0, made.stderr);
  assert.doesNotMatch(o.b.page(o.run), /תכין דף לאנשים אמיתיים/);
});
