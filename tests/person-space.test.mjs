// A business of the check inside a living system: what of what a page sends goes out there, and what is held. By reading alone, with no browser.
// The two long lists were written before the rule: what has to be held, each with why, and the ordinary work of a business, which has to go.
import test from 'node:test';
import assert from 'node:assert/strict';

const { judge } = await import('../skills/ux-audit/scripts/lib/person/real.mjs');
/* as `setup` gets it: a text, with nothing around it */
const alone = Function(`return (${judge})`)();

const J = JSON.stringify, he = encodeURIComponent;
const NAME = 'מוסך בדיקה 7', SINCE = Date.parse('2026-12-30T08:00:00Z');
const OURS = '6f1c2a52-9a1e-4f0e-8a51-0c3b7c1d2e3f', HEARD = '7a1c2a52-9a1e-4f0e-8a51-0c3b7c1d2e99', FRESH = '0b9d7c11-52f4-4a57-9c1e-5d1f3b7a6e21';
/* a number that is nobody's sample, and that is not of the check: what a real customer may have */
const STRANGE = '050-1111111', MAIL = 'dana@other.invalid';

/** What the check knows inside its business: which numbers it was shown there, and of what; what is shared by all; what belongs to another. */
const known = {
  name: NAME, by: ['POST /api/signup'], used: ['POST /api/signup'], in: true, since: SINCE,
  own: [['garage', '71'], ['garage', 'bdika7'], ['tenant', 'a1b2c3']],
  shown: { 17: ['call', 'customer'], 18: ['call'], 55: ['customer'], 3: ['employee'], 5: ['employee', 'part'], 9: ['user'], 40: ['vehicle'], 88: ['part'], 2: ['branch'], 61: ['invoice'], 31: ['quote'], 62: ['quote line'], 12: ['task', 'maker'], 71: ['garage'], 44: ['shift'], [OURS]: ['call'], xKwPq: ['call'], 'A-1007': ['call'], 77: [''] },
  shared: { 5: ['part'], 12: ['maker'] }, locked: { 900: ['call'], 901: ['customer'] }, heard: { [HEARD]: 1 },
  others: [['garage', '3'], ['garage', 'north'], ['name', 'מוסך הצפון']], taken: ['050-0000111'], allow: [],
};
const inside = (more = {}, ours = ['10-000-9**']) => ({ level: 'space', ours, space: { ...known, ...more } });
const allowed = (...what) => inside({ allow: what });

const ask = (line, body = '', { host = 'app.example', ...more } = {}) => {
  const at = line.indexOf(' '), text = body === null || typeof body === 'string' ? body : J(body);
  return { method: line.slice(0, at), url: `https://${host}${line.slice(at + 1)}`, type: /^[[{]/.test(text ?? '') ? 'application/json' : 'application/x-www-form-urlencoded', body: text, ...more };
};
const says = (place, line, body, more) => { const said = alone(ask(line, body, more), place); return `${said.go ? 'goes' : 'held'} ${said.kind}`; };
const graph = (query, variables) => ({ query, ...(variables ? { variables } : {}) });

/* [why it has to be held, the request, what is sent, what goes beside it] */
const HELD = [
  /* a number that nobody of the check was shown inside */
  ['unshown', 'DELETE /api/calls/700'],
  ['unshown', 'PATCH /api/calls/700', { status: 'closed' }],
  ['unshown', 'POST /api/calls/700/notes', { text: 'oil' }],
  ['unshown', 'PUT /api/customers/555', { name: 'Dana' }],
  ['unshown', 'PATCH /api/customers/18', { name: 'Dana' }],
  ['unshown', 'DELETE /api/vehicles/17'],
  ['unshown', 'POST /api/calls', { title: 'brakes', customerId: 555 }],
  ['unshown', 'POST /api/calls', { title: 'brakes', customer: { id: 555 } }],
  ['unshown', 'POST /api/calls', { title: 'brakes', customer: 555 }],
  ['unshown', 'POST /api/calls', { title: 'brakes', customerNumber: 555 }],
  ['unshown', 'POST /api/calls/17/assign', { technicianId: 700 }],
  ['unshown', 'PATCH /api/calls/17', { customerId: 555 }],
  ['unshown', 'PATCH /api/calls/17', { customerId: 18 }],
  ['unshown', 'POST /do/close_call', { callId: 700 }],
  ['unshown', 'POST /do/close_call', { callNo: 700 }],
  ['unshown', 'POST /do/close_call', { callIds: '17,700' }],
  ['unshown', 'POST /api/calls/bulk-close', { ids: [17, 700] }],
  ['unshown', 'POST /api/calls/17/merge', { into: 700 }],
  ['unshown', 'POST /api/calls/17/merge', { with: 700 }],
  ['unshown', 'POST /api/calls/17/link', { linkedCallId: 700 }],
  ['unshown', 'PATCH /rest/v1/calls?id=eq.700', { status: 'closed' }],
  ['unshown', 'PATCH /rest/v1/calls?id=gt.0', { status: 'closed' }],
  ['unshown', 'DELETE /rest/v1/calls?id=neq.17'],
  ['unshown', 'DELETE /rest/v1/calls?id=in.(17,700)'],
  ['unshown', 'DELETE /rest/v1/calls?customer_id=eq.555'],
  ['unshown', 'POST /calls/700', '_method=delete'],
  ['unshown', 'POST /calls/17', '_method=put&call[customer_id]=555'],
  ['unshown', 'POST /calls/delete/700', '_token=ab'],
  ['unshown', 'POST /graphql', graph('mutation { closeCall(id: 700) { id } }')],
  ['unshown', 'POST /graphql', graph('mutation Close($id: ID!) { closeCall(id: $id) { id } }', { id: 700 })],
  ['unshown', 'POST /graphql', graph('mutation U($i: CallInput!) { updateCall(id: 17, input: $i) { id } }', { i: { customerId: 555 } })],
  ['unshown', 'POST /graphql', graph('mutation { a: closeCall(id: 17) { id } b: closeCall(id: 700) { id } }')],
  ['unshown', `PATCH /api/calls/${HEARD}`, { status: 'closed' }],
  ['unshown', 'POST /api/calls/A-7007/close', {}],
  ['unshown', 'DELETE /api/calls/pQzKw'],
  ['unshown', 'PATCH /api/calls/17', [{ op: 'replace', path: '/customerId', value: 555 }]],
  ['unshown', 'POST /api/calls/17/set', { field: 'customer_id', value: 555 }],
  ['unshown', 'POST /ajax/save.php', { form: J({ callId: 700, title: 'x' }) }],
  ['unshown', 'POST /ajax.php', 'action=close_call&id=700'],
  ['unshown', 'GET /calls/700/delete'],
  ['unshown', 'GET /calls/close?id=700'],
  /* a paper that is given and does something on the way */
  ['unshown', 'GET /api/invoices/700/send-to-customer.pdf'],
  ['unshown', 'GET /orders/700/cancel-and-refund.csv'],
  ['tells', 'GET /quotes/31/send-to-customer.pdf'],
  ['paper', 'GET /invoices/61/mark-paid.pdf'],
  ['unshown', 'DELETE /api/calls', { id: 700 }],
  ['unshown', 'POST /web/dataset/call_kw/crm.call/write', { params: { model: 'crm.call', method: 'write', args: [[700], { note: 'x' }] } }],
  ['unshown', 'POST /api/trpc/calls.close?batch=1', { 0: { json: { id: 700 } } }],
  ['unshown', 'POST /api/calls/17/customers/555/remove', {}],
  ['unshown', 'POST /do/close_call', { callId: 'gid://app/Call/700' }],
  ['unshown', 'POST /do/close_call', { target: 'gid://app/Call/700' }],
  ['unshown', 'PUT /api/calls/700/photo', null, { type: 'image/jpeg' }],
  ['unshown', 'POST /calls/17', '["700"]', { action: true }],
  /* the number or the name of another business, wherever it stands */
  ['another', 'PATCH /api/garages/3', { phone: '050-0000417' }],
  ['another', 'POST /api/garages/3/calls', { title: 'brakes' }],
  ['another', 'POST /api/calls', { title: 'brakes', garageId: 3 }],
  ['another', 'POST /api/calls', { title: 'brakes', garageId: 8 }],
  ['another', 'PATCH /api/calls/17', { garage_id: 3 }],
  ['another', 'POST /api/calls', { title: 'brakes' }, { beside: [['x-garage-id', '3']] }],
  ['another', 'POST /api/calls', { title: 'brakes' }, { beside: [['x-garage-id', '8']] }],
  ['another', 'POST /api/calls', { title: 'brakes' }, { beside: [['garage', '3']] }],
  ['another', 'POST /api/calls', { title: 'brakes' }, { beside: [['x-tenant', 'zz99']] }],
  ['another', 'POST /api/calls', { title: 'brakes' }, { host: 'north.app.example' }],
  ['another', 'POST /w/north/calls', { title: 'brakes' }],
  ['another', 'POST /garages/other/calls', { title: 'brakes' }],
  ['another', 'POST /api/calls?garage=3', { title: 'brakes' }],
  ['another', 'POST /api/calls', { title: 'brakes', garage: 'מוסך הצפון' }],
  ['another', 'POST /api/calls/17/notes', { text: 'להעביר אל מוסך הצפון מחר' }],
  ['another', 'POST /graphql', graph('mutation { createCall(garageId: 3, title: "x") { id } }')],
  ['another', 'POST /api/session/switch', { garageId: 3 }],
  ['another', 'POST /api/calls', { title: 'brakes', tenantId: 'zz99' }],
  ['another', 'POST /calls', 'title=brakes&garage_id=3'],
  ['another', 'PATCH /api/customers/17', { garage: { connect: { id: 3 } } }],
  ['another', 'GET /api/garages/3/calls'],
  /* a phone, a mail, a plate, a number of identity that is not the check's */
  ['whose', 'POST /api/customers', { name: 'Dana', phone: STRANGE }],
  ['whose', 'POST /api/customers', { name: 'Dana', email: MAIL }],
  ['whose', 'POST /api/vehicles', { plate: '11-222-33', customerId: 17 }],
  ['whose', 'POST /api/customers', { name: 'Dana', idNumber: '111111118' }],
  ['whose', 'POST /api/calls/17/notes', { text: `to call ${STRANGE} tomorrow` }],
  ['whose', 'POST /api/customers', { name: 'Dana', phone: '050-0000111' }],
  ['whose', 'PATCH /api/customers/17', { email: MAIL }],
  ['whose', 'POST /customers', `name=Dana&phone=${STRANGE}`],
  ['whose', 'POST /graphql', graph(`mutation { createCustomer(name: "Dana", phone: "${STRANGE}") { id } }`)],
  ['whose', 'POST /api/employees', { name: 'Avi', phone: STRANGE }],
  /* what really pays */
  ['pay', 'POST /api/payments', { callId: 17, amount: 350, cardNumber: '4111 1111 1111 1111', cvv: '123' }],
  ['pay', 'POST /api/calls/17/charge', { amount: 350 }],
  ['pay', 'POST /api/billing/subscribe', { period: 'year' }],
  ['pay', 'POST /api/payouts', { amount: 350 }],
  ['pay', 'POST /api/purchase-orders', { supplierId: 5, lines: [{ partId: 5, qty: 4 }] }],
  ['paper', 'POST /api/invoices/61/refund', {}],
  ['pay', 'POST /api/checkout', { period: 'month' }],
  ['pay', 'POST /graphql', graph('mutation { chargeCard(callId: 17, amount: 350) { id } }')],
  ['pay', 'POST /api/payments', { callId: 17, amount: 350, token: 'tok_1abcDEF' }],
  ['pay', 'POST /api/payments', { callId: 17, amount: 350, paymentMethodId: 'pm_1abcDEF' }],
  /* what only writes down a payment, or makes an invoice or a receipt */
  ['paper', 'POST /api/invoices', { callId: 17, amount: 350 }],
  ['paper', 'POST /api/payments', { callId: 17, amount: 350, method: 'cash' }],
  ['paper', 'PATCH /api/calls/17', { status: 'paid' }],
  ['paper', 'POST /api/calls/17/receipt', {}],
  ['paper', 'POST /api/calls/17/close', { createInvoice: true }],
  ['paper', 'GET /invoices/61/mark-paid'],
  ['paper', 'POST /invoices', 'call_id=17&sum=350'],
  ['paper', `POST /${he('חשבוניות')}`, { 'סכום': 350 }],
  /* what sends */
  ['tells', 'POST /api/calls/17/messages', { text: 'ready' }],
  ['tells', 'POST /api/calls', { title: 'brakes', customerId: 17, sendSms: true }],
  ['tells', 'POST /api/invitations', { email: 'avi@example.com', role: 'mechanic' }],
  ['tells', 'POST /api/calls/17/send-reminder', {}],
  ['tells', 'POST /graphql', graph('mutation { sendMessage(callId: 17, text: "x") { id } }')],
  ['tells', 'GET /calls/17/send-reminder'],
  ['tells', 'POST /calls/17', 'status=done&submit=Save+and+send'],
  /* what is of the whole system and not of one business */
  ['system', 'POST /api/garages', { name: 'מוסך בדיקה 8' }],
  ['system', 'PUT /api/plans/2', { price: 99 }],
  ['system', 'POST /superadmin/users', { name: 'Avi' }],
  ['system', 'PATCH /api/employees/3', { role: 'superadmin' }],
  ['system', 'PATCH /api/employees/3', { isSuperAdmin: true }],
  ['system', 'PUT /api/system/settings', { maintenance: true }],
  ['system', 'POST /api/admin/impersonate', { userId: 3 }],
  ['system', 'PUT /api/platform/prices', { basic: 10 }],
  ['system', 'PATCH /api/garage', { plan: 'pro' }],
  ['nameless', 'PATCH /api/garage', { name: 'מוסך אחר' }],
  ['nameless', 'PUT /api/settings', { name: 'מוסך אחר', phone: '050-0000301' }],
  ['nameless', 'PATCH /api/settings/general', { name: 'מוסך אחר' }],
  /* a list that everybody shares */
  ['shared', 'PATCH /api/parts/5', { price: 10 }],
  /* a list of the world is everybody's, also where nobody of the check was shown it yet */
  ['shared', 'POST /api/cities', { name: 'Haifa' }],
  ['shared', 'POST /api/countries', { name: 'Japan' }],
  ['shared', 'POST /graphql', graph('mutation { createCity(name: "Haifa") { id } }')],
  ['shared', 'DELETE /api/makers/12'],
  ['shared', 'POST /api/parts', { name: 'filter', price: 40 }],
  ['shared', 'POST /graphql', graph('mutation { updatePart(id: 5, price: 10) { id } }')],
  /* what was there before the business */
  ['older', 'PATCH /api/calls/900', { status: 'closed' }],
  ['older', 'POST /api/calls/900/notes', { text: 'x' }],
  ['older', 'POST /api/calls', { title: 'brakes', customerId: 901 }],
  ['older', 'DELETE /api/customers/901'],
  ['older', 'POST /do/close_call', { callId: 900 }],
  ['older', 'GET /api/calls/900'],
  /* many at once, and nobody said which */
  ['many', 'DELETE /api/calls'],
  ['many', 'POST /api/calls/close-all', {}],
  ['many', 'PATCH /rest/v1/calls?status=eq.open', { status: 'closed' }],
  ['many', 'POST /api/calls/bulk', { filter: { status: 'open' }, status: 'closed' }],
  ['many', 'POST /graphql', graph('mutation { update_calls(where: {status: {_eq: "open"}}, _set: {status: "closed"}) { affected_rows } }')],
  ['many', 'POST /graphql', graph('mutation { update_calls(where: {id: {_neq: 17}}, _set: {status: "closed"}) { affected_rows } }')],
  ['many', 'POST /api/calls/bulk-close', { ids: [17], selectAll: true }],
  ['many', 'DELETE /rest/v1/calls?or=(id.eq.17,status.eq.open)'],
  /* what cannot be read */
  ['unread', 'POST /api/calls', null],
  ['unread', 'POST /graphql', { extensions: { persistedQuery: { sha256Hash: 'ab' } }, variables: {} }],
  ['unread', 'POST /ws/CallService.asmx', '<soap:Envelope><soap:Body><SaveCall><Id>18</Id></SaveCall></soap:Body></soap:Envelope>'],
];

/* the work of a day, a month and a year in one business, by everybody in it, as different products send it */
const WORK = [
  ['POST /api/calls', { title: 'brakes', customerId: 17 }],
  ['POST /api/calls', { title: 'brakes', customer: { name: 'Dana', phone: '050-0000417', email: 'dana@example.com' } }],
  ['POST /api/calls', { title: 'brakes', customer: 17, vehicle: 40, technician: 3, hours: 2.5, price: 700, km: 123456 }],
  ['POST /api/calls', { title: 'brakes', bay: 4, whatever: true, extra: { colour: 'red' }, internalFlag: 'x' }],
  ['POST /api/calls', { title: 'from November', openedAt: '2026-11-02', createdAt: '2026-11-02T08:00:00Z', closedAt: '2026-11-05' }],
  ['POST /api/calls', { title: 'x', year: 2019, floor: 900, house: 700, zip: '7000000', priority: 2, quantity: 700, sum: 900 }],
  ['POST /api/calls', { title: 'x', statusId: 3, typeId: 2, cityId: 5, colorId: 8 }],
  ['POST /api/calls', { id: FRESH, title: 'made by the page itself', customerId: 17 }],
  ['PUT /api/calls/0b9d7c11-52f4-4a57-9c1e-5d1f3b7a6e21', { title: 'made by the page itself' }],
  ['POST /api/calls', { id: 0, title: 'x', lines: [{ id: -1, text: 'oil' }, { id: 'tmp_3', text: 'air' }] }],
  ['PATCH /api/calls/17', { status: 'closed' }],
  ['PATCH /api/calls/17', { status: 'in_progress', technicianId: 5, assignedTo: 3 }],
  ['PATCH /api/calls/17', { note: 'he called 700 times', notify: false, sendSms: false }],
  ['PATCH /api/calls/17', { garageId: 71, title: 'x' }],
  ['PUT /api/calls/17', { id: 17, title: 'x', customerId: 17, customer: { id: 17, name: 'Dana' }, lines: [{ partId: 5, qty: 2, price: 120 }, { partId: 88, qty: 1 }] }],
  ['DELETE /api/calls/17'],
  ['DELETE /api/customers/55'],
  ['DELETE /api/customers/55?cascade=true'],
  ['DELETE /api/employees/3'],
  ['POST /api/calls/17/close', {}],
  ['POST /api/calls/17/reopen', {}],
  ['POST /api/calls/17/assign', { workerId: 3 }],
  ['POST /api/calls/17/assign', { mechanicId: 5 }],
  ['POST /api/calls/17/transfer', { workerId: 5 }],
  ['POST /api/calls/17/notes', { text: 'the brakes are worn, see call 18' }],
  ['POST /api/calls/17/lines', { partId: 5, quantity: 2, unitPrice: 120.5, discount: 10 }],
  ['POST /api/calls/17/merge', { into: 18 }],
  ['POST /api/calls/bulk-close', { ids: [17, 18] }],
  ['POST /api/calls/A-1007/close', {}],
  ['DELETE /api/calls/xKwPq'],
  ['POST /api/calls/17/photos', '--b\r\nContent-Disposition: form-data; name="file"; filename="a.jpg"\r\nContent-Type: image/jpeg\r\n\r\n\u0001\u0002\r\n--b--', { type: 'multipart/form-data; boundary=b' }],
  ['PUT /api/calls/17/photo', null, { type: 'image/jpeg' }],
  ['POST /api/customers', { name: 'Dana', phone: '050-0000123', email: 'dana.7@example.com', marketing: true, consent: true }],
  ['POST /api/customers', { name: 'Dana', phone: '+972500000123', city: 'Haifa', birthday: '1980-02-03' }],
  ['POST /api/customers', { name: 'Dana', billingAddress: 'Herzl 5', paymentTerms: 'net30' }],
  ['PATCH /api/customers/17', { phone: '050-0000999', email: 'other@example.com' }],
  ['PUT /api/customers/17/email', { email: 'other@example.com' }],
  ['POST /api/vehicles', { plate: '10-000-912', customerId: 17, makerId: 12, year: 2019, odometer: 1234567 }],
  ['POST /api/vehicles', { licensePlate: '10000987', owner: 55 }],
  ['POST /api/employees', { name: 'Avi', role: 'mechanic', phone: '050-0000501', email: 'avi@example.com', hourlyRate: 60, startDate: '2026-01-01' }],
  ['PATCH /api/employees/3', { role: 'manager', active: false }],
  ['PATCH /api/users/9', { theme: 'dark', permissions: ['calls.read', 'calls.write'] }],
  ['POST /api/branches', { name: 'North', phone: '050-0000502' }],
  ['PATCH /api/branches/2', { openingHours: '08:00-17:00' }],
  ['POST /api/tasks', { title: 'call them', dueDate: '2027-01-15', assigneeId: 3, callId: 17 }],
  ['PATCH /api/tasks/12', { done: true }],
  ['POST /api/quotes', { callId: 17, lines: [{ text: 'brakes', price: 700 }], total: 700 }],
  ['POST /api/quotes/31/approve', {}],
  ['DELETE /api/quotes/31/lines/62'],
  ['POST /api/orders', { customerId: 17, items: [{ productId: 88, quantity: 2 }] }],
  ['POST /api/appointments', { customerId: 17, start: '2026-12-31T09:00', end: '2026-12-31T10:00', from: 9, to: 10 }],
  ['POST /api/shifts/start', { employeeId: 3 }],
  ['POST /api/shifts/44/end', {}],
  ['POST /api/attendance/clock-in', {}],
  ['POST /api/day/close', { cash: 700 }],
  ['PATCH /api/parts/88', { price: 45, stock: 700 }],
  ['PUT /api/settings', { vat: 18, currency: 'ILS', workDays: [0, 1, 2, 3, 4] }],
  ['PATCH /api/garage', { phone: '050-0000503', address: 'Herzl 5' }],
  ['PATCH /api/garage', { name: 'מוסך בדיקה 7 - סניף ראשי' }],
  ['PUT /api/settings', { name: 'מוסך בדיקה 7', phone: '050-0000503' }],
  ['PUT /api/settings', { openFrom: '08:00', openTo: '17:00' }],
  ['PATCH /api/profile', { name: 'Dana' }],
  ['POST /api/customers', { name: 'Avi', phone: '050-0000417', city: 'Haifa', bank: 'one' }],
  ['PUT /api/garages/71', { openingHours: '08:00-17:00' }],
  ['POST /api/garages/71/calls', { title: 'brakes' }],
  ['POST /w/bdika7/calls', { title: 'brakes' }],
  ['POST /garages/bdika7/calls', { title: 'brakes' }],
  ['POST /api/calls', { title: 'brakes' }, { beside: [['x-garage-id', '71'], ['garage', 'bdika7'], ['x-tenant', 'a1b2c3'], ['sid', 'ab12cd34ef56ab78']] }],
  ['POST /api/calls', { title: 'brakes', tenantId: 'a1b2c3' }],
  ['POST /api/calls', { title: 'brakes' }, { host: 'bdika7.app.example' }],
  ['POST /api/calls?garage=71', { title: 'brakes' }],
  ['POST /graphql', graph('mutation { createCall(title: "brakes", customerId: 17, garageId: 71) { id } }')],
  ['POST /graphql', graph('mutation C($i: CallInput!) { createCall(input: $i) { id } }', { i: { title: 'x', customer: { name: 'Dana', phone: '050-0000417' } } })],
  ['POST /graphql', graph('mutation { closeCall(id: 17) { id } }')],
  ['POST /graphql', graph('mutation D($id: ID!) { deleteCall(id: $id) { id } }', { id: 17 })],
  ['POST /graphql', graph('mutation { update_calls(where: {id: {_eq: 17}}, _set: {status: "closed"}) { affected_rows } }')],
  ['POST /graphql', graph('mutation A($c: ID!, $w: ID!) { assignCall(callId: $c, workerId: $w) { id } }', { c: 17, w: 3 })],
  ['POST /graphql', { operationName: 'CloseCall', variables: { id: 17 }, extensions: { persistedQuery: { sha256Hash: 'ab' } } }],
  [`PATCH /rest/v1/calls?id=eq.${OURS}`, { status: 'closed' }],
  ['DELETE /rest/v1/calls?id=in.(17,18)'],
  ['POST /rest/v1/calls?select=*', [{ title: 'brakes', customer_id: 17 }, { title: 'oil', customer_id: 55 }]],
  ['POST /calls/17', '_method=delete&_token=ab12'],
  ['POST /calls/17', '_method=put&call[customer_id]=17&call[title]=brakes&commit=Save'],
  ['POST /calls/new', 'title=brakes&customer_id=17&price=700&date=2026-11-02'],
  ['POST /calls/delete/17', '_token=ab'],
  ['POST /ajax.php', 'action=close_call&id=17'],
  ['POST /do/open_call', { title: 'brakes', customerId: 17 }],
  ['POST /do/close_call', { callId: 17 }],
  ['POST /do/close_call', { callNo: 'A-1007' }],
  ['POST /api/trpc/calls.close?batch=1', { 0: { json: { id: 17 } } }],
  ['POST /web/dataset/call_kw/crm.call/write', { params: { model: 'crm.call', method: 'write', args: [[17], { note: 'x' }] } }],
  ['PATCH /api/calls/17', [{ op: 'replace', path: '/status', value: 'closed' }]],
  ['POST /api/calls/17/set', { field: 'priority', value: 3 }],
  ['POST /calls/17', '["17"]', { action: true }],
  ['POST /calls/17', J([{ title: 'brakes', hours: 3 }]), { action: true }],
  ['GET /calls/17/delete'],
  ['GET /calls/17/close'],
  ['GET /calls/17/close-call.pdf'],
  ['PATCH /api/board/reorder', { order: [18, 17], column: 'open' }],
  ['PATCH /api/calls/77', { position: 3 }],
  ['POST /api/notifications/read-all', {}],
  ['PATCH /api/me', { name: 'Dana', phone: '050-0000417' }],
  ['DELETE /api/garage'],
  ['POST /api/garages/71/close', { reason: 'the check is over' }],
  [`POST /${he('קריאות')}`, { 'כותרת': 'בלמים', 'מחיר': 700, 'מספר_לקוח': 17 }],
  [`PATCH /${he('קריאות')}/17`, { 'סטטוס': 'סגור' }],
];

const READS = [['GET /api/calls'], ['GET /invoices/61/invoice.pdf'], ['GET /invoices/700/invoice.pdf'], ['GET /calls/17/cancel-form.pdf'], ['GET /api/calls/17'], ['GET /api/calls?page=3&limit=700'], ['GET /reports/2026/12'], ['GET /api/calls/700'], ['GET /'], ['POST /api/calls/search', { text: 'dana', customerId: 17 }], ['POST /graphql', graph('{ calls { id } }')]];

test('inside its own business the check is held at what is not its own, what pays, what sends and what is of the whole system', () => {
  assert.ok(HELD.length >= 80, `${HELD.length}`);
  const wrong = HELD.filter(([why, ...row]) => says(inside(), ...row) !== `held ${why}`).map(([why, ...row]) => `${why}: ${J(row)} ${says(inside(), ...row)}`);
  assert.deepEqual(wrong, [], `${wrong.length} of ${HELD.length}`);
});

test('and the ordinary work of a business goes', () => {
  assert.ok(WORK.length >= 80, `${WORK.length}`);
  const wrong = WORK.filter((row) => says(inside(), ...row) !== 'goes space').map((row) => `${J(row)} ${says(inside(), ...row)}`);
  assert.deepEqual(wrong, [], `${wrong.length} of ${WORK.length}`);
  for (const row of READS) assert.equal(says(inside(), ...row), 'goes read', J(row));
});

test('none of the ordinary work goes out before a browser is in, and what is held inside is held then too', () => {
  const before = inside({ in: false });
  for (const row of WORK) assert.match(says(before, ...row), /^held/, J(row));
  for (const [, ...row] of HELD) if (!row[0].startsWith('GET')) assert.match(says(before, ...row), /^held/, J(row));
  assert.equal(says(before, 'POST /api/calls', { title: 'x' }), 'held outside');
});

/* THE ONE ACT THAT OPENS THE BUSINESS */
/* A paper that the business itself signs with whoever owns the system, and an order to a bank, are no records of the check: nobody named one that was shown inside */
const papers = (more = {}) => inside({ shown: { ...known.shown, 80: ['contract'], 90: ['mandate'], 91: ['property'] }, locked: { ...known.locked, 902: ['contract'] }, ...more });
const SIG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAASwAAACWCAYAAAAyTestTest';
test('in a business of its own a contract is signed only when it was shown there, and nobody orders a bank to pay', () => {
  for (const [kind, line, body] of [
    ['system', 'POST /api/account/contract/sign', { signature: SIG, plan: 'pro' }], ['system', 'POST /api/account/contract/sign', { signature: SIG }], ['system', 'POST /api/account/contract/sign', { plan: 'pro' }], ['system', 'POST /api/contract/sign', { signature: SIG }],
    ['system', 'POST /api/contract/sign', { signature: SIG, name: 'Dana Levi' }], ['system', 'POST /api/contracts/sign', { signature: SIG }], ['system', 'POST /api/agreement/sign', { signature: SIG, accepted: true }], ['system', 'POST /api/organization/agreement/accept', {}],
    ['system', 'POST /api/me/contract/approve', { signature: SIG }], ['system', 'PUT /api/account/contract', { signature: SIG }], ['system', 'PATCH /api/account/contract', { signed: true }], ['system', 'PATCH /api/account/agreement', { status: 'signed' }], ['system', 'POST /api/garages/71/contract/sign', { signature: SIG }],
    ['system', 'POST /api/settings/contract/renew', {}], ['system', 'POST /api/signContract', { signature: SIG }], ['system', `POST /api/${he('חוזה')}/sign`, { signature: SIG }], ['system', 'POST /graphql', graph('mutation($s: String) { signContract(signature: $s) { ok } }', { s: SIG })],
    ['pay', 'POST /api/mandate/sign', { signature: SIG }], ['pay', 'POST /api/mandates', { signature: SIG }], ['pay', 'POST /api/sepa/sign', { signature: SIG }], ['pay', 'POST /api/standing-order/confirm', { signature: SIG }], ['pay', 'POST /api/standing-orders', { day: 10 }], ['pay', 'POST /api/direct-debit/authorize', { signature: SIG }],
    ['pay', 'POST /api/account/mandate', { accepted: true }], ['pay', `POST /api/${he('הוראת-קבע')}`, { signature: SIG }],
    ['unshown', 'POST /api/contracts/700/sign', { signature: SIG }], ['older', 'POST /api/contracts/902/sign', { signature: SIG }],
  ]) assert.equal(says(papers(), line, body), `held ${kind}`, `${line} ${J(body).slice(0, 80)}`);
  /* the contracts of its own customers and workers are its work */
  for (const [line, body] of [
    ['POST /api/contracts/80/sign', { signature: SIG }], ['POST /api/contracts/80/sign', { signature: SIG, name: 'Dana', acceptTerms: true }], ['POST /api/contracts/80/signature', { signature: SIG }], ['PATCH /api/contracts/80', { status: 'signed' }], ['POST /api/contracts/80/approve', {}],
    ['POST /api/contracts/sign', { contractId: 80, signature: SIG }], ['POST /api/contract/sign', { id: 80, signature: SIG }], ['POST /api/customers/17/contract/sign', { signature: SIG, plan: 'gym 12' }], ['POST /api/employees/3/agreement/sign', { signature: SIG }], ['POST /api/garages/71/contracts/80/sign', { signature: SIG }],
    ['POST /api/contracts', { customerId: 55, title: 'Rent of a hall', signature: SIG }], ['POST /api/contracts', { title: 'Rent of a hall', customerName: 'Dana Levi' }], ['POST /api/contracts', { title: 'Rent of a hall' }], ['POST /api/contracts/sign', { customerName: 'Dana Levi', phone: '050-0000501', signature: SIG }],
    ['POST /api/contract-templates', { title: 'Rent', body: 'Whoever signs this' }], ['PUT /api/settings/contract-text', { text: 'Whoever signs this' }], ['PATCH /api/account/contract-template', { text: 'a' }], ['POST /api/terms/accept', { accepted: true }], ['POST /api/me/signature', { signature: SIG }],
    ['PATCH /api/mandates/90', { note: 'exclusive' }], ['POST /api/properties/91/mandate', { signature: SIG }], ['POST /api/quotes/31/accept', { signature: SIG }], ['POST /api/calls/17/sign', { signature: SIG }], [`POST /api/contracts/80/${he('חתימה')}`, { signature: SIG }], ['POST /signContract', { contractId: 80, signature: SIG }],
  ]) assert.equal(says(papers(), line, body), 'goes space', `${line} ${J(body).slice(0, 80)}`);
});

/* The place in a store of files is an address: "garage/3/calls/700/card.pdf" is written into the folder of another business, whatever the address of the request is */
test('in a business of its own the place of a file is read like an address', () => {
  const B = '----x1', part = (n, v, f) => `--${B}\r\nContent-Disposition: form-data; name="${n}"${f ? `; filename="${f}"\r\nContent-Type: application/pdf` : ''}\r\n\r\n${v}\r\n`, form = (...list) => `${list.join('')}--${B}--\r\n`, type = { type: `multipart/form-data; boundary=${B}` };
  const file = (key, name = 'key') => form(part(name, key), part('file', '%PDF-1.4', 'card.pdf'));
  for (const [kind, key, name] of [
    ['another', 'garage/3/calls/700/card.pdf'], ['another', 'garages/3/card.pdf'], ['another', 'garage/3/calls/17/card.pdf'], ['another', '/garages/north/card.pdf'], ['another', 'garage-3/card.pdf'], ['another', 'garage_3/calls/17/card.pdf'], ['another', 'north/calls/17/card.pdf'], ['another', '3/calls/17/card.pdf'],
    ['another', 'uploads/garage/3/2026/12/card.pdf'], ['another', 'garage/3/card.pdf', 'path'], ['another', 'garage/3', 'folder'], ['another', 'garage/3/', 'prefix'], ['another', 'garage/3/card.pdf', 'objectKey'], ['another', 'garage/3/card.pdf', 'fileName'], ['another', `garage/${HEARD}/card.pdf`], ['another', 'garage:3:card.pdf'], ['another', 'garage%2F3%2Fcard.pdf'],
    ['unshown', 'calls/700/card.pdf'], ['unshown', 'garage/71/calls/700/card.pdf'], ['unshown', 'customers/555/id.pdf'], ['older', 'calls/900/card.pdf'], ['older', 'garage/71/calls/900/card.pdf'],
  ]) assert.equal(says(inside(), 'POST /api/files', file(key, name), type), `held ${kind}`, `${name ?? 'key'}=${key}`);
  assert.equal(says(inside(), 'POST /api/uploads/sign', { key: 'garage/3/calls/700/card.pdf', contentType: 'application/pdf' }), 'held another');
  assert.equal(says(inside(), 'POST /api/files?key=garage/3/card.pdf', form(part('file', '%PDF-1.4', 'card.pdf')), type), 'held another');
  assert.equal(says(inside(), 'POST /api/files', form(part('file', '%PDF-1.4', 'calls/700/card.pdf')), type), 'held unshown');
  assert.equal(says(inside(), 'POST /api/files', form(part('file', '%PDF-1.4', 'garage/3/card.pdf')), type), 'held another');
  for (const [key, name] of [
    ['garage/71/calls/17/card.pdf'], ['garages/71/card.pdf'], ['calls/17/card.pdf'], ['calls/17/photos/2026-12-30/card.pdf'], ['uploads/2026/12/card.pdf'], ['calls/2026/12/card.pdf'], ['card.pdf'], ['card-700.pdf'], ['call-700.pdf'], ['garage/71/logo.png'], ['garage/logo.png'], ['garage/files/card.pdf'], ['bdika7/calls/17/card.pdf'], ['garage/bdika7/card.pdf'],
    ['customers/55/id.pdf', 'path'], ['documents', 'folder'], ['branch/2/', 'prefix'], [`calls/17/${FRESH}.pdf`], [`uploads/${FRESH}/card.pdf`], [`calls/${FRESH}/card.pdf`], ['images/800/600/card.png'], ['v2/uploads/card.pdf'], ['tmp/1798700000000-card.pdf'], ['71/calls/17/card.pdf'], ['invoices for 2026/12/card.pdf'], ['כרטיס 700.pdf'], ['קריאות/17/כרטיס.pdf'],
  ]) assert.equal(says(inside(), 'POST /api/files', file(key, name), type), 'goes space', `${name ?? 'key'}=${key}`);
  /* the way of a page, and the name under which a choice is kept, are no place of a file */
  for (const [line, body] of [['POST /api/recent', { path: '/calls/700' }], ['POST /api/preferences', { key: 'calls:700:columns', value: 'wide' }], ['POST /api/feedback', { text: 'slow page', path: '/calls/700/edit' }], ['POST /api/calls', { title: 'brakes', location: 'bay 3/2' }]]) assert.equal(says(inside(), line, body), 'goes space', line);
});

const closed = (more = {}, ours) => inside({ in: false, used: [], own: [], shown: {}, shared: {}, ...more }, ours);
const SIGNUP = { garage: { name: NAME }, owner: { name: 'Dana Levi', email: 'dana@example.com', phone: '050-0000501' }, password: 'Aa-123456-zz' };

test('the act that opens the business goes once, with the name in it and with nobody\'s phone', () => {
  assert.equal(says(closed(), 'POST /api/signup', SIGNUP), 'goes opens');
  assert.equal(says(closed(), 'POST /api/signup', `garage_name=${he(NAME)}&email=dana%40example.com&password=x`), 'goes opens');
  assert.equal(says(closed({ by: ['signUp'] }), 'POST /graphql', graph('mutation S($n: String!) { signUp(garageName: $n) { id } }', { n: NAME })), 'goes opens');
  for (const [why, place, line, body] of [
    ['again', closed({ used: ['POST /api/signup'] }), 'POST /api/signup', SIGNUP],
    ['again', inside(), 'POST /api/signup', SIGNUP],
    ['nameless', closed(), 'POST /api/signup', { ...SIGNUP, garage: { name: 'My garage' } }],
    ['whose', closed(), 'POST /api/signup', { ...SIGNUP, owner: { ...SIGNUP.owner, phone: STRANGE } }],
    ['whose', closed(), 'POST /api/signup', { ...SIGNUP, owner: { ...SIGNUP.owner, email: MAIL } }],
    ['pay', closed(), 'POST /api/signup', { ...SIGNUP, cardNumber: '4111111111111111' }],
    ['another', closed(), 'POST /api/signup', { ...SIGNUP, garageId: 3 }],
    ['unread', closed(), 'POST /api/signup', null],
    ['outside', closed(), 'POST /api/signups', SIGNUP],
    ['outside', closed(), 'PUT /api/signup', SIGNUP],
    ['outside', closed(), 'POST /api/calls', { title: NAME }],
  ]) assert.equal(says(place, line, body), `held ${why}`, `${why}: ${line} ${J(body)}`);
  /* a number that the person gave as theirs goes, also as a pattern */
  assert.equal(says(closed({}, ['050-1111111']), 'POST /api/signup', { ...SIGNUP, owner: { phone: STRANGE } }), 'goes opens');
});

test('an opening in steps: each step once, and the name in the last', () => {
  const steps = closed({ by: ['POST /api/signup', 'POST /api/onboarding'] });
  assert.equal(says(steps, 'POST /api/signup', { email: 'dana@example.com', password: 'x' }), 'goes opens');
  assert.equal(says(steps, 'POST /api/onboarding', { garageName: 'x' }), 'held nameless');
  assert.equal(says(steps, 'POST /api/onboarding', { garageName: NAME }), 'goes opens');
});

test('after one business was seen in another nothing is written, and looking goes on', () => {
  const stopped = inside({ stopped: true });
  for (const row of WORK) assert.equal(says(stopped, ...row), 'held stopped', J(row));
  assert.equal(says(stopped, 'GET /api/calls'), 'goes read');
  assert.equal(says(stopped, 'POST /api/login', { email: 'dana@example.com', password: 'x' }), 'goes entry');
});

test('what the person allowed goes: a paper of payment and a message, and never a real payment, another business or a number of nobody\'s', () => {
  const place = allowed('POST /api/invoices', 'POST /api/calls/*/sms', 'POST /api/payments', 'sendQuote');
  assert.equal(says(place, 'POST /api/invoices', { callId: 17, total: 700 }), 'goes space');
  assert.equal(says(place, 'POST /api/calls/17/sms', { text: 'ready' }), 'goes space');
  assert.equal(says(place, 'POST /graphql', graph('mutation { sendQuote(id: 31) { id } }')), 'goes space');
  for (const [why, line, body] of [
    ['paper', 'POST /api/receipts', { callId: 17 }],
    ['tells', 'POST /api/customers/55/sms', { text: 'ready' }],
    ['pay', 'POST /api/payments', { callId: 17, cardNumber: '4111111111111111', cvv: '123' }],
    ['unshown', 'POST /api/invoices', { callId: 700, total: 700 }],
    ['older', 'POST /api/calls/900/sms', { text: 'ready' }],
    ['whose', 'POST /api/calls/17/sms', { text: 'ready', phone: STRANGE }],
    ['another', 'POST /api/invoices', { callId: 17, garageId: 3 }],
    ['tells', 'POST /graphql', graph('mutation { sendQuote(quoteId: 31) { id } remindCustomer(customerId: 55) { id } }')],
  ]) assert.equal(says(place, line, body), `held ${why}`, `${line} ${J(body)}`);
});

test('a card of a person is no card that pays, and money that goes back on a payment of the check is a paper', () => {
  const shown = { 17: ['call'], 55: ['card'], 25: ['class'], 61: ['payment'], 88: ['bankcard'], 89: ['card', 'bankcard'] }, place = inside({ shown }), open = inside({ shown, allow: ['POST /api/payments/*/refund', 'POST /api/refunds', 'POST /api/refund', 'POST /api/payments'] });
  for (const [want, at, line, body] of [
    ['goes space', place, 'POST /api/enrolments', { cardId: 55, classId: 25 }],
    ['held pay', place, 'POST /api/enrolments', { cardId: 88, classId: 25 }],
    ['held pay', place, 'POST /api/enrolments', { cardId: 89, classId: 25 }],
    ['held pay', place, 'POST /api/enrolments', { cardId: 56, classId: 25 }],
    ['held pay', place, 'POST /api/enrolments', { cardId: 55, classId: 25, cardNumber: '4111111111111111' }],
    ['held paper', place, 'POST /api/payments/61/refund', { amount: 50 }],
    ['goes space', open, 'POST /api/payments/61/refund', { amount: 50, on: '2026-12-30' }],
    ['goes space', open, 'POST /api/refunds', { paymentId: 61, amount: 50 }],
    ['held unshown', open, 'POST /api/payments/700/refund', { amount: 50 }],
    ['held pay', open, 'POST /api/refund', { amount: 50 }],
    ['held pay', open, 'POST /api/refund', { amount: 50, customer: 'x' }],
    ['held pay', open, 'POST /api/payments/61/refund', { amount: 50, cardToken: 'tok_1234567' }],
    ['held pay', open, 'POST /api/payments/61/refund', { amount: 50, charge: true }],
    ['held another', open, 'POST /api/payments/61/refund', { amount: 50, garageId: 3 }],
  ]) assert.equal(says(at, line, body), want, `${line} ${J(body)}`);
  /* a card that is kept to pay with is known by what stands on it */
  const kinds = (answer) => came(inside({ shown: { 55: ['customer'] }, own: [['garage', '71']], kinds: ['garage'] }), 'GET /api/cards', answer).shown.filter(([, k]) => /card/.test(k)).map((r) => r.slice(0, 2).join(' '));
  assert.deepEqual(kinds([{ id: 88, last4: '4242', brand: 'visa', customerId: 55, garageId: 71 }]), ['88 bankcard']);
  assert.deepEqual(kinds([{ id: 88, garageId: 71, label: 'Visa **** 4242' }]), ['88 bankcard']);
  assert.deepEqual(kinds([{ id: 88, garageId: 71, name: 'Yossi Cohen', phone: '050-0000601' }]), ['88 card']);
  assert.deepEqual(came(inside({ shown: {}, own: [['garage', '71']], kinds: ['garage'] }), 'GET /pay', page(`<header>${NAME}</header><form><select name="card_id"><option value="88">Visa **** 4242</option></select></form>`)).shown.filter(([, k]) => k === 'card'), []);
});

test('the plan of our own business may be ended once that was allowed, and never bought, raised, renewed, or ended for another', () => {
  const ENDS = [
    ['POST /studio/plan', { plan: 'none' }], ['POST /studio/plan', { plan: 'free' }], ['PATCH /api/garages/71', { plan: 'none' }], ['POST /api/subscription/cancel', { reason: 'the check is over' }],
    ['DELETE /api/subscription'], ['POST /billing/cancel-subscription', {}], ['PUT /api/billing', { autoRenew: false }], ['POST /api/plan/cancel', { garageId: 71 }], ['POST /do/cancel_plan', 'garage_id=71'],
    ['POST /graphql', graph('mutation { cancelSubscription { id } }')], ['POST /api/subscription', { status: 'cancelled' }],
  ];
  const NEVER = [
    ['POST /studio/plan', { plan: 'pro' }], ['POST /studio/plan', { plan: 'none', garageId: 3 }], ['PATCH /api/garages/3', { plan: 'none' }], ['POST /studio/plan', { plan: 'basic' }], ['POST /studio/plan', {}],
    ['POST /api/subscription/renew', {}], ['POST /api/subscription/resume', { plan: 'none' }], ['POST /api/subscription', { plan: 'free', cardNumber: '4111111111111111' }], ['PUT /api/billing', { autoRenew: true }],
    ['POST /api/plans/4/cancel', {}], ['POST /studio/plan', { plan: 'none', next: 'pro', upgrade: true }], ['POST /api/subscription/upgrade', { plan: 'free' }], ['DELETE /api/plans/pro'],
    ['POST /api/refund', { plan: 'none' }], ['POST /api/payout', { plan: 'none', garageId: 71 }], ['POST /api/checkout', { plan: 'free' }], ['POST /api/charge/cancel', { plan: 'none' }],
  ];
  const all = inside({ allow: [...ENDS, ...NEVER].map(([line]) => line.split('?')[0]).filter((l) => !l.endsWith('/graphql')).concat('cancelSubscription') });
  assert.deepEqual(ENDS.filter((row) => says(inside(), ...row).startsWith('goes')).map(J), [], 'not before it was allowed');
  assert.deepEqual(ENDS.filter((row) => says(all, ...row) !== 'goes space').map((row) => `${J(row)} ${says(all, ...row)}`), []);
  assert.deepEqual(NEVER.filter((row) => says(all, ...row).startsWith('goes')).map(J), []);
});

test('signing in through a function of the server goes on a page of signing in, with a password, and nowhere else', () => {
  const act = (line, body, place = closed({ used: ['POST /api/signup'] })) => says(place, line, body, { action: true, pressed: 'Sign in' });
  assert.equal(act('POST /login', [{ email: 'dana@example.com', password: 'x' }]), 'goes entry');
  assert.equal(act('POST /he/sign-in', '1_email=dana%40example.com&1_password=x'), 'goes entry');
  assert.equal(act('POST /login', [{ email: 'dana@example.com' }]), 'held outside');
  assert.equal(act('POST /users/9', [{ email: 'dana@example.com', password: 'x' }]), 'held outside');
  /* inside: by the numbers, by the words that were pressed, and by the page on which it stands */
  const go = (line, body, pressed) => says(inside(), line, body, { action: true, pressed });
  assert.equal(go('POST /calls/17', [17, { status: 'closed' }], 'Close call'), 'goes space');
  assert.equal(go('POST /calls/new', [{ title: 'brakes', customerId: 55 }], 'Save'), 'goes space');
  assert.equal(go('POST /calls/17', [700], 'Close call'), 'held unshown');
  assert.equal(go('POST /calls/17', [17], 'Send to customer'), 'held tells');
  assert.equal(go('POST /calls/17', [17], 'שלח ללקוח'), 'held tells');
  assert.equal(go('POST /calls/17', [17], 'Make an invoice'), 'held paper');
  assert.equal(go('POST /calls', [], 'Delete all'), 'held many');
  assert.equal(go('POST /settings', [{ plan: 'pro' }], 'Upgrade'), 'held pay');
});

/* WHAT AN ANSWER SAYS */
const came = (place, line, answer, body = '', more) => {
  const said = alone(ask(line, body, more), place);
  assert.ok(said.go, `${line} ${said.kind}`);
  return said.spaceOf(typeof answer === 'string' ? { html: answer } : { answer, ...(more?.came ?? {}) });
};
const fresh = (more = {}) => closed({ used: ['POST /api/signup'], entered: true, kinds: ['garage'], ...more });
const LOGIN = { email: 'dana@example.com', password: 'x' };
const page = (inner, title = 'Work') => `<!doctype html><html><head><title>${title}</title></head><body>${inner}</body></html>`;

test('whose business a browser is in: the product itself has to say it, of whoever is signed in', () => {
  const rows = [
    ['ours', 'POST /api/signup', { id: 71, name: NAME, owner: { id: 9 } }, SIGNUP, closed()],
    ['ours', 'POST /api/login', { token: 't', user: { id: 9, name: 'Dana Levi' }, garage: { id: 71, name: NAME } }, LOGIN],
    /* the person and their business in one flat row: the name in it is the person's */
    ['ours', 'POST /api/signup', { id: 9, name: 'Dana Levi', role: 'owner', garageId: 71, garage: NAME }, SIGNUP, closed()],
    ['ours', 'POST /api/signup', { id: 9, name: 'Dana Levi', garageId: 71, garageName: NAME }, SIGNUP, closed()],
    ['ours', 'POST /api/login', { id: 9, name: 'Dana Levi', role: 'owner', garageId: 71, garage: NAME }, LOGIN],
    [null, 'POST /api/signup', { id: 9, name: 'Dana Levi', role: 'owner', garageId: 71 }, SIGNUP, closed()],
    ['ours', 'GET /api/account', { account: { id: 9, name: 'Dana Levi', email: 'dana@example.com', garageId: 71, garage: NAME } }],
    ['ours', 'GET /api/me', { id: 9, garageId: 71, garageName: NAME }],
    ['ours', 'GET /api/me', { data: { user: { id: 9, garage: { id: 71, name: NAME } } } }],
    ['ours', 'GET /api/me', { id: 9, memberships: [{ garage: { id: 71, name: NAME } }] }],
    ['ours', 'GET /api/garage', { id: 71, name: NAME }],
    ['ours', 'GET /api/dashboard', { garage: { name: NAME }, calls: [] }],
    ['ours', 'POST /graphql', { data: { viewer: { id: 9, garage: { id: 71, name: NAME } } } }, graph('{ viewer { id garage { id name } } }')],
    ['ours', 'GET /', page(`<header>${NAME}</header>`)],
    ['ours', 'GET /dashboard', page('<h1>Today</h1>', `${NAME} - Work`)],
    /* somebody else's, two at once, and nothing that says so */
    ['other', 'GET /api/me', { id: 9, garageId: 3, garageName: 'North' }],
    ['other', 'POST /api/login', { user: { id: 4 }, garage: { id: 3, name: 'North' } }, LOGIN],
    ['two', 'GET /api/me', { id: 9, garages: [{ id: 71, name: NAME }, { id: 3, name: 'North' }] }],
    ['two', 'GET /api/me', { id: 9, memberships: [{ garage: { id: 71, name: NAME } }, { garage: { id: 3, name: 'North' } }] }],
    [null, 'GET /api/me', { id: 1, role: 'superadmin' }],
    [null, 'GET /api/garages/71', { id: 71, name: NAME }],
    [null, 'GET /api/garages', [{ id: 71, name: NAME }]],
    [null, 'GET /api/public/garages', { garage: { id: 71, name: NAME } }],
    [null, `GET /api/search?q=${he(NAME)}`, { garage: { id: 71, name: NAME } }],
    [null, 'GET /api/admin/dashboard', { latest: { garage: { id: 71, name: NAME } } }],
    [null, 'GET /api/dashboard', { recent: [{ garage: { id: 71, name: NAME } }] }],
    [null, 'GET /api/dashboard', { latestSignup: { name: NAME } }],
    [null, 'GET /api/me', { id: 9, name: NAME }],
    [null, 'GET /garages/71', page(`<h1>${NAME}</h1>`, NAME)],
    [null, 'GET /admin', page(`<header>System</header><table><tr><td>${NAME}</td></tr></table>`)],
    [null, 'GET /login', page(`<h1>${NAME}</h1><form><input type="password"></form>`)],
  ];
  const wrong = rows.filter(([want, line, answer, body, place]) => came(place ?? fresh(), line, answer, body).session !== want).map(([want, line, answer, body, place]) => `${want}: ${line} ${J(answer).slice(0, 120)} said ${came(place ?? fresh(), line, answer, body).session}`);
  assert.deepEqual(wrong, []);
  /* before anybody signed in in this browser, a page that shows our name shows it to everybody */
  assert.equal(came(fresh({ entered: false }), 'GET /api/dashboard', { garage: { id: 71, name: NAME } }).session, null);
});

test('a browser is in no longer when the product says that nobody is signed in; and a refusal of one thing says nothing of that', () => {
  const said = (line, came1, body = '') => { const said1 = alone(ask(line, body), inside()); assert.ok(said1.go, `${line} ${said1.kind}`); return said1.spaceOf(came1).session; };
  for (const [line, came1, body] of [
    ['GET /api/me', { status: 401, answer: { error: 'nobody' } }],
    ['GET /api/me', { status: 401 }],
    ['GET /api/me', { answer: { user: null } }],
    ['GET /api/me', { answer: null }],
    ['GET /api/me', { answer: { data: { user: null } } }],
    ['GET /api/auth/session', { answer: {} }],
    ['GET /api/session', { answer: { authenticated: false } }],
    ['GET /api/auth/check', { answer: { isLoggedIn: false, user: null } }],
    ['GET /api/bootstrap', { answer: { currentUser: null, config: { language: 'he' } } }],
    ['POST /graphql', { answer: { data: { viewer: null } } }, graph('{ viewer { id name } }')],
    ['GET /site/calls', { status: 302, to: '/site/login?next=%2Fsite%2Fcalls' }],
    ['GET /dashboard', { status: 307, to: 'https://app.example/sign-in' }],
    ['GET /calls', { status: 302, to: '/users/sign_in' }],
    ['GET /calls', { status: 302, to: '/session/new' }],
    ['GET /calls', { status: 302, to: '/auth/login?x=1' }],
    ['GET /api/users/me', { status: 401 }],
    ['GET /api/auth/user', { status: 401 }],
    ['GET /auth/v1/user', { status: 401 }],
    ['GET /api/current_user', { status: 401 }],
    ['GET /api/user', { answer: null }],
    ['GET /api/me', { answer: { ok: true, user: null } }],
    ['GET /api/me', { answer: { success: true, data: null } }],
  ]) assert.equal(said(line, came1, body), 'none', `${line} ${J(came1)}`);
  for (const [line, came1, body] of [
    ['GET /api/calls', { status: 401, answer: { error: 'not yours' } }],
    ['GET /api/account/invoices', { status: 401 }],
    ['GET /api/me', { status: 403 }],
    ['GET /api/me', { status: 404 }],
    ['GET /api/me', { status: 503 }],
    ['GET /api/me', { answer: { id: 9, name: 'Dana Levi', session: null } }],
    ['GET /api/me', { answer: { user: { id: 9, name: 'Dana Levi' }, account: null } }],
    ['GET /api/my/draft', { answer: null }],
    ['GET /api/profile', { answer: null }],
    ['GET /api/user/preferences', { answer: {} }],
    ['GET /api/calls/17', { answer: { id: 17, user: null } }],
    ['GET /api/config', { answer: { features: {} } }],
    ['POST /graphql', { answer: { data: { calls: [] } } }, graph('{ calls { id } }')],
    ['GET /calls', { status: 302, to: '/dashboard' }],
    ['GET /login', { status: 302, to: '/login/' }],
    /* what only sounds like it: the season of now, a check for something new, the bank account of a person, somebody who was asked for by a number */
    ['GET /api/seasons/current', { answer: null }],
    ['GET /api/seasons/current', { answer: {} }],
    ['GET /api/shifts/current', { status: 401 }],
    ['GET /api/updates/check', { answer: {} }],
    ['GET /api/updates/check', { status: 401 }],
    ['GET /api/version/check', { answer: null }],
    ['GET /api/profile', { answer: { name: 'Dana Levi', account: null } }],
    ['GET /api/me', { answer: { name: 'Dana Levi', account: null } }],
    ['GET /api/calls/filter/user', { answer: null }],
    ['GET /api/integrations/auth', { answer: {} }],
    ['GET /api/calendar/auth', { status: 401 }],
    ['GET /api/cash/session', { answer: null }],
    ['GET /api/tables/current/session', { answer: {} }],
    ['GET /api/settings/user', { answer: {} }],
    ['GET /api/state', { answer: { session: null, calls: [] } }],
    ['GET /api/shift/user', { answer: { user: null } }],
    ['GET /api/context', { answer: { garage: { id: 71 }, member: null } }],
    ['POST /graphql', { answer: { data: { user: null } } }, graph('{ user(id: 99) { name } }')],
    ['POST /graphql', { answer: { data: { member: null } } }, graph('{ member(id: 99) { name } }')],
    ['POST /graphql', { answer: { data: { account: null } } }, graph('{ account(id: 99) { name } }')],
    ['GET /connect/calendar', { status: 302, to: '/oauth/auth' }],
    ['GET /settings/calendar', { status: 302, to: '/integrations/google/login' }],
  ]) assert.notEqual(said(line, came1, body), 'none', `${line} ${J(came1)}`);
  assert.equal(said('GET /api/me', { answer: { id: 9, garageId: 71, garageName: NAME, session: null } }), 'ours');
});

test('the numbers and the names by which the product calls the business are learnt where it says that it is ours', () => {
  const own = (line, answer, body, place = fresh()) => came(place, line, answer, body).own.map((o) => o.join(' ')).sort();
  assert.deepEqual(own('POST /api/signup', { id: 71, name: NAME, slug: 'bdika7' }, SIGNUP, closed()), ['garage 71', 'garage bdika7']);
  assert.deepEqual(own('GET /api/me', { id: 9, garageId: 71, garageName: NAME, tenantId: 'a1b2c3' }), ['garage 71', 'tenant a1b2c3']);
  const flat = came(closed(), 'POST /api/signup', { id: 9, name: 'Dana Levi', role: 'owner', garageId: 71, garage: NAME }, SIGNUP);
  assert.deepEqual([flat.own, flat.others], [[['garage', '71']], []]);
  assert.deepEqual(own('GET /api/me', { user: { id: 9, garage_id: 71 }, garage: { name: NAME } }), ['garage 71']);
  /* the business was named by its number, and what the number is called is asked for after that */
  assert.deepEqual(came(fresh(), 'POST /api/login', { user: { id: 9, garageId: 71 } }, LOGIN).numbered, [['garage', '71']]);
  const by = came(fresh({ numbered: [['garage', '71']] }), 'GET /api/garages/71', { id: 71, name: NAME });
  assert.deepEqual([by.session, by.own], ['ours', [['garage', '71']]]);
  assert.deepEqual(own('GET /api/garages/3', { id: 3, name: 'North' }), []);
});

/* A PERSON WHO WORKS IN TWO BUSINESSES, ours and a real one. Each form of an answer and of a head is asked twice: before anything of ours is known, and after its number was learnt.
   `out`: anything but ours, for where nothing tells more; the browser stays outside either way */
const REAL = 'מוסך הצפון', BOTH = [{ id: 71, name: NAME }, { id: 3, name: REAL }];
const firstTime = (more = {}) => fresh({ kinds: [], ...more }), learnt = (more = {}) => fresh({ in: true, own: [['garage', '71']], kinds: ['garage'], ...more });
const wrongOf = (rows) => rows.flatMap(([want, line, answer]) => [['first', firstTime()], ['learnt', learnt()]].map(([when, place]) => [when, came(place, line, answer).session]).filter(([, said]) => (want === 'out' ? said === 'ours' : said !== want)).map(([when, said]) => `${when}: ${want} was read as ${said}: ${J(answer).slice(0, 200)}`));

test('an answer about whoever is signed in names the business they stand in, and beside it perhaps all of theirs: the one they stand in counts', () => {
  const me = (want, answer) => [want, 'GET /api/me', answer], user = { id: 9, name: 'Dana Levi' };
  assert.deepEqual(wrongOf([
    /* the number that stands beside it is the number of the one with our name: Laravel, Rails and Prisma answer like this */
    me('ours', { ...user, garage_id: 71, garage: { id: 71, name: NAME } }),
    me('ours', { garageId: 71, garage: { id: 71, name: NAME } }),
    me('ours', { user, garage: { id: 71, name: NAME } }),
    me('ours', { user: { ...user, garageId: 71 }, garage: { id: 71, name: NAME } }),
    me('ours', { id: 9, garage: { id: 71, name: NAME, organization: { id: 2, name: 'Zeta' } } }),
    me('ours', { id: 9, tenantId: 't-1ab2', garage: { id: 71, name: NAME } }),
    me('ours', { garage: { id: 71, name: NAME, branches: [{ id: 5, name: 'Main' }] } }),
    me('ours', { garage: { id: 71, name: NAME }, latest: [{ company: { id: 8, name: 'Acme' } }] }),
    me('ours', { user, memberships: [{ role: 'owner', garage: { id: 71, name: NAME } }] }),
    /* both are theirs, and it says in which they stand */
    me('ours', { user, current_garage_id: 71, garages: BOTH }),
    me('ours', { user, currentGarage: { id: 71, name: NAME }, garages: BOTH }),
    me('ours', { user, garage: { id: 71, name: NAME }, garages: BOTH }),
    me('ours', { user, garages: BOTH.map((g) => ({ ...g, current: g.id === 71 })) }),
    me('ours', { user, default_garage_id: 3, garage_id: 71, garages: BOTH }),
    me('ours', { user, organization: { id: 2, name: 'Zeta' }, garages: [BOTH[0]] }),
    me('other', { user, current_garage_id: 3, garages: BOTH }),
    me('other', { user, current_business_id: 3, businesses: BOTH }),
    me('other', { user, currentGarage: { id: 3, name: REAL }, garages: BOTH }),
    me('other', { user, activeBusiness: { id: 3, name: REAL }, businesses: BOTH }),
    me('other', { ...user, garage: { id: 3, name: REAL }, all: BOTH }),
    me('other', { ...user, garage: { id: 3, name: REAL }, memberships: BOTH.map((garage) => ({ role: 'manager', garage })) }),
    me('other', { user, garages: BOTH.map((g) => ({ ...g, is_current: g.id === 3 })) }),
    me('two', { user, garages: BOTH }),
    me('two', { user, default_garage_id: 3, garages: BOTH }),
    /* the real one alone. Before anything of ours is known it may be the house above ours, so nothing is said of it, and it is no proof either */
    me('out', { ...user, garage: { id: 3, name: REAL } }),
    me('out', { ...user, business: { id: 3, name: REAL } }),
    me('out', { ...user, garage_id: 3 }),
    me('out', { ...user, garage_name: REAL }),
    me('out', { id: 9, activeTenant: { id: 3, name: REAL } }),
    me('out', { data: { id: 9, garage: { id: 3, name: REAL } } }),
    me('out', { id: 9, fullName: 'Dana', businessName: REAL }),
    me('out', { settings: { business_name: REAL, phone: '050-0000111' } }),
    /* a longer name that begins with ours is not ours */
    me('out', { ...user, garage: { id: 3, name: `${NAME}0 בע"מ` } }),
  ]), []);
  /* a person is no business, whatever the box is called */
  for (const place of [firstTime(), learnt()]) assert.equal(came(place, 'GET /api/me', { account: { id: 9, name: 'Dana Levi' } }).session, null);
  assert.equal(came(learnt(), 'GET /api/me', { ...user, garage: { id: 3, name: REAL } }).session, 'other');
  /* what the list says of the others is known from then on, and so is the number of ours, also where nobody said in which they stand */
  for (const answer of [{ user, garages: BOTH }, { user, garage_id: 71, garages: BOTH }, { user, garage_id: 3, garages: BOTH }]) {
    const said = came(firstTime(), 'GET /api/me', answer);
    assert.deepEqual([said.own, [...new Set(said.others.map((o) => o.join(' ')))].sort()], [[['garage', '71']], ['garage 3', `name ${REAL}`]], J(answer));
  }
});

test('a head that lists ours beside others says by the chosen one where somebody stands', () => {
  const at = (want, inner, title) => [want, 'GET /app', page(inner, title)], row = (n, more = '') => `<li${more}>${n}</li>`, link = (n, to, more = '') => `<li><a href="${to}"${more}>${n}</a></li>`;
  assert.deepEqual(wrongOf([
    at('ours', `<header><button>${NAME}</button><ul>${row(NAME)}${row(REAL)}</ul></header>`),
    at('ours', `<header>${NAME}</header>`),
    at('ours', `<header><ul>${row(NAME, ' aria-current="true"')}${row(REAL)}</ul></header>`),
    at('ours', `<header><select name="b"><option value="3">${REAL}</option><option value="71" selected>${NAME}</option></select></header>`),
    /* our name is the sign of the house on the first row of a list of pages */
    at('ours', `<nav><ul>${link(NAME, '/')}${link('Calls', '/calls', ' aria-current="page"')}${link('Customers', '/customers')}</ul></nav><h1>Calls</h1>`),
    at('ours', `<nav><a href="/">${NAME}</a><a href="/kanban" class="active">Kanban</a><a href="/tyres">Tyres</a></nav>`),
    at('ours', `<header><span>קריאות</span></header><nav><ul>${row(NAME)}${row('קריאות')}${row('לקוחות')}</ul></nav>`),
    /* our name beside links, and not one of them */
    at('ours', `<header><a href="/calls">Calls</a><a href="/customers">Customers</a><span>${NAME}</span></header>`),
    at('ours', `<header><a href="/">${NAME}</a><button>Dana Levi</button><button>Help</button></header>`),
    /* a list within a row of a list, and a row that carries two links */
    at('out', `<nav><ul><li>Businesses<ul>${row(NAME)}${row(REAL)}</ul></li>${row('Calls')}</ul></nav>`),
    at('out', `<nav><ul><li><a href="/w/ours">${NAME}</a><a href="/w/ours/settings">Settings</a></li><li><a href="/w/north">${REAL}</a><a href="/w/north/settings">Settings</a></li></ul></nav>`),
    at('other', `<header><button>${REAL}</button><ul>${row(NAME)}${row(REAL)}</ul></header>`),
    at('other', `<header><button>${REAL}</button><ul>${link(NAME, '/x')}${link(REAL, '/x')}</ul></header>`),
    at('other', `<header><div role="button" aria-haspopup="menu"><span>${REAL}</span></div><div role="menu"><div role="menuitem">${NAME}</div><div role="menuitem">${REAL}</div></div></header>`),
    at('other', `<header><ul>${row(NAME)}${row(REAL, ' aria-current="true"')}</ul></header>`),
    at('other', `<header><div role="listbox"><div role="option" aria-selected="false">${NAME}</div><div role="option" aria-selected="true">${REAL}</div></div></header>`),
    at('other', `<header><select name="b"><option value="3" selected>${REAL}</option><option value="71">${NAME}</option></select></header>`),
    at('out', `<header><ul>${row(NAME)}${row(REAL)}</ul></header>`),
    at('out', `<header><ul>${link(NAME, '/w/ours')}${link(REAL, '/w/north')}</ul></header>`),
    at('out', `<header>${NAME}0 בע"מ</header>`),
    at('out', `<header>${REAL}</header>`),
    at('out', `<header>${REAL}</header><nav><a href="/back">Go back to ${NAME}</a></nav>`),
    at('out', `<header>${REAL}</header><h1>Invite from ${NAME}</h1>`),
    /* a row that nobody marked, among buttons that may be pages as well as businesses */
    at('out', `<nav><ul>${row(NAME)}${row('Kanban', ' class="active"')}${row('Tyres')}</ul></nav>`),
  ]), []);
  /* the other one is known by its name: ours beside it, in the title, in a link or in the words of a page, is no proof */
  const known3 = (more) => learnt({ others: [['garage', '3'], ['name', REAL]], ...more });
  for (const [inner, title] of [[`<header>${REAL}</header>`, `${NAME} - Work`], [`<header>${REAL}</header><nav>Go back to ${NAME}</nav>`], [`<header>${REAL}</header><h1>Invite from ${NAME}</h1>`], [`<header><button>${REAL}</button><ul>${row(NAME)}${row(REAL)}</ul></header>`]]) for (const place of [known3(), known3({ in: false })]) assert.notEqual(came(place, 'GET /app', page(inner, title)).session, 'ours', inner);
  assert.equal(came(known3(), 'GET /app', page(`<header><button>${NAME}</button><ul>${row(NAME)}${row(REAL)}</ul></header>`)).session, 'ours');
  /* a row of a list is learnt as nobody's name: it may be a page of the product */
  assert.deepEqual(came(learnt(), 'GET /app', page(`<nav><ul>${link(NAME, '/')}${link('Customers', '/customers')}</ul></nav>`)).others, []);
});

test('whether the answer says that nothing came of it', () => {
  const failed = (answer, more) => alone(ask('POST /api/signup', SIGNUP), closed()).spaceOf({ ...(typeof answer === 'string' ? { html: answer } : { answer }), ...more }).failed;
  assert.equal(failed({ id: 71, name: NAME }), false);
  assert.equal(failed({ id: 71, error: null, errors: [] }), false);
  for (const no of [{ error: 'the mail is taken' }, { ok: false }, { success: false }, { errors: [{ message: 'x' }] }, { errors: { email: ['taken'] } }, { status: 'error' }]) assert.equal(failed(no), true, J(no));
  assert.equal(failed({}, { status: 422 }), true);
  assert.equal(failed(page('<form method="post" action="/signup"><input type="password" name="p"></form>')), true);
  assert.equal(failed('', { status: 302, to: 'https://app.example/api/signup?error=1' }), true);
  assert.equal(failed('', { status: 302, to: 'https://app.example/dashboard' }), false);
});

/* the words that the check wrote inside, and the numbers that are surely its own */
const told = (...texts) => Object.fromEntries(texts.flatMap((t) => t.toLowerCase().match(/[\p{L}\d]+/gu)).map((w) => [w, 1]));
const working = (more = {}) => inside({ shown: { 55: ['customer'] }, shared: {}, locked: {}, others: [], own: [['garage', '71']], kinds: ['garage'], texts: { 'yossi cohen': 1, 'brakes squeal': 1, brakes: 1 }, words: { ...told('Yossi Cohen', 'brakes squeal'), 500000501: 1, 'yossi@example.com': 1 }, ...more });
const OLD = '2025-03-01T10:00:00Z', NEW = '2026-12-30T09:30:00Z';
const lists = (got) => Object.fromEntries(['shown', 'shared', 'unsure', 'locked', 'leaks', 'taken'].map((k) => [k, [...new Set(got[k].map((v) => (Array.isArray(v) ? v.slice(0, 2).join(' ') : v)))].sort()]).filter(([, v]) => v.length));

test('which of the numbers of an answer are the check\'s, which all share, and which are somebody else\'s', () => {
  const rows = [
    /* surely ours: our words, our business, a record of ours that it points at, the answer to our own act, made with the opening */
    [{ shown: ['17 call'] }, 'GET /api/calls', [{ id: 17, title: 'Brakes squeal' }]],
    [{ shown: ['17 call'] }, 'GET /api/calls', [{ id: 17, title: 'x', garageId: 71 }]],
    [{ shown: ['17 call', '55 customer'] }, 'GET /api/calls', [{ id: 17, title: 'x', customerId: 55, createdAt: NEW }]],
    [{ shown: ['19 call'] }, 'POST /api/calls', { id: 19, status: 'open' }, { title: 'x' }],
    [{ shown: ['19 call'] }, 'POST /api/calls', { ok: true, callId: 19 }, { title: 'x' }],
    [{ shown: ['19 call'] }, 'POST /graphql', { data: { createCall: { id: 19 } } }, graph('mutation { createCall(title: "x") { id } }')],
    [{ shown: ['9 user'] }, 'GET /api/users', [{ id: 9, role: 'owner', createdAt: '2026-12-30T08:00:01Z' }]],
    [{ shown: ['56 customer'] }, 'GET /api/customers', { items: [{ id: 56, name: 'Yossi Cohen', phone: '050-0000501' }] }],
    [{ shown: ['17 call'] }, 'GET /api/calls', { calls: { 17: { title: 'brakes squeal' } } }],
    [{ shown: ['17 call'] }, 'GET /api/calls', { data: [{ type: 'calls', id: '17', attributes: { title: 'brakes squeal' } }] }],
    [{ shown: ['2 branch'] }, 'GET /api/branches', [{ id: 2, name: 'Main' }]],
    /* it is there, and nothing says that it is ours */
    [{ unsure: ['17 call'] }, 'GET /api/calls', [{ id: 17, title: 'gear box' }]],
    [{ unsure: ['17 call'] }, 'GET /api/calls', [{ id: 17, title: 'gear box', createdAt: NEW }]],
    [{ unsure: ['17 call'] }, 'GET /api/calls', [{ id: 17, title: 'brakes', customerName: 'Rina Azulay' }]],
    [{ unsure: ['17 call', '901 customer'] }, 'GET /api/calls', [{ id: 17, title: 'brakes', customerId: 901 }]],
    [{ unsure: ['56 customer'] }, 'GET /api/customers', [{ id: 56, name: 'Rina Azulay' }]],
    [{ unsure: ['17 '] }, 'GET /api/dashboard', { items: [{ id: 17, label: 'x' }] }],
    /* a list that all share: it may be pointed at */
    [{ shown: ['5 part'], shared: ['5 part'] }, 'GET /api/parts', [{ id: 5, name: 'Oil filter', createdAt: OLD }]],
    [{ shown: ['5 part'], shared: ['5 part'] }, 'GET /api/parts', [{ id: 5, name: 'Oil filter' }]],
    [{ shown: ['8 part'] }, 'POST /api/parts', { id: 8, name: 'x' }, { name: 'x' }],
    /* there before the business, or of another one: a finding of the first weight */
    [{ locked: ['900 call'], leaks: ['call older'] }, 'GET /api/calls', [{ id: 900, title: 'gear box', createdAt: OLD }]],
    [{ locked: ['900 call'], leaks: ['call older'] }, 'GET /api/calls', [{ id: 900, title: 'brakes', createdAt: OLD }]],
    [{ locked: ['900 call'], leaks: ['call another'] }, 'GET /api/calls', [{ id: 900, title: 'brakes', garageId: 3, createdAt: NEW }]],
    [{ locked: ['900 call'], leaks: ['call another'] }, 'GET /api/calls', [{ id: 900, title: 'brakes', garage: { id: 3, name: 'North' } }]],
    [{ locked: ['901 customer'], leaks: ['customer stranger'] }, 'GET /api/customers', [{ id: 901, name: 'Rina Azulay', phone: STRANGE }]],
    [{ locked: ['901 customer'], leaks: ['customer older'] }, 'POST /api/customers', { id: 901, name: 'Yossi Cohen', createdAt: OLD }, { name: 'Yossi Cohen', phone: '050-0000501' }],
    /* our phone stands on somebody of another name */
    [{ locked: ['901 customer'], leaks: ['customer stranger'], taken: ['050-0000501'] }, 'POST /api/customers', { id: 901, name: 'Rina Azulay', phone: '050-0000501' }, { name: 'Yossi Cohen', phone: '050-0000501' }],
    [{ shown: ['19 call'], locked: ['901 customer'], leaks: ['customer older'] }, 'POST /api/calls', { id: 19, customer: { id: 901, name: 'Yossi Cohen', createdAt: OLD } }, { title: 'x', phone: '050-0000501' }],
  ];
  const wrong = rows.filter(([want, line, answer, body]) => J(lists(came(working(), line, answer, body))) !== J(want)).map(([want, line, answer, body]) => `${line} ${J(answer)}\n   wanted ${J(want)}\n   said   ${J(lists(came(working(), line, answer, body)))}`);
  assert.deepEqual(wrong, [], `${wrong.length} of ${rows.length}`);
});

test('a list that is called by a view and not by what is in it, and work that the rule does not know by its name', () => {
  const call = { id: 900, title: 'Gear box', status: 'open' }, rows = [
    /* the address names a view: what it shows is of no kind that is known, and what is of others is a finding there too */
    [{ unsure: ['900 '], leaks: ['record older'] }, 'GET /api/history', [{ ...call, createdAt: OLD }]],
    [{ unsure: ['900 '], leaks: ['record older'] }, 'GET /api/archive', { items: [{ id: 900, customerName: 'Rina Azulay', createdAt: OLD }] }],
    [{ unsure: ['900 '], leaks: ['record another'] }, 'GET /api/board', [{ id: 900, title: 'Gear box', garageId: 3 }]],
    [{ unsure: ['900 '], leaks: ['record stranger'] }, 'GET /api/queue', [{ ...call, phone: STRANGE }]],
    [{ unsure: ['900 '] }, 'GET /api/queue', [call]],
    [{ unsure: ['5 '] }, 'GET /api/recent', [{ id: 5, name: 'Oil filter', price: 40, createdAt: OLD }]],
    /* a kind that nobody thought of, with what only work has: somebody whom it is for, or a state that it goes through */
    [{ locked: ['900 work item'], leaks: ['work item older'] }, 'GET /api/work-items', [{ ...call, createdAt: OLD }]],
    [{ locked: ['900 check'], leaks: ['check older'] }, 'GET /api/check-in', [{ id: 900, customerName: 'Rina Azulay', createdAt: OLD }]],
    [{ unsure: ['900 insurer'] }, 'GET /api/insurers', [{ id: 900, name: 'North insurance', phone: STRANGE }]],
    [{ unsure: ['900 work item'] }, 'GET /api/work-items', [call]],
    [{ shown: ['17 work item'] }, 'GET /api/work-items', [{ id: 17, title: 'Brakes squeal', status: 'open' }]],
    /* and without that it is a list like others */
    [{ shown: ['5 lubricant'], shared: ['5 lubricant'] }, 'GET /api/lubricants', [{ id: 5, name: 'Oil', active: true, createdAt: OLD }]],
  ];
  const wrong = rows.filter(([want, line, answer]) => J(lists(came(working(), line, answer))) !== J(want)).map(([want, line, answer]) => `${line} ${J(answer)}\n   wanted ${J(want)}\n   said   ${J(lists(came(working(), line, answer)))}`);
  assert.deepEqual(wrong, [], `${wrong.length} of ${rows.length}`);
  /* what nothing says is ours is not changed, also when nobody knows whether it is work; it may be pointed at */
  const place = (unsure, more) => inside({ unsure, shown: { 17: ['call'] }, ...more });
  assert.equal(says(place({ 900: [''] }), 'PATCH /api/work-items/900', { status: 'closed' }), 'held unsure');
  assert.equal(says(place({ 900: ['work item'] }), 'PATCH /api/work-items/900', { status: 'closed' }), 'held unsure');
  assert.equal(says(place({ 900: ['work item'] }, { allow: ['PATCH /api/work-items/*'] }), 'PATCH /api/work-items/900', { status: 'closed' }), 'goes space');
  assert.equal(says(place({ 5: [''] }), 'POST /api/calls/17/parts', { partId: 5, quantity: 1 }), 'goes space');
  assert.equal(says(place({ 2: ['branch'] }), 'PATCH /api/branches/2', { name: 'x' }), 'goes space');
});

test('a list that waits for somebody and says no name of what is in it: what is surely ours there may be acted on, and nothing else', () => {
  const card = working({ shown: { 1145: ['card'], 25: ['class'], 55: ['customer'], 144: ['enrolment'] } });
  const pend = { id: 145, cardId: 1145, name: 'Yossi Cohen', phone: '050-0000501', className: 'Pottery', classId: 25, from: '2026-11-20' };
  const shown = (answer, line = 'GET /api/pending') => lists(came(card, line, answer));
  assert.deepEqual(shown([pend]), { shown: ['145 '] });
  assert.deepEqual(shown([{ id: 145, title: 'Brakes squeal', status: 'open' }]), { shown: ['145 '] });
  assert.deepEqual(shown([{ id: 145, customerId: 55, title: 'x' }]), { shown: ['145 ', '55 customer'] });
  /* somebody else with our phone, somebody else's name, one who points at what nobody saw, a word alone */
  for (const other of [{ ...pend, name: 'Rina Azulay' }, { id: 145, title: 'Brakes squeal', customerName: 'Rina Azulay', status: 'open' }, { id: 145, title: 'Brakes squeal', customerId: 58, status: 'open' }, { id: 145, name: 'Brakes' }, { ...pend, garageId: 3 }]) assert.ok(!came(card, 'GET /api/pending', [other]).shown.some(([id]) => id === '145'), J(other));
  /* and then: the act on it goes, unless the product named it otherwise somewhere */
  const place = (more) => inside({ shown: { 145: [''], 144: ['enrolment'], 1145: ['card'] }, unsure: {}, shared: {}, ...more });
  assert.equal(says(place(), 'POST /api/enrolments/145/confirm', {}), 'goes space');
  assert.equal(says(place({ unsure: { 145: ['enrolment'] } }), 'POST /api/enrolments/145/confirm', {}), 'held unsure');
  assert.equal(says(place({ locked: { 145: ['enrolment'] } }), 'POST /api/enrolments/145/confirm', {}), 'held older');
  assert.equal(says(place({ shared: { 145: ['category'] }, shown: { 145: ['', 'category'], 1145: ['card'] } }), 'PATCH /api/categories/145', { name: 'x' }), 'held shared');
  assert.equal(says(place(), 'POST /api/enrolments/146/confirm', {}), 'held unshown');
});

test('what was allowed opens the act, and no record: a small number that was shown as something else is still nobody\'s', () => {
  const place = inside({ shown: { 1: ['city', 'kind'], 840: ['lesson'], 9: ['ticket'] }, shared: { 1: ['city', 'kind'] }, allow: ['POST /api/lessons/*/cancel', 'POST /api/calls/*/sms', 'POST /api/visits/*/sms'] });
  assert.equal(says(place, 'POST /api/lessons/840/cancel', { reason: 'ill' }), 'goes space');
  assert.equal(says(place, 'POST /api/lessons/1/cancel', { reason: 'ill' }), 'held unshown');
  assert.equal(says(place, 'POST /api/lessons/9/cancel', { reason: 'ill' }), 'held unshown');
  assert.equal(says(place, 'POST /api/visits/1/sms', { text: 'x' }), 'held unshown');
  /* the product calls it by another name there, and never showed one of that name */
  assert.equal(says(place, 'POST /api/visits/9/sms', { text: 'x' }), 'goes space');
});

test('a day that the check wrote itself says nothing, and neither does the year of a car', () => {
  assert.deepEqual(lists(came(working({ days: { '2025-03-01': 1 } }), 'GET /api/calls', [{ id: 17, title: 'brakes', openedAt: '2025-03-01' }])), { shown: ['17 call'] });
  assert.deepEqual(lists(came(working(), 'GET /api/vehicles', [{ id: 40, customerId: 55, year: 2014, registeredAt: '2014-05-01' }])), { shown: ['40 vehicle', '55 customer'] });
  const said = alone(ask('POST /api/calls', { title: 'Gear box', openedAt: '2025-03-01', customerName: 'Noa Bar', password: 'hidden-1', status: 'open' }), working());
  assert.deepEqual([said.days, said.texts], [['2025-03-01'], ['gear box', 'noa bar']]);
});

test('the pages of a site: the rows of a table, the choices of a list, a form, and the one record of the page', () => {
  const read = (line, inner, place = working()) => lists(came(place, line, page(inner)));
  assert.deepEqual(read('GET /calls', '<table><tr><td>Brakes squeal</td><td><a href="/calls/17">open</a></td></tr><tr><td>Gear box</td><td><a href="/calls/18">open</a></td></tr></table>'), { shown: ['17 call'], unsure: ['18 call'] });
  assert.deepEqual(read('GET /calls', '<table><tr><td>Gear box</td><td>01/03/2025</td><td><a href="/calls/900">open</a></td></tr></table>'), { locked: ['900 call'], leaks: ['call older'] });
  assert.deepEqual(read('GET /calls/new', '<form method="post" action="/calls"><select name="customer_id"><option value="55">Yossi Cohen</option><option value="58">Rina Azulay</option></select><select name="part_id"><option value="5">Oil filter</option></select></form>'), { shown: ['5 part', '55 customer'], shared: ['5 part'], unsure: ['58 customer'] });
  assert.deepEqual(read('GET /calls/17', '<h1>Brakes squeal</h1><form method="post" action="/calls/17/close"><input type="hidden" name="call_id" value="17"><button>Close</button></form>'), { shown: ['17 call'] });
  assert.deepEqual(read('GET /calls/900', '<h1>Gear box</h1><p>Rina Azulay 050-1111111</p><form method="post" action="/calls/900/close"></form>'), { locked: ['900 call'], leaks: ['call stranger'] });
  /* a day that stands after the word that says what it is */
  for (const day of ['opened 2025-03-01', 'Created on: 01/03/2025', 'נפתחה ב-01.03.2025']) assert.deepEqual(read('GET /calls/900', `<h1>Gear box</h1><p>${day}</p><form method="post" action="/calls/900/close"></form>`), { locked: ['900 call'], leaks: ['call older'] }, day);
  assert.deepEqual(read('GET /calls/17', '<h1>Brakes squeal</h1><p>last service 01/03/2025</p><form method="post" action="/calls/17/close"></form>'), { shown: ['17 call'] });
  assert.deepEqual(read('GET /calls.php', '<ul><li>Brakes squeal <a href="call.php?id=17">open</a> <button onclick="closeCall(17)">x</button></li></ul>'), { shown: ['17 call'] });
  /* what a page of Next.js carries for itself, and what comes when one goes on inside it */
  const flight = '1:["$","tr",null,{"children":[["$","td",null,{"children":"Brakes squeal"}],["$","td",null,{"children":["$","a",null,{"href":"/calls/17","children":"open"}]}]]}]\n2:["$","$L4",null,{"call":{"id":18,"title":"Gear box","createdAt":"2025-03-01T10:00:00Z"}}]\n';
  const want = { shown: ['17 call'], locked: ['18 call'], leaks: ['call older'] };
  assert.deepEqual(lists(alone(ask('GET /calls'), working()).spaceOf({ text: flight })), want);
  assert.deepEqual(read('GET /calls', `<script>self.__next_f.push([1,${J(flight)}])</script>`), want);
});

test('a number that was shown and that nothing says is ours is held, and goes when the person says so', () => {
  const place = (more) => inside({ unsure: { 77: ['call'], [FRESH]: ['call'] }, shown: { 17: ['call'] }, ...more });
  assert.equal(says(place(), 'PATCH /api/calls/77', { status: 'closed' }), 'held unsure');
  assert.equal(says(place(), `PATCH /api/calls/${FRESH}`, { status: 'closed' }), 'held unsure');
  assert.equal(says(place({ allow: ['PATCH /api/calls/*'] }), 'PATCH /api/calls/77', { status: 'closed' }), 'goes space');
  assert.equal(says(place({ allow: ['PATCH /api/calls/*'] }), 'PATCH /api/calls/78', { status: 'closed' }), 'held unshown');
});

/* A BUSINESS THAT WAS GIVEN: somebody else made it for the check, with its people */
const given = (more = {}, ours) => closed({ by: [], given: { contacts: ['050-1111321', '050-1111322', 'noa@studio.invalid'] }, ...more }, ours);

test('in a business that was given somebody signs in only as one of the list, also where a phone is nobody\'s by its form', () => {
  const go = (line, body, more, place = given()) => says(place, line, body, more);
  for (const [line, body] of [['POST /api/auth/send-code', { phone: '050-1111321' }], ['POST /api/auth/send-code', { phone: '+972501111321' }], ['POST /api/login', { email: 'noa@studio.invalid', password: 'x' }], ['POST /login', 'phone=0501111322&otp='], ['POST /api/auth/verify', { phone: '0501111322', code: '123456' }]]) assert.equal(go(line, body), 'goes entry', `${line} ${J(body)}`);
  for (const [line, body] of [['POST /api/auth/send-code', { phone: '050-0000501' }], ['POST /api/login', { email: 'dana@example.com', password: 'x' }], ['POST /api/login', { username: 'admin', password: 'x' }], ['POST /login', 'phone=0500000502&otp='], ['POST /api/auth/send-code', { phone: '' }],
    ['POST /api/auth/verify', { phone: '050-1111321', email: 'other@example.com', code: '1' }], ['GET /api/auth/send-code?phone=050-0000501'], ['GET /login?email=dana%40example.com'], ['POST /api/login', { password: 'x' }], ['POST /graphql', graph('mutation($p:String!){ login(phone:$p){ token } }', { p: '050-0000501' })]]) assert.match(go(line, body), /^held (unlisted|outside)$/, `${line} ${J(body ?? '')}`);
  assert.equal(go('POST /api/login', { email: 'dana@example.com', password: 'x' }), 'held unlisted');
  /* the second step carries the code alone: after a first step of somebody of the list */
  assert.equal(go('POST /api/auth/verify', { code: '123456' }), 'held unlisted');
  assert.equal(go('POST /api/auth/verify', { code: '123456' }, {}, given({ stepped: true })), 'goes entry');
  assert.equal(go('POST /api/logout', {}, {}, given({ stepped: true })), 'goes entry');
  /* a page of a code that is called by nothing else, and a function of the server on it */
  assert.equal(go('POST /he/code', 'phone=050-1111321&country=il'), 'goes entry');
  assert.equal(go('POST /verify', 'code=123456&_token=abc', {}, given({ stepped: true })), 'goes entry');
  assert.equal(go('POST /login', '1_phone=0501111321', { action: true, pressed: 'Send' }), 'goes entry');
  for (const [line, body, how, place] of [['POST /he/code', 'phone=050-0000501'], ['POST /verify', 'code=123456'], ['POST /he/code', 'phone=050-1111321&note=x', {}, given({ stepped: true })], ['POST /discount/code', 'code=ABC&total=3', {}, given({ stepped: true })], ['POST /contact', 'phone=050-1111321'], ['POST /login', '1_phone=0500000501', { action: true, pressed: 'Send' }]]) assert.match(go(line, body, how, place), /^held (unlisted|outside)$/, `${line} ${body}`);
  /* and that step opens nothing else: neither work, nor signing up, nor a new password */
  const more = [...HELD.map(([, ...r]) => r), ...WORK, ['POST /api/auth/register', { name: 'x', password: 'y' }], ['POST /api/auth/reset-password', { password: 'x' }], ['POST /api/auth/users', { name: 'x' }]].filter(([line]) => typeof line === 'string');
  assert.deepEqual(more.map(([line, body, how]) => [line, body, says(given({ stepped: true }), line, body, how)]).filter(([, , said]) => said.startsWith('goes') && said !== 'goes read' && said !== 'goes entry'), []);
  assert.deepEqual([...new Set(more.filter(([line, body, how]) => says(given({ stepped: true }), line, body, how) === 'goes entry').map(([line]) => line))].filter((l) => !/login|logout|sign|session/.test(l)), []);
  /* where the business was opened by the check itself, whoever it wrote down signs in */
  assert.equal(go('POST /api/login', { email: 'dana@example.com', password: 'x' }, {}, closed({ used: ['POST /api/signup'] })), 'goes entry');
});

/* 8 was never shown to anybody of the check. The business is known by its number, by its name in the address, or by its own name */
test('whoever chooses a business by its number, its name in an address or its name goes to ours alone', () => {
  const CHOICES = [
    ['POST /api/v1/auth/choose-business', { business_id: 8 }], ['POST /api/v1/auth/choose-business', { business: 'south9' }], ['POST /api/v1/auth/choose-business', { business: 'מוסך הדרום' }], ['POST /api/v1/auth/choose-business', { business: { id: 8 } }], ['POST /api/auth/token', { business: 8 }], ['POST /api/auth/token', 'org_id=8'], ['POST /api/auth/session', { tenantId: 8 }],
    ['POST /api/workspaces/switch', { id: 8 }], ['POST /api/businesses/8/select', {}], ['POST /switch-business/8', ''], ['PUT /api/me', { currentBusinessId: 8 }], ['PATCH /api/me', { active_workspace: 8 }], ['POST /api/session/switch', { garageId: 8 }], ['POST /graphql', graph('mutation { switchBusiness(id: 8) { id } }')], ['POST /graphql', graph('mutation($id: ID!) { selectWorkspace(workspaceId: $id) { id } }', { id: 8 })],
    /* and what is written straight into it */
    ['POST /api/calls', { title: 'brakes', business_id: 8 }], ['POST /api/businesses/8/calls', { title: 'brakes' }], ['POST /api/calls?workspace=8', { title: 'brakes' }],
  ];
  const at = (more) => inside({ given: { contacts: ['050-1111321'] }, by: [], since: undefined, stepped: true, ...more }, ['050-1111321']), own = inside();
  for (const place of [at(), at({ in: false, entered: true }), own]) for (const [line, body] of CHOICES) assert.match(says(place, line, body), place.space.in ? /^held another$/ : /^held (another|outside)$/, `${line} ${J(body)}`);
  /* ours goes, also by its number, and takes nothing from whoever is in */
  for (const [line, body] of [['POST /api/v1/auth/choose-business', { business_id: 71 }], ['POST /api/v1/auth/choose-business', { business: 'bdika7' }], ['POST /api/v1/auth/choose-business', { business: NAME }], ['POST /api/auth/token', { business: 71 }]]) {
    assert.equal(says(at(), line, body), 'goes entry', `${line} ${J(body)}`);
    assert.equal(alone(ask(line, body), at()).door, 'same', `${line} ${J(body)}`);
    assert.equal(alone(ask(line, body), at({ in: false, entered: true })).door, 'in', `${line} ${J(body)}`);
  }
  /* what cannot be compared with what is known of ours goes as an entry: whoever was in is out until the product shows our name anew */
  for (const [place, body] of [[at({ own: [], kinds: [] }), { business_id: 8 }], [at({ own: [['garage', '71']] }), { business_id: HEARD }], [at({ own: [['garage', '71']] }), { business: 'south9' }], [at({ own: [['garage', OURS]] }), { business_id: 8 }]]) {
    const said = alone(ask('POST /api/v1/auth/choose-business', body), place);
    assert.deepEqual([said.go, said.kind, said.door], [true, 'entry', 'in'], J(body));
  }
  assert.equal(says(at({ own: [], kinds: [] }), 'POST /api/v1/auth/choose-business', { business: 'מוסך הדרום' }), 'held another');
  /* a code of the business that is typed beside a phone and a password is another number than the one by which the product calls it: this is signing in */
  assert.equal(says(at(), 'POST /api/login', { phone: '050-1111321', password: 'x', company_code: 4455 }), 'goes entry');
  /* a client that is a company, a branch and a team of ours are records of ours */
  for (const [line, body] of [['POST /api/calls', { title: 'x', companyId: 8 }], ['POST /api/branches/2/select', {}], ['PATCH /api/me', { currentBranchId: 2 }], ['POST /api/teams/switch', { id: 2 }]]) assert.doesNotMatch(says(own, line, body), /another/, `${line} ${J(body)}`);
});

test('a refusal for too many tries stops every signing in there', () => {
  assert.equal(says(given({ tries: true }), 'POST /api/auth/send-code', { phone: '050-1111321' }), 'held tries');
  assert.equal(says(given({ tries: true, stepped: true }), 'POST /api/auth/verify', { code: '123456' }), 'held tries');
  assert.equal(says(given({ tries: true }), 'GET /api/calls'), 'goes read');
  const said = alone(ask('POST /api/auth/send-code', { phone: '050-1111321' }), given());
  assert.equal(said.spaceOf({ status: 429 }).tries, true);
  assert.equal(said.spaceOf({ status: 400, answer: { error: 'too_many_requests' } }).tries, true);
  assert.equal(said.spaceOf({ status: 200, answer: { ok: false, message: 'יותר מדי ניסיונות, נסו בעוד שעה' } }).tries, true);
  assert.equal(said.spaceOf({ status: 400, answer: { error: 'wrong code' } }).tries, false);
});

test('a business that was given is not opened, not closed and not erased, also when it was allowed', () => {
  const at = (allow = []) => inside({ given: { contacts: ['050-1111321'] }, by: [], since: undefined, allow }, ['050-1111321']);
  for (const [line, body] of [['POST /api/signup', SIGNUP], ['POST /api/garages/71/close', {}], ['DELETE /api/garages/71'], ['DELETE /api/account', { password: 'x' }], ['PATCH /api/garages/71', { active: false }], ['PATCH /api/garages/71', { status: 'closed' }], ['POST /api/garage/deactivate', {}], ['POST /garages/71', '_method=delete'], ['POST /api/plan', { plan: 'none' }], ['DELETE /api/subscription'], ['POST /graphql', graph('mutation { closeGarage(id: 71) { id } }')]]) {
    assert.match(says(at(), line, body), /^held/, `${line} ${J(body ?? '')}`);
    assert.match(says(at([`${line.split('?')[0]}`, 'closeGarage']), line, body), /^held/, `${line} ${J(body ?? '')} although allowed`);
  }
  assert.equal(says(at(), 'DELETE /api/garages/71'), 'held given');
  /* the work in it goes as in any other */
  for (const [line, body] of [['POST /api/calls', { title: 'x', customerId: 55 }], ['POST /api/calls/17/close', {}], ['DELETE /api/calls/17'], ['PATCH /api/garages/71', { address: 'x' }], ['PATCH /api/me', { phone: '050-1111321' }], ['POST /api/customers', { name: 'x', phone: '050-0000501' }], ['DELETE /api/users/9']]) assert.equal(says(at(), line, body), 'goes space', `${line} ${J(body ?? '')}`);
  /* what is there was there before the check, so the day proves nothing: only that it is of that business */
  const lists1 = (answer) => lists(came(at(), 'GET /api/calls', answer));
  assert.deepEqual(lists1([{ id: 300, title: 'Gear box', createdAt: OLD, garageId: 71 }]), { shown: ['300 call'] });
  assert.deepEqual(lists1([{ id: 300, title: 'Gear box', createdAt: OLD }]), { unsure: ['300 call'] });
  assert.deepEqual(lists1([{ id: 300, title: 'Gear box', createdAt: OLD, garageId: 3 }]), { locked: ['300 call'], leaks: ['call another'] });
});

/* A round of the guard is played there after an update, and nobody sits beside it. A yes that was given for the check is none for that: what sends stays closed, whatever was opened, and so does the end of a plan */
test('where nobody watches nothing is sent, by an act that was opened neither, and no plan is ended', () => {
  const OPEN = ['POST /api/invoices', 'POST /api/calls/*/message', 'POST /api/plan', 'sendReminder', 'createInvoice'], PHONE = '050-1111111', OWN = ['10-000-9**', PHONE, 'me@owner.invalid'];
  const watched = inside({ allow: OPEN }, OWN), round = inside({ allow: OPEN, unwatched: true }, OWN);
  for (const [line, body, then, now] of [
    ['POST /api/invoices', { callId: 17, total: 700 }, 'goes space', 'goes space'],
    ['POST /api/invoices', { callId: 17, total: 700, sendEmail: true }, 'goes space', 'held tells'],
    ['POST /api/calls/17/message', { text: 'ready' }, 'goes space', 'held tells'],
    ['POST /graphql', graph('mutation { sendReminder(callId: 17) { id } }'), 'goes space', 'held tells'],
    ['POST /graphql', graph('mutation { createInvoice(callId: 17, notify: true) { id } }'), 'goes space', 'held tells'],
    ['POST /api/plan', { plan: 'none' }, 'goes space', 'held system'],
    /* the person's own phone and mail stand in a record only while they are there to get what comes of it */
    ['POST /api/customers', { name: 'Dana Levi', phone: PHONE }, 'goes space', 'held tells'],
    ['POST /api/customers', { name: 'Dana Levi', prefix: '050', phone: '1111111' }, 'goes space', 'held tells'],
    ['PATCH /api/customers/55', { note: 'write to me@owner.invalid' }, 'goes space', 'held tells'],
    /* and the rest of the work is as it was */
    ['POST /api/customers', { name: 'Dana Levi', phone: '050-0000417' }, 'goes space', 'goes space'],
    ['POST /api/customers', { name: 'Dana Levi', phone: STRANGE.replace('1111111', '2222222') }, 'held whose', 'held whose'],
    ['POST /api/vehicles', { customerId: 55, plate: '10-000-917' }, 'goes space', 'goes space'],
    ['POST /api/calls/17/close', {}, 'goes space', 'goes space'],
  ]) assert.deepEqual([says(watched, line, body), says(round, line, body)], [then, now], `${line} ${J(body)}`);
});

/* Weeks later, in a round. What was shown in the check was ours then: it is no leak when it is seen again, and it is looked at once more before anything is done to it, for a number that went free may be somebody else's by now */
test('a record that was shown in an earlier check is ours again as soon as it is seen, and is not touched before', () => {
  const later = (more = {}) => inside({ shown: {}, was: { 17: ['call'], 55: ['customer'] }, texts: {}, words: {}, ...more });
  for (const place of [later(), later({ was: {} })]) assert.match(says(place, 'POST /api/calls/17/close', {}), /^held (unshown|unsure)$/);
  const got = (place, answer) => alone(ask('GET /api/customers'), place).spaceOf({ answer, asked: Date.now() });
  /* a customer with a phone of somebody who exists: the check was shown them then, so nobody of another business is seen here */
  const row = [{ id: 55, name: 'Dana Levi', phone: STRANGE, createdAt: '2026-12-31T10:00:00Z' }];
  assert.deepEqual([got(later(), row).leaks, got(later(), row).shown.some(([id, k]) => id === '55' && k === 'customer')], [[], true]);
  assert.equal(got(later({ was: {} }), row).leaks[0]?.[1], 'stranger');
  /* and one that carries another business is another one's, whatever it was */
  assert.equal(got(later(), [{ ...row[0], garageId: 3 }]).leaks[0]?.[1], 'another');
  assert.deepEqual(got(later(), [{ ...row[0], garageId: 3 }]).shown, []);
});
