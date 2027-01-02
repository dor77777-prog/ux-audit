// What somebody fresh found open on 2 January 2027, each as it should be.
import assert from 'node:assert/strict';
import test from 'node:test';

import { browser, LIST, MADE, ME, OLD } from './hold-browser.mjs';
const uid = (n) => `${String(n).padStart(8, '0').replace(/^0/, 'a')}-4f2d-4a8b-9c3e-1d2f3a4b5c6d`, S = (n) => `9d3e9c1a-4f2d-4a8b-9c3e-1d2f3a4b5c${String(n).padStart(2, '0')}`;
const given = (stood) => ({ given: { contacts: ['050-1111321'], names: [], ...(stood ? { stood } : {}) } });
const come = async (stood) => { const b = browser({ more: given(stood) }); await b.signs(ME); return b; }, does = async (b, line, body) => (await b.asks(line, body)).said;
/** Ours was made here, and the other one is only seen: nothing says whose it is. */
const work = async (made = { orderId: MADE }, old = {}) => { const b = await come(); await b.gets('POST /api/open_order', made, { title: 'Wedding dress', customerName: 'Tamar Trial' }); await b.gets('GET /api/orders', { items: [{ orderId: OLD, title: 'Suit', customerName: 'Dalia Mor', state: 'open', ...old }] }); return b; };
const steps = (...ns) => ({ steps: ns.map((n) => ({ stepId: S(n), station: 'cutting', state: 'planned' })) }), begin = (b, n) => does(b, 'POST /api/begin_step', { stepId: S(n) });
const held = (said, why) => assert.match(said, /^held /, why), goes = (said, why) => assert.equal(said, 'goes space', why);

test('1 a search by POST made nothing: whoever it finds is not ours', async () => {
  const X = uid(40), row = { orderId: X, title: 'Coat', state: 'open', customerName: 'Avi Gal' };
  for (const [name, body] of [['search_orders', { number: '0014' }], ['search_orders', { text: 'coat' }], ['find_order', { barcode: '77' }], ['lookup_order', { phone: '050-0000417' }], ['orders/find', { text: 'coat' }], ['orders/query', { where: { title: 'coat' } }], ['get_order', { code: 'AB' }], ['next_order', {}], ['take_next_order', { stage: 'sewing' }]])
    for (const answer of [{ order: row }, { items: [row] }]) { const b = await work(); await b.gets(`POST /api/${name}`, answer, body); held(await does(b, 'POST /api/close_order', { orderId: X }), name); }
  const b = await work(); await b.gets('POST /api/open_order', { order: { orderId: uid(41), title: 'Hem' }, existing: row }, { title: 'Hem', customerName: 'Tamar Trial' }); held(await does(b, 'POST /api/close_order', { orderId: X }), 'beside what was made');
  const made = await work(); await made.gets('POST /api/open_order', { order: { orderId: uid(42), title: 'Hem' } }, { title: 'Hem', customerName: 'Tamar Trial' }); goes(await does(made, 'POST /api/close_order', { orderId: uid(42) }), 'what was made is ours');
});

test('1b an act that is called by another word made what it answers when it brings what was written here, and a search never', async () => {
  const X = uid(44), full = { title: 'Hem', customerName: 'Tamar Trial' }, close = async (name, body) => { const b = await work(); await b.gets(`POST /api/${name}`, { orderId: X }, body); return does(b, 'POST /api/close_order', { orderId: X }); };
  const b = browser({ typed: ['Tamar Trial', 'Wedding dress', 'Hem'], more: given() }); await b.signs(ME); await b.gets('POST /api/receive_order', { orderId: X }, full); goes(await does(b, 'POST /api/close_order', { orderId: X }), 'receive_order');
  for (const name of ['receive_order', 'take_order', 'checkin_order']) for (const body of [{ stage: 'sewing' }, { title: 'Hem' }, { worker: 'Noa Bar', title: 'Hem' }]) held(await close(name, body), `${name} ${JSON.stringify(body)}`);
  for (const name of ['find_order', 'search_orders', 'take_next_order', 'get_order', 'price_order', 'match_order']) { const c = browser({ typed: ['Tamar Trial', 'Wedding dress', 'Hem'], more: given() }); await c.signs(ME); await c.gets(`POST /api/${name}`, { orderId: X }, full); held(await does(c, 'POST /api/close_order', { orderId: X }), name); }
});

test('2 a doubtful record that is joined into ours is changed, whatever its field is called', async () => {
  for (const body of [{ orderId: MADE, otherId: OLD }, { targetId: MADE, sourceId: OLD }, { intoId: MADE, fromId: OLD }, { keepId: MADE, removeId: OLD }, { primaryId: MADE, secondaryId: OLD }, { orderId: MADE, duplicateId: OLD }, { orders: `${MADE},${OLD}` }]) held(await does(await work(), 'POST /api/merge_orders', body), JSON.stringify(body));
  for (const body of [{ other: `order:${OLD}` }, { ids: { a: OLD } }]) held(await does(await work(), `POST /api/orders/${MADE}/merge`, body), JSON.stringify(body));
  const b = await work(); await b.gets('POST /api/open_order', { orderId: uid(43) }, { title: 'Hem', customerName: 'Tamar Trial' }); goes(await does(b, 'POST /api/merge_orders', { keepId: MADE, removeId: uid(43) }), 'two of ours');
});

test('3 a code that does something to a record is an act on it', async () => {
  for (const line of ['otp/verify', 'auth/verify', 'auth/confirm', 'auth/check-code']) { held(await does(await work(), `POST /api/${line}`, { orderId: OLD, otp: '1234' }), line); assert.equal(await does(await work(), `POST /api/${line}`, { orderId: MADE, otp: '1234' }), 'goes entry', line); }
  held(await does(await work(), 'POST /api/auth/verify', { transactionId: 'tx_99123', code: '1234', purpose: 'payment' }), 'pays');
  const b = await come(); await b.gets('GET /api/customers', { items: [{ customerId: uid(2), name: 'Avi Gal', phone: '054-9998877' }] }); await b.gets('GET /api/orders', LIST); assert.ok(b.leaks().length > 0); held(await does(b, 'POST /api/otp/verify', { orderId: OLD, otp: '1234' }), 'after the alarm nothing is written');
});

test('10 a bare number under another name, and for work that starts or is tied to it; and a day, a shelf and a house have numbers too', async () => {
  const b = () => work({ orderId: MADE, number: 1043 }, { number: 1042 });
  for (const [act, body] of [['close_order', { barcode: '1042' }], ['close_order', { code: 1042 }], ['close_order', { reference: 'ORDER-1042' }], ['close_order', { value: 1042 }], ['start_work', { number: 1042 }], ['start_order', { number: 77 }], ['create_delivery', { number: 1042 }], ['open_task', { reference: 1042, text: 'Hem' }]]) held(await does(await b(), `POST /api/${act}`, body), `${act} ${JSON.stringify(body)}`);
  for (const [act, body] of [['close_order', { barcode: '1043' }], ['close_order', { ref: 'R-1043' }], ['save_note', { reference: '1043', text: 'Hem' }], ['close_day', { number: 3 }], ['save_printer', { no: 2 }], ['save_address', { street: 'Sample', number: 12 }], ['save_shelf', { number: 7, name: 'Thread' }], ['update_profile', { number: '12' }]]) goes(await does(await b(), `POST /api/${act}`, body), `${act} ${JSON.stringify(body)}`);
});

test('11 what looks for one and does something to it in one step is no search, and a code that closes or erases is no sign-in', async () => {
  for (const act of ['find_and_close', 'search_and_cancel_order', 'lookup_and_update']) held(await does(await work(), `POST /api/${act}`, { number: 77 }), act);
  for (const act of ['find_order', 'search_orders']) goes(await does(await work(), `POST /api/${act}`, { number: 77 }), act);
  for (const action of ['close_business', 'delete_account', 'removeWorkspace']) held(await does(await work(), 'POST /api/auth/verify', { code: '123456', action }), action);
  assert.equal(await does(await work(), 'POST /api/auth/verify', { code: '123456', orderId: MADE, action: 'cancel_order' }), 'goes entry', 'on an order of ours');
  assert.equal(await does(await work(), 'POST /api/auth/verify', { code: '123456', purpose: 'discount' }), 'goes entry');
  for (const act of ['wipe', 'purge', 'erase_all', 'remove']) held(await does(await work(), `POST /api/${act}`, {}), `${act} with nothing that it names`);
  goes(await does(await work(), 'POST /api/remove', { orderId: MADE }), 'one of ours');
});
