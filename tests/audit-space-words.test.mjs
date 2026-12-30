// What a person hears of a business of the check in a living system: the question before it is opened, and why it could not be.
import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { audit, bench } from './audit-bench.mjs';
import { COMMANDS, parse } from '../skills/ux-audit/scripts/lib/commands.mjs';
import { makePage } from '../skills/ux-audit/scripts/lib/page.mjs';
import { REASONS, askInWords, failedInWords, reasonOf } from '../skills/ux-audit/scripts/lib/space-words.mjs';

const NAME = 'מוסך בדיקה 7';
const he = (at, more = {}) => failedInWords({ at, name: NAME, ...more }, 'he').join('\n');
const en = (at, more = {}) => failedInWords({ at, name: 'Test garage 7', ...more }, 'en').join('\n');

test('for each reason a person hears what happened, what is missing and what they can do, in both languages, and no two hear the same', () => {
  assert.deepEqual(REASONS, ['closed', 'invited', 'approval', 'code', 'mail', 'card', 'human', 'tries', 'error', 'none', 'other']);
  for (const [said, labels] of [[he, ['מה קרה', 'מה חסר', 'מה אפשר לעשות']], [en, ['What happened', 'What is missing', 'What you can do']]]) {
    for (const at of REASONS) for (const label of labels) assert.match(said(at), new RegExp(`^${label}: \\S.{15,}[.]$`, 'm'), `${at}: ${label}`);
    for (const label of labels) assert.equal(new Set(REASONS.map((at) => new RegExp(`^${label}: (.*)$`, 'm').exec(said(at))[1])).size, REASONS.length, label);
  }
});

test('the check does not end with it: every reason says what goes on meanwhile, and how to go on from there', () => {
  for (const at of REASONS) {
    assert.match(he(at), /הבדיקה לא נעצרת/);
    assert.match(he(at), /כשזה מסודר/);
    assert.match(en(at), /The check does not stop/);
  }
});

test('the Hebrew is Hebrew, and nobody needs to be a programmer for it', () => {
  for (const at of REASONS) {
    assert.doesNotMatch(he(at), /[A-Za-z]/, at);
    assert.doesNotMatch(he(at), /שרת|טבלה|מסד|פרמטר|אסימון|קצה|בקוד|פונקצי|ממשק|אובייקט/, at);
    assert.doesNotMatch(en(at), /\b(API|endpoint|server|database|table|token|request|function|repository|captcha)\b/i, at);
  }
});

test('nobody is asked to hand over a code, a password or a card: what is theirs they type by themselves, in the window', () => {
  assert.match(he('code'), /תקלידו אותו שם בעצמכם/);
  assert.match(he('card'), /לא מקלידה כרטיס/);
  for (const at of REASONS) assert.doesNotMatch(he(at), /(לשלוח|לכתוב|למסור|לתת)[^.]*(את הקוד|סיסמה|כרטיס)/, at);
});

test('what was seen there stands in the words of whoever saw it, and a business with no name yet is told without one', () => {
  assert.match(he('error', { says: 'אחרי "שליחה" המסך נשאר ריק' }), /^מה נראה שם: אחרי "שליחה" המסך נשאר ריק$/m);
  assert.doesNotMatch(he('error'), /מה נראה שם/);
  assert.match(he('none').split('\n')[0], /"מוסך בדיקה 7" לא נפתח/);
  assert.doesNotMatch(failedInWords({ at: 'none' }, 'he').join('\n'), /undefined|\{|""/);
});

test('where a form was sent already, the person hears that something of it may have stayed there', () => {
  assert.deepEqual(REASONS.filter((at) => /ייתכן שנשארה במערכת הרשמה שלא הושלמה/.test(he(at))), ['approval', 'code', 'mail', 'error', 'other']);
  assert.match(en('mail'), /may have stayed in the system/);
});

test('a reason is said by its word, or by a sentence that begins with it; what is no reason is refused with all of them', () => {
  assert.equal(reasonOf('code'), 'code');
  assert.equal(reasonOf('code by phone'), 'code');
  assert.equal(reasonOf('  Mail to confirm'), 'mail');
  for (const bad of ['', 'phone', 'constructor', undefined]) assert.throws(() => reasonOf(bad), (error) => REASONS.every((r) => error.message.includes(r)), String(bad));
});

test('a language that has no words here gets the English ones', () => {
  assert.match(failedInWords({ at: 'card' }, 'fr').join('\n'), /What happened: /);
});

test('the question tells what signing up sets going, whose business it is and how it ends, and the recommended answer comes first', () => {
  const said = askInWords({ name: NAME, sets: 'נשלח מייל לכתובת שנרשמת; מגיעה הודעה לצוות.', sends: 'nothing' }, 'he'), text = said.join('\n');
  assert.match(text, /"מוסך בדיקה 7"/);
  assert.match(text, /נשלח מייל לכתובת שנרשמת; מגיעה הודעה לצוות\. /);
  assert.match(text, /בסוף הבדיקה סוגרת אותו/);
  assert.match(said.find((l) => l.startsWith('1. ')), /מומלץ/);
  assert.equal(said.filter((l) => /^\d\. /.test(l)).length, 2);
  assert.ok(/^header: (.*)$/m.exec(text)[1].length <= 12, 'the dialog cuts a longer one');
  assert.doesNotMatch(text.replace(/^(header|question): /gm, ''), /[A-Za-z{}]/);
});

test('where nothing is set going, and where the business cannot be closed, the question says so', () => {
  const text = askInWords({ name: 'Test garage 7', sets: 'nothing', sends: 'nothing', stays: true }, 'en').join('\n');
  assert.match(text, /sets nothing going outside the product/);
  assert.match(text, /no way to close a business/);
  assert.match(text, /with whatever was recorded in it/, 'the people and the work inside stay too, and that is said before');
  assert.doesNotMatch(text, /At the end the check closes it/);
  assert.match(askInWords({ name: NAME, sets: 'nothing', sends: 'nothing', stays: true }, 'he').join('\n'), /יישאר שם בשם הזה, עם כל מה שנרשם בו/);
});

test('a system of one business gets the same question for pretended customers of the check, whose mark is said in it', () => {
  const said = askInWords({ mark: 'בדיקה 7', sets: 'נרשמת שורה ביומן', sends: 'nothing' }, 'he'), text = said.join('\n');
  assert.match(text, /אי אפשר לפתוח[^.]*עסק נפרד לבדיקה\./);
  assert.match(text, /לקוחות מדומים משלה[^.]*"בדיקה 7"/);
  assert.match(text, /לא נוגעת בלקוחות ובתיקים שכבר קיימים/);
  assert.match(text, /סוגרת ומסירה את כל מה שיצרה/);
  assert.match(text, /נרשמת שורה ביומן\. /);
  assert.doesNotMatch(text, /עסק לבדיקה|להירשם|כשנרשמים/, 'nobody signs up there');
  assert.doesNotMatch(text.replace(/^(header|question): /gm, ''), /[A-Za-z{}]/);
  assert.match(askInWords({ mark: 'test 7', sets: 'nothing', sends: 'nothing', stays: true }, 'en').join('\n'), /cannot be deleted[^.]*stays there closed or cancelled/);
});

test('messages are a part of the same question: to the phone and the mail of whoever asked for the check, or held', () => {
  for (const [language, whose] of [['he', { name: NAME }], ['he', { mark: 'בדיקה 7' }], ['en', { name: 'Test garage 7' }], ['en', { mark: 'test 7' }]]) {
    const he = language === 'he', said = askInWords({ ...whose, sets: 'nothing', sends: he ? 'תזכורת לתלמיד ערב לפני השיעור' : 'a reminder on the evening before' }, language), answers = said.filter((l) => /^\d\. /.test(l));
    assert.match(said.join('\n'), he ? /תזכורת לתלמיד ערב לפני השיעור\. בעבודה של הבדיקה הן יכולות להגיע רק לטלפון ולמייל שלכם/ : /a reminder on the evening before\. In the work of the check they can reach only your own phone and mail/);
    assert.equal(answers.length, 3);
    assert.match(answers[0], he ? /ההודעות יגיעו אליי \(מומלץ\).*כותבים את הטלפון ואת המייל שלכם/ : /messages to me \(recommended\).*write your phone and your mail/);
    assert.match(answers[1], he ? /בלי הודעות.*לא מגיעה לאדם אמיתי.*לא נבדקו/ : /without messages.*nobody who exists.*not checked/);
    /* the product sends all the same, to numbers that are nobody's, and somebody may pay for each */
    assert.match(answers[1], he ? /מומצאים.*משלמת על כל הודעה/ : /made up.*pays for each/);
    assert.doesNotMatch(answers[1], /נעצרת|stopped/, 'an act that saves and sends in one is not seen from outside, so nobody may promise that it is stopped');
    assert.match(answers[2], he ? /רק להסתכל/ : /only look/);
    assert.equal(said.filter((l) => l.startsWith('question: ')).length, 1, 'one question, and nothing beside it');
    for (const line of said.filter((l) => l.startsWith('header: '))) assert.ok(line.length <= 'header: '.length + 12, line);
  }
});

test('where no signing up is there and a business was prepared for the check, the question says so, and that nothing in it is erased', () => {
  const said = askInWords({ given: 'מוסך ביקורת 3', sends: 'nothing' }, 'he'), text = said.join('\n');
  assert.match(text, /אין הרשמה[^.]*הכינו[^.]*"מוסך ביקורת 3"/);
  assert.match(text, /ייפתח חלון[^.]*תקלידו[^.]*פעם אחת לכל אדם/);
  assert.match(text, /לא מוחקת דבר[^.]*מתבקש לכבות אותו/);
  assert.equal(said.filter((l) => /^\d\. /.test(l)).length, 2);
  assert.doesNotMatch(text, /להירשם אליה|כשנרשמים|סוגרת אותו|[{}]/);
  assert.match(askInWords({ given: 'Audit garage 3', sends: 'a reminder' }, 'en').join('\n'), /prepared[^.]*"Audit garage 3"[^]*messages to me \(recommended\)/);
});

test('where neither is there, the person gets the exact words for whoever builds the system, and waiting for it is what is recommended', () => {
  for (const [language, name, roles] of [['he', NAME, 'מנהל, מכונאי, קבלה'], ['en', 'Test garage 7', 'manager, mechanic, front desk']]) {
    const he = language === 'he', said = askInWords({ prepare: name, roles }, language), at = said.indexOf('send:'), words = said.slice(at + 1).join('\n');
    assert.ok(at > 0, said.join('\n'));
    assert.equal(said.slice(0, at).filter((l) => /^\d\. /.test(l)).length, 3);
    assert.match(said.find((l) => l.startsWith('1. ')), he ? /לחכות.*מומלץ/ : /[Ww]ait.*recommended/);
    for (const wanted of [name, roles, ...(he ? ['בלי חיוב', 'הטלפון או המייל שאיתו הוא נכנס', 'הכתובת', 'עד מתי', 'מי יסגור', 'לא סיסמה ולא קוד'] : ['not charged', 'the phone or the mail with which they come in', 'the address', 'until when', 'who closes it', 'no password and no code'])]) assert.ok(words.includes(wanted), `${wanted}\n${words}`);
    assert.doesNotMatch(words, he ? /[A-Za-z{}]/ : /[{}]/);
  }
});

test('the same words come with a reason that whoever builds the system can answer by preparing a business, and with no other', () => {
  for (const at of REASONS) assert.equal(/בלי חיוב/.test(failedInWords({ at, name: NAME }, 'he').join('\n')), ['closed', 'card', 'none'].includes(at), at);
  assert.match(failedInWords({ at: 'none' }, 'he').join('\n'), /אין הרשמה, ואף אחד לא הכין[^]*לבקש ממי שבונה את המערכת/);
  assert.doesNotMatch(failedInWords({ at: 'none' }, 'he').join('\n'), /undefined|""/);
  assert.match(failedInWords({ at: 'tries', name: NAME, given: true }, 'he').join('\n'), /לא הצליחה להיכנס לעסק שהכינו בשבילה, "מוסך בדיקה 7"[^]*יותר מדי ניסיונות[^]*מי שכבר נכנס לא צריך להיכנס שוב/);
});

test('the tool prints the question in the language of the project, and not before the code was read for what it sets going and what it sends', (t) => {
  const b = bench(t), none = ['--sets', 'nothing', '--sends', 'nothing'];
  b.start('area', '--area', 'x', '--language', 'he');
  assert.match(b.tool('space', 'ask', '--name', NAME, ...none), /^header: עסק לבדיקה$/m);
  assert.match(b.tool('space', 'ask', '--name', NAME, ...none, '--language', 'en'), /^1\. Yes/m);
  assert.match(b.tool('space', 'ask', '--mark', 'בדיקה 7', ...none), /^header: אופן הבדיקה$/m);
  assert.match(b.tool('space', 'ask', '--given', 'מוסך ביקורת 3', '--sends', 'nothing'), /מוסך ביקורת 3/);
  assert.match(b.tool('space', 'ask', '--prepare', NAME, '--roles', 'מנהל, מכונאי'), /^send:$/m);
  for (const [missing, ...args] of [['--sets', '--name', NAME, '--sends', 'nothing'], ['--sends', '--name', NAME, '--sets', 'nothing'], ['--sets', '--mark', 'בדיקה 7', '--sends', 'nothing'], ['--sends', '--given', 'מוסך ביקורת 3'], ['--roles', '--prepare', NAME]]) {
    assert.match(b.refused('space', 'ask', ...args), new RegExp(`${missing}:`), args.join(' '));
  }
  for (const two of [[], ['--name', NAME, '--mark', 'בדיקה 7'], ['--given', NAME, '--prepare', NAME, '--roles', 'x']]) assert.match(b.refused('space', 'ask', ...two, ...none), /one of --name[^\n]*--given[^\n]*--prepare[^\n]*--mark/, two.join(' '));
});

test('a command of two words is found also where its first word is a command by itself', () => {
  const was = COMMANDS.space;
  COMMANDS.space = { says: 'x', act: () => '' };
  try {
    assert.equal(parse(['space', 'ask', '--name', 'Test garage 7', '--sets', 'nothing']).command, 'space ask');
    assert.equal(parse(['space', 'ask', '--stays', '--name', 'Test garage 7', '--sets', 'nothing', '--sends', 'nothing']).options.stays, true, 'a switch here, though it takes a value in "place"');
    assert.equal(parse(['space']).command, 'space');
  } finally { if (was) COMMANDS.space = was; else delete COMMANDS.space; }
});

const LIVE = 'https://garages.example.com';
/** A run in a living system, with what `space` keeps of it there and what the hands held. */
function lived(t, space, { language = 'he', signedIn = true, sent = {} } = {}) {
  const b = bench(t), run = b.start('full', '--language', language);
  b.fill(run, audit({ language }));
  const about = b.read(path.join(run, 'run.json'));
  b.files({ 'run.json': { ...about, places: { [LIVE]: { is: 'real', space } } }, 'people/s1/record.json': { sent, sessions: [{ address: `${LIVE}/`, origins: [LIVE], signedIn }] } }, run);
  b.tool('report', run);
  const text = (html) => html.replace(/<script[^]*?<\/script>|<style[^]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/\s+/g, ' ');
  const page = b.page(run);
  return { b, run, cover: text(/<p class="kicker">[^]*?<\/p>/.exec(page)[0]), method: text(/<section id="method"[^]*?<\/section>/.exec(page)[0]), place: b.read(path.join(run, 'audit.json')).place };
}
const OPENED = { name: NAME, by: 'POST /api/signup', says: 'the owner said yes', opened: '2026-12-30T12:00:00Z', number: '4711', allow: [] };
const HELD = { 'POST /api/pay': { kind: 'pay', go: false, n: 2 }, 'POST /api/invoices': { kind: 'send', go: false }, 'POST /api/messages': { kind: 'tells', go: false }, 'POST /api/x': { kind: 'a kind of tomorrow', go: false }, 'POST /collect': { kind: 'counts', go: false, n: 9 } };

test('what was held first and then let go was done after all, and the report does not count it among what was not checked', (t) => {
  const sent = { 'POST /api/seasons/*/copy (held)': { kind: 'write', go: false, n: 2 }, 'POST /api/seasons/*/copy': { kind: 'write', go: true }, 'POST /api/payments: method (held)': { kind: 'field', go: false }, 'POST /api/payments': { kind: 'write', go: true, n: 4 }, 'POST /api/messages': { kind: 'send', go: false } };
  const { place, method } = lived(t, { ...OPENED, gone: 'x' }, { sent });
  assert.deepEqual(place.held, { pay: 0, send: 1, write: 1, erase: 0 }, 'a field that was held may have been left out the second time, and stays told');
  assert.match(method, /לא נבדק עד הסוף שליחה למישהו: פעם אחת שמירה: פעם אחת/);
});

test('the report says that the check worked in a business of its own, by its name, that it was closed, and what was held there and so was not checked', (t) => {
  const { cover, method, place } = lived(t, { ...OPENED, gone: 'signing in again was refused' }, { sent: HELD });
  assert.deepEqual(place.spaces, [{ name: NAME, number: '4711', gone: 'signing in again was refused' }]);
  assert.match(cover, /נבדק במערכת האמיתית, בעסק של הבדיקה/);
  assert.match(method, /הבדיקה פתחה לעצמה במערכת האמיתית עסק משלה, "מוסך בדיקה 7", ועבדה רק בתוכו\. בסוף העסק נסגר\./);
  /* a product writes to whoever a thing is about, by itself: the report never says that nothing was sent */
  assert.match(method, /אם יצאו מהמערכת הודעות תוך כדי העבודה, למשל אישור על תור, הן הלכו רק לטלפונים ולמיילים של הבדיקה/);
  assert.match(method, /מה שההרשמה מפעילה אצל כל לקוח חדש, למשל הודעה לצוות של המערכת, קרה גם הפעם/, 'the team of the system heard of it');
  assert.match(method, /מה נעצר שם, ולכן לא נבדק עד הסוף תשלום או הזמנה: פעמיים שליחה למישהו: פעמיים שמירה: פעם אחת/);
  assert.doesNotMatch(method, /כל מה שהיה משלם, שולח, שומר/, 'in a business of its own saving is not stopped');
  assert.doesNotMatch(method, /פרטים של לקוחות אמיתיים|מה שנשאר שם|refused/);
});

test('a business that stays is told with its name, its number and who can take it away; and once more after tidy', (t) => {
  const { b, run, method } = lived(t, { ...OPENED, stays: 'אין שם מסך לסגירת עסק. מי שמנהל את המערכת יכול להסיר אותו' });
  const told = /מה שנשאר שם העסק "מוסך בדיקה 7" \(מספר 4711\): אין שם מסך לסגירת עסק\. מי שמנהל את המערכת יכול להסיר אותו/;
  assert.match(method, told);
  assert.doesNotMatch(method, /בסוף העסק נסגר/);
  b.tool('tidy', run);
  b.tool('report', run);
  assert.match(b.page(run).replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/\s+/g, ' '), told);
});

const GIVEN = { people: [{ name: 'דנה', role: 'מנהלת', phone: '050-0000301' }], until: 'סוף החודש', closes: 'מי שהכין אותו' };
test('a business that was given is told as one that somebody prepared, and what was asked of them at the end', (t) => {
  const { cover, method, place } = lived(t, { name: 'מוסך ביקורת 3', says: 'מי שבונה את המערכת הכין אותו', given: GIVEN, opened: '2026-12-30T12:00:00Z', number: '88', returned: { at: '2026-12-30T15:00:00Z', says: 'ביקשנו ממי שהכין אותו לכבות אותו. נשארו בו 14 קריאות סגורות' } });
  assert.deepEqual(place.spaces, [{ name: 'מוסך ביקורת 3', number: '88', given: true, returned: 'ביקשנו ממי שהכין אותו לכבות אותו. נשארו בו 14 קריאות סגורות' }]);
  assert.doesNotMatch(JSON.stringify(place), /050-0000301/, 'who the people are is for the hands alone');
  assert.match(cover, /בעסק של הבדיקה/);
  assert.match(method, /הבדיקה עבדה במערכת האמיתית בתוך עסק שהכינו בשבילה, "מוסך ביקורת 3", ורק בתוכו\./);
  assert.match(method, /מה שנשאר שם העסק "מוסך ביקורת 3" \(מספר 88\): ביקשנו ממי שהכין אותו לכבות אותו\. נשארו בו 14 קריאות סגורות/);
  assert.doesNotMatch(method, /פתחה לעצמה|בסוף העסק נסגר/);
  assert.match(lived(t, { name: 'מוסך ביקורת 3', given: GIVEN, failed: { at: 'tries' } }, { signedIn: false }).method, /לא הצליחה להיכנס לעסק שהכינו בשבילה, "מוסך ביקורת 3"\.? מה קרה/);
});

test('a business that could not be opened is told in the report as the person heard it: what happened, what was seen, what is missing, what they can do', (t) => {
  const { cover, method, place } = lived(t, { name: NAME, by: 'POST /api/signup', failed: { at: 'code', says: 'אחרי הטלפון נפתח שדה של שש ספרות' } }, { signedIn: false });
  assert.deepEqual(place.spaces, [{ name: NAME, failed: { at: 'code', says: 'אחרי הטלפון נפתח שדה של שש ספרות' } }]);
  assert.match(cover, /נבדק על המערכת האמיתית/);
  assert.match(method, /העסק לבדיקה "מוסך בדיקה 7" לא נפתח\./);
  for (const label of ['מה קרה: כדי להירשם', 'מה נראה שם: אחרי הטלפון', 'מה חסר: הקוד', 'מה אפשר לעשות: לתת לבדיקה']) assert.ok(method.includes(label), `${label}\n${method}`);
  assert.match(method, /לא נלחץ שום דבר שהיה משלם/);
});

test('where one business saw another, or a real place was entered beside, the pictures may show real people, and the report says so', (t) => {
  assert.match(lived(t, { ...OPENED, gone: 'x', looked: 'a customer of another garage in the list' }).method, /פרטים של לקוחות אמיתיים/);
  assert.doesNotMatch(lived(t, { ...OPENED, gone: 'x' }).method, /פרטים של לקוחות אמיתיים/);
});

test('in English too, and a run with no business of its own says nothing of one', (t) => {
  const none = { real: [LIVE], held: { pay: 0, send: 0, write: 0, erase: 0 }, made: 0, gone: 0, stays: [] };
  const page = (place) => makePage(audit({ language: 'en', place }), { picture: () => ({ width: 1, height: 1, data: '' }) }).replace(/<style[^]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/\s+/g, ' ');
  const own = page({ ...none, spaces: [{ name: 'Test garage 7', gone: 'x' }] });
  assert.match(own, /checked in the real system, in a business of its own/);
  assert.match(own, /The check opened a business of its own in the real system, "Test garage 7", and worked only inside it\. At the end it was closed\. Nothing was held there\./);
  assert.match(own, /If messages went out of the system during the work, a confirmation for example, they went only to the phones and mails of the check/);
  assert.match(page({ ...none, spaces: [{ name: 'Test garage 7', failed: { at: 'card' } }] }), /"Test garage 7", was not opened\. What happened: To open a business, the system asks for a credit card\./);
  assert.doesNotMatch(page(none), /business/);
  assert.equal(lived(t, undefined).place.spaces, undefined);
});

test('businesses in audit.json that are not of this shape are refused', (t) => {
  const { b, run, place } = lived(t, { ...OPENED, gone: 'x' });
  for (const spaces of [{}, [], [{ gone: 'x' }], [{ name: 'x' }], [{ name: 'x', failed: { at: 'nowhere' } }], [{ name: 'x', gone: 3 }], [{ name: 'x', given: true, returned: 'x', gone: 'x' }], [{ name: 'x', given: 'x', returned: 'x' }]]) {
    b.fill(run, { ...b.read(path.join(run, 'audit.json')), place: { ...place, spaces } });
    assert.match(b.refused('check', run), /place/, JSON.stringify(spaces));
  }
});
