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
  ['PATCH /api/board/reorder', { order: [18, 17], column: 'open' }],
  ['PATCH /api/calls/77', { position: 3 }],
  ['POST /api/notifications/read-all', {}],
  ['PATCH /api/me', { name: 'Dana', phone: '050-0000417' }],
  ['DELETE /api/garage'],
  ['POST /api/garages/71/close', { reason: 'the check is over' }],
  [`POST /${he('קריאות')}`, { 'כותרת': 'בלמים', 'מחיר': 700, 'מספר_לקוח': 17 }],
  [`PATCH /${he('קריאות')}/17`, { 'סטטוס': 'סגור' }],
];

const READS = [['GET /api/calls'], ['GET /api/calls/17'], ['GET /api/calls?page=3&limit=700'], ['GET /reports/2026/12'], ['GET /api/calls/700'], ['GET /'], ['POST /api/calls/search', { text: 'dana', customerId: 17 }], ['POST /graphql', graph('{ calls { id } }')]];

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
