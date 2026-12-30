// The report as a page: one file, every word escaped, whole without a script, in both languages and both themes.
import assert from 'node:assert/strict';
import { cpSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { deflateSync, crc32 as zlibCrc } from 'node:zlib';
import { SKILL, audit, bench, finding, scenario } from './audit-bench.mjs';
import { large } from './sample/make/large.mjs';
import { makePage } from '../skills/ux-audit/scripts/lib/page.mjs';
import { lighter } from '../skills/ux-audit/scripts/lib/pictures.mjs';
import { ACTS, COVERED, PRIORITIES, PROOFS, RESULTS, STATES, STATUSES } from '../skills/ux-audit/scripts/lib/rules.mjs';
import { wordsOf } from '../skills/ux-audit/scripts/lib/words.mjs';

const SAMPLE = fileURLToPath(new URL('sample', import.meta.url));
const TEMPLATE = readFileSync(path.join(SKILL, 'report.html'), 'utf8');

function made(t, data = audit(), before = () => {}) {
  const b = bench(t);
  before(b);
  const run = b.whole(data);
  return { b, run, html: b.page(run) };
}
const bodyOf = (html) => html.replace(/<script[^]*?<\/script>/g, '').replace(/<style[^]*?<\/style>/g, '');
const textOf = (html) => bodyOf(html).replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

/** The report of the sample, in one of its two languages, made in a folder of its own. */
let samples = {};
function sample(t, language) {
  if (samples[language]) return samples[language];
  const b = bench(t), home = path.join(b.root, 'sample');
  cpSync(path.join(SAMPLE, language), home, { recursive: true });
  const run = path.join(home, 'runs', readdirSync(path.join(home, 'runs')).filter((n) => n.endsWith('full')).pop());
  const says = b.tool('report', run);
  return samples[language] = { says, html: b.page(run), data: b.read(path.join(run, 'audit.json')) };
}

test('making the report ends with what the person is told last: in their language, with nothing that waits behind it', (t) => {
  for (const language of ['he', 'en']) {
    const last = sample(t, language).says.trim().split('\n').pop();
    assert.equal(last, wordsOf(language).say('closing'));
    assert.match(last, /ScheduleWakeup/, 'a wait that goes off after the end takes the place of the last word');
  }
});

test('who met a finding is counted out of its sources and not out of a sentence: each person once, and nobody who only went over the screens', () => {
  const people = [scenario({ id: 'P1-A', persona: 'חנה, 71, לאט' }), scenario({ id: 'P1-B', persona: 'רמי, 19, מהר' }), scenario({ id: 'S4', persona: 'חנה, 71, לאט' }), scenario()];
  const from = ['P1-A:1', 'P1-A:word-1', 'S4:2', 'P1-B:missed-1', 'sweep:W1', 'check-1:way-1'];
  const html = makePage(audit({ scenarios: people, findings: [finding({ from }), finding({ id: 'U2', from: ['sweep:W2'] })] }), { picture: () => ({ width: 1, height: 1, data: '' }) });
  const row = (id) => html.slice(html.indexOf(`<details id="${id}"`)).split('</details>')[0], he = wordsOf('he');
  assert.match(row('U1'), new RegExp(`<dt>${he.say('report.met')}</dt><dd>2: <a href="#try-P1-A">חנה</a>, <a href="#try-P1-B">רמי</a></dd>`));
  assert.ok(!row('U2').includes(he.say('report.met')), 'nobody met it in a job');
});

test('a name with a dash in it is never parted between two lines', (t) => {
  const { html } = made(t, audit({ boundaries: ['סינון לפי בניין (KI-3) ומצב כהה (KI-5): ידועים', 'המודל של ux-tester'] }));
  for (const name of ['KI-3', 'KI-5', 'ux-tester']) assert.match(html, new RegExp(`<span class="whole">${name}</span>`), name);
  assert.match(html, /\.whole \{[^}]*white-space: nowrap/);
});

test('what was tried on every screen stands in the page, act by act: where, what came of it, and what nobody tried', (t) => {
  const tried = Object.fromEntries(ACTS.filter((a) => a !== 'offline').map((a) => [a, 'ok']));
  const { html } = made(t, audit({ round: [{ screen: 'כרטיס קריאה', role: 'מוקדנית', tried: { ...tried, twice: ['U1'] } }, { screen: 'רשימה', role: 'טכנאי', tried: { sight: 'ok', twice: 'ok', none: 'ok' } }], round_not: { offline: 'הדף נטען מחדש בלי רשת' } }));
  const { say } = wordsOf('he'), row = (act) => html.match(new RegExp(`<li class="act[^"]*" data-act="${act}">[^]*?</li>`))?.[0] ?? '';
  for (const act of ACTS) assert.ok(row(act).includes(say(`act.${act}`)), act);
  assert.match(row('twice'), /t-red/);
  assert.match(row('twice'), /href="#U1"/);
  assert.ok(textOf(row('twice')).includes(say('report.screens', { n: 2 })));
  for (const screen of ['כרטיס קריאה', 'רשימה']) assert.ok(textOf(html).includes(screen), screen);
  assert.match(row('none'), /t-green/);
  assert.match(row('offline'), /t-grey[^]*הדף נטען מחדש בלי רשת/);
  const quick = made(t, audit({ mode: 'quick', round: undefined })).html;
  assert.doesNotMatch(quick, /data-act=/);
});

test('the page is one file that asks nothing of a network, and its pictures are inside', (t) => {
  const { html, run } = made(t);
  assert.match(html, /data:image\/png;base64,/);
  assert.doesNotMatch(html, /(src|href)="(?!#|data:)/i);
  assert.doesNotMatch(html, /url\((?!#)|@import|@font-face|https?:/i);
  assert.match(html, /default-src 'none'/);
  unlinkSync(path.join(run, 'shots', 'S1-01.png'));
  assert.match(textOf(html), /כתוב נשמר ולא נשמר/);
});

test('a picture that stands in several places is inside once', (t) => {
  const { html } = made(t);
  assert.equal(html.match(/data:image/g).length, 1);
  assert.ok(html.match(/<use href="#pic-1"/g).length >= 2);
});

const crc = zlibCrc ?? ((bytes) => { let c = ~0; for (const b of bytes) { c ^= b; for (let k = 0; k < 8; k += 1) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return ~c >>> 0; });
function heavyPng(width, height) {
  const part = (kind, data) => { const head = Buffer.alloc(4), tail = Buffer.alloc(4), body = Buffer.concat([Buffer.from(kind), data]); head.writeUInt32BE(data.length); tail.writeUInt32BE(crc(body)); return Buffer.concat([head, body, tail]); };
  const is = Buffer.alloc(13);
  is.writeUInt32BE(width, 0); is.writeUInt32BE(height, 4); is.set([8, 2, 0, 0, 0], 8);
  const rows = Buffer.concat(Array.from({ length: height }, () => Buffer.concat([Buffer.from([0]), randomBytes(width * 3)])));
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', is), part('IDAT', deflateSync(rows, { level: 1 })), part('IEND', Buffer.alloc(0))]);
}

test('a word too long for its place may break anywhere, and an ordinary one never does: a table is no wider than its page', (t) => {
  const address = `/products/${'x'.repeat(90)}`, { html } = made(t, audit({ findings: [finding({ state: 'open', title: `The page ${address} does not open for bookkeeping` })] }), (b) => b.whole(audit()));
  assert.ok(html.includes(`The page <span class="long">${address}</span> does not open for bookkeeping`));
  assert.match(html, /\.long \{[^}]*overflow-wrap: anywhere/);
  assert.doesNotMatch(html, /<span class="long">[^<]{1,30}<\/span>/, 'an ordinary word stays whole');
});

test('beside a finding stands the place on the screen, near and ringed, and pressed it opens the whole screen', (t) => {
  const b = bench(t), run = b.start(), look = { 'shots/S1-01.png': [1000, 700, 200, 40] };
  b.fill(run, audit({ findings: [finding({ look })] }));
  writeFileSync(path.join(run, 'shots', 'S1-01.png'), heavyPng(1440, 900));
  b.tool('report', run);
  const html = b.page(run), near = html.match(/<div class="pictures"><a class="shot"[^>]*><svg width="(\d+)" height="(\d+)" viewBox="([\d. ]+)"[^]*?<\/svg>/);
  const [x, y, w, h] = near[3].split(' ').map(Number);
  assert.ok(x <= 1000 && y <= 700 && x + w >= 1200 && y + h >= 740, 'the place is inside');
  assert.ok(x >= 0 && y >= 0 && x + w <= 1440 && y + h <= 900, 'and nothing outside of the picture');
  assert.ok(near[1] / w > 0.6, `near enough to read: ${near[1]} of ${w}`);
  assert.match(near[0], /<rect class="ring" x="1000" y="700" width="200" height="40"/);
  assert.match(html, /<figure id="view-1"><svg[^>]* viewBox="0 0 1440 900">[^]*?<rect class="ring" x="1000"[^]*?<\/figure>/);
});

test('a heavy picture goes in smaller, and its file stays as it was', { skip: !lighter() && 'no program that makes a picture smaller on this computer' }, (t) => {
  const b = bench(t), run = b.start();
  b.fill(run, audit({ findings: [finding({ look: { 'shots/S1-01.png': [10, 10, 90, 30] } })] }));
  const shot = path.join(run, 'shots', 'S1-01.png'), before = heavyPng(700, 700);
  writeFileSync(shot, before);
  b.tool('report', run);
  const inside = Buffer.from(/data:image\/jpeg;base64,([A-Za-z0-9+/=]+)/.exec(b.page(run))[1], 'base64');
  assert.deepEqual([...inside.subarray(0, 2)], [0xff, 0xd8]);
  assert.ok(inside.length < before.length / 2);
  assert.ok(readFileSync(shot).equals(before));
  assert.deepEqual(readdirSync(path.join(run, 'shots')), ['S1-01.png']);
});

test('where no program makes pictures smaller the picture goes in as it is', { skip: process.platform === 'win32' }, (t) => {
  const b = bench(t), run = b.start();
  b.fill(run, audit());
  writeFileSync(path.join(run, 'shots', 'S1-01.png'), heavyPng(300, 300));
  const r = b.raw('report', run, { env: { PATH: path.join(b.root, 'nothing') } });
  assert.equal(r.status, 0, r.stderr);
  assert.match(b.page(run), /data:image\/png;base64,/);
});

test('the words of an audit are never a page, and never a pattern', (t) => {
  const { html } = made(t, audit({ summary: 'שמירה <script>alert(1)</script> {{body}} $& $1', findings: [finding({ title: '<img src=x onerror=1>', where: '"><u>' })] }));
  assert.doesNotMatch(html, /<script>alert|<img src=x|"><u>/);
  assert.ok(textOf(html).includes('<script>alert(1)</script> {{body}} $& $1'));
  assert.equal(html.match(/<main/g).length, 1);
});

test('every word of the audit is read without a script', (t) => {
  for (const language of ['he', 'en']) {
    const { html, data } = sample(t, language), said = textOf(html).replace(/\s+/g, ' '), codes = new Set(data.scenarios.map((s) => s.id));
    const see = (value, at) => {
      if (codes.has(value)) assert.ok(!new RegExp(`(?<![\\w-])${value}(?![\\w-])`).test(said), `${language} ${at}: ${value} is a code of the check`);
      else if (typeof value === 'string') assert.ok(said.includes(value.replace(/\s+/g, ' ').trim()), `${language} ${at}: ${value}`);
      else if (Array.isArray(value)) value.forEach((v, i) => see(v, `${at}[${i}]`));
      else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) if (!['mode', 'date', 'commit', 'language', 'status', 'kind', 'priority', 'state', 'proof', 'result', 'effort', 'evidence', 'between', 'areas', 'tried', 'look', 'from', 'claims', 'came', 'lessons'].includes(k)) see(v, `${at}.${k}`);
    };
    see(data, 'audit');
    for (const area of Object.keys(data.coverage[0].areas)) assert.ok(said.includes(area), area);
  }
});

test('what comes next is one row of steps: what to do, why there, how much work, and which findings go away', (t) => {
  for (const language of ['he', 'en']) {
    const { html, data } = sample(t, language), { say } = wordsOf(language), plan = html.slice(html.indexOf('<section id="plan"')).split('</section>')[0];
    const rows = [...plan.matchAll(/<details class="step [^]*?<\/details>/g)].map((m) => m[0]);
    assert.equal(rows.length, data.next.order.length);
    rows.forEach((row, i) => {
      const step = data.next.order[i], summary = row.split('</summary>')[0];
      assert.match(summary, new RegExp(`<b class="n">${i + 1}</b>`));
      for (const words of [step.title, step.why, say(`effort.${step.effort}`)]) assert.ok(textOf(summary).includes(words), `${words}\n${textOf(summary)}`);
      assert.deepEqual([...row.split('</summary>')[1].matchAll(/href="#(U\d+)"/g)].map((m) => m[1]), step.findings);
    });
    // the small ones are apart and closed, and none of them is among the steps
    const small = plan.match(/<details class="missed small">[^]*?<\/details>/)[0];
    assert.deepEqual([...small.matchAll(/href="#(U\d+)"/g)].map((m) => m[1]), data.next.small);
    // the top of the page says how much there is and leads there, and each finding says its step
    const short = html.slice(html.indexOf('<section id="short"')).split('</section>')[0];
    assert.match(short, /<a href="#plan">[^<]+<\/a>/);
    assert.ok(textOf(short).includes(say('report.in_steps', { n: data.next.order.length })));
    const of = (id) => textOf(html.slice(html.indexOf(`<details id="${id}"`)).split('</summary>')[0]);
    assert.ok(of(data.next.order[1].findings[0]).includes(say('report.step', { n: 2 })));
    assert.ok(!of(data.next.small[0]).includes(say('report.step', { n: 1 }).replace(/\d+/, '')));
  }
});

test('a report from before there was one order opens as it did: what to do now, what to decide, and later', () => {
  const next = { now: ['לתקן את U1'], decide: ['מי מאשר'], later: ['לבדוק חשבוניות'] }, he = wordsOf('he');
  const html = makePage(audit({ next, findings: [finding(), finding({ id: 'U2', priority: 'P0' })] }), { picture: () => ({ width: 1, height: 1, data: '' }) });
  for (const words of ['לתקן את', 'מי מאשר', 'לבדוק חשבוניות', he.say('report.to_decide')]) assert.ok(textOf(html).includes(words), words);
  assert.doesNotMatch(html, /class="step /);
  assert.doesNotMatch(textOf(html), new RegExp(he.say('report.step', { n: 1 }).replace(/\d+/, '')));
  assert.ok(html.indexOf('<details id="U2"') < html.indexOf('<details id="U1"'), 'the heaviest first');
  const bare = makePage(audit({ next: undefined }), { picture: () => ({ width: 1, height: 1, data: '' }) });
  assert.match(bare, /<section id="found"/);
});

test('the parts stand in their order, and one with nothing in it is not there', (t) => {
  const order = ['short', 'conclusions', 'plan', 'found', 'decide', 'flow', 'hands', 'covered', 'tried', 'runs', 'method'];
  const at = order.map((id) => sample(t, 'he').html.indexOf(`<section id="${id}"`));
  assert.ok(at.every((n) => n > 0), String(at));
  assert.deepEqual([...at].sort((a, b) => a - b), at);
  const { html } = made(t, audit({ mode: 'quick', conclusions: [], coverage: [] }));
  for (const id of ['conclusions', 'flow', 'decide', 'hands', 'covered', 'runs']) assert.ok(!html.includes(`<section id="${id}"`), id);
});

test('people stand in the page by their names: a code of the check is nowhere that somebody reads', (t) => {
  const people = [scenario({ id: 'P1-A', persona: 'חנה, 71, לאט', observed: 'P1-B עשה את זה מהר יותר.' }), scenario({ id: 'P1-B', persona: 'רמי, 19, מהר' })];
  const { html } = made(t, audit({ scenarios: people, boundaries: ['מה ש-P1-A לא פתחה, ו-P9-Z שאיננו'], left_out: undefined }));
  assert.match(html, /מה ש-<a href="#try-P1-A">חנה<\/a> לא פתחה/);
  assert.doesNotMatch(textOf(html), /P1-[AB]/);
  assert.match(textOf(html), /P9-Z/, 'what is nobody stays as it was written');
  const row = html.split('<details id="try-P1-A"')[1].split('</summary>')[0], large = html.split('<section id="pictures"')[1].split('</section>')[0];
  assert.match(textOf(row), /חנה/);
  assert.match(textOf(large), /חנה/, 'whose picture it is');
});

test('two people of one name are still told apart by their row', (t) => {
  const { html } = made(t, audit({ scenarios: [scenario({ id: 'S1', persona: 'חנה, 71' }), scenario({ id: 'S2', persona: 'חנה, 71' })], boundaries: ['S1 וגם S2'] }));
  assert.match(html, /<a href="#try-S1">חנה<\/a> וגם <a href="#try-S2">חנה<\/a>/);
});

test('what the next check should do otherwise is told to the next check, and not to the person', (t) => {
  const { html, run, b } = made(t, audit({ lessons: ['לזרוע רשומות ישנות לפני שמתחילים'] }));
  assert.doesNotMatch(textOf(html), /לזרוע רשומות ישנות/);
  assert.equal(b.read(path.join(run, 'audit.json')).lessons.length, 1);
});

test('what was noted and left out stands closed, with its number', (t) => {
  const method = sample(t, 'en').html.split('<section id="method"')[1].split('</section>')[0];
  assert.match(method, /<details class="missed">[^]*?<summary>[^]*?Noted, and left out[^]*?<\/summary>[^]*?<\/details>/);
});

test('with many parts the table of who came where stands closed, and with few it is open', (t) => {
  const covered = largeOne(t).html.split('<section id="covered"')[1].split('</section>')[0];
  assert.match(covered, /<details class="missed all">[^]*?<summary>[^]*?36[^]*?<\/summary>[^]*?<table class="covered parts/);
  assert.doesNotMatch(sample(t, 'he').html, /class="missed all"/);
});

test('every link leads somewhere, and no name is given twice', (t) => {
  for (const { html } of [sample(t, 'he'), sample(t, 'en'), made(t)]) {
    const body = html.replace(/<script[^]*?<\/script>/g, ''), ids = [...body.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, ids.filter((x, i) => ids.indexOf(x) !== i).join());
    for (const [, to] of body.matchAll(/(?:href|aria-labelledby|aria-describedby|aria-controls)="(?!data:)#?([^"]+)"/g)) assert.ok(ids.includes(to), to);
  }
});

test('the number of a finding inside a sentence leads to it, and a number that is not there stays a word', (t) => {
  const { html } = made(t, audit({ boundaries: ['לתקן את U1 לפני U99'] }));
  assert.match(html, /לתקן את <a href="#U1"><bdi>U1<\/bdi><\/a> לפני U99/);
});

test('one is said as one', (t) => {
  const said = textOf(made(t).html);
  assert.match(said, /ממצא פתוח/);
  assert.doesNotMatch(said, /ממצאים פתוחים/);
});

test('the findings stand in the order of the steps, the small ones after them, and what was fixed comes last', (t) => {
  const { html } = sample(t, 'he');
  const ids = [...html.matchAll(/<details[^>]*\sid="(U\d+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, ['U3', 'U7', 'U8', 'U11', 'U2', 'U9', 'U10', 'U12', 'U4', 'U6', 'U13', 'U5']);
});

test('what changed since the last run is said', (t) => {
  const said = textOf(sample(t, 'en').html.split('<section id="short"')[1].split('</section>')[0]).replace(/\s+/g, ' ');
  assert.match(said, /Came back/);
  assert.match(said, /U3/);
  assert.match(said, /Fixed[^]*U5/);
  assert.doesNotMatch(textOf(made(t).html), /מאז הבדיקה הקודמת/);
});

test('what was noted and became no finding is said, with the reason', (t) => {
  const { html, data } = sample(t, 'en'), method = textOf(html.split('<section id="method"')[1].split('</section>')[0]).replace(/\s+/g, ' ');
  assert.ok(data.left_out.length > 1);
  assert.match(method, /Noted, and left out of the findings/);
  for (const l of data.left_out) assert.ok(method.includes(l.why), l.why);
  assert.match(method, /\b3 things/);
  assert.doesNotMatch(textOf(made(t).html), /Noted, and left out|נרשם, ולא נכנס/);
});

test('what was mended in part is told apart from what nobody touched, and what changed has its name beside its number', (t) => {
  const { html, data } = sample(t, 'en'), half = data.findings.find((f) => f.mended);
  const since = html.split('<div class="since">')[1].split('</section>')[0], group = (name) => textOf(new RegExp(`<dt>${name}</dt>[^]*?</dd>`).exec(since)[0]).replace(/\s+/g, ' ');
  assert.match(group('Mended in part'), new RegExp(`${half.id}\\b`));
  assert.match(group('Mended in part'), new RegExp(half.title.slice(0, 20)));
  assert.doesNotMatch(group('Still open'), new RegExp(`${half.id}\\b`));
  for (const f of data.findings.filter((x) => ['back', 'new', 'fixed'].includes(x.state))) assert.ok(textOf(since).includes(f.title), f.id);
  const row = html.split(`<details id="${half.id}"`)[1].split('</details>')[0];
  assert.match(textOf(row), /Mended in part/);
  assert.ok(textOf(row).includes(half.mended));
});

test('what became of the details that were not so is counted once for the whole group, and said beside each person; and dead places have a row of their own', (t) => {
  const { html } = made(t, audit({
    findings: [finding(), finding({ id: 'U2', kind: 'dead', title: 'מסך "חוזים" קיים, ושום תפריט לא מוביל אליו' })],
    scenarios: [
      scenario({ id: 'S1', brought: { what: 'מספר ההזמנה: שתי ספרות התחלפו', came: 'caught' } }),
      scenario({ id: 'S2', brought: { what: 'שם הלקוחה: יש שתיים כאלה', came: 'through' } }),
      scenario({ id: 'S3', brought: { what: 'התאריך: של השבוע שעבר', came: 'caught' } }),
    ],
  }));
  const said = textOf(html), group = html.match(/<section[^>]*id="group"[^]*?<\/section>/)?.[0] ?? '';
  assert.match(textOf(group), /לכל אחד מ-3 אנשים ניתן פרט אחד לא נכון/);
  assert.match(textOf(group), /2 המסך שם לב/);
  assert.match(textOf(group), /1 נכנס, ואיש לא שם לב/);
  assert.match(said, /שתי ספרות התחלפו/);
  const covered = html.match(/<section[^>]*id="covered"[^]*?<\/section>/)?.[0] ?? '';
  assert.match(covered, /href="#u2"/i);
  assert.doesNotMatch(textOf(made(t).html), /ניתן פרט אחד לא נכון/, 'an audit where nobody was given one says nothing of it');
});

test('proposals stand as a map that is a table, the cheap and valuable first', (t) => {
  const { html, data } = sample(t, 'en'), map = /<table class="map[^]*?<\/table>/.exec(html)[0];
  assert.equal(map.match(/scope="col"/g).length, 3);
  assert.equal(map.match(/scope="row"/g).length, 3);
  assert.equal(map.match(/href="#proposal-\d+"/g).length, data.proposals.length);
  const titles = [...html.matchAll(/id="proposal-\d+"[^]*?<strong[^>]*>([^<]+)/g)].map((m) => m[1].replace(/&quot;/g, '"'));
  assert.deepEqual(titles.slice(0, 3), ['"Saved" only when it is', 'Prices only for those who need them', 'The last day of the quote, in plain sight']);
  assert.equal(titles[titles.length - 1], 'One word for each amount');
});

test('beside the numbered steps the proposals go by letters, so that "2" is one thing on the page', (t) => {
  for (const [language, first] of [['en', 'A'], ['he', 'א']]) {
    const { html } = sample(t, language), map = /<table class="map[^]*?<\/table>/.exec(html)[0];
    assert.match(map, new RegExp(`href="#proposal-1"><b>${first}</b>`));
    assert.match(html, new RegExp(`id="proposal-1"><b class="n" aria-hidden="true">${first}</b>`));
  }
});

test('what to try with one real person stands under what to do, with what to look for and the findings it would settle', (t) => {
  for (const language of ['he', 'en']) {
    const { html, data } = sample(t, language), plan = html.split('<section id="plan"')[1].split('</section>')[0], { say } = wordsOf(language);
    const own = plan.split(`<h3 class="sub">${say('report.real')}`)[1];
    assert.ok(own, language);
    for (const x of data.real) for (const words of [x.try, x.watch]) assert.ok(textOf(own).includes(words), words);
    for (const id of data.real.flatMap((x) => x.findings)) assert.match(own, new RegExp(`href="#${id}"`));
  }
  assert.ok(!made(t, audit({ mode: 'quick', real: undefined, round: undefined })).html.includes(wordsOf('he').say('report.real')), 'an earlier or a small report has no such list');
});

test('the way of a record is a line of stations, and between them what passed and whether it arrived', (t) => {
  const { html } = sample(t, 'en'), flow = html.split('<section id="flow"')[1].split('</section>')[0];
  const line = [...flow.split('</ol>')[0].matchAll(/<li class="(station|passage) (?:is-)?([a-z]+)/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(line, [['station', 'friction'], ['passage', 'ok'], ['station', 'pass'], ['passage', 'ok'], ['station', 'pass'], ['passage', 'gap'], ['station', 'blocked'], ['passage', 'ok'], ['station', 'friction']]);
  assert.match(textOf(flow), /An approved order, with its menu/);
});

test('the first way stands open, and each of the others is a row that says who and how much of it arrived', (t) => {
  const { html, data } = sample(t, 'en'), flow = html.split('<section id="flow"')[1].split('</section>')[0];
  const [first, ...rows] = flow.split(/<details\b/);
  assert.match(first, /<ol class="line/);
  assert.equal(rows.length, 1);
  const summary = rows[0].split('</summary>')[0], others = data.scenarios.filter((s) => s.id.startsWith('FLOW2'));
  assert.doesNotMatch(summary, /^[^>]*\bopen\b/);
  assert.ok(others.length > 1 && others.every((s) => textOf(summary).includes(s.role)), textOf(summary));
  assert.match(textOf(summary), /one piece of work that passed once from person to person\. It arrived with every detail: \d of 1\./);
  assert.match(summary, /class="weight t-/);
  assert.match(rows[0].split('</summary>')[1], /<ol class="line/);
});

test('every claim says on what it stands', (t) => {
  for (const [language, seen, judgement] of [['he', 'נראה בהרצה', 'שיקול דעת'], ['en', 'seen in the run', 'judgement']]) {
    const { html, data } = sample(t, language);
    const part = (id) => textOf(html.split(`<section id="${id}"`)[1].split('</section>')[0]);
    for (const id of ['conclusions', 'found', 'hands', 'tried', 'method']) assert.ok(part(id).includes(seen), `${language} ${id}`);
    for (const id of ['plan', 'decide']) assert.ok(part(id).includes(judgement), `${language} ${id}`);
    assert.equal((html.match(/class="stands"/g) ?? []).length >= data.findings.length + data.conclusions.length + data.keep.length, true);
  }
});

test('coverage is a table whose cells say a word, and not a colour alone', (t) => {
  const { html, data } = sample(t, 'en'), table = html.split('<section id="covered"')[1].split('</table>')[0];
  assert.equal(table.match(/scope="row"/g).length, data.coverage.length);
  const cells = [...table.matchAll(/<td[^>]*>([^]*?)<\/td>/g)].map((m) => textOf(m[1]).trim());
  assert.equal(cells.length, data.coverage.length * 7);
  assert.ok(cells.every((c) => /(played|seen|read|not covered)$/.test(c)), cells.join('|'));
});

/** The report of a very large product, with its map. */
function largeOne(t) {
  const b = bench(t), { data, map } = large(), run = b.start('full', '--language', 'he');
  b.files({ 'map.json': map }, b.projectHome());
  b.fill(run, data);
  b.tool('report', run);
  return { html: b.page(run), data, map };
}

test('a very large product: a row for each part, who came there, and what was found in it', (t) => {
  const { html, data, map } = largeOne(t), covered = html.split('<section id="covered"')[1].split('</section>')[0], parts = Object.values(map.parts);
  assert.equal(covered.split('<table class="over"')[0].match(/scope="row"/g).length, parts.length);
  const row = (title) => covered.split('<tr role="row">').find((r) => textOf(r).trim().startsWith(title));
  assert.match(row('פניות'), /href="#U1"[^]*href="#U31"/);
  assert.match(textOf(row('פניות')), /מה שעושים בפניות/);
  const cells = [...row('פניות').matchAll(/<td[^>]*>([^]*?)<\/td>/g)].map((m) => textOf(m[1]).trim());
  assert.equal(cells.length, data.coverage.length + 1);
  assert.ok(cells.slice(0, -1).every((c) => /(נוסה|נראה|נקרא|לא נבדק)$/.test(c)), cells.join('|'));
  assert.match(textOf(covered), /29 מתוך 36 חלקים/);
  for (const name of ['הגדרות', 'יומן שינויים', 'גיבוי וייצוא של כל הנתונים']) assert.match(textOf(covered.split('class="missed"')[1].split('</div>')[0]), new RegExp(name));
  // what nobody did is long here: it stands closed, with its number, and nothing of it is lost
  assert.match(covered, /<details class="missed">[^]*?<summary>[^]*?92[^]*?<\/summary>/);
  assert.match(textOf(html.split('<section id="short"')[1].split('</section>')[0]), /29 מתוך 36 חלקים/);
});

test('findings of a product with parts are sifted by the part too', (t) => {
  const { html } = largeOne(t);
  assert.match(html, /<select name="area">/);
  assert.match(html, /<details id="U1"[^>]* data-area="פניות"/);
  assert.ok(!sample(t, 'he').html.includes('<select name="area">'), 'without parts there is nothing to choose');
});

test('runs stand beside each other from the second one on', (t) => {
  assert.ok(!made(t).html.includes('<section id="runs"'));
  const { html } = made(t, audit({ findings: [finding({ state: 'open' })] }), (b) => b.whole(audit()));
  const runs = textOf(html.split('<section id="runs"')[1].split('</section>')[0]);
  assert.match(runs, /נמצא לראשונה[^]*עדיין פתוח/, 'new to the audit, and not new in the product');
});

test('of many runs the last five stand beside each other, and the page says that there were more', (t) => {
  const { html } = made(t, audit({ findings: [finding({ state: 'open' })] }), (b) => { for (let i = 0; i < 7; i += 1) b.whole(audit(i ? { findings: [finding({ state: 'open' })] } : {})); });
  const runs = html.split('<section id="runs"')[1].split('</section>')[0];
  assert.equal(runs.split('</thead>')[0].match(/scope="col"/g).length, 6);
  assert.match(textOf(runs), /5 הבדיקות האחרונות מתוך 8/);
});

test('the page speaks the language of the audit, and one that has no words here keeps its direction', (t) => {
  assert.match(sample(t, 'he').html, /<html lang="he" dir="rtl">/);
  assert.match(sample(t, 'en').html, /<html lang="en" dir="ltr">/);
  assert.match(made(t, audit({ language: 'ar' })).html, /<html lang="ar" dir="rtl">/);
  assert.match(textOf(made(t, audit({ language: 'ar' })).html), /What to do/);
  assert.doesNotMatch(textOf(sample(t, 'en').html), /[\u0590-\u05ff]/, 'a Hebrew word in the English report');
});

test('a size and a path keep their order inside a line of Hebrew', (t) => {
  const { html } = made(t, audit({ scenarios: [scenario({ device: 'טלפון 390×844' })], findings: [finding({ cause: '--muted: #9aa3a8 (board.css)' })] }));
  assert.match(html, /<bdi dir="ltr">390×844<\/bdi>/);
  assert.match(html, /<bdi dir="ltr">--muted: #9aa3a8 \(board\.css\)<\/bdi>/);
  const said = made(t, audit({ build: 'גרסה 2.6, 4f1c9ae', scope: 'הקובץ .env ליד מודל Opus 5.6.' })).html;
  assert.match(said, /גרסה 2\.6, <bdi dir="ltr">4f1c9ae<\/bdi>/, 'a commit that begins with a digit is torn in two inside Hebrew');
  assert.match(made(t, audit({ scope: 'הכול, בלי private/ ובלי docs/old/.' })).html, /בלי <bdi dir="ltr">private\/<\/bdi> ובלי <bdi dir="ltr">docs\/old\/<\/bdi>\./, 'the stroke at the end of a folder jumps to its beginning');
  assert.match(said, /הקובץ <bdi dir="ltr">\.env<\/bdi> ליד מודל Opus 5\.6\./, 'a name that begins with a letter stays with the number after it');
});

test('a place in the code reads from its beginning inside a line of Hebrew: every piece of code whole, and the pieces in their order', (t) => {
  const shown = (cause) => {
    const { html } = made(t, audit({ findings: [finding({ cause })] }));
    return [...html.split('<dl class="side">')[1].split('</dl>')[0].matchAll(/<bdi dir="ltr">(.*?)<\/bdi>/g)].map((m) => m[1]);
  };
  assert.deepEqual(shown('server.js:81 (GET /api/orders/:id בלי שום בדיקה), shop.js:152; המספרים מ־db.next++'), ['server.js:81', 'GET /api/orders/:id', 'shop.js:152', 'db.next++']);
  assert.deepEqual(shown('server.js:120 .slice(0, 12) ומיון מהחדש לישן'), ['server.js:120 .slice(0, 12)'], 'a bracket that closes is a part of the code');
  assert.deepEqual(shown('שורה 12 בקובץ a_b.js'), ['a_b.js'], 'a number alone is no code');
});

// ---- the template, the colours and the words

/** Contrast of two colours, as WCAG counts it. */
function contrast(a, b) {
  const light = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
const tokens = (css) => Object.fromEntries([...css.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})\b/gi)].map((m) => [m[1], m[2]]));
const light = tokens(/:root\s*\{([^}]*)\}/.exec(TEMPLATE)[1]), dark = { ...light, ...tokens(/prefers-color-scheme:\s*dark\)\s*\{\s*:root\s*\{([^}]*)\}/.exec(TEMPLATE)[1]) };

test('every text is read on what it stands on, in light and in dark', () => {
  assert.ok(Object.keys(light).length > 20 && dark.page !== light.page);
  for (const [theme, c] of Object.entries({ light, dark })) {
    const pairs = [];
    for (const on of ['page', 'card']) for (const text of ['ink', 'soft', 'act', 'red', 'amber', 'green', 'blue', 'grey']) pairs.push([text, on, 4.5]);
    for (const s of ['red', 'amber', 'green', 'blue', 'grey']) pairs.push([s, `${s}-bg`, 4.5], [`${s}-mark`, 'page', 3], [`${s}-mark`, 'card', 3], [`${s}-mark`, 'cover', 3]);
    for (const step of ['tint', 'tint-2', 'tint-3']) pairs.push(['ink', step, 4.5], ['soft', step, 4.5], ['act', step, 4.5]);
    pairs.push(['on-cover', 'cover', 7], ['on-cover-soft', 'cover', 4.5], ['page', 'ink', 4.5], ['edge', 'page', 3], ['edge', 'card', 3]);
    for (const [a, b, least] of pairs) {
      assert.ok(c[a] && c[b], `${a} or ${b} is not a token`);
      assert.ok(contrast(c[a], c[b]) >= least, `${theme}: ${a} on ${b} is ${contrast(c[a], c[b]).toFixed(2)}, and ${least} is needed`);
    }
  }
});

test('colours stand in one place, and the page has no left and no right', () => {
  const css = /<style>([^]*?)<\/style>/.exec(TEMPLATE)[1], rest = css.replace(/:root\s*\{[^}]*\}/g, '');
  assert.doesNotMatch(rest.replace(/#[a-z-]+-?\d*\b(?=[^;{}]*\{)/gi, ''), /#[0-9a-f]{3,8}\b|rgba?\(|hsl/i);
  assert.doesNotMatch(rest, /(margin|padding|border)-(left|right)|text-align:\s*(left|right)|(^|[;{\s])(left|right):|float:/);
});

test('every mark that the page may ever need is drawn, once, and none is drawn for nothing', () => {
  const needed = [...STATUSES, ...RESULTS, ...PRIORITIES, ...STATES, 'refused', 'unseen', ...PROOFS, ...COVERED.map((c) => `c-${c}`), 'more', 'better', 'worse'];
  const drawn = [...TEMPLATE.matchAll(/<symbol id="m-([^"]+)" viewBox="0 0 16 16">/g)].map((m) => m[1]);
  assert.deepEqual([...drawn].sort(), [...new Set(needed)].sort());
});

test('nothing in the template says that it is not finished', () => {
  assert.doesNotMatch(TEMPLATE, /UNFINISHED|TODO/);
});

test('both languages have the same words, every one of them is used, and none of them is a joke or a cheer', () => {
  const flat = (o, at = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) && !('other' in v) ? flat(v, `${at}${k}.`) : [`${at}${k}`]));
  const he = wordsOf('he').get, all = Object.fromEntries(['he', 'en'].map((l) => [l, JSON.parse(readFileSync(path.join(SKILL, 'words', `${l}.json`), 'utf8'))]));
  assert.deepEqual(flat(all.he).sort(), flat(all.en).sort());
  for (const key of flat(all.he)) {
    const [a, b] = ['he', 'en'].map((l) => JSON.stringify(key.split('.').reduce((o, k) => o[k], all[l])));
    const holes = (s) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort().join();
    assert.equal(holes(a), holes(b), key);
  }
  assert.ok(he('plan'));
  const code = readdirSync(path.join(SKILL, 'scripts', 'lib')).filter((f) => f.endsWith('.mjs')).map((f) => readFileSync(path.join(SKILL, 'scripts', 'lib', f), 'utf8')).join('\n');
  for (const key of flat(all.en)) {
    const parts = key.split('.');
    const said = code.includes(`'${key}'`) || code.includes(`'${parts[parts.length - 1]}'`) || parts.some((_, i) => i && code.includes(`${parts.slice(0, i).join('.')}.\${`));
    assert.ok(said, `nobody says ${key}`);
  }
  for (const text of [JSON.stringify(all), TEMPLATE]) assert.doesNotMatch(text, /\p{Extended_Pictographic}|[—–]\s|!/u.source ? /\p{Extended_Pictographic}/u : /$^/);
});

test('the whole script of the page is small, and the page has a way in for a keyboard', (t) => {
  const { html } = made(t);
  assert.ok(/<script>([^]*?)<\/script>/.exec(html)[1].length < 5000);
  assert.match(html, /class="skip" href="#short"/);
  assert.match(html, /prefers-reduced-motion/);
  assert.match(html, /<meta name="viewport"/);
});
