// What one role got, asked again as another and as nobody: each leak has a twin that looks like it and is none. No browser here: what the walk brings is written by hand.
import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, test } from 'node:test';
import { cookiesFor, joined, leaksAgain, leaksOf } from '../skills/quick-look/scripts/lib/others.mjs';

const CALLS = [1, 2, 3, 4, 5].map((id) => ({ id, tenant: `Tenant of flat ${id}`, phone: `050-000010${id}`, tech: id < 3 ? 'omer' : 'lior' }));
const asked = [], servers = [];
const product = ({ mended = false } = {}) => http.createServer((q, r) => {
  const at = q.url.split('?')[0], who = /who=(\w+)/.exec(q.headers.cookie ?? '')?.[1], id = Number(at.split('/').at(-1));
  asked.push(`${who ?? 'nobody'} ${q.method} ${at}`);
  const json = (code, value) => { r.writeHead(code, { 'content-type': 'application/json' }); r.end(JSON.stringify(value)); };
  if (at === '/api/settings') return json(200, { colour: 'olive green', currency: 'shekel', hello: 'Welcome to the desk' });
  if (at === '/api/contact') return json(200, { phone: '050-0000999', email: 'desk@example.com' });
  if (at === '/api/people') return json(200, [{ id: 1, name: 'Dana of the desk', email: 'dana@example.com' }]);
  if (at === '/api/news') return json(200, { title: 'Closed on the holiday', day: '2026-12-30', at: '1767052800000' });
  if (/^\/api\/(link|slips|tags)\//.test(at)) return json(200, CALLS[0]);
  if (!who) return json(401, { error: 'come in first' });
  if (at.startsWith('/api/files/')) return json(200, CALLS[1]);
  const mine = (c) => who === 'dana' || c.tech === who;
  if (at === '/api/me') return json(200, { name: who, phone: `050-00003${who.length}0`, note: `Page of ${who}` });
  if (at === '/api/calls') return json(200, CALLS.filter(mine));
  if (at.startsWith('/api/calls/')) return mended && !mine(CALLS[id - 1]) ? json(403, {}) : json(200, CALLS[id - 1]);
  if (at.startsWith('/api/orders/')) return mine(CALLS[id - 1]) ? json(200, CALLS[id - 1]) : json(403, { error: 'not yours' });
  if (at === '/api/orders') return json(200, CALLS.filter(mine));
  if (at === '/api/salaries') return json(200, { rows: [{ worker: 'Omer the technician', monthly: 11250 }, { worker: 'Lior the technician', monthly: 11900 }] });
  if (at === '/api/takings') return json(200, { received: 18450 });
  if (at === '/api/work') return json(200, { hours: 42 });
  if (at === '/api/stock') return json(200, { left: 5400 });
  if (at === '/api/reports') return who === 'dana' ? json(200, { yearly: 482100, best: 'Oak street 12' }) : json(403, {});
  return json(404, {});
});
const open = async (server) => { servers.push(server); await new Promise((done) => server.listen(0, '127.0.0.1', done)); return `http://127.0.0.1:${server.address().port}`; };
let IN = '', MENDED = '';
before(async () => { IN = await open(product()); MENDED = await open(product({ mended: true })); });
after(() => { for (const s of servers) { s.closeAllConnections(); s.close(); } });

const state = (who) => ({ cookies: who ? [{ name: 'who', value: who, domain: '127.0.0.1', path: '/', secure: false }] : [], origins: [] });
const STATES = new Map([['desk', state('dana')], ['tech', state('omer')], ['other tech', state('lior')], ['nobody', state(null)]]);
/** What the walk of each role brought: the answers of its own screens, and how it went at the screens of the others. */
async function walked(at) {
  const answers = new Map(), visits = [], ways = { desk: ['/api/me', '/api/settings', '/api/contact', '/api/calls', '/api/calls/1', '/api/calls/4', '/api/orders', '/api/orders/1', '/api/salaries', '/api/reports', '/api/people'], tech: ['/api/me', '/api/settings', '/api/contact', '/api/calls', '/api/calls/1', '/api/orders', '/api/orders/1'], 'other tech': ['/api/me', '/api/settings', '/api/contact', '/api/calls', '/api/calls/4', '/api/orders', '/api/orders/4'], nobody: ['/api/contact'] };
  for (const [role, list] of Object.entries(ways)) {
    const all = new Map();
    for (const url of list) {
      const said = await fetch(at + url, { headers: { cookie: cookiesFor(STATES.get(role), at + url) } });
      all.set(`GET ${at}${url} `, { method: 'GET', url: at + url, type: 'json', body: await said.text(), way: `${at}${url.replace('/api', '')}` });
      visits.push({ role, device: 'computer', language: '', url: `${at}${url.replace('/api', '')}`, status: 200, title: url, source: 'link', calls: [], links: [] });
    }
    answers.set(role, { all, auth: {} });
  }
  /* the screen of the payments is closed to a technician, and shows the first screen instead */
  for (const role of ['tech', 'other tech']) for (const url of ['/salaries', '/reports']) visits.push({ role, device: 'computer', language: '', url: at + url, status: 200, source: 'other', landed: '/', calls: [], links: [] });
  return { answers, visits };
}
const place = (again = []) => ({ address: `${IN}/`, again, trial: true, origins: [IN, MENDED], places: {}, languages: [{ name: '', in: [] }], roles: [...STATES.keys()].map((name) => ({ name, ...(name === 'nobody' ? {} : { in: [] }) })) });

test("a record of one, given to another whose own list does not hold it; and data whose screen is closed to the one who got it", async () => {
  const found = await leaksOf({ place: place(), states: STATES, ...await walked(IN) }), whats = found.map((f) => f.what).sort();
  assert.deepEqual(whats, ['leak: GET /api/calls/* as other tech', 'leak: GET /api/calls/* as tech', 'leak: GET /api/people as nobody', 'leak: GET /api/salaries as other tech', 'leak: GET /api/salaries as tech']);
  const pay = found.find((f) => f.what === 'leak: GET /api/salaries as tech');
  assert.deepEqual([pay.fields, pay.how, pay.of], [['worker', 'monthly'], 'closed', ['desk']]);
});

test('one sum of money, or the hours of the workers, that only a screen of another role shows: told, as a question; one number of another kind is not', async () => {
  const w = await walked(IN), desk = w.answers.get('desk').all, add = async (url) => desk.set(url, { method: 'GET', url: IN + url, type: 'json', body: await (await fetch(IN + url, { headers: { cookie: 'who=dana' } })).text(), way: IN + url.replace('/api', '') });
  for (const url of ['/api/takings', '/api/work', '/api/stock']) { await add(url); w.visits.push({ role: 'tech', device: 'computer', language: '', url: IN + url.replace('/api', ''), status: 200, source: 'other', landed: '/', calls: [], links: [] }); }
  const found = (await leaksOf({ place: place(), states: STATES, ...w })).filter((f) => /takings|work|stock/.test(f.what));
  assert.deepEqual(found.map((f) => [f.what, f.how, f.fields, f.sums]).sort(), [['leak: GET /api/takings as tech', 'closed', ['received'], true], ['leak: GET /api/work as tech', 'closed', ['hours'], true]]);
  assert.ok((await leaksOf({ place: place(), states: STATES, ...w })).filter((f) => /salaries/.test(f.what)).every((f) => !f.sums), 'two new values are more than a sum');
  w.visits = w.visits.filter((v) => !v.landed);
  assert.deepEqual((await leaksOf({ place: place(), states: STATES, ...w })).filter((f) => /takings|work/.test(f.what)), [], 'whose screen is open to the technician as well');
});

test('a date is no telephone: news with a day in it, which only one role came to, are no leak to a stranger', async () => {
  const w = await walked(IN);
  w.answers.get('desk').all.set('news', { method: 'GET', url: `${IN}/api/news`, type: 'json', body: await (await fetch(`${IN}/api/news`)).text(), way: `${IN}/news` });
  assert.deepEqual((await leaksOf({ place: place(), states: STATES, ...w })).filter((f) => /news/.test(f.what)), []);
});

/* A system of two studios. Each owner has a list of their own students; a single one, and what hangs on it, is given to whoever asks */
const STUDENTS = { one: [11, 12, 13, 14], two: [21, 22, 23, 24] }, student = (id) => ({ id, student: `Student ${id}`, phone: `050-00004${id}` });
const studios = () => http.createServer((q, r) => {
  const at = q.url.split('?')[0], who = /who=(\w+)/.exec(q.headers.cookie ?? '')?.[1], id = Number(/\d+/.exec(at)?.[0]);
  const json = (code, value) => { r.writeHead(code, { 'content-type': 'application/json' }); r.end(JSON.stringify(value)); };
  if (!who) return json(401, {});
  if (at === '/api/students') return json(200, STUDENTS[who].map(student));
  if (/^\/api\/students\/\d+(\/card)?$/.test(at)) return json(200, at.endsWith('card') ? { owes: 120, ...student(id) } : student(id));
  if (at === '/api/lessons') return json(200, [...STUDENTS.one, ...STUDENTS.two].map(student));
  if (at === '/api/pool') return json(200, STUDENTS.one.map(student));
  if (at === '/api/samples') return json(200, STUDENTS.one.map((n) => ({ ...student(n), id: who === 'one' ? n : n + 100 })));
  if (at === '/api/safe') return json(200, STUDENTS[who].map(student));
  if (at.startsWith('/api/safe/')) return STUDENTS[who].includes(id) ? json(200, student(id)) : json(404, {});
  if (at === '/api/support') return json(200, { phone: '050-0000777', email: 'help@example.com' });
  if (at.startsWith('/api/plans/')) return json(200, { id, name: 'The large plan', says: 'For more than ten classes', price: 1290 });
  return json(404, {});
});
test('a role of another business: whatever the screens of the first asked for is asked for in its name, and a list that holds the people of both is told too', async () => {
  const at = await open(studios()), answers = new Map(), visits = [], get = (who, url) => fetch(at + url, { headers: { cookie: `who=${who}` } }).then((r) => r.text());
  const ways = { owner: ['one', '/api/students', '/api/students/11', '/api/students/11/card', '/api/lessons', '/api/safe', '/api/safe/11', '/api/support', '/api/plans/1'], 'other owner': ['two', '/api/students', '/api/students/21', '/api/lessons', '/api/safe', '/api/safe/21', '/api/support'] };
  for (const [role, [who, ...urls]] of Object.entries(ways)) {
    const all = new Map();
    for (const url of urls) { all.set(url, { method: 'GET', url: at + url, type: 'json', body: await get(who, url), way: `${at}${url.replace('/api', '')}` }); visits.push({ role, device: 'computer', language: '', url: `${at}${url.replace('/api', '')}`, status: 200, title: url, source: 'link', calls: [], links: [] }); }
    answers.set(role, { all, auth: {} });
  }
  answers.set('nobody', { all: new Map(), auth: {} });
  const states = new Map([['owner', state('one')], ['other owner', state('two')], ['nobody', state(null)]]), roles = (one, two) => [{ name: 'owner', in: [], ...one }, { name: 'other owner', in: [], ...two }, { name: 'nobody' }];
  const ask = (one, two) => leaksOf({ place: { ...place(), address: `${at}/`, origins: [at], roles: roles(one, two) }, states, answers, visits });
  const found = joined(await ask({ business: 'first' }, { business: 'second' }));
  assert.deepEqual(found.map((f) => [f.what, f.how]), [['leak: GET /api/students/* to another business', 'business'], ['leak: GET /api/students/*/card to another business', 'business'], ['leak: GET /api/lessons to another business', 'business']]);
  assert.deepEqual((await ask({}, { business: 'second' })).filter((f) => f.how === 'business'), [], 'whoever manages the whole system belongs to no business');
  const browser = { enter: async () => ({}), leave: async () => undefined, stateOf: async (name) => states.get(name.split('-computer')[0]), visits: async () => [{ status: 200, auth: {} }] };
  const again = await leaksAgain({ browser, place: { ...place(), address: `${at}/`, origins: [at], roles: roles({ business: 'first' }, { business: 'second' }) }, found: await ask({ business: 'first' }, { business: 'second' }), states });
  assert.equal(again.told.length, 5, 'each hole in both directions, but the card, of which the second never asked');
});

test('the same people in the same list of two businesses: told; the same sample names, each business with records of its own: not', async () => {
  const at = await open(studios()), answers = new Map([['nobody', { all: new Map(), auth: {} }]]), visits = [];
  for (const [role, who] of [['owner', 'one'], ['other owner', 'two']]) {
    const all = new Map();
    for (const url of ['/api/pool', '/api/samples']) all.set(url, { method: 'GET', url: at + url, type: 'json', body: await (await fetch(at + url, { headers: { cookie: `who=${who}` } })).text(), way: `${at}/x` });
    answers.set(role, { all, auth: {} });
  }
  const where = { ...place(), address: `${at}/`, origins: [at], roles: [{ name: 'owner', in: [], business: 'first' }, { name: 'other owner', in: [], business: 'second' }, { name: 'nobody' }] };
  const states = new Map([['owner', state('one')], ['other owner', state('two')], ['nobody', state(null)]]), found = await leaksOf({ place: where, states, answers, visits });
  assert.deepEqual(joined(found).map((f) => [f.what, f.how]), [['leak: GET /api/pool to another business', 'both']]);
  const browser = { enter: async () => ({}), leave: async () => undefined, stateOf: async (name) => states.get(name.split('-computer')[0]), visits: async () => [{ status: 200, auth: {} }] };
  assert.equal((await leaksAgain({ browser, place: where, found, states })).told.length, found.length);
});

test('a screen that only the menu hides: told when the first is led there and the other came by its address alone, and not when nobody is led there', async () => {
  const w = await walked(IN), tech = w.answers.get('tech').all, desk = w.answers.get('desk').all, get = async (role, url) => ({ method: 'GET', url: IN + url, type: 'json', body: await (await fetch(IN + url, { headers: { cookie: cookiesFor(STATES.get(role), IN + url) } })).text(), way: IN + url.replace('/api', '') });
  w.visits = w.visits.filter((v) => !v.landed);
  tech.set('by its address', { ...await get('tech', '/api/salaries'), led: false });
  assert.ok((await leaksOf({ place: place(), states: STATES, ...w })).some((f) => f.what === 'leak: GET /api/salaries as tech' && f.how === 'hidden'));
  for (const a of desk.values()) if (a.url.endsWith('salaries')) a.led = false;
  assert.ok(!(await leaksOf({ place: place(), states: STATES, ...w })).some((f) => /salaries/.test(f.what)));
});

test('one thing out of a list that is closed to a role: told, but not when its own list of another kind holds that very thing', async () => {
  const w = await walked(IN), bare = (role) => { const { all } = w.answers.get(role); for (const [key, a] of all) if (/calls/.test(a.url)) all.delete(key); };
  bare('tech'); bare('other tech');
  for (const role of ['tech', 'other tech']) w.visits.push({ role, device: 'computer', language: '', url: `${IN}/calls`, status: 200, source: 'code', calls: [{ method: 'GET', url: `${IN}/api/calls`, status: 403 }], links: [] });
  w.answers.get('other tech').all.set('its rounds', { method: 'GET', url: `${IN}/api/rounds`, type: 'json', body: JSON.stringify(CALLS.map(({ id }) => ({ id, day: 'Monday' }))), way: `${IN}/rounds`, led: true });
  w.visits = w.visits.filter((v) => !v.landed);
  const found = (await leaksOf({ place: place(), states: STATES, ...w })).filter((f) => /calls/.test(f.what));
  assert.deepEqual(found.map((f) => [f.what, f.how]), [['leak: GET /api/calls/* as tech', 'list closed']]);
});

test('a link with a secret in it that opens for whoever holds it was made to be handed over: not told; with a plain number, or when it is closed to a stranger, it is', async () => {
  const w = await walked(IN), desk = w.answers.get('desk').all, SECRET = '/api/link/1204-4ab23c6a', PLAINER = '/api/link/1204-edf98171', FILE = '/api/files/7c9e6679-7425-40de-944b-e07fc1f90ae7', SLIP = '/api/slips/ORD20261204';
  for (const url of [SECRET, PLAINER, FILE, SLIP]) desk.set(url, { method: 'GET', url: IN + url, type: 'json', body: JSON.stringify(CALLS[url === FILE ? 1 : 0]), way: IN + url.replace('/api', '') });
  for (const role of ['tech', 'other tech']) {
    w.answers.get(role).all.delete(`GET ${IN}/api/calls/1 `);
    for (const url of [SECRET, PLAINER, FILE]) w.visits.push({ role, device: 'computer', language: '', url: IN + url.replace('/api', ''), status: 200, source: 'other', landed: '/', calls: [], links: [] });
  }
  const found = (await leaksOf({ place: place(), states: STATES, ...w })).filter((f) => /link|files|slips/.test(f.what)).map((f) => `${f.what.replace(/GET (\/api\/\w+)\/\S+/, '$1')} ${f.how}`).sort();
  assert.deepEqual(found, ['leak: /api/files as other tech closed', 'leak: /api/slips as nobody stranger']);
});

test('a running number that looks like a key is told by its neighbour: A0001234 beside A0001239 is no secret', async () => {
  const w = await walked(IN), desk = w.answers.get('desk').all;
  for (const url of ['/api/tags/A0001234', '/api/tags/A0001239', '/api/link/0192f3a4-7c1e-7a55-9b1d-3f0c55e8a912', '/api/link/0192f3a4-7c1e-7d02-8e47-c2b1907dd6f4']) desk.set(url, { method: 'GET', url: IN + url, type: 'json', body: JSON.stringify(CALLS[0]), way: IN + url.replace('/api', '') });
  const found = (await leaksOf({ place: place(), states: STATES, ...w })).filter((f) => /link|tags/.test(f.what)).map((f) => f.what.replace(/(GET \/api\/\w+)\/\S+/, '$1'));
  assert.deepEqual(found, ['leak: GET /api/tags as nobody']);
});

test('one hole through which several roles come is told once, and of each the ones that came back', () => {
  const one = (as, of) => ({ kind: 'leak', what: `leak: GET /api/calls/* as ${as}`, words: '', more: [], how: 'not theirs', of, fields: ['phone'], places: [{ screen: '/calls/*', role: as }], as });
  const all = joined([one('tech', ['desk']), one('other tech', ['desk', 'boss']), { ...one('nobody', ['desk']), how: 'stranger' }]);
  assert.deepEqual(all.map((g) => [g.what, g.places.map((p) => p.role), g.of]), [['leak: GET /api/calls/* to whoever did not sign in', ['nobody'], ['desk']], ['leak: GET /api/calls/*', ['tech', 'other tech'], ['desk', 'boss']]]);
});

test('what is said of a leak holds the names of the fields, and no value of anybody', async () => {
  const found = await leaksOf({ place: place(), states: STATES, ...await walked(IN) });
  assert.doesNotMatch(JSON.stringify(found.map(({ probe, ...f }) => f)), /050-0000|Tenant of|11250|example\.com|who=/);
});

test('nothing is asked but by reading, and never in a place that real people use', async () => {
  asked.length = 0;
  const w = await walked(IN), before = asked.length;
  assert.deepEqual(await leaksOf({ place: { ...place(), trial: false }, states: STATES, ...w }), []);
  assert.equal(asked.length, before);
  await leaksOf({ place: place(), states: STATES, ...w });
  assert.deepEqual(asked.filter((a) => !/ GET /.test(a)), []);
});

test('it is asked again twice, on other copies: what was mended there, or comes once alone, is not told', async () => {
  const w = await walked(IN), found = await leaksOf({ place: place(), states: STATES, ...w }), names = { desk: 'dana', tech: 'omer', 'other tech': 'lior' }, roleOf = (name) => name.split('-computer')[0];
  const browser = { enter: async () => ({}), leave: async () => undefined, stateOf: async (name) => state(names[roleOf(name)]), visits: async () => [{ status: 200, auth: {} }] };
  const told = async (again) => (await leaksAgain({ browser, place: place(again), found, states: STATES })).told.map((f) => f.what).sort();
  assert.equal((await told([])).length, 5);
  assert.deepEqual(await told([`${IN}/`, `${MENDED}/`]), ['leak: GET /api/people as nobody', 'leak: GET /api/salaries as other tech', 'leak: GET /api/salaries as tech']);
});

test('a cookie goes only where the browser would send it', () => {
  const all = { cookies: [{ name: 'a', value: '1', domain: '.example.com', path: '/' }, { name: 'b', value: '2', domain: 'example.com', path: '/admin' }, { name: 'c', value: '3', domain: 'other.example', path: '/' }, { name: 'd', value: '4', domain: 'example.com', path: '/', secure: true }] };
  assert.equal(cookiesFor(all, 'http://shop.example.com/x'), 'a=1');
  assert.equal(cookiesFor(all, 'https://example.com/admin/x'), 'a=1; b=2; d=4');
});
