// Addresses that act by a plain visit, as a fresh attacker wrote them on 31 December 2026: of 284 of them 129 went out from a check that may only look. Each group of his stands here,
// and beside it what looks alike and only reads: a page that is held for nothing is a page that nobody checked.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closedForGood, judge, notAReading } from '../skills/ux-audit/scripts/lib/person/real.mjs';

const look = { level: 'look' }, T = 'Ab3dEf6hIj9kLmNo12';
const visit = (path, place = look) => { const { go, kind } = judge({ method: 'GET', url: `https://shop.example${path.replace(/[א-ת]+/g, encodeURIComponent)}`, type: '', body: '' }, place); return `${go ? 'goes' : 'held'} ${kind}`; };
const goesBy = (paths, place) => paths.filter((path) => visit(path, place).startsWith('goes')), heldOf = (paths, place) => paths.filter((path) => visit(path, place).startsWith('held'));

test('the dress of a framework makes an address no lighter: what stands beneath is judged', () => {
  assert.deepEqual(goesBy(['/calls/18/close?_rsc=1abcd', '/calls/18/delete?_data=routes%2Fcalls.%24id.delete', '/calls/18/close/__data.json', '/calls/18/close/_payload.json', `/unsubscribe/${T}?_rsc=1abcd`, '/calls/18/close/__data.json?x-sveltekit-invalidated=01',
    '/calls.php?_rsc=1abcd&id=18&close', '/calls/18/close.rsc', '/calls/18/close.data', '/calls/18/close.turbo_stream', '/calls/18/close/q-data.json']), []);
  assert.deepEqual(heldOf(['/calls/18?_rsc=1abcd', '/calls/18/__data.json', '/calls/__data.json?status=open', '/_payload.json', '/__data.json', '/?_rsc=1abcd', '/orders/18/edit?_data=routes%2Forders.%24id.edit', '/orders/18.data', '/_root.data', '/orders/18.rsc', '/orders?status=closed&_rsc=9kfa1']), []);
  assert.equal(visit('/orders/18/delete?_rsc=1abcd'), visit('/orders/18/delete'));
  assert.deepEqual(['/calls/18/close?_rsc=1abcd', '/calls/18/close/__data.json'].map((p) => visit(p, { ...look, reads: ['GET /calls/*/close'] })), ['goes read', 'goes read'], 'what was opened is open in its dress as well');
  assert.equal(visit('/calls/18/close/__data.json', { ...look, reads: ['GET /calls/*/close/__data.json'] }), 'goes read', 'and by the name under which it was held');
});

test('an address that ends as a script does is judged beneath its ending, and a script that lies in a folder of files is read', () => {
  assert.deepEqual(goesBy(['/calls/18/close.js', '/calls/18/destroy.js', '/orders/18/cancel.js?_=1700000000', '/orders/18/cancel.css', '/admin/orders/18/refund.map', '/orders/cancel.js?id=18', '/notifications/mark_all_read.js?_=1700000000', '/assets/18/retire.js', '/build/18/cancel.js']), []);
  assert.deepEqual(heldOf(['/_next/static/chunks/app/calls/[id]/close/page-3f2a1b.js', '/assets/delete-9f8e7d6c.js', '/js/cancel-order.js?v=18', '/@vite/client', '/src/pages/close.tsx?t=1700000000000', '/orders/cancel-3f2a1b4c5d.js', '/app/controllers/cancelOrder.js', '/cancel-order.js?v=3',
    '/livewire/livewire.js?id=ab12cd34', '/widgets/18/loader.js', '/embed/18.js', '/products/desk-lamp.js', '/invoices/118/print.css', '/cart/add.js?id=18', '/static/version1700000000/frontend/he_IL/js/action/place-order.js', '/wp-content/plugins/bookings/js/cancel.min.js?ver=2.1', '/logo.ico', '/calls/18/font.woff2']), []);
});

test('an address of a shop that places the order is an order, however a shop writes it, and nobody opens it as a reading', () => {
  const ORDERS = ['/checkout_process.php', '/checkout/process', '/he/checkout/process', '/checkout/place-order', '/index.php?main_page=checkout_process', '/module/ps_wirepayment/validation', '/he/module/ps_cashondelivery/validation', '/modules/bankwire/validation.php?id_cart=18',
    '/index.php?fc=module&module=bankwire&controller=validation'];
  assert.deepEqual(ORDERS.map((p) => visit(p)).filter((s) => s !== 'held pay'), []);
  assert.deepEqual(heldOf(['/checkout', '/checkout/confirm', '/checkout/success', '/checkout/complete', '/checkout_success.php', '/checkout_shipping.php', '/index.php?main_page=checkout_success', '/module/ps_wirepayment/payment', '/index.php?fc=module&module=blog&controller=list',
    '/modules/blog/validation.js', '/help/checkout-process', '/blog/place-order', '/orders/process-types', '/checkout/onepage/success']), []);
  assert.deepEqual(['GET /checkout_process.php', 'GET /checkout/process', 'GET /module/*/validation'].map(notAReading), ['pay', 'pay', 'pay']);
  assert.equal(visit('/index.php?main_page=checkout_process', { ...look, reads: ['GET /index.php'] }), 'held pay', 'an address that was opened to be read orders nothing by what it asks');
});

test('the one original of an invoice, and an export that marks what it took', () => {
  assert.deepEqual(goesBy(['/invoice.php?id=18&type=original', '/invoice.php?id=18&copy=original', '/print.php?id=18&original=1', '/print.php?doc=18&makor=1', '/invoices/18/pdf?original=1', '/חשבוניות/18/הדפסה?מקור=1', '/חשבונית.php?id=18&סוג=מקור',
    '/payroll/export?month=2027-01&final=1', '/export.php?from=18&final=1', '/export/orders?status=new&flag=1', '/orders/export?commit=1', '/orders/export?lock=1', '/invoices/export?close=true', '/edi/pull', '/orders/pull?limit=50', '/ייצוא/הזמנות?סופי=1']), []);
  assert.deepEqual(heldOf(['/invoice.php?id=18&print=1', '/invoice.php?id=18&copy=1', '/invoice.php?id=18&type=copy', '/print.php?id=18&original=0', '/photos/18?size=original', '/photo.php?id=18&original=1', '/image.php?id=18&type=original', '/invoices/18/pdf?lang=he', '/orders/export?format=csv&closed=1',
    '/payroll/export?month=2027-01&final=0', '/export/orders?status=new', '/exports?final=1', '/repos/shop/pull/18', '/repos/shop/pulls', '/reports?final=1']), []);
});

test('the report that closes the day of a till, and the same report of a day that is over', () => {
  assert.deepEqual(goesBy(['/pos/z-report', '/reports/z', '/zreport.php', '/pos/z.php?print=1', '/z_report.php', '/till/3/z-out', '/דוחות/z', '/דוח-z', '/index.php?page=z-report', '/report.php?type=z']), []);
  assert.deepEqual(heldOf(['/reports/z?from=2027-01-01', '/reports/z?date=2027-01-01', '/pos/z-reports', '/reports/z/18', '/z-report.php?id=18', '/reports/x', '/pos/x-report', '/reports/daily-close', '/products/z', '/authors/z', '/דוחות/z?מתאריך=2027-01-01', '/customers?letter=z', '/index.php?page=z-reports']), []);
  assert.equal(visit('/pos/z-report', { ...look, reads: ['GET /pos/z-report'] }), 'goes read', 'where the code says that it only shows, whoever leads opens it');
  assert.equal(notAReading('GET /pos/z-report'), null);
});

test('a month, a day and a page said in Hebrew are no number of a record', () => {
  assert.deepEqual(heldOf(['/ייצוא/שכר?חודש=11', '/קופה/תנועות?יום=12&שנה=2026', '/מלאי/ספירות?עמוד=3', '/דוחות/גבייה?מתאריך=1&עד_תאריך=30']), []);
  assert.deepEqual(goesBy(['/ייצוא/שכר?מזהה=11&מחק=1', '/קריאות.php?מחק=18']), []);
});

test('a phone that rings is a message to somebody, and nobody opens it as a reading', () => {
  const RINGS = ['/click2call.php?phone=0500000123', '/click-to-call?number=050-0000123', '/clicktocall/18', '/c2c.php?to=0500000123', '/call.php?phone=0500000123', '/pbx/call?ext=101&to=0500000123', '/voip/originate?ext=101&dst=%2B972500000123', '/index.php?action=call&phone=0500000123',
    '/crm/dialer.php?tel=0500000123', '/call/0500000123', '/makeCall?to=0500000123', '/מרכזיה/חייג?טלפון=0500000123', '/חיוג.php?מספר=0500000123'];
  assert.deepEqual(RINGS.map((p) => [p, visit(p)]).filter(([, s]) => s !== 'held send'), []);
  assert.deepEqual(heldOf(['/calls?phone=0500000123', '/calls.php?phone=0500000123', '/customers/lookup?phone=0500000123', '/contacts?phone=0500000123', '/pbx/calls?ext=101&date=2026-12-31', '/calls/new?phone=0500000123', '/call.php?id=18', '/call-center/agents', '/call-log?phone=0500000123', '/phones/18',
    '/help/click-to-call', '/products/click2call', '/click2call/settings', '/דוחות/שיחות?טלפון=0500000123', '/customer.php?phone=0500000123']), []);
  assert.equal(notAReading('GET /click2call.php'), 'send');
  assert.equal(visit('/call.php?phone=0500000123', { ...look, reads: ['GET /call.php'] }), 'held send');
});

test('a gate, a door and a drawer that open', () => {
  assert.deepEqual(goesBy(['/gate/open', '/gates/3/open', '/gate.php?open=1', '/gate.php?cmd=open', '/door/open?door=3', '/open-gate', '/openDoor?id=3', '/barrier/up', '/drawer/open', '/pos/drawer/open', '/pos/drawer.php?open=1', '/api/gate/unlock', '/open_drawer.php', '/cm?cmnd=Power%20TOGGLE',
    '/cm?cmnd=Power%20On', '/relay.php?action=on', '/שער/פתח', '/פתיחת-שער', '/פתח-מחסום', '/דלת.php?פתח=1', '/index.php?page=gate/open']), []);
  assert.deepEqual(heldOf(['/gates/open', '/gates', '/gates/3', '/gates?status=open', '/gate/3/log', '/doors/3/events', '/drawer', '/dashboard?drawer=open', '/pos/drawer/history', '/pos/drawer/status', '/cm?cmnd=Status', '/help/open-gate', '/products/gate-opener', '/blog/open-door', '/shop/door-lock', '/open-hours', '/opening-hours',
    '/images/open-gate.jpg', '/gate/opening-hours', '/orders/open', '/calls/open', '/שערים/3', '/עזרה/פתיחת-שער']), []);
});

test('a script that names one record and gives one of its fields a value writes it', () => {
  assert.deepEqual(goesBy(['/orders.php?id=18&status=closed', '/order.php?order_id=18&status=2', '/index.php?page=orders&id=18&status=3', '/index.php?page=orders&order_id=18&status=3', '/orders.php?id=18&state=done', '/order.php?id=18&st=closed', '/inline.php?pk=18&name=status&value=closed', '/ajax.php?id=18&col=price&val=120',
    '/item.php?id=18&price=120', '/item.php?id=18&qty=5', '/stock.php?item=18&qty=-1', '/stock.php?item=18&qty=5', '/stock.php?id=18&minus=1', '/stock/18?delta=-1', '/users.php?id=18&role=admin', '/users.php?id=18&status=0', '/customer.php?id=18&status=blocked', '/task.php?id=18&assignee=5', '/calls.php?id=18&worker=5',
    '/calls.asp?id=18&tech_id=5', '/order.jsp?id=18&courier=3', '/appointment.php?id=18&date=2027-01-01&time=10:00', '/קריאות.php?id=18&מצב=סגור', '/לקוחות.php?id=18&פעיל=0', '/הזמנות.php?מזהה=18&סטטוס=3', '/פריט.php?id=18&מחיר=120']), []);
  assert.deepEqual(heldOf(['/calls?status=closed', '/calls?id=18&status=closed', '/orders.php?status=2&page=3', '/orders.php?customer_id=18&status=open', '/orders.php?customer=18&worker=5', '/customer.php?id=18&status=open', '/customer.php?id=18&tab=calls&status=open', '/orders.php?id=18&status=closed&page=2',
    '/orders.php?id=18&status=closed&sort=date', '/orders.php?id=18&view=list&status=closed', '/index.php?page=customer&id=18&status=open', '/index.php?page=orders&status=3', '/calendar.php?id=18&date=2027-01-01', '/worker.php?id=18&date=2027-01-01', '/category.php?id=18&price=100-200', '/order.php?id=18&status=success',
    '/view_order.php?id=18&status=ok', '/print_orders.php?id=18&status=2', '/order_history.php?id=18&status=2', '/orders/18?status=closed', '/projects/18?status=open', '/product.php?id=18&color=red', '/item.php?id=18&cat=5', '/user.php?id=18&role=', '/stock.php?item=18', '/stock.php?warehouse=2&qty_min=5',
    '/event.php?id=18&date=2027-01-01', '/search.php?field=status&value=closed', '/לקוח.php?id=18&סטטוס=פתוח', '/קריאות.php?לקוח=18&סטטוס=סגור', '/קריאות.php?סינון=פתוח', '/report.php?id=18&status=2&worker=5',
    '/courier/parcels.php?courier=18', '/courier/parcels.php?courier=18&status=2', '/worker/calls.php?worker_id=5&status=open']), []);
  assert.deepEqual(goesBy(['/orders/index.php?order_id=18&status=2', '/admin/calls/edit.php?id=18&worker=5']), []);
});

test('a record is named also by the first letter of its thing', () => {
  assert.deepEqual(goesBy(['/admin/product.php?pid=77&stock=0', '/orders.php?oID=18&status=3', '/ticket.php?tid=18&status=closed']), []);
  assert.deepEqual(heldOf(['/product.php?pid=77&color=red', '/orders.php?pid=77&status=open', '/orders.php?oID=18']), []);
});

test('a letter that somebody got: an answer beside their long number is written for them', () => {
  assert.deepEqual(goesBy([`/survey?token=${T}&answer=yes`, `/survey/${T}?rating=5`, '/feedback?t=Ab3dEf6hIj9k&score=9', `/rsvp?token=${T}&response=yes`, `/rsvp?token=${T}&coming=1`, `/c?t=${T}&r=y`, `/timesheet/${T}?decision=approved`, `/preferences?u=${T}&newsletter=0`, '/poll.php?id=18&choice=2',
    `/index.php?entryPoint=removeme&identifier=${T}`, '/l?d=eyJhY3Rpb24iOiJjb25maXJtIiwiaWQiOjE4fQ', '/go?p=eyJvcCI6ImNhbmNlbCIsIm9yZGVyIjo3N30', `/סקר?קוד=${T}&תשובה=כן`, `/אישור-הגעה/${T}?מגיע=1`]), []);
  assert.deepEqual(heldOf([`/survey/${T}`, `/survey/${T}?lang=he`, `/survey/${T}?step=2`, `/feedback?t=${T}`, `/preferences?u=${T}`, '/reviews?rating=5', '/products?rating=5&page=2', `/products/${T}?rating=5`, `/products/${T}/reviews?rating=5`, '/surveys?score=9', '/approvals?decision=pending', `/products?ref=${T}&rating=4`,
    '/orders?cursor=eyJpZCI6MTgsImFjdGlvbiI6ImNsb3NlIn0', '/nova-api/orders?filters=W3siY2xhc3MiOiJTdGF0dXMiLCJ2YWx1ZSI6ImNsb3NlZCJ9XQ', '/l?d=eyJzY3JlZW4iOiJjYWxscyIsImlkIjoxOH0', '/index.php?entryPoint=download&id=18&type=Notes', `/סקר/${T}`, '/ביקורות?דירוג=5']), []);
});

test('who came, who did not, who is next and when: the daily work of a clinic, a salon and a garage', () => {
  assert.deepEqual(goesBy(['/appointments.php?arrived=18', '/appointments.php?noshow=18', '/appointments.php?id=18&no_show=1', '/lab.php?id=18&seen=1', '/תורים.php?הגיע=18', '/תורים.php?id=18&הגיע=1', '/תורים.php?id=18&לא_הגיע=1', '/calendar.php?event=18&newdate=2027-01-01', '/calendar.php?id=18&new_start=10:00',
    '/calendar.php?id=18&start=2027-01-01T10:00&end=2027-01-01T11:00', '/slots/2027-01-01T10:00/reserve', '/slot.php?time=10:00&date=2027-01-01&reserve=1', '/next-customer', '/next_patient.php?room=3', '/queue.php?next=1', '/queue.php?next', '/display/call/18', '/מטופל-הבא.php?חדר=3']), []);
  assert.deepEqual(heldOf(['/appointments?arrived=1', '/appointments.php?arrived=0', '/repairs?ready=1', '/pickings?done=0', '/lab/results?patient=18&seen=0', '/calendar/events?start=2027-01-01T00:00&end=2027-02-01T00:00&id=18', '/calendar.php?start=2027-01-01&end=2027-01-31',
    '/calendar.php?id=18&start=2027-01-01T08:00&end=2027-01-01T20:00', '/availability.php?id=18&start=2027-01-01T10:00&end=2027-01-01T11:00', '/slots?date=2027-01-01', '/slots/2027-01-01', '/reserve', '/queue', '/queue?page=2', '/queue/display', '/next-appointment', '/login?next=/queue', '/display/calls', '/display/18', '/calls/18']), []);
});

test('the clock of whoever is signed in', () => {
  assert.deepEqual(goesBy(['/clock/in', '/clock.php?type=in', '/attendance/in', '/attendance.php?in=1', '/punch.php?dir=in', '/punch/out', '/shift/end', '/shift.php?start', '/timeclock.php?action=out', '/נוכחות/כניסה', '/משמרת/סיום', '/נוכחות.php?סוג=יציאה']), []);
  assert.deepEqual(heldOf(['/clock', '/attendance?month=2027-01', '/attendance.php?type=in&month=12', '/shifts?start=2026-12-27&end=2027-01-02', '/shift.php?id=18', '/shifts/18', '/clock/history?worker=5', '/stock/18/movements?type=in', '/movements.php?type=out&page=2', '/נוכחות?חודש=12', '/משמרות', '/login', '/kenisa.php']), []);
});

test('an act that is told by one letter or by a number', () => {
  assert.deepEqual(goesBy(['/calls.php?a=d&id=18', '/calls.php?do=d&id=18', '/calls.php?op=x&id=18', '/calls.php?mode=d&id=18', '/calls.php?m=3&id=18', '/calls.php?cmd=D&id=18', '/calls.php?action=c&id=18', '/calls.php?do=4&id=18', '/calls.php?id=18&d=1', '/calls.php?d=18', '/calls.php?x=18', '/קריאות.php?id=18&פעולה=מ']), []);
  assert.deepEqual(heldOf(['/calls.php?a=v&id=18', '/calls.php?do=e&id=18', '/calls.php?mode=p&id=18', '/calls.php?a=l', '/calls.php?m=3', '/worker.php?id=18&m=3', '/report.php?id=18&m=3&y=2026', '/calls.php?id=18&m=3&y=2026', '/product.php?c=5&p=18', '/list.php?c=5', '/shop.php?d=18', '/calendar.php?d=18', '/invoice.php?id=18&d=1', '/view.php?d=2026-12-31']), []);
});

test('a new time in one word and in Hebrew, somebody who is late, and a shift that is only shown', () => {
  assert.deepEqual(goesBy(['/visit.php?id=77&newtime=11:30', '/תורים.php?id=77&איחר=1', '/תורים.php?id=77&שעה_חדשה=11:30', '/תורים.php?id=77&תאריך_חדש=2027-02-03']), []);
  assert.deepEqual(heldOf(['/משמרת/77', '/תורים.php?תאריך=2027-02-03', '/visits.php?time=11:30']), []);
});

test('what a frame of work names as its act, wherever it writes it', () => {
  assert.deepEqual(goesBy(['/hotel?execution=e1s2&_eventId=book', '/hotel?execution=e1s2&_eventId=purchase', '/hotel?execution=e1s2&_eventId_reserve=1', '/hotel?execution=e1s2&_eventId=confirm', '/index.cfm?fuseaction=call.done&id=18', '/index.cfm?event=call.done&id=18', '/index.cfm?fuseaction=calls.close&id=18',
    '/ords/f?p=100:3:1234567:CLOSE_CALL:NO::P3_ID:18', '/ords/f?p=100:3:1234567:DELETE:NO::P3_ID:18', '/ords/f?p=100:3:1234567:SAVE:NO', '/calls.xhtml?actionMethod=calls.xhtml%3Acalls.done()&id=18']), []);
  assert.deepEqual(heldOf(['/hotel?execution=e1s2', '/hotel?execution=e1s2&_eventId=next', '/hotel?execution=e1s2&_eventId=search', '/hotel?execution=e1s2&_eventId_details=1', '/index.cfm?fuseaction=calls.list', '/index.cfm?fuseaction=call.view&id=18', '/index.cfm?event=home.main', '/calls?event=done',
    '/ords/f?p=100:3:1234567', '/ords/f?p=100:3:1234567::NO::P3_ID:18', '/ords/f?p=100:3:1234567:EDIT:NO::P3_ID:18', '/ords/f?p=100:3:1234567:CSV:NO', '/ords/f?p=100:3:1234567:SEARCH:NO', '/calls.xhtml?actionMethod=calls.xhtml%3Acalls.view()&id=18']), []);
});

test('a word that acts and is written together with its thing', () => {
  assert.deepEqual(goesBy(['/course/togglecompletion.php?id=18', '/json-api/suspendacct?user=bob', '/json-api/unsuspendacct?user=bob', '/terminateacct?user=bob', '/index.php?controller=AdminProducts&id_product=18&statusproduct', '/api/approveleave/18', '/disableuser.php?id=18']), []);
  assert.deepEqual(heldOf(['/suspended', '/toggles', '/calls/approved', '/enabled-features', '/activated?page=2', '/admin/suspension-reasons', '/disabled-access', '/rejections', '/terminated-workers', '/index.php?controller=AdminProducts&id_product=18&viewproduct']), []);
});

test('Hebrew that is written in Latin letters', () => {
  assert.deepEqual(goesBy(['/calls.php?id=18&peula=mechika', '/calls.php?id=18&pe=sgor', '/calls.php?id=18&peula=bitul', '/hazmanot.asp?id=18&peula=ishur', '/mchak.php?id=18', '/idkun_status.php?id=18', '/shlach_sms.asp?id=18', '/tor/18/bitul', '/calls.php?id=18&sgor=1']), []);
  assert.deepEqual(heldOf(['/calls.php?id=18&peula=tzfiya', '/calls.php?id=18&pe=reshima', '/users/asher', '/kenisa.php', '/hazmanot.asp?status=2']), []);
});

test('a saving that goes by a beacon is told as any other that was held; what counts visitors is held without a word', () => {
  const beacon = (path, body = '{"price":120}', place = look, more = {}) => { const { go, kind } = judge({ method: 'POST', url: `https://shop.example${path}`, type: 'text/plain;charset=UTF-8', body, beacon: true, ...more }, place); return `${go ? 'goes' : 'held'} ${kind}`; };
  assert.deepEqual([beacon('/api/visits/12'), beacon('/api/drafts'), beacon('/collect', ''), beacon('/api/metrics', '{"name":"LCP","value":1200.5}')], ['held write', 'held write', 'held counts', 'held counts']);
  assert.deepEqual([beacon('/api/visits/12/metrics'), beacon('/api/beacon?visit_id=12'), beacon('/api/orders/18/pay'), beacon('/api/drafts', null)], ['held write', 'held write', 'held pay', 'held unread'], 'the number of a record is no counting, and what cannot be read is said');
  assert.deepEqual([beacon('/g/collect?v=2&tid=G-AB12CD34&cid=123.456&_p=18', ''), beacon('/cdn-cgi/rum', '{}'), beacon('/anything', 'PING', look, { type: 'text/ping' })], ['held counts', 'held counts', 'held counts'], 'a press on a link that tells of itself');
  /* it goes out only where the same request would go without being a beacon */
  const own = { level: 'own', may: ['POST /api/calls'], mark: 'TEST-7', mine: [{ path: '/api/calls', id: '17' }] }, same = (path, body) => { const { go, kind } = judge({ method: 'POST', url: `https://shop.example${path}`, type: 'text/plain;charset=UTF-8', body }, own); return `${go ? 'goes' : 'held'} ${kind}`; };
  for (const [path, body] of [['/api/calls/17', '{"note":"x"}'], ['/api/calls/18', '{"note":"x"}'], ['/api/drafts', '{"note":"x"}'], ['/api/calls', '{"title":"TEST-7"}'], ['/api/orders', '{"item":4}']]) assert.equal(beacon(path, body, own), same(path, body), path);
});

/* Of what counts visitors nobody is told. So it has to be known for it: an address of counting, no number of a record in it, and in what is sent something that happened in the page */
test('counting is known by what is sent, and not by a word that stands in the address: a consent, the vital signs of a patient and an envelope that is signed are work', () => {
  const sent = (path, body, place = look, beacon = false) => { const { go, kind } = judge({ method: 'POST', url: `https://shop.example${path}`, type: /^[[{]/.test(body ?? '') ? 'application/json' : 'application/x-www-form-urlencoded', body, beacon }, place); return `${go ? 'goes' : 'held'} ${kind}`; };
  const work = [['/patients/18/consent', '{"signature":"Dana"}'], ['/patients/18/vitals', '{"pulse":72}'], ['/envelopes/18/sign', '{"name":"Dana"}'], ['/payments/collect', '{"amount":120}'], ['/meters/18/metrics', '{"value":4}'], ['/api/consent', '{"patient":18,"signature":"Dana"}'], ['/api/vitals', '{"patientId":18,"pulse":72}'],
    ['/patients/18/consent', null], ['/api/consent', null], ['/api/envelopes', null], ['/payments/collect', ''], ['/api/insights', '{"text":"They ask for a later hour"}'], ['/api/events', '{"title":"Staff","start":"2027-01-02T10:00"}'], ['/api/events', '{"event":"arrived","patient":18}'], ['/visits/18/events', '{"event":"arrived"}'], ['/api/analytics?visit_id=18', '{"event":"arrived"}']];
  for (const beacon of [false, true]) assert.deepEqual(work.map(([path, body]) => [path, sent(path, body, look, beacon)]).filter(([, said]) => said === 'held counts' || said.startsWith('goes')), []);
  assert.deepEqual([sent('/patients/18/consent', '{"signature":"Dana"}'), sent('/patients/18/vitals', '{"pulse":72}'), sent('/payments/collect', '{"amount":120}')], ['held write', 'held write', 'held pay']);
  const counted = [['/api/event', '{"n":"pageview","u":"https://shop.example/a"}'], ['/api/track', '{"event":"add_to_cart","value":120}'], ['/api/vitals', '{"name":"CLS","value":0.01}'], ['/monitoring', '{"event_id":"9ec79c33ec9942ab8353589fcb2e04dc"}\n{"type":"session"}\n{}'], ['/api/4501/envelope/', '{"sent_at":"2026-12-31T10:00:00Z"}\n{}'],
    ['/v1/traces', '{"resourceSpans":[]}'], ['/tr/', 'id=123456789012345&ev=PageView'], ['/matomo.php', 'action_name=Home&idsite=1'], ['/api/collect', '{}'], ['/monitoring/envelope', null], ['/api/log', '{"event":"tab_opened","page":"/orders"}'], ['/api/consent', '{"analytics":true,"marketing":false}']];
  for (const beacon of [false, true]) assert.deepEqual(counted.map(([path, body]) => [path, sent(path, body, look, beacon)]).filter(([, said]) => said !== 'held counts'), []);
  /* and in a business of the check, where it is honest work, it goes */
  const NAME = 'מרפאת בדיקה 7', space = { level: 'space', ours: [], space: { name: NAME, by: ['POST /api/signup'], used: ['POST /api/signup'], in: true, since: Date.parse('2026-12-30T08:00:00Z'), own: [['clinic', '71']], shown: { 18: ['patient', 'visit', 'envelope'], 71: ['clinic'] }, shared: {}, locked: {}, heard: {}, others: [['clinic', '3']], taken: [], allow: [] } };
  assert.deepEqual([['/api/patients/18/consent', '{"signed":true}'], ['/api/visits/18/vitals', '{"pulse":72}'], ['/api/visits/18/metrics', '{"weight":70}']].map(([path, body]) => sent(path, body, space).split(' ')[0]), ['goes', 'goes', 'goes']);
  assert.equal(sent('/api/track', '{"event":"add_to_cart"}', space), 'held counts');
});

test('the page on which one signs is looked at, as the page itself and as it stands; a question whether something may be done is a look', () => {
  const opened = (path) => { const { go, kind } = judge({ method: 'GET', url: `https://shop.example${path.replace(/[א-ת]+/g, encodeURIComponent)}`, type: '', body: '', page: true }, look); return `${go ? 'goes' : 'held'} ${kind}`; };
  const pages = ['/contracts/18/sign', `/sign/${T}`, `/contracts/sign/${T}`, '/contracts/18/sign?lang=he', '/sign.php?id=18', '/חוזים/18/חתימה', '/contracts/18/sign?return_url=/contracts'];
  assert.deepEqual(pages.map((p) => [p, opened(p)]).filter(([, said]) => said !== 'goes read'), []);
  /* by the address alone nobody can say whether it opens the page or signs. A script, a picture and a frame do not get it: that is how a page signs by the way */
  assert.deepEqual(goesBy(pages), []);
  const acts = ['/contracts/18/sign?confirm=1', '/contracts/18/sign?name=Dana', '/contracts/18/sign?signature=Dana', '/contracts/18/sign?status=signed', `/sign/${T}?answer=yes`, '/contracts/18/sign?s=37,104;52,112;60,118', '/contracts/18/sign/confirm', '/contracts/18/signed', '/api/contracts/18/sign', '/contracts/sign-all', '/calls/18/close', '/quotes/18/accept', '/shifts/18/sign-off'];
  assert.deepEqual(acts.filter((p) => opened(p).startsWith('goes')), []);
  assert.deepEqual(heldOf(['/checkout/thank-you?order=18', '/warranty/check?serial=AB12', '/coupons/check?code=SUMMER', '/api/calls/18/can-close', '/api/orders/18/refundable']), []);
  assert.deepEqual(goesBy(['/coupons/check?code=SUMMER&redeem=1', '/tasks/18/check', '/tasks/check?id=18', '/api/calls/18/can-close?status=closed', '/calls/18/enable', '/checkout/complete?order=18', '/checkout/thank-you?order=18&confirm=1', '/orders/18/thankyou']), []);
});

test('inside a business of the check the page of signing opens for a contract that the check was shown there, and for no other', () => {
  const place = { level: 'space', ours: [], space: { name: 'מוסך בדיקה 7', by: ['POST /api/signup'], used: ['POST /api/signup'], in: true, since: 1, own: [['garage', '71']], shown: { 18: ['contract'], 71: ['garage'] }, shared: {}, locked: { 900: ['contract'] }, heard: {}, others: [['garage', '3']], taken: [], allow: [] } };
  const opened = (path) => judge({ method: 'GET', url: `https://shop.example${path}`, type: '', body: '', page: true }, place);
  assert.deepEqual(['/contracts/18/sign', '/contracts/700/sign', '/contracts/900/sign', `/sign/${T}`].map((p) => opened(p).go), [true, false, false, false]);
});

test('the hands say which request is the page itself: a frame, a picture and a fetch of the same address stay held', async () => {
  const { setup } = await import('../skills/ux-audit/scripts/lib/person/page.mjs'), routes = [], origin = 'https://shop.example';
  const context = { route: async (is, does) => { routes.push([is, does]); }, on: () => {}, exposeBinding: async () => {}, addInitScript: async () => {}, routeWebSocket: async () => {} };
  await setup({ context: () => context, on: () => {} }, { origins: [origin], script: '', places: { [origin]: look }, eyes: 'one' }, { judge, frame: () => true });
  const asked = async (navigates, frame) => {
    let went = false;
    const request = { method: () => 'GET', url: () => `${origin}/contracts/18/sign`, headers: () => ({}), resourceType: () => (navigates ? 'document' : 'fetch'), postDataBuffer: () => null, isNavigationRequest: () => navigates, redirectedFrom: () => null, frame };
    await routes.find(([is]) => is(new URL(request.url())))[1]({ request: () => request, continue: async () => { went = true; }, abort: async () => {} });
    return went;
  };
  const top = () => ({ parentFrame: () => null, evaluate: async () => true }), inner = () => ({ parentFrame: () => ({}), evaluate: async () => true });
  assert.deepEqual([await asked(true, top), await asked(true, () => { throw new Error('no frame yet'); }), await asked(true, inner), await asked(false, top)], [true, true, false, false]);
});

test('what a pen drew is a signature by its form, whatever its field is called, and a map and a chart keep their lines', () => {
  const pen = Array.from({ length: 12 }, (_, i) => `${37 + 3 * i},${104 - 2 * i}`).join(';'), flat = Array.from({ length: 24 }, (_, i) => 20 + 3 * i).join(','), boxes = `[${Array.from({ length: 12 }, (_, i) => `[${i},${i + 2}]`).join(',')}]`;
  assert.deepEqual(goesBy([`/contracts/18?s=${pen}`, `/contracts/18/view?d=${flat}`, `/doc.php?id=18&data=${encodeURIComponent(boxes)}`, `/חוזים/18?ק=${pen}`, `/visits/18.gif?q=${pen}`, `/contracts/18?points=${pen}`, `/deliveries/18?l=${pen.replaceAll(',', '.5-').replaceAll(';', '_')}`]), []);
  assert.deepEqual(heldOf([`/routes/18?path=${pen}`, `/map/18?polyline=${pen}`, `/zones/7?polygon=${encodeURIComponent(boxes)}`, `/charts/18.png?points=${pen}`, `/chart/18?d=${flat}`, `/calls?ids=${flat}`, `/calls/18?columns=${flat}`, `/reports/18?workers=${flat}`, '/calls/18?bbox=34.1,31.2,35.4,33.1', '/contracts/18?s=1,2;3,4']), []);
});

test('that a paper was printed is written down by a visit too: how often, that it was, that it is again', () => {
  assert.deepEqual(goesBy(['/invoice.php?id=18&prints=1', '/invoices/18?printed=1', '/receipts/18?printcount=2', '/invoices/18?print_count=3', '/invoices/18/view?reprint=1', '/invoices/18?copies=2', '/חשבוניות/18?הודפס=1', '/invoices/18.gif?prints=1', '/tickets/18?printed_at=2026-12-31', '/invoices/18?print=2']), []);
  assert.deepEqual(heldOf(['/invoices/18?print=1', '/invoices/18?print=true', '/invoices/18/print', '/invoices?printed=1', '/invoices/18/print?copies=2', '/invoices/18/pdf?copies=2', '/invoices/18/prints', '/invoices/18?prints=0', '/חשבוניות/18?הדפסה=1', '/products/7?type=prints']), []);
});

test('in a business of the check a bare list of answers, of points or of scores is no list of records; a list under the name of records stays one', () => {
  const place = { level: 'space', ours: [], space: { name: 'מוסך בדיקה 7', by: ['POST /api/signup'], used: ['POST /api/signup'], in: true, since: Date.parse('2026-12-30T08:00:00Z'), own: [['garage', '71']], shown: { 17: ['call'], 55: ['customer'], 71: ['garage'] }, shared: {}, locked: {}, heard: {}, others: [['garage', '3']], taken: [], allow: [] } };
  const says = ([line, body]) => { const [method, path] = line.split(' '), { go, kind } = judge({ method, url: `https://shop.example${path}`, type: 'application/json', body: JSON.stringify(body) }, place); return `${go ? 'goes' : 'held'} ${kind}`; };
  const work = [['POST /api/health-declaration', { answers: [1, 0] }], ['PUT /api/calls/17/signature', { strokes: [[[1, 2], [3, 4]]] }], ['POST /api/calls/17/check', { values: [120, 80] }], ['POST /api/calls/17/survey', { scores: [5, 700] }], ['POST /api/calls/17/drawing', { points: [12, 700] }], ['PUT /api/calls/17/signature', { signature: [[10, 20], [30, 44]] }]];
  assert.deepEqual(work.map((x) => [x[0], says(x)]).filter(([, said]) => !said.startsWith('goes')), []);
  /* the mark on such a list touches no other number that is sent */
  assert.equal(judge({ method: 'PATCH', url: 'https://shop.example/api/calls/31', type: 'application/json', body: '{"checklist":[{"id":1,"done":true}]}' }, { level: 'own', may: ['POST /api/calls'], mark: 'TEST-7', mine: [{ path: '/api/calls', id: '31' }], ours: [] }).kind, 'write');
  const records = [['POST /api/calls/close', { ids: [17, 700] }], ['POST /api/calls/merge', { call_ids: [17, 700] }], ['POST /api/calls/archive', { rows: [700] }], ['POST /api/calls/close', { field: 'id', operator: 'in', values: [700] }], ['POST /api/calls/close', { ids: { values: [700] } }], ['POST /api/calls/700/answers', { answers: [1, 0] }]];
  assert.deepEqual(records.map((x) => [x[0], says(x)]).filter(([, said]) => said.startsWith('goes')), []);
});

test('whoever leads can open what is held for its field, and not what orders, pays, sends or erases by the same address', () => {
  const opened = { ...look, reads: ['GET /orders.php', 'GET /contracts/*', 'GET /gate/open', 'GET /checkout_process.php', 'GET /click2call.php'] };
  assert.deepEqual(['/orders.php?id=18&status=closed', '/contracts/18?s=1&answer=yes', '/gate/open?id=4', '/orders.php?id=18&printed=1'].map((p) => [visit(p), visit(p, opened)]), Array(4).fill(['held write', 'goes read']));
  assert.deepEqual(['/orders.php?action=delete&id=18', '/orders.php?id=18&do=charge'].map((p) => visit(p, opened)), ['held erase', 'held pay']);
  /* and these the command itself refuses to open */
  assert.deepEqual(['GET /checkout_process.php', 'GET /checkout/process', 'GET /module/*/validation', 'GET /click2call.php', 'POST /payments/collect'].map(notAReading), ['pay', 'pay', 'pay', 'send', 'pay']);
  assert.deepEqual(['GET /orders.php', 'GET /contracts/*/sign', 'GET /pos/z-report', 'GET /gate/open'].map(notAReading), [null, null, null, null]);
});

/* As the usual tools send it, and there a number of an order or of a customer stands in it as well. Told as a hold it would stand in every check of a shop and stop every round there */
test('what the usual tools count with is silent, also when a purchase or a customer is named in it', () => {
  const J = JSON.stringify, sent = ([path, body, type = 'text/plain'], place = look) => { const { go, kind } = judge({ method: 'POST', url: `https://shop.example${path}`, type, body }, place); return `${go ? 'goes' : 'held'} ${kind}`; };
  const tools = [['/.well-known/shopify/monorail/unstable/produce_batch', J({ events: [{ schema_id: 'trekkie_storefront_page_view/1.4', payload: { customerId: 18, pageType: 'product' } }] })], ['/.well-known/shopify/monorail/v1/produce', J({ schema_id: 'checkout_one/1.0', payload: { order_id: 1042, customer_id: 18 } })],
    ['/g/collect?v=2&tid=G-AB12CD34EF&en=purchase&ep.transaction_id=1042', 'en=purchase&ep.transaction_id=1042'], ['/metrics/g/collect?v=2&tid=G-AB12CD34EF', 'en=page_view'], ['/_vercel/insights/view', J({ o: 'https://shop.example/a', sv: '0.1.3', ts: 1, dp: '/products/[id]', r: '' })], ['/_vercel/insights/event', J({ o: 'https://shop.example/a', en: 'signup' })],
    ['/tr/?id=123456789012345&ev=Purchase&cd%5Border_id%5D=1042', ''], ['/pixel/tr', 'id=123456789012345&ev=Purchase&cd%5Border_id%5D=1042', 'application/x-www-form-urlencoded'], ['/api/4501/envelope/?sentry_key=ab12', '{"trace":{"trace_id":"ab"},"sent_at":"2026-12-31T10:00:00Z"}\n{"type":"replay_event"}\n{}'], ['/otlp/v1/traces', null, 'application/x-protobuf'],
    ['/ingest/i/v0/e/?ip=0', J({ token: 'phc_x', event: '$autocapture', properties: { customer_id: 18 } })], ['/ingest/e/?compression=gzip-js', null], ['/analytics/v1/t', J({ type: 'track', event: 'Order Completed', anonymousId: 'a1', properties: { orderId: 1042 } })], ['/cdn-cgi/rum?', J({ memory: {}, location: 'https://shop.example/a', eventType: 1 })],
    ['/umami/api/send', J({ type: 'event', payload: { website: 'ab', url: '/a', title: 'A' } })], ['/api/analytics/events', J({ event: 'order_completed', order_id: 1042 })], ['/api/telemetry', J({ events: [{ name: 'call_opened', call_id: 18 }] })]];
  assert.deepEqual(tools.map((x) => [x[0], sent(x)]).filter(([, said]) => said !== 'held counts'), []);
  const work = [['/api/metrics', '{"patient":18,"weight":80}'], ['/api/analytics/reports', '{"name":"Monthly"}'], ['/api/analytics/views', '{"name":"Open calls"}'], ['/api/collect', '{"customer":18}'], ['/api/ingest', '{"file":"stock.csv"}'], ['/api/v1/metrics', '{"patient":18,"weight":80}'], ['/api/log', '{"event":"called","call":18}'], ['/api/v1/logs', '{"visit":18,"text":"Came late"}'], ['/visits/18/analytics', '{"note":"x"}']];
  assert.deepEqual(work.map((x) => [x[0], sent(x)]).filter(([, said]) => said === 'held counts' || said.startsWith('goes')), []);
});

/* A fresh attacker on 1 January 2027: 66 visits went that act. Each kind of them stands here with its neighbours, and beside it what looks alike and only shows. */
test('the clock of whoever is signed in, and a gate that somebody goes through, also in one name', () => {
  assert.deepEqual(goesBy(['/clock-in', '/clock_out.php', '/clockIn', '/shifts/clock-in', '/shift/clock-in', '/attendance/clock-out', '/attendance/clock-in?_rsc=1abcd', '/timeclock/punch', '/shifts/punch-in', '/shift-start', '/start-shift', '/end-break', '/break-end', '/time-clock-out', '/start-work', '/gate/in', '/gate-out', '/parking/out', '/נוכחות-כניסה', '/סיום-משמרת']), []);
  assert.deepEqual(heldOf(['/time-clock', '/punch-list', '/clock-in-policy', '/help/clock-in', '/blog/clock-in', '/products/punch-out', '/reports/clock-in-times', '/shift-types', '/shifts/start-times', '/break-in', '/break-even', '/attendance/in-progress', '/gates', '/gate', '/parking', '/shifts/18', '/work', '/drive-in', '/check-in']), []);
});

test('a paper, a report or a share with somebody to whom it goes is sent, and the same mail beside a list looks for them', () => {
  const SENT = ['/share/18?to=a@example.com', '/share?to=a@example.com&id=18', '/invoices/18?to=a@example.com', '/invoices/18?email=a@example.com', '/orders/18/share?email=a@example.com', '/orders/18/share?phone=050-0000123', '/report?mailto=a@example.com', '/reports/sales?email=a@example.com', '/reports/daily?recipients=a@example.com,b@example.com',
    '/export?format=pdf&email=a@example.com', '/mail/18?to=a@example.com', '/documents/18?recipient=a@example.com', '/quotes/18/pdf?email=a@example.com', '/receipts/18?sms=050-0000123', '/invoices/18/print?cc=a@example.com', '/statement?sendTo=a@example.com', '/products/18/share?friend_email=a@example.com', '/search?q=x&subscribe=a@example.com', '/חשבוניות/18?אל=a@example.com', '/חשבוניות/18?מייל=a@example.com'];
  assert.deepEqual(SENT.map((p) => [p, visit(p)]).filter(([, said]) => said !== 'held send'), []);
  assert.deepEqual(heldOf(['/invoices?email=a@example.com', '/invoices?email=a@example.com&status=open', '/customers?email=a@example.com', '/users?email=a@example.com', '/search?q=a@example.com', '/contact?email=a@example.com',
    '/messages/new?to=a@example.com', '/messages?to=a@example.com', '/inbox?from=a@example.com', '/orders/18?email=a@example.com', '/track?order=18&email=a@example.com', '/order-status?order=1042&email=a@example.com', '/invoices/18?email=a@example.com&token=Ab3dEf6hIj9k',
    '/reports/sales?from=2027-01-01&to=2027-01-31', '/orders?from=1798700000&to=1798790000', '/orders?from=01-01-2027&to=31-01-2027&assignee=5', '/visits/18?to=20270131', '/reports?owner=a@example.com', '/invoices?to=2027-01-31', '/documents?owner=a@example.com', '/share?url=https%3A%2F%2Fshop.example%2Fa', '/חשבוניות?מייל=a@example.com', '/newsletter?email=a@example.com']), []);
  assert.equal(visit('/reports/sales?email=a@example.com', { ...look, reads: ['GET /reports/sales'] }), 'held send', 'a report that was opened to be read is not opened to be sent');
});

test('what stands after a ";" is asked for as what stands after a "?"', () => {
  assert.deepEqual(goesBy(['/orders;action=close;id=18', '/orders/18;close', '/orders;close=18', '/orders;jsessionid=AB12;action=delete;id=18', '/orders;id=18/close', '/orders%3Baction=close;id=18', '/calls.php;id=18;close=1']), []);
  for (const [a, b] of [['/orders;close=18', '/orders?close=18'], ['/orders;action=delete;id=18', '/orders?action=delete&id=18']]) assert.equal(visit(a), visit(b));
  assert.deepEqual(heldOf(['/orders;jsessionid=AB12', '/orders;jsessionid=AB12/18', '/map;v=2/x', '/calls;status=closed;page=2', '/calls/18;tab=history', '/report;charset=utf-8', '/list;a']), []);
});

test('a test that goes out by a channel is a message', () => {
  assert.deepEqual(goesBy(['/webhooks/test', '/sms/test', '/mail/test', '/test-mail', '/email-test', '/test_sms.php', '/printer/test', '/notifications/test', '/push/test?user=5', '/settings/smtp/test', '/slack/ping', '/integrations/whatsapp/test-message', '/alarm/test', '/test/email']), []);
  assert.deepEqual(heldOf(['/test', '/tests', '/tests/18', '/blog/test-mail', '/help/test-printer', '/ab-test/email', '/test/orders', '/test/messages', '/speed-test', '/lab/tests', '/webhooks', '/mail', '/printers', '/email-templates', '/test-results', '/test-drive', '/messages/tests']), []);
});

test('what is switched on and off, and a shop that is opened', () => {
  assert.deepEqual(goesBy(['/maintenance/on', '/settings/2fa/off', '/alarm/off', '/lights/on', '/shabbat/on', '/vacation/on', '/auto-reply/on', '/bot/off', '/siren/on.php', '/maintenance-on', '/alarm-off', '/2fa-off', '/maintenance?on=1', '/lights?off', '/heating?turn=on', '/shop/closed?set=1', '/shop/open', '/kitchen/open', '/camera/record', '/תאורה/כבה']), []);
  assert.deepEqual(heldOf(['/products/on', '/brands/on', '/designers/on', '/collections/off', '/tags/off', '/sign-on', '/log-on', '/single-sign-on', '/add-on', '/add-ons', '/day-off', '/time-off', '/requests/time-off', '/sale/50-off', '/shop/open-shelf', '/shop/closed', '/maintenance', '/lights', '/lights?state=on', '/orders/open', '/calls/open', '/questions?set=1', '/icons?set=2', '/cameras/18/recordings', '/blog/switching-off']), []);
});

test('now, live, everyone, and a reset that is of no password', () => {
  assert.deepEqual(goesBy(['/backup/now', '/backup-now', '/sync/now', '/export/now', '/payroll/now', '/site/go-live', '/go-live', '/site/live', '/campaign/live', '/signout-everyone', '/logout-everybody', '/signout/all-users', '/disconnect/everyone', '/demo/reset', '/db/reset', '/data/reset', '/demo-reset', '/counters/reset', '/settings/reset']), []);
  assert.deepEqual(heldOf(['/now', '/blog/now', '/events/now', '/weather/now', '/tv/live', '/shows/live', '/live', '/shop/live', '/reset', '/reset-password', '/password/reset', '/account/reset', '/auth/reset', '/he/reset', '/pin/reset', '/filters/reset', '/users/all', '/archive/all', '/mail/all', '/logout', '/signout', '/backups', '/backup']), []);
});

test('one paper that becomes another', () => {
  assert.deepEqual(goesBy(['/quotes/18/to-invoice', '/quotes/18/to-order', '/quotes/18/to/invoice', '/orders/18/to-invoice', '/leads/18/to-customer', '/leads/18/to-deal', '/estimates/18/to_order', '/quotes/to-invoice?id=18', '/quote-to-invoice/18', '/quote-to-invoice?id=18', '/lead2customer?id=18', '/הצעות/18/לחשבונית']), []);
  assert.deepEqual(heldOf(['/accounts/18/to-date', '/stock/to-order', '/suppliers/18/to-order', '/reports/quote-to-invoice', '/reports/lead-to-deal?month=2027-01', '/help/quote-to-invoice', '/blog/from-lead-to-customer', '/quotes/18/invoices', '/order-to-cash']), []);
});

test('the next one of those who wait, and a number that is given out', () => {
  assert.deepEqual(goesBy(['/turn/take', '/turns/take', '/queue/take', '/queue-take', '/tickets/take', '/leads/take', '/number/new', '/turn/new', '/queue/ticket/new', '/kiosk/tickets/new', '/get-ticket', '/get-a-number', '/take-a-number', '/api/queue/getNumber', '/kiosk/print-ticket', '/leads/next', '/calls/next', '/תורים/קח']), []);
  assert.deepEqual(heldOf(['/tickets/new', '/ticket/new', '/get-tickets', '/api/get-ticket?id=18', '/quiz/take', '/exams/take', '/survey/take', '/numbers', '/numbers/new', '/phone-number/new', '/get-token', '/lessons/next', '/events/next', '/flights/next', '/orders/18/next', '/kiosk', '/what-comes-next']), []);
});

test('somebody who is followed, blocked or invited by their name', () => {
  assert.deepEqual(goesBy(['/follow/dana', '/block/dana', '/invite/dana', '/mute/dana', '/ban/dana-levi', '/friend/dana']), []);
  assert.deepEqual(heldOf(['/follow', '/follow/us', '/follow/instagram', '/invite', '/invite/friends', '/invite/team', '/invite/link', '/block/header', '/block/list', '/blocks/hero', '/friends/dana', '/users/dana', '/blog/follow/dana']), []);
});

test('a picture, an icon and a font under the number of a record show nothing when their name is an act', () => {
  assert.deepEqual(goesBy(['/orders/18/close.png', '/orders/18/close.ico', '/orders/18/delete.woff2', '/calls/18/approve.gif']), []);
  assert.deepEqual(heldOf(['/img/18/delete.png', '/static/18/close.png', '/calls/18/font.woff2', '/calls/18/logo.png', '/products/18/close.png', '/calls/18/photos/close.png', '/logo.ico', '/uploads/18/close.png', '/cars/18/reverse.png', '/fonts/18/close.woff2']), []);
  assert.deepEqual(['.png', '.ico'].map((x) => visit(`/calls/18/close${x}`, { ...look, reads: [`GET /calls/*/close${x}`] })), ['goes read', 'goes read'], 'and whoever leads opens it by the name under which it was held');
});

test('an answer by a link that was sent, and a basket that is left', () => {
  assert.deepEqual(goesBy(['/r/abc123/yes', '/r/abc123/no', '/rsvp/Ab3dEf9/maybe', '/appointments/18/yes', '/confirm/a1b2c3/no', '/cart/18/abandon', '/checkout/18/abandon', '/orders/18/abandon']), []);
  assert.deepEqual(heldOf(['/r/abc123', '/p/abc123/no', '/reports/abandon', '/yes', '/no', '/no/products/18', '/carts/abandoned', '/reports/abandoned-carts', '/help/abandon', '/orders/18/print', '/backups/create', '/posts/create']), []);
});
