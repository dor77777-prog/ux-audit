// `meet` in two real browsers, on the small product of meet-product.mjs: once as it should be, where nothing differs, and then with one fault at a time.
// `UX_TEST_PART=2/4` runs every fourth of them.
import nodeTest, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { kit } from './hands-kit.mjs';
import { sent, serve, world } from './meet-product.mjs';
import { richWorld } from './meet-rich.mjs';

const [part, parts] = (process.env.UX_TEST_PART ?? '1/1').split('/').map(Number);
let count = 0;
const test = (...args) => { count += 1; if (count % parts === part % parts) nodeTest(...args); };

const it = kit(serve), { ok, person, run } = it;
before(async () => {
  await it.start();
  for (const member of ['ann', 'ben']) await ok('open', member, '--run', run, '--address', `${it.address}/in/${member}?to=/right/orders`, '--device', 'computer');
});
after(() => it.stop());

const on = (kind, ...ids) => ids.map((id) => `/${kind}/orders/${id}`).join(', ');
/** One whole meeting, gone on with until it is over: what was printed, and its table. */
async function meet(...args) {
  let out = await ok('meet', 'ann', '--with', 'ben', ...args), n = /^meet (\d+) of ann/m.exec(out)?.[1];
  const table = () => JSON.parse(readFileSync(join(run, 'tables', `meet-ann-${n}.json`), 'utf8'));
  for (let i = 0; i < 6 && !table().done; i += 1) { out = await ok('meet', 'ann', '--more', n); }
  const t = table();
  if (process.env.UX_TEST_TELLS) console.log(out);
  return { out, t, D: t.differs.map((l) => l.rule), L: t.look.map((l) => l.rule), came: (first, then) => t.tried.filter((x) => x.first.endsWith(`|${first}`) && x.then.endsWith(`|${then}`)).map((x) => x.came) };
}

test('a product that is right: not one line, each act was really done on a page that was old, and both stand where they stood', async () => {
  const pictureOf = async (member) => readFileSync(/^picture: (.*\.png)$/m.exec(await ok('look', member))[1]), stood = [await pictureOf('ann'), await pictureOf('ben')];
  const { t, D, L, out, came } = await meet('--on', on('right', 1, 2, 3, 4));
  assert.deepEqual([D, L], [[], []], out);
  assert.deepEqual(came('name', 'name'), ['told']);
  assert.deepEqual(came('name', 'price'), ['told']);
  assert.deepEqual(came('close order', 'add a note'), ['told']);
  assert.ok(t.tried.length >= 12, `${t.tried.length} were tried`);
  assert.match(out, /Nothing differs/);
  assert.match(out, /picture: .*\.png/);
  for (const [i, member] of ['ann', 'ben'].entries()) assert.ok(stood[i].equals(await pictureOf(member)), `${member} stands somewhere else`);
});
test('the change of the first is gone after the second saved another field: a hard line, with the steps and a picture', async () => {
  const { t, D, out } = await meet('--on', on('wiped', 1, 2));
  assert.deepEqual(D, ['wiped'], out);
  assert.match(out, /D1 the change of ben is gone, and nobody was told/);
  assert.ok(existsSync(join(run, t.differs[0].picture)));
  assert.ok(t.differs[0].steps.some((s) => /ben opens \/wiped\/orders\/1/.test(s)));
});
test('a page that asks the server every moment tells the other by itself, and one that is held for one person lets nobody in: neither is a fault', async () => {
  const live = await meet('--on', on('live', 1, 2, 3));
  assert.deepEqual(live.D, [], live.out);
  /* whoever opened it first holds it: once the one, and once the other */
  for (const [id, holder, other] of [[1, 'ann', 'ben'], [2, 'ben', 'ann']]) {
    await fetch(`${it.address}/held/orders/${id}`, { headers: { cookie: `who=${holder}` } });
    const held = await meet('--on', on('held', id));
    assert.deepEqual([held.D, held.L, held.t.tried], [[], [], []], held.out);
    assert.match(held.out, new RegExp(`${other} can do nothing there, and ${holder} can: .*holds it for one person`));
  }
});
test('the same product in Hebrew, right to left: right in everything, and then the lost change', async () => {
  const right = await meet('--on', on('he', 1, 2));
  assert.deepEqual([right.D, right.L], [[], []], right.out);
  assert.ok(right.t.tried.some((x) => x.came === 'told'), right.out);
  const wiped = await meet('--on', on('hewiped', 1));
  assert.deepEqual(wiped.D, ['wiped'], wiped.out);
});
test('the same field by both, and the last one wins without a word: one weak line, and no hard one', async () => {
  const { D, L, out } = await meet('--on', on('last', 1));
  assert.deepEqual([D, L], [[], ['last']], out);
});
test('it says that it was saved, and it was not', async () => {
  const { D, out } = await meet('--on', on('said', 1, 2, 3), '--does', 'Close order', '--then', 'Save');
  assert.deepEqual(D, ['said'], out);
});
test('an error of the machine, and a naked page of it', async () => {
  const broke = await meet('--on', on('broke', 1, 2), '--does', 'Delete order', '--then', 'Save');
  assert.deepEqual(broke.D, ['broke'], broke.out);
  assert.match(broke.out, /POST \/broke\/orders\/1\/save 500/);
  const naked = await meet('--on', on('naked', 1, 2), '--does', 'Delete order', '--then', 'Add a note');
  assert.deepEqual(naked.D, ['naked'], naked.out);
});
test('the script of the page breaks, and she sees nothing', async () => {
  const { D, out } = await meet('--on', on('script', 1, 2), '--does', 'Close order', '--then', 'Add a note');
  assert.deepEqual(D, ['script'], out);
});
test('a closed order takes a note from the old page, which a page of today does not offer', async () => {
  const { D, out } = await meet('--on', on('past', 1, 2, 3), '--does', 'Close order', '--then', 'Add a note');
  assert.deepEqual(D, ['past'], out);
});
test('a button that turns around: two pressed "Pin", and nothing is pinned', async () => {
  const { D, out } = await meet('--on', on('toggle', 1, 2), '--does', 'Pin', '--then', 'Pin');
  assert.deepEqual(D, ['wiped'], out);
});
test('refused in words that say nothing, without a word, and with what was typed gone: a weak line each', async () => {
  for (const [kind, rule, does, then] of [['vague', 'why', 'Close order', 'Save'], ['silent', 'silent', 'Close order', 'Save'], ['retype', 'retype', 'Close order', 'Add a note']]) {
    const { D, L, out } = await meet('--on', on(kind, 1), '--does', does, '--then', then);
    assert.deepEqual(D, [], out);
    assert.ok(L.includes(rule), out);
  }
});
test('what can be done once on a record is tried on another one, where it was used up before anybody met', async () => {
  const { D, L, out, came } = await meet('--on', on('once', 1, 2, 3), '--does', 'Pin');
  assert.deepEqual([D, L], [[], []], out);
  assert.deepEqual(came('pin', 'add a note'), ['both stand'], out);
});
test('both press at one moment: one bill, or two of them', async () => {
  const right = await meet('--on', on('race', 1, 2), '--does', 'Make a bill', '--then', 'Make a bill');
  assert.deepEqual([right.D, right.L], [[], []], right.out);
  const twice = await meet('--on', on('twice', 1, 2), '--does', 'Make a bill', '--then', 'Make a bill');
  assert.deepEqual([twice.D, twice.L], [[], ['twice']], twice.out);
  assert.equal(twice.t.moments.length, 1);
  assert.ok(twice.t.moments[0].apart < 200, `${twice.t.moments[0].apart} ms apart`);
});
test('from the list that is out of date: the row of a deleted order, and its button', async () => {
  const right = await meet('--on', on('rightlist', 1, 2), '--list', '/rightlist/orders', '--does', 'Delete order');
  assert.deepEqual([right.D, right.L], [[], []], right.out);
  assert.deepEqual(right.t.tried.filter((x) => x.page === '/rightlist/orders').length, 2, right.out);
  const broke = await meet('--on', on('list', 1, 2), '--list', '/list/orders', '--does', 'Delete order');
  assert.deepEqual(broke.D, ['broke'], broke.out);
});
const things = (kind, ...ids) => ids.map((id) => `/${kind}/things/${id}`).join(', ');
test('a rich page: what is changed in place, a choice of a menu, the note, close, lock and delete are all played, with records left, and nothing differs', async () => {
  const { t, D, L, out } = await meet('--on', things('rich', 1, 2, 3, 4, 5, 6, 7, 8), '--list', '/rich/things', '--most', '20');
  assert.deepEqual([D, L], [[], []], out);
  const firsts = [...new Set(t.rounds.filter((r) => !r.second).map((r) => `${r.first.open ? `${r.first.open.words} > ` : ''}${r.first.words}`))];
  for (const words of ['Edit > Title', 'People > one of them', 'Comment', 'Close', 'Lock', 'Delete']) assert.ok(firsts.includes(words), `${words}: ${firsts.join(', ')}\n${out}`);
  assert.ok(!firsts.some((w) => /Bold|Italic|Quote|Follow|Like/.test(w)), firsts.join(', '));
  assert.ok(t.tried.length >= 18, `${t.tried.length} were tried`);
  assert.ok(!t.not.some((x) => /no record is left|fault of meet/.test(x.says)), t.not.map((x) => x.says).join('\n'));
  assert.ok(t.rounds.some((r) => r.thens.some((x) => x.then.early)), out);
});
test('a menu without a name is opened and not gone on with: what stands in it was asked of nobody, and a person is never shut out', async () => {
  const { t, out } = await meet('--on', things('richdots', 1, 2, 3, 4, 5, 6, 7, 8), '--list', '/richdots/things', '--most', '20');
  assert.deepEqual(richWorld('richdots').blocked ?? [], [], out);
  const all = JSON.stringify([t.rounds, t.moments]);
  assert.ok(!/"through":\[[^\]]*Block/.test(all), all.slice(0, 1500));
  assert.ok(t.rounds.length > 4, out);
});
test('a form that was open before puts the old title back: a hard line, and the same form opened after the change does not', async () => {
  const { t, D, out } = await meet('--on', things('richold', 1, 2, 3), '--does', 'Title', '--then', 'Price');
  assert.deepEqual(D, ['wiped'], out);
  assert.match(out, /ann opens \/richold\/things\/\d, presses "Edit" and leaves it open/);
  assert.ok(t.tried.some((x) => x.came === 'both stand'), out);
});
test('a value that the product does not take from the first one is no reason to give the act up: another value is put', async () => {
  const { t, D, out } = await meet('--on', things('richpicky', 1, 2), '--does', 'Title', '--then', 'Price');
  assert.deepEqual(D, [], out);
  assert.deepEqual(t.rounds.map((r) => r.first.words), ['Title'], out);
  assert.equal(t.rounds[0].thens.length, 2, out);
});
test('what it refuses: nobody of that name, the same person, a record that does not open, an act that is not there', async () => {
  for (const [args, says] of [[['--with', 'dan', '--on', '/right/orders/1'], /dan is not in/], [['--with', 'ann', '--on', '/right/orders/1'], /cannot meet/], [['--with', 'ben', '--on', '/right/orders/99'], /does not open for ann: the server answers 404/], [['--with', 'ben', '--on', '/gate/orders/1'], /does not open for ann: \/door stands there, and asks for a password/], [['--with', 'ben', '--on', '/right/orders/5', '--does', 'Approve'], /there is no "Approve".*Pin/s], [['--on', '/right/orders/1'], /needs --with/]]) {
    const said = await person('meet', 'ann', ...args);
    assert.notEqual(said.code, 0);
    assert.match(said.out, says);
  }
  assert.ok(world('right').orders.get('5').version === 1, 'nothing was done');
});
test('where real people work it is refused in one plain sentence and nothing is asked of the place, also with a business of the check in it, and also when it goes on with a table', async () => {
  const file = join(run, 'run.json'), tables = () => { try { return readdirSync(join(run, 'tables')).filter((f) => f.startsWith('meet-')); } catch { return []; } };
  /* a table that was begun while this was still a place for trying */
  const begun = await meet('--on', on('race', 8), '--does', 'Make a bill', '--then', 'Make a bill'), had = tables();
  for (const said of [{ is: 'real' }, { is: 'real', space: { name: 'Trial shop 7', by: 'shop' } }]) {
    writeFileSync(file, JSON.stringify({ places: { [it.address]: said } }));
    sent.length = 0;
    try {
      for (const args of [['--with', 'ben', '--on', '/right/orders/6'], ['--with', 'ben', '--on', '/right/orders/6', '--does', 'Close order'], ['--more', String(begun.t.number), '--on', '/race/orders/9']]) {
        const { code, out } = await person('meet', 'ann', ...args);
        assert.equal(code, 1, out);
        assert.match(out, /^real people use this place, and meet [^\n]*\n?$/);
      }
      assert.deepEqual(sent, [], 'not one page was opened, and nothing was sent');
      assert.deepEqual(tables(), had);
    } finally { writeFileSync(file, '{}'); }
  }
  assert.deepEqual([world('right').orders.get('6').version, world('race').orders.get('9').version], [1, 1]);
});
