// `probe` in a real browser, on two small products: a form that the server draws, and one in a window of a single page. Right as they stand they give no line that differs;
// then one fault at a time is put in, and each has to be found under its own name.
import nodeTest, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { kit, page } from './hands-kit.mjs';
import { FIRST, product } from './tables-product.mjs';

const [part, parts] = (process.env.UX_TEST_PART ?? '1/1').split('/').map(Number);
let count = 0;
const test = (...args) => { count += 1; if (count % parts === part % parts) nodeTest(...args); };

const shop = product();
const calls = [];
let basket = 1, trap = 'Rina';
shop.more = (url, q, r, html, body) => {
  if (url.pathname === '/two') return html(`<form method="post" action="/two"><label>One <input name="a" value="x"></label><button>Save</button></form><form method="post" action="/two"><label>Two <input name="b" value="y"></label><button>Save</button></form>`);
  if (url.pathname === '/browser') return html(q.method === 'POST' ? '<p>Done</p>' : `<form method="post" action="/browser"><p><label>Count <input type="number" name="n" min="1" max="9" required></label></p><p><label>Word <input name="w" maxlength="5"></label></p><button>Save</button></form>`);
  if (url.pathname === '/account') return html(q.method === 'POST' ? '<p>Done</p>' : `<form method="post" action="/account"><p><label>Name <input name="name"></label></p><p><label>Password <input type="password" name="word"></label></p><button>Save</button></form>`);
  if (url.pathname === '/calls/new' || /^\/calls\/\d+$/.test(url.pathname)) {
    if (q.method === 'POST') { const c = Object.fromEntries(new URLSearchParams(body)); calls.push({ ...c, note: c.note.slice(0, 200) }); r.writeHead(303, { location: `/calls/${calls.length}` }); r.end(); return true; }
    const c = calls[Number(url.pathname.split('/')[2]) - 1] ?? { name: '', note: '' }, safe = (v) => v.replace(/[&<"]/g, (x) => `&#${x.charCodeAt(0)};`);
    return html(`<h1>${safe(c.name) || 'New call'}</h1><form method="post" action="/calls/new"><p><label>Who <input name="name" value="${safe(c.name)}"></label></p><p><label>Note <input name="note" value="${safe(c.note)}"></label></p><button>Save</button></form>`);
  }
  if (url.pathname === '/basket') { if (q.method === 'POST') basket = 1; return html(`<h1>Basket</h1><p>${basket ? 'One thing' : 'It is empty'}</p><form method="post" action="/basket"><button>Put one in</button></form><p><a href="/order">To the order</a></p>`); }
  if (url.pathname === '/order') {
    if (!basket) { r.writeHead(303, { location: '/basket' }); r.end(); return true; }
    const f = Object.fromEntries(new URLSearchParams(body)), draw = (wrong, status) => html(`<h1>Your order</h1>${wrong ? `<p role="alert">${wrong}</p>` : ''}<form method="post" action="/order"><p><label>Name <input name="name" value="${(f.name ?? '').replace(/"/g, '&quot;')}"></label></p><p><label>Phone <input type="tel" name="phone" value="${f.phone ?? ''}"></label></p><button>Order</button></form>`, status);
    if (q.method !== 'POST') return draw();
    if (!f.name.trim()) return draw('Write a name', 422);
    if (!/^0\d\d-?\d{7}$/.test(f.phone)) return draw('A phone has ten digits', 422);
    basket = 0; r.writeHead(303, { location: '/thanks' }); r.end(); return true;
  }
  if (url.pathname === '/trap') {
    /* two fields that no person sees: for a browser that fills in by itself, and for robots */
    if (q.method === 'POST') { trap = Object.fromEntries(new URLSearchParams(body)).name; r.writeHead(303, { location: '/trap' }); r.end(); return true; }
    return html(`<h1>Settings</h1><form method="post" action="/trap"><div aria-hidden="true" style="position:absolute;width:1px;height:1px;overflow:hidden"><input name="dummy_user" tabindex="-1"></div><p style="position:absolute;left:-5000px"><label>Web site <input name="site"></label></p><p><label>Name <input name="name" value="${trap.replace(/[&<"]/g, (x) => `&#${x.charCodeAt(0)};`)}"></label></p><button>Save</button></form>`);
  }
  if (url.pathname === '/thanks') return html('<h1>Thank you</h1>');
  if (url.pathname === '/draft') {
    /* asks before it is left half filled, in both ways that are in use, and sends by itself: then goes on to what was made */
    if (q.method === 'POST') { calls.push({ name: JSON.parse(body).title, note: '' }); r.writeHead(200, { 'content-type': 'application/json' }); r.end(JSON.stringify({ to: `/calls/${calls.length}` })); return true; }
    return html(`<h1>New</h1><form id="f"><p><label>Title <input name="title" required></label></p><button>Save</button></form><script>
      let sent = false; const half = () => !sent && document.querySelector('[name=title]').value !== '';
      window.onbeforeunload = (e) => { if (half()) { e.preventDefault(); e.returnValue = 'x'; return 'x'; } };
      addEventListener('beforeunload', (e) => { if (half()) { e.preventDefault(); e.returnValue = 'x'; } }, true);
      f.onsubmit = async (e) => { e.preventDefault(); const a = await fetch('/draft', { method: 'POST', body: JSON.stringify({ title: document.querySelector('[name=title]').value }) }); sent = true; location.href = (await a.json()).to; };
    </script>`);
  }
  if (url.pathname === '/ask') return html(`<form onsubmit="return confirm('Are you sure?')" method="post" action="/two"><label>One <input name="a" value="x"></label><button>Save</button></form>`);
  return undefined;
};
const hands = kit((...args) => shop.serve(...args));
const { ok, person } = hands;
before(() => hands.start());
after(() => hands.stop());

const table = (member, n = 1) => JSON.parse(readFileSync(join(hands.run, 'tables', `probe-${member}-${n}.json`), 'utf8'));
let members = 0;
const come = async (path, faults = []) => { shop.reset(); for (const f of faults) shop.faults.add(f); const m = `desk${members += 1}`; await hands.enter(m, path, 'computer'); return m; };
async function write(m, values) { for (const [key, value] of Object.entries(values)) { await ok('press', m, key); await ok('type', m, value, '--over'); } }
const NEW = { Name: 'Rina Example', Mail: 'rina@example.com', Phone: '050-0000200', 'Credit limit': '300' };
const all = async (m, ...args) => { let out = await ok('probe', m, '--send', 'Save', ...args); for (let n = 0; /--more/.test(out) && n < 6; n += 1) out = await ok('probe', m, '--more', '1'); return out; };
const rules = (t) => [...new Set(t.differs.map((d) => `${d.key}: ${d.rule}`))].sort();

test('a right form that changes a record: nothing differs, every value was tried, and the record stands as it was', async () => {
  const m = await come('/customers/1/edit'), out = await all(m), t = table(m);
  assert.deepEqual(t.differs, [], JSON.stringify(t.differs, null, 1));
  assert.equal(t.mode, 'changes');
  assert.ok(t.rows.length >= 30, `${t.rows.length} rows`);
  for (const [key, came] of [['Name', 'refused'], ['Credit limit', 'taken']]) assert.ok(t.rows.some((r) => r.key === key && r.came === came), `${key} ${came}`);
  assert.deepEqual(shop.customers[0], FIRST);
  assert.match(out, /stands as it was/);
  assert.match(out, new RegExp(`look ${m}$`, 'm'), 'the last picture is not what stands there now');
  assert.ok(out.split('\n').length <= 120);
  const job = hands.record(m).jobs[0];
  assert.ok(job.entries.filter((e) => e.act === 'probe').length >= 30, 'every act stands in the record');
  assert.equal(job.moves, 0, 'no move of a person');
});

test('a right form that makes a record: nothing differs, and each one that was made is known by its own mark', async () => {
  const m = await come('/new');
  await write(m, NEW);
  const out = await all(m, '--most', '24'), t = table(m);
  assert.deepEqual(t.differs, [], JSON.stringify(t.differs, null, 1));
  assert.equal(t.mode, 'makes');
  const taken = t.rows.filter((r) => r.came === 'taken');
  assert.ok(taken.length >= 4, JSON.stringify(t.rows));
  for (const r of taken) assert.ok(shop.customers.some((c) => [c.name, c.mail].some((v) => v.toLowerCase().includes(r.record.toLowerCase()))), r.record);
  assert.match(out, /records? (was|were) made/);
  /* the form stands there again as the person filled it */
  await ok('press', m, 'Save');
  assert.deepEqual([shop.customers.at(-1).name, shop.customers.at(-1).mail], [NEW.Name, NEW.Mail]);
});

for (const [fault, rule] of [['breaks', 'Credit limit: broke'], ['turns', 'Credit limit: another'], ['takes empty', 'Name: required'], ['silent', 'Name: silent'], ['drops', 'Credit limit: another']]) {
  test(`a form that the server draws, and one fault: ${fault}`, async () => {
    const m = await come('/customers/1/edit', [fault]), out = await all(m, '--fields', rule.split(':')[0]), t = table(m);
    assert.deepEqual(rules(t), [rule], out);
    assert.match(out, /D1/);
    /* the shape that all the tables have: the check of the report counts from it */
    assert.deepEqual([t.command, t.member, t.where, t.steps, t.differs[0].n], ['probe', m, '/customers/1/edit', t.rows.length, 'D1']);
    assert.match(t.differs[0].picture, /^shots\/[\w-]+\.png$/);
    assert.ok(existsSync(join(hands.run, t.differs[0].picture)));
    assert.ok(t.differs[0].says.length > 20 && !t.differs[0].says.includes('\n'));
    assert.equal(out.split('\n')[0], `probe 1 of ${m}: RUN/tables/probe-${m}-1.json`);
    assert.ok(t.differs[0].steps.length >= 3);
    assert.deepEqual(shop.customers[0], FIRST, 'and the record stands as it was');
  });
}

test('a refusal that empties what else was filled', async () => {
  const m = await come('/new', ['wipes']);
  await write(m, NEW);
  await all(m, '--fields', 'credit limit');
  assert.deepEqual(rules(table(m)), ['Credit limit: wiped']);
});

test('what is made is read in its row and on its own page: a sum with a comma that became another one', async () => {
  const m = await come('/new', ['turns']);
  await write(m, NEW);
  await all(m, '--fields', 'credit limit');
  assert.deepEqual(rules(table(m)), ['Credit limit: another']);
});

test('a form that leads to the page of what it made: a text that was cut in silence, its picture, and each field told once', async () => {
  const m = await come('/calls/new');
  await write(m, { Who: 'Rina Example', Note: 'call back' });
  const out = await all(m), t = table(m);
  assert.deepEqual(rules(t), ['Note: another'], out);
  assert.match(t.differs[0].picture, /^shots\/[\w-]+\.png$/);
  assert.ok(existsSync(join(hands.run, t.differs[0].picture)));
  assert.equal(out.split('\n').filter((l) => /^Note, /.test(l)).length, 1, out);
});

test('below zero that is taken is weak', async () => {
  const m = await come('/customers/1/edit', ['takes low']);
  await all(m, '--fields', 'credit limit');
  const t = table(m);
  assert.deepEqual(t.differs, []);
  assert.ok(t.look.some((l) => l.rule === 'low'));
});

test('a form in a window over the page: --open has it again, right it gives nothing, and faults are found there too', async () => {
  const m = await come('/app');
  await ok('press', m, 'New customer');
  await write(m, NEW);
  const out = await all(m, '--open', 'New customer', '--most', '16');
  assert.deepEqual(table(m).differs, [], out);
  assert.equal(table(m).mode, 'makes');
  for (const [fault, rule, key] of [['silent', 'silent', 'Phone'], ['turns', 'another', 'Credit limit']]) {
    const x = await come('/app', [fault]);
    await ok('press', x, 'New customer');
    await write(x, NEW);
    const said = await all(x, '--open', 'New customer', '--fields', key);
    assert.deepEqual(rules(table(x)), [`${key}: ${rule}`], said);
  }
});

test('a window of one row among many: "words of the row > the button", also after its name was changed, and the record stands as it was', async () => {
  const m = await come('/app');
  await ok('press', m, '--at', (await person('press', m, 'Edit')).out.match(/--at (\d+,\d+)/)[1]);
  const several = await person('probe', m, '--send', 'Save', '--open', 'Edit');
  assert.match(several.out, /"Edit" stands in 2 places.*Dana Example > Edit/s);
  const out = await all(m, '--open', 'Dana Example > Edit', '--fields', 'name, credit limit');
  assert.deepEqual(table(m).differs, [], out);
  assert.equal(table(m).mode, 'changes');
  assert.deepEqual([shop.customers[0].name, shop.customers[0].limit], [FIRST.name, FIRST.limit]);
});

test('what the browser alone refuses is one weak line, and a field that takes no more letters is not judged', async () => {
  const m = await come('/browser');
  await write(m, { Count: '5', Word: 'abc' });
  await all(m);
  const t = table(m);
  assert.deepEqual(t.differs, []);
  assert.equal(t.look.filter((l) => l.rule === 'browser').length, 1);
  assert.ok(t.rows.some((r) => r.name.startsWith('one more than the most, 6') && r.held.length === 5));
});

test('a form that is gone once it went through, as of a basket that is empty then: it says so, and goes on after it was made ready again', async () => {
  basket = 1;
  const m = await come('/order');
  await write(m, { Name: 'Rina Example', Phone: '050-0000300' });
  let out = await ok('probe', m, '--send', 'Order');
  assert.match(out, /does not stand there any more.*make it ready again.*probe desk\d+ --more 1/i);
  let rounds = 0;
  for (; /--more/.test(out) && rounds < 12; rounds += 1) { basket = 1; out = await ok('probe', m, '--more', '1'); }
  const t = table(m);
  assert.deepEqual(t.differs, [], JSON.stringify(t.differs));
  assert.equal(t.done, true, out);
  assert.ok(t.rows.length >= 8 && t.rows.filter((r) => r.came === 'refused').length >= 5, JSON.stringify(t.rows.map((r) => [r.key, r.name, r.came])));
  assert.ok(rounds <= t.rows.filter((r) => r.came === 'taken').length + 2, `${rounds} rounds`);
});

test('a password is never tried and never told, and it goes along with each sending', async () => {
  const m = await come('/account');
  await write(m, { Name: 'Rina Example', Password: 'Zq9-hidden-55' });
  const out = await all(m, '--most', '4');
  assert.ok(!out.includes('Zq9'));
  assert.ok(!readFileSync(join(hands.run, 'tables', `probe-${m}-1.json`), 'utf8').includes('Zq9'));
  assert.ok(shop.sent.length >= 4 && shop.sent.every((s) => s.includes('word=Zq9-hidden-55')), shop.sent.join('\n'));
  assert.ok(table(m).rows.every((r) => r.key === 'Name'));
});

test('a field that no person sees is no field: one in a box of one point, and one far outside the page', async () => {
  const m = await come('/trap');
  await all(m, '--most', '4');
  const t = table(m);
  assert.deepEqual([...new Set([...t.differs, ...t.look].map((d) => d.key))].filter((key) => /dummy|site/i.test(key)), []);
  assert.doesNotMatch(JSON.stringify(t), /dummy_user|Web site/);
});

test('a page that asks before it is left half filled does not hold it', async () => {
  const m = await come('/draft');
  await write(m, { Title: 'Lamp at the gate' });
  const out = await all(m), t = table(m);
  assert.doesNotMatch(out, /a window of the system/);
  assert.ok(t.rows.length >= 4, `${t.rows.length} rows`);
});

test('it stops in time, and goes on where it stopped', async () => {
  const m = await come('/customers/1/edit');
  const first = await ok('probe', m, '--send', 'Save', '--seconds', '20', '--most', '12');
  assert.match(first, new RegExp(`probe ${m} --more 1`));
  const done = table(m).rows.length;
  assert.ok(done > 0 && done < 12, String(done));
  await ok('probe', m, '--more', '1');
  assert.equal(table(m).rows.length, 12);
  assert.deepEqual(shop.customers[0], FIRST);
});

test('it is refused in one plain sentence where it cannot go on: two forms alike, a question before sending, a button that is not there, a real place', async () => {
  let m = await come('/two');
  assert.match((await person('probe', m, '--send', 'Save')).out, /"Save" stands in 2 forms.*press into a field/s);
  assert.match((await person('probe', m, '--send', 'Order')).out, /no form with a button "Order"/);
  m = await come('/ask');
  assert.match((await person('probe', m, '--send', 'Save')).out, /asks "Are you sure\?"/);
  shop.reset();
  mkdirSync(hands.run, { recursive: true });
  await person('close', '--all');
  writeFileSync(join(hands.run, 'run.json'), JSON.stringify({ places: { [hands.address]: { is: 'real', says: 'a test' } } }));
  await ok('open', 'live', '--run', hands.run, '--address', `${hands.address}/customers/1/edit`, '--device', 'computer');
  const said = await person('probe', 'live', '--send', 'Save');
  assert.equal(said.code, 1);
  assert.match(said.out, /real people use this place.*probe/s);
  assert.deepEqual(shop.sent, []);
});
void page;
