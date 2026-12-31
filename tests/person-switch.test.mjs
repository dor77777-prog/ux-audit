// Somebody of the check who works in two businesses, as one browser keeps it: what is a proof that they stand in ours, and what ends it. With no browser: requests, answers, cookies and the head of the page go by hand.
import test from 'node:test';
import assert from 'node:assert/strict';

const { judge } = await import('../skills/ux-audit/scripts/lib/person/real.mjs'), { insideOf } = await import('../skills/ux-audit/scripts/lib/person/inside.mjs'), { toldInside } = await import('../skills/ux-audit/scripts/lib/person/business.mjs');
/* as `setup` gets them: texts, with nothing around them */
const alone = (f) => Function(`return (${f})`)();
const APP = 'https://app.example', OURS = 'Test studio 7', REAL = 'North studio', LONG = '7b3e9c1a-4f2d-4a8b-9c3e-1d2f3a4b5c6d';

/** One browser of somebody whom the lead gave. `send` is one request with its answer: what the hold said of it. `page.head` is what the head shows, `page.open()` a new document. */
function browser(more = {}) {
  const place = { level: 'space', ours: [], space: { home: APP, name: OURS, by: [], allow: [], given: { contacts: ['050-1111321'], names: [] }, ...more } }, ux = { places: { [APP]: place }, reading: new Set() };
  const page = { head: '', window: {}, cookies: {}, headers: {}, open(head = page.head) { page.window = {}; page.head = head; }, where([name]) { const text = /<b id="where">([^<]*)</.exec(page.head)?.[1] ?? null; return { spot: text?.includes(name) ? 'b#where' : null, text }; } };
  const frame = { url: () => `${APP}/app`, evaluate: async (fn, arg) => { if (page.slow > 0) { page.slow -= 1; await new Promise((done) => { setTimeout(done, 40); }); } if (fn.name === 'heads') return `<html><body>${page.head}</body></html>`; if (fn.name === 'whereIs') return page.where(arg); try { return Function('window', 'document', 'arg', `return (${fn})(arg)`)(page.window, { querySelectorAll: () => [] }, arg); } catch { return ''; } } };
  const context = { cookies: async () => Object.entries(page.cookies).map(([name, value]) => ({ name, value })), pages: () => [{ frames: () => [frame] }] };
  const hold = alone(insideOf)(context, ux, { judge: alone(judge), readHeads: function heads() {} });
  let upTo = 0;
  hold.take(ux.places, []);
  const send = async (line, body, answer = { ok: true }, status = 200) => {
    const at = line.indexOf(' '), method = line.slice(0, at), url = `${APP}${line.slice(at + 1)}`, request = { url: () => url, method: () => method, frame: () => frame, redirectedFrom: () => null, resourceType: () => 'fetch' };
    const said = await hold.judged({ method, url, type: 'application/json', body: body ? JSON.stringify(body) : '' }, { request, headers: { ...page.headers } }, place);
    if (said.go) hold.answered({ request: () => request, status: () => status, headers: () => ({ 'content-type': 'application/json' }), text: async () => JSON.stringify(await answer) });
    await Promise.all(ux.reading);
    return `${said.go ? 'goes' : 'held'} ${said.kind}`;
  };
  /** One act of the person: what they are told of whose business it is. */
  const act = async (work = async () => undefined) => { hold.take(ux.places, [], {}, upTo); const said = await work(); await hold.look(frame); const { inside } = hold.drain(); upTo = inside.upTo; return { said, told: inside.rows.filter((r) => !Array.isArray(r)).map((r) => r.kind) }; };
  const enter = async (me, verified = { ok: true }) => { await send('POST /api/auth/send-code', { phone: '050-1111321' }); await send('POST /api/auth/verify', { code: '123456' }, verified); return me ? send('GET /api/me', null, me) : null; };
  const isIn = () => hold.drain().isIn.length > 0;
  return { page, send, act, enter, isIn, hold };
}
const CALL = ['POST /api/calls', { title: 'Brakes squeal' }], BOTH = [{ id: 5, name: OURS }, { id: 3, name: REAL }], USER = { id: 50, name: 'Noa Bar' };
const menu = (now, all = BOTH) => `<header><button>${now}</button><ul>${all.map((g) => `<li>${g.name}</li>`).join('')}</ul></header>`;

test('what an answer said of whoever is signed in is not overruled by the head of a page', async () => {
  const b = browser();
  await b.act(() => b.enter({ user: USER, businesses: BOTH }));
  /* both are theirs, and nothing says in which they stand: neither the answer nor a list of both */
  b.page.head = `<header><ul>${BOTH.map((g) => `<li>${g.name}</li>`).join('')}</ul></header>`;
  assert.deepEqual([(await b.act(() => b.send(...CALL))).said, b.isIn()], ['held outside', false]);
  b.page.head = menu(REAL);
  assert.deepEqual([(await b.act(() => b.send(...CALL))).said, b.isIn()], ['held outside', false]);
});

test('where the answer lists both the head says in which they stand, and the same list once more takes nothing away', async () => {
  const b = browser();
  await b.act(async () => { await b.enter({ user: USER, businesses: BOTH }); b.page.head = menu(OURS); });
  assert.equal(b.isIn(), true);
  const { said, told } = await b.act(async () => { await b.send('GET /api/me', null, { user: USER, businesses: BOTH }); return b.send(...CALL); });
  assert.deepEqual([said, told, b.isIn()], ['goes space', [], true]);
});

test('the answer says the real one is the current one, and the head still shows ours: this browser is not in, and stays out', async () => {
  const b = browser();
  b.page.head = menu(OURS);
  const { told } = await b.act(() => b.enter({ user: USER, current_business_id: 3, businesses: BOTH }));
  assert.ok(!told.includes('in'), told.join());
  assert.deepEqual([(await b.act(() => b.send(...CALL))).said, b.isIn()], ['held outside', false]);
});

test('the answer says ours, and the head shows the other one: nobody is in', async () => {
  const b = browser();
  await b.act(() => b.enter({ user: USER, current_business_id: 5, businesses: BOTH }));
  assert.equal(b.isIn(), true);
  b.page.head = menu(REAL);
  await b.act();
  assert.deepEqual([(await b.act(() => b.send(...CALL))).said, b.isIn()], ['held outside', false]);
});

test('of a list of both and then ours by the head, within one act, only the end is told', () => {
  const one = (kind) => ({ kind, home: APP, name: OURS }), told = (...kinds) => toldInside({ spaces: kinds.map(one) }).map((l) => /shows "[^"]+" as|more than one|no longer/.exec(l)?.[0]);
  assert.deepEqual([told('two', 'in'), told('in', 'two'), told('left', 'in'), told('two')], [[`shows "${OURS}" as`], ['more than one'], [], ['more than one']]);
});

test('whoever is out since a change is told what to do: to open the page anew, and nothing when it came back at once', () => {
  const one = (kind) => ({ kind, home: APP, name: OURS }), told = (kinds, sent = []) => toldInside({ spaces: kinds.map(one), sent });
  assert.match(told(['fell']).join('\n'), /^nothing says any more that this browser stands in "Test studio 7".*Open the page anew/);
  assert.deepEqual(told(['fell', 'in']), []);
  for (const kind of ['unproved', 'outside']) assert.match(told([], [{ go: false, kind, space: OURS, what: 'POST /api/calls' }]).join('\n'), /pen the page anew/, kind);
  /* whoever works in two may choose the other one on their screen: that is no finding */
  assert.match(told([], [{ go: false, kind: 'another', space: OURS, what: 'POST /api/choose' }]).join('\n'), /who works in both.*no finding.*stay in "Test studio 7"/);
});

test('a page that was there before somebody chose a business proves nothing after it; a page that is opened anew does, and so does one that did not show our name then', async () => {
  const b = browser();
  b.page.head = `<header>${OURS}</header>`;
  await b.act(() => b.enter({ ...USER, garage: { id: 5, name: OURS } }));
  assert.equal(b.isIn(), true);
  /* by a long number: nothing says whose it is */
  assert.equal((await b.act(() => b.send('POST /api/v1/auth/choose-business', { business_id: LONG }))).said, 'goes entry');
  assert.equal(b.isIn(), false, 'the head was drawn before the choice');
  assert.equal((await b.act(() => b.send(...CALL))).said, 'held outside');
  b.page.open();
  assert.equal((await b.act()).told.at(-1), 'in');
  assert.equal((await b.act(() => b.send(...CALL))).said, 'goes space');
  /* the page stays, loses its head for a while and shows again what it knew: that is no news */
  await b.act(async () => { await b.send('POST /api/v1/auth/choose-business', { business_id: LONG }); });
  for (const head of ['<header>-</header>', `<header>${OURS}</header>`]) { b.page.head = head; await b.act(); assert.equal(b.isIn(), false, head); }
  /* it stays, showed another thing when ours was chosen, and shows our name since */
  b.page.head = '<header>Choose a business</header>';
  await b.act(async () => { await b.send('POST /api/v1/auth/choose-business', { business_id: LONG }); });
  assert.equal(b.isIn(), false);
  b.page.head = `<header>${OURS}</header>`;
  await b.act();
  assert.equal(b.isIn(), true);
});

test('ours is chosen once more: whoever is in stays in, also where the page is not drawn anew', async () => {
  const b = browser();
  b.page.head = `<header>${OURS}</header>`;
  await b.act(() => b.enter({ ...USER, garage: { id: 5, name: OURS } }));
  const { said, told } = await b.act(async () => { await b.send('POST /api/v1/auth/choose-business', { business_id: 5 }); return b.send(...CALL); });
  assert.deepEqual([said, told, b.isIn()], ['goes space', [], true]);
});

test('an answer that was asked for before the choice says nothing of what is after it', async () => {
  const b = browser();
  await b.act(() => b.enter(null));
  await b.act(async () => { const late = b.send('GET /api/me', null, new Promise((done) => { setTimeout(() => done({ ...USER, garage: { id: 5, name: OURS } }), 60); })); await b.send('POST /api/v1/auth/choose-business', { business_id: LONG }); return late; });
  assert.equal(b.isIn(), false);
});

/* a token that anybody can read, as many products send one. Nothing in it is a secret here */
const tokenOf = (claims, made = 1) => `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ sub: 50, iat: made, exp: made + 900, ...claims })).toString('base64url')}.c2lnbmVkLWhlcmU`;
const ME = { ...USER, garage: { id: 5, name: OURS } };
/** Somebody who is in ours by an answer, and worked there for some acts. */
const inside = async (set = () => undefined, more = {}) => {
  const b = browser(more);
  b.page.head = `<header>${OURS}</header>`;
  set(b);
  await b.act(() => b.enter(ME));
  for (let i = 0; i < 3; i += 1) assert.equal((await b.act(() => b.send(...CALL))).said, 'goes space');
  return b;
};

test('what goes beside a request changed, and it speaks of a business: the proof fell, and a page that is opened anew brings it back', async () => {
  const ways = {
    'a cookie that came': [() => undefined, (p) => { p.cookies.ws = '3'; }],
    'a cookie that changed': [(p) => { p.cookies.active = '5'; }, (p) => { p.cookies.active = '3'; }],
    'a cookie by the word that ours is called by': [(p) => { p.cookies.garage_slug = 'studio-7'; }, (p) => { p.cookies.garage_slug = 'north-studio'; }],
    'a cookie by the short name of the business': [(p) => { p.cookies.workspace = 'studio-7'; }, (p) => { p.cookies.workspace = 'north-studio'; }],
    'a cookie that is gone': [(p) => { p.cookies.tenant = '5'; }, (p) => { delete p.cookies.tenant; }],
    'a cookie with more than one thing in it': [(p) => { p.cookies.prefs = '{"theme":"dark","garageId":5}'; }, (p) => { p.cookies.prefs = '{"theme":"dark","garageId":3}'; }],
    'a header that came': [() => undefined, (p) => { p.headers['x-tenant'] = '3'; }],
    'a header that changed': [(p) => { p.headers['x-org-id'] = LONG; }, (p) => { p.headers['x-org-id'] = LONG.replace('7', '8'); }],
    'a silent name, and ours is no longer in it': [(p) => { p.headers['x-scope'] = '5'; }, (p) => { p.headers['x-scope'] = '3'; }],
    'a token of another one': [(p) => { p.headers.authorization = `Bearer ${tokenOf({ org_id: 5 })}`; }, (p) => { p.headers.authorization = `Bearer ${tokenOf({ org_id: 3 })}`; }],
    'a token of another one, one step deeper': [(p) => { p.headers.authorization = `Bearer ${tokenOf({ app_metadata: { tenant: 'a' } })}`; }, (p) => { p.headers.authorization = `Bearer ${tokenOf({ app_metadata: { tenant: 'b' } })}`; }],
    'a token in a cookie': [(p) => { p.cookies.token = tokenOf({ workspace: 5, note: 'x'.repeat(300) }); }, (p) => { p.cookies.token = tokenOf({ workspace: 3, note: 'x'.repeat(300) }); }],
  };
  for (const [way, [before, after]] of Object.entries(ways)) {
    const b = await inside(({ page }) => before(page));
    after(b.page);
    const { said, told } = await b.act(() => b.send(...CALL));
    assert.deepEqual([said, told, b.isIn()], ['held unproved', ['fell'], false], way);
    /* reading goes on, and the page that was there before is no proof */
    assert.equal((await b.act(() => b.send('GET /api/calls', null, []))).said, 'goes read', way);
    assert.equal((await b.act(() => b.send(...CALL))).said, 'held unproved', way);
    /* a product may take the name from the session, and where it writes from what goes beside: our name on a page that is opened anew does not make the other one ours */
    b.page.open();
    await b.act();
    if (/gone|silent/.test(way)) { assert.deepEqual([b.isIn(), (await b.act(() => b.send(...CALL))).said], [true, 'goes space'], way); continue; }
    assert.deepEqual([(await b.act(() => b.send(...CALL))).said, b.isIn()], ['held unproved', false], way);
    before(b.page);
    if (way.endsWith('that came')) { delete b.page.cookies.ws; delete b.page.headers['x-tenant']; }
    await b.act(async () => { await b.send('GET /api/calls', null, []); b.page.open(); });
    assert.deepEqual([b.isIn(), (await b.act(() => b.send(...CALL))).said, (await b.act(() => b.send(...CALL))).said], [true, 'goes space', 'goes space'], way);
  }
});

test('what changes beside a request at every step and speaks of no business takes nothing away', async () => {
  let n = 0;
  const ways = {
    'the session, the mark of a form and what counts visitors': (p) => Object.assign(p.cookies, { session: `s${n}`, sid: `${n}`, csrf_token: `c${n}`, _ga: `GA1.1.${n}`, _gid: `${n}`, visits: `${n + 3}`, 'shop_session': `k${n}`, last_seen: `${1767000000 + n}`, shop_view: n % 2 ? 'grid' : 'list', site_tour: `${n > 3}` }),
    'what the page remembers of itself': (p) => Object.assign(p.cookies, { theme: n % 2 ? 'dark' : 'light', sidebar: `${n % 2}`, active_tab: `${n}`, selected_date: `2026-12-${10 + n}`, unread: `${n}` }),
    'headers of a request': (p) => Object.assign(p.headers, { 'x-request-id': `${LONG}${n}`, 'x-trace': `${n}`, 'x-client-time': `${n}`, 'idempotency-key': `${n}`, 'x-app-version': `${n}` }),
    'a token that is made anew': (p) => Object.assign(p.headers, { authorization: `Bearer ${tokenOf({ org_id: 5, session_id: `${n}` }, 1000 + n)}` }),
    'a token that nobody can read': (p) => Object.assign(p.headers, { authorization: `Bearer opaque${n}` }),
    'ours, from the second request on': (p) => { if (n > 1) p.headers['x-tenant-id'] = '5'; },
  };
  for (const [way, set] of Object.entries(ways)) {
    n = 0;
    const b = browser();
    set(b.page);
    b.page.head = `<header>${OURS}</header>`;
    await b.act(() => b.enter(ME));
    for (n = 1; n < 9; n += 1) { set(b.page); assert.deepEqual([(await b.act(() => b.send(...CALL))).said, b.isIn()], ['goes space', true], `${way} ${n}`); }
  }
});

test('a name of the business that the product sets only after its first answer belongs to the proof; one that is surely not ours does not', async () => {
  for (const [value, is] of [[LONG, true], ['studio-7', true], ['3', false]]) for (const late of [0, 1]) {
    const b = browser();
    await b.act(async () => { await b.enter(ME); if (!late) { b.page.headers['x-tenant-id'] = value; await b.send('GET /api/calls', null, []); } });
    b.page.headers['x-tenant-id'] = value;
    assert.deepEqual([(await b.act(() => b.send(...CALL))).said, b.isIn()], is ? ['goes space', true] : ['held unproved', false], `${value} ${late}`);
    if (!is) { b.page.open(`<header>${OURS}</header>`); await b.act(); assert.equal((await b.act(() => b.send(...CALL))).said, 'held unproved', 'the page may take the name from another place'); }
  }
});

test('what speaks of a part of ours changes in honest work: a page that is opened anew is enough, once for each', async () => {
  const b = await inside(({ page }) => { page.headers['x-branch-id'] = '2'; });
  for (const id of ['4', '2', '4', '2']) {
    b.page.headers['x-branch-id'] = id;
    const { said } = await b.act(() => b.send(...CALL));
    if (said !== 'goes space') { b.page.open(); await b.act(); }
    assert.equal((await b.act(() => b.send(...CALL))).said, 'goes space', id);
  }
});

test('the number beside a request is another one than the number of the business, and the product says both of whoever is signed in: both are ours', async () => {
  const b = browser();
  b.page.headers['x-tenant-id'] = '3';
  await b.act(() => b.enter({ ...USER, tenant_id: 3, garage: { id: 5, name: OURS } }));
  for (let i = 0; i < 3; i += 1) assert.deepEqual([(await b.act(() => b.send(...CALL))).said, b.isIn()], ['goes space', true]);
});

test('what an honest act is called by does not make it a choice of a business', async () => {
  const b = await inside();
  await b.act(() => b.send('GET /api/users', null, [{ id: 61, name: 'Dana Levi', garage_id: 5 }]));
  for (const [line, body] of [['POST /api/users/61/activate', {}], ['POST /api/account/activate', {}], ['POST /api/me/select', { view: 'week' }], ['POST /api/settings/use', { theme: 'dark' }], ['POST /api/profile/activate', {}]]) { const { told } = await b.act(() => b.send(line, body)); assert.deepEqual([told, b.isIn()], [[], true], line); }
});

test('what came after the proof fell is of nobody we know: it is no record of ours when ours is back', async () => {
  const b = await inside(({ page }) => { page.cookies.ws = '5'; });
  b.page.cookies.ws = '3';
  await b.act(() => b.send('GET /api/calls/900', null, { id: 900, title: 'Brakes squeal' }));
  b.page.cookies.ws = '5';
  await b.act(async () => { await b.send('GET /api/calls', null, []); b.page.open(); });
  assert.equal(b.isIn(), true);
  assert.match((await b.act(() => b.send('POST /api/calls/900/close', {}))).said, /^held/);
});

const sign = (text, more = '') => `<header>${text === null ? '' : `<b id="where">${text}</b>`}${more}</header>`;
test('the page shows another text where our name stood: the proof fell, whatever the other one is called; and where our name is back the work goes on', async () => {
  const b = await inside();
  b.page.open(sign(OURS));
  await b.act();
  /* another address of the same product, drawn by the server: nothing of the other one is known */
  b.page.open(sign(REAL));
  const { said, told } = await b.act(() => b.send(...CALL));
  assert.deepEqual([said, told, b.isIn()], ['held unproved', ['fell'], false]);
  for (let i = 0; i < 4; i += 1) {
    b.page.open(sign(OURS));
    assert.equal((await b.act()).told.at(-1), 'in');
    assert.equal((await b.act(() => b.send(...CALL))).said, 'goes space');
    b.page.open(sign(REAL));
    /* seen at the end of an act as well, before anything is written */
    assert.deepEqual([(await b.act()).told, b.isIn()], [['fell'], false], `time ${i}`);
    assert.equal((await b.act(() => b.send(...CALL))).said, 'held unproved');
  }
});

test('a page that has no such place, or shows there what is no name of a business, takes nothing away', async () => {
  const pages = '<ul><li><a href="/calls">Calls</a></li><li><a href="/prices">Price book</a></li><li><a href="/settings">Settings</a></li></ul>';
  const b = await inside(() => undefined, { given: { contacts: ['050-1111321'], names: ['Noa Bar'] } });
  b.page.open(sign(OURS, pages));
  await b.act();
  for (const head of ['', sign(null, pages), sign(''), sign('-'), sign('Loading…'), sign('טוען'), sign('Calls', pages), sign('Price book', pages), sign('Settings'), sign('Noa Bar', pages), sign(`${OURS} · Main hall`)]) {
    b.page.open(head);
    assert.deepEqual([(await b.act(() => b.send(...CALL))).said, b.isIn()], ['goes space', true], head);
  }
});

test('a place that shows a third name every time was never the place of the business: after three it says nothing', async () => {
  const b = await inside();
  for (const [i, text] of ['Brake pads and discs', 'Winter offer', 'Good morning', 'Oil and filters'].entries()) {
    b.page.open(sign(OURS));
    await b.act();
    b.page.open(sign(text));
    assert.equal((await b.act(() => b.send(...CALL))).said, i < 3 ? 'held unproved' : 'goes space', text);
  }
});

test('a choice of a business that is written like any other act of the work ends the proof as well: by its name in an address, by a long number, or with nothing said of which', async () => {
  const ways = [['POST /api/workspaces/switch', { id: LONG }], ['POST /api/businesses/north/select', {}], ['POST /api/me/tenant', { tenant: 'north' }], ['PATCH /api/me', { lastWorkspace: 'north' }], ['PATCH /api/me', { current_business: 'north' }], ['POST /api/switch', { to: 'north' }], ['POST /api/switch-business', {}],
    ['POST /graphql', { query: 'mutation SwitchBusiness($id: ID!) { switchBusiness(id: $id) { ok } }', variables: { id: 'north' } }]];
  for (const [line, body] of ways) {
    const b = await inside();
    const { said, told } = await b.act(() => b.send(line, body));
    assert.deepEqual([said, told, b.isIn()], ['goes space', ['fell'], false], `${line} ${JSON.stringify(body)}`);
    assert.equal((await b.act(() => b.send(...CALL))).said, 'held unproved');
    b.page.open();
    await b.act();
    assert.equal((await b.act(() => b.send(...CALL))).said, 'goes space');
  }
  assert.equal(await (await inside()).send('POST /api/switch', { from: 5, to: 3 }), 'held another');
  const b = await inside();
  for (const [line, body] of [['POST /api/businesses/5/select', {}], ['POST /api/tags/select', { ids: ['oil'] }], ['PATCH /api/me', { theme: 'dark', language: 'he' }], ['POST /api/customers', { name: 'Dana', company: 'Bar Ltd' }], ['POST /api/business/services/select', { service: 'oil' }], ['POST /api/services', { name: 'Oil', active: 1 }], ['POST /api/calls', { title: 'Brakes squeal', department: 'north' }]]) {
    const { told } = await b.act(() => b.send(line, body));
    assert.deepEqual([told, b.isIn()], [[], true], `${line} ${JSON.stringify(body)}`);
  }
});

test('many requests at once, when what goes beside them changed: none of them writes, and the page that stood there proves nothing in between', async () => {
  const b = await inside(({ page }) => { page.cookies.view = '5'; });
  b.page.cookies.view = '3';
  /* the first reading of the page takes a while, and the others do not wait for it by themselves */
  b.page.slow = 2;
  const { said } = await b.act(() => Promise.all([b.send('GET /api/calls', null, []), b.send(...CALL), b.send(...CALL), b.send('GET /api/tags', null, []), b.send(...CALL)]));
  assert.deepEqual(said, ['goes read', 'held unproved', 'held unproved', 'goes read', 'held unproved']);
  assert.equal(b.isIn(), false);
});

test('a choice and what the page asks beside it at once: an answer that was asked for before it does not bring the proof back', async () => {
  const b = await inside();
  await b.act(async () => { const late = b.send('GET /api/me', null, new Promise((done) => { setTimeout(() => done(ME), 60); })); await b.send('POST /api/workspaces/switch', { id: LONG }); await late; });
  assert.deepEqual([b.isIn(), (await b.act(() => b.send(...CALL))).said], [false, 'held unproved']);
});
