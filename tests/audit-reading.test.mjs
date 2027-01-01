// The report is held against what was written down: how often a thing came back is counted by the tool, and whoever did not write the report reads it line by line.
import assert from 'node:assert/strict';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ASKS } from '../skills/ux-audit/scripts/lib/reading.mjs';
import { audit, bench, finding, scenario } from './audit-bench.mjs';

const S1 = { id: 'S1', jobs: [{ job: 'phone', end: 'gaveup', told: 'כתוב נשמר, והמספר הישן חזר', moves: 9, wrong: 2, steps: ['פתחתי קריאה'] }], stops: [{ where: 'כרטיס קריאה', got: 'המספר הישן חזר' }, { where: 'רשימה', got: 'הקריאה הוותיקה בתחתית' }], after: { ease: 2, again: 'forced', tell: 'אי אפשר לסמוך על זה', missed: [], change: '' } };
const CHECK = { claims: [{ id: 'C1', of: ['S1:1'], again: '2/2', what: 'product', seen: 'חזר' }] };
const SHOWS = { pictures: [{ id: 'U1', picture: 'shots/S1-01.png', says: 'shows' }] };
const READ = { lines: [], passes_by: [], thin: [], notes: { 'S1:1': 'gone', 'S1:2': 'told' } };
const files = (more = {}) => Object.fromEntries(Object.entries({ S1, 'check-1': CHECK, pictures: SHOWS, reading: READ, ...more }).filter(([, v]) => v).map(([name, v]) => [`results/${name}.json`, v]));
const told = (more = {}) => audit({ findings: [finding({ from: ['S1:1', 'S1:2'], ...more })], group: { agree: [{ says: 'כולם נעצרו באותו מקום', who: ['S1', 'S1'] }], split: [] } });

function run(t, data, results = files()) {
  const b = bench(t), at = b.start(data.mode);
  b.fill(at, data);
  rmSync(path.join(at, 'results'), { recursive: true });
  b.files(results, at);
  return { b, at };
}
const pageOf = ({ b, at }) => { b.tool('report', at); return b.page(at).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); };

test('how many times it came back is read out of the files of those who tried it, and not out of a sentence of the report', (t) => {
  const sweep = { round: [], claims: [{ id: 'W1', act: 'twice', where: 'כרטיס', got: 'אותו דבר', again: '3/3 (שלוש רשומות)' }] };
  const said = pageOf(run(t, told({ from: ['S1:1', 'S1:2', 'sweep-1:W1'], repeated: '7 מתוך 7 אצל כולם' }), files({ 'sweep-1': sweep, reading: { ...READ, notes: { ...READ.notes, 'sweep-1:W1': 'gone' } } })));
  assert.match(said, /כשמישהו אחר ניסה שוב: 2 מתוך 2/);
  assert.match(said, /כשעברנו על כל המסכים: 3 מתוך 3/);
  assert.doesNotMatch(said, /7 מתוך 7/);
});

test('where no file says it, the words of the report stand as they were', (t) => {
  const { of: _, ...old } = CHECK.claims[0];
  assert.match(pageOf(run(t, told({ repeated: '2 מתוך 2, בודקת אחרת' }), files({ 'check-1': { claims: [old] } }))), /2 מתוך 2, בודקת אחרת/);
});

test('a heavy finding needs no sentence about it when a checker says which note was tried', (t) => {
  const { b, at } = run(t, told({ repeated: undefined }));
  assert.match(b.tool('check', at), /^ok/);
  const none = run(t, told({ repeated: undefined }), files({ 'check-1': { claims: [{ ...CHECK.claims[0], of: ['S1:9'] }] } }));
  assert.match(none.b.refused('check', none.at), /U1\.repeated/);
});

test('a finding against its own checker does not stand without a word', (t) => {
  for (const claim of [{ again: '0/3', what: 'product' }, { again: '2/2', what: 'slip' }]) {
    const results = files({ 'check-1': { claims: [{ ...CHECK.claims[0], ...claim }] } }), { b, at } = run(t, told(), results);
    assert.match(b.refused('check', at), /U1: check-1 .*(0\/3|slip)/);
    const answered = run(t, { ...told(), answered: { U1: 'הבודק ניסה על רשומה סגורה; בפתוחה זה חזר לשתי בודקות' } }, results);
    assert.match(answered.b.tool('check', answered.at), /^ok/);
  }
});

test('a whole check asks for somebody who did not write the report and read it against what was written down', (t) => {
  const { b, at } = run(t, told(), files({ reading: null })), out = b.refused('check', at);
  assert.match(out, /results\/reading\.json/);
  assert.match(out, /audit\.mjs sheet/);
});

test('a quick check is read too, and one that somebody played alone, with no agents, asks for no reader', (t) => {
  const quick = run(t, { ...told(), mode: 'quick' }, files({ reading: null, 'check-1': null }));
  assert.match(quick.b.refused('check', quick.at), /results\/reading\.json/);
  const alone = run(t, { ...told({ from: undefined }), mode: 'quick' }, {});
  assert.match(alone.b.tool('check', alone.at), /^ok/);
});

test('a run that was opened before this was asked for is asked for nothing new', (t) => {
  const { b, at } = run(t, told(), files({ reading: null })), file = path.join(at, 'run.json'), about = JSON.parse(readFileSync(file, 'utf8'));
  assert.equal(about.asks, ASKS);
  delete about.asks;
  writeFileSync(file, JSON.stringify(about));
  assert.match(b.tool('check', at), /^ok/);
});

test('a line that says more than was written down is changed, or it is said why it stays', (t) => {
  const reading = { ...READ, lines: [{ at: 'group.agree[0].says', line: 'כולם נעצרו  באותו מקום', says: 'more', is: 'רק S1 נעצרה' }] };
  const { b, at } = run(t, told(), files({ reading }));
  assert.match(b.refused('check', at), /group\.agree\[0\]\.says: .*רק S1 נעצרה/);
  b.fill(at, { ...told(), group: { agree: [{ says: 'מי שתיקנה טלפון נעצרה', who: ['S1', 'S1'] }], split: [] } });
  assert.match(b.tool('check', at), /^ok/);
  b.fill(at, { ...told(), answered: { 'group.agree[0].says': 'S1 שיחקה פעמיים' } });
  assert.match(b.tool('check', at), /^ok/);
});

test('a note that the mend of its finding passes by comes out of it, or it is said why it stays', (t) => {
  const reading = { ...READ, passes_by: [{ finding: 'U1', note: 'S1:2', lost: 'הקריאה הוותיקה בתחתית', weight: 'P2' }] };
  const { b, at } = run(t, told(), files({ reading })), out = b.refused('check', at);
  assert.match(out, /U1: .*S1:2.*הקריאה הוותיקה בתחתית/);
  b.fill(at, audit({ findings: [finding({ from: ['S1:1'] }), finding({ id: 'U2', title: 'הוותיקה בתחתית', priority: 'P2', from: ['S1:2'] })], group: told().group }));
  assert.match(b.refused('check', at), /nobody held: U2 /, 'a finding that came in now is held as the others were');
  b.files({ 'results/pictures-2.json': { pictures: [{ ...SHOWS.pictures[0], id: 'U2' }] } }, at);
  assert.match(b.tool('check', at), /^ok/);
  b.fill(at, { ...told(), answered: { 'S1:2': 'אותו תיקון סוגר גם את זה' } });
  assert.match(b.tool('check', at), /^ok/);
});

test('of every note that was joined to others the reader says one word, so that none is passed over in silence', (t) => {
  const silent = run(t, told(), files({ reading: { ...READ, notes: {} } }));
  assert.match(silent.b.refused('check', silent.at), /results\/reading\.json: no word in "notes" of 2 .*S1:1, S1:2/);
  const lost = run(t, told(), files({ reading: { ...READ, notes: { 'S1:1': 'gone', 'S1:2': 'lost' } } }));
  assert.match(lost.b.refused('check', lost.at), /S1:2 .*"lost".*passes_by/);
  const other = run(t, told(), files({ reading: { ...READ, notes: { 'S1:1': 'gone', 'S1:2': 'maybe' } } }));
  assert.match(other.b.refused('check', other.at), /S1:2.*gone.*told.*lost/);
  // a finding of one note is that note
  const one = run(t, { ...told({ from: ['S1:1'] }), left_out: [{ claims: ['S1:2'], why: 'הוחלט כך: README' }] }, files({ reading: { ...READ, notes: {} } }));
  assert.match(one.b.tool('check', one.at), /^ok/);
});

test('a reason that does not answer its note is written better, or the note becomes a finding', (t) => {
  const out_ = (why) => ({ ...told({ from: ['S1:1'] }), left_out: [{ claims: ['S1:2'], why }] });
  const reading = { ...READ, thin: [{ note: 'S1:2', line: 'לא חשוב', is: 'מישהי נעצרה שם' }] };
  const { b, at } = run(t, out_('לא חשוב'), files({ reading }));
  assert.match(b.refused('check', at), /left_out: .*S1:2.*מישהי נעצרה שם/);
  b.fill(at, out_('הוחלט כך: README, "סדר הרשימה"'));
  assert.match(b.tool('check', at), /^ok/);
});

test('somebody is said to have noticed what was not so only when their own file says what showed it to them', (t) => {
  const brought = (came) => ({ ...told(), scenarios: [scenario({ brought: { what: 'מספר הבית', came } })] });
  for (const came of ['mended', 'caught']) {
    const { b, at } = run(t, brought(came));
    assert.match(b.refused('check', at), new RegExp(`scenarios\\.S1\\.brought\\.came: "${came}".*not_so`));
    b.fill(at, { ...brought(came), answered: { 'scenarios.S1.brought.came': 'זה כתוב אצלה בעצירה הראשונה' } });
    assert.match(b.tool('check', at), /^ok/);
  }
  const wrote = run(t, brought('mended'), files({ S1: { ...S1, not_so: [{ knew: 'בית 21', was: 'בית 12', told_by: 'הכרטיס' }] } }));
  assert.match(wrote.b.tool('check', wrote.at), /^ok/);
  const passed = run(t, brought('through'));
  assert.match(passed.b.tool('check', passed.at), /^ok/);
});

test('the sheet lays each line of the report beside what was written down, whole, and says where it is', (t) => {
  const long = 'השורה נעלמה '.repeat(40).trim(), data = told({ from: ['S1:1'] });
  const { b, at } = run(t, { ...data, left_out: [{ claims: ['S1:2'], why: 'לא חזר' }] }, files({ S1: { ...S1, stops: [S1.stops[0], { where: 'רשימה', got: long }] } }));
  const file = b.tool('sheet', at).trim().split('\n')[0], sheet = readFileSync(file, 'utf8');
  assert.equal(path.dirname(file), at);
  assert.match(sheet, /U1[^\n]*כתוב נשמר ולא נשמר[^]*fix: להראות שהשמירה נכשלה[^]*S1:1[^\n]*המספר הישן חזר/);
  assert.ok(sheet.includes(long), 'nothing is cut');
  assert.match(sheet, /group\.agree\[0\]\.says[^]*כולם נעצרו באותו מקום/);
  assert.match(sheet, /S1[^]*gaveup[^]*אי אפשר לסמוך על זה/);
  assert.match(sheet, /conclusions\[0\]\.says/);
});

test('a sheet that is too long for one reader is shared between two, and it says where the second begins', (t) => {
  const { b, at } = run(t, told(), files({ S1: { ...S1, keep: Array.from({ length: 1300 }, (_, i) => `${i} ${'מה שעבד '.repeat(20)}`) } }));
  const said = b.tool('sheet', at), [, from] = /two readers[^\n]*line (\d+)/.exec(said);
  assert.match(readFileSync(said.split('\n')[0], 'utf8').split('\n')[from - 1], /^## Each finding/);
  assert.doesNotMatch(run(t, told()).b.tool('sheet'), /two readers/);
});

test('the sheet holds what a line of the report can rest on: the checker in full, what the round tried, and what is said at the end', (t) => {
  const { b, at } = run(t, { ...told(), keep: ['לחיצה כפולה עושה קריאה אחת'], next: { order: [{ title: 'לתקן השבוע', why: 'מתקשרים למספר לא נכון', effort: 'S', findings: ['U1'] }], small: [] }, lessons: ['אין רשומות ישנות'] }, files({
    'check-1': { claims: [{ ...CHECK.claims[0], stored: 'המספר הישן נשאר בנתונים', known: 'לא מצאתי' }] },
    'sweep-1': { round: [{ screen: 'כרטיס', role: 'מוקדנית', tried: { twice: 'ok', empty: ['W1'] } }], claims: [] },
  }));
  const sheet = readFileSync(b.tool('sheet', at).trim().split('\n')[0], 'utf8');
  assert.match(sheet, /^- summary: /m);
  assert.match(sheet, /check-1:C1 2\/2 product[^]*המספר הישן נשאר בנתונים/);
  assert.match(sheet, /sweep-1[^\n]*כרטיס[^\n]*מוקדנית[^\n]*twice: ok[^\n]*empty: W1/);
  assert.match(sheet, /- next\.order\[0\]\.title: לתקן השבוע/);
  assert.match(sheet, /- lessons\[0\]: אין רשומות ישנות/);
});

test('what the reader held against a line is not lost because they did not copy it as it stands', (t) => {
  const line = { at: 'group.agree[0].says', says: 'more', is: 'רק S1 נעצרה' }, about = (reading) => files({ reading: { ...READ, ...reading } });
  // the place before it, other quotation marks: it is the same line, and it still stands
  const near = run(t, told(), about({ lines: [{ ...line, line: '- group.agree[0].says: "כולם נעצרו באותו מקום".' }] }));
  assert.match(near.b.refused('check', near.at), /group\.agree\[0\]\.says: .*רק S1 נעצרה/);
  // told in other words: nobody can know whether it was mended
  const { b, at } = run(t, told(), files({ reading: null }));
  b.tool('sheet', at);
  b.files(about({ lines: [{ ...line, line: 'כל האנשים נתקעו שם' }] }), at);
  assert.match(b.refused('check', at), /results\/reading\.json: lines\[0\] .*word for word/);
  // a line that was mended stood in the sheet that they read, also when another sheet was made since
  b.files(about({ lines: [{ ...line, line: 'כולם נעצרו באותו מקום' }] }), at);
  b.fill(at, { ...told(), group: { agree: [{ says: 'S1 נעצרה', who: ['S1', 'S1'] }], split: [] } });
  b.tool('sheet', at);
  assert.match(b.tool('check', at), /^ok/);
  // a note that is no note
  b.files(about({ passes_by: [{ finding: 'U1', note: 'S1:22', lost: 'משהו', weight: 'P2' }] }), at);
  assert.match(b.refused('check', at), /results\/reading\.json: .*S1:22/);
});

test('a long report is read by two, each a half, and what both held against it counts', (t) => {
  const first = { ...READ, lines: [{ at: 'group.agree[0].says', line: 'כולם נעצרו באותו מקום', says: 'more', is: 'רק S1 נעצרה' }] }, second = { ...READ, passes_by: [{ finding: 'U1', note: 'S1:2', lost: 'הוותיקה בתחתית', weight: 'P2' }] };
  const { b, at } = run(t, told(), files({ reading: null, 'reading-a': first, 'reading-b': second })), out = b.refused('check', at);
  assert.match(out, /רק S1 נעצרה/);
  assert.match(out, /הוותיקה בתחתית/);
  assert.doesNotMatch(out, /is not there/);
});

test('where there is nobody else to read it, the reason stands in the report and is said to whoever reads it', (t) => {
  const { b, at } = run(t, { ...told(), reading_not: 'לא היה מי שיקרא מלבד הכותב' }, files({ reading: null }));
  assert.match(b.tool('check', at), /^ok/);
  assert.match(pageOf({ b, at }), /לא היה מי שיקרא מלבד הכותב/);
});

test('the page says how much of the report was mended after it was read, and how much stayed', (t) => {
  const reading = { ...READ, lines: [{ at: 'group.agree[0].says', line: 'כולם נעצרו באותו מקום', says: 'more', is: 'רק S1' }], passes_by: [{ finding: 'U1', note: 'S1:2', lost: 'אחר', weight: 'P2' }] };
  const at = run(t, { ...told({ from: ['S1:1'] }), left_out: [{ claims: ['S1:2'], why: 'הוחלט כך: README' }], answered: { 'group.agree[0].says': 'S1 שיחקה פעמיים' } }, files({ reading }));
  assert.match(pageOf(at), /לא התאימו: 2\. נשארו כפי שהיו, עם נימוק: 1\./);
});

test('whoever reads audit.json alone later finds there how often a heavy finding came back', (t) => {
  const { b, at } = run(t, told({ repeated: undefined }));
  b.tool('report', at);
  assert.match(b.read(path.join(at, 'audit.json')).findings[0].repeated, /2 מתוך 2/);
});

test('under a conclusion the page counts who met it, so that nobody has to write it', (t) => {
  const people = [scenario({ persona: 'חנה, 71' }), scenario({ id: 'S2', persona: 'רמי, 19', status: 'pass', findings: [] })];
  const said = pageOf(run(t, { ...told(), scenarios: people, group: undefined }));
  assert.match(said, /נתקלו בזה: 1 מתוך 2 אנשים/);
});

test('each case that the report names is a line of the sheet, so that somebody holds it against the note', (t) => {
  const { b, at } = run(t, told()), sheet = readFileSync(b.tool('sheet', at).trim().split('\n')[0], 'utf8');
  assert.match(sheet, /U1\.cases\[1\]\.says: כך זה היה במקרה S1:2/);
  assert.match(sheet, /U1\.cases\[1\][^\n]*\n[^\n]*S1:2/);
});
