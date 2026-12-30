// What a product draws for a way that is not there, and what is told by it. The browser is stood in for: what is asked is which ways are asked for, and what follows.
import assert from 'node:assert/strict';
import test from 'node:test';
import { groupsOf, tryAgain } from '../skills/quick-look/scripts/lib/again.mjs';
import { screensOf } from '../skills/quick-look/scripts/lib/look.mjs';
import { unknownOf } from '../skills/quick-look/scripts/lib/nowhere.mjs';
import { oddOf } from '../skills/quick-look/scripts/lib/odd.mjs';
import { walk } from '../skills/quick-look/scripts/lib/walk.mjs';

const IN = 'http://127.0.0.1:1';
const linksTo = (...ways) => ways.map((w) => ({ href: `${IN}${w}`, words: `to ${w}`, path: `a[${w}]` }));
const placeWith = (more = {}) => ({ address: `${IN}/`, again: [], trial: true, places: {}, pages: [], languages: [{ name: '', in: [] }], roles: [{ name: 'desk', in: [{ press: 'x' }] }, { name: 'nobody' }], ...more });
/** A product of a few screens. `draws` says for a way what it looks like: a word, or what more is seen of it. */
const product = (draws) => {
  const asked = [];
  return { asked, enter: async () => ({ at: `${IN}/` }), stateOf: async () => ({}), leave: async () => undefined, visits: async (name, list) => list.map((order) => {
    const at = order.link?.href ?? order.url, way = new URL(at).pathname + new URL(at).hash, role = name.split('-')[0];
    asked.push(`${name} ${order.link ? 'press ' : ''}${way}`);
    const said = draws(way, role, order), more = typeof said === 'string' ? { shape: `form of ${said}`, said, bare: said } : said;
    return { status: 200, at, rested: true, links: [], opens: [], calls: [], errors: [], console: [], outside: [], dialogs: [], held: [], odd: [], ...more, ...(order.shots ? { pictures: {} } : {}) };
  }) };
};
const known = (pages, other) => (way, role, order) => pages[way] ?? (typeof other === 'function' ? other(way, role, order) : other);
const deskOf = async (browser, more = {}) => { const { visits } = await walk({ browser, place: placeWith(more), devices: ['phone'], ways: more.ways ?? [] }); return visits; };
const told = (visits, role = 'desk') => visits.filter((v) => v.role === role).flatMap(oddOf).map((o) => o.what).sort();

test('the way that surely does not exist has the form of the ways of the product', () => {
  for (const [url, form, ask] of [
    ['/#/calls/7?x=1', '/#/', '/#/no-such-page-zz'], ['/#calls', '/#', '/#no-such-page-zz'], ['/app.html#!/calls', '/app.html#!/', '/app.html#!/no-such-page-zz'], ['/calls/7', '/', '/no-such-page-zz'],
  ]) { const said = unknownOf(IN + url, `${IN}/`); assert.deepEqual([said.form, said.ask], [form, IN + ask], url); }
  assert.equal(unknownOf(`${IN}/shop/calls`, `${IN}/shop/`).ask, `${IN}/shop/no-such-page-zz`);
});

test('it is asked for once by each role on each device, and a way that was only read in the code and is not there is no fault and no screen', async () => {
  const browser = product(known({ '/': { shape: 'home', said: 'home', bare: 'home', links: linksTo('/#/calls', '/#/old') }, '/#/calls': 'calls' }, 'none'));
  const visits = await deskOf(browser, { ways: [{ way: '#/class' }, { way: '#/receipt' }] });
  assert.equal(browser.asked.filter((a) => /no-such-page/.test(a)).length, 2, browser.asked.join('\n'));
  assert.deepEqual(told(visits), ['deadlink: /#/old draws "not found"']);
  assert.deepEqual(screensOf(visits).map((s) => s.screen), ['/', '/#/calls']);
  const [group] = groupsOf(visits.filter((v) => v.role === 'desk'));
  assert.deepEqual([group.words, group.from.screen], ['to /#/old', '/']);
});

test('a way that was read in the code first and met as a link afterwards is told by the link', async () => {
  const visits = await deskOf(product(known({ '/': { shape: 'home', said: 'home', bare: 'home', links: linksTo('/#/calls') }, '/#/calls': { shape: 'calls', said: 'calls', bare: 'calls', links: linksTo('/#/calls/old') } }, 'none')), { ways: [{ way: '#/calls/old' }] });
  assert.deepEqual(told(visits), ['deadlink: /#/calls/old draws "not found"']);
  assert.equal(groupsOf(visits.filter((v) => v.role === 'desk'))[0].from.screen, '/#/calls');
});

test('nothing is said when what it does not know becomes the first page, the sign-in, or the page itself with other words; nor where the page never came to rest', async () => {
  const home = { shape: 'home', said: 'home', bare: 'home', links: linksTo('/#/old', '/#part') };
  for (const [name, other] of Object.entries({
    first: { ...home }, 'sign-in': { shape: 'in', said: 'in', bare: 'in', asks: true }, moved: (way) => ({ shape: 'x', said: 'x', bare: 'x', at: `${IN}/#/calls` }), refused: { status: 404, shape: 'x', said: 'x', bare: 'x' }, restless: { shape: 'x', said: 'x', bare: 'x', rested: false },
  })) assert.deepEqual(told(await deskOf(product(known({ '/': home }, other)))).filter((t) => /draws/.test(t)), [], name);
  let n = 0;
  assert.deepEqual(told(await deskOf(product((way) => ({ ...home, said: `quote ${n += 1}`, bare: `quote ${n}`, links: way === '/' ? linksTo('/#part') : [] })))), [], 'a page of parts, whose words change each time');
});

test('a page that changed since it was looked at, by a message that came, is looked at again before it proves anything', async () => {
  let came = false;
  const browser = product((way, role) => {
    if (role === 'desk' && way === '/#new') came = true;
    const now = role === 'desk' && came ? 'home with a message' : 'home';
    return { shape: now, said: now, bare: now, links: way === '/' ? linksTo('/#new') : [] };
  });
  const visits = await deskOf(browser);
  assert.ok(browser.asked.some((a) => /desk.*no-such-page/.test(a)));
  assert.deepEqual([told(visits), visits.filter((v) => v.none).length], [[], 0]);
});

test('a product that sends what it does not know to a page of its own that says so: told as well', async () => {
  const visits = await deskOf(product(known({ '/': { shape: 'home', said: 'home', bare: 'home', links: linksTo('/old', '/calls') }, '/calls': 'calls' }, { shape: 'x', said: 'x', bare: 'x', at: `${IN}/404` })));
  assert.deepEqual(told(visits), ['deadlink: /old draws "not found"']);
});

test('tried again it is pressed where it stands: told when the press comes to the same, and not when the page does something else', async () => {
  const pages = { '/': { shape: 'home', said: 'home', bare: 'home', links: linksTo('/#/old') } }, groups = async () => groupsOf((await deskOf(product(known(pages, 'none')))).filter((v) => v.role === 'desk'));
  const again = async (other) => { const browser = product(known(pages, other)); return { browser, ...await tryAgain({ browser, place: placeWith(), groups: await groups() }) }; };
  const there = await again('none');
  assert.deepEqual([there.told.length, there.once.length, there.untried.length], [1, 0, 0]);
  assert.equal(there.browser.asked.filter((a) => /press \/#\/old/.test(a)).length, 2);
  const handled = await again((way, role, order) => (order.link ? 'a window' : 'none'));
  assert.deepEqual([handled.told.length, handled.once.length], [0, 1]);
  const gone = await again((way, role, order) => (order.link ? { status: 0, unled: true, shape: 'form of none', said: 'none', bare: 'none' } : 'none'));
  assert.deepEqual([gone.told.length, gone.untried.length], [0, 1], 'the link was not there to press');
});

test('a link that opens by pressing alone, and whose address the server does not know, is no dead link', async () => {
  const home = { shape: 'home', said: 'home', bare: 'home', links: linksTo('/deep') }, draws = (way, role, order) => (way === '/' ? home : way === '/deep' && order.link ? 'deep' : { status: 404, shape: 'x', said: 'x', bare: 'x' });
  const groups = groupsOf((await deskOf(product(draws))).filter((v) => v.role === 'desk'));
  assert.deepEqual(groups.map((g) => g.what), ['deadlink: /deep 404']);
  assert.equal((await tryAgain({ browser: product(draws), place: placeWith(), groups })).told.length, 0);
});

test('in a place that real people use no link is pressed, and a bare "#name", which a page may handle by itself, is not told', async () => {
  const pages = { '/': { shape: 'home', said: 'home', bare: 'home', links: linksTo('/#/old', '/#panel') } }, place = placeWith({ trial: false, roles: [{ name: 'nobody' }] });
  const { visits } = await walk({ browser: product(known(pages, 'none')), place, devices: ['phone'] });
  assert.deepEqual(told(visits, 'nobody'), ['deadlink: /#/old draws "not found"']);
  const browser = product(known(pages, 'none')), { told: all } = await tryAgain({ browser, place, groups: groupsOf(visits) });
  assert.deepEqual([all.length, browser.asked.filter((a) => /press/.test(a)).length], [1, 0]);
});
