// What can be used on a page (`controlsHere`), in a real browser on a page of this file: each control once, by words that hold for the next record and the next visit too.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { kit, page } from './hands-kit.mjs';
import { controlsHere, keyOf, shapeOf } from '../skills/ux-audit/scripts/lib/person/controls.mjs';
import { runTool } from '../skills/ux-audit/scripts/lib/person/tool.mjs';

const ORDER = page(`<nav><a href="/orders">Orders</a> <a href="/clients">Clients</a></nav>
<main><h1>Order 1042</h1>
<div class="tabs"><a href="/orders/1042?tab=history">History</a> <a href="/orders/1042">Lines <b>3</b></a></div>
<button id="close">Close order</button> <button disabled>Send</button> <button aria-label="More" aria-haspopup="menu" aria-expanded="false"><svg width="9" height="9"></svg></button>
<div class="menu" style="display:none"><a href="#" class="item">Copy</a><button class="item">Delete order</button></div>
<details><summary>Label</summary><ul><li><a href="/orders/1042?label=paint">paint</a></li><li><a href="/orders/1042?label=wood">wood</a></li><li><a href="/orders/1042?label=glass">glass</a></li></ul></details>
<section><h2>Details</h2><form method="post" action="/orders/1042"><label>Note <textarea name="note"></textarea></label><label>Price <input name="price" value="90"></label><label><input type="checkbox" name="urgent"> Urgent</label><label>State <select name="state"><option>open</option><option>closed</option></select></label><input type="hidden" name="t" value="secret-token"><button>Save</button></form></section>
<table><tbody>${[1, 2, 3, 4].map((n) => `<tr><td><a href="/things/${n}">Plank ${n}</a></td><td><button>Remove</button></td></tr>`).join('')}</tbody></table>
<section><h2>Who</h2><form>${['Teacher', 'Room', 'Weekday'].map((n) => `<label>${n} <select name="${n}"><option>a</option><option>b</option></select></label>`).join('')}</form></section>
<div onclick="1" style="cursor:pointer">Show the map</div><p>Only words</p></main>`);
const rows = (n, row) => Array.from({ length: n }, (_, i) => row(i + 1)).join('');
const PAGES = {
  '/long': `<table><tbody>${rows(1000, (n) => `<tr class="${n % 2 ? 'odd' : 'even'} row"><td><input type="checkbox"></td><td><a href="/orders/${n}">Order of Dana ${n}</a></td><td><span class="x">open ${n}</span></td><td><button class="act">Edit</button> <button>Remove</button></td></tr>`)}</tbody></table>`,
  '/boxes': `<div class="list">${rows(1000, (n) => `<div class="row"><div class="c"><input type="checkbox"></div><div class="c"><a href="/orders/${n}">Order ${n}</a></div><div class="c"><span class="x">open</span></div><div class="c"><button class="act">Edit</button></div></div>`)}</div>`,
  '/names': `<main><div class="tabs"><button class="tab">44 Open</button><button class="tab">1,203 Closed</button><button class="tab">Waiting (3)</button></div><div class="days"><button>7 days</button><button>30 days</button><button>90 days</button></div>
    <section><h2>Tools</h2><button class="compact"><svg width="9" height="9"><use href="#i-trash"></use></svg></button><button class="compact"><i class="fa fa-print" style="display:inline-block;width:9px;height:9px"></i></button><a href="/orders/new" class="icon" style="display:inline-block;width:20px;height:20px"></a></section>
    <ul class="menu"><li><button>Copy</button></li><li><button>Move</button></li><li><button>Erase it</button></li></ul>
    <div>${rows(9, (n) => `<div class="card"><b>x</b> <button>Call ${'Dana Noa Avi Ron Gil Tal Bar Ziv Lior'.split(' ')[n - 1]}</button></div>`)}</div></main>`,
  '/typed': `<main><label>Note <input name="note" value="typed-one"></label><div contenteditable="true" aria-label="Story">typed-two</div><div contenteditable="true">typed-three</div><div role="textbox" tabindex="0">typed-four</div><div role="combobox" tabindex="0" aria-expanded="false">typed-five</div><textarea placeholder="Words">typed-six</textarea><input type="password" name="pass" value="typed-seven"><input type="button" value="Go on"></main>`,
  '/orders/77': `<header><button>Bell</button></header><main><header><h1>Dana Cohen</h1><button>Close it</button></header><div class="card"><h3>Address</h3><button>Edit</button></div><div class="card"><h3>Hours of Dana Cohen</h3><button>Edit</button></div>
    <form method="post" action="/orders/77/pay"><input name="sum" placeholder="Sum"><input name="to" placeholder="To" value="x"><button>Pay</button><a href="/orders/77">Cancel</a></form>
    <a href="/orders/77?status=open&back=1">Only open</a><label id="lab"><input type="checkbox" name="ok"> Agreed</label></main>
    <div class="modal" style="position:fixed;inset:120px 200px;background:#fff"><h2>Edit Dana Cohen</h2><button>Save it</button><footer><button aria-label="Close">x</button></footer></div>`,
};
PAGES['/home'] = `<nav>${['Today', 'Classes', 'People', 'Staff'].map((w) => `<a href="#/${w.toLowerCase()}">${w}</a>`).join(' ')}</nav><main><h1>Thursday</h1><div class="tabs">${['Open', 'Closed', 'Waiting'].map((w) => `<a href="/home?state=${w}">${w}</a>`).join('')}</div><button>Today</button> <button>Closed for good</button> <a href="#/today?q=1&all=1">Thursday off</a>
  <ul>${['Dana', 'Noa Bar', 'Avi'].map((w, i) => `<li><a href="#/people/${i + 1}">${w}</a></li>`).join('')}</ul><button>Call Noa Bar</button></main>`;
PAGES['/week'] = `<main><h1>Week</h1>${['09:00 Oak street 15, Dana, repair', '10:30 Elm street 45, Avi, repair', 'Pine street 3, Noa Bar, yearly check'].map((w) => `<div class="day"><button class="card">${w}</button></div>`).join('')}
  <p><button>Send it to all of them</button> <button>Send it to those who asked</button> <button>Print it for the wall</button></p></main>`;
PAGES['/staff'] = `<main><h1>Staff</h1><section>${['Dana', 'Avi', 'Noa'].map((w) => `<div class="card"><b>${w}</b> <button>Stop work</button></div>`).join('')}<form method="post" action="/staff"><h2>New person</h2><label>Name <input name="n"></label><button>Add</button></form></section><div class="card"><h2>New house</h2><form method="post" action="/houses"><fieldset><legend>Which floors</legend><label><input type="checkbox" name="f"> First</label></fieldset><button>Build</button></form></div></main><dialog open><form method="dialog"><h2>Away for a day</h2><button>Write it</button></form></dialog>`;
PAGES['/people'] = `<header><details class="menu"><summary aria-label="Menu"><span></span></summary><nav><a href="/x">X</a></nav></details> <b>Dana of the desk</b><form action="/search"><input type="search" name="q" aria-label="Find"></form></header><main><h1>People</h1>
  <form method="get"><label>State <select name="state"><option>in</option><option>out</option></select></label><label>Name * <input name="name"></label><button>Narrow</button></form>
  <form><label>Colour <select name="colour"><option>red</option><option>blue</option></select></label><button>Keep</button></form><table><tbody>${rows(5, (n) => `<tr><td>${n}</td></tr>`)}</tbody></table></main>`;
PAGES['/till'] = `<main><h1>Code</h1><div class="pad">${[...'1234567890§¶'].map((s) => `<button>${s}</button>`).join('')}<button class="back">‹</button></div><p><button>Enter it</button></p></main>`;
PAGES['/phone'] = `<main>${[['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['0', '+']].map(([d, l]) => `<button><b style="display:block">${d}</b><small>${l}</small></button>`).join('')}</main>`;
PAGES['/orders/78'] = PAGES['/orders/77'].replace('<div class="modal"', '<div hidden');
const hands = kit((url, q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(PAGES[url.pathname] ? page(PAGES[url.pathname]) : ORDER); });
let found, read;
const name = `controls-${process.pid}`;
const cli = async (...args) => { const { failed, out } = await runTool([`-s=${name}`, ...args], { cwd: hands.base, timeout: 40_000 }); assert.ok(!failed, out); return out; };
before(async () => {
  await hands.start();
  let n = 0;
  /* what stands on this page; `ask` as the hands ask it before a press, and `times` for how long it took */
  read = async (path, ask, times = 1, first = '') => {
    const code = join(hands.base, `code-${n += 1}.js`);
    writeFileSync(code, `async (page) => { await page.goto('${hands.address}${path}'); await page.evaluate(() => { ${first} }); return JSON.stringify(await page.evaluate(([ask, times]) => { let out, best = Infinity; for (let i = 0; i < times; i += 1) { const from = performance.now(); out = (${controlsHere})(ask); best = Math.min(best, performance.now() - from); } return { ...out, took: best }; }, ${JSON.stringify([ask, times])})); }`);
    return JSON.parse(JSON.parse(/### Result\n(.*)\n/.exec(await cli('run-code', `--filename=${code}`))[1]));
  };
  await cli('open', hands.address);
  found = await read('/orders/1042');
});
after(async () => { await cli('close'); await hands.stop(); });
const by = (words) => found.controls.filter((c) => c.words === words);

test('each control once, with its kind, and where it stands', () => {
  assert.deepEqual([by('Close order')[0].kind, by('Send')[0].off, by('More')[0].opens, by('Show the map')[0].kind], ['act', true, true, 'act']);
  assert.deepEqual([by('Orders')[0].kind, by('Orders')[0].place], ['link', 'nav']);
  assert.deepEqual(['Note', 'Price', 'Urgent', 'State'].map((w) => by(w)[0].kind), ['field', 'field', 'tick', 'choice']);
  assert.equal(by('Save')[0].kind, 'send');
  assert.match(by('Save')[0].place, /Details/);
  assert.equal(by('History')[0].kind, 'view');
  assert.ok(!found.controls.some((c) => /Only words|secret-token/.test(JSON.stringify(c))));
});
test('what stands in every row is one control, and so are the choices of a menu', () => {
  assert.deepEqual(by('Remove').map((c) => [c.many, c.kind]), [[4, 'act']]);
  assert.deepEqual(found.controls.filter((c) => c.kind === 'link' && c.many === 4).map((c) => c.words), ['*']);
  const label = found.controls.filter((c) => c.menu === 'Label');
  assert.deepEqual(label.map((c) => [c.words, c.many, c.folded]), [['*', 3, true]]);
});
test('three lists of choices under each other in a form, each with a name of its own, are three controls', () => {
  assert.deepEqual(['Teacher', 'Room', 'Weekday'].map((w) => by(w)[0]?.kind), ['choice', 'choice', 'choice']);
});
test('what is in a closed menu is told, and by what it opens', () => {
  assert.deepEqual([by('Delete order')[0].folded, by('Delete order')[0].menu, by('Copy')[0].kind], [true, 'More', 'act']);
});
test('a number in the words, or in the address, is any number: the key holds for the next record', () => {
  assert.equal(shapeOf('http://x/orders/1042?tab=history&page=2'), '/orders/#?tab');
  assert.equal(shapeOf('http://x/a/b1f0c2d4-1111-4222-8333-944455556666/edit#lines'), '/a/#/edit');
  assert.equal(shapeOf('http://x/app#/orders/7?q=a'), '/app#/orders/#?q');
  const lines = found.controls.find((c) => /^Lines/.test(c.words));
  assert.equal(lines.words, 'Lines');
  assert.equal(keyOf({ kind: 'act', place: 'main', words: 'Pay 90' }), keyOf({ kind: 'act', place: 'main', words: 'Pay 1,200' }));
});

const brief = (list) => list.map((c) => [c.kind, c.words, c.many]);
/* a borrowed computer of the public run took 66 ms on 2 January 2027; a reading that grows with the square of the rows would take seconds */
const QUICK = process.env.CI ? 200 : 60;
test('a thousand rows are read in less than 60 ms, and each control of a row once, the box with no name too', async () => {
  for (const [path, kinds] of [['/long', [['tick', '', 1000], ['link', '*', 1000], ['act', 'Edit', 1000], ['act', 'Remove', 1000]]], ['/boxes', [['tick', '', 1000], ['link', '*', 1000], ['act', 'Edit', 1000]]]]) {
    const { controls, took } = await read(path, undefined, 5);
    assert.deepEqual(brief(controls), kinds, path);
    assert.ok(took < QUICK, `${path}: ${took} ms`);
  }
});
test('a number that counts is no part of a name, before it, after it or in brackets; one that is the name stays', async () => {
  const { controls } = await read('/names'), words = controls.map((c) => c.words);
  assert.deepEqual(words.slice(0, 6), ['Open', 'Closed', 'Waiting', '7 days', '30 days', '90 days']);
  assert.equal(keyOf({ kind: 'act', words: '44 Open' }), keyOf({ kind: 'act', words: 'Open (3)' }));
  assert.equal(keyOf({ kind: 'act', words: 'Open' }), keyOf({ kind: 'act', words: 'Open 12' }));
});
test('a control with no words is told as one with no name, by what its picture is called, and two of them are two', async () => {
  const { controls } = await read('/names'), nameless = controls.filter((c) => c.nameless);
  assert.deepEqual(nameless.map((c) => [c.kind, c.words, c.nameless, c.place]), [['act', '', 'trash', 'section Tools'], ['act', '', 'print', 'section Tools'], ['link', '', 'icon', 'section Tools']]);
  assert.equal(new Set(nameless.map(keyOf)).size, 3);
});
test('buttons that each say another thing are each one, also when each stands in a line of its own; a name in every row is no part of the words', async () => {
  const { controls } = await read('/names');
  assert.deepEqual(['Copy', 'Move', 'Erase it'].map((w) => controls.filter((c) => c.words === w).length), [1, 1, 1]);
  assert.deepEqual(brief(controls.filter((c) => /^Call/.test(c.words))), [['act', 'Call *', 9]]);
});
test('what somebody typed is in no word of it', async () => {
  const said = await read('/typed');
  assert.doesNotMatch(JSON.stringify(said), /typed-/);
  assert.equal(said.controls.length, 8);
  assert.deepEqual(['Note', 'Story', 'Words', 'pass', 'Go on'].map((w) => said.controls.find((c) => c.words === w)?.kind), ['field', 'field', 'field', 'field', 'act']);
});
test('where it stands: a window that is only a box over the page, a part with a heading, and never the name of the record', async () => {
  const said = await read('/orders/77'), place = (w) => said.controls.filter((c) => c.words === w).map((c) => c.place);
  assert.deepEqual([place('Bell'), place('Close it'), place('Edit'), place('Save it'), place('Close')], [['header'], ['main'], ['section Address', 'section Hours of *'], ['window Edit *'], ['window Edit *']]);
  assert.deepEqual(said.windows, ['window Edit *']);
  assert.doesNotMatch(JSON.stringify(said), /Dana Cohen/);
});
test('the control under a point, or the one with the cursor, by the same words as in the list; and which fields of its form are empty', async () => {
  const said = await read('/orders/78'), at = (w) => { const c = said.controls.find((x) => x.words === w); return { x: c.x, y: c.y }; };
  const pay = await read('/orders/78', at('Sum'));
  assert.deepEqual([pay.hit.kind, pay.hit.words], ['field', 'Sum']);
  const label = await read('/orders/78', { x: at('Agreed').x + 30, y: at('Agreed').y + 16 });
  assert.deepEqual([label.hit?.kind, label.hit?.words], ['tick', 'Agreed']);
  assert.equal((await read('/orders/78', { x: 5, y: 895 })).hit, null);
  assert.equal((await read('/orders/77', { x: 640, y: 200 })).hit, null, 'a window lies over it');
  /* far down in a long list, where a row is only counted */
  const list = await read('/long', { focus: true }, 1, 'document.querySelectorAll("a")[700].focus();'), row = list.controls.find((c) => c.kind === 'link');
  assert.equal(keyOf(list.hit), keyOf(row));
});
test('the button that sends says which fields of its form stand empty, and none of what stands in them', async () => {
  const first = await read('/orders/78'), c = first.controls.find((x) => x.words === 'Pay'), code = await read('/orders/78', { x: c.x, y: c.y });
  assert.deepEqual([code.hit.words, code.hit.empty.map((c) => c.words)], ['Pay', ['Sum']]);
});
test('a link that leaves a form is an act, and one that shows the page in another way says what it asks for', async () => {
  const { controls } = await read('/orders/77'), one = (w) => controls.find((c) => c.words === w);
  assert.equal(one('Cancel').kind, 'act');
  assert.deepEqual([one('Only open').kind, one('Only open').asks], ['view', ['back', 'status']]);
});

test('the ways of a menu and the tabs of a list are no names of records, also where one page answers for all addresses', async () => {
  const { controls } = await read('/home');
  assert.deepEqual(controls.filter((c) => c.kind === 'act').map((c) => c.words), ['Today', 'Closed for good', 'Call *']);
  const week = (await read('/week')).controls.map((c) => [c.words, c.many]);
  assert.deepEqual(week, [['*', 3], ['Send it to all of them', undefined], ['Send it to those who asked', undefined], ['Print it for the wall', undefined]], 'the cards of a day are one, and three long buttons are three');
  const staff = (await read('/staff')).controls;
  assert.deepEqual(staff.map((c) => [c.words, c.place]), [['Stop work', 'section'], ['Name', 'form New person'], ['Add', 'form New person'], ['First', 'fieldset Which floors'], ['Build', 'form New house'], ['Write it', 'window Away for a day']], 'the heading of one part names no other');
  /* what was looked for stands in the address with its signs written as numbers, and the page is no record for it */
  const found = await read('/home#/today?q=%D7%A2%277');
  assert.ok(found.controls.some((c) => c.words === 'Thursday off'));
});

test('what narrows the list of this page is told, and not the search that leads to another page, nor a form that only keeps something', async () => {
  const { controls } = await read('/people');
  assert.deepEqual(controls.filter((c) => c.filter).map((c) => c.filter), ['state', 'name']);
  assert.ok(controls.some((c) => c.words === 'Name'), 'the star of a field that must be filled is no part of its name');
  assert.deepEqual(controls.filter((c) => c.opens).map((c) => [c.words, c.menu]), [['Menu', undefined]], 'a menu is not inside itself');
});

/* a sign that somebody pressed there may be of a code: which signs a pad has is nobody's business, and that nobody pressed its "7" is no news */
test('a pad of keys is one control, whatever signs it bears, and none of them is told', async () => {
  const { controls } = await read('/till');
  const keys = controls.filter((c) => c.words === '*');
  assert.equal(keys.length, 1, JSON.stringify(controls.map((c) => c.words)));
  assert.ok(keys[0].many >= 12, String(keys[0].many));
  assert.ok(controls.some((c) => c.words === '‹') && controls.some((c) => c.words === 'Enter it'));
  assert.ok(!/[§¶]/.test(JSON.stringify(controls)));
  assert.deepEqual((await read('/phone')).controls.map((c) => [c.words, c.many]), [['*', 7]]);
});
