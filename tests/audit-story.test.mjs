// `audit.mjs story`: the account of a story by its commands, and what a run, its check, its claims and its report do with it.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { PNG, audit, bench, finding } from './audit-bench.mjs';
import { makePage } from '../skills/ux-audit/scripts/lib/page.mjs';
import { TURNS } from '../skills/ux-audit/scripts/lib/story.mjs';

/** A cancelled order whose deposit nobody sees: S1 of a run, played by the commands. */
export function playedStory(b, at, { id = 'S1', to = 'end' } = {}) {
  const T = (...words) => b.tool('story', ...words, '--run', at);
  T('open', id, '--record', 'הזמנה 1042', '--turn', 'cancelled', '--says', 'הוזמן שולחן, שולמה מקדמה, ובוטל');
  T('owes', id, 'work', '--who', 'נגרייה', '--to', 'לקוח', '--what', 'לבנות את השולחן', '--day', '1', '--after', 'נפתחה הזמנה ושולמה מקדמה', '--by', 'משרד');
  T('places', id, '/orders, /payments', '--as', 'משרד');
  T('places', id, '/orders/1042', '--as', 'משרד', '--own');
  T('done', id, 'work', '--day', '3', '--after', 'הלקוח ביטל את ההזמנה');
  T('owes', id, 'deposit', '--who', 'משרד', '--to', 'לקוח', '--what', 'להחזיר את המקדמה', '--amount', '120');
  const asked = T('ask', id);
  if (to === 'asked') return asked;
  return T('saw', id, '1,2', 'no', '3-6', 'no', '7', 'yes', 'בוטלה');
}

test('a story is played by its commands from its first day to what comes of it', (t) => {
  const b = bench(t), at = b.start('full');
  assert.match(b.tool('story'), /no story was opened in this run[^]*story open S1/);
  const asked = playedStory(b, at, { to: 'asked' });
  assert.match(asked, /7 questions on 3 pages/);
  assert.match(asked, /\/orders\/1042, as משרד \(its own page\)[^]*over/);
  assert.equal(asked.match(/להחזיר את המקדמה/g).length, 1, 'what is owed is told once, and each question names it shortly');
  writeFileSync(path.join(at, 'shots', 'S1-day3-1.png'), PNG);
  b.tool('story', 'saw', 'S1', '1', 'no', '2', 'no', '--shot', 'shots/S1-day3-1.png');
  assert.match(b.tool('story', 'saw', 'S1', '3-6', 'no', '7', 'yes', 'בוטלה'), /story-S1:1 {2}closed: .*"בוטלה".*להחזיר את המקדמה/);
  assert.match(b.tool('story', 'S1'), /day 3 {2}הלקוח ביטל את ההזמנה[^]*open at its end: deposit[^]*story-S1:1/);
  assert.match(b.tool('story'), /^S1 .*cancelled.*2 days.*deposit.*1 note.*not looked at: 0/m);
});

test('what is wrong in a command is said in words, and nothing is written', (t) => {
  const b = bench(t), at = b.start('full');
  assert.match(b.refused('story', 'open', 'S1', '--record', 'x', '--turn', 'lost'), /--turn: one of ordinary, cancelled, part, refused, silent, twice, changed/);
  assert.match(b.refused('story', 'open', 'S1', '--turn', 'ordinary'), /--record/);
  assert.match(b.refused('story', 'open', '../S1', '--record', 'x', '--turn', 'ordinary'), /capital letters and a number/);
  assert.match(b.refused('story', 'S1'), /S1: no such story/);
  playedStory(b, at, { to: 'asked' });
  assert.match(b.refused('story', 'saw', 'S1', '4', 'yes'), /exact words/);
  assert.match(b.refused('story', 'saw', 'S1', 'no'), /the number of a question comes first/);
  assert.match(b.refused('story', 'owes', 'S1', 'key', '--who', 'a', '--what', 'the password: sk_live_abcdefgh12345678'), /none goes into a story/);
});

test('the help says how each of them is called', (t) => {
  const b = bench(t);
  for (const c of ['story', 'story open', 'story did', 'story owes', 'story done', 'story places', 'story ask', 'story saw']) assert.match(b.tool(...c.split(' '), '--help'), new RegExp(`^audit\\.mjs ${c}`), c);
});

const T7 = (b, at) => b.files({ 'run.json': { ...b.read(path.join(at, 'run.json')), asks: 7 } }, at);
/** A whole check with a played story, whose one note stands in the finding. */
function told(t, more = {}, { play = true, mode = 'full', open } = {}) {
  const b = bench(t), at = b.start(mode, ...(mode === 'area' ? ['--area', 'הזמנות'] : []));
  if (play) playedStory(b, at, open);
  b.fill(at, audit({ mode, ...(mode === 'area' ? { area: 'הזמנות' } : {}), findings: [finding(play ? { from: ['story-S1:1'] } : {})], story_not: undefined, stories: [{ id: 'S1', came: 'המקדמה לא חזרה, ואיש לא יודע שהיא מחכה.' }], ...more }));
  return { b, at };
}

test('what comes of a story goes to the claims, and so does what was not looked at', (t) => {
  const b = bench(t), at = b.start('full');
  playedStory(b, at);
  assert.match(b.tool('claims'), /1 of 1 things[^]*story-S1:1 {2}.*"בוטלה"/);
  b.tool('story', 'did', 'S1', 'עבר שבוע', '--day', '10');
  b.tool('story', 'ask', 'S1');
  const said = b.tool('claims');
  assert.match(said, /story-S1:1 /);
  assert.match(said, /story-S1:unanswered {2}4 things of this story were not looked at\. day 10: \/orders, \/payments and \/orders\/1042, as משרד\n/, 'and what was settled and is said nowhere to wait is not asked again');
  b.files({ 'story/S2.json': '{"id":' }, at);
  assert.match(b.tool('claims'), /story\/S2\.json cannot be read/);
});

test('a whole check, or one of an area, follows a record over days or says why not; a quick one and an older run are not asked', (t) => {
  const none = { stories: undefined };
  for (const mode of ['full', 'area']) {
    const { b, at } = told(t, none, { play: false, mode });
    assert.match(b.refused('check', at), /nobody followed a record over days[^]*story_not/, mode);
    b.fill(at, { ...b.read(path.join(at, 'audit.json')), story_not: 'במוצר אין רשומה שחיה יותר מרגע' });
    assert.doesNotMatch(b.raw('check', at).stdout, /story/, mode);
  }
  const old = told(t, none, { play: false });
  T7(old.b, old.at);
  assert.match(old.b.tool('check', old.at), /^ok/);
  const quick = told(t, { ...none, round: undefined }, { play: false, mode: 'quick' });
  assert.doesNotMatch(quick.b.raw('check', quick.at).stderr, /over days/);
});

test('every story that was played is told in the report, by its name and in one sentence', (t) => {
  const { b, at } = told(t);
  assert.match(b.tool('check', at), /^ok/);
  const with_ = (more) => { b.fill(at, { ...b.read(path.join(at, 'audit.json')), ...more }); return b.refused('check', at); };
  assert.match(with_({ stories: [] }), /stories: S1 \(הזמנה 1042, cancelled\) was played, and the report does not tell of it/);
  assert.match(with_({ stories: [{ id: 'S1' }] }), /stories\[0\]\.came/);
  assert.match(with_({ stories: [{ id: 'S1', came: 'כך' }, { id: 'S9', came: 'כך' }] }), /stories\[1\]: S9 is no story of this run/);
  assert.match(with_({ stories: 'S1' }), /stories: a list/);
  assert.match(with_({ stories: [{ id: 'S1', came: 'כך' }], findings: [finding()] }), /story-S1:1/, 'its note is in no finding and not left out');
  b.fill(at, { ...b.read(path.join(at, 'audit.json')), stories: [{ id: 'S1', came: 'ה-API לא החזיר' }], findings: [finding({ from: ['story-S1:1'] })] });
  assert.match(b.tool('check', at), /Only a programmer knows[^]*S1\.came: API/);
});

test('the days of a story and what stayed open are written into the report by the tool, from the account', (t) => {
  const { b, at } = told(t, { stories: [{ id: 'S1', came: 'המקדמה לא חזרה.', open: ['שום דבר'], turn: 'ordinary' }] });
  b.tool('report', at);
  assert.deepEqual(b.read(path.join(at, 'audit.json')).stories, [{
    id: 'S1', record: 'הזמנה 1042', turn: 'cancelled', says: 'הוזמן שולחן, שולמה מקדמה, ובוטל',
    days: [{ day: 1, did: ['נפתחה הזמנה ושולמה מקדמה'], looked: 'no' }, { day: 3, did: ['הלקוח ביטל את ההזמנה'], looked: 'yes', findings: ['U1'] }],
    open: ['להחזיר את המקדמה, 120'], came: 'המקדמה לא חזרה.',
  }]);
  assert.match(b.tool('check', at), /^ok/);
});

test('a day on which everything was settled and answered is no day that nobody looked at, and a large amount is written as one reads it', (t) => {
  const { b, at } = told(t, { stories: undefined }, { play: false }), T = (...words) => b.tool('story', ...words, '--run', at);
  T('open', 'ST1', '--record', 'ביקור', '--turn', 'ordinary');
  T('did', 'ST1', 'התקשרו', '--day', '1');
  T('owes', 'ST1', 'visit', '--who', 'משרד', '--what', 'לבקר', '--day', '2', '--after', 'נקבע ביקור');
  T('places', 'ST1', '/day', '--as', 'משרד');
  T('done', 'ST1', 'visit', '--day', '3', '--after', 'הביקור היה');
  T('ask', 'ST1'); T('saw', 'ST1', '1', 'no');
  T('did', 'ST1', 'נכתב סיכום', '--day', '4');
  T('owes', 'ST1', 'pay', '--who', 'לקוח', '--what', 'לשלם', '--amount', '1234567.5', '--day', '5', '--after', 'יצא חשבון');
  b.fill(at, audit({ stories: [{ id: 'ST1', came: 'הכול כשורה.' }], left_out: [{ claims: ['story-ST1:unanswered'], why: 'לא הספקנו' }] }));
  b.tool('report', at);
  const [row] = b.read(path.join(at, 'audit.json')).stories;
  assert.deepEqual(row.days.map((d) => d.looked), ['quiet', 'no', 'yes', 'quiet', 'no']);
  assert.deepEqual(row.open, ['לשלם, 1,234,567.5']);
});

test('whoever reads the report gets the account beside what the report says of it', (t) => {
  const { b, at } = told(t), file = b.tool('sheet', at).match(/\S.*reading(?:-\d+)?\.md/)[0];
  const sheet = readFileSync(path.join(at, path.basename(file)), 'utf8');
  assert.match(sheet, /stories\[0\]\.came: המקדמה לא חזרה[^]*day 3 {2}הלקוח ביטל את ההזמנה[^]*open at its end: deposit/);
});

test('a finished run that gives back its disk keeps its stories', (t) => {
  const { b, at } = told(t);
  b.tool('report', at);
  b.tool('tidy', at);
  assert.equal(existsSync(path.join(at, 'story', 'S1.json')), true);
  assert.match(b.tool('check', at), /^ok/);
});

const partOf = (html, id) => (html.match(new RegExp(`<section id="${id}"[^]*?</section>`)) ?? [''])[0];
const textOf = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();

test('the page tells each story in one row of days, with what was found on each, what stayed open, and what came of it', (t) => {
  const { b, at } = told(t);
  b.tool('report', at);
  const part = partOf(b.page(at), 'stories'), said = textOf(part), days = [...part.matchAll(/<li class="(t-\w+)">[^]*?<\/li>/g)];
  assert.match(said, /סיפורים לאורך ימים/);
  assert.match(said, /הזמנה 1042 בוטל באמצע הוזמן שולחן, שולמה מקדמה, ובוטל/);
  assert.deepEqual(days.map(([html, tone]) => [tone, textOf(html)]), [
    ['t-grey', 'יום 1 נפתחה הזמנה ושולמה מקדמה באותו יום איש לא הסתכל'],
    ['t-amber', 'יום 3 הלקוח ביטל את ההזמנה נמצא כאן: U1'],
  ]);
  assert.match(said, /מה נשאר פתוח בסוף להחזיר את המקדמה, 120 מה יצא מזה המקדמה לא חזרה, ואיש לא יודע שהיא מחכה\./);
  assert.doesNotMatch(part, /undefined|report\.|story-S1/);
});

test('a page without stories has no such part, and says why nobody followed one', (t) => {
  const { b, at } = told(t, { stories: undefined, story_not: 'במוצר אין דבר שחי יותר מיום' }, { play: false });
  b.tool('report', at);
  assert.equal(partOf(b.page(at), 'stories'), '');
  assert.match(textOf(partOf(b.page(at), 'method')), /לא עקבנו אחרי דבר אחד לאורך ימים\. במוצר אין דבר שחי יותר מיום/);
});

test('every way a story turns, and every way a day was looked at, has its words in both languages', () => {
  const row = (turn, looked, more = {}) => ({ id: 'ST1', record: 'x', turn, days: [{ day: 1, did: ['a'], looked, ...more }], open: [], came: 'c' });
  for (const language of ['he', 'en']) {
    const draw = (stories) => textOf(partOf(makePage(audit({ language, stories }), { picture: () => ({ width: 1, height: 1, data: '' }) }), 'stories'));
    const all = [...TURNS.map((turn) => draw([row(turn, 'yes')])), ...['yes', 'part', 'no', 'quiet'].map((looked) => draw([row('ordinary', looked)]))];
    assert.equal(new Set(all).size, TURNS.length + 3, `${language}: an ordinary one that was looked at stands twice`);
    for (const said of all) assert.doesNotMatch(said, /report\.|undefined/);
    assert.match(all[0], language === 'he' ? /מה נשאר פתוח בסוף שום דבר/ : /What stayed open at its end Nothing/);
  }
  // a story is called S1 as a person of the check may be: it is never a link to that person
  assert.doesNotMatch(partOf(makePage(audit({ stories: [{ ...row('ordinary', 'yes'), id: 'S1' }] }), { picture: () => ({ width: 1, height: 1, data: '' }) }), 'stories'), /#try-S1/);
});
