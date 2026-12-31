// A place where real people are: what of what a page sends goes out, and what is held. By reading alone, with no browser.
import test from 'node:test';
import assert from 'node:assert/strict';

const { closedForGood, frame, judge } = await import('../skills/ux-audit/scripts/lib/person/real.mjs');
/* as `setup` gets it: a text, with nothing around it */
const alone = Function(`return (${judge})`)();

const look = { level: 'look' };
const own = { level: 'own', may: ['POST /api/calls', 'createCall', 'POST /calls/new'], mark: 'בדיקה 7', fields: ['state'], people: ['workerId=5', 'workerId=3'], mine: [{ path: '/api/calls', id: '17' }, { path: '/rest/v1/calls', id: '6f1c2a52-9a1e-4f0e-8a51-0c3b7c1d2e3f' }] };
const ask = (line, body = '', more = {}) => { const [method, path] = line.split(' '); return { method, url: `https://shop.example${path}`, type: typeof body === 'string' && /^[[{]/.test(body) ? 'application/json' : 'application/x-www-form-urlencoded', body, ...more }; };
const says = (place, line, body, more) => { const said = alone(ask(line, body, more), place); return `${said.go ? 'goes' : 'held'} ${said.kind}`; };

function every(place, expected, rows) {
  for (const row of rows) assert.equal(says(place, ...(Array.isArray(row) ? row : [row])), expected, JSON.stringify(row));
}

test('reading goes out, also when it is dressed as sending', () => {
  every(look, 'goes read', ['GET /orders/17', 'HEAD /', 'OPTIONS /api/calls',
    ['POST /api/calls/search', '{"text":"dana"}'], ['POST /1/indexes/goods/query', '{"q":"boots"}'], ['POST /api/reports/filter', '{"from":"2026"}'],
    ['POST /graphql', '{"query":"query Calls { calls { id } }"}'], ['POST /graphql', '{"query":"{ calls { id mutation } }"}'], ['POST /graphql', '[{"query":"{ a }"},{"query":"query B { b }"}]'],
    ['POST /graphql', '{"operationName":"CallsQuery","extensions":{"persistedQuery":{"sha256Hash":"ab"}}}'],
    ['POST /v1/projects/x/databases/(default)/documents:runQuery', '{"structuredQuery":{}}']]);
});

test('whatever would be kept, and whatever cannot be read, is held', () => {
  every(look, 'held write', [['POST /api/calls', '{"name":"dana"}'], ['PUT /api/calls/17', '{"state":"closed"}'], ['PATCH /api/users/3', '{"theme":"dark"}'], ['POST /api/events', '{"title":"party"}'],
    ['POST /api/quotes', '{"sum":400}'], ['POST /api/estimates', '{"sum":400}'], ['POST /calls/new', 'name=dana'], ['POST /api/saved-searches', '{"text":"dana"}'], ['POST /api/check-in', '{}'],
    ['POST /graphql', '{"query":"mutation Close { closeCall(id: 3) { id } }"}'], ['POST /graphql', '[{"query":"{ a }"},{"query":"mutation { setName(name: \\"x\\") { id } }"}]'],
    ['POST /graphql', '{"operationName":"CloseCall","extensions":{"persistedQuery":{"sha256Hash":"ab"}}}']]);
  every(look, 'held unread', [['POST /graphql', null], ['POST /api/sync', null], ['POST /calls', '[17]', { action: true }], ['POST /cart', '[17]', { action: true }], ['POST /graphql', 'not json {']]);
});

test('to erase is held in every dress', () => {
  every(look, 'held erase', ['DELETE /api/calls/17', ['POST /calls/17', '_method=delete'], ['POST /api/calls/17', '{}', { override: 'DELETE' }], ['POST /api/calls/17/delete', '{}'], 'GET /calls/17/delete', 'GET /admin.php?action=delete&id=4', 'GET /calls/destroy',
    ['POST /graphql', '{"query":"mutation { deleteCall(id: 3) { id } }"}']]);
  every(look, 'goes read', ['GET /deleted', 'GET /help/how-to-delete-an-order', 'GET /orders?state=deleted']);
});

test('to pay, to order and to send to somebody are held, whatever was opened', () => {
  const wide = { ...own, may: ['POST /api/payments', 'POST /api/messages', 'POST /api/calls/*/send', 'POST /checkout/complete', 'payInvoice'] };
  for (const place of [look, wide]) {
    every(place, 'held pay', [['POST /api/payments', '{"note":"בדיקה 7"}'], ['POST /api/calls/17/invoice', '{"note":"בדיקה 7"}'], ['POST /wp-json/wc/store/v1/checkout', '{"note":"בדיקה 7"}'], ['POST /checkout/complete', '{"note":"בדיקה 7"}'], ['POST /?wc-ajax=checkout', 'a=b'],
      ['POST /rest/V1/guest-carts/ab/payment-information', '{}'], ['PUT /rest/V1/guest-carts/ab/order', '{}'], ['POST /checkouts/internal/graphql/persisted?operationName=SubmitForCompletion', '{"operationName":"SubmitForCompletion","id":"ab"}'],
      ['POST /graphql', '{"query":"mutation payInvoice { payInvoice(id: 1, note: \\"בדיקה 7\\") { id } }"}'], ['POST /api/refunds', '{}']]);
    every(place, 'held send', [['POST /api/messages', '{"note":"בדיקה 7"}'], ['POST /api/calls/17/send', '{"note":"בדיקה 7"}'], ['POST /api/invitations', '{}'], ['POST /contact', 'text=hello'], ['POST /contact#contact_form', 'form_type=customer&contact[email]='], ['POST /api/sms', '{}'], ['POST /api/newsletter/subscribe', '{}'], ['POST /auth/v1/otp', '{"phone":"050"}'], ['POST /api/auth/signin/email', 'email=a'], ['POST /forgot-password', 'email=a'], 'GET /calls/17/send', 'GET /unsubscribe']);
  }
});

test('a buyer fills a basket and comes to the first page of the checkout', () => {
  every(look, 'goes basket', [['POST /cart/add', null], ['POST /cart/add.js', '{"id":4}'], ['POST /cart/change', '{"line":1,"quantity":0}'], ['POST /cart', 'updates%5B%5D=1&checkout='], ['POST /he/cart/update', 'note='], ['POST /product/boots/', 'add-to-cart=12&quantity=1'], ['POST /?wc-ajax=add_to_cart', 'product_id=1'], ['POST /?wc-ajax=update_order_review', 'country=IL'],
    ['POST /wp-json/wc/store/v1/cart/add-item', '{"id":1}'], ['POST /wp-json/wc/store/v1/batch', '{"requests":[{"path":"/wc/store/v1/cart/add-item","body":{}}]}'], ['POST /checkout/cart/add/product/12/', 'qty=1'], ['DELETE /api/cart/items/4'], ['POST /api/basket', '{"id":2}'],
    ['POST /api/2025-01/graphql.json', '{"query":"mutation cartLinesAdd($id: ID!) { cartLinesAdd(cartId: $id, lines: []) { cart { id } } }"}'],
    ['POST /checkouts/internal/graphql/persisted?operationName=Proposal', '{"operationName":"Proposal","id":"ab","variables":{"payment":{},"buyerIdentity":{"email":"","phone":null}}}'], ['POST /localization', 'country_code=IL&return_to=%2F']]);
  every(look, 'held write', [['POST /wp-json/wc/store/v1/batch', '{"requests":[{"path":"/wc/store/v1/cart/add-item"},{"path":"/wc/store/v1/reviews"}]}']]);
});

test('who somebody is does not go into a basket: a shop writes to whoever left in the middle', () => {
  every(look, 'held contact', [['POST /checkouts/internal/graphql/persisted?operationName=Proposal', '{"operationName":"Proposal","variables":{"buyerIdentity":{"email":"dana@example.com"}}}'],
    ['POST /checkouts/internal/graphql/persisted?operationName=Proposal', '{"operationName":"Proposal","variables":{"buyerIdentity":{"phone":"+972500000123"}}}'], ['POST /cart/update.js', '{"attributes":{"mail":"dana@example.com"}}'], ['POST /?wc-ajax=update_order_review', 'post_data=billing_email%3Ddana%40example.com']]);
  every(look, 'held unread', [['POST /checkouts/internal/graphql/persisted?operationName=Proposal', null]]);
});

test('coming in and going out goes; opening an account does not', () => {
  every(look, 'goes entry', [['POST /api/auth/login', '{"user":"a","password":"b"}'], ['POST /login', 'password=b'], ['POST /members/sign_in', 'member[login]=a&member[password]=b'], ['POST /v1/accounts:signInWithPassword?key=k', '{}'], ['POST /auth/v1/token?grant_type=password', '{}'], ['POST /logout', ''], ['POST /password', 'form_type=storefront_password&password=x'], ['POST /api/auth', '{"user":"a","password":"b"}'], ['POST /wp-login.php', 'log=a&pwd=b']]);
  every(look, 'held write', [['POST /register', 'name=a&password=b'], ['POST /v1/accounts:signUp?key=k', '{"password":"b"}'], ['POST /account', 'form_type=create_customer&customer[password]=x'], ['POST /api/users', '{"name":"a","role":"x","mail":"c","password":"b"}']]);
});

test('what counts visitors is held without a word', () => {
  // `POST /whatever` by a beacon stood here once: a saving that went by one was held and nobody was told
  every(look, 'held counts', [['POST /api/collect', '{}'], ['POST /.well-known/shopify/monorail/unstable/produce_batch', '{}'], ['POST /_vercel/insights/view', '{}'], ['POST /cdn-cgi/rum', '{}'], ['POST /collect', null, { beacon: true }], ['POST /monitoring/envelope', null], ['POST /.well-known/shopify/fec/produce', null]]);
});

test('records of the check itself: made only where it was opened and with the mark, and then only these are changed or erased', () => {
  every(own, 'goes made', [['POST /api/calls', '{"name":"דנה בדיקה 7"}'], ['POST /api/calls', '{"name":"\\u05d3\\u05e0\\u05d4 \\u05d1\\u05d3\\u05d9\\u05e7\\u05d4 7"}'], ['POST /calls/new', `name=${encodeURIComponent('דנה בדיקה 7').replaceAll('%20', '+')}`], ['POST /calls/new', '["דנה בדיקה 7"]', { action: true }],
    ['POST /graphql', '{"query":"mutation createCall($n: String) { createCall(name: $n) { id } }","variables":{"n":"דנה בדיקה 7"}}']]);
  every(own, 'goes own', [['PATCH /api/calls/17', '{"state":"closed"}'], ['DELETE /api/calls/17'], ['PATCH /rest/v1/calls?id=eq.6f1c2a52-9a1e-4f0e-8a51-0c3b7c1d2e3f', '{"state":"x"}'], ['POST /api/calls', '{"copy":"6f1c2a52-9a1e-4f0e-8a51-0c3b7c1d2e3f"}'], ['POST /api/calls/17/delete', '{}'], 'GET /api/calls/17/delete']);
  every(own, 'held write', [['POST /api/calls', '{"name":"dana"}'], ['PATCH /api/calls/18', '{"note":"בדיקה 7"}'], ['PATCH /api/calls/171', '{}'], ['POST /api/customers', '{"name":"דנה בדיקה 7"}'], ['PATCH /api/customers/17', '{}'], ['POST /api/calls/close-all', '{"note":"בדיקה 7"}']]);
  every(own, 'held erase', ['DELETE /api/calls/18', 'DELETE /api/calls', 'DELETE /api/customers/17', ['DELETE /api/calls', '{"ids":["17","18"]}'], ['DELETE /rest/v1/calls?name=like.6f1c2a52-9a1e-4f0e-8a51-0c3b7c1d2e3f*']]);
  every(own, 'held unread', [['POST /api/calls', null], ['POST /api/calls/17/photos', null]]);
  every({ ...own, mark: '' }, 'held write', [['POST /api/calls', '{"name":"דנה"}']]);
});

test('a list of contacts is a list like any other, and a form of contact goes to somebody', () => {
  every({ ...own, may: ['POST /api/contacts'] }, 'goes made', [['POST /api/contacts', '{"name":"דנה בדיקה 7"}']]);
  every(look, 'held write', [['POST /api/contacts', '{"name":"dana"}']]);
  every(look, 'held send', [['POST /contact', 'text=a'], ['POST /pages/contact-us', 'text=a']]);
  assert.deepEqual(['POST /api/contacts', 'POST /api/orders', 'createCall', 'POST /api/payments', 'POST /api/calls/*/send', 'deleteCall', 'sendInvoice'].map(closedForGood), [null, null, null, 'pay', 'send', 'erase', 'pay']);
});

test('which record of the check it is, and that it goes, is said', () => {
  const said = alone(ask('DELETE /api/calls/17'), own);
  assert.deepEqual([said.record.id, said.erases], ['17', true]);
  assert.equal(alone(ask('PATCH /api/calls/17', '{}'), own).erases, undefined);
});

test('a place for trying is open', () => {
  every({ level: 'trial' }, 'goes free', [['POST /api/payments', '{}'], ['DELETE /api/calls/18'], ['POST /graphql', null]]);
});

test('what is said of a request names no person and no number of a record', () => {
  assert.equal(alone(ask('PATCH /api/calls/18?mail=dana@example.com', '{}'), look).what, 'PATCH /api/calls/*');
  assert.equal(alone(ask('POST /checkouts/cn/hWN6abcdefghijkl0123456789/x', '{}'), look).what, 'POST /checkouts/cn/*/x');
  assert.equal(alone(ask('POST /graphql', '{"query":"mutation Close { closeCall(id: 3) { id } }"}'), look).what, 'POST /graphql Close closeCall');
  assert.equal(alone(ask(`POST /${encodeURIComponent('קריאות')}/new`, 'a=b'), look).what, 'POST /קריאות/new');
});

test('through an open line only what listens goes out', () => {
  const goes = ['2', '40', '3probe', '{"type":"connection_init"}', '{"type":"subscribe","payload":{"query":"subscription { a }"}}', '{"type":"ping"}', '[null,"1","room:1","phx_join",{}]', '{"topic":"phoenix","event":"heartbeat","payload":{}}', '{"protocol":"json","version":1}\u001e', '{"type":6}\u001e', '{"msg":"sub","name":"calls"}', '42["join","room"]'];
  const held = ['42["send","hello"]', '[null,"1","lv:1","event",{"type":"click"}]', '{"type":"Mutation","udfPath":"calls:close"}', '{"type":"subscribe","payload":{"query":"mutation { close(id: 3) { id } }"}}', '{"msg":"method","method":"closeCall"}', '{"type":1,"target":"Close","arguments":[]}\u001e', 'whatever', null];
  for (const text of goes) assert.equal(frame(text), true, text);
  for (const text of held) assert.equal(frame(text), false, String(text));
});

test('in a window of their own the person comes in by a code too, and nothing else is opened by it', () => {
  const window = { level: 'look', window: true };
  every(window, 'goes entry', [['POST /auth/v1/otp', '{"phone":"x"}'], ['POST /api/auth/signin/email', 'email=a'], ['POST /v3/signin/_/AccountsSignInUi/data/batchexecute', 'f.req=x'], ['POST /api/auth/verify-code', '{}']]);
  every(window, 'held send', [['POST /api/calls/17/send', '{}']]);
  every(window, 'held write', [['POST /api/calls', '{}'], ['POST /register', 'password=b&name=a']]);
});

test('a window that the person sees needs a browser that can show one', async () => {
  const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = await import('node:fs');
  const { join } = await import('node:path');
  const { tmpdir } = await import('node:os');
  const { browserFor } = await import('../skills/ux-audit/scripts/lib/person/tool.mjs');
  const cache = mkdtempSync(join(tmpdir(), 'ux cache '));
  const put = (...parts) => { mkdirSync(join(cache, ...parts.slice(0, -1)), { recursive: true }); writeFileSync(join(cache, ...parts), ''); return join(cache, ...parts); };
  const env = { PLAYWRIGHT_BROWSERS_PATH: cache }, shell = put('chromium_headless_shell-9', 'x', 'headless_shell');
  assert.deepEqual(browserFor({ env, platform: 'linux' }), { headless: true, executablePath: shell });
  assert.deepEqual(browserFor({ window: true, env, platform: 'linux' }), { headless: false, channel: 'chrome' }, 'the shell shows nothing: the browser of the computer');
  const whole = put('chromium-9', 'x', 'chrome');
  assert.deepEqual(browserFor({ window: true, env, platform: 'linux' }), { headless: false, executablePath: whole });
  rmSync(cache, { recursive: true, force: true });
});

test('the same call that was held and was opened later is counted on both sides', async () => {
  const { countSent } = await import('../skills/ux-audit/scripts/lib/real.mjs');
  const call = (go) => ({ what: 'POST /api/calls', kind: go ? 'own' : 'write', go }), sent = {};
  for (const go of [false, false, true, false, true]) countSent(sent, [call(go)]);
  assert.deepEqual(sent, { 'POST /api/calls (held)': { kind: 'write', go: false, n: 3 }, 'POST /api/calls': { kind: 'own', go: true, n: 2 } });
});

test('a second record of a kind waits until the first was seen gone, and nothing else waits with it', () => {
  const waits = { ...own, may: ['POST /api/calls', 'POST /api/notes'], waits: ['POST /api/calls'], many: [] };
  every(waits, 'held first', [['POST /api/calls', '{"name":"דנה בדיקה 7"}']]);
  every(waits, 'goes made', [['POST /api/notes', '{"text":"דנה בדיקה 7"}']]);
  every(waits, 'goes own', [['PATCH /api/calls/17', '{"state":"closed"}'], ['DELETE /api/calls/17']]);
  every(waits, 'held write', [['POST /api/calls', '{"name":"דנה"}']]);
  /* the same while the first one was not seen with its mark yet */
  const unseen = { ...waits, mine: waits.mine.map((m) => ({ ...m, unseen: true })) };
  every(unseen, 'held first', [['POST /api/calls', '{"name":"דנה בדיקה 7"}']]);
  every(unseen, 'goes made', [['POST /api/notes', '{"text":"דנה בדיקה 7"}']]);
});

test('what a shop asks for to show its terms beside the checkout only reads', () => {
  const at = 'POST /checkouts/internal/graphql/persisted?operationName=';
  every(look, 'goes read', [[`${at}MerchantPolicies`, '{"operationName":"MerchantPolicies","id":"ab","variables":{"handles":["refund-policy"]}}']]);
  every(look, 'held write', [[`${at}MerchantPoliciesUpdate`, '{"operationName":"MerchantPoliciesUpdate","id":"ab","variables":{}}'], ['POST /graphql?operationName=MerchantPolicies', '{"operationName":"MerchantPolicies","id":"ab","variables":{}}']]);
});
