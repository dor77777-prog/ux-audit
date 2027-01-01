// `drive` in a real browser on one record (drive-product.mjs). Right as it stands, it gives no line that differs, whatever is on it; then one fault at a time is put in, and each
// has to be found under its own name. `UX_TEST_PART=2/6` runs every sixth of them.
import nodeTest, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { kit } from './hands-kit.mjs';
import { product } from './drive-product.mjs';

const [part, parts] = (process.env.UX_TEST_PART ?? '1/1').split('/').map(Number);
let count = 0;
const test = (...args) => { count += 1; if (count % parts === part % parts) nodeTest(...args); };

const shop = product(), hands = kit((url, q, r) => shop.serve(url, q, r)), { ok, person } = hands;
let names = 0;
const come = async (path = '/orders/7', device = 'computer') => { shop.reset(); const m = `kim${(names += 1)}`; await hands.enter(m, path, device); return m; };
const table = (m, n = 1) => JSON.parse(readFileSync(join(hands.run, 'tables', `drive-${m}-${n}.json`), 'utf8'));
const all = async (m, ...args) => { let out = await ok('drive', m, ...args); for (let n = 0; /--more/.test(out) && n < 8; n += 1) out = await ok('drive', m, '--more', '1'); return out; };
const lines = (t) => t.differs.map((l) => `${l.n} ${l.says}\n   ${l.steps.join(' -> ')}`).join('\n');
/** One fault, and the controls that it touches: the one hard line that it has to bring. */
const finds = (fault, only, wanted, ...more) => test(`it finds: ${fault}`, async () => {
  const m = await come();
  shop.faults.add(fault);
  const out = await all(m, '--only', only, ...more), t = table(m);
  assert.equal(t.differs.length, 1, `${lines(t)}\n${out}`);
  assert.match(t.differs[0].says, wanted);
  assert.ok(existsSync(join(hands.run, t.differs[0].picture)), 'its picture');
  assert.match(out, wanted);
});
const weakly = (fault, only, wanted) => test(`it tells, as worth a look: ${fault}`, async () => {
  const m = await come();
  shop.faults.add(fault);
  const out = await all(m, '--only', only), t = table(m);
  assert.deepEqual(t.differs, [], lines(t));
  assert.ok(t.look.some((l) => wanted.test(l.says)), out);
});
before(() => hands.start());
after(() => hands.stop());

const how = (t, words) => t.tried.find((x) => x.key.split('|')[3] === words.toLowerCase())?.how ?? [];
const right = (t, out) => {
  assert.deepEqual(t.differs, [], lines(t));
  assert.match(out, /Nothing differs/);
  assert.deepEqual(shop.sent.filter((s) => /wrong|DELETE \/api\/orders\/7 /.test(s)), [], 'signing out, the outside, paying, what is of the whole product, and deleting');
};
test('a record that is right in everything gives no line that differs, and one call ends in its time, says how it goes on and leaves the member where they stood', async () => {
  const m = await come(), from = Date.now(), out = await ok('drive', m), took = Date.now() - from, t = table(m);
  right(t, out);
  assert.ok(took < 48000, `${took} ms`);
  for (const words of ['Papers', 'More about it', 'Urgent', 'Owner', 'Place', 'Name']) assert.ok(how(t, words).includes('mouse'), `${words}\n${out}`);
  assert.deepEqual(how(t, 'Urgent').sort(), ['key', 'mouse', 'twice']);
  assert.deepEqual([t.command, t.member, t.where, t.tried[0].page, t.steps], ['drive', m, '/orders/7', '/orders/#', t.rows.length]);
  assert.ok(/Send by mail/.test(out) && /Pay now/.test(out) && /Delete order/.test(out), 'what was left alone is said');
  assert.ok(out.split('\n').length <= 100, `${out.split('\n').length} lines`);
  assert.match(out, /Go on: drive kim\d+ --more 1/);
  assert.match(out, /picture: .*\.png/);
  assert.match(await ok('look', m), /page: ready/);
});
test('the rest of it, gone on with: what is late, what asks first, what opens a window, what is taken out of a list', async () => {
  const m = await come(), first = await ok('drive', m, '--only', 'Pin, Rename, Add a line, Remove, Close order, Write a comment', '--most', '10');
  assert.match(first, /10 acts were done.*Go on: drive kim\d+ --more 1/s);
  const out = await ok('drive', m, '--more', '1'), t = table(m);
  right(t, out);
  assert.ok(t.done, out);
  for (const words of ['Pin', 'Rename', 'Remove', 'Close order', 'Write a comment']) assert.ok(how(t, words).includes('mouse'), `${words}\n${out}`);
  assert.deepEqual(how(t, 'Pin').sort(), ['key', 'mouse', 'twice']);
  assert.ok(how(t, 'Add a line').includes('cancelled') && how(t, 'Rename').includes('cancelled'), JSON.stringify(t.tried));
  assert.ok(/"Write a comment"/.test(first) && !/"Write a comment"/.test(out), 'what was told is not told again');
});

finds('forgets', 'Urgent', /"Urgent".*was off, was set to on.*PUT \/api\/orders\/7 200.*loaded anew it is off again/s);
finds('third time', 'Urgent', /"Urgent".*Once the page is loaded anew it is/s);
finds('comes back', 'Urgent', /"Urgent".*went back to (on|off) by itself/s);
finds('shelf forgets', 'Shelf', /"Shelf": it was "B4", was set to .*PUT \/api\/orders\/7 200.*it is "B4" again/s);
finds('form drops', 'Note', /"Note": it was "Rings twice", was set to .* and the server took it.*It is "Rings twice" again/s);
finds('comment is lost', 'Write a comment', /stands nowhere/);
finds('close forgets', 'Close order', /"closed" stood there instead of "open"/);
finds('breaks', 'Close order', /the server broke: POST \/api\/orders\/7\/close 500/);
finds('script', 'Mark as double', /a script of the page broke/);
finds('cancel stores', 'Add a line', /left by Cancel.*is kept all the same/s);
finds('escape stores', 'Add a line', /left by Escape.*is kept all the same/s);
finds('key sends', 'What is this?', /Enter on it sends POST \/orders\/#/);
finds('no is yes', 'Delete order', /was answered with no, and did it all the same/, '--on', '/orders/7, /orders/8');
weakly('keeps', 'Add a line', /shows what was thrown away/);
weakly('no key', 'Pin', /Enter does nothing|Space does nothing/);
weakly('silent', 'Place', /says nothing of it/);
weakly('number', 'Add a line', /"3 lines" stands beside 4 rows/);

test('a page in Hebrew, from right to left: right as it stands, and with a field that is dropped', async () => {
  let m = await come('/he/7');
  const out = await all(m), t = table(m);
  right(t, out);
  assert.ok(t.done && /"סגור הזמנה" button of a form: POST \/he\/7 303/.test(out), out);
  assert.deepEqual(t.left.map((l) => l.words), ['שלח ללקוח בוואטסאפ', 'מחק הזמנה']);
  m = await come('/he/7');
  shop.faults.add('form drops');
  await all(m, '--only', 'הערה, מקבל עדכונים');
  assert.deepEqual(table(m).differs.map((d) => [d.kind, d.key.split('|')[3]]), [['unstored', 'הערה'], ['unstored', 'מקבל עדכונים']], lines(table(m)));
});
test('a list whose rows are others after the first acts, and choices that only a class tells of: nothing on it is worth a look', async () => {
  const m = await come('/list'), out = await all(m), t = table(m);
  right(t, out);
  assert.deepEqual(t.look, [], `${out}\n${shop.sent.join('\n')}\n${JSON.stringify(t.rows.filter((r) => /pack/i.test(r.words)), null, 1)}`);
  assert.ok(t.done && how(t, 'Pick-up').includes('twice') && how(t, 'Packed').includes('key') && how(t, 'grams').includes('mouse'), out);
  assert.equal(shop.sent.filter((x) => /^POST \/api\/list \{"name":"[^"]+","price":"\d+"\}/.test(x)).length, 1, `a form that was refused with one field filled is sent once with all of them\n${shop.sent.join('\n')}`);
});
test('a button with no words, in a menu that is called by who wrote the card, is found on the next card too', async () => {
  const m = await come('/cards/1'), out = await all(m, '--on', '/cards/1, /cards/2'), t = table(m);
  assert.deepEqual(t.rows.filter((r) => r.not), [], `${out}\n${JSON.stringify(t.rows, null, 1)}`);
  assert.ok(t.done && how(t, 'quote it').includes('mouse') && how(t, 'set aside').includes('mouse'), out);
});
test('a button that changes the box for another one, which the browser remembers, takes nothing from what comes after it: the words are written and sent, and before the page is closed', async () => {
  const m = await come('/box'), out = await all(m), t = table(m), at = (what) => shop.sent.findIndex((x) => x.startsWith(`POST /api/box/${what}`));
  assert.deepEqual(t.rows.filter((r) => r.not).map((r) => `${r.how} ${r.words}: ${r.not}`), [], out);
  assert.ok(at('say') >= 0 && (at('close') < 0 || at('say') < at('close')), `${shop.sent.join('\n')}\n${out}`);
  assert.ok(t.done && how(t, 'Bold').includes('mouse') && how(t, 'Quote').includes('key'), out);
  assert.deepEqual(t.differs, [], lines(t));
});
test('a button with no words is never taken for one of another form that looks the same', async () => {
  const m = await come('/plus'), out = await all(m), t = table(m);
  assert.deepEqual(t.differs, [], `${lines(t)}\n${out}\n${shop.sent.join('\n')}`);
  assert.ok(!/which a press does not/.test(JSON.stringify(t.look)), JSON.stringify(t.look));
});
test('what deletes the record is used last and only where it was asked for, and then it is said that the record is used up', async () => {
  const m = await come(), out = await all(m, '--only', 'Delete order, Pin', '--last'), t = table(m);
  assert.deepEqual(t.differs, [], lines(t));
  assert.deepEqual([...shop.orders.keys()], [8, 9]);
  assert.equal(t.rows.findLast((r) => !r.not).words, 'Delete order');
  assert.match(out, /the record is used up.*--on/);
});
test('it is refused in one plain sentence where it cannot go on: a control that is not there, a page that its address does not bring back, a real place, a business of the check in a living system', async () => {
  let m = await come();
  assert.match((await person('drive', m, '--only', 'Price')).out, /no control "Price" on this page\. There are: .*Urgent/);
  assert.match((await person('drive', m, '--on', 'https://example.com/1')).out, /not an address of/);
  m = await come('/wizard');
  await ok('look', m);
  await ok('press', m, 'Next');
  assert.match((await person('drive', m)).out, /does not bring back what stands on it now/);
  const file = join(hands.run, 'run.json');
  for (const said of [{ is: 'real' }, { is: 'real', space: { name: 'Trial shop 7', by: 'shop' } }]) {
    m = await come();
    shop.sent.length = 0;
    writeFileSync(file, JSON.stringify({ places: { [hands.address]: said } }));
    try {
      const { code, out } = await person('drive', m);
      assert.equal(code, 1);
      assert.match(out, /^real people use this place, and drive [^\n]*\n?$/);
      assert.ok(!existsSync(join(hands.run, 'tables', `drive-${m}-1.json`)));
      assert.deepEqual(shop.sent, []);
    } finally { writeFileSync(file, '{}'); }
  }
});
