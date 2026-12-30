// The quick look, all that needs no browser: addresses, ways out of the code, the place, what is odd, groups, words.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { Problem } from '../skills/ux-audit/scripts/lib/base.mjs';
import { isLeaving, moveTo, numbersIn, parentOf, templateOf } from '../skills/quick-look/scripts/lib/address.mjs';
import { groupsOf, tryAgain } from '../skills/quick-look/scripts/lib/again.mjs';
import { oddOf } from '../skills/quick-look/scripts/lib/odd.mjs';
import { readPlace } from '../skills/quick-look/scripts/lib/place.mjs';
import { beside, patient } from '../skills/quick-look/scripts/lib/browser.mjs';
import { listsIn, newQueue, walk } from '../skills/quick-look/scripts/lib/walk.mjs';
import { fillWays, waysInCode } from '../skills/quick-look/scripts/lib/ways.mjs';

const AT = 'http://localhost:21001';

/** A folder with a space and Hebrew in its name, that goes when the test ends. */
function project(t, files) {
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'quick look בדיקה ')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    writeFileSync(path.join(root, name), text);
  }
  return root;
}

test('an address is known by its form: numbers are a hole, words of a question are its names alone', () => {
  for (const [url, form] of [
    ['/', '/'], ['/index.html', '/'], ['/calls/', '/calls'], ['/calls/101', '/calls/*'], ['/calls/101/spends/7', '/calls/*/spends/*'],
    ['/#/', '/'], ['/#', '/'], ['/shop#/', '/shop'], ['/#calls', '/#calls'], ['/#call/101', '/#call/*'], ['/#/event/7?tab=menu', '/#/event/*?tab'],
    ['/list?status=open&page=2', '/list?page&status'],
    ['/o/3f2504e0-4f89-11d3-9a0c-0305e82c3301', '/o/*'], ['/i/INV-1042', '/i/*'], ['/day/2026-12-30', '/day/*'],
    ['/p/blue-shirt', '/p/blue-shirt'], ['/docs/v2', '/docs/v2'], ['/%D7%A1%D7%9C', '/סל'],
    ['/#/a/1204-4ab23c6a', '/#/a/*'], ['/a/edf98171', '/a/*'], ['/p/chair-oak2024', '/p/chair-oak2024'],
  ]) assert.equal(templateOf(AT + url), form, url);
  assert.deepEqual(numbersIn(`${AT}/calls/101/spends/7`), ['101', '7']);
  assert.equal(parentOf('/p/blue-shirt'), '/p/');
  assert.equal(parentOf('/#call/*'), '/#call/');
  assert.equal(parentOf('/about'), '/');
});

test('the same screen in another copy of the product', () => {
  assert.equal(moveTo(`${AT}/a/b?c=1#/d`, `${AT}/`, 'http://127.0.0.1:21002/'), 'http://127.0.0.1:21002/a/b?c=1#/d');
  assert.equal(moveTo('https://cdn.example.com/x', `${AT}/`, 'http://127.0.0.1:21002/'), 'https://cdn.example.com/x');
});

test('what signs out, erases, acts or is a file is not followed; a page for something new is', () => {
  for (const [href, words] of [['/logout', ''], ['/account/sign-out', ''], ['/x', 'יציאה'], ['/x', 'Log out'], ['/calls/7/delete', ''], ['/list?action=delete&id=4', ''], ['/shop/?add-to-cart=12', ''], ['/orders/5/approve', ''], ['/files/price.pdf', ''], ['/export.csv', '']]) {
    assert.ok(isLeaving(AT + href, words), `${href} ${words}`);
  }
  for (const [href, words] of [['/orders/new', 'New'], ['/orders/5/edit', 'Edit'], ['/products/add', 'Add a product'], ['/deleted', 'Deleted calls'], ['/exits', 'תחנת יציאה מהכביש המהיר צפון'], ['/#/cart', 'Cart (2)']]) {
    assert.ok(!isLeaving(AT + href, words), `${href} ${words}`);
  }
});

test('the ways that stand in the code, with a hole where the code puts a number', (t) => {
  const root = project(t, {
    'public/app.js': `row.onclick = () => (location.hash = '#call/' + row.dataset.id); location.hash = \`#/event/\${id}\`; const menu = [['#/money', 'Money']];
      document.querySelector('#list'); const color = '#fff'; top.innerHTML = '<a href="#spends">Spends</a><a href="#">Out</a><svg><use href="#icon"/></svg>'`,
    'public/index.html': '<script src="app.js"></script>', 'public/admin.html': '<p>Office</p>',
    'package.json': '{"name":"x"}',
  });
  const ways = waysInCode(root).map((w) => w.way).sort();
  for (const way of ['#call/*', '#/event/*', '#/money', '#spends', '/admin.html']) assert.ok(ways.includes(way), `${way} is missing of ${ways}`);
  for (const way of ways) assert.doesNotMatch(way, /fff|list|icon|^#$/);
});

test('the pages of a framework, by the place of their files', (t) => {
  const root = project(t, { 'app/page.tsx': '', 'app/orders/[id]/page.tsx': '', 'app/orders/page.tsx': '', 'app/api/orders/route.ts': '', 'package.json': '{"dependencies":{"next":"15.0.0"}}' });
  assert.deepEqual(waysInCode(root).map((w) => w.way).sort(), ['/', '/orders', '/orders/*']);
});

test('a hole is filled from the lists that the role was given, by their names first', () => {
  const answers = [{ path: '/api/calls', ids: ['101', '104', '107', '110', '112'] }, { path: '/api/users', ids: ['dana', 'omer'] }];
  assert.deepEqual(fillWays('#call/*', answers, AT + '/'), [`${AT}/#call/101`, `${AT}/#call/107`, `${AT}/#call/112`]);
  assert.deepEqual(fillWays('/categories/*', [{ path: '/api/data', key: 'categories', ids: ['7'] }, ...answers], AT + '/'), [`${AT}/categories/7`]);
  assert.deepEqual(fillWays('/admin.html', answers, AT + '/'), [`${AT}/admin.html`]);
  assert.deepEqual(fillWays('#pay/*', [], AT + '/'), []);
  assert.equal(fillWays('#thing/*', answers, AT + '/').length, 0, 'no list of that name: nothing is guessed');
});

/** A place.json beside what it names. */
function place(t, said, files = {}) {
  const root = project(t, { 'desk.json': '{"cookies":[],"origins":[]}', ...files, 'place.json': JSON.stringify(said) });
  return path.join(root, 'place.json');
}

test('the place: who comes in and how, always nobody too, and every copy with a way in', (t) => {
  const p = readPlace(place(t, { address: `${AT}/`, again: ['http://127.0.0.1:21002/', 'http://127.0.0.1:21003/'], roles: { desk: 'desk.json', tech: { in: [{ press: 'עומר' }] } } }));
  assert.deepEqual(p.roles.map((r) => r.name), ['desk', 'tech', 'nobody']);
  assert.equal(p.roles[0].states.length, 3, 'one state for all the copies');
  assert.ok(path.isAbsolute(p.roles[0].states[0]));
  assert.deepEqual(p.origins, [AT, 'http://127.0.0.1:21002', 'http://127.0.0.1:21003']);
  assert.equal(p.trial, true);
  assert.deepEqual(p.languages, [{ name: '', in: [] }]);
});

test('the place: outside this computer is only looked at, until somebody said by what it is for trying', (t) => {
  assert.equal(readPlace(place(t, { address: 'https://shop.example.com/' })).trial, false);
  assert.equal(readPlace(place(t, { address: 'https://staging.example.com/', trial: 'The README calls it the place for trying' })).trial, true);
  assert.equal(readPlace(place(t, { address: `${AT}/`, real: 'It works on the data of the customers' })).trial, false);
});

test('the place: a role says of which business it is, where a system holds many', (t) => {
  const { roles } = readPlace(place(t, { address: `${AT}/`, roles: { owner: { in: [{ press: 'x' }], business: 'first' }, other: { in: [{ press: 'y' }], business: 'second' }, admin: { in: [{ press: 'z' }] } } }));
  assert.deepEqual(roles.map((r) => r.business), ['first', 'second', undefined, undefined]);
});

test('the place: what is missing is said in words', (t) => {
  for (const [said, why] of [
    [{ address: `${AT}/`, roles: { desk: { in: [{ press: 'x' }], business: 7 } } }, /desk.*business/s],
    [{}, /address/], [{ address: 'desk' }, /address/], [{ address: `${AT}/`, roles: { desk: 'none.json' } }, /desk.*none\.json/s],
    [{ address: `${AT}/`, roles: { desk: {} } }, /desk.*how/s], [{ address: `${AT}/`, roles: { desk: { in: [{ jump: 'x' }] } } }, /jump/],
    [{ address: `${AT}/`, again: ['http://127.0.0.1:21002/'], roles: { desk: { states: ['desk.json'] } } }, /desk.*2/s],
    [{ address: `${AT}/`, again: [`${AT}/`] }, /again/], [{ address: `${AT}/`, project: 'nowhere' }, /nowhere/], [{ address: `${AT}/`, rolls: {} }, /rolls/],
  ]) assert.throws(() => readPlace(place(t, said)), (e) => e instanceof Problem && why.test(e.message), JSON.stringify(said));
});

/** One visit, as the browser tells it, with what the test changes in it. */
const visit = (more = {}) => ({ role: 'desk', device: 'phone', language: '', url: `${AT}/#calls`, at: `${AT}/#calls`, source: 'link', status: 200, rested: true, title: 'Calls', shape: 'a', links: [], opens: [], odd: [], errors: [], console: [], outside: [], dialogs: [], held: [], calls: [], ...more });
const call = (status, url = '/api/calls/7', more = {}) => ({ method: 'GET', url: AT + url, status, type: 'fetch', ...more });
const kinds = (more) => oddOf(visit(more)).filter((o) => !o.unsure).map((o) => o.what);

test('a call that failed: a server that fell always, the rest only on a screen that the role is led to', () => {
  assert.deepEqual(kinds({ calls: [call(500), call(200)] }), ['server: GET /api/calls/* 500']);
  assert.deepEqual(kinds({ calls: [call(500)], source: 'other' }), ['server: GET /api/calls/* 500']);
  assert.deepEqual(kinds({ calls: [call(404), call(404, '/api/calls/8')] }), ['failed: GET /api/calls/* 404']);
  assert.deepEqual(kinds({ calls: [call(404)], source: 'other' }), []);
  assert.deepEqual(kinds({ calls: [call(404)], source: 'number' }), [], 'the number was our guess');
  assert.deepEqual(kinds({ calls: [call(404, '/favicon.ico', { type: 'other' }), call(404, '/app.js.map')] }), []);
  assert.deepEqual(kinds({ calls: [call(429)] }), [], 'our own pace');
});

test('a refusal is a fault only for a role that the product itself leads there', () => {
  assert.deepEqual(kinds({ calls: [call(403)] }), ['refused: GET /api/calls/* 403']);
  assert.deepEqual(kinds({ calls: [call(401)], role: 'nobody' }), []);
  assert.deepEqual(kinds({ calls: [call(403)], source: 'code', errors: ['x is null'] }), [], 'nobody led them here, and what the page says then is no fault');
});

test('a way that leads nowhere is told of a link, and not of an address that was read in the code', () => {
  assert.deepEqual(kinds({ status: 404, calls: [call(404, '/#calls', { type: 'document' })] }), ['deadlink: /#calls 404']);
  assert.deepEqual(kinds({ status: 404, source: 'code', calls: [call(404, '/x', { type: 'document' })] }), []);
  assert.deepEqual(kinds({ status: 404, role: 'nobody' }), ['deadlink: /#calls 404']);
});

test('an error of the page is one fault whatever its numbers, and is not sure when the check itself held something', () => {
  assert.deepEqual(kinds({ errors: ['Row 17 of 40 is gone', 'Row 18 of 40 is gone'] }), ['error: Row N of N is gone']);
  assert.deepEqual(kinds({ errors: ['ResizeObserver loop completed with undelivered notifications.'] }), []);
  for (const more of [{ held: ['POST /api/seen'] }, { outside: [{ type: 'script', origin: 'https://cdn.example.com' }] }]) {
    const [one] = oddOf(visit({ errors: ['x is not defined'], ...more }));
    assert.ok(one.unsure, JSON.stringify(more));
  }
  assert.deepEqual(kinds({ errors: ['x is not defined'], outside: [{ type: 'image', origin: 'https://cdn.example.com' }] }), ['error: x is not defined']);
});

test('what is seen on the screen is told where the role is led, and not when the look of the page came from outside and was held', () => {
  const odd = [{ kind: 'faint', what: 'faint: 1 on 2', words: 'a' }];
  assert.deepEqual(kinds({ odd }), ['faint: 1 on 2']);
  assert.deepEqual(kinds({ odd, source: 'other' }), []);
  assert.deepEqual(kinds({ odd, outside: [{ type: 'stylesheet', origin: 'https://cdn.example.com' }] }), []);
});

test('one fault on many screens is one group, two that only look alike are two', () => {
  const faint = [{ kind: 'faint', what: 'faint: 1 on 2', words: 'Small print', box: [0, 0, 9, 9], path: 'p' }], value = (words) => [{ kind: 'value', what: 'value: NaN in p', words }];
  const groups = groupsOf([
    visit({ odd: faint }), visit({ odd: faint, device: 'computer' }), visit({ odd: faint, url: `${AT}/#money`, role: 'manager' }),
    visit({ odd: value('Total: NaN') }), visit({ odd: value('Left: NaN'), url: `${AT}/#money` }), visit({ odd: value('Total: NaN 3'), url: `${AT}/#calls` }),
    visit({ calls: [call(500)] }),
  ]);
  assert.deepEqual(groups.map((g) => [g.id, g.what, g.places.length]), [['Q1', 'server: GET /api/calls/* 500', 1], ['Q2', 'value: NaN in p', 1], ['Q3', 'value: NaN in p', 1], ['Q4', 'faint: 1 on 2', 3]]);
  assert.deepEqual(groups[3].places.map((p) => `${p.role} ${p.screen} ${p.device}`), ['desk /#calls phone', 'desk /#calls computer', 'manager /#money phone']);
});

test('the same screen with other data is visited till two look the same; brothers under one path till that is sure', () => {
  const q = newQueue();
  for (let i = 1; i <= 9; i += 1) q.add({ url: `${AT}/calls/${i}`, source: 'link' });
  for (let i = 1; i <= 9; i += 1) q.add({ url: `${AT}/p/spice-${'abcdefghi'[i - 1]}`, source: 'link' });
  q.add({ url: `${AT}/`, source: 'start' }); q.add({ url: `${AT}/`, source: 'link' }); q.add({ url: `${AT}/calls`, source: 'link' });
  const visited = [];
  for (let some = q.next(3); some.length; some = q.next(3)) for (const way of some) { visited.push(new URL(way.url).pathname); q.done(way, /calls\/|p\//.test(way.url) ? 'same' : way.url); }
  assert.deepEqual(visited.filter((v) => /calls\//.test(v)).length, 2);
  assert.deepEqual(visited.filter((v) => /p\//.test(v)).length, 4);
  assert.deepEqual(visited.filter((v) => !/calls\/|p\//.test(v)).sort(), ['/', '/calls']);
  assert.equal(q.same(), 12);
  const other = newQueue();
  for (let i = 1; i <= 9; i += 1) other.add({ url: `${AT}/calls/${i}`, source: 'link' });
  let n = 0;
  for (let some = other.next(3); some.length; some = other.next(3)) for (const way of some) other.done(way, `shape ${n += 1}`);
  assert.equal(n, 4, 'other data that looks otherwise each time: four are enough');
});

test('the lists in an answer, with the numbers that lead to a screen', () => {
  const body = JSON.stringify({ orders: [{ id: 5, name: 'a' }, { id: 6, name: 'b' }], total: 2 });
  assert.deepEqual(listsIn({ type: 'json', url: `${AT}/api/data?x=1`, body }), [{ path: '/api/data', key: 'orders', ids: ['5', '6'] }]);
  assert.deepEqual(listsIn({ type: 'json', url: `${AT}/api/calls`, body: '[{"id":101},{"id":104}]' }), [{ path: '/api/calls', key: '', ids: ['101', '104'] }]);
  assert.deepEqual(listsIn({ type: 'json', url: AT, body: 'not json' }), []);
});

/* The browser is stood in for here: what is asked is only how the tries are counted. */
const standIn = ({ shut = [], odd = () => [] }) => {
  const asked = [];
  return { asked, enter: async ({ name, address }) => { asked.push(`enter ${name} ${address}`); if (shut.includes(address)) throw new Error('nothing answers there'); }, stateOf: async () => ({ cookies: [] }), leave: async () => undefined,
    visits: async (name, list) => list.map(({ url, shots }) => { asked.push(`${name} ${url}`); return { status: 200, at: url, odd: odd(name, url), pictures: Object.fromEntries((shots ?? []).map((s) => [s, 'AA=='])) }; }) };
};
const triedPlace = (again) => ({ address: 'http://127.0.0.1:1/', again, trial: true, places: {}, languages: [{ name: '', in: [] }], roles: [{ name: 'desk', in: [{ press: 'Dana' }] }] });
const oddThing = (words) => ({ kind: 'value', what: 'value: NaN in p', words });
const oneGroup = () => groupsOf([{ role: 'desk', device: 'phone', language: '', source: 'link', url: 'http://127.0.0.1:1/calls/1', calls: [], errors: [], console: [], outside: [], held: [], odd: [oddThing('Left: NaN')] }]);

test('a group is told when it came back both times, at the first copy and at the second', async () => {
  const browser = standIn({ odd: () => [oddThing('Left: NaN')] });
  const { told, once, untried, pictures } = await tryAgain({ browser, place: triedPlace(['http://127.0.0.1:2/', 'http://127.0.0.1:3/']), groups: oneGroup() });
  assert.deepEqual([told.length, once.length, untried.length, pictures.size], [1, 0, 0, 1]);
  assert.deepEqual(browser.asked.filter((a) => !a.startsWith('enter')), ['desk-phone-again-0 http://127.0.0.1:2/calls/1', 'desk-phone-again-1 http://127.0.0.1:3/calls/1']);
});

test('what came back once alone is not told', async () => {
  const { told, once, untried } = await tryAgain({ browser: standIn({ odd: (name) => (name.endsWith('0') ? [oddThing('Left: NaN')] : []) }), place: triedPlace(['http://127.0.0.1:2/']), groups: oneGroup() });
  assert.deepEqual([told.length, once.length, untried.length], [0, 1, 0]);
});

test('what could not be tried again is said as such, and not as if it had not come back', async () => {
  const said = [], { told, once, untried, failed } = await tryAgain({ browser: standIn({ shut: ['http://127.0.0.1:2/'] }), place: triedPlace(['http://127.0.0.1:2/']), groups: oneGroup(), say: (line) => said.push(line) });
  assert.deepEqual([told.length, once.length, untried.length, failed], [0, 0, 1, ['desk']]);
  assert.match(said.join('\n'), /desk did not come in at http:\/\/127\.0\.0\.1:2\//);
});

/* A product of a few screens, stood in for: what is asked is how the walk goes on. */
const product = (answer) => {
  const asked = [], said = (url, more = {}) => ({ status: 200, at: url, shape: url, links: [], opens: [], calls: [], errors: [], console: [], outside: [], dialogs: [], held: [], odd: [], ...more });
  return { asked, enter: async () => ({ at: 'http://127.0.0.1:1/' }), stateOf: async () => ({}), leave: async () => undefined, visits: async (name, list) => list.map(({ url }) => { asked.push(`${name} ${new URL(url).pathname}${new URL(url).hash}`); return said(url, answer(name, url)); }) };
};
const linksTo = (...ways) => ways.map((w) => ({ href: `http://127.0.0.1:1${w}`, words: w }));
const onePlace = (roles = []) => ({ address: 'http://127.0.0.1:1/', again: [], trial: true, places: {}, pages: [], languages: [{ name: '', in: [] }], roles: [...roles, { name: 'nobody' }] });

test('a refusal for haste: the one who asks waits, goes on one at a time, and what was refused is asked again', async () => {
  const waits = [];
  let n = 0;
  const seen = await patient(product(() => (++n === 2 ? { status: 429, haste: { wait: 3 } } : {})), { wait: async (ms) => { waits.push(ms); } });
  const came = await seen.visits('desk-phone', linksTo('/a', '/b', '/c').map((l) => ({ url: l.href })));
  assert.deepEqual(came.map((c) => [c.status, new URL(c.at).pathname]), [[200, '/a'], [200, '/b'], [200, '/c']]);
  assert.ok(waits.some((ms) => ms >= 3000), String(waits));
  assert.deepEqual(seen.haste(), { times: 1, stopped: false });
});

test('a place that goes on refusing is left alone, and what was not looked at is said', async () => {
  const seen = await patient(product((name, url) => (url.endsWith(':1/') ? { links: linksTo('/a', '/b') } : { status: 429, haste: { wait: 0 } })), { wait: async () => undefined });
  const { visits, left } = await walk({ browser: seen, place: onePlace(), devices: ['phone'] });
  assert.deepEqual([...new Set(visits.map((v) => new URL(v.url).pathname))], ['/']);
  assert.deepEqual(left.sort(), ['/a', '/b']);
  assert.equal(seen.haste().stopped, true);
});

test('a screen that is only the first one again, under an address that was read in the code, is not counted as a screen of that role', async () => {
  const browser = product((name, url) => (name.startsWith('nobody') ? { shape: 'come in' } : url.includes('money') ? { shape: 'home' } : { shape: url.endsWith(':1/') ? 'home' : url }));
  const { visits } = await walk({ browser, place: onePlace([{ name: 'desk', in: [{ press: 'x' }] }]), ways: [{ way: '#/money' }, { way: '#/calls' }], devices: ['phone'] });
  const of = (role, at) => visits.find((v) => v.role === role && v.url.endsWith(at));
  assert.equal(of('desk', '#/money').landed, '/');
  assert.equal(of('nobody', '#/calls').landed, '/');
  assert.equal(of('desk', '#/calls').landed, undefined);
});

test('somebody who sees nothing that a stranger does not see did perhaps not come in, and that is said', async () => {
  const place = onePlace([{ name: 'desk', in: [{ press: 'x' }] }, { name: 'boss', in: [{ press: 'y' }] }]);
  const { roles } = await walk({ browser: product((name, url) => (name.startsWith('desk') && url.includes('admin') ? { shape: 'orders' } : { shape: `same ${url}` })), place, ways: [{ way: '/admin' }], devices: ['phone'] });
  assert.equal(roles.find((r) => r.name === 'boss').same, true);
  assert.equal(roles.find((r) => r.name === 'desk').same, undefined);
});

test('on the phone of the other maker: one screen of each form that a role came to, and nothing that was only read in the code', async () => {
  const browser = product((name, url) => (name.startsWith('nobody') ? { shape: 'come in' } : url.endsWith(':1/') ? { links: linksTo('/calls/1', '/calls/2', '/about') } : url.includes('secret') ? { status: 404, shape: 'none' } : {}));
  const { visits } = await walk({ browser, place: onePlace([{ name: 'desk', in: [{ press: 'x' }] }]), ways: [{ way: '/secret' }], devices: ['phone'], iphone: true });
  assert.deepEqual(visits.filter((v) => v.device === 'iphone' && v.role === 'desk').map((v) => new URL(v.url).pathname).sort(), ['/', '/about', '/calls/1']);
  assert.ok(browser.asked.some((a) => a.startsWith('desk-iphone ')));
});

test('a role that did not come in after all is refused by right: nothing is told of it', async () => {
  const browser = product((name, url) => ({ shape: 'come in', calls: [{ method: 'GET', url: new URL('/api/me', url).href, status: 401, type: 'fetch' }], links: linksTo('/a') }));
  const { visits, roles } = await walk({ browser, place: { ...onePlace([{ name: 'desk', in: [{ press: 'x' }] }]), languages: [{ name: 'he', in: [] }, { name: 'en', in: [] }] }, devices: ['phone'] });
  assert.equal(roles.find((r) => r.name === 'desk').same, true);
  assert.ok(visits.some((v) => v.role === 'desk' && v.language === 'en'), 'also in the second language');
  assert.deepEqual(visits.flatMap(oddOf), []);
});

test('what stands on a screen that a role came to by its address alone does not lead it anywhere: a refusal behind it is right, a dead link is dead all the same', async () => {
  const no = (url, status) => ({ status, shape: `no ${status}`, calls: [{ method: 'GET', url, status, type: 'document' }] }), menu = [{ path: '#menu', words: 'Menu', of: 'button.menu' }];
  const browser = product((name, url) => {
    const at = new URL(url).pathname;
    if (name.startsWith('nobody')) return { shape: 'come in' };
    if (at === '/wages') return { ...no(url, 403), opens: menu, links: linksTo('/wages/all') };
    if (at === '/hidden') return { opens: menu, links: linksTo('/closed', '/gone') };
    if (at === '/') return { links: linksTo('/shown') };
    return at === '/shown' ? { links: linksTo('/refused') } : no(url, at === '/gone' ? 404 : 403);
  });
  const { visits } = await walk({ browser, place: onePlace([{ name: 'kitchen', in: [{ press: 'x' }] }]), ways: [{ way: '/wages' }, { way: '/hidden' }], devices: ['phone'] });
  assert.deepEqual(visits.filter((v) => v.role === 'kitchen').flatMap(oddOf).map((o) => o.what).sort(), ['deadlink: /gone 404', 'refused: GET /refused 403']);
});

test('two browsers as one: whoever came in on the device of the second is asked there, whatever their name', async () => {
  const one = product(() => ({})), two = product(() => ({})), closed = [];
  const both = beside({ ...one, close: async () => closed.push('one') }, { iphone: { ...two, close: async () => closed.push('two') } });
  for (const [name, device] of [['desk-phone', 'phone'], ['desk-iphone-again-0', 'iphone'], ['shop-iphone-computer', 'computer']]) await both.enter({ name, device, steps: [] });
  await both.visits('desk-phone', [{ url: 'http://127.0.0.1:1/a' }]);
  await both.visits('desk-iphone-again-0', [{ url: 'http://127.0.0.1:1/b' }]);
  await both.visits('shop-iphone-computer', [{ url: 'http://127.0.0.1:1/c' }]);
  await both.close();
  assert.deepEqual([one.asked, two.asked, closed.sort()], [['desk-phone /a', 'shop-iphone-computer /c'], ['desk-iphone-again-0 /b'], ['one', 'two']]);
});
