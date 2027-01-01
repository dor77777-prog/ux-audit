// `drive` without a browser: which controls of a page are used and in what order, what an ordinary other value is, and when two looks at a page cannot both be right.
import test from 'node:test';
import assert from 'node:assert/strict';
import { judgeStep, learnFrom, movesAlone } from '../skills/ux-audit/scripts/lib/person/drive-hold.mjs';
import { afterStep, inOneGo, ordinary, planOf, queueWith, samePage, stepOf } from '../skills/ux-audit/scripts/lib/person/drive-plan.mjs';

const c = (kind, words, more = {}) => ({ kind, words, place: 'main', own: true, key: `${kind}|main||${words.toLowerCase()}`, nth: 0, v: '', ...more });
const line = (t, more = {}) => ({ t, at: 'main>p', spot: t, ...more });
const look = (lines, controls = [], more = {}) => ({ url: 'http://x/orders/7', lines: lines.map((l) => (typeof l === 'string' ? line(l) : l)), controls, windows: [], lists: [], ...more });
const names = (plan) => plan.steps.map((s) => s.words);

test('what is harmless comes first, what closes the record later, and what deletes it only where it was asked for', () => {
  const page = look([], [c('act', 'Delete order'), c('act', 'Close order'), c('act', 'Pin'), c('field', 'Name'), c('tick', 'Urgent'), c('act', 'More', { opens: true }), c('view', 'History')]);
  assert.deepEqual(names(planOf(page)), ['More', 'History', 'Name', 'Urgent', 'Pin', 'Close order']);
  assert.deepEqual(planOf(page).left.map((l) => l.words), ['Delete order']);
  assert.equal(names(planOf(page, { last: true })).at(-1), 'Delete order');
});
test('a field whose form is sent by one button and closed by another is no later than the one that sends, also while that one sleeps', () => {
  const page = look([], [c('field', 'Words', { form: 1 }), c('send', 'Close the talk', { form: 1 }), c('send', 'Comment', { form: 1, off: true }), c('act', 'Pin')]);
  assert.deepEqual(names(planOf(page)), ['Words', 'Pin', 'Close the talk']);
});
test('the same in Hebrew', () => {
  const page = look([], [c('act', 'מחק הזמנה'), c('act', 'סירוב להזמנה'), c('act', 'סגור הזמנה'), c('act', 'הצמד'), c('act', 'התנתקות'), c('act', 'לבטל את ההזמנה'), c('act', 'למחוק'), c('act', 'להתנתק')]);
  assert.deepEqual(names(planOf(page, { last: true })), ['הצמד', 'סירוב להזמנה', 'סגור הזמנה', 'לבטל את ההזמנה', 'מחק הזמנה', 'למחוק']);
});
test('nothing that signs out, pays, sends to the outside, leads to another page or belongs to the whole product, and it is said why', () => {
  const page = look([], [c('act', 'Sign out'), c('act', 'Pay now'), c('act', 'Send by mail'), c('act', 'שלח ללקוח בוואטסאפ'), c('link', 'Clients'), c('act', 'Theme', { own: false }), c('file', 'Picture'), c('field', 'Password', { secret: true }), c('act', 'Mark as paid'), c('field', 'Mail')]);
  const plan = planOf(page);
  assert.deepEqual(names(plan), ['Mail', 'Mark as paid']);
  assert.deepEqual(plan.left.map((l) => l.words), ['Sign out', 'Pay now', 'Send by mail', 'שלח ללקוח בוואטסאפ', 'Picture', 'Password']);
});
test('what tells people something, invites them, or goes to all of them at once sends to the outside, whatever else it does', () => {
  const words = ['Move it and message the students', 'Notify the client', 'Send the invitation', 'Publish to all suppliers', 'הזזה והודעה לתלמידים', 'שליחת הזמנה', 'פרסום לכל הספקים', 'ביטול השיעור והודעה לתלמידים'];
  assert.deepEqual(planOf(look([], words.map((w) => c('act', w)))).left.map((l) => [l.words, l.why]), words.map((w) => [w, 'it sends to the outside']));
  assert.deepEqual(names(planOf(look([], ['Message', 'Mark all', 'Add a message', 'הודעה חדשה', 'שמירת הודעה', 'הצגת כל ההזמנות'].map((w) => c('act', w))))).length, 6);
});
test('what shuts a person out of the product is left to somebody who looks, and it is said why; a record that is blocked is closed like any other', () => {
  const words = ['Block the user', 'Ban this member', 'Suspend the user', 'חסימת משתמש', 'לחסום את המשתמש'];
  assert.deepEqual(planOf(look([], words.map((w) => c('act', w))), { last: true }).left.map((l) => [l.words, l.why]), words.map((w) => [w, 'it shuts a person out of the product: by hand, and only one that the check made']));
  assert.deepEqual(names(planOf(look([], ['Block', 'Block the customer', 'Block this job'].map((w) => c('act', w))))).length, 3);
});
test('a link to the content that stands outside of what is seen until the keyboard comes to it is no control of the page', () => {
  assert.deepEqual(names(planOf(look([], [c('view', 'Skip to the content', { out: true }), c('view', 'History')]))), ['History']);
});
test('what cannot be pressed now is told and not tried, and some of the controls are taken by their words', () => {
  const page = look([], [c('act', 'Ship', { off: true }), c('act', 'Pin'), c('tick', 'Urgent')]);
  assert.deepEqual(names(planOf(page)), ['Urgent', 'Pin']);
  assert.match(planOf(page).left[0].why, /cannot be pressed/);
  assert.deepEqual(names(planOf(page, { only: ['urg'] })), ['Urgent']);
  assert.throws(() => planOf(page, { only: ['price'] }), /no control "price".*Pin/s);
  /* of several that were named, those that stand there are used, and the other is told */
  const some = planOf(page, { only: ['urg', 'price'] });
  assert.deepEqual([names(some), some.left.map((l) => [l.words, l.why])], [['Urgent'], [['price', 'it does not stand on this page']]]);
});

test('what takes a part out of a record is used, late; what takes a whole record out of a list is not', () => {
  const page = (url) => look([], [c('act', 'Remove', { row: true }), c('act', 'Pin'), c('act', 'Close order'), c('act', 'Delete order')], { url });
  assert.deepEqual(names(planOf(page('http://x/orders/7'))), ['Pin', 'Remove', 'Close order']);
  assert.deepEqual(names(planOf(page('http://x/orders?id=7'))), ['Pin', 'Remove', 'Close order']);
  assert.deepEqual(names(planOf(page('http://x/orders'))), ['Pin', 'Close order']);
});
test('what stands in a menu is used once, also where it was seen while the menu was closed', () => {
  const closed = look([], [c('act', 'Actions', { opens: true }), c('act', 'Rename', { menu: 'Actions', folded: true })]), open = look([], [c('act', 'Actions', { opens: true }), c('act', 'Rename', { menu: 'Actions' })]), { steps } = planOf(closed);
  const next = afterStep(steps[0], { turns: [{ before: closed, after: open, loaded: closed, answers: [], errors: [], asked: [] }] }, { judged: {} });
  assert.deepEqual(queueWith(steps.slice(1), next, [steps[0]]).filter((s) => s.words === 'Rename').length, 1);
  /* and where only the menu was asked for, it is gone into */
  assert.deepEqual(queueWith([], next, [steps[0]]).filter((s) => s.words === 'Rename').map((s) => s.open[0].words), ['Actions']);
});
test('steps that are alike in how late they come go together, and whatever asks, closes or is tried again goes alone', () => {
  const s = (rank, more = {}) => ({ rank, how: 'mouse', words: 'x', open: [], ...more });
  assert.equal(inOneGo([s(0), s(0), s(1)], 9), 2);
  assert.equal(inOneGo([s(1), s(1), s(1)], 2), 2);
  assert.equal(inOneGo([s(3), s(3)], 9), 1);
  assert.equal(inOneGo([s(1), s(1, { alone: true }), s(1)], 9), 1);
  assert.equal(inOneGo([s(1, { second: true }), s(1)], 9), 1);
});

test('a field is as late as the button of its form, and is left alone where that button pays or sends to the outside: it would be pressed to save it', () => {
  const page = look([], [c('field', 'Answer', { form: 0 }), c('send', 'Send and close', { form: 0 }), c('field', 'Card', { form: 1 }), c('send', 'Pay now', { form: 1 }), c('field', 'Words', { form: 2 }), c('send', 'שלח ללקוח', { form: 2 }), c('field', 'Name', { form: 3 }), c('send', 'Save', { form: 3 }), c('act', 'Take it')]);
  assert.deepEqual(names(planOf(page)), ['Name', 'Save', 'Take it', 'Answer', 'Send and close']);
  assert.deepEqual(planOf(page).left.map((l) => l.why), ['what saves it pays', 'it pays', 'what saves it sends to the outside', 'it sends to the outside']);
});

test('the same form in each of many rows is one form: the first of them says it for all', () => {
  const many = (n) => look([], Array.from({ length: n }, (_, i) => [c('field', 'Name', { form: i, nth: i }), c('send', 'Rename', { form: i, nth: i })]).flat());
  assert.deepEqual(planOf(many(8)).steps.map((s) => [s.words, s.nth, s.of]), [['Name', 0, 8], ['Rename', 0, 8]]);
  assert.deepEqual(planOf(many(2)).steps.length, 4);
});

test('an ordinary other value fits the field, is never the one that stands there, and is another one the second time', () => {
  const at = { n: 1, k: 3 }, other = { n: 1, k: 4 };
  assert.match(ordinary({ kind: 'field', tag: 'input', type: 'text', words: 'Name', v: 'Oak table' }, at), /^Oak table Z/);
  /* what an earlier step wrote there does not grow from step to step */
  assert.match(ordinary({ kind: 'field', tag: 'input', type: 'text', words: 'Name', v: 'Oak table Zcbd' }, at), /^Oak table Z[a-z]{3}$/);
  assert.match(ordinary({ kind: 'field', tag: 'input', type: 'text', words: 'שם', v: 'שולחן זגדה' }, at), /^שולחן [א-ת]{4}$/);
  assert.notEqual(ordinary({ kind: 'field', tag: 'input', type: 'text', words: 'Name', v: '' }, at), ordinary({ kind: 'field', tag: 'input', type: 'text', words: 'Name', v: '' }, other));
  assert.ok(ordinary({ kind: 'field', tag: 'input', type: 'text', words: 'Name', v: 'A very long name', maxlength: 8 }, at).length <= 8);
  const number = Number(ordinary({ kind: 'field', tag: 'input', type: 'number', words: 'Price', v: '9', min: '1', max: '10' }, at));
  assert.ok(number >= 1 && number <= 10 && number !== 9, String(number));
  assert.match(ordinary({ kind: 'field', tag: 'input', type: 'date', words: 'Due', v: '2026-05-31' }, at), /^2026-06-\d\d$/);
  assert.match(ordinary({ kind: 'field', tag: 'input', type: 'email', words: 'Mail', v: '' }, at), /^[^@\s]+@example\.com$/);
  assert.match(ordinary({ kind: 'field', tag: 'textarea', type: 'textarea', words: 'הערה', v: '' }, at), /^[א-ת ]+$/);
});

/* One control used once. `before`, `after` and `loaded` are three looks: as it opened, after the act, and loaded anew */
const PUT = { method: 'PUT', path: '/api/orders/7', status: 200 };
const use = (step, turn, more = {}) => judgeStep({ how: 'mouse', words: step.words, kind: step.kind, key: step.key, nth: 0, ...more }, { turns: [{ answers: [PUT], errors: [], asked: [], ...turn }] }, { wild: movesAlone([]), usual: [] });
const hard = (judged) => judged.lines.filter((l) => l.sure).map((l) => l.kind), weak = (judged) => judged.lines.filter((l) => !l.sure).map((l) => l.kind);
const urgent = (v) => c('tick', 'Urgent', { v }), at = (v, ...lines) => look(['Order 7', ...lines], [urgent(v)]);

test('a tick that was sent, answered well, and stands as before once the page is loaded anew', () => {
  assert.deepEqual(hard(use(urgent(), { before: at('no'), after: at('yes'), loaded: at('no') })), ['unstored']);
  assert.deepEqual(use(urgent(), { before: at('no'), after: at('yes'), loaded: at('yes') }).lines, []);
});
test('the same with nothing sent, or refused, is no contradiction', () => {
  const turn = { before: at('no'), after: at('yes'), loaded: at('no') };
  assert.deepEqual([hard(use(urgent(), { ...turn, answers: [] })), weak(use(urgent(), { ...turn, answers: [] }))], [[], ['unsaved']]);
  assert.deepEqual([hard(use(urgent(), { ...turn, answers: [{ ...PUT, status: 409 }] })), weak(use(urgent(), { ...turn, answers: [{ ...PUT, status: 409 }] }))], [[], ['silent']]);
  assert.deepEqual(hard(use(urgent(), { ...turn, answers: [{ ...PUT, status: 202 }] })), []);
  /* the page itself said that it was saved */
  assert.deepEqual(hard(use(urgent(), { ...turn, after: at('yes', line('Saved', { calls: true })), answers: [] })), ['unstored']);
});
test('a question that is asked by POST is no saving: a search, a filter that brings other rows, what the page asks also when it opens', () => {
  const rows = (...all) => all.map((t) => line(t, { row: true, at: 'main>ul>li' })), show = (v, ...lines) => look(rows(...lines), [c('choice', 'Show', { v })]);
  const turn = { before: show('all', 'a', 'b', 'c'), after: show('late', 'a'), loaded: show('all', 'a', 'b', 'c') }, step = c('choice', 'Show');
  for (const answers of [[{ method: 'POST', path: '/api/lines/search', status: 200 }], [{ method: 'POST', path: '/graphql', status: 200, reads: true }], [{ method: 'POST', path: '/api/lines', status: 200 }]]) assert.deepEqual(hard(use(step, { ...turn, answers })), [], JSON.stringify(answers));
  const judged = judgeStep({ how: 'mouse', ...step }, { turns: [{ errors: [], asked: [], ...turn, after: show('late', 'a', 'b', 'c'), answers: [{ method: 'POST', path: '/api/state', status: 200 }] }] }, { wild: movesAlone([]), usual: ['POST /api/state'] });
  assert.deepEqual(hard(judged), []);
});
test('a tick of a form that makes something new is empty again, and rightly', () => {
  const form = (v) => look(['Order 7'], [c('tick', 'Tell the owner', { v, form: 0 }), c('field', 'Comment', { v: '', form: 0, tag: 'textarea', type: 'textarea' }), c('send', 'Add', { form: 0 })]);
  assert.deepEqual(hard(use(c('tick', 'Tell the owner'), { before: form('no'), after: form('yes'), loaded: form('no'), saved: { words: 'Add' } })), []);
});
test('words that changed after a press and are the old ones when the page is loaded anew', () => {
  const step = c('act', 'Close order'), turn = { before: look(['State: open']), after: look(['State: closed']), loaded: look(['State: open']) };
  assert.deepEqual(hard(use(step, { ...turn, answers: [{ method: 'POST', path: '/orders/7/close', status: 200 }] })), ['unstored']);
  assert.deepEqual(use(step, { ...turn, loaded: look(['State: closed']) }).lines, []);
  /* a sum that is only counted, by a button that says so */
  const count = use(c('act', 'Calculate'), { before: look(['Total: -']), after: look(['Total: 120']), loaded: look(['Total: -']), answers: [{ method: 'POST', path: '/orders/7/total', status: 200 }] });
  assert.deepEqual(hard(count), []);
});
test('words that the way there changed, before the act itself, are not what the act did', () => {
  const step = c('send', 'Close with these words'), turn = { before: look(['Close the talk']), after: look(['Close with these words']), loaded: look(['Close the talk']), answers: [{ method: 'POST', path: '/talks/7/close', status: 200 }] };
  assert.deepEqual(hard(use(step, turn)), ['unstored']);
  assert.deepEqual(use(step, { ...turn, stood: look(['Close with these words']) }).lines, []);
});
test('a word that it went through, written behind what stands there, may be a message that goes: that is no more than worth a look', () => {
  const page = (t) => look([{ ...line(t), spot: 'form' }], []), step = c('send', 'Add', { v: undefined }), told = (t) => use(step, { before: page('Its name'), after: page(t), loaded: page('Its name'), answers: [{ ...PUT, method: 'POST', status: 201 }] });
  assert.deepEqual([hard(told('Its name Added')), weak(told('Its name Added'))], [[], ['unstored']]);
  assert.deepEqual([hard(told('Its name נשמר')), hard(use(c('act', 'Pin'), { before: page('Order 7'), after: page('Order 7 on top'), loaded: page('Order 7') }))], [[], ['unstored']]);
});
test('what was typed, sent and shown, and is nowhere once the page is loaded anew', () => {
  const step = c('field', 'Comment', { tag: 'textarea' }), typed = 'Trial Zkw', turn = { put: { to: typed }, before: look(['Comments']), after: look(['Comments', typed]), loaded: look(['Comments']), saved: { words: 'Add' }, answers: [{ method: 'POST', path: '/comments', status: 201 }] };
  assert.deepEqual(hard(use(step, turn)), ['unstored']);
  /* it may stand on a later page of the list */
  assert.deepEqual(hard(use(step, { ...turn, loaded: look(['Comments'], [], { more: true }) })), []);
  assert.deepEqual(use(step, { ...turn, loaded: look(['Comments', typed]) }).lines, []);
});
test('an error of the machine: one that the act brought, and not one that the page has anyway or that came of leaving it', () => {
  const step = c('act', 'Pin'), same = look(['Order 7']), turn = { before: same, after: same, loaded: same };
  assert.deepEqual(hard(use(step, { ...turn, answers: [{ method: 'GET', path: '/api/x', status: 500 }] })), ['broke']);
  assert.deepEqual(hard(use(step, { ...turn, answers: [], errors: ["Cannot read properties of null (reading 'id')"] })), ['script']);
  for (const error of ['Failed to fetch', 'The user aborted a request.', "Failed to execute 'writeText' on 'Clipboard': Write permission denied.", 'ResizeObserver loop limit exceeded']) assert.deepEqual(hard(use(step, { ...turn, answers: [], errors: [error] })), [], error);
  const usual = judgeStep({ how: 'mouse', ...step }, { turns: [{ ...turn, answers: [], asked: [], errors: ['x is not defined'] }] }, { wild: movesAlone([]), usual: [], thrown: ['x is not defined'] });
  assert.deepEqual(hard(usual), []);
  assert.deepEqual(hard(use(step, { ...turn, answers: [], after: { ...same, lines: [], blank: true } })), ['blank']);
});
test('a value that goes back by itself while nobody touches it', () => {
  assert.deepEqual(hard(use(urgent(), { before: at('no'), after: at('yes'), later: at('no'), loaded: at('no') })), ['alone']);
  assert.deepEqual(hard(use(urgent(), { before: at('no'), after: at('yes'), later: at('no', line('Not saved', { calls: true })), loaded: at('no'), answers: [{ ...PUT, status: 500 }] })), ['broke']);
});
test('a value that was sent with its form and answered well, and the page that comes back has the old one', () => {
  const step = c('field', 'Note'), form = (v, ...lines) => look(['Order 7', ...lines], [c('field', 'Name', { v: 'Oak', form: 0, tag: 'input', type: 'text' }), c('field', 'Note', { v, form: 0, tag: 'textarea', type: 'textarea' }), c('send', 'Save', { form: 0, v: undefined })]);
  const turn = (from, ...lines) => ({ put: { to: 'Trial Zkw', from }, before: form(from), after: form(from, ...lines), loaded: form(from), saved: { words: 'Save' }, answers: [{ method: 'POST', path: '/orders/7', status: 303, page: true }] });
  assert.deepEqual(hard(use(step, turn('Rings twice'))), ['unstored']);
  assert.deepEqual(hard(use(step, turn(''))), ['unstored']);
  assert.deepEqual(hard(use(step, turn('Rings twice', line('changed', { row: true })))), ['unstored']);
  /* words that nobody knows may be the reason */
  assert.deepEqual([hard(use(step, turn('Rings twice', 'Write to the office first'))), weak(use(step, turn('Rings twice', 'Write to the office first')))], [[], ['unstored']]);
});
test('a list with one choice alone has nothing else to choose, and that is no line', () => {
  const step = c('choice', 'Lift'), one = look(['Visit'], [c('choice', 'Lift', { v: '43' })]), judged = use(step, { put: { from: '43', to: '43', was: 'The lift', kind: 'choice', none: true }, before: one, after: one, loaded: one, answers: [] });
  assert.deepEqual([judged.lines, judged.came], [[], 'nothing else can be chosen']);
});
test('a form of one empty field: one that says that it saves and keeps the words in it, one that sends them, and one that was refused', () => {
  const step = c('field', 'Note to the driver'), form = (v, button, ...lines) => look(['Event 4', ...lines], [c('field', 'Note to the driver', { v, form: 0, tag: 'textarea', type: 'textarea' }), c('send', button, { form: 0, v: undefined })]);
  const turn = (button, said, answers = [PUT]) => ({ put: { to: 'Trial Zkw', from: '', kind: 'field' }, before: form('', button), after: form('Trial Zkw', button, line(said, { calls: true })), loaded: form('', button), saved: { words: button }, answers });
  assert.deepEqual(hard(use(step, turn('Save the note', 'Saved'))), ['unstored']);
  assert.deepEqual(hard(use(step, turn('שמירת הערה', 'ההערה נשמרה'))), ['unstored']);
  assert.deepEqual(use(step, turn('Send', 'Your words were sent')).lines, []);
  assert.deepEqual(use(step, turn('Save', 'A phone is missing', [{ ...PUT, status: 400 }])).lines, []);
});
test('a form that leads to another page once it was saved: a new record is no value that was lost, and an old one that kept its old value is', () => {
  const step = c('field', 'Name'), form = (v, url, more = []) => look(['Client'], [c('field', 'Name', { v, form: 0, tag: 'input', type: 'text' }), c('field', 'City', { v: 'Haifa', form: 0, tag: 'input', type: 'text' }), c('send', 'Save', { form: 0, v: undefined }), ...more], { url });
  const turn = (url, from, to) => ({ put: { to: 'Oak Zkw', from, kind: 'field' }, before: form(from, url), after: look(['Clients', 'Oak Zkw'], [], { url: to }), loaded: form(from, url), saved: { words: 'Save' }, answers: [{ ...PUT, method: 'POST', status: 303, page: true }] });
  assert.deepEqual(hard(use(step, turn('http://x/clients/new', '', 'http://x/clients/9'))), []);
  assert.deepEqual(hard(use(step, turn('http://x/clients/new', 'Client', 'http://x/clients/9'))), []);
  assert.deepEqual(hard(use(step, turn('http://x/clients/7/edit', 'Oak', 'http://x/clients'))), ['unstored']);
});
test('a tick that is back already when the page rests, though it was taken', () => {
  const turn = { put: { from: 'no', to: 'yes', kind: 'tick' }, before: at('no'), after: at('no'), loaded: at('yes') };
  assert.deepEqual(hard(use(urgent(), turn)), ['alone']);
  assert.deepEqual(hard(use(urgent(), { ...turn, answers: [] })), []);
});
test('what a button beside a field does with it is not known, where its words do not say that it keeps it', () => {
  const step = c('field', 'How many'), show = (v) => look(['Order 7'], [c('field', 'How many', { v })]), turn = (words) => ({ put: { from: '1', to: '3', kind: 'field' }, before: show('1'), after: show('3'), loaded: show('1'), saved: { words } });
  assert.deepEqual([hard(use(step, turn('Put into the basket'))), weak(use(step, turn('Put into the basket')))], [[], ['unstored']]);
  for (const words of ['Set', 'לשמור טלפון', 'עדכון']) assert.deepEqual(hard(use(step, turn(words))), ['unstored'], words);
});
test('a list of choices that adds something and is empty again has done what it says', () => {
  const step = c('choice', 'Add a label'), show = (v, ...lines) => look(['Order 7', ...lines], [c('choice', 'Add a label', { v })]), put = { from: '', to: '4', text: 'Red', kind: 'choice' }, answers = [{ method: 'POST', path: '/labels', status: 201 }];
  for (const v of ['', '4']) assert.deepEqual(use(step, { put, before: show(''), after: show(v, 'Red'), loaded: show('', 'Red'), answers }).lines, [], v);
  assert.deepEqual(hard(use(step, { put, before: show('', 'Red'), after: show('4', 'Red'), loaded: show('', 'Red'), answers })), []);
});
test('words that nobody knows, called out beside the act, make a line weak', () => {
  const turn = { before: at('no'), after: at('yes', line('The manager will look at it', { calls: true })), loaded: at('no') };
  assert.deepEqual([hard(use(urgent(), turn)), weak(use(urgent(), turn))], [[], ['unstored']]);
  assert.deepEqual(hard(use(urgent(), { ...turn, after: at('yes', line('Marked as urgent', { calls: true })) })), ['unstored']);
});
test('nothing at all happened is a weak line, and what moves by itself is nothing', () => {
  const wild = movesAlone([look(['12:00:01', 'seen 3 minutes ago', 'Buy one, get one']), look(['12:00:03', 'seen 3 minutes ago', { ...line('Free of charge today'), spot: 'Buy one, get one' }])]);
  const turn = { before: look(['12:00:04', 'Buy one, get one']), after: look(['12:00:05', 'Buy one, get one']), loaded: look(['12:00:07', { ...line('Free of charge today'), spot: 'Buy one, get one' }]), answers: [], errors: [], asked: [] };
  const judged = judgeStep({ how: 'mouse', ...c('act', 'Pin') }, { turns: [turn] }, { wild, usual: [] });
  assert.deepEqual([hard(judged), weak(judged)], [[], ['nothing']]);
});

test('what is another one on the next load, though nothing was sent, moves by itself, and is learned on the way', () => {
  const ad = (t) => ({ ...line(t), spot: 'ad' }), turn = (more = {}) => ({ before: look(['Order 7', ad('Buy one')]), after: look(['Order 7', ad('Buy one')]), loaded: look(['Order 7', ad('Free today')]), answers: [], errors: [], asked: [], ...more });
  const after = (t) => { const wild = movesAlone([]); learnFrom(wild, t); return [...wild.spots]; };
  assert.deepEqual(after(turn()), ['ad']);
  assert.deepEqual(after(turn({ answers: [PUT] })), []);
  /* a page that is drawn in another way after a press on a tab does not move by itself */
  const many = (t) => look([1, 2, 3, 4, 5].map((n) => ({ ...line(`${t} of a row`), spot: `r${n}`, t: `${t} ${'abcde'[n - 1]}` })));
  assert.deepEqual(after(turn({ before: many('one'), after: many('one'), loaded: many('two') })), []);
});

const opened = (v, more = []) => ({ ...look(['Order 7: Oak table'], [c('act', 'Rename'), c('field', 'Name', { win: 0, v, tag: 'input', type: 'text' }), c('send', 'Save', { win: 0 }), c('act', 'Cancel', { win: 0 }), ...more]), windows: [{ name: 'Rename' }] });
const leave = (out, turn, more = {}) => judgeStep({ how: 'cancelled', out, words: 'Rename', kind: 'act', key: 'k', nth: 0, ...more }, { turns: [{ answers: [], errors: [], asked: [], put: { to: 'Oak table Zkw', from: 'Oak table' }, before: look(['Order 7: Oak table']), opened: opened('Oak table'), after: look(['Order 7: Oak table']), loaded: look(['Order 7: Oak table']), ...turn }] }, { wild: movesAlone([]), usual: [] });
test('a window that was left by its Cancel, or by Escape, and what was typed stands on the page', () => {
  assert.deepEqual(leave('Cancel', {}).lines, []);
  assert.deepEqual(hard(leave('Cancel', { loaded: look(['Order 7: Oak table Zkw']) })), ['cancel']);
  assert.deepEqual(hard(leave('Escape', { loaded: look(['Order 7: Oak table Zkw']) })), ['cancel']);
  /* it has no button of its own to save with: it saves what is typed, and Close only closes it */
  const plain = { ...opened('Oak table'), controls: opened('Oak table').controls.filter((x) => !/Save|Cancel/.test(x.words)) };
  assert.deepEqual(hard(leave('Close', { opened: plain, loaded: look(['Order 7: Oak table Zkw']) })), []);
});
test('the way back of the browser may lead out of the page altogether: an empty page there is none of the product', () => {
  const none = { ...look([]), blank: true };
  assert.deepEqual(leave('back', { after: none }).lines, []);
  assert.deepEqual(hard(leave('back', { after: none, loaded: none })), ['blank']);
  assert.deepEqual(hard(leave('Escape', { after: none })), ['blank']);
});
test('a window that is opened once more shows what was thrown away', () => {
  assert.deepEqual([hard(leave('Cancel', { reopened: opened('Oak table Zkw') })), weak(leave('Cancel', { reopened: opened('Oak table Zkw') }))], [[], ['keeps']]);
  assert.deepEqual(leave('Cancel', { reopened: opened('Oak table') }).lines, []);
});

const key = (name, turn, mouse, more = {}) => judgeStep({ how: 'key', press: name, mouse, native: true, words: 'More', kind: 'act', key: 'k', nth: 0, ...more }, { turns: [{ errors: [], asked: [], before: look(['Order 7']), after: look(['Order 7']), loaded: look(['Order 7']), answers: [], ...turn }] }, { wild: movesAlone([]), usual: [] });
test('a key that does nothing where a press did something, and a key that sends what the press does not', () => {
  assert.deepEqual(weak(key('Enter', {}, { opened: true, writes: [], changed: true })), ['nokey']);
  const sent = { answers: [{ method: 'POST', path: '/orders/7', status: 303 }] };
  assert.deepEqual(hard(key('Enter', sent, { opened: true, writes: [], changed: true })), ['key']);
  assert.deepEqual(key('Enter', sent, { writes: ['POST /orders/#'], changed: true }).lines, []);
  /* the browser asks for another field first: the key did what it does */
  assert.deepEqual(key('Enter', { bubble: 'Please fill out this field' }, { writes: ['POST /orders/#'], changed: true }).lines, []);
  assert.deepEqual(weak(key('Enter', { unreachable: true }, { opened: true, writes: [], changed: true })), ['nokey']);
});
test('what could not be pressed, a link that is seen only once the keyboard is on it, did nothing that a key would have to do', () => {
  const same = look(['Order 7']), pressed = judgeStep({ how: 'mouse', ...c('view', 'Skip to the content') }, { turns: [{ before: same, after: same, loaded: same, answers: [], errors: [], asked: [], covered: true, told: 'it cannot be pressed' }] }, { wild: movesAlone([]) });
  assert.deepEqual(pressed.lines, []);
  assert.deepEqual(key('Enter', {}, pressed.effect).lines, []);
});
test('a list of choices is told of by its words, and not by what the machine calls them', () => {
  const step = c('choice', 'Who'), show = (v) => look(['Visit'], [c('choice', 'Who', { v })]), judged = use(step, { put: { from: '3', was: 'Noa', to: '4', text: 'Omer', kind: 'choice' }, before: show('3'), after: show('4'), loaded: show('3') });
  assert.match(judged.lines[0].says, /was "Noa", was set to "Omer".*it is "Noa" again/);
  assert.match(judged.came, /"Noa" -> "Omer"/);
});
test('a button that asks in a window before it keeps a value: the value is put and the button pressed again for each way out', () => {
  const word = c('field', 'Name of the studio', { form: 0 }), page = look(['Closing'], [word, c('send', 'Close the studio', { form: 0, v: undefined })]), asks = { ...look(['Closing'], [{ ...word, v: 'Trial Zkw' }, page.controls[1], c('act', 'Cancel', { win: 0, v: undefined }), c('act', 'Yes', { win: 0, v: undefined })]), windows: [{ name: 'Sure?' }] };
  const turn = { before: page, after: asks, loaded: page, answers: [], errors: [], asked: [], put: { key: word.key, nth: 0, kind: 'field', from: '', to: 'Trial Zkw' }, saved: { key: page.controls[1].key, nth: 0, words: 'Close the studio' } }, judged = use(word, turn);
  assert.deepEqual(judged.lines, []);
  const outs = afterStep(planOf(page, {}).steps[0], { turns: [turn] }, { judged }).filter((s) => s.how === 'cancelled');
  assert.deepEqual(outs.map((s) => [s.out, s.open.length, s.open[0].words, s.open[0].put[0].v]), ['Cancel', 'Escape', 'beside', 'back'].map((out) => [out, 1, 'Close the studio', 'Trial Zkw']));
});
test('one more row of what stands there already is no form that opened', () => {
  const row = (n) => Array.from({ length: n }, (_, nth) => [c('field', 'Kind', { nth, form: nth }), c('send', 'Rename', { nth, form: nth, v: undefined })]).flat(), page = (n) => look(['Kinds'], [c('act', 'Add', { v: undefined }), ...row(n)]);
  const turn = { before: page(1), after: page(2), loaded: page(2), answers: [PUT], errors: [], asked: [] };
  assert.deepEqual(afterStep(stepOf(c('act', 'Add')), { turns: [turn] }, { judged: {} }).filter((s) => s.how !== 'key'), []);
});
test('an act that leads to another page: what stands there is held against nothing, and is not gone into', () => {
  const step = c('act', 'Order again', { v: undefined }), url = 'http://x/orders/8', here = look(['Order 7', 'State: sent'], [step, c('act', 'Cancel', { v: undefined })]), there = look(['Order 8', 'State: new'], [step, c('act', 'Cancel', { v: undefined }), c('act', 'Hurry', { v: undefined })], { url });
  const turn = { before: here, after: there, loaded: here, answers: [{ method: 'POST', path: '/orders/7/again', status: 200 }], errors: [], asked: [] }, judged = use(step, turn);
  assert.deepEqual(judged.lines, []);
  assert.match(judged.came, /leads to \/orders\/8/);
  /* a link to the page that is open is no control */
  assert.deepEqual(names(planOf(look([], [c('view', '7001', { here: true }), c('view', 'History')]))), ['History']);
  assert.match(use(c('act', 'Print'), { ...turn, after: here, answers: [], asked: [{ kind: 'print', text: '' }] }).came, /^it prints$/);
  assert.deepEqual(afterStep(planOf(here).steps[0], { turns: [turn] }, { judged }).filter((s) => s.how === 'mouse' || s.how === 'cancelled'), []);
  for (const [one, other, same] of [['#call/7', '#calls', false], ['#/orders/7', '#/orders/8', false], ['#/orders/7', '#/orders/7?tab=b', true], ['', '#details', true]]) assert.equal(samePage({ url: `http://x/${one}` }, { url: `http://x/${other}` }), same, other);
  /* the same page with a window in its address is the same page */
  assert.ok(afterStep(planOf(here).steps[0], { turns: [{ ...turn, after: { ...there, url: 'http://x/orders/7?window=hurry' } }] }, { judged }).some((s) => s.words === 'Hurry'));
});
test('a button of a window that only closes it did what it says', () => {
  const same = look(['Visit']);
  const judged = judgeStep({ how: 'mouse', ...c('send', 'Keep it', { v: undefined }), open: [{ key: 'k', nth: 0, words: 'Cancel the visit' }] }, { turns: [{ before: same, after: same, loaded: same, answers: [], errors: [], asked: [] }] }, { wild: movesAlone([]) });
  assert.deepEqual([judged.lines, judged.came], [[], 'what was open is closed']);
});
test('done, undone and done again: the page is as after the first time', () => {
  const turn = (after, loaded) => ({ answers: [PUT], errors: [], asked: [], before: at('yes'), after, loaded });
  const twice = (...turns) => judgeStep({ how: 'twice', ...urgent() }, { turns }, { wild: movesAlone([]), usual: [] });
  assert.deepEqual(twice(turn(at('no'), at('no')), { ...turn(at('yes'), at('yes')), before: at('no') }).lines, []);
  assert.deepEqual(hard(twice(turn(at('no'), at('no')), { ...turn(at('yes'), at('no')), before: at('no') })), ['unstored']);
  assert.deepEqual(weak(twice(turn(at('no'), at('no')), { ...turn(at('yes'), at('yes', 'Two of it')), before: at('no') })), ['undone']);
});
test('the way back is as late as the button that has to be pressed for it: "Start" may bring "Finish"', () => {
  const page = (words) => look(['Order 7'], [c('act', words, { v: undefined })]), step = stepOf(c('act', 'Start'));
  const back = (words) => afterStep(step, { turns: [{ before: page('Start'), after: page(words), loaded: page(words), answers: [], errors: [], asked: [] }] }, { judged: { effect: { writes: [], changed: true } } }).find((s) => s.how === 'twice').rank;
  assert.ok(back('Finish') > step.rank);
  assert.equal(back('Pause'), step.rank);
});
test('a button that brings the next one, and not its way back, is no act that was undone', () => {
  const page = (rows, ...acts) => look(rows, acts.map((w, i) => c('act', w, { nth: acts.slice(0, i).filter((x) => x === w).length }))), other = { key: 'act|main||sent off', nth: 0, words: 'Sent off', kind: 'act' }, step = stepOf(c('act', 'Pack it'));
  const turn = (before, loaded) => ({ before, after: loaded, loaded, answers: [{ ...PUT, method: 'POST' }], errors: [], asked: [] }), judged = (...turns) => weak(judgeStep({ ...step, how: 'twice', turns: [{ ref: other }, { ref: step }, { ref: other }] }, { turns }, { wild: movesAlone([]) }));
  const first = page(['Order 7', 'Order 8'], 'Sent off', 'Pack it');
  assert.deepEqual(judged(turn(first, page(['Order 8'], 'Pack it')), turn(page(['Order 8'], 'Pack it'), page(['Order 8'], 'Sent off'))), []);
  const back = page(['Order 7', 'Order 8'], 'Pack it', 'Pack it');
  assert.deepEqual(judged(turn(first, back), turn(back, page(['Order 7', 'Order 8', 'Order 7'], 'Sent off', 'Pack it'))), ['undone']);
  /* in a list the next row may have come into its place, and of rows that are alike one alone is spoken of */
  const list = (p) => ({ ...p, url: 'http://x/orders' });
  assert.deepEqual(judged(turn(list(page(['Order 7', 'Order 8'], 'Sent off')), list(page(['Order 8'], 'Pack it'))), turn(list(page(['Order 8'], 'Pack it')), list(page(['Order 8'], 'Sent off')))), []);
});
test('a number beside a list, and a state that stands twice, are told where they agreed before the act and do not after it', () => {
  const lines = (n, rows, ...states) => ({ ...look([`${n} lines`, ...states.map((t, i) => line(t, { at: `main>${i}`, spot: `s${i}` }))]), lists: [{ at: 'main>ul', rows }] });
  const step = c('act', 'Add a line');
  assert.deepEqual(weak(use(step, { before: lines(3, 3), after: lines(3, 4), loaded: lines(3, 4) })), ['number']);
  assert.deepEqual(use(step, { before: lines(3, 3), after: lines(4, 4), loaded: lines(4, 4) }).lines, []);
  assert.deepEqual(weak(use(c('act', 'Close order'), { before: lines(3, 3, 'open', 'open'), after: lines(3, 3, 'closed', 'open'), loaded: lines(3, 3, 'closed', 'open') })), ['state']);
});

test('what a press opened is gone into: each way out, then what saves, and what stands in a menu', () => {
  const step = planOf(look([], [c('act', 'Rename')])).steps[0], before = look(['Order 7'], [c('act', 'Rename')]);
  const next = afterStep(step, { turns: [{ before, after: opened('Oak table'), loaded: before, answers: [], errors: [], asked: [] }] }, { judged: { opened: true } });
  assert.deepEqual(next.filter((s) => s.how === 'cancelled').map((s) => s.out), ['Cancel', 'Escape', 'beside', 'back']);
  assert.ok(next.some((s) => s.how === 'mouse' && s.words === 'Save' && s.open[0].words === 'Rename'), JSON.stringify(next));
  assert.ok(next.some((s) => s.how === 'key'));
});
test('a button that took the place of the one that was pressed is its way back, and no menu', () => {
  const [pin, unpin] = ['Pin', 'Unpin'].map((words) => look(['Order 7'], [c('act', words, { v: undefined })])), [step] = planOf(pin).steps;
  const turn = { before: pin, after: unpin, loaded: unpin, answers: [PUT], errors: [], asked: [] }, next = afterStep(step, { turns: [turn] }, { judged: { effect: { writes: ['PUT /pin'] } } });
  assert.deepEqual(next.filter((s) => s.open.length), []);
  assert.deepEqual(next.filter((s) => s.how === 'twice').map((s) => s.turns.map((t) => t.ref.words)), [['Unpin', 'Pin', 'Unpin']]);
  assert.deepEqual([...new Set(next.filter((s) => s.how === 'key').map((s) => s.swap?.words))], ['Unpin']);
  assert.doesNotMatch(use(c('act', 'Pin'), turn).came, /opened/);
  /* pressed again on the way back, it is the other one that was pressed; and one more of the same in the next row is nothing that opened */
  assert.doesNotMatch(use(c('act', 'Pin'), { ...turn, before: unpin, after: pin, loaded: pin, used: { key: 'act|main||unpin', nth: 0 } }).came, /opened/);
  const rows = (n) => look(['Order 7'], Array.from({ length: n }, (_, nth) => c('act', 'Remove', { v: undefined, nth })));
  assert.doesNotMatch(use(c('act', 'Remove'), { ...turn, before: rows(1), after: rows(2), loaded: rows(2) }).came, /opened/);
});
test('what a window does comes after everything else in it: it may close the record', () => {
  const page = look(['Visit'], [c('act', 'Cancel the visit', { v: undefined })]), [step] = planOf(page).steps, asks = { ...look(['Visit'], [c('act', 'Cancel the visit', { v: undefined }), ...['Yes, cancel it', 'Keep it'].map((words) => c('send', words, { win: 0, v: undefined }))]), windows: [{ name: 'Sure?' }] };
  const next = queueWith([], afterStep(step, { turns: [{ before: page, after: asks, loaded: page, answers: [], errors: [], asked: [] }] }, { judged: { opened: true, effect: { writes: [], opened: true } } }), []);
  assert.deepEqual(next.slice(-2).map((s) => s.words), ['Keep it', 'Yes, cancel it']);
  assert.ok(next.findIndex((s) => s.how === 'key') < next.length - 2);
});
test('a question before an act is answered with no first, and with yes only later', () => {
  const step = planOf(look([], [c('act', 'Finish it')])).steps[0], same = look(['Order 7'], [c('act', 'Finish it')]);
  const next = afterStep(step, { turns: [{ before: same, after: same, loaded: same, answers: [], errors: [], asked: [{ kind: 'confirm', text: 'Sure?' }] }] }, { judged: {} });
  assert.deepEqual(next.filter((s) => s.yes).map((s) => [s.how, s.rank]), [['mouse', 3]]);
  assert.deepEqual(hard(use(c('act', 'Finish it'), { before: look(['State: open']), after: look(['State: done']), loaded: look(['State: done']), asked: [{ kind: 'confirm', text: 'Sure?' }] })), ['asked']);
});

/* what is marked as chosen stands in no words: a class, or a word for those who listen. `mark` holds it, `chosen` where it says so itself, and `odd` where one of a row of buttons
   (`set`) only looks other than all the rest, which may as well be the one that everybody is to press */
test('a button whose press marks it as the chosen one did something, and the one that is chosen already has nothing to do', () => {
  const page = (mark, more) => look(['Orders'], [c('act', 'Waiting', { v: undefined, mark, set: '3', ...more })]), step = stepOf(c('act', 'Waiting'));
  const press = (before, after) => judgeStep(step, { turns: [{ before, after, loaded: before, answers: [], errors: [], asked: [] }] }, { wild: movesAlone([]) });
  const pressed = press(page('ghost'), page('on', { chosen: true }));
  assert.deepEqual([pressed.lines, pressed.came, pressed.effect.changed, pressed.effect.marked], [[], 'it is marked now', true, '3']);
  const again = press(page('on', { chosen: true }), page('on', { chosen: true })), odd = press(page('', { odd: true }), page('', { odd: true }));
  assert.deepEqual([again.lines, again.came], [[], 'nothing: it is the chosen one already']);
  assert.deepEqual(odd.lines.map((l) => [l.kind, l.set]), [['nothing', '3']]);
  assert.deepEqual(press(page('ghost'), page('ghost')).lines.map((l) => [l.kind, l.set]), [['nothing', undefined]]);
});
test('of buttons that are alike, one that is not chosen already says it for all', () => {
  const size = (nth, more = {}) => c('act', `${nth} grams`, { key: 'act|main||# grams', nth, ...more });
  assert.deepEqual(planOf(look([], [size(0, { chosen: true }), size(1), size(2)])).steps.map((s) => s.nth), [1]);
  assert.deepEqual(planOf(look([], [size(0, { odd: true }), size(1), size(2)])).steps.map((s) => s.nth), [1]);
  assert.deepEqual(planOf(look([], [size(0), size(1), size(2)])).steps.map((s) => s.nth), [0]);
});
test('one choice of several is undone by choosing the one that stood before, and where none stood it cannot be undone', () => {
  const page = (first, second) => look([], [c('tick', 'Post', { group: 'by', v: first }), c('tick', 'Pick-up', { group: 'by', v: second })]), step = stepOf(c('tick', 'Pick-up'));
  const next = (before) => afterStep(step, { turns: [{ before, after: page('no', 'yes'), loaded: page('no', 'yes'), answers: [], errors: [], asked: [] }] }, { judged: { effect: { writes: [], changed: true } } }).filter((s) => s.how === 'twice');
  assert.deepEqual(next(page('yes', 'no'))[0].turns.map((t) => t.ref.words), ['Post', 'Pick-up']);
  assert.deepEqual(next(page('no', 'no')), []);
});
test('a button of its own on each of two records is no state that stands in two places', () => {
  const page = (first) => look(['Orders', { ...line(first), spot: 'one' }, { ...line('Mark as packed'), spot: 'two', at: 'main>section>button' }], [c('act', first), c('act', 'Mark as packed', { nth: 1 })]);
  const turn = { before: page('Mark as packed'), after: page('Sent off'), loaded: page('Sent off'), answers: [{ method: 'POST', path: '/orders/7', status: 200 }], errors: [], asked: [] };
  assert.deepEqual(judgeStep(stepOf(c('act', 'Mark as packed')), { turns: [turn] }, { wild: movesAlone([]) }).lines, []);
});

test('a button that writes into a field beside it did something, and the key that writes the same did it too', () => {
  const bar = c('act', 'Heading'), page = (v) => look(['New order'], [bar, c('field', 'Text', { v })]), turn = { answers: [], errors: [], asked: [], before: page(''), after: page('### '), loaded: page('') };
  const press = (more) => judgeStep({ how: 'mouse', ...bar, ...more }, { turns: [turn] }, { wild: movesAlone([]), usual: [] }), judged = press();
  assert.deepEqual([judged.lines, judged.effect.changed], [[], true]);
  assert.match(judged.came, /"Text": empty -> "###/);
  assert.deepEqual(press({ how: 'key', press: 'Enter', native: true, mouse: judged.effect }).lines, []);
  const idle = judgeStep({ how: 'mouse', ...bar }, { turns: [{ ...turn, after: page('') }] }, { wild: movesAlone([]), usual: [] });
  assert.deepEqual(idle.lines.map((l) => l.kind), ['nothing']);
});
