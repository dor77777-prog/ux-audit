// What `check` lets through and what it refuses, and in which words.
import assert from 'node:assert/strict';
import { mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ACTS } from '../skills/ux-audit/scripts/lib/rules.mjs';
import { PNG, WIDE, audit, auditOfVersion2, bench, finding, scenario } from './audit-bench.mjs';

/** The tool refuses this audit, and says these words. */
function refused(t, data, ...said) {
  const b = bench(t), run = b.start(data.mode ?? 'full', ...(data.mode === 'area' ? ['--area', data.area || 'x'] : []));
  b.fill(run, data);
  const out = b.refused('check', run);
  for (const words of said) assert.match(out, words instanceof RegExp ? words : new RegExp(words.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  return out;
}

function passes(t, data) {
  const b = bench(t), run = b.start(data.mode ?? 'full', ...(data.mode === 'area' ? ['--area', data.area] : []));
  b.fill(run, data);
  assert.match(b.tool('check', run), /^ok/);
}

test('a whole audit passes', (t) => passes(t, audit()));
test('a draft that was not filled is refused', (t) => {
  const b = bench(t);
  assert.match(b.refused('check', b.start()), /summary/);
});
test('the first line of the summary is read in large type: short, and the rest on lines of its own', (t) => {
  const line = 'אפשר לעבוד עם זה, אבל בשני מקומות המערכת אומרת שמשהו קרה, והוא לא קרה.';
  refused(t, audit({ summary: `${line} ${line} ${line}` }), 'summary: its first line');
  passes(t, audit({ summary: `${line}\n${line} ${line} ${line}` }));
});
test('every problem is said at once', (t) => refused(t, audit({ summary: '', findings: [finding({ fix: '', priority: 'P9' })] }), 'summary', 'U1.fix', 'U1.priority'));
test('what is not JSON is said, and nothing of the file is quoted', (t) => {
  const b = bench(t), run = b.start();
  writeFileSync(path.join(run, 'audit.json'), '{"summary": "אבגדה", }');
  const out = b.refused('check', run);
  assert.match(out, /not whole JSON/);
  assert.doesNotMatch(out, /אבגדה/);
});

test('a finding without a picture says what stands in its place', (t) => {
  refused(t, audit({ findings: [finding({ evidence: [] })] }), 'no_picture');
  passes(t, audit({ findings: [finding({ evidence: [], no_picture: 'נוסח ההודעה: "נשמר"' })] }));
});
test('an urgent finding was seen twice', (t) => refused(t, audit({ findings: [finding({ repeated: '' })] }), 'U1.repeated'));
test('an urgent finding is not a guess', (t) => refused(t, audit({ findings: [finding({ proof: 'judgement' })] }), 'U1.proof'));
test('what did not pass leads to a finding', (t) => refused(t, audit({ scenarios: [scenario({ findings: [] })] }), 'S1: did not pass'));
test('a finding that nobody wrote is not named', (t) => refused(t, audit({ scenarios: [scenario({ findings: ['U9'] })] }), 'U9'));
test('what was mended in part says what already holds, and is still open', (t) => {
  refused(t, audit({ findings: [finding({ state: 'new', mended: 'the sum is right now' })] }), 'U1.mended');
  refused(t, audit({ findings: [finding({ state: 'new', mended: 7 })] }), 'U1.mended');
});

test('a full report says what to try with one real person: a few things, each with what to look for and the findings that it would settle', (t) => {
  const one = { try: 'לבקש ממוקדנית חדשה להעביר קריאה למישהו אחר', watch: 'אם היא מחכה לאישור או סוגרת מיד', findings: ['U1'] };
  passes(t, audit({ real: [one] }));
  refused(t, audit({ real: undefined }), 'real: ');
  refused(t, audit({ real: Array(6).fill(one) }), 'real: ', 'five');
  refused(t, audit({ real: [{ ...one, watch: '' }] }), 'real[0].watch');
  refused(t, audit({ real: [{ ...one, findings: [] }] }), 'real[0].findings');
  refused(t, audit({ real: [{ ...one, findings: ['U9'] }] }), 'real[0]', 'U9');
  passes(t, audit({ mode: 'quick', real: undefined, round: undefined }));
});

test('what is known says where', (t) => refused(t, audit({ findings: [finding({ state: 'known' })] }), 'known_ref'));

test('a picture that is missing, outside or a link is refused', (t) => {
  refused(t, audit({ findings: [finding({ evidence: ['shots/none.png'] })] }), 'none.png');
  refused(t, audit({ findings: [finding({ evidence: ['../secret.png'] })] }), 'secret.png');
  const b = bench(t), run = b.start();
  b.fill(run, audit({ findings: [finding({ evidence: ['shots/link.png'] })] }));
  writeFileSync(path.join(b.root, 'far.png'), PNG);
  // on Windows a link to a file may be made only by whoever was given the right
  try { symlinkSync(path.join(b.root, 'far.png'), path.join(run, 'shots', 'link.png')); } catch (error) { if (error.code === 'EPERM') return t.skip('no right to make a link here'); throw error; }
  assert.match(b.refused('check', run), /link\.png/);
});

test('a file that is called a picture and is not one is refused', (t) => {
  const b = bench(t), run = b.start();
  b.fill(run, audit({ findings: [finding({ evidence: ['shots/S1-02.png'] })] }));
  writeFileSync(path.join(run, 'shots', 'S1-02.png'), '<svg onload="x">');
  assert.match(b.refused('check', run), /S1-02\.png.*not a picture/);
});

test('a finding says where on a wide picture to look, and the place is inside the picture', (t) => {
  const b = bench(t), run = b.start(), said = (look, more) => { b.fill(run, audit({ findings: [finding({ look, ...more })] })); writeFileSync(path.join(run, 'shots', 'S1-01.png'), WIDE); };
  said(undefined);
  assert.match(b.refused('check', run), /U1\.look: where to look in shots\/S1-01\.png, \{"shots\/S1-01\.png": \[x, y, width, height\]\}/);
  said({ 'shots/S1-01.png': [1400, 20, 200, 40] });
  assert.match(b.refused('check', run), /U1\.look.*outside of the picture, which is 1440x900/);
  said({ 'shots/S1-01.png': [1, 2, 0, 'a'] });
  assert.match(b.refused('check', run), /U1\.look/);
  said({ 'shots/other.png': [1, 2, 30, 40], 'shots/S1-01.png': [10, 20, 200, 40] });
  assert.match(b.refused('check', run), /U1\.look: shots\/other\.png is not in its evidence/);
  said({ 'shots/S1-01.png': [10, 20, 200, 40] });
  assert.match(b.tool('check', run), /^ok/);
  said(undefined, { state: 'fixed', priority: 'P2' });
  assert.doesNotMatch(b.refused('check', run), /look/, 'what is mended has nothing to ring');
});

test('words that only a programmer knows are pointed at, and stop nothing', (t) => {
  const b = bench(t), run = b.start(), said = (data) => { b.fill(run, data); return b.tool('check', run); };
  const out = said(audit({ findings: [finding({ happened: 'השרת מחזיר JSON ריק, לפי ה-README.', fix: 'לתקן את app.js', cause: 'server/app.js:12, HTTP 422' })], conclusions: [{ title: 'העוגייה נשארת', says: 'ככה.', findings: ['U1'] }] }));
  assert.match(out, /^ok/);
  for (const words of ['U1.happened: JSON, README', 'U1.fix: app.js', 'conclusions[0].title: העוגייה']) assert.ok(out.includes(words), words);
  assert.doesNotMatch(out, /422|server\/app/);
  assert.doesNotMatch(said(audit({ findings: [finding({ happened: 'כתוב על המסך "null ₪", וגם «API error».' })] })), /programmer/, 'what stands on the screen is quoted as it is');
  assert.doesNotMatch(said(audit()), /programmer/);
  // a name out of the code, and a number out of the instructions of this package
  const names = said(audit({ findings: [finding({ fix: 'כמו ב-sheets.addPrescription, ולפי staff.wage', cause: 'medical.allergies' })], next: { order: [{ title: 'לתקן', why: 'עדשה 10 לא נבדקה, ראו example.com', effort: 'S', findings: ['U1'] }], small: [] }, boundaries: ['קורא מסך (עדשה 10): לא נבדק', 'lens 4: later'] }));
  for (const words of ['U1.fix: sheets.addPrescription, staff.wage', 'next.order[0].why: עדשה 10', 'boundaries[0]: עדשה 10', 'boundaries[1]: lens 4']) assert.ok(names.includes(words), `${words}\n${names}`);
  assert.doesNotMatch(names, /medical\.allergies|example\.com/);
  // the head of the page and what to do next are read first of all
  const head = said(audit({ project: 'ניהול הזמנות (apps/web)', scope: 'הכול, בלי ‎/ours', next: { order: [{ title: 'סבב retest אחרי התיקון, 24/7, ו/או טלפון', why: 'לתקן', effort: 'S', findings: ['U1'] }], small: [] } }));
  for (const words of ['project: apps/web', 'scope: /ours', 'next.order[0].title: retest']) assert.ok(head.includes(words), `${words}\n${head}`);
  assert.doesNotMatch(head, /24\/7|ו\/או/);
  // whoever checked is a person to the reader, and not the name of a file
  mkdirSync(path.join(run, 'results'), { recursive: true });
  writeFileSync(path.join(run, 'results', 'sweep-1.json'), JSON.stringify({ round: [], claims: [{ id: 'W2', act: 'twice', where: 'x', got: 'y', again: '1/2' }] }));
  const files = said(audit({ findings: [finding({ happened: 'נראה גם ב-sweep-2.' })], keep: [{ says: 'השמירה עומדת בלחיצה כפולה (sweep-1)', proof: 'seen' }], left_out: [{ claims: ['sweep-1:W2'], why: 'לא חזר אצל ux-checker' }] }));
  for (const words of ['U1.happened: sweep-2', 'keep[0].says: sweep-1', 'left_out[0].why: ux-checker']) assert.ok(files.includes(words), `${words}\n${files}`);
  assert.doesNotMatch(files, /W2/);
});

test('the names that the package gives to its own things are pointed at where a person reads', (t) => {
  const b = bench(t), run = b.start(), said = (data) => { b.fill(run, data); return b.tool('check', run); };
  const he = said(audit({ boundaries: ['המילה מע״מ: עובר ל־real', 'נשאל ב-decisions, וגם stopped', 'כמו hand-9, ו־need-18', 'ראו not_so', 'הכפתור "real" נשאר'] }));
  for (const words of ['boundaries[0]: real', 'boundaries[1]: decisions, stopped', 'boundaries[2]: hand-9, need-18', 'boundaries[3]: not_so']) assert.ok(he.includes(words), `${words}\n${he}`);
  assert.doesNotMatch(he, /boundaries\[4\]/, 'what is quoted from the screen stays');
  const en = said(audit({ language: 'en', summary: 'A real loss', scope: 'All', findings: [finding({ title: 'A', where: 'x', happened: 'It stopped a real person', impact: 'x', fix: 'x', check: 'x', who: 'x' })], boundaries: ['see left_out', 'the decisions of the owner'] }));
  assert.match(en, /boundaries\[0\]: left_out/);
  assert.doesNotMatch(en, /boundaries\[1\]|U1\.happened|summary/, 'in English these are plain words');
});

test('ids go into the addresses of the page, so they are plain', (t) => {
  refused(t, audit({ scenarios: [scenario({ id: 'S 1"><b>' })] }), /\.id:/);
  refused(t, audit({ scenarios: [scenario(), scenario()] }), 'S1.id: twice');
  refused(t, audit({ findings: [finding(), finding()] }), 'U1: twice');
});

test('version 3 says who did what on which model, and in which language it is written', (t) => {
  refused(t, audit({ language: undefined, models: [] }), 'language', 'models');
  refused(t, audit({ models: [{ who: 'הבודקים', did: '' }] }), 'models[0].did', 'models[0].model');
  refused(t, audit({ language: 'en' }), /language: says en, and the words are written from right to left/);
  passes(t, audit({ language: 'ar' }));
});

test('an audit of the version before is told what to add', (t) => refused(t, auditOfVersion2(), 'version: 3', 'conclusions', 'models'));

test('a scenario that was played says how many moves it took and how many of them were wrong', (t) => {
  refused(t, audit({ scenarios: [scenario({ moves: undefined, wrong: undefined, minutes: undefined })] }), 'S1.moves', 'S1.wrong', 'S1.minutes');
  refused(t, audit({ scenarios: [scenario({ moves: 3, wrong: 5 })] }), 'S1.wrong: more than its moves');
  refused(t, audit({ scenarios: [scenario({ moves: '9' })] }), 'S1.moves');
  passes(t, audit({ scenarios: [scenario({ moves: null, wrong: null, minutes: null })] }));
  passes(t, audit({ scenarios: [scenario(), scenario({ id: 'S2', status: 'untested', steps: [], findings: [], evidence: [], moves: undefined, wrong: undefined, minutes: undefined })] }));
});

test('coverage says of every role and every area whether it was played, seen, read or not', (t) => {
  refused(t, audit({ coverage: [] }), 'coverage: a full run says');
  refused(t, audit({ coverage: [{ role: 'א', areas: { הזמנות: 'played', תפריט: 'seen' } }, { role: 'ב', areas: { הזמנות: 'maybe' } }] }), 'coverage[1].areas.הזמנות', 'coverage[1].areas.תפריט');
  passes(t, audit({ mode: 'quick', coverage: [] }));
});

test('a full run says what was tried on every screen from the one list, and what was not and why', (t) => {
  const tried = Object.fromEntries(ACTS.map((a) => [a, 'ok'])), { offline, twice, ...others } = tried;
  const screen = (more) => ({ screen: 'כרטיס קריאה', role: 'מוקדנית', tried, ...more });
  refused(t, audit({ round: [] }), 'round: nobody tried', 'empty', 'offline');
  refused(t, audit({ round: undefined }), 'round');
  const out = refused(t, audit({ round: [screen({ tried: others })] }), 'round: nobody tried');
  assert.match(out, /nobody tried twice, offline\b/, 'only what is missing is named');
  passes(t, audit({ round: [screen({ tried: others }), screen({ screen: 'רשימה', tried: { sight: 'ok', twice: ['U1'] } })], round_not: { offline: 'הדף נטען מחדש בלי רשת' } }));
  refused(t, audit({ round: [screen({ tried }), screen({ screen: 'רשימה', tried: { twice: 'ok' } }), screen({ screen: 'חיפוש', tried: { none: 'ok' } })] }), 'round: 2 screens on which something was tried and nobody looked at them whole ("sight"): רשימה, חיפוש');
  passes(t, audit({ round: [screen({ tried }), screen({ screen: 'רשימה', tried: { sight: 'ok' } }), screen({ screen: 'רשימה', tried: { list: 'ok' } })] }));
  refused(t, audit({ round: [screen({ tried: { ...tried, twice: ['U9'] } })] }), 'U9');
  refused(t, audit({ round: [screen({ tried: { ...tried, twice: 'maybe', dance: 'ok' } })] }), 'round[0].tried.twice', 'round[0].tried.dance');
  refused(t, audit({ round: [screen({ screen: '', role: '' })] }), 'round[0].screen', 'round[0].role');
  refused(t, audit({ round: [screen({ tried: others })], round_not: { offline: '' } }), 'round_not.offline');
});

test('a list against what belongs in it and two things together are asked for, and a run that was opened before them is not asked', (t) => {
  const { list, both, ...before } = Object.fromEntries(ACTS.map((a) => [a, 'ok'])), round = [{ screen: 'כרטיס קריאה', role: 'מוקדנית', tried: before }];
  assert.deepEqual([list, both], ['ok', 'ok']);
  assert.match(refused(t, audit({ round }), 'round: nobody tried'), /nobody tried both, list on any screen/);
  const b = bench(t), at = b.start('full'), about = `${at}/run.json`;
  b.files({ 'run.json': { ...b.read(about), asks: 4 } }, at);
  b.fill(at, audit({ round }));
  assert.match(b.tool('check', at), /^ok/);
});

test('one module is gone over by the same list, a look at what changed is not, and neither is what could not be run at all', (t) => {
  refused(t, audit({ mode: 'area', area: 'קריאות', round: [] }), 'round: nobody tried');
  passes(t, audit({ mode: 'quick', round: undefined }));
  passes(t, audit({ round: [], scenarios: [scenario({ status: 'untested', steps: [], evidence: [], findings: [] })] }));
});

test('a full run without a conclusion is refused, and a conclusion stands on findings that are there', (t) => {
  refused(t, audit({ conclusions: [] }), 'conclusions: a full run ends with one');
  refused(t, audit({ conclusions: [{ title: 'א', says: 'ב', findings: [] }] }), 'conclusions[0].findings');
  refused(t, audit({ conclusions: [{ title: 'א', says: 'ב', findings: ['U7'] }] }), 'U7');
  passes(t, audit({ mode: 'quick', conclusions: [] }));
  passes(t, audit({ findings: [], scenarios: [scenario({ status: 'pass', findings: [] })], proposals: [], conclusions: [{ title: 'הכול עבד', says: 'איש לא נתקע.', findings: [] }] }));
});

test('a proposal says what it is worth, what it costs and how to begin', (t) => {
  const p = audit().proposals[0];
  refused(t, audit({ proposals: [{ ...p, value: 4, effort: 'XL', first_step: '' }] }), 'proposals[0].value', 'proposals[0].effort', 'proposals[0].first_step');
  refused(t, audit({ proposals: [{ ...p, findings: ['U8'] }] }), 'U8');
  passes(t, audit({ proposals: [{ ...p, findings: [] }] }));
});

test('a check of one part says which part', (t) => {
  refused(t, audit({ mode: 'area', area: '' }), 'area: ');
  passes(t, audit({ mode: 'area', area: 'קריאות' }));
});

const flow = (id, role, more = {}) => scenario({ id, role, status: 'pass', findings: [], ...more });
const hand = (more = {}) => ({ from: 'מנהלת', to: 'טכנאי', what: 'סירוב', sees: '"נדחתה"', back: 'לא יודעת', result: 'gap', proof: 'seen', findings: ['U1'], ...more });

test('a hand-over says on what it stands, and between which two of a flow it was', (t) => {
  refused(t, audit({ handoffs: [hand({ proof: undefined })] }), 'handoffs[0].proof');
  passes(t, audit({ handoffs: [hand({ proof: undefined, result: 'untested' })] }));
  refused(t, audit({ handoffs: [hand({ between: ['FLOW1-A', 'FLOW1-Z'] })] }), 'FLOW1-Z');
});

test('what did not arrive is a finding, or says why it is none', (t) => {
  refused(t, audit({ handoffs: [hand({ findings: undefined })] }), 'handoffs[0].findings', 'why');
  refused(t, audit({ handoffs: [hand({ findings: ['U9'] })] }), 'U9');
  passes(t, audit({ handoffs: [hand({ findings: undefined, why: 'כך הוחלט: decisions.md 4' })] }));
  passes(t, audit({ handoffs: [hand({ findings: undefined, result: 'ok' }), hand({ findings: undefined, result: 'untested' })] }));
});

test('a flow in which nobody said what passed between two of its people is refused', (t) => {
  const scenarios = [scenario(), flow('FLOW1-A', 'מנהלת'), flow('FLOW1-B', 'טכנאי')];
  refused(t, audit({ scenarios }), 'FLOW1-A to FLOW1-B');
  passes(t, audit({ scenarios, handoffs: [hand()] }));
  passes(t, audit({ scenarios, handoffs: [hand({ from: 'המנהלת בבוקר', between: ['FLOW1-A', 'FLOW1-B'] })] }));
});

test('what works well may say on what it stands', (t) => {
  passes(t, audit({ keep: ['החיפוש מהיר', { says: 'הסכום ברור', proof: 'seen' }] }));
  refused(t, audit({ keep: [{ says: '', proof: 'maybe' }] }), 'keep[0].says', 'keep[0].proof');
});

test('a password or a key does not go into a report', (t) => {
  refused(t, audit({ environment: 'postgres://dana:k9Qx@db.example.com/live' }), 'environment: ', 'a password or a key');
  refused(t, audit({ findings: [finding({ happened: `מפתח ${'sk_'}live_4eC39HqLyjWDarjtT1zdp7dc` })] }), 'findings[0].happened');
});

test('a number that the ledger gave to one thing is not used for another', (t) => {
  const b = bench(t);
  b.whole(audit());
  const run = b.start();
  b.fill(run, audit({ findings: [finding({ title: 'משהו אחר' })] }));
  assert.match(b.refused('check', run), /U1: the ledger already has it/);
  b.fill(run, audit({ findings: [finding({ id: 'U2', state: 'open' })], scenarios: [scenario({ findings: ['U2'] })], conclusions: [{ title: 'א', says: 'ב', findings: ['U2'] }], proposals: [] }));
  assert.match(b.refused('check', run), /U2: is not in the ledger/);
});

test('a run is found by its name, and by itself when it is the only open one', (t) => {
  const b = bench(t);
  assert.match(b.refused('check'), /no run was started/);
  const run = b.start();
  b.fill(run, audit());
  assert.match(b.tool('check'), /^ok/);
  assert.match(b.tool('check', path.basename(run)), /^ok/);
  b.start('quick');
  assert.match(b.refused('check'), /several runs are open[^]*quick/);
});
