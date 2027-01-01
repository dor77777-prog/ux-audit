// What stood on a page and what was done with it, kept by the hands themselves (lib/person/acts.mjs), in a real browser on the pages of this file.
import nodeTest, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { kit, page } from './hands-kit.mjs';
import { LOOK, stage } from './ways-product.mjs';

const [part, parts] = (process.env.UX_TEST_PART ?? '1/1').split('/').map(Number);
let count = 0;
const test = (...args) => { count += 1; if (count % parts === part % parts) nodeTest(...args); };

const ORDER = `<main><h1>Dana Cohen</h1>
<button id="close" onclick="this.nextSibling.data = confirm('Close it?') ? ' closed' : ' stays'">Close order</button> <button onclick="document.title='x'">Pin</button>
<section><h2>Details</h2><form method="post" action="/orders/1042"><label>Note <input name="note"></label> <label>Price <input name="price" type="number"></label> <label><input type="checkbox" name="urgent"> Urgent</label>
<label>State <select name="state"><option>open</option><option>closed</option><option>on hold</option></select></label> <button>Save</button></form></section>
<button onclick="document.querySelector('dialog').showModal()">Rename</button>
<dialog><h2>Rename Dana Cohen</h2><form method="dialog"><input aria-label="New name"><button value="ok">Rename it</button><button value="no">Cancel</button></form></dialog></main>`;
const LIST = (q) => `<main><div class="tabs"><a href="/orders?state=open${q.label ? `&label=${q.label}` : ''}">Open</a> <a href="/orders?state=closed">Closed</a></div>
<details><summary>Label</summary><a href="/orders?label=paint${q.state ? `&state=${q.state}` : ''}">paint</a> <a href="/orders?label=wood">wood</a></details>
<table><tbody>${[1041, 1042, 1043].map((n) => `<tr><td><a href="/orders/${n}">Order ${n}</a></td><td>x</td></tr>`).join('')}</tbody></table></main>`;
const DOOR = '<main><form onsubmit="return false"><label>Code <input type="password" name="code" oninput="document.querySelector(\'button\').textContent = \'Go in with \' + this.value"></label><button>Go in</button></form></main>';
process.env.UX_TEST_CODE = 'Sample-secret-8812';
const hands = kit((url, q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(page(url.pathname === '/door' ? DOOR : url.pathname === '/orders' ? LIST(Object.fromEntries(url.searchParams)) : ORDER)); });
before(() => hands.start());
after(() => hands.stop());
const book = (member) => { const file = join(hands.run, 'acts', `${member}.json`); return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null; };
const at = (member, screen, words, kind) => Object.values(book(member)?.screens[screen]?.controls ?? {}).find((c) => c.words === words && (!kind || c.kind === kind));

test('a look keeps what stands there; a press, a typed value of each kind and a choice are kept with the control, and nothing that was typed', async () => {
  await hands.enter('anna', '/orders/1042', 'computer');
  assert.deepEqual([at('anna', '/orders/#', 'Close order')?.kind, at('anna', '/orders/#', 'Pin')?.used], ['act', undefined]);
  await hands.ok('press', 'anna', 'Pin');
  await hands.ok('press', 'anna', 'Pin', '--twice');
  assert.deepEqual(at('anna', '/orders/#', 'Pin').used, { mouse: 2, twice: 1 });
  const point = (words) => { const c = at('anna', '/orders/#', words); assert.ok(c, words); return c; };
  await hands.ok('press', 'anna', 'Note');
  assert.equal(point('Note').used, undefined, 'the press into a field is the way to it');
  await hands.ok('type', 'anna', 'quite a plain word');
  await hands.ok('type', 'anna', '   ', '--over');
  await hands.ok('key', 'anna', 'Tab');
  await hands.ok('type', 'anna', '-7');
  assert.deepEqual([point('Note').used, point('Price').used], [{ value: 1, odd: 1 }, { odd: 1 }]);
  await hands.ok('key', 'anna', 'Tab');
  await hands.ok('key', 'anna', 'Space');
  assert.deepEqual(point('Urgent').used, { key: 1 });
  await hands.ok('key', 'anna', 'Tab');
  await hands.ok('choose', 'anna', 'on hold');
  assert.deepEqual([point('State').used, point('State').took, point('State').choices], [{ mouse: 1 }, ['open', 'on hold'], ['open', 'closed', 'on hold']]);
  assert.doesNotMatch(readFileSync(join(hands.run, 'acts', 'anna.json'), 'utf8'), /quite a plain|Dana Cohen/);
});

test('Enter in a field presses the button that sends it, and what stood empty then got nothing', async () => {
  await hands.enter('noa', '/orders/1042', 'computer');
  await hands.ok('press', 'noa', 'Note');
  await hands.ok('type', 'noa', 'words');
  await hands.ok('key', 'noa', 'Enter');
  assert.deepEqual(['Save', 'Price', 'Note'].map((w) => at('noa', '/orders/#', w).used), [{ key: 1 }, { nothing: 1 }, { value: 1 }]);
});

test('a question of the system: yes and no are kept with the button that asked, also when the window took the answer of the press', async () => {
  await hands.enter('avi', '/orders/1042', 'computer');
  for (const way of ['cancel', 'ok']) { await hands.ok('press', 'avi', 'Close order'); await hands.ok('answer', 'avi', way); }
  assert.deepEqual(at('avi', '/orders/#', 'Close order').used, { mouse: 2, asked: 2, cancelled: 1, agreed: 1 });
});

test('a window that opens is kept, and how it was left: by its cancel, by Escape, or by what it is for', async () => {
  await hands.enter('gil', '/orders/1042', 'computer');
  const window = () => Object.values(book('gil').screens['/orders/#'].controls).find((c) => c.kind === 'window');
  await hands.ok('press', 'gil', 'Rename');
  assert.deepEqual([window()?.place, window()?.used], ['window Rename *', undefined]);
  await hands.ok('press', 'gil', 'Cancel');
  assert.deepEqual(window().used, { cancelled: 1 });
  await hands.ok('press', 'gil', 'Rename');
  await hands.ok('key', 'gil', 'Escape');
  await hands.ok('press', 'gil', 'Rename');
  await hands.ok('press', 'gil', 'Rename it');
  assert.deepEqual(window().used, { cancelled: 1, escape: 1, done: 1 });
});

test('two filters of a list are on together when the one is used after the other, also out of a menu that was opened', async () => {
  await hands.enter('tal', '/orders', 'computer');
  await hands.ok('press', 'tal', 'Open');
  assert.equal(book('tal').screens['/orders'].pairs, undefined);
  await hands.ok('press', 'tal', 'Label');
  await hands.ok('press', 'tal', 'paint');
  assert.deepEqual(book('tal').screens['/orders'].pairs, ['label + state']);
  assert.deepEqual(at('tal', '/orders', 'Label').used, { mouse: 1 });
});

test('what roam and trace open is seen too', async () => {
  await hands.enter('ziv', '/orders', 'computer');
  await hands.ok('roam', 'ziv', '--most', '4', '--sizes', 'computer');
  assert.deepEqual([at('ziv', '/orders/#', 'Close order')?.kind, at('ziv', '/orders/#', 'Close order')?.used], ['act', undefined]);
  await hands.enter('bar', '/orders', 'computer');
  await hands.ok('trace', 'bar', 'Order 1042', '--on', '/orders, /orders/1042');
  assert.equal(at('bar', '/orders/#', 'Pin')?.kind, 'act');
});

test('a secret that the page shows back is in no file', async () => {
  await hands.enter('ron', '/door', 'computer');
  await hands.ok('press', 'ron', 'Code');
  await hands.ok('fill-secret', 'ron', '--from-env', 'UX_TEST_CODE');
  await hands.ok('look', 'ron');
  const file = readFileSync(join(hands.run, 'acts', 'ron.json'), 'utf8');
  assert.doesNotMatch(file, /8812/);
  assert.deepEqual(at('ron', '/door', 'Code').used, { value: 1 });
});

test('in a place that is real the choices of a list are not kept: they may be the names of people', async () => {
  const it = await stage();
  try {
    it.pages.set('/desk', () => page('<main><button onclick="this.textContent=\'Folded\'">Fold</button><label>Customer <select name="who"><option>Sample One</option><option>Sample Two</option></select></label></main>'));
    const run = it.runOf('kept', { A: LOOK });
    await it.enter('la', run, '/desk');
    await it.press('la', 'Fold');
    const file = readFileSync(join(run, 'acts', 'la.json'), 'utf8'), own = Object.values(JSON.parse(file).screens['/desk'].controls);
    assert.deepEqual(own.filter((c) => c.words !== 'Folded').map((c) => [c.words, c.used]), [['Fold', { mouse: 1 }], ['Customer', undefined]]);
    assert.doesNotMatch(file, /Sample/);
  } finally { await it.person('close', '--all'); await it.done(); }
});
