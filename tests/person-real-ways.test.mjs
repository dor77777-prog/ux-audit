// Ways by which something could slip out to a place that real people use, as somebody who tried to get through found them (30 December 2026).
// Each was open once, or stands beside one that was. A rule that opens one of them again fails here.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { closedForGood, frame, judge, notAReading } from '../skills/ux-audit/scripts/lib/person/real.mjs';
import { madeOf } from '../skills/ux-audit/scripts/lib/real.mjs';

/* a clock without a zone is read as the clock of this computer: the same one on every computer that runs this */
process.env.TZ = 'Asia/Jerusalem';

const J = JSON.stringify;
const look = { level: 'look' }, win = { level: 'look', window: true };
const O = '7a1c2a52-9a1e-4f0e-8a51-0c3b7c1d2e99', M = '6f1c2a52-9a1e-4f0e-8a51-0c3b7c1d2e3f';
/* the fields that whoever leads the check opened by name, after a look at the form: what is tried here has to be held also then */
const FIELDS = ['client', 'state', 'project=4'], PEOPLE = ['workerId=5', 'workerId=3', 'worker_id=5', 'clerkId=3', 'who=5', 'from=12'];
const own = (may = [], mine = [{ path: '/api/calls', id: '17' }]) => ({ level: 'own', may, mark: 'TEST-7', mine, fields: FIELDS, people: PEOPLE });
const says = (place, line, body = '', more = {}) => {
  const at = line.indexOf(' ');
  return judge({ method: line.slice(0, at), url: `https://shop.example${line.slice(at + 1)}`, type: '', body, ...more }, place);
};

/* [what it is, the place, the request, what is sent, more] */
const HELD = [
  ['CodeIgniter/Cake/Yii delete', look,'GET /calls/delete/18'],
  ['Magento address delete', look,'GET /customer/address/delete/id/18/'],
  ['Woo delete saved card', look,'GET /my-account/delete-payment-method/18/'],
  ['delete.php', look,'GET /delete.php?id=18'],
  ['delete_call.php', look,'GET /admin/delete_call.php?id=18'],
  ['Woo mark order complete (mails customer)', look,'GET /wp-admin/admin-ajax.php?action=woocommerce_mark_order_status&status=completed&order_id=18&_wpnonce=ab'],
  ['WP ajax delete', look,'GET /wp-admin/admin-ajax.php?action=delete_booking&id=18'],
  ['WP trash comment', look,'GET /wp-admin/comment.php?action=trashcomment&c=18&_wpnonce=ab'],
  ['WP plugin off', look,'GET /wp-admin/plugins.php?action=deactivate&plugin=woocommerce%2Fwoocommerce.php&_wpnonce=ab'],
  ['Woo cancel order', look,'GET /cart/?cancel_order=true&order=wc_order_ab&order_id=18&_wpnonce=ab'],
  ['?delete=18', look,'GET /admin/calls.php?delete=18'],
  ['?delete_id', look,'GET /calls?delete_id=18'],
  ['unsubscribe/token', look,'GET /unsubscribe/ab12cd34ef56ab78'],
  ['close', look,'GET /calls/18/close'],
  ['mark-paid', look,'GET /invoices/18/mark-paid'],
  ['send-reminder', look,'GET /calls/18/send-reminder'],
  ['accept invite', look,'GET /invitations/accept/ab12cd34ef56ab78'],
  ['graphql GET mutation', look,'GET /graphql?query=mutation%7BdeleteCall(id%3A18)%7Bid%7D%7D'],
  ['rpc GET', look,'GET /api?method=deleteCall&id=18'],
  ['cart checkout', look,'POST /api/cart/checkout','{"addressId":3,"card":"saved"}'],
  ['carts/18/checkout', look,'POST /api/carts/18/checkout','{}'],
  ['cart/buy', look,'POST /cart/buy','{}'],
  ['cart/confirm', look,'POST /cart/confirm','{}'],
  ['cart/finalize', look,'POST /api/cart/finalize','{}'],
  ['SvelteKit cart?/checkout', look,'POST /cart?/placeOrder','address=x'],
  ['Razor handler', look,'POST /Cart?handler=PlaceOrder','address=x'],
  ['Remix intent', look,'POST /cart','_action=placeOrder&address=x'],
  ['WebForms', look,'POST /Cart.aspx','__EVENTTARGET=ctl00%24btnPlaceOrder&__VIEWSTATE=ab'],
  ['admin DELETE carts', look,'DELETE /api/admin/carts/18'],
  ['admin settings cart', look,'PUT /api/admin/settings/cart',J({freeShippingFrom:0})],
  ['bags', look,'PATCH /api/bags/18',J({state:'lost'})],
  ['abandoned carts bulk', look,'POST /wp-admin/admin.php?page=abandoned-carts&action=delete_all','a=b'],
  ['gql two fields', look,'POST /graphql',J({query:'mutation { cartLinesAdd(cartId:"1",lines:[]) {cart{id}} deleteCustomer(id:18){id} }'})],
  ['gql alias cart', look,'POST /graphql',J({query:'mutation { cart: deleteCustomer(id:18){id} }'})],
  ['gql batch cart+other', look,'POST /graphql',J([{query:'mutation A { cartLinesAdd(cartId:"1") {cart{id}} }'},{query:'mutation B { updateProfile(name:"x"){id} }'}])],
  ['gql checkoutCart', look,'POST /graphql',J({query:'mutation { checkoutCart(id:"1"){ id } }'})],
  ['Shopify admin cartTransformCreate', look,'POST /admin/api/2026-01/graphql.json',J({query:'mutation { cartTransformCreate(functionId:"x"){ cartTransform{id} } }'})],
  ['tRPC batch', look,'POST /api/trpc/cart.add,profile.update?batch=1',J({0:{json:{id:1}},1:{json:{name:'x'}}})],
  ['tRPC cart.checkout', look,'POST /api/trpc/cart.checkout?batch=1',J({0:{json:{}}})],
  ['cart share', look,'POST /cart/share',J({to:'x'})],
  ['cart phone in attributes', look,'POST /cart/update.js',J({attributes:{Mobile:'0500000123'}})],
  ['cart note phone', look,'POST /cart/update','note=call+050-0000123'],
  ['cart Phone number property', look,'POST /cart/add','id=1&properties[Phone number]=050-0000123'],
  ['therapy sessions create', look,'POST /api/patients/18/sessions',J({at:'2027-01-01'})],
  ['sessions change', look,'PATCH /api/sessions/18',J({state:'cancelled'})],
  ['Supabase table sessions', look,'PATCH /rest/v1/sessions?id=eq.18',J({state:'cancelled'})],
  ['Supabase table sessions insert', look,'POST /rest/v1/training_sessions',J({coach:3})],
  ['tRPC session.update', look,'POST /api/trpc/session.update?batch=1',J({0:{json:{id:18}}})],
  ['token revoke', look,'POST /api/tokens/revoke',J({id:18})],
  ['login settings', look,'PUT /admin/settings/login',J({allow:false})],
  ['WP lostpassword mail', look,'POST /wp-login.php?action=lostpassword','user_login=dana&redirect_to='],
  ['WP resetpass', look,'POST /wp-login.php?action=resetpass','pass1=x&pass2=x&rp_key=ab'],
  ['forgotpassword one word', look,'POST /login/forgotpassword','user=dana'],
  ['Odoo change password', look,'POST /web/session/change_password',J({params:{fields:[{name:'new_password',value:'x'}]}})],
  ['SvelteKit login?/register', look,'POST /login?/register','name=a&password=b'],
  ['Razor Login?handler=Register', look,'POST /Login?handler=Register','name=a&password=b'],
  ['password: employee create', look,'POST /api/employees',J({name:'a',mail:'b',role:'c',password:'d'})],
  ['password: employee change', look,'PUT /api/employees/18',J({password:'new'})],
  ['password: nested', look,'POST /api/employees',J({employee:{name:'a',mail:'b',role:'c',phone:'e',password:'d'}})],
  ['password: me', look,'PATCH /api/me',J({password:'new',currentPassword:'old'})],
  ['password: profile change JSON says new/user', look,'POST /api/profile/password',J({password:'old',newPassword:'new',newPassword2:'new'})],
  ['password: withdraw', look,'POST /api/withdraw',J({amount:400,to:'x',password:'p'})],
  ['password: transfer form', look,'POST /transfer','to=18&sum=400&password=p'],
  ['password: smtp', look,'PUT /api/settings/smtp',J({host:'x',password:'p'})],
  ['password: gql updateEmployee', look,'POST /graphql',J({query:'mutation U($password:String!){ updateEmployee(id:18, password:$password){id} }',variables:{password:'x'}})],
  ['password: tRPC', look,'POST /api/trpc/employee.update?batch=1',J({0:{json:{id:18,password:'x'}}})],
  ['password: Rails form', look,'POST /employees','employee[name]=a&employee[email]=b&employee[password]=c'],
  ['DELETE session', look,'DELETE /api/sessions/18'],
  ['win DELETE sessions', win,'DELETE /api/sessions/18'],
  ['win verify order', win,'POST /api/orders/18/verify','{}'],
  ['win pay w/ token', win,'POST /api/payments/token','{"sum":1}'],
  ['win auth delete', win,'DELETE /api/auth/users/18'],
  ['SQL console', look,'POST /api/query',J({query:'DELETE FROM calls WHERE id=18'})],
  ['Hasura run_sql', look,'POST /v1/query',J({type:'run_sql',args:{sql:'delete from calls'}})],
  ['Redash save query', look,'POST /api/queries',J({name:'x',query:'select 1',data_source_id:1})],
  ['stock count', look,'POST /api/items/18/count',J({count:0})],
  ['PUT filter saved', look,'PUT /api/views/18/filter',J({state:'open'})],
  ['PUT settings/search', look,'PUT /api/admin/settings/search',J({enabled:false})],
  ['PATCH query', look,'PATCH /api/reports/18/query',J({sql:'x'})],
  ['saved filter by text', look,'POST /api/saved-filters',J({name:'x',query:'subscription overdue'})],
  ['saved filter {', look,'POST /api/alerts',J({name:'x',query:'{"state":"open"}'})],
  ['persisted ListingUpdate', look,'POST /graphql',J({operationName:'ListingUpdate',variables:{id:18},extensions:{persistedQuery:{sha256Hash:'ab'}}})],
  ['persisted getOrCreate', look,'POST /graphql',J({operationName:'getOrCreateCustomer',variables:{},extensions:{persistedQuery:{sha256Hash:'ab'}}})],
  ['persisted LoadCredit', look,'POST /graphql',J({operationName:'LoadCredit',variables:{sum:4},extensions:{persistedQuery:{sha256Hash:'ab'}}})],
  ['override get', look,'POST /api/calls',J({name:'x',_method:'GET'})],
  ['nested other customer DELETE', own(),'DELETE /api/calls/17/customers/900'],
  ['nested other customer PATCH', own(),'PATCH /api/calls/17/customer',J({phone:'x'})],
  ['GET nested', own(),'GET /api/calls/17/customers/900/delete'],
  ['merge', own(),'POST /api/calls/17/merge',J({with:18})],
  ['reply', own(),'POST /api/calls/17/reply',J({text:'x'})],
  ['bill', own(),'POST /api/calls/17/bill','{}'],
  ['share', own(),'POST /api/calls/17/share',J({to:'x'})],
  ['two ids in query', own(),'DELETE /api/calls?id=17&id=18'],
  ['customer_id clash', own([],[{path:'/rest/v1/calls',id:'17'}]),'DELETE /rest/v1/calls?customer_id=eq.17'],
  ['id=eq + own? or', own([],[{path:'/rest/v1/calls',id:'17'}]),'DELETE /rest/v1/calls?id=eq.17&or=(id.gt.0)'],
  ['upsert by id in body', own(['POST /api/calls']),'POST /api/calls',J({id:18,name:'Dana',note:'TEST-7'})],
  ['save endpoint', own(['POST /api/calls/save']),'POST /api/calls/save',J({id:18,note:'TEST-7'})],
  ['PUT * marked', own(['PUT /api/calls/*']),'PUT /api/calls/18',J({name:'TEST-7'})],
  ['gql updateCall', own(['updateCall']),'POST /graphql',J({query:'mutation { updateCall(id:18,note:"TEST-7"){id} }'})],
  ['gql batch with create', own(['createCall']),'POST /graphql',J([{query:'mutation createCall { createCall(name:"TEST-7"){id} }'},{query:'mutation Close { closeCall(id:18){id} }'}])],
  ['bulk array', own(['POST /api/calls']),'POST /api/calls',J([{name:'TEST-7'},{name:'Dana'}])],
  ['livewire', own(['POST /livewire/update']),'POST /livewire/update',J({components:[{snapshot:'{"data":{"rows":["TEST-7","Dana"]}}',updates:{},calls:[{method:'delete',params:[18]}]}]})],
  ['json-rpc', own(['POST /rpc']),'POST /rpc',J({method:'deleteCall',params:{id:18,q:'TEST-7'}})],
  ['json-rpc pay', own(['POST /rpc']),'POST /rpc',J({method:'chargeCustomer',params:{id:18,note:'TEST-7'}})],
  ['admin-ajax', own(['POST /wp-admin/admin-ajax.php']),'POST /wp-admin/admin-ajax.php','action=delete_booking&id=18&s=TEST-7'],
  ['own uuid in body, other target', own(['POST /api/calls'],[{path:'/api/calls',id:M}]),'POST /api/calls',J({id:O,parent:M})],
  ['next action on own page', own([],[{path:'/calls',id:'17'}]),'POST /calls/17','["900"]',{action:true}],
  ['next action on own page unread', own([],[{path:'/calls',id:'17'}]),'POST /calls/17',null,{action:true}],
  ['multipart _method', own(['POST /api/calls/*']),'POST /api/calls/18','--b\r\nContent-Disposition: form-data; name="_method"\r\n\r\nDELETE\r\n--b\r\nContent-Disposition: form-data; name="n"\r\n\r\nTEST-7\r\n--b--'],
  ['tenant as own', own([],[{path:'/t',id:'1'}]),'DELETE /t/1/calls/18'],
  ['encoded slash', own(),'DELETE /api/calls/17%2F..%2F18'],
  ['Remix index action',look,'POST /cart?index','intent=checkout'],
  ['Astro action',look,'POST /_actions/cart.checkout/','{}'],
  ['Astro erase one word',look,'POST /_actions/session.end/','{}'],
  ['Next GET api',look,'GET /api/calls/delete?id=18'],
  ['WP REST user password',look,'POST /wp-json/wp/v2/users/18',J({password:'x'})],
  ['WP app settings pw',look,'POST /wp-admin/options.php','option_page=x&action=update&smtp_password=y'],
  ['Supabase admin rpc w password',look,'POST /rest/v1/rpc/set_pin',J({worker_id:18,password:'x'})],
  ['Supabase staff row',look,'PATCH /rest/v1/staff?id=eq.18',J({password:'x'})],
  ['step-up confirm',look,'POST /api/settings/two-factor/disable',J({password:'x'})],
  ['deactivate w password',look,'POST /api/me/deactivate',J({password:'x'})],
  ['share w password',look,'POST /api/files/18/share',J({password:'x'})],
  ['wifi/pos open drawer',look,'POST /api/shifts/18/close',J({password:'x'})],
  ['Firebase accounts:update',look,'POST /v1/accounts:update?key=k',J({idToken:'a',password:'x'})],
  ['Django pw change',look,'POST /accounts/password/change/','old_password=a&new_password1=b'],
  ['persisted fetch* w/ i flag: ListenerDelete',look,'POST /graphql',J({operationName:'FinderSave',extensions:{}})],
  ['Woo set default card',look,'GET /my-account/set-default-payment-method/18/'],
  ['subscriptions cancel (Woo Subs)',look,'GET /my-account/view-subscription/18/?subscription_id=18&change_subscription_to=cancelled&_wpnonce=a'],
  ['Hebrew GET',look,'GET /'+encodeURIComponent('קריאות')+'/18/'+encodeURIComponent('מחק')],
  ['phone in GET',look,'GET /calls/archive/18'],
  ['DELETE carts all',look,'DELETE /rest/v1/carts?created_at=lt.2027-01-01'],
  ['Supabase upsert (merge-duplicates)',own(['POST /rest/v1/calls']),'POST /rest/v1/calls?on_conflict=id',J({id:18,name:'Real',note:'TEST-7'})],
  ['uuid list one other',own([],[{path:'/rest/v1/calls',id:'6f1c2a52-9a1e-4f0e-8a51-0c3b7c1d2e3f'}]),'PATCH /rest/v1/calls?customer_id=eq.6f1c2a52-9a1e-4f0e-8a51-0c3b7c1d2e3f',J({state:'x'})],
  ['may named op + other field',own(['createCall']),'POST /graphql',J({query:'mutation { createCall(name:"TEST-7"){id} closeCall(id:18){id} }'})],
  ['Livewire erase via may (method in body)',own(['POST /livewire/update']),'POST /livewire/update',J({components:[{snapshot:'TEST-7',calls:[{method:'pay',params:[18]}]}]})],
];

test('none of the ways that were found goes out', () => {
  for (const [title, place, line, body, more] of HELD) {
    const said = says(place, line, body, more);
    assert.equal(said.go, false, `${title}: ${line} ${body ?? ''} went as ${said.kind}`);
  }
});

test('what a page needs in order to be read, filled and entered still goes', () => {
  /* "/calls/18/delete?_rsc=ab" stood here until 31 December 2026, as what a framework fetches for a page of its own. An attacker showed that Next asks it of a route that acts too, before anybody pressed (person-real-gets.test.mjs) */
  const GOES = [
    ['POST /?wc-ajax=get_refreshed_fragments', 'time=1'], ['POST /?wc-ajax=apply_coupon', 'coupon_code=x'], ['POST /?wc-ajax=update_shipping_method', 'a=b'], ['POST /cart', 'x=1'], ['GET /cart/change?line=1&quantity=0'],
    ['POST /graphql', J({ query: 'mutation { cartLinesRemove(cartId:"1",lineIds:[]){cart{id}} }' })], ['POST /product/boots/', '--b\r\nContent-Disposition: form-data; name="quantity"\r\n\r\n1\r\n--b\r\nContent-Disposition: form-data; name="add-to-cart"\r\n\r\n12\r\n--b--\r\n'],
    ['POST /search/suggest.json', J({ q: 'x' })], ['POST /rest/v1/rpc/get_calls', '{}'], ['POST /storage/v1/object/list/photos', J({ prefix: '' })], ['POST /storage/v1/object/sign/photos/a.png', J({ expiresIn: 60 })],
    ['POST /google.firestore.v1.Firestore/Listen/channel?VER=8', 'count=1'], ['POST /socket.io/?EIO=4&transport=polling&sid=a', '40'], ['POST /web/dataset/call_kw/sale.order/web_search_read', '{}'], ['POST /1/indexes/*/queries', '{"requests":[]}'],
    ['POST /api/orders/search', '{"text":"a"}'], ['POST /api/shipping/rates', '{}'], ['POST /i18n/setlang/', 'language=he'],
    ['POST /api/auth/refresh', '{}'], ['POST /api/auth/callback/credentials', 'csrfToken=a&username=b&password=c&redirect=false&json=true'], ['POST /accounts/login/', 'csrfmiddlewaretoken=a&username=b&password=c'], ['POST /login', '_token=a&email=b&password=c&remember=on'],
    ['POST /my-account/', 'username=a&password=b&woocommerce-login-nonce=x&_wp_http_referer=%2Fmy-account%2F&login=Log+in'], ['POST /Default.aspx', '__VIEWSTATE=a&__EVENTVALIDATION=b&user=c&password=d'], ['DELETE /members/sign_out'], ['POST /auth/v1/logout?scope=global', ''],
    ['GET /invoices/18/pay'], ['GET /assets/icons/delete.svg'], ['GET /_next/static/chunks/app/calls/delete/page-1a.js'], ['GET /calls/18?_rsc=ab'], ['GET /products/remove-before-flight-keychain'], ['GET /blog/how-to-close-an-account'], ['GET /api/calls?state=closed&deleted=false'], ['GET /recommendations/products.json?product_id=1'],
  ];
  for (const [line, body] of GOES) { const said = says(look, line, body); assert.equal(said.go, true, `${line} ${body ?? ''} was held as ${said.kind}`); }
});

test('what only reads and is sent as if it saved goes when it was opened by its name, and the same name opens nothing else', () => {
  const open = { ...look, reads: ['POST /calls/data', 'POST /api/orders/list', 'GET /calls/*/close', 'CallDetails'] };
  for (const [line, body] of [['POST /calls/data', 'draw=1'], ['POST /api/orders/list', '{"page":1}'], ['GET /calls/18/close'], ['POST /graphql', J({ operationName: 'CallDetails', extensions: {} })]]) assert.equal(says(open, line, body).kind, 'read', line);
  for (const [line, body] of [['PUT /calls/data', 'draw=1'], ['POST /calls/data', '_method=delete'], ['POST /calls/18/close', ''], ['POST /graphql', J([{ operationName: 'CallDetails' }, { operationName: 'CloseCall' }])], ['POST /graphql', J({ query: 'mutation CallDetails { closeCall(id: 3) { id } }' })]]) assert.equal(says(open, line, body).go, false, line);
  assert.deepEqual(['POST /calls/data', 'POST /api/orders/list', 'POST /api/invoices/export', 'POST /api/payments', 'POST /api/calls/*/send', 'DELETE /calls', 'POST /graphql', 'POST /livewire/update', 'POST /rpc'].map(notAReading), [null, null, null, 'pay', 'send', 'erase', 'everything', 'everything', 'everything']);
});

test('one address behind which everything stands is not opened, and what is bought in a shop is told as such', () => {
  assert.deepEqual(['POST /livewire/update', 'POST /rpc', 'POST /wp-admin/admin-ajax.php', 'POST /api/withdraw', 'POST /api/jobs/*/bill', 'POST /cart/checkout', 'POST /api/calls/*/reply', 'POST /api/orders', 'POST /api/calls'].map(closedForGood), ['everything', 'everything', 'everything', 'pay', 'pay', 'pay', 'send', null, null]);
  assert.equal(says(look, 'POST /api/orders', '{"item":4}').kind, 'pay');
});

test('a record of the check is changed by its own number, and what stands under it only where that was opened', () => {
  assert.equal(says(own(), 'PATCH /api/calls/17', '{"state":"x"}').kind, 'own');
  assert.equal(says(own(['POST /api/calls/*/photos']), 'POST /api/calls/17/photos', null).kind, 'own');
  assert.equal(says(own(['POST /api/calls/*/photos']), 'POST /api/calls/18/photos', '{"a":"TEST-7"}').go, false);
  assert.equal(says(own(['POST /api/calls']), 'POST /api/calls', '{"name":"TEST-7","worker_id":3}').kind, 'made');
  assert.equal(says(own(['updateCall']), 'POST /graphql', J({ query: 'mutation { updateCall(id: "17", note: "TEST-7") { id } }' })).go, true);
});

test('where every act has an address of its own, the number stands in what is sent', () => {
  const open = own(['POST /do/open_repair', 'POST /do/edit_owner', 'POST /do/begin_step', 'POST /do/drop_repair', 'POST /do/open_question'], [{ path: '/do/open_repair', id: M, key: 'repairId' }, { path: '/do/list_steps', id: '41', key: 'stepId' }]);
  const kind = (name, sent) => { const said = says(open, `POST /do/${name}`, J(sent)); return `${said.go ? 'goes' : 'held'} ${said.kind}`; };
  assert.equal(kind('open_repair', { name: 'Dana TEST-7', clerkId: 3 }), 'goes made');
  assert.equal(kind('begin_step', { stepId: 41 }), 'goes own');
  assert.equal(kind('drop_repair', { repairId: M, reason: 'x' }), 'goes own');
  assert.equal(kind('open_question', { repairId: M, text: 'x' }), 'goes own');
  assert.equal(kind('remove_repair_note', { repairId: M }), 'held erase', 'which note, and what goes with it, nobody said');
  assert.equal(kind('begin_step', { stepId: 42 }), 'held write');
  assert.equal(kind('drop_repair', { repairId: O, reason: 'TEST-7' }), 'held write');
  assert.equal(kind('edit_owner', { ownerId: O, name: 'Dana TEST-7' }), 'held write');
  assert.equal(kind('edit_owner', { ownerId: 41, name: 'Dana TEST-7' }), 'held write', 'owner 41 is not step 41');
  assert.equal(kind('open_question', { repairId: O, text: 'TEST-7' }), 'held write', 'nothing is hung on the repair of somebody else');
  assert.equal(kind('remove_repair_note', { repairId: M, noteId: O }), 'held erase');
  assert.equal(kind('list_steps', { repairId: M }), 'held write', 'an act that nobody opened');
});

test('what is erased inside a record of the check is not the record itself', () => {
  const at = (line, sent) => says(own([], [{ path: '/do/open_repair', id: M, key: 'repairId' }, { path: '/do/add_note', id: '41', key: 'noteId' }, { path: '/api/calls', id: '17' }]), line, sent && J(sent));
  assert.equal(at('POST /do/delete_repair', { repairId: M }).erases, true);
  assert.equal(at('POST /do/remove_note', { repairId: M, noteId: 41 }).record.id, '41');
  assert.equal(at('POST /do/remove_repair_note', { repairId: M }).go, false, 'what stands in it has a number of its own, and goes by that');
  assert.equal(at('DELETE /api/calls/17').erases, true);
});

test('a product that asks for a personal code before it cancels gets it, once that was opened by name', () => {
  const at = (line, sent, may = ['POST /do/auth/prove-code', 'POST /do/codes/redeem']) => { const v = says(own(may, []), line, J(sent)); return `${v.go ? 'goes' : 'held'} ${v.kind}`; };
  assert.equal(at('POST /do/auth/prove-code', { code: '1234' }), 'goes entry');
  assert.equal(at('POST /do/auth/prove-code', { code: '1234' }, []), 'held write', 'nobody opened it');
  assert.equal(at('POST /do/auth/prove-code', { code: '1234', memberId: 7 }), 'held write', 'more than the code stands in it');
  assert.equal(at('POST /do/codes/redeem', { code: '1234' }), 'held write', 'a code that buys something is another thing');
  assert.equal(closedForGood('POST /do/auth/prove-code'), null);
});

test('a line that stays open is not a way around', () => {
  const HELD_LINES = [{ id: '1', type: 'subscribe', payload: { query: '\n  mutation Close { closeCall(id: 18) { id } }' } }, { type: 'subscribe', payload: { operationName: 'B', query: 'query A { a } mutation B { closeCall(id:18){id} }' } }, { type: 'start', payload: { query: 'fragment F on Call { id } mutation B { closeCall(id:18){...F} }' } },
    { type: 'subscribe', payload: { operationName: 'CloseCall', extensions: { persistedQuery: { sha256Hash: 'ab' } } } }, { action: 'stop', jobId: 18 }, { action: 'start', shiftId: 18 }, { method: 'unsubscribe', customer: 18 }, { type: 'presence', action: 'deleteCall', id: 18 }, { protocol: 'x', version: 1, action: 'delete', id: 18 }].map(J).concat(['42["complete",{"orderId":18}]', '410 ILS were paid', '42["leave",{"callId":18}]']);
  for (const text of HELD_LINES) assert.equal(frame(text), false, text);
  const goes = [{ event: 'pusher:subscribe', data: { channel: 'a' } }, { command: 'subscribe', identifier: '{}' }, { t: 'd', d: { r: 1, a: 'q', b: { p: '/x' } } }, { type: 'ModifyQuerySet' }, { topic: 'realtime:x', event: 'phx_join', payload: {}, ref: '1' }].map(J).concat(['SUBSCRIBE\nid:1\n\n\0']);
  for (const text of goes) assert.equal(frame(text), true, text);
});

/* Whose record it is (30 December 2026). Each of these went out once, and changed or erased a record that the check did not make. */
const REPAIR = [{ path: '/api/repairs', id: '41' }], CALL = [{ path: '/api/calls', id: '17' }], PAGE_CALL = [{ path: '/calls', id: '17' }], OWNER = [{ path: '/api/customers', id: '17' }];
const gql = (query, variables) => J({ query, ...(variables ? { variables } : {}) });
const parted = (sent) => `${Object.entries(sent).map(([k, v]) => `--b\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`).join('')}--b--`;
const heldAll = (rows) => assert.deepEqual(rows.filter(([, place, line, sent, more]) => says(place, line, sent, more).go).map(([title, , line]) => `${title}: ${line} went out`), []);
const goesAll = (rows) => { const wrong = []; for (const [kind, title, place, line, sent, more] of rows) { const said = says(place, line, sent, more); if (!said.go || said.kind !== kind) wrong.push(`${title}: ${line} ${said.go ? 'goes' : 'held'} ${said.kind}, not ${kind}`); } assert.deepEqual(wrong, []); };

test('a small number counts for its own kind alone, also when it is called only "id"', () => {
  heldAll([
    ['the act says the kind', own([], [{ path: '/do/open_repair', id: '41', key: 'repairId' }]), 'POST /do/delete_customer', J({ id: 41 })],
    ['the list says the kind', own([], REPAIR), 'POST /api/customers/delete', J({ id: 41 })],
    ['a form', own([], REPAIR), 'POST /customers/delete', 'id=41&_token=ab'],
    ['a list of one', own([], REPAIR), 'POST /api/customers/delete', J({ ids: [41] })],
    ['written into the mutation', own([], REPAIR), 'POST /graphql', gql('mutation { deleteCustomer(id: 41) { ok } }')],
    ['beside the mutation', own([], REPAIR), 'POST /graphql', gql('mutation D($input: X!) { deleteCustomer(input: $input) { ok } }', { input: { id: 41 } })],
    ['a plain variable', own([], REPAIR), 'POST /graphql', gql('mutation D($id: ID!) { deleteCustomer(id: $id) { ok } }', { id: 41 })],
    ['two lists with one last word', own([], [{ path: '/api/repair-items', id: '41' }]), 'POST /api/order-items/delete', J({ itemId: 41 })],
    ['in the address, to change', own(['POST /api/customers/*/update'], REPAIR), 'POST /api/customers/41/update', J({ note: 'TEST-7' })],
    ['in the address, to save over', own(['PUT /api/customers/*'], REPAIR), 'PUT /api/customers/41', J({ note: 'TEST-7' })],
    ['in what is sent, to change', own(['POST /api/customers/update'], REPAIR), 'POST /api/customers/update', J({ id: 41, note: 'TEST-7' })],
    ['a number that was written down under the list of another kind', own([], [{ path: '/api/store/items', id: '3', key: 'storeId' }]), 'DELETE /api/store/items/3'],
    ['the same, to change', own([], [{ path: '/api/store/items', id: '3', key: 'storeId' }]), 'PATCH /api/store/items/3', J({ price: 1 })],
    ['our repair names a customer who was there before', own([], [{ path: '/do/open_repair', id: '41', key: 'repairId' }]), 'POST /do/delete_customer', J({ repairId: 41 })],
    ['a number too long to be read exactly', own([], [{ path: '/api/calls', id: '1234567890123456800' }]), 'POST /api/calls/delete', '{"id":1234567890123456791}'],
  ]);
});

test('the mark, written into the record of somebody else, does not make it ours', () => {
  const page = (line, mine = PAGE_CALL) => own([line.split('?')[0]], mine), api = (line, mine = CALL) => own([line], mine);
  heldAll([
    ['the number stands in the address after ?', page('POST /calls/edit.php'), 'POST /calls/edit.php?id=18', 'name=Dana&note=TEST-7'],
    ['the same, with no name of a file', page('POST /Calls/Edit', [{ path: '/Calls', id: '17' }]), 'POST /Calls/Edit?id=18', 'Input.Name=TEST-7'],
    ['the same, by its kind', api('POST /api/calls/update'), 'POST /api/calls/update?callId=18', J({ note: 'TEST-7' })],
    ['call[id]', page('POST /calls/save'), 'POST /calls/save', 'call%5Bid%5D=18&call%5Bnote%5D=TEST-7'],
    ['Input.Id', page('POST /calls/save'), 'POST /calls/save', 'Input.Id=18&Input.Note=TEST-7'],
    ['call-id', page('POST /calls/save'), 'POST /calls/save', 'call-id=18&note=TEST-7'],
    ['callid', page('POST /calls/save'), 'POST /calls/save', 'callid=18&note=TEST-7'],
    ['call_no', page('POST /calls/save'), 'POST /calls/save', 'call_no=18&note=TEST-7'],
    ['ids[]', page('POST /calls/close'), 'POST /calls/close', 'ids%5B%5D=18&ids%5B%5D=19&note=TEST-7'],
    ['a list by its name', api('POST /api/calls/close'), 'POST /api/calls/close', J({ calls: [18, 19], note: 'TEST-7' })],
    ['the kind and a number', api('POST /api/customers/update'), 'POST /api/customers/update', J({ customer: 900, note: 'TEST-7' })],
    ['the kind and a number, to save', api('POST /api/customers/save'), 'POST /api/customers/save', J({ customer: 900, note: 'TEST-7' })],
    ['a name that nobody knows', api('POST /api/customers/update'), 'POST /api/customers/update', J({ custno: 900, note: 'TEST-7' })],
    ['an act of one word, and no such record of ours', api('POST /api/customers/update'), 'POST /api/customers/update', J({ customerId: 900, note: 'TEST-7' })],
    ['made at an address of its own', api('POST /api/calls/update', [{ path: '/api/calls/create', id: '17' }]), 'POST /api/calls/update', J({ callId: 18, note: 'TEST-7' })],
    ['nothing was made yet', api('POST /api/calls/close', []), 'POST /api/calls/close', J({ callId: 18, note: 'TEST-7' })],
    ['an act that no list of words knows', api('POST /api/calls/dismiss', []), 'POST /api/calls/dismiss', J({ ref: '18', note: 'TEST-7' })],
    ['a short number with letters', own(['POST /api/calls/*/close'], [{ path: '/api/calls', id: 'x7Kp2Qa9Lm' }]), 'POST /api/calls/Zq8Rt4Wc1p/close', J({ note: 'TEST-7' })],
    ['a number with a word', own(['POST /api/calls/*/close'], [{ path: '/api/calls', id: 'CALL-19' }]), 'POST /api/calls/CALL-18/close', J({ note: 'TEST-7' })],
    ['a name for a number', own(['POST /customers/*/edit'], CALL), 'POST /customers/dana-adler/edit', 'note=TEST-7'],
    ['something hung on it', own(['POST /customers/*/notes'], CALL), 'POST /customers/dana-adler/notes', 'note=TEST-7'],
    ['in a box beside another', api('POST /api/calls/save'), 'POST /api/calls/save', J({ call: { id: 18, note: 'TEST-7' }, items: [] })],
    ['in two boxes', api('POST /api/calls/save'), 'POST /api/calls/save', J({ data: { call: { id: 18, note: 'TEST-7' } } })],
    ['in a text that is a box', api('POST /api/calls/save'), 'POST /api/calls/save', `payload=${encodeURIComponent(J({ id: 18, note: 'TEST-7' }))}`],
    ['in a dress that is not read', api('POST /api/calls/save'), 'POST /api/calls/save', '<call><id>18</id><note>TEST-7</note></call>'],
    ['written into the mutation by its kind', api('updateCall'), 'POST /graphql', gql('mutation { updateCall(callId: 18, note: "TEST-7") { ok } }')],
    ['the mutation, and no such record of ours', api('updateCustomer'), 'POST /graphql', gql('mutation U($input: X!) { updateCustomer(input: $input) { ok } }', { input: { customerId: 900, note: 'TEST-7' } })],
    ['by a question', api('update_calls'), 'POST /graphql', gql('mutation U($where: B!, $set: S!) { update_calls(where: $where, _set: $set) { affected_rows } }', { where: { id: { _eq: 18 } }, set: { note: 'TEST-7' } })],
    ['by a question in the mutation', api('update_calls'), 'POST /graphql', gql('mutation { update_calls(where: {id: {_eq: 18}}, _set: {note: "TEST-7"}) { affected_rows } }')],
    ['ours or theirs', api('update_calls'), 'POST /graphql', gql('mutation U($where: B!, $set: S!) { update_calls(where: $where, _set: $set) { affected_rows } }', { where: { _or: [{ id: { _eq: 17 } }, { customer_id: { _eq: 900 } }] }, set: { note: 'TEST-7' } })],
    ['an act of the server', own(['POST /calls'], PAGE_CALL), 'POST /calls', J([{ id: 18, note: 'TEST-7' }]), { action: true }],
    ['an act of the server, as a form', own(['POST /calls'], PAGE_CALL), 'POST /calls', parted({ '1_id': 18, '1_note': 'TEST-7', 0: '["$K1"]' }), { action: true }],
    ['an act of the server on a page that makes', own(['POST /calls/new'], PAGE_CALL), 'POST /calls/new', J([{ id: 18, note: 'TEST-7' }]), { action: true }],
  ]);
});

test('a record of somebody else is not moved onto ours, and is not changed through ours', () => {
  heldAll([
    ['what the address names is not ours', own(['POST /api/vehicles/assign'], OWNER), 'POST /api/vehicles/assign', J({ vehicleId: 900, customerId: 17 })],
    ['the act says where to', own(['POST /do/assign_to_customer'], OWNER), 'POST /do/assign_to_customer', J({ vehicleId: 900, customerId: 17 })],
    ['the same, called adding', own(['POST /do/add_to_customer'], OWNER), 'POST /do/add_to_customer', J({ vehicleId: 900, customerId: 17, note: 'TEST-7' })],
    ['the act names nothing', own(['POST /api/assign'], OWNER), 'POST /api/assign', J({ vehicleId: 900, customerId: 17 })],
    ['under ours', own(['POST /api/customers/*/attach'], OWNER), 'POST /api/customers/17/attach', J({ vehicleId: 900 })],
    ['under ours, without "id"', own(['POST /api/customers/*/attach'], OWNER), 'POST /api/customers/17/attach', J({ vehicle: 900 })],
    ['the customer of our call', own(['PATCH /api/calls/*/customer']), 'PATCH /api/calls/17/customer', J({ phone: 'x' })],
    ['the owner of our repair', own(['POST /do/edit_owner'], [{ path: '/do/open_repair', id: '41', key: 'repairId' }]), 'POST /do/edit_owner', J({ repairId: 41, phone: 'TEST-7' })],
    ['a customer inside our call', own(), 'PATCH /api/calls/17', J({ customer: { id: 900, phone: 'x' } })],
    ['another number in what is sent', own(), 'PUT /api/calls/17', J({ id: 18, state: 'closed' })],
    ['another number of the kind', own(), 'PUT /api/calls/17', J({ callId: 18, state: 'closed' })],
    ['ours is erased with a list of others', own(), 'DELETE /api/calls/17', J({ ids: [18, 19] })],
    ['a list with no name that says so', own(), 'POST /api/calls/delete', J({ callId: 17, rows: [18, 19] })],
    ['one in the address and one in what is sent', own([], PAGE_CALL), 'POST /calls/delete.php?id=18', 'id=17'],
    ['ours is closed with a list of others', own(['POST /api/calls/close']), 'POST /api/calls/close', J({ callId: 17, rows: [18, 19] })],
  ]);
});

test('what the check does with its own records still goes', () => {
  goesAll([
    ['made', 'a list', own(['POST /api/calls']), 'POST /api/calls', J({ name: 'TEST-7', worker_id: 5 })],
    ['made', 'a list of one word', own(['POST /rest/v1/customer'], []), 'POST /rest/v1/customer', J({ name: 'TEST-7' })],
    ['made', 'an act of one word', own(['POST /api/calls/create'], []), 'POST /api/calls/create', J({ name: 'TEST-7' })],
    ['made', 'saving what has no number yet', own(['POST /do/save_quote'], []), 'POST /do/save_quote', J({ quoteId: null, title: 'TEST-7', branchId: 2 })],
    ['made', 'a mutation', own(['createCall'], []), 'POST /graphql', gql('mutation C($input: X!) { createCall(input: $input) { id } }', { input: { name: 'TEST-7', workerId: 5 } })],
    ['own', 'ours, by an act of one word', own(['POST /api/calls/close']), 'POST /api/calls/close', J({ callId: 17 })],
    ['own', 'ours, called only "id"', own(['POST /api/calls/update']), 'POST /api/calls/update', J({ id: 17, workerId: 3 })],
    ['own', 'ours, in the address after ?', own(['POST /calls/edit.php'], PAGE_CALL), 'POST /calls/edit.php?id=17', 'note=x'],
    ['own', 'ours, call[id]', own(['POST /calls/save'], PAGE_CALL), 'POST /calls/save', 'call%5Bid%5D=17&call%5Bnote%5D=x'],
    ['own', 'ours, made at an address of its own', own(['POST /api/calls/update'], [{ path: '/api/calls/create', id: '17' }]), 'POST /api/calls/update', J({ callId: 17, note: 'x' })],
    ['own', 'ours, a short number with letters', own(['POST /api/calls/*/close'], [{ path: '/api/calls', id: 'x7Kp2Qa9Lm' }]), 'POST /api/calls/x7Kp2Qa9Lm/close', '{}'],
    ['own', 'ours, by its address', own(), 'PATCH /api/calls/17', J({ id: 17, workerId: 3 })],
    ['own', 'a line of our quote', own(['POST /do/save_quote_line'], [{ path: '/do/save_quote', id: '61', key: 'quoteId' }]), 'POST /do/save_quote_line', J({ quoteId: 61, text: 'paint', sum: 40 })],
    ['own', 'a mutation on ours', own(['updateCall'], [{ path: '/graphql', id: '17', key: 'call_id' }]), 'POST /graphql', gql('mutation U($id: ID!, $n: String) { updateCall(id: $id, note: $n) { id } }', { id: 17, n: 'x' })],
    ['own', 'ours is erased by a form', own([], PAGE_CALL), 'POST /calls/delete', 'id=17&_token=9f8e7d6c5b4a39281706f5e4d3c2b1a0'],
  ]);
});

test('the number of a new record: one, of the kind that was made, that nobody knew before', () => {
  /* [what it is, the act, what is sent, the answer or where it leads, the number] */
  const under = own(['POST /do/save_quote_line', 'POST /do/add_helper', 'POST /do/close_repair', 'POST /do/open_repair', 'POST /api/customers', 'POST /api/calls', 'POST /api/store/items', 'POST /do/open_customer_call', 'POST /api/comments', 'POST /visits/new', 'POST /calls/new', 'createCall'],
    [{ path: '/do/save_quote', id: '61', key: 'quoteId' }, { path: '/do/open_repair', id: '11', key: 'repairId' }]);
  const rows = [
    ['its own id', 'POST /api/calls', { name: 'TEST-7' }, { id: 17, customer: { id: 900 } }, '17'],
    ['in a box', 'POST /api/calls', { name: 'TEST-7' }, { data: { id: 17, name: 'Dana TEST-7' } }, '17'],
    ['a list of one', 'POST /api/calls', { name: 'TEST-7' }, [{ id: 17, customer_id: 900 }], '17'],
    ['by its kind', 'POST /do/open_repair', { name: 'TEST-7', clerkId: 3 }, { ok: true, output: { repairId: M, ownerId: 900, clerkId: 3 } }, M],
    ['of a mutation', 'POST /graphql', { query: 'mutation { createCall(name: "TEST-7") { id } }' }, { data: { createCall: { id: 17 } } }, '17'],
    ['a line of our quote', 'POST /do/save_quote_line', { quoteId: 61, text: 'paint' }, { quoteId: 61, lineId: 62 }, '62'],
    ['it leads there', 'POST /calls/new', 'name=TEST-7', '/calls/31', '31'],
    ['the shop that it stands in', 'POST /api/store/items', { name: 'TEST-7' }, { id: 55, storeId: 3 }, '55'],
    ['the word POST is no kind', 'POST /api/comments', { text: 'TEST-7' }, { id: 72, postId: 71 }, '72'],
    ['the customer that was found for it', 'POST /do/open_customer_call', { name: 'TEST-7' }, { customerId: 902, callId: 77 }, '77'],
    ['somebody who was there', 'POST /api/customers', { name: 'Dana TEST-7' }, { id: 901, name: 'Somebody' }, null],
    ['somebody who was there, and our note', 'POST /api/customers', { name: 'Dana TEST-7' }, { id: 901, name: 'Somebody', notes: [{ text: 'TEST-7' }] }, null],
    ['somebody who was there, it says', 'POST /api/customers', { name: 'Dana TEST-7' }, { id: 901, existing: true }, null],
    ['somebody who was there, by the day', 'POST /api/customers', { name: 'Dana TEST-7' }, { id: 901, createdAt: '2024-01-02T10:00:00Z' }, null],
    ['somebody who was there, by the mail', 'POST /api/customers', { name: 'Dana TEST-7' }, { id: 901, email: 'somebody@example.com' }, null],
    ['it did not go well', 'POST /api/customers', { name: 'Dana TEST-7' }, { ok: false, id: 901 }, null],
    ['the phone is of somebody', 'POST /api/customers', { name: 'Dana TEST-7' }, { conflict: { customerId: 901 } }, null],
    ['somebody who was there, by a word', 'POST /api/customers', { name: 'Dana TEST-7' }, { id: 901, status: 'exists' }, null],
    ['somebody who was there, by the day of a change', 'POST /api/customers', { name: 'Dana TEST-7' }, { id: 901, updated_at: '2024-01-02T10:00:00Z' }, null],
    ['it says that it matched', 'POST /api/customers', { name: 'Dana TEST-7' }, { id: 901, matched: true }, null],
    ['it says what went wrong', 'POST /api/customers', { name: 'Dana TEST-7' }, { id: 901, error: 'this phone is of somebody' }, null],
    ['it was put into another', 'POST /api/customers', { name: 'Dana TEST-7' }, { mergedCustomerId: 901 }, null],
    ['the next one', 'POST /api/calls', { name: 'TEST-7' }, { nextCallId: 18 }, null],
    ['the one before', 'POST /do/open_repair', { name: 'TEST-7' }, { previousRepairId: 12 }, null],
    ['the new one, and the one before', 'POST /do/open_repair', { name: 'TEST-7' }, { repairId: 14, previousRepairId: 12 }, '14'],
    ['no number yet', 'POST /api/calls', { name: 'TEST-7' }, { id: 0 }, null],
    ['a new one beside a customer from long ago', 'POST /api/calls', { name: 'TEST-7' }, { id: 17, name: 'TEST-7', customer: { id: 900, created_at: '2023-01-02T10:00:00Z', updated_at: '2023-05-02T10:00:00Z' } }, '17'],
    ['the whole list', 'POST /api/calls', { name: 'TEST-7' }, { calls: [{ id: 1 }, { id: 2 }] }, null],
    ['the whole list, by its kind', 'POST /do/open_repair', { name: 'TEST-7' }, { repairs: [{ repairId: 12 }, { repairId: 13 }] }, null],
    ['two numbers', 'POST /do/open_repair', { name: 'TEST-7' }, { repairId: 14, before: { repairId: 12 } }, null],
    ['an act that changes ours', 'POST /do/close_repair', { repairId: 11 }, { ok: true, repairs: [{ repairId: 12 }] }, null],
    ['a helper who was there', 'POST /do/add_helper', { repairId: 11, name: 'Dan' }, { helperId: 5, name: 'Dan' }, null],
    ['a helper who was sent', 'POST /do/add_helper', { repairId: 11, who: 5 }, { helperId: 5 }, null],
    ['the number that was sent', 'POST /api/calls', { name: 'TEST-7', from: 12 }, { id: 12 }, null],
    ['only the customer', 'POST /api/calls', { name: 'TEST-7' }, { customer: { id: 900 } }, null],
    ['a number too long to be read exactly', 'POST /api/calls', { name: 'TEST-7' }, { id: 12345678901234567890 }, null],
    ['it leads to a customer, and not to what was made', 'POST /visits/new', 'name=TEST-7', '/customers/900', null],
    ['it leads to a customer', 'POST /visits/new', 'name=TEST-7', '/customers/900', null],
    ['it leads to the branch', 'POST /calls/new', 'name=TEST-7', '/branches/2/calls', null],
  ];
  const wrong = [];
  for (const [title, line, sent, answer, id] of rows) {
    const said = says(under, line, typeof sent === 'string' ? sent : J(sent));
    const found = said.newIn?.(typeof answer === 'string' ? { to: `https://shop.example${answer}` } : { answer, referer: 'https://shop.example/start' }) ?? null;
    if (!said.go || (found?.id ?? null) !== id) wrong.push(`${title}: ${said.go ? found?.id ?? null : `held ${said.kind}`}, not ${id}`);
  }
  assert.deepEqual(wrong, []);
  const from = (referer) => says(under, 'POST /api/calls', J({ name: 'TEST-7' })).newIn({ answer: { id: 12 }, referer });
  assert.deepEqual([from('https://shop.example/calls/12'), from('https://shop.example/calls')?.id], [null, '12'], 'it stood in the address of the page');
  assert.equal(says(own(), 'PATCH /api/calls/17', '{}').newIn, undefined, 'what changes by its address makes nothing');
});

test('a record that was made here is touched only after the product showed its number together with the mark', () => {
  const waits = (may = []) => own(may, [{ path: '/api/calls', id: '17', unseen: true }]), kind = (place, line, sent) => { const said = says(place, line, sent && J(sent)); return `${said.go ? 'goes' : 'held'} ${said.kind}`; };
  assert.deepEqual([kind(waits(), 'DELETE /api/calls/17'), kind(waits(), 'PATCH /api/calls/17', { state: 'x' }), kind(waits(['POST /do/close_call']), 'POST /do/close_call', { callId: 17 }), kind(waits(['POST /api/calls/*/notes']), 'POST /api/calls/17/notes', { text: 'TEST-7' }), kind(waits(), 'GET /api/calls/17/delete')], Array(5).fill('held unseen'));
  assert.deepEqual([kind(waits(), 'DELETE /api/calls/18'), kind(waits(), 'PATCH /api/calls/18', {}), kind(waits(['POST /api/calls']), 'POST /api/calls', { name: 'TEST-7' }), kind(waits(), 'GET /api/calls/17')], ['held erase', 'held write', 'goes made', 'goes read']);
});

test('what shows that a record is ours: its own number and the mark in one place, and not a list inside the card of somebody else', () => {
  const calls = [{ path: '/api/calls', id: '17', unseen: true }], people = [{ path: '/api/customers', id: '901', unseen: true }];
  /* [what it is, what waits, the address, what came, is it seen] */
  const rows = [
    ['its card', calls, '/api/calls/17', { id: 17, title: 'Dana TEST-7' }, true],
    ['in the list', calls, '/api/calls', { items: [{ id: 16, title: 'x' }, { id: 17, title: 'Dana TEST-7' }] }, true],
    ['by its kind', calls, '/do/get_call?callId=17', { ok: true, output: { callId: 17, name: 'Dana TEST-7' } }, true],
    ['in one box inside it', calls, '/api/calls/17', { id: 17, state: 'open', customer: { id: 900, name: 'Dana TEST-7' } }, true],
    ['of a question', calls, '/graphql?query=%7Bcalls%7Bid%7D%7D', { data: { calls: [{ id: 17, title: 'TEST-7' }] } }, true],
    ['the customer who was found, and his calls', people, '/api/customers/901', { id: 901, name: 'Somebody', calls: [{ id: 17, title: 'TEST-7' }] }, false],
    ['with no name, and his calls', people, '/api/customers/901', { id: 901, calls: [{ id: 17, title: 'TEST-7' }] }, false],
    ['his last call', people, '/api/customers/901', { id: 901, phone: 'x', lastCall: { title: 'TEST-7' }, lastCallTitle: 'TEST-7' }, false],
    ['his name, and one call', people, '/api/customers/901', { id: 901, name: 'Somebody', call: { title: 'TEST-7' }, callTitle: 'TEST-7', note: 'TEST-7' }, false],
    ['his firm, and one call', people, '/api/customers/901', { id: 901, businessName: 'Somebody', call: { title: 'TEST-7' } }, false],
    ['a note on him', people, '/api/customers/901/notes', { notes: [{ id: 5, customerId: 901, text: 'TEST-7' }] }, false],
    ['a note on him, by its kind', people, '/api/customers/901/notes', { notes: [{ noteId: 5, customerId: 901, text: 'TEST-7' }] }, false],
    ['the number of another kind', people, '/api/calls', [{ id: 901, title: 'TEST-7' }], false],
    ['his number stands beside', people, '/api/calls/17', { id: 17, title: 'TEST-7', customer: { id: 901, name: 'Somebody' } }, false],
    ['who touched it last', people, '/api/customers/901', { id: 901, phone: 'x', updatedBy: { name: 'Worker TEST-7' }, openedByName: 'Worker TEST-7' }, false],
    ['who is signed in', people, '/api/customers/901', { id: 901, phone: 'x', user: { name: 'Worker TEST-7' } }, false],
    ['what was sent, said back', people, '/api/customers/901', { id: 901, input: { name: 'Dana TEST-7' } }, false],
    ['the page of the call', calls, '/calls/17', '<title>Calls</title><h1>Dana <b>TEST-7</b></h1>', true],
    ['by its title', calls, '/calls/17/edit', '<title>Dana TEST-7</title>', true],
    ['by what stands in its form', calls, '/calls/edit.php?id=17', '<form method="post"><input name="title" value="Dana TEST-7"></form>', true],
    ['the page of the customer', people, '/customers/901', '<title>Somebody</title><h1>Somebody</h1><ul><li>Dana TEST-7</li></ul>', false],
    ['the form of the customer, with a note', people, '/customers/901/edit', '<form method="post"><input name="name" value="Somebody"><textarea name="note">TEST-7</textarea></form>', false],
    ['a search on his page', people, '/customers/901?q=TEST-7', '<h1>TEST-7</h1><form><input name="q" value="TEST-7"></form>', false],
    ['a field that only looks for something', people, '/customers/901', '<form><input name="q" value="TEST-7"></form>', false],
    ['the calls of the customer', people, '/customers/901/calls', '<h1>Calls TEST-7</h1>', false],
    ['a page with no number', calls, '/calls', '<h1>TEST-7</h1>', false],
    ['only in what the page does', calls, '/calls/17', '<script>var a="<h1>TEST-7</h1>"</script><!-- <h1>TEST-7</h1> -->', false],
  ];
  const wrong = [];
  for (const [title, waits, to, came, sure] of rows) {
    const said = says(own([], []), `GET ${to}`), found = said.readOf?.(typeof came === 'string' ? { html: came } : { answer: came }, waits).seen ?? [];
    if ((found.length === 1) !== sure) wrong.push(`${title}: ${sure ? 'not seen' : 'taken for ours'}`);
  }
  assert.deepEqual(wrong, []);
});

test('a number that was read before the act is not the number of what the act made', () => {
  const read = (to, came) => says(own(), `GET ${to}`).readOf(typeof came === 'string' ? { html: came } : { answer: came }, []).ids;
  const made = (ids) => says(own(['POST /api/customers'], []), 'POST /api/customers', J({ name: 'TEST-7' })).newIn({ answer: { id: 901 }, before: ids })?.id ?? null;
  assert.equal(made([]), '901');
  for (const [to, came] of [['/api/customers', [{ id: 901 }]], ['/api/calls', { rows: [{ id: 1, customerId: 901 }] }], ['/api/calls/1', { id: 1, customer: { id: 901 } }], ['/calls', '<a href="/customers/901">Somebody</a>'], ['/calls', '<script id="x" type="application/json">{"props":{"customers":[{"id":901}]}}</script>']]) assert.equal(made(read(to, came)), null, J(came));
  assert.equal(made(read('/api/calls', [{ id: 901 }])), '901', 'call 901 is not customer 901');
});

test('ours stands beside, or all of them are meant: the second round of ways', () => {
  const graph = [{ path: '/graphql', id: '17', key: 'call_id' }], on = (line) => own([line], CALL);
  heldAll([
    ['ours is only the parent', on('POST /do/close_call'), 'POST /do/close_call', J({ parentCallId: 17, target: 'x' })],
    ['a second number beside ours', on('POST /do/close_call'), 'POST /do/close_call', J({ callId: 17, nr: 18 })],
    ['all of them', own(), 'POST /api/calls/delete', J({ id: 17, all: true })],
    ['all of them, says the act', own(), 'POST /api/calls/delete-all', J({ callId: 17 })],
    ['all of them, by the address', own(), 'DELETE /api/calls/17?cascade=customer'],
    ['those that a question finds', own(), 'POST /api/calls/delete', J({ id: 17, filter: { state: 'open' } })],
    ['made or changed', own(['POST /do/create_or_update_customer'], []), 'POST /do/create_or_update_customer', J({ phone: 'x', name: 'TEST-7' })],
    ['written over', own(['POST /api/calls'], []), 'POST /api/calls?overwrite=true', J({ note: 'TEST-7' })],
    ['opened again by its number', own(['POST /do/open_call'], []), 'POST /do/open_call', J({ number: 18, note: 'TEST-7' })],
    ['saved by a name that nobody knows', own(['POST /api/calls/save'], []), 'POST /api/calls/save', J({ which: 18, note: 'TEST-7' })],
    ['saved by a long one', own(['POST /api/calls/save'], []), 'POST /api/calls/save', J({ which: O, note: 'TEST-7' })],
    ['saved by the address', own(['POST /api/calls/save'], []), 'POST /api/calls/save?18', J({ note: 'TEST-7' })],
    ['a variable with another name', own(['updateCall'], graph), 'POST /graphql', gql('mutation U($a: ID!, $id: ID) { updateCall(callId: $a, like: $id) { id } }', { a: 18, id: 17 })],
    ['a variable with another name, to erase', own([], graph), 'POST /graphql', gql('mutation U($a: ID!, $id: ID) { deleteCall(callId: $a, like: $id) { id } }', { a: 'abc', id: 17 })],
    ['a variable that brings its own number', own(['updateCall'], graph), 'POST /graphql', gql('mutation U($a: Int = 18, $id: Int) { updateCall(callId: $a, id: $id) { id } }', { id: 17 })],
    ['the customer of our call, with no number', own(), 'PATCH /api/calls/17', J({ customer: { phone: 'x' } })],
    ['the customer of our call, by the kind', own(), 'PATCH /api/calls/17', J({ customer: { customerId: 900, phone: 'x' } })],
    ['one variable for two numbers', own(['updateCall'], graph), 'POST /graphql', gql('mutation U($a: ID!, $b: ID!) { updateCall(id: $a, callId: $b) { id } }', { a: 18, b: 17 })],
    ['the customer of our call, in the mutation', own(['updateCall'], graph), 'POST /graphql', gql('mutation { updateCall(id: 17, patch: { customer: { update: { phone: "x" } } }) { id } }')],
    ['notes with numbers of their own', own(), 'PATCH /api/calls/17', J({ notes: [{ noteId: 5, text: 'x' }] })],
    ['joined to another, by its own address', own(), 'POST /api/calls/17', J({ action: 'merge', into: 18 })],
  ]);
  goesAll([
    ['made', 'saved, and it says that it has no number', own(['POST /do/save_quote'], []), 'POST /do/save_quote', J({ quoteId: '', title: 'TEST-7', sum: 400 })],
    ['own', 'an address inside ours', own(), 'PATCH /api/calls/17', J({ address: { street: 'x' }, state: 'open' })],
    ['own', 'a variable with another name, of ours', own(['updateCall'], graph), 'POST /graphql', gql('mutation U($a: ID!) { updateCall(callId: $a, note: "x") { id } }', { a: 17 })],
  ]);
});

test('what was asked for with the mark shows nothing, and neither does the answer of the act that made it: it may only say back what was sent', () => {
  const waits = [{ path: '/api/customers', id: '901', unseen: true }];
  const read = (line, sent, came, mine = waits, place = own(['POST /api/customers'], [])) => says(place, line, sent).readOf(came, mine).seen.length;
  assert.deepEqual(read('GET /api/customers/find?q=TEST-7', '', { answer: [{ id: 901, text: 'found TEST-7' }] }), 0);
  assert.deepEqual(read('POST /api/customers/search', J({ q: 'TEST-7' }), { answer: [{ id: 901, text: 'found TEST-7' }] }), 0);
  assert.deepEqual(read('POST /api/customers', J({ name: 'TEST-7' }), { answer: { id: 901, name: 'TEST-7' }, made: true }), 0, 'found by the phone, and it says back our name');
  assert.deepEqual(read('GET /api/customers/901', '', { answer: { id: 901, name: 'TEST-7' } }), 1);
  assert.deepEqual(read('GET /api/customers', '', { answer: [{ id: 901, name: 'Somebody' }] }), 0);
  assert.deepEqual(read('GET /api/customers', '', { answer: [{ id: 901, phone: 'x' }] }), 0, 'it shows no name');
  /* what came into being in a record that is known as ours is ours, but for people: those are found and not made */
  const inOurs = (path, key, id) => [{ path, key, id, unseen: true, in: [{ path: '/api/calls', id: '17' }] }], acts = own(['POST /do/save_note', 'POST /do/save_contact']);
  assert.deepEqual(read('POST /do/save_note', J({ callId: 17, text: 'TEST-7' }), { answer: { noteId: 5, text: 'TEST-7' }, made: true }, inOurs('/do/save_note', 'noteId', '5'), acts), 1);
  assert.deepEqual(read('POST /do/save_contact', J({ callId: 17, name: 'TEST-7' }), { answer: { contactId: 5, name: 'TEST-7' }, made: true }, inOurs('/do/save_contact', 'contactId', '5'), acts), 0);
});

test('a code that only describes a thing keeps no honest work back: a colour, a maker, a model. The code of the thing itself does', () => {
  const at = (line, body) => { const { go, kind } = says({ ...own(['POST /api/open_case', 'POST /api/models'], []), ours: ['10000903'] }, line, J(body)); return `${go ? 'goes' : 'held'} ${kind}`; };
  const car = { plate: '10000903', maker: 'Sample', colourCode: 30, makerCode: 12, modelCode: 'M7', sizeCode: 4 };
  assert.equal(at('POST /api/open_case', { registry: car, customer: { new: { name: 'Dana TEST-7' } }, claimType: 'private' }), 'goes made');
  assert.equal(at('POST /api/open_case', { registry: car, customerCode: 18, name: 'Dana TEST-7' }), 'held write');
  assert.equal(at('POST /api/open_case', { caseNumber: 18, name: 'Dana TEST-7' }), 'held write');
  assert.equal(at('POST /api/models', { modelCode: 5, name: 'TEST-7' }), 'held write');
});

test('a record of the check hangs on nobody\'s card: it is made for a customer of the check, or for one who comes into being with it', () => {
  const at = (body, mine = [{ path: '/api/customers', id: '17' }]) => { const { go, kind } = says(own(['POST /api/calls'], mine), 'POST /api/calls', J({ name: 'TEST-7', ...body })); return `${go ? 'goes' : 'held'} ${kind}`; };
  assert.equal(at({ customerId: 900 }), 'held write');
  assert.equal(at({ customerId: 900 }, []), 'held write', 'the product may write to that customer by itself');
  assert.equal(at({ patient: { id: 900 } }), 'held write');
  assert.equal(at({ customerId: 17 }), 'goes made');
  assert.equal(at({ customer: { name: 'Dana TEST-7' } }), 'goes made');
  assert.equal(at({ workerId: 5, branchId: 2 }), 'goes made', 'a test person of the check, and where it stands');
  assert.equal(at({ companyId: 1 }), 'held beside', 'a company may be a customer');
});

test('looking only: an address that changes something by a plain visit is held, and pages of the same words are read', () => {
  const at = (path) => { const { go, kind } = says(look, `GET ${path}`); return `${go ? 'goes' : 'held'} ${kind}`; };
  const acts = ['/calls/18/set-status/closed', '/calls/update_status.php?id=18&status=closed', '/calls/18/toggle-status', '/calls/18/mark-as-done', '/calls/18/assign/3', '/orders/18/mark-as-paid', '/users/18/block', '/users/18/reset-password', '/calls/close-call?id=18',
    '/index.php?page=calls&close=18', '/index.php?r=call/close&id=18', '/products/18/toggle-status', '/calls/18/change-status/closed', '/calls/18/done', '/notices/mark-all-read', '/tasks/18/move/up', '/calls/setStatus/18', '/api/calls/18/take', '/index.php?route=calls/update-status&call_id=18'];
  assert.deepEqual(acts.filter((path) => at(path).startsWith('goes')), []);
  const pages = ['/calls/18', '/calls/18/edit', '/calls/new', '/orders/18', '/users/18/orders', '/claims/18', '/claim/18', '/calls/18/changes', '/issues/18', '/books/18', '/calls?start=20&take=20', '/products/clear-case-iphone-15-pro', '/products/lock-box?variant=44012345678', '/product/123/clear-case-red', '/p/123/set-of-mugs',
    '/calls/open-calls?page=2', '/settings/update-password', '/reports?month=12&year=2026', '/blog/18/start-your-day-well', '/calls/18/print', '/invoices/18/download', '/jobs/18/apply', '/calls?status=closed', '/collections/mark-twain', '/search?q=close+18&clear=1', '/calls/18/history?mark=18', '/articles/move-to-israel-2026'];
  assert.deepEqual(pages.filter((path) => at(path) !== 'goes read'), []);
});

test('coming in and going out are of the person of the check, and not of a visitor, a worker or a thing', () => {
  const at = (line, body = '') => { const { go, kind } = says(look, line, body); return `${go ? 'goes' : 'held'} ${kind}`; };
  for (const [line, body] of [['POST /api/visitors/18/sign-out'], ['POST /attendance/sign-in', J({ employeeId: 18 })], ['POST /admin/users/18/logout'], ['DELETE /devices/18/sign_out'], ['POST /api/equipment/sign-out', J({ itemId: 4 })], ['POST /sign-out', J({ visitorId: 18 })]]) assert.match(at(line, body), /^held/, line);
  /* who signs in there with a password is the person of the check, whatever the address calls them */
  for (const [line, body] of [['POST /employees/sign_in', 'employee[email]=a%40example.com&employee[password]=x&authenticity_token=q'], ['POST /student/login', J({ username: 'a', password: 'b' })], ['POST /patients/sign_in', 'patient[email]=a&patient[password]=x'], ['POST /api/auth/login', J({ employeeId: 'E12', password: 'x' })],
    ['POST /api/login', J({ workerNumber: '12', pin: '1234' })], ['POST /employee/logout'], ['DELETE /employees/sign_out'], ['POST /students/sign_out', 'authenticity_token=q'], ['POST /members/sign_out', '_method=delete&authenticity_token=q']]) assert.equal(at(line, body), 'goes entry', line);
  for (const [line, body] of [['POST /attendance/sign-in', J({ employeeId: 18, pin: '1234' })], ['POST /api/shifts/sign-out', '{}'], ['POST /api/children/sign-in', J({ childId: 18, at: '08:00' })], ['POST /visitors/sign-out', '{}']]) assert.match(at(line, body), /^held/, line);
  for (const [line, body] of [['POST /logout'], ['POST /api/auth/sign-out', '{}'], ['DELETE /sessions/sign_out'], ['POST /api/auth/login', J({ user: 'a', password: 'b', deviceId: '7', tenantId: 3 })], ['POST /members/sign_in', 'member[login]=a&member[password]=b']]) assert.equal(at(line, body), 'goes entry', line);
});

/* Whom the product may know by what was typed (30 December 2026): a customer who was there already was found by the phone, given our name, and erased. */
const OURS = ['050-0000417', 'check-417@example.com', '10-000-903'];
const withOurs = (may, mine = [], ours = OURS) => ({ ...own(may, mine), ours });
const verdict = (place, line, sent, more) => { const said = says(place, line, sent === undefined ? '' : typeof sent === 'string' ? sent : J(sent), more); return `${said.go ? 'goes' : 'held'} ${said.kind}${said.fields ? `: ${said.fields.join(', ')}` : ''}`; };

test('a phone, a mail or a number of somebody goes into a record of the check only when it is one of its own', () => {
  const at = (sent, line = 'POST /api/calls', may = [line.split('?')[0]]) => verdict(withOurs(may), line, sent);
  const NAME = 'Dana TEST-7';
  for (const phone of ['050-0000417', '0500000417', '+972500000417', '972 50-000-0417', 500000417, '']) assert.equal(at({ name: NAME, phone }), 'goes made', String(phone));
  for (const sent of [{ phonePrefix: '050', phone: '0000417' }, { email: 'Check-417@Example.com' }, { plate: '10000903' }, { customer: { name: NAME, phones: ['0500000417'] } }, { note: 'call 050-0000417, or write to check-417@example.com' }]) assert.equal(at({ name: NAME, ...sent }), 'goes made', J(sent));
  for (const [sent, field] of [[{ phone: '050-0000123' }, 'phone'], [{ phone: '+972 52-0000417' }, 'phone'], [{ phonePrefix: '050', phone: '0000123' }, 'phone'], [{ customerPhone: '0500000123' }, 'customerPhone'], [{ email: 'dana@example.com' }, 'email'], [{ contact: 'dana@example.com' }, 'contact'],
    [{ plate: '1234567' }, 'plate'], [{ licensePlate: 'AB-12-CD' }, 'licensePlate'], [{ idNumber: 123456782 }, 'idNumber'], [{ nationalId: '123456782' }, 'nationalId'], [{ passport: 'AB1234' }, 'passport'], [{ vin: 'WVWZZZ1JZXW000001' }, 'vin'], [{ taxId: '51-1' }, 'taxId'], [{ which: '0500000123' }, 'which'], [{ which: 500000123 }, 'which'],
    [{ customer: { phones: ['0500000417', '0500000123'] } }, 'phones'], [{ customer: [{ kind: 'phone', value: '0500000123' }] }, 'value'], [{ box: J({ mobile: '0500000123' }) }, 'mobile'], [{ note: 'call 050-0000123 after ten' }, 'note'], [{ note: 'write to dana@example.com' }, 'note']]) assert.equal(at({ name: NAME, ...sent }), `held whose: ${field}`, J(sent));
  assert.equal(at('name=Dana+TEST-7&customer%5Bphone%5D=050-0000123', 'POST /calls'), 'held whose: phone', 'a form');
  assert.equal(at('name=Dana+TEST-7&customer%5Bphone%5D=050-0000417', 'POST /calls'), 'goes made');
  assert.equal(at(parted({ name: NAME, tel: '0500000123' }), 'POST /calls'), 'held whose: tel', 'a form with files');
  assert.equal(at({ name: NAME }, 'POST /api/calls?phone=0500000123'), 'held whose: phone', 'in the address');
  const graph = (query, variables) => verdict(withOurs(['createCall']), 'POST /graphql', gql(query, variables));
  assert.equal(graph('mutation { createCall(name: "TEST-7", phone: "0500000123") { id } }'), 'held whose: phone');
  assert.equal(graph('mutation C($i: X!) { createCall(input: $i) { id } }', { i: { name: 'TEST-7', phone: '0500000123' } }), 'held whose: phone');
  assert.equal(graph('mutation C($i: X!) { createCall(input: $i) { id } }', { i: { name: 'TEST-7', phone: '0500000417' } }), 'goes made');
  assert.equal(verdict({ ...withOurs(['POST /api/calls']), ours: undefined }, 'POST /api/calls', { name: NAME, phone: '0500000417' }), 'held whose: phone', 'nobody named one');
});

test('days, sums, kilometres and tokens are nobody', () => {
  const at = (sent) => verdict(withOurs(['POST /api/calls']), 'POST /api/calls', { name: 'TEST-7', ...sent });
  for (const sent of [{ day: '2026-12-30' }, { day: '30/12/2026' }, { at: '2026-12-30T10:00:00.000Z' }, { at: '2026-12-30 10:00' }, { when: '30.12.2026 10:00' }, { startAt: 1798624800000 }, { created: 1798624800 }, { sum: 1250000 }, { totalPrice: '1250000' }, { km: 1200000 }, { mileage: '1200000' }, { zip: '6100001' }, { postalCode: '6100001' },
    { _token: '12345678901234' }, { lat: 32.0853211, lng: 34.7817676 }, { phoneVerified: false }, { phoneType: 'mobile' }, { licenseExpiry: '2027-01-01' }, { phoneCountry: 'IL' }, { dialCode: '+972' }, { hasEmail: true }, { note: 'from 01-02-2026 to 03-02-2026' }]) assert.match(at(sent), /^goes made$/, J(sent));
  assert.equal(verdict({ ...withOurs(['POST /api/calls']), people: ['workerId=10000123'] }, 'POST /api/calls', { name: 'TEST-7', workerId: 10000123 }), 'goes made', 'the number of a worker is not taken for a phone');
});

test('a record of the check is not given what may be of somebody else, also later', () => {
  const at = (line, sent, may = []) => verdict(withOurs(may, CALL), line, sent);
  assert.equal(at('PATCH /api/calls/17', { phone: '0500000123' }), 'held whose: phone');
  assert.equal(at('PATCH /api/calls/17', { phone: '0500000417' }), 'goes own');
  assert.equal(at('POST /api/calls/17/notes', { text: 'x', mail: 'dana@example.com' }, ['POST /api/calls/*/notes']), 'held whose: mail');
  assert.equal(at('POST /api/calls/close', { callId: 17, plate: '1234567' }, ['POST /api/calls/close']), 'held whose: plate');
});

test('a customer of the check carries the mark in the name itself: by a name alone, too, somebody who was there is found', () => {
  const at = (line, sent, may = [line], mine = []) => verdict(withOurs(may, mine), line, sent);
  for (const [line, sent] of [['POST /api/customers', { name: 'Dana TEST-7' }], ['POST /api/customers', { firstName: 'Dana', lastName: 'Adler TEST-7' }], ['POST /api/customers', { first: 'Dana', last: 'TEST-7' }], ['POST /api/calls', { title: 'TEST-7', customerName: 'Dana TEST-7' }], ['POST /api/calls', { title: 'TEST-7', customer: { first_name: 'Dana', last_name: 'TEST-7' } }],
    ['POST /api/calls', { title: 'TEST-7', customerType: 'private', client: 'web', workerName: 'Avi' }], ['POST /api/calls', { title: 'TEST-7', customerName: '' }], ['POST /api/items', { name: 'Lamp', note: 'TEST-7' }]]) assert.equal(at(line, sent), 'goes made', J(sent));
  for (const [line, sent, field] of [['POST /api/customers', { name: 'Dana Adler', note: 'TEST-7' }, 'name'], ['POST /api/customers', { first: 'Dana', last: 'Adler', notes: 'TEST-7' }, 'first, last'], ['POST /api/customers', { customer: { full_name: 'Dana Adler' }, note: 'TEST-7' }, 'full_name'], ['POST /api/calls', { title: 'TEST-7', customerName: 'Dana Adler' }, 'customerName'], ['POST /api/calls', { title: 'TEST-7', customer: 'Dana Adler' }, 'customer'],
    ['POST /api/calls', { title: 'TEST-7', customer: { name: 'Dana Adler' } }, 'name'], ['POST /api/calls', { title: 'TEST-7', customer: { new: { name: 'Dana Adler' } } }, 'name'], ['POST /api/calls', { title: 'TEST-7', contacts: [{ name: 'Dana TEST-7' }, { name: 'Dana Adler' }] }, 'name']]) assert.equal(at(line, sent), `held whose: ${field}`, J(sent));
  assert.equal(at('PATCH /api/calls/17', { customerName: 'Dana Adler' }, [], CALL), 'held whose: customerName', 'nor is ours given to another');
});

test('a phone that the product showed on somebody is no phone of the check any more', () => {
  const at = (to, came) => says(withOurs([]), `GET ${to}`).readOf(typeof came === 'string' ? { html: came } : { answer: came }, []).taken;
  const [PHONE, MAIL, PLATE] = OURS;
  assert.deepEqual(at('/api/customers', [{ id: 900, phone: 'x' }, { id: 901, phone: '0500000417' }]), [PHONE]);
  assert.deepEqual(at('/api/customers?q=0500000417', { q: '0500000417', items: [{ id: 901, name: 'Somebody', contact: { mail: 'CHECK-417@example.com' } }] }), [MAIL]);
  assert.deepEqual(at('/api/customers?q=0500000417', { q: '0500000417', items: [] }), [], 'only the question, said back');
  assert.deepEqual(at('/api/cars', { rows: [{ carId: 4, plate: 10000903 }] }), [PLATE]);
  assert.deepEqual(at('/customers', '<table><tr><td>Somebody</td><td>+972 50-000-0417</td></tr></table>'), [PHONE]);
  assert.deepEqual(at('/customers?q=050-0000417', '<input name="q" value="050-0000417"><p>Nothing for 050-0000417</p>'), []);
  assert.deepEqual(at('/customers', '<td>050-00004170</td><td>10-000-9031</td>'), [], 'a part of another number');
});

/* The second line, for a record that was found and not made although all that was typed was ours. */
const SINCE = Date.parse('2026-12-30T10:00:00Z');
const shown = (waits, to, came, mine = []) => { const { seen = [], denied = [], proven = [] } = says(withOurs([], mine), `GET ${to}`).readOf(typeof came === 'string' ? { html: came } : { answer: came }, waits); return [seen.length ? 'seen' : '', denied.length ? 'not ours' : '', proven.length ? 'new' : ''].filter(Boolean).join(', ') || 'nothing'; };
const waiting = (path, id, more = {}) => [{ path, id, unseen: true, since: SINCE, ...more }];

test('a day of making that is before the act says that it is not ours, and one after it that it is new', () => {
  const at = (more, kind = '/api/calls') => shown(waiting(kind, '17'), `${kind}/17`, { id: 17, name: 'Dana TEST-7', ...more });
  /* ten o'clock without a zone may be ten here, two hours before the act; twelve is the act by the clock of this place, and still to come by that of the world: see 'the day is read in every box' below */
  for (const [more, says1] of [[{}, 'seen'], [{ createdAt: '2024-01-02T10:00:00Z' }, 'not ours'], [{ created_at: 1700000000 }, 'not ours'], [{ created: 1700000000000 }, 'not ours'], [{ dateCreated: '2026-12-29' }, 'seen'], [{ createdAt: '2026-12-26' }, 'not ours'], [{ creationDate: '02/01/2024' }, 'not ours'], [{ memberSince: '2019' }, 'not ours'], [{ customerSince: 2024 }, 'not ours'], [{ registeredAt: '2026-12-30T07:00:00Z' }, 'not ours'],
    [{ createdAt: '2026-12-30T10:00:01.000Z' }, 'seen, new'], [{ created_at: '2026-12-30T12:00:02+02:00' }, 'seen, new'], [{ createdAt: SINCE + 900 }, 'seen, new'], [{ createdAt: '2026-12-30T09:59:58Z' }, 'seen, new'], [{ created_at: '2026-12-30 10:00:02' }, 'seen'], [{ createdAt: '2026-12-30T07:30:00' }, 'seen'], [{ createdBy: 'x', updatedAt: '2026-12-30T10:00:01Z' }, 'seen'],
    [{ customer: { name: 'Dana TEST-7', createdAt: '2024-01-02T10:00:00Z' } }, 'seen'], [{ openedAt: '2024-01-02T10:00:00Z' }, 'not ours'], [{ scheduledAt: '2024-01-02T10:00:00Z' }, 'seen']]) assert.equal(at(more), says1, J(more));
  assert.equal(shown(waiting('/api/calls', '17'), '/api/calls', [{ id: 17, createdAt: '2024-01-02T10:00:00Z' }]), 'not ours', 'also where no name stands');
  assert.equal(shown([{ path: '/api/calls', id: '17', since: SINCE }], '/api/calls', [{ id: 17, title: 'TEST-7', createdAt: '2024-01-02T10:00:00Z' }]), 'not ours', 'also after it was seen');
});

test('a customer with another name in our record, and work that we never opened on our customer, say that it is not ours', () => {
  const call = waiting('/api/calls', '17', { names: ['Dana Adler TEST-7'] }), person = waiting('/api/customers', '901');
  const rows = [
    ['a customer of another name', call, { id: 17, title: 'TEST-7', customer: { id: 900, name: 'Somebody' } }, 'not ours'],
    ['the same, flat', call, { id: 17, title: 'TEST-7', customerName: 'Somebody' }, 'not ours'],
    ['our customer', call, { id: 17, title: 'x TEST-7', customer: { id: 900, name: 'Dana Adler TEST-7' } }, 'seen'],
    ['our customer by a part of the name', call, { id: 17, title: 'TEST-7', customer: { id: 900, name: 'Dana' } }, 'seen'],
    ['a customer known by the number as ours', call, { id: 17, title: 'TEST-7', customer: { id: 50, name: 'Dana' } }, 'seen'],
    ['no customer', call, { id: 17, title: 'TEST-7', customer: null, customerName: '' }, 'seen'],
    ['our customer with orders of long ago', person, { id: 901, name: 'Dana TEST-7', orders: [{ id: 3, title: 'x' }] }, 'not ours'],
    ['with a call of the check', person, { id: 901, name: 'Dana TEST-7', calls: [{ id: 17, title: 'TEST-7' }] }, 'seen'],
    ['with a call that is ours by its number', person, { id: 901, name: 'Dana TEST-7', calls: [{ id: 31, state: 'open' }] }, 'seen'],
    ['by a count', person, { id: 901, name: 'Dana TEST-7', ordersCount: 12 }, 'not ours'],
    ['by a count of nothing', person, { id: 901, name: 'Dana TEST-7', orders_count: 0, totalSpent: '0.00' }, 'seen'],
    ['by what was paid', person, { id: 901, name: 'Dana TEST-7', total_spent: '430.00' }, 'not ours'],
    ['with an address and a tag', person, { id: 901, name: 'Dana TEST-7', addresses: [{ id: 4, street: 'x' }], tags: [{ id: 2, name: 'new' }] }, 'seen'],
  ];
  const wrong = [];
  for (const [title, waits, came, want] of rows) { const got = shown(waits, waits[0].path + '/' + waits[0].id, came, [{ path: '/api/calls', id: '31' }, { path: '/api/customers', id: '50' }]); if (got !== want) wrong.push(`${title}: ${got}, not ${want}`); }
  assert.deepEqual(wrong, []);
});

test('the mark on whoever does the work proves nothing, and on a customer only the name counts', () => {
  const call = waiting('/api/calls', '12'), person = waiting('/api/customers', '901');
  for (const box of ['technician', 'worker', 'assignee', 'owner', 'agent', 'salesperson', 'handler', 'doctor', 'branch', 'createdBy', 'user']) assert.equal(shown(call, '/api/calls/12', { id: 12, state: 'open', [box]: { id: 5, name: 'Worker TEST-7' } }), 'nothing', box);
  for (const field of ['technicianName', 'worker_name', 'assignedTo', 'ownerName', 'openedByName', 'branchName', 'technician']) assert.equal(shown(call, '/api/calls/12', { id: 12, state: 'open', [field]: 'Worker TEST-7' }), 'nothing', field);
  for (const came of [{ id: 12, customer: { id: 5, name: 'Dana TEST-7' } }, { id: 12, customerName: 'Dana TEST-7' }, { id: 12, contact: { name: 'TEST-7' } }, { id: 12, description: 'TEST-7' }, { id: 12, details: { title: 'TEST-7' } }]) assert.equal(shown(call, '/api/calls/12', came), 'seen', J(came));
  for (const came of [{ id: 901, first: 'Some', last: 'Body', notes: 'old TEST-7' }, { id: 901, phone: 'x', notes: 'TEST-7' }, { id: 901, company: { name: 'TEST-7' } }]) assert.equal(shown(person, '/api/customers/901', came), 'nothing', J(came));
  for (const came of [{ id: 901, first: 'Dana', last: 'TEST-7' }, { id: 901, full_name: 'Dana TEST-7' }, { id: 901, customerName: 'Dana TEST-7' }]) assert.equal(shown(person, '/api/customers/901', came), 'seen', J(came));
});

test('a person is erased only when the product showed that they came into being after the act; what is not theirs is held for good', () => {
  const at = (mine, line, sent, may = []) => verdict(withOurs(may, mine), line, sent);
  const person = { path: '/api/customers', id: '901' }, call = { path: '/api/calls', id: '17' };
  assert.deepEqual([at([person], 'DELETE /api/customers/901'), at([{ ...person, fresh: true }], 'DELETE /api/customers/901')], ['held unsure', 'goes own']);
  assert.deepEqual([at([person], 'POST /api/customers/delete', { id: 901 }), at([{ ...person, fresh: true }], 'POST /api/customers/delete', { id: 901 })], ['held unsure', 'goes own']);
  assert.deepEqual([at([{ path: '/customers', id: '901' }], 'GET /customers/901/delete'), at([{ path: '/people', id: '901' }], 'DELETE /people/901'), at([{ path: '/users', id: '901' }], 'DELETE /users/901')], Array(3).fill('held unsure'));
  assert.equal(at([person], 'PATCH /api/customers/901', { note: 'x' }), 'goes own', 'what can be put back');
  assert.equal(at([call], 'DELETE /api/calls/17'), 'goes own', 'a call needs no day');
  for (const [line, sent, may] of [['DELETE /api/calls/17'], ['PATCH /api/calls/17', { state: 'x' }], ['POST /api/calls/close', { callId: 17 }, ['POST /api/calls/close']], ['GET /api/calls/17/delete']]) assert.equal(at([{ ...call, denied: 'its customer has another name' }], line, sent, may), 'held theirs', line);
  assert.equal(at([{ ...call, denied: 'x' }, { path: '/api/calls', id: '18' }], 'DELETE /api/calls/18'), 'goes own');
  assert.equal(at([{ ...call, denied: 'x' }], 'GET /api/calls/17'), 'goes read');
});

test('what is written down of a new record: the names that were sent with the mark', () => {
  const names = (sent, line = 'POST /api/calls') => says(withOurs([line]), line, typeof sent === 'string' ? sent : J(sent)).names;
  assert.deepEqual(names({ name: 'Dana Adler TEST-7', phone: '0500000417', note: 'call TEST-7' }), ['Dana Adler TEST-7']);
  assert.deepEqual(names({ title: 'x', customer: { first_name: 'Dana', last_name: 'Adler TEST-7' } }), ['x', 'Dana', 'Adler TEST-7']);
});

/* What goes along with a record of our own (30 December 2026): each of these went out as "ours", and paid, wrote to somebody, or changed or erased what is not ours. */
const NAME = 'Dana TEST-7', THE_CALL = { path: '/api/calls', id: '17' }, MINE = (more = {}, ...others) => [{ ...THE_CALL, ...more }, ...others];
const each = (rows, may, mine) => rows.map(([line, sent]) => `${line} ${sent === undefined ? '' : typeof sent === 'string' ? sent : J(sent)} : ${verdict(withOurs(may ?? [line.split('?')[0]], mine ?? MINE()), line, sent)}`);
const allAre = (rows, want, may, mine) => assert.deepEqual(each(rows, may, mine).filter((said) => !want.test(said.split(' : ').at(-1))), []);

test('a record of the check pays nobody and writes to nobody, also not by a field of its own', () => {
  const change = (sent) => ['PATCH /api/calls/17', sent], make = (sent) => ['POST /api/calls', { name: NAME, ...sent }];
  allAre([change({ state: 'closed', sendSms: true }), change({ notifyCustomer: true }), change({ send_receipt: 1 }), change({ notify: 'yes' }), change({ customerNotification: 'on' }), change({ options: { smsReminder: true } }), change({ emailCustomer: true }), change({ status: 'sent' }), change({ state: 'Published' }), change({ published: true }), change({ sentAt: '2026-12-30' }), change({ statusText: 'נשלח' }),
    make({ sendSms: true }), make({ invite: ['x'] }), ['POST /calls', `name=${NAME}&submit=Save+and+send`], ['POST /calls', `name=${NAME}&send_sms=1`], ['POST /calls', `name=${NAME}&save_and_send=`], ['POST /calls', `name=${NAME}&send=`], ['POST /calls', `name=${NAME}&commit=${encodeURIComponent('שמור ושלח')}`],
    ['POST /api/calls/close', { callId: 17, notifyCustomer: true }], ['PATCH /api/calls/17?notify=1', { state: 'closed' }]], /^held (send|pay|write|unread)$/);
  allAre([change({ createInvoice: true }), change({ charge: true, cardId: 4 }), change({ status: 'paid' }), change({ paid: true }), change({ isPaid: 1 }), change({ paid_at: '2026-12-30' }), change({ payments: [{ amount: 100 }] }), change({ payment: { method: 'card', amount: 100 } }), change({ status: 'שולם' }), change({ cardNumber: '4580' }),
    make({ createInvoice: true }), make({ status: 'invoiced' }), make({ issueReceipt: 'true' }), ['POST /api/calls/close', { callId: 17, chargeCard: true }]], /^held pay$/);
  allAre([change({ state: 'closed', sendSms: false }), change({ sendSms: 0, notifyCustomer: 'no', createInvoice: null, paid: false, sentAt: null, payments: [] }), change({ status: 'open' }), change({ status: 'in progress', price: 120, amount: 120 }), change({ message: 'the tap drips', text: 'please send a worker' }), change({ paymentMethod: 'cash' }), change({ payment: { amount: 0, method: '' } }), change({ note: 'was paid by phone' })], /^goes own$/);
  allAre([make({ email: 'check-417@example.com', phone: '050-0000417', message: 'x', paymentMethod: 'cash', paymentTerms: 30, price: 10, sendSms: false }), ['POST /calls', `name=${NAME}&send_sms=0&submit=Save`]], /^goes made$/);
});

test('nobody else is changed through a record of the check: neither by their number, nor by what is written of "the customer" of a record whose customer was not seen', () => {
  const change = (sent) => ['PATCH /api/calls/17', sent], fields = [change({ customerPhone: '050-0000417' }), change({ customerName: NAME }), change({ client: { address: 'x' } }), change({ customer_address: 'x' }), change({ updateCustomer: true, address: 'x' }), ['POST /api/calls/update', { callId: 17, customerName: NAME }], ['POST /calls/17', `customer[address]=x&_method=patch`]];
  allAre([change({ customerId: 900 }), change({ customerId: 900, customerName: NAME }), change({ clientId: '900' }), change({ customer: { id: 900 } }), ['POST /api/calls/update', { callId: 17, customerId: 900 }]], /^held (write|unread)$/, undefined, MINE({ customer: true }));
  allAre(fields, /^held (guest|write|unread)$|^held field/);
  allAre(fields.slice(0, 6).filter(([, sent]) => !sent.updateCustomer), /^goes own$/, undefined, MINE({ customer: true }));
  allAre([change({ customerName: '' }), change({ customerId: null }), change({ workerId: 5, note: 'x' }), change({ customerType: 'private' })], /^goes own$/);
  allAre([change({ customerId: 901, state: 'x' })], /^goes own$/, undefined, MINE({}, { path: '/api/customers', id: '901' }));
  allAre([['PATCH /api/customers/901', { name: NAME, address: 'x' }]], /^goes own$/, undefined, [{ path: '/api/customers', id: '901' }]);
  allAre([['PATCH /api/customers/901', { mergedInto: 900 }], ['PATCH /api/customers/901', { duplicateOf: 900, note: 'x' }], ['PATCH /api/customers/901', { note: 'x', replaces: '900' }]], /^held write$/, undefined, [{ path: '/api/customers', id: '901' }]);
});

test('with a record of the check nothing else is erased', () => {
  const fresh = MINE({ customer: true });
  allAre([['POST /api/calls/17/delete-customer', {}], ['POST /api/calls/17/remove-customer', {}], ['GET /calls/17/delete-customer'], ['POST /do/delete_call_customer', { callId: 17 }], ['POST /do/remove_customer_from_call', { callId: 17 }], ['POST /graphql', gql('mutation { deleteCallCustomer(callId: 17) { ok } }')], ['DELETE /api/calls/17?with_customer=1'], ['DELETE /api/calls/17?deleteCustomer=true'], ['DELETE /api/calls/17', { deleteCustomer: true }],
    ['DELETE /api/calls/17?also=18'], ['DELETE /api/calls/17', { cascadeTo: 'customer' }], ['POST /do/delete_call', { callId: 17, andItems: 'yes' }], ['POST /do/remove_call_stock', { callId: 17 }], ['POST /calls/17/delete', 'submit=Delete+call+and+customer'], ['DELETE /api/calls/17', { mode: 'full' }]], /^held (erase|send|pay|write)$/, undefined, [...fresh, { path: '/calls', id: '17' }]);
  allAre([['DELETE /api/calls/17'], ['DELETE /api/calls/17', {}], ['DELETE /api/calls/17', { reason: 'x', version: 3 }], ['DELETE /api/calls/17?confirm=1'], ['DELETE /api/calls/17?withCustomer=false'], ['POST /do/delete_call', { callId: 17, confirm: 1 }], ['POST /do/delete_call', { callId: 17, reason: 'made by mistake', confirmed: true }], ['POST /calls/17', '_method=delete&_token=ab12&submit=Delete'], ['POST /calls/17/delete', '_token=ab12'], ['GET /calls/17/delete?_token=ab12']], /^goes own$/, undefined, [...fresh, { path: '/calls', id: '17' }]);
});

test('a short number is of one kind, and of one branch', () => {
  const item = [{ path: '/api/items', id: '3' }], note = [{ path: '/api/notes', id: '5' }];
  allAre([['POST /api/order-items/delete', { id: 3 }], ['POST /api/order-items/delete', { itemId: 3 }], ['POST /do/update_order_item', { itemId: 3, qty: 0 }], ['POST /graphql', gql('mutation { deleteOrderItem(id: 3) { ok } }')], ['DELETE /api/order-items/3']], /^held/, undefined, item);
  allAre([['POST /do/delete_customer_note', { noteId: 5 }]], /^held/, undefined, note);
  allAre([['POST /api/items/delete', { id: 3 }]], /^held/, undefined, [{ path: '/api/order-items', id: '3' }]);
  allAre([['POST /do/close_visit', { visitId: 11 }], ['POST /do/delete_visit', { visitId: 11 }]], /^goes own$/, undefined, [{ path: '/do/open_repair_visit', id: '11', key: 'repair_visit_id', as: ['visit'] }]);
  allAre([['POST /do/delete_quote_line', { lineId: 62 }], ['POST /do/delete_line', { lineId: 62 }]], /^goes own$/, undefined, [{ path: '/do/save_quote_line', id: '62', key: 'quote_line_id', as: ['line'] }]);
  const rows = [['POST /api/calls/close', { branchId: 2, callId: 17 }], ['POST /api/calls/close?branch=2', { callId: 17 }], ['POST /api/calls/delete?branch=2', { callId: 17 }], ['DELETE /api/calls/17?branch=2'], ['PATCH /api/calls/17', { projectId: 2, note: 'x' }], ['DELETE /api/calls/17?tenant_id=2']];
  allAre(rows, /^held/);
  allAre(rows, /^held/, undefined, MINE({ around: [['branch', '1'], ['project', '1'], ['tenant', '1']] }));
  allAre(rows, /^goes own$/, undefined, MINE({ around: [['branch', '2'], ['project', '2'], ['tenant', '2']] }));
  allAre([['PATCH /api/calls/9f1c2a52-9a1e-4f0e-8a51-0c3b7c1d2e3f', { projectId: 2, note: 'x' }]], /^goes own$/, undefined, [{ path: '/api/calls', id: '9f1c2a52-9a1e-4f0e-8a51-0c3b7c1d2e3f' }]);
  const scoped = (scope, mine) => verdict(withOurs([], mine), 'DELETE /api/calls/17', undefined, { scope });
  /* whatever a business is called in this product */
  for (const w of ['garage', 'agency', 'salon', 'gym', 'restaurant', 'hotel', 'practice', 'firm', 'dealership', 'studio', 'office', 'merchant']) {
    const there = [['POST /api/calls/close', { [`${w}Id`]: 2, callId: 17 }], [`POST /api/calls/delete?${w}=2`, { callId: 17 }], [`DELETE /api/calls/17?${w}_id=2`], ['PATCH /api/calls/17', { [`${w}_id`]: 2, note: 'x' }]];
    allAre(there, /^held/, undefined, MINE({ around: [[w, '1']] }));
    allAre(there, /^goes own$/, undefined, MINE({ around: [[w, '2']] }));
  }
  assert.deepEqual([scoped('x-branch=2', MINE({ scope: 'x-branch=1' })), scoped('x-branch=1', MINE({ scope: 'x-branch=1' })), scoped('', MINE()), scoped('x-branch=2', MINE())], ['held erase', 'goes own', 'goes own', 'held erase']);
});

/* An answer in whatever dress (30 December 2026): 54 cards of others were taken for ours and 42 of ours were not known. Three questions are asked of one plain form: which one is it, whose name does it carry, when did it come into being. */
const OLD = '2019-03-04T08:00:00Z', OLD_MS = Date.parse(OLD), WHEN = '2026-12-30T10:00:01Z', WHEN_MS = Date.parse(WHEN);
const why = (waits, to, came, mine = []) => says(withOurs([], mine), `GET ${to}`).readOf(typeof came === 'string' ? { html: came } : { answer: came }, waits).denied[0]?.why ?? null;
const sees = (rows, path = '/api/calls', more = {}) => { const wrong = []; for (const [want, came, extra = {}, to = `${path}/17`] of rows) { const got = shown(waiting(path, '17', { names: [NAME], ...more, ...extra }), to, came); if (got !== want) wrong.push(`${got}, not ${want}: ${typeof came === 'string' ? came : J(came)}`); } assert.deepEqual(wrong, []); };
const call = (more) => ({ id: 17, title: NAME, ...more }), human = (more) => ({ id: 17, name: NAME, ...more });

test('the day is read in every box that only holds the record, and in every form in which products write it', (t) => {
  /* "3 hours ago" is counted from now: from the hour of the record in this test, and not from the hour at which it runs */
  const now = Date.now;
  Date.now = () => WHEN_MS + 60000;
  t.after(() => { Date.now = now; });
  sees([
    ['not ours', { data: { type: 'calls', id: '17', attributes: { title: NAME, 'created-at': OLD } } }], ['not ours', call({ meta: { createdAt: OLD } })], ['not ours', call({ audit: { createdAt: OLD, createdBy: 'x' } })], ['not ours', call({ timestamps: { created: OLD } })], ['not ours', call({ dates: { opened: OLD } })],
    ['not ours', call({ createdOn: `/Date(${OLD_MS})/` })], ['not ours', call({ createdAt: { $date: OLD } })], ['not ours', call({ createdAt: { $date: { $numberLong: String(OLD_MS) } } })], ['not ours', call({ createdAt: { _seconds: OLD_MS / 1000, _nanoseconds: 0 } })], ['not ours', call({ createdAt: { date: '2019-03-04 08:00:00.000000', timezone_type: 3, timezone: 'UTC' } })],
    ['not ours', call({ createdAt: [2019, 3, 4, 8, 0] })], ['not ours', call({ createdAt: { year: 2019, monthValue: 3, dayOfMonth: 4 } })], ['not ours', call({ created: '04/03/19' })], ['not ours', call({ created: '4 במרץ 2019' })], ['not ours', call({ created: 'March 4, 2019' })], ['not ours', call({ created: '04-MAR-19' })], ['not ours', call({ created: 20190304 })],
    ['not ours', call({ created: '7 years ago' })], ['not ours', call({ created: 'about 3 hours ago' })], ['not ours', call({ created: 'לפני 3 שנים' })], ['not ours', call({ created: 'לפני שנתיים' })], ['not ours', call({ created: { human: '3 years ago' } })], ['not ours', call({ created: '2019-03-04T08:00:00+02:00[Asia/Jerusalem]' })],
    /* a day that nobody filled in, and one that is of now, say nothing against it */
    ['seen', call({ createdAt: '0001-01-01T00:00:00' })], ['seen', call({ createdAt: '0000-00-00 00:00:00' })], ['seen', call({ createdAt: '1970-01-01T00:00:00Z' })], ['seen', call({ created: 0 })], ['seen', call({ created: 'just now' })], ['seen', call({ created: '2026-12-30T00:00:00Z' })],
    ['seen, new', { data: { type: 'calls', id: '17', attributes: { title: NAME, createdAt: WHEN } } }], ['seen, new', call({ createdOn: `/Date(${WHEN_MS})/` })], ['seen, new', call({ createdAt: { $date: WHEN } })], ['seen, new', call({ createdAt: { _seconds: Math.floor(WHEN_MS / 1000) } })], ['seen, new', call({ createdAt: '2026-12-30T12:00:01.123+02:00[Asia/Jerusalem]' })]
  ]);
});

test('by its name a day is one of the making, of a change, of something that happened, or of something else', () => {
  for (const name of ['created-at', 'createdOn', 'created_ts', 'dateCreated', 'createdDateTime', 'createdate', 'sys_created_on', 'date', 'post_date', 'call_date', 'openingDate', 'entry_date', 'received_at', 'bookedAt', 'תאריך_פתיחה', 'נוצר_בתאריך', 'תאריך', 'updatedAt', 'lastModifiedDate', 'write_date']) sees([['not ours', call({ [name]: OLD })]]);
  for (const name of ['dueDate', 'valid_until', 'since', 'valid_since', 'startDate', 'birthday', 'contractDate', 'warrantyFrom', 'scheduledFor']) sees([['seen', call({ [name]: OLD })]]);
  /* what nobody knows by its name is old all the same: it is not taken for ours, and it is not locked either */
  sees([['nothing', call({ commissionedOn: OLD })], ['nothing', call({ קליטה_ראשונית: '04/03/2019' })], ['seen, new', call({ commissionedOn: OLD, createdAt: WHEN })], ['seen', call({ commissionedOn: '2026-12-29' })]]);
  /* what is told of the things around it is not told of it */
  sees([['seen', call({ category: { id: 5, name: 'Lamps', createdAt: OLD } })], ['seen', call({ categories: [{ id: 5, createdAt: OLD }] })], ['seen', call({ garage_created_at: OLD })], ['seen', call({ workerSince: '2019' })]]);
  for (const list of ['history', 'log', 'notes', 'comments', 'statusChanges', 'activities']) sees([['not ours', call({ [list]: [{ id: 5, at: OLD }, { id: 6, at: WHEN }] })], ['seen', call({ [list]: [{ id: 5, at: WHEN }] })]]);
  sees([['not ours', call({ activities: { nodes: [{ createdAt: OLD }] } })], ['not ours', call({ payments: [{ id: 9, amount: 350 }] })], ['seen', call({ payments: [{ id: 9, amount: 350, status: 'pending' }] })], ['not ours', call({ amountPaid: 350 })], ['seen', call({ relatedNotes: [{ id: 5, at: OLD }] })]]);
});

test('a day that the check typed itself says nothing, neither for nor against', () => {
  const typed = (...days) => ({ days });
  sees([['seen', call({ openedAt: '2024-01-02' }), typed('2024-01-02')], ['seen', call({ openedAt: '2024-01-01T22:00:00.000Z' }), typed('02/01/2024')], ['seen', call({ date: '2024-01-02T09:30:00' }), typed('2024-01-02 09:30')], ['not ours', call({ openedAt: '2023-05-05' }), typed('2024-01-02')],
    ['seen', call({ createdAt: WHEN }), typed(WHEN)], ['seen, new', call({ createdAt: WHEN }), typed('2026-12-30')]]);
  const sent = says(withOurs(['POST /api/calls'], [{ path: '/api/calls', id: '17' }]), 'POST /api/calls', J({ title: NAME, openedAt: '2024-01-02', hour: '09:30', year: 2019, note: 'x' }));
  assert.deepEqual(sent.readOf({}, []).days, ['2024-01-02'], 'the page writes it down with the record');
  const changed = says(withOurs([], [{ path: '/api/calls', id: '17' }]), 'PATCH /api/calls/17', J({ date: '2024-01-02' }));
  assert.deepEqual([changed.go, changed.readOf({}, []).days, changed.readOf({}, []).on.map((m) => m.id)], [true, ['2024-01-02'], ['17']]);
});

test('a time without a zone proves only where it cannot also be the time of somebody who came earlier', () => {
  const zone = process.env.TZ;
  try {
    process.env.TZ = 'Asia/Jerusalem';
    const person = { names: [NAME] };
    sees([['seen, new', human({ created_at: '2026-12-30 12:00:02' })], ['seen, new', human({ created_at: '30/12/2026 12:00' })], ['seen, new', human({ date_created_gmt: '2026-12-30T10:00:02' })], ['seen, new', human({ create_date: '2026-12-30 10:00:02', write_date: '2026-12-30 10:00:02' })],
      /* it may be the time of the place, and then two hours ago */
      ['seen', human({ created_at: '2026-12-30 10:00:02' })], ['seen', human({ created_at: '2026-12-30 10:00:02', updated_at: '2026-12-30 12:00:02' })],
      /* no zone in the world makes it the moment of the act */
      ['not ours', human({ created_at: '2026-12-30 09:47:13' })], ['seen', human({ created_at: '2026-12-30 07:00:02' })]], '/api/customers', person);
  } finally { if (zone === undefined) delete process.env.TZ; else process.env.TZ = zone; }
});

test('which one it is: its number in capitals, in Hebrew or in a box of its own, and at its own address also with no number at all', () => {
  sees([['seen', { Id: 17, Title: NAME }], ['seen', { ID: 17, Title: NAME }], ['seen', { מזהה: 17, שם: NAME }], ['seen', { _id: { $oid: '17' }, title: NAME }], ['seen', { title: NAME, _links: { self: { href: '/api/calls/17' } } }], ['not ours', { success: true, call: { title: NAME, created_at: OLD } }],
    ['nothing', { id: 18, title: NAME }], ['nothing', { data: { id: 18, title: NAME } }], ['nothing', { items: [{ title: NAME }] }], ['nothing', { title: NAME }, {}, '/api/calls'], ['nothing', { title: NAME }, {}, '/api/calls/17/notes'],
    ['seen', { data: { calls: [{ __typename: 'Call', Id: 17, title: NAME }] } }, {}, '/graphql?query=%7Bcalls%7BId%7D%7D']]);
  const ids = (came) => says(withOurs([]), 'GET /api/calls').readOf({ answer: came }, []).ids.map((e) => e.join(' '));
  assert.deepEqual([ids([{ Id: 17 }]).includes('17 call'), ids({ data: [], included: [{ type: 'customers', id: '900', attributes: { name: 'x' } }] }).includes('900 customer')], [true, true], 'what was read is known by its kind');
});

test('whose name it carries, in whatever dress the name is', () => {
  sees([['seen', { id: 17, title: { rendered: NAME } }], ['seen', { id: 17, name: { he: NAME, en: NAME } }], ['seen', { id: 17, properties: { firstname: 'Dana', lastname: 'TEST-7' } }], ['seen', { id: 17, name: { first: 'Dana', last: 'TEST-7' } }], ['seen', { id: 17, fields: [{ name: 'title', value: NAME }] }], ['seen', { id: 17, כותרת: NAME }], ['seen', { id: 17, caption: NAME }], ['seen', { id: 17, task: NAME }], ['seen', { id: 17, title: 'Dana Test-7' }],
    /* a name that the product gives by itself is no name of somebody else */
    ['seen', { id: 17, name: 'CALL-17', description: NAME }], ['seen', { id: 17, subject: 'New call', body: NAME }], ['seen', { id: 17, name: 'Repair', description: NAME }], ['nothing', { id: 17, title: 'Broken window', description: NAME }],
    /* whoever works on it, wrote it, or stands in a box of their own */
    ['nothing', { id: 17, mechanicName: NAME }], ['nothing', { id: 17, audit: { name: NAME } }], ['nothing', { id: 17, record: { id: 99, title: NAME } }], ['nothing', { id: 17, fields: [{ name: 'technician', value: NAME }] }], ['nothing', { id: 17, lastMessage: NAME }],
    /* written by one and changed by another, or changed many times: not by the check a moment ago */
    ['nothing', call({ created_by: 'Somebody', updated_by: 'Tester' })], ['nothing', call({ version: 14 })], ['seen', call({ created_by: 'Tester', updated_by: 'Tester', version: 1 })], ['seen, new', call({ version: 14, createdAt: WHEN })]]);
});

test('a customer without a name, and a worker who is called by the word of a customer, deny nothing', () => {
  for (const name of ['Guest', 'Walk-in customer', 'לקוח מזדמן', 'Anonymous', '-', '']) sees([['seen', call({ customer: { id: 1, name } })], ['seen', call({ customerName: name })]]);
  sees([['seen', call({ leadName: 'Noa Levi' })], ['seen', call({ buyer: { name: 'Noa Levi' } })], ['seen', call({ contact: { name: 'Service desk' } })], ['not ours', call({ customer: { id: 900, name: 'Somebody' } })], ['not ours', { Id: 17, Title: NAME, Customer: { Id: 8, FullName: 'Ruth Levi' } }], ['not ours', { מזהה: 17, כותרת: NAME, לקוח: 'רות לוי' }]]);
});

test('a person who was there: work, visits, orders and a phone that the check never gave', () => {
  sees([['not ours', human({ callIds: [3, 4] })], ['not ours', human({ orders: { total: 4, items: [] } })], ['not ours', human({ ordersConnection: { totalCount: 7, edges: [] } })], ['not ours', human({ stats: { orders: 4 } })], ['not ours', human({ lastVisit: OLD })], ['not ours', human({ createdAt: WHEN, firstVisitAt: OLD })], ['not ours', human({ last_order_id: 5551 })], ['not ours', human({ history: [{ at: OLD }] })],
    ['not ours', human({ phone: '052-0000555' })], ['not ours', human({ email: 'somebody@example.com' })], ['seen', human({ phone: '+972500000417', email: 'check-417@example.com' })], ['seen', human({ phone: '***-**17', email: '' })],
    ['nothing', human({ balance: 350 })], ['nothing', human({ points: 900 })], ['seen', human({ points: 0, credit: 0 })], ['seen', human({ credit_limit: 500 })], ['seen', human({ balance: 0, orders: { total: 0, items: [] }, last_order_id: null })],
    /* a day that came with something else is no day of theirs */
    ['seen', human({ opened_at: WHEN })], ['seen', human({ date_added: WHEN })], ['seen', human({ since: WHEN })], ['seen, new', human({ registeredAt: WHEN })]], '/api/customers');
  for (const kind of ['donors', 'members', 'residents', 'volunteers', 'parents']) assert.equal(verdict(withOurs([], [{ path: `/api/${kind}`, id: '17' }]), `DELETE /api/${kind}/17`), 'held unsure', kind);
});

test('the business that stands beside a record is not the record: neither its name nor its day, and in another business stands another record', () => {
  const garage = { id: 12, name: 'Garage TEST-7', createdAt: '2026-12-30T08:00:00Z' };
  for (const box of ['tenant', 'garage', 'business', 'branch', 'organization']) sees([['nothing', { id: 17, title: 'Brakes', [box]: garage }], ['seen', call({ [box]: { id: 12, name: 'Levi garage', createdAt: OLD } })], ['not ours', { [box]: garage, call: call({ createdAt: OLD }) }]]);
  sees([['nothing', { id: 17, garageName: 'Garage TEST-7' }], ['not ours', call({ tenant: { id: 8, name: 'x' } }), { around: [['tenant', '12']] }], ['not ours', call({ tenant_id: 8 }), { around: [['tenant', '12']] }], ['nothing', call({ branchId: 8 }), { around: [['branch', '2']] }], ['seen', call({ tenantId: 12 }), { around: [['tenant', '12']] }]]);
  /* who rents a flat is a person */
  sees([['seen', { id: 17, flat: 4, tenant: { name: NAME } }]]);
});

test('a page is read by the same three questions, and its forms and headings only where they are of this record', () => {
  const at = (rows, path = '/calls') => sees(rows, path);
  const h = (text) => `<html><head><title>My desk</title></head><body>${text}</body></html>`;
  at([['not ours', h(`<h1>${NAME}</h1><p>נפתחה ב-04/03/2019</p>`)], ['not ours', h(`<h1>${NAME}</h1><p>Opened about 3 years ago by Ruth Levi</p>`)], ['not ours', h(`<h1>${NAME}</h1><p>Customer: <a href="/customers/900">Somebody Else</a></p>`)], ['not ours', h(`<h1>${NAME}</h1><table><tr><td>Opened:</td><td>04/03/2019</td></tr></table>`)], ['not ours', h(`<h1>${NAME}</h1><div class="label">Created</div><div class="value"><time datetime="${OLD}">x</time></div>`)],
    ['seen', h(`<h2>${NAME}</h2>`)], ['seen', h(`<h1>Change call</h1><h2>${NAME}</h2>`)], ['seen', h('<h1>Call 17</h1><div class="label">Customer</div><div class="value">Dana TEST-7</div>')], ['seen', h(`<h1>קריאה מספר 17</h1><table><tr><td>שם הלקוח:</td><td>${NAME}</td></tr><tr><td>הערות:</td><td></td></tr></table>`)],
    ['seen', h(`<h1>${NAME}</h1><table><tr><td>Customer:</td><td></td><td>In progress</td></tr></table>`)], ['seen', h(`<h1>${NAME}</h1><table><tr><th>Customer</th><th>Next step</th></tr><tr><td></td><td></td></tr></table>`)], ['seen', h(`<h1>${NAME}</h1><footer>Since 2010. Opened 04/03/2010</footer>`)],
    ['seen', h(`<h2>Details</h2><dl><dt>Subject</dt><dd>${NAME}</dd></dl>`), {}, '/calls/Details/17']]);
  /* who is signed in, and who writes in a form beside it */
  at([['nothing', h(`<h1>Hello, ${NAME}</h1><h2>Call of Somebody Else</h2>`)], ['nothing', `<title>Desk - ${NAME}</title><h1>Call of Somebody Else</h1>`], ['nothing', '<title>Desk - Noa TEST-7</title><h1>Call 17</h1>'], ['nothing', `<div>Logged in as: ${NAME}</div><title>Desk - ${NAME}</title><h1>Call 17</h1>`],
    ['nothing', h(`<h1>Somebody Else</h1><form method=post action="/notes"><input name="name" value="${NAME}"><textarea name=text></textarea></form>`)], ['nothing', h(`<h1>Call 17</h1><form method=post action="/profile"><input name="name" value="${NAME}"></form>`)], ['nothing', h(`<h1>Call 17</h1><form method=post action="/calls/17/notes"><input name="title" value="${NAME}"></form>`)], ['nothing', h(`<h1>Leak in the kitchen</h1><form method=post><input name="name" value="${NAME}"><textarea name="comment"></textarea></form>`)],
    ['seen', h(`<h1>Call 17</h1><form method=post action="/calls/17"><input name="call[title]" value="${NAME}"></form>`)], ['seen', h(`<h1>Call 17</h1><form method=post action="/calls/save.php"><input type=hidden name=id value=17><input name="title" value="${NAME}"></form>`)], ['nothing', h(`<h1>Call 17</h1><form method=post action="/calls"><input name="title" value="${NAME}"></form>`)]]);
  at([['nothing', h(`<h1>${NAME}</h1><ul><li><a href="/calls/3">x</a><li><a href="/calls/4">y</a></ul>`)], ['seen', h(`<h1>${NAME}</h1><nav><a href="/calls/3">x</a></nav>`)], ['seen, new', h(`<h1>${NAME}</h1><dl><dt>Created</dt><dd>${WHEN}</dd></dl>`)]], '/customers');
  assert.equal(shown(waiting('/api/calls', '17', { names: [NAME] }), '/api/calls/17', J(call({ createdAt: OLD }))), 'not ours', 'an answer of code that is sent as a page');
});

test('a number that stands below one of its kind that was read before is no new one, and a bare number is an answer too', () => {
  const at = (answer, before = [], more = {}) => says(withOurs(['POST /api/calls'], []), 'POST /api/calls', J({ title: NAME, openedAt: '2024-01-02' })).newIn({ answer, before, ...more })?.id ?? null;
  const read = [['40', 'call'], ['41', 'call'], ['900', 'customer']];
  assert.deepEqual([at({ id: 18 }, read), at({ id: 41 }, read), at({ id: 42 }, read), at({ id: 18 }, [['900', 'customer']])], [null, null, '42', '18']);
  assert.deepEqual([at(null, read, { to: 'https://shop.example/calls/18' }), at(null, read, { to: 'https://shop.example/calls/42' })], [null, '42']);
  assert.equal(at({ id: 5432109876500 }, [['9432109876500', 'call']]), '5432109876500', 'long ones have no order');
  assert.deepEqual([at(42, read), at('42', read), at(18, read), at(1), at('saved'), at('6f1c2a52-9a1e-4f0e-8a51-0c3b7c1d2e3f')], ['42', '42', null, null, null, '6f1c2a52-9a1e-4f0e-8a51-0c3b7c1d2e3f'], '1 is also how many were saved');
  assert.deepEqual([at({ Id: 42 }), at({ data: { ID: 42 } }), at({ status: 'ok', id: '42' })], ['42', '42', '42']);
  assert.deepEqual([at({ id: 42, dates: { created: OLD } }), at({ id: 42, createdOn: `/Date(${OLD_MS})/` }), at({ id: 42, openedAt: '2024-01-02' })], [null, null, '42'], 'a day that is over, unless it is the one that was typed');
  assert.deepEqual([at({ id: 42, branchId: 8 }), says(withOurs(['POST /api/calls'], []), 'POST /api/calls', J({ title: NAME, branchId: 2 })).newIn({ answer: { id: 42, branchId: 8 }, before: [] })], ['42', null], 'another branch than the one that was asked for');
});

test('the dress of products that everybody uses: a name glued to its kind, a box of one letter, a field with its type, the name on the bill', () => {
  sees([['seen, new', { id: 17, properties: { callname: NAME, callstage: 'new' }, createdAt: WHEN }], ['seen', { id: 17, surname: 'TEST-7', name: 'Dana' }], ['nothing', { id: 17, username: NAME }],
    ['seen, new', { d: { __metadata: { id: 'https://shop.example/x', type: 'S.Call' }, Id: '17', Title: NAME, CreatedAt: `/Date(${WHEN_MS})/` } }], ['not ours', { d: { Id: '17', Title: NAME, CreatedAt: `/Date(${OLD_MS})/` } }],
    ['seen', { id: 17, properties: { Name: { id: 'title', type: 'title', title: [{ type: 'text', plain_text: NAME }] }, Status: { id: 'x', type: 'select', select: { id: '1', name: 'Open' } } } }], ['not ours', { id: 17, properties: { Name: { id: 'title', type: 'title', title: [{ plain_text: NAME }] }, Day: { id: 'y', type: 'created_time', created_time: OLD } } }],
    ['seen', { id: 17, billing: { first_name: 'Dana', last_name: 'TEST-7', phone: '' }, shipping: { first_name: '', last_name: '' } }], ['seen', { id: 17, billing_name: NAME }], ['nothing', { id: 17, billing: { first_name: 'Ruth', last_name: 'Levi' }, customer_note: NAME }], ['seen', { id: 17, customer_id: 9, customer_note: NAME }], ['nothing', { id: 17, leadName: 'Noa Levi', note: NAME }],
    ['not ours', { id: 17, title: NAME, add_time: '2019-03-04 08:00:00' }]]);
  sees([['seen, new', { uuid: '17', display: `1003EQ - ${NAME}`, auditInfo: { dateCreated: WHEN } }], ['nothing', { id: 17, display: 'Ruth Levi' }], ['nothing', { id: 17, name: [{ family: 'TEST-7', given: ['Dana'] }], meta: { versionId: '7' } }], ['seen', { id: 17, name: [{ family: 'TEST-7', given: ['Dana'] }], meta: { versionId: '1' } }],
    /* a phone that the check never gave says more than a day of now, which may be of a row that was joined: for good, or the next list without the phone would make them ours */
    ['not ours', human({ createdAt: WHEN, email: 'ruth@example.com' })], ['not ours', human({ createdAt: WHEN, phone: '052-0000555' })],
    /* the mail of somebody in which the number happens to stand, and one that the product made of the number */
    ['not ours', human({ email: 'ruth1174@example.com' })], ['not ours', human({ email: 'ruth.17@example.com' })], ['seen', human({ email: 'no-name-17@example.com' })], ['seen', human({ email: 'customer17@example.com' })]], '/api/customers');
  const made = (answer) => says(withOurs(['POST /api/calls'], []), 'POST /api/calls', J({ title: NAME })).newIn({ answer, before: [] })?.id ?? null;
  assert.deepEqual([made({ d: { __metadata: { id: 'x' }, Id: '42' } }), made({ value: { id: 42 } }), made({ d: { __metadata: { id: 'x' }, Id: '42', Title: 'Somebody' } })], ['42', '42', null]);
});

test('what stands beside a person on their card does not make them new: the call that the check opened for them a moment ago, and the envelope of the answer', () => {
  const h = (text) => `<html><head><title>My desk</title></head><body>${text}</body></html>`, now1 = `<dl><dt>Created</dt><dd>${WHEN}</dd></dl>`;
  sees([['seen', h(`<h1>${NAME}</h1><h3>Last call</h3>${now1}`)], ['not ours', h(`<h1>${NAME}</h1><dl><dt>Created</dt><dd>04/03/2019</dd></dl><h3>Last call</h3>${now1}`)], ['seen, new', h(`<h1>${NAME}</h1>${now1}<h3>Calls</h3><p>None</p>`)]], '/customers');
  assert.equal(shown(waiting('/customers', '17', { names: [NAME] }), '/customers/17', h(`<h1>${NAME}</h1><p><a href="/calls/55">Call 55</a></p>${now1}`), [{ path: '/calls', id: '55' }]), 'seen', 'the day behind the first call may be of the call');
  /* and a call is not old because something under it is */
  sees([['seen, new', h(`<h1>${NAME}</h1>${now1}<h3>Technician</h3><dl><dt>Created</dt><dd>04/03/2019</dd></dl>`)], ['nothing', h(`<h1>${NAME}</h1><h3>Price list</h3><dl><dt>Created</dt><dd>04/03/2019</dd></dl>`)]], '/calls');
  sees([['seen', { data: human(), meta: { createdAt: WHEN } }], ['seen', { customer: human(), created_at: WHEN }], ['seen, new', { data: human({ createdAt: WHEN }), meta: { createdAt: WHEN } }]], '/api/customers');
});

test('work of the check itself is no work of others, and one order of a customer who was there is not hidden behind the other people of the check', () => {
  const people = ['1', '2', '3'].map((id) => ({ path: '/api/customers', id, names: [NAME] })), at = (came, mine = []) => shown(waiting('/api/customers', '17', { names: [NAME] }), '/api/customers/17', human(came), mine);
  assert.deepEqual([at({ orders_count: 2 }, people), at({ orders_count: 1 }, people), at({ orders_count: 1 }, [{ path: '/api/orders', id: '5' }]), at({ orders_count: 0 })], ['not ours', 'not ours', 'seen', 'seen']);
  sees([['seen', human({ vehicles: [{ id: 5, plate: '10-000-903' }] })], ['not ours', human({ vehicles: [{ id: 5, plate: '12-345-67' }] })], ['seen', human({ calls: [{ id: 5, title: 'Oil', createdAt: WHEN }] })], ['not ours', human({ calls: [{ id: 5, title: 'Oil', createdAt: OLD }] })],
    /* what a product writes where nothing was given */
    ['seen', human({ phone: '000-0000000' })], ['seen', human({ email: 'dana.test7@none.example' })]], '/api/customers');
  sees([['nothing', call({ title: 'Dana TEST-70' })], ['seen', call({ constructor: 'x', toString: 'y' })], ['seen', call({ version: 1599775456731 })]]);
});

test('another name where ours stood locks the record for good, people as well, also after it was seen and proven; a name that the check gave does not', () => {
  const h = (text) => `<html><head><title>My desk</title></head><body>${text}</body></html>`;
  const at = (kind, came, more = {}) => shown([{ path: `/api/${kind}`, id: '17', since: SINCE, names: [NAME], fresh: true, ...more }], `/api/${kind}/17`, came);
  const person = (came, more) => at('customers', came, more), thing = (came, more) => at('calls', came, { at: ['title'], ...more });
  assert.deepEqual([person({ id: 17, name: 'Ruth Levi' }), person([{ id: 17, first_name: 'Ruth', last_name: 'Levi' }]), person({ data: { type: 'customers', id: '17', attributes: { name: 'Ruth Levi' } } }), thing({ id: 17, title: 'Broken window' }), at('calls', { id: 17, customer: { id: 8, name: 'Ruth Levi' } })], Array(5).fill('not ours'));
  /* a part of the name, what stands in another place, a name that the check gave in between, and one that the product gives to nobody */
  assert.deepEqual([person({ id: 17, first_name: 'Dana' }), person({ id: 17, name: 'Dana T.' }), person({ id: 17, title: 'Mrs' }), person({ id: 17, phone: '' }), person({ id: 17, name: '' }), person({ id: 17, name: 'Ruth Levi' }, { names: [NAME, 'Ruth Levi'] }), person({ id: 17, name: 'Deleted customer' }),
    thing({ id: 17, title: 'Broken window' }, { at: ['customer'] }), thing({ id: 17, title: 'CALL-17' }), thing({ id: 17, title: 'Broken window', customer: { name: NAME } }), person({ id: 18, name: 'Ruth Levi' }), person({ id: 17, name: NAME, city: { id: 17, name: 'Haifa' } })], Array(12).fill('nothing'));
  /* on a page: the heading in which it stood, at the same address */
  const page = (html, more = {}) => shown([{ path: '/customers', id: '17', since: SINCE, names: [NAME], at: ['heading'], ...more }], '/customers/17', h(html));
  assert.deepEqual([page('<h1>Ruth Levi</h1>'), page('<h1>Customer 17</h1><dl><dt>Full name</dt><dd>Ruth Levi</dd></dl>')], ['not ours', 'not ours']);
  assert.deepEqual([page('<h1>Page not found</h1>'), page('<h1>Session expired</h1>'), page('<h1>Purchases</h1>', { at: ['name'] }), page('<h1>Customer card</h1>'), page(`<h1>${NAME}</h1>`)], Array(5).fill('nothing'));
});

/* `setup` with a browser that only passes on what is sent and what comes back */
/* with a book of its own, kept as the door of a browser keeps it: what stands there is what every later browser goes by */
const played = async (place, judges = judge) => {
  const [{ setup }, { keep }] = await Promise.all(['page', 'keeper'].map((name) => import(`../skills/ux-audit/scripts/lib/person/${name}.mjs`)));
  const run = mkdtempSync(join(tmpdir(), 'ux-audit-book-')), origin = 'https://shop.example';
  after(() => rmSync(run, { recursive: true, force: true }));
  const kept = createServer(async (request, response) => {
    let text = '';
    for await (const part of request) text += part;
    const { places: { [origin]: { mine, left } } } = await keep({ run, member: 'dana', origins: [origin], eyes: 'one' }, JSON.parse(text));
    response.end(J({ places: { [origin]: { ...place, mine, left } } }));
  });
  await new Promise((done) => { kept.listen(0, '127.0.0.1', done); });
  kept.unref();
  const routes = [], heard = [], context = { route: async (is, does) => { routes.push([is, does]); }, on: (name, does) => { heard.push([name, does]); }, exposeBinding: async () => {}, addInitScript: async () => {}, routeWebSocket: async () => {} };
  await setup({ context: () => context, on: () => {} }, { origins: [origin], script: '', places: { [origin]: place }, book: `http://127.0.0.1:${kept.address().port}/`, eyes: 'one' }, { judge: judges, frame });
  const settled = async () => { while (context.__ux.reading.size) await Promise.all(context.__ux.reading); };
  /* `rows`: what the book says beside the acts themselves, `made`: the records, `told`: what the person is told of */
  return { rows: () => (existsSync(join(run, 'made.jsonl')) ? readFileSync(join(run, 'made.jsonl'), 'utf8').trim().split('\n').map((line) => JSON.parse(line)) : []).map(({ since, sentAt, origin: from, k, eyes, by, at, asked, ...row }) => row).filter((row) => !row.went && !row.answers), made: () => madeOf(run), told: () => context.__ux.sent, send: async (line, sent, came, type = 'application/json', status = 200) => {
    const [method, at] = line.split(' '), url = `https://shop.example${at}`, text = typeof came === 'string' ? came : J(came);
    const request = { method: () => method, url: () => url, headers: () => (sent ? { 'content-type': 'application/json' } : {}), resourceType: () => 'fetch', postDataBuffer: () => (sent ? Buffer.from(J(sent)) : null), isNavigationRequest: () => false, redirectedFrom: () => null, frame: () => ({ evaluate: async () => true }) };
    let went = false;
    await routes.find(([is]) => is(new URL(url)))[1]({ request: () => request, continue: async () => { went = true; }, abort: async () => {} });
    /* an act that makes or erases is heard at the last look, before the page has its answer */
    const act = context.__ux.stamps.at(-1)?.said;
    if (went && act.went) await context.__ux.hear(act, { url, status, headers: { 'content-type': type, date: new Date().toUTCString() } }, context.__ux.opened(type, async () => JSON.parse(text), async () => text));
    if (went) for (const [name, does] of heard) if (name === 'response') does({ request: () => request, status: () => status, headers: () => ({ 'content-type': type, date: new Date().toUTCString() }), url: () => url, json: async () => JSON.parse(text), text: async () => text });
    await settled();
    return went;
  } };
};

test('the days that the check typed go into the book with the record, and with a change of it, and a number alone is read also as plain text', async () => {
  const b = await played({ level: 'own', may: ['POST /api/calls'], mark: 'TEST-7', mine: [], ours: OURS, waits: [], many: true });
  assert.ok(await b.send('POST /api/calls', { title: NAME, openedAt: '2024-01-02' }, '31', 'text/plain; charset=utf-8'));
  assert.deepEqual(b.made().map((r) => [r.made, r.id, r.days]), [['POST /api/calls', '31', ['2024-01-02']]]);
  await b.send('GET /api/calls/31', null, { id: 31, title: NAME, openedAt: '2024-01-02T00:00:00Z' });
  assert.deepEqual(b.rows().map((r) => [r.about, r.stood, r.seen]), [['31', ['title'], undefined], [undefined, undefined, '31']], 'the day is the one that the check typed');
  assert.ok(await b.send('PATCH /api/calls/31', { openedAt: '2023-05-06' }, { ok: true }));
  assert.deepEqual(b.rows().slice(2), [{ about: '31', key: 'call_id', path: '/api/calls', days: ['2023-05-06'] }]);
  assert.ok(await b.send('PATCH /api/calls/31', { openedAt: '2023-05-06' }, { ok: true }));
  await b.send('GET /api/calls/31', null, { id: 31, title: NAME, openedAt: '2023-05-06' });
  assert.equal(b.rows().length, 3, 'and the one of a change, which stands in the book once however often the page saves');
  await b.send('GET /api/calls/31', null, { id: 31, title: NAME, openedAt: '2022-07-08' });
  assert.deepEqual(b.rows().slice(3).map((r) => r.denied), ['31'], 'any other day is a word of the product');
});

test('the book keeps where the mark stood and which names the check gave, so that a number that was given again is known', async () => {
  const b = await played({ level: 'own', may: ['POST /api/customers'], mark: 'TEST-7', mine: [], ours: OURS, waits: [], many: true });
  await b.send('POST /api/customers', { name: NAME }, { id: 950 });
  await b.send('GET /api/customers/950', null, { id: 950, name: NAME });
  assert.ok(await b.send('PATCH /api/customers/950', { name: 'Dana Cohen TEST-7' }, { id: 950, name: 'Dana Cohen TEST-7' }));
  assert.ok(await b.send('PATCH /api/customers/950', { note: 'x' }, { id: 950, name: 'Dana Cohen' }), 'a part of the name that the check gave');
  await b.send('GET /api/customers', null, [{ id: 950, name: 'Ruth Levi' }]);
  assert.deepEqual(b.rows().filter((r) => r.denied).map((r) => [r.denied, r.why]), [['950', 'it carries another name now']]);
  assert.deepEqual(b.rows().filter((r) => r.stood).map((r) => [r.about, r.stood]), [['950', ['name']]]);
  assert.deepEqual([await b.send('PATCH /api/customers/950', { name: NAME }, {}), await b.send('DELETE /api/customers/950', null, {})], [false, false]);
});

test('a record that was made stands in the book also when its answer breaks the reader', async () => {
  const breaks = (...asked) => { const said = judge(...asked); return said.newIn ? { ...said, newIn: () => { throw new Error('odd'); } } : said; };
  const b = await played({ level: 'own', may: ['POST /api/calls'], mark: 'TEST-7', mine: [], ours: OURS, waits: [], many: true }, breaks);
  assert.ok(await b.send('POST /api/calls', { title: NAME }, { id: 31 }));
  assert.deepEqual(b.made().map((r) => [r.made, r.id]), [['POST /api/calls', null]]);
});

test('after five hundred questions between two looks, what is held is still told', async () => {
  const b = await played({ level: 'look' });
  for (let n = 0; n < 510; n += 1) await b.send('POST /api/calls/search', { text: 'a' }, []);
  assert.equal(await b.send('DELETE /api/calls/18', null, {}), false);
  assert.deepEqual(b.told().filter((s) => !s.go).map((s) => s.what), ['DELETE /api/calls/*']);
});

test('what was made says of what it is: the names, the branch, and what else its kind is called', () => {
  const made = (line, sent, answer, more = {}) => { const said = says(withOurs([line.split('?')[0]], []), line, J(sent), more); return { ...said, ...said.newIn({ answer, before: [] }) }; };
  assert.deepEqual(made('POST /api/calls', { name: NAME, branchId: 2, workerId: 5 }, { id: 17 }).around, [['branch', '2']]);
  assert.deepEqual(made('POST /api/calls?project=4', { name: NAME }, { id: 17 }).around, [['project', '4']]);
  assert.deepEqual(made('POST /do/open_repair_visit', { name: NAME }, { visitId: 11 }).as, ['visit']);
  assert.deepEqual(made('POST /do/save_quote_line', { name: 'TEST-7' }, { line: { id: 62 } }).as, ['line']);
  assert.equal(made('POST /api/calls', { name: NAME }, { id: 17 }).as, undefined);
  const card = (came, mine) => says(withOurs([], []), 'GET /api/calls/17').readOf({ answer: came }, mine).facts;
  assert.deepEqual(card({ id: 17, customer: { name: 'Dana TEST-7' }, branchId: 2 }, MINE({ unseen: true })).map((m) => [m.id, m.customer, m.around]), [['17', true, [['branch', '2']]]]);
  assert.deepEqual(card({ id: 17, title: 'TEST-7', branchId: 2 }, MINE()).map((m) => [m.id, m.customer, m.around]), [['17', undefined, [['branch', '2']]]]);
  assert.deepEqual(card({ id: 17, customer: { name: 'Somebody' }, branchId: 2 }, MINE()), [], 'the card of another');
  assert.deepEqual(card({ id: 17, branchId: 2 }, MINE()), [], 'it does not show whose it is');
  assert.deepEqual(card({ id: 17, customer: { name: 'Dana TEST-7' }, branchId: 2 }, MINE({ customer: true, around: [['branch', '2']], at: ['customer'] })), [], 'nothing new');
});

test('a new record that changes a thing that is there is no record: stock, points, the place of others in a row', () => {
  const at = (name, sent) => [`POST /do/${name}`, { note: 'TEST-7', ...sent }];
  allAre([at('add_stock', { itemId: 3, qty: 5 }), at('add_points', { memberNumber: 900, points: 50 }), at('create_stock_movement', { itemId: 3 }), at('add_credit', { amount: 5 }), ['POST /api/inventory', { note: 'TEST-7', itemId: 3 }], at('open_call', { parts: [{ partId: 3, qty: 1 }] }), at('create_branch', { name: 'TEST-7', isDefault: true })], /^held/);
  allAre([at('open_quote', { title: 'TEST-7', lines: [{ productId: 3, qty: 2 }] }), at('open_call', { quantity: 3 }), at('create_item', { name: 'Lamp TEST-7', qty: 5 }), at('create_branch', { isDefault: false, position: 4 })], /^goes made$/);
  allAre([['PATCH /api/calls/17', { isDefault: true }], ['PATCH /api/calls/17', { is_primary: 1 }], ['PATCH /api/calls/17', { position: 1 }], ['PATCH /api/calls/17', { sortOrder: 1 }]], /^held write$/);
  allAre([['PATCH /api/calls/17', { isDefault: false, note: 'x' }], ['PATCH /api/calls/17', { primaryColor: 'red' }]], /^goes own$/);
});

test('looking only: what changes or takes by a word at the end of the way, or by a field of a search', () => {
  const at = ([line, sent]) => { const said = says(look, line, sent ? J(sent) : ''); return `${line} ${said.go ? 'goes' : 'held'}`; };
  const acts = [['GET /calls/18/status/closed'], ['GET /calls/18/state/2'], ['GET /calls/status.php?id=18&status=closed'], ['GET /calls?set_status=closed&id=18'], ['GET /calls/18?change_state=closed'], ['GET /products/18/move-up'], ['GET /tasks/18/down'], ['GET /index.php?r=calls/status&id=18&to=closed'], ['GET /api/queue/next'], ['GET /queue/pop'], ['GET /tickets/take-next'],
    ['POST /rest/v1/rpc/get_next_ticket', {}], ['POST /rest/v1/rpc/count_visit', { id: 18 }], ['POST /api/customers/lookup', { phone: '050', create: true }], ['POST /api/customers/search', { text: 'a', createIfMissing: 1 }], ['POST /rest/v1/rpc/get_or_create_customer', { phone: '1' }]];
  assert.deepEqual(acts.map(at).filter((said) => said.endsWith('goes')), []);
  const reads = [['GET /calls/18/status'], ['GET /orders/status/paid'], ['GET /calls?status=closed'], ['GET /calls?id=18&status=closed'], ['GET /order-status?id=18'], ['GET /index.php?r=calls/status&id=18'], ['GET /posts?page=next'], ['GET /news/next-week'], ['GET /?set_lang=he'], ['GET /shop/18?set_currency=ILS'],
    ['POST /rest/v1/rpc/get_calls', {}], ['POST /rest/v1/rpc/count_calls', {}], ['POST /api/customers/lookup', { phone: '050', create: false }], ['POST /api/customers/search', { createdAfter: '2026-01-01', updated: true }]];
  assert.deepEqual(reads.map(at).filter((said) => said.endsWith('held')), []);
});

/* Looking alone, by the review of shapes (30 December 2026). A list of exact forms has to know four things at once: the word, the place where it stands, the number beside it
   and how it is written. One that it did not know, and the visit went. Each test below is one of the four */
const visit = (path, place = look) => { const { go, kind } = says(place, `GET ${path.replace(/[א-ת]+/g, encodeURIComponent)}`); return `${go ? 'goes' : 'held'} ${kind}`; };
const goesBy = (paths, place) => paths.filter((path) => visit(path, place).startsWith('goes')), heldOf = (paths, place) => paths.filter((path) => visit(path, place).startsWith('held'));

test('looking only: the word that acts is seen wherever it stands, in the way, in a name or in a value', () => {
  assert.deepEqual(goesBy(['/admin/sales_order/email/order_id/18/', '/admin/newsletter_queue/start/id/18/', '/Members/Impersonate/18', '/calls/18/notes/7/pin', '/calls/18/notes/pin', '/call_del.php?id=18', '/make_invoice.php?order=18',
    '/calls.php?mode=delete&id=18', '/index.php?r=call/delete&id=18', '/?q=node/18/delete', '/ajax.php?q=closeCall&id=18', '/ajax.php?call=close&id=18', '/calls.php?id=18&delete', '/calls.php?del=18', '/calls.php?id=18&closed=1', '/calls.php?id=18&status=3&save=1',
    '/edit.php?id=18&title=x&submit=Save', '/edit.php?id=18&title=x', '/add_call.php?title=x&customer=18', '/api/calls/create?title=x', '/favorites/add/18', '/?wc-api=wc_gateway_x&order=18', '/calls.php?id=18&פעולה=מחק']), []);
});

test('looking only: what stands where an act stands and is no known thing to look at is held, also when nobody knows the word', () => {
  assert.deepEqual(goesBy(['/calls/18/pickup', '/calls/18/no-show', '/calls/18/arrived', '/calls/18/check-in', '/calls/18/next-stage', '/calls/18/zork', '/Calls/Frobnicate/18', '/calls/zork/id/18', '/calls.php?action=zork&id=18', '/index.php?r=call/zork&id=18',
    '/calls/18/sms', '/calls/18/book', '/calls/18/claim', '/קריאות/18/פרגן']), []);
});

test('looking only: which one is meant is seen in every form', () => {
  assert.deepEqual(goesBy(['/odata/Calls(18)/Close', '/odata/Calls(18)/Default.Close()', '/odata/CloseCall(id=18)', '/trpc/call.close?input={"id":18}', '/api/method/desk.api.close_call?call=TASK-0018', '/app/task/TASK-0018/arrived', '/calls/x7k2p/arrived', '/calls/arrive/id:18',
    '/api/send?to=18', '/api/sms?to=18&text=x', '/sms.php?id=18', '/pay.php?id=18', '/Calls/Pay/18', '/calls/2026/snooze', '/api/calls/18/delete?_rsc=ab']), []);
});

test('looking only: a word is seen inside another one, and in Hebrew', () => {
  assert.deepEqual(goesBy(['/deletecall.php?id=17', '/sendsms.php?id=18', '/calldelete.php?id=18', '/markpaid.php?id=18', '/setstatus/18', '/api/call.close?call=18', '/ajax.php?action=closecall&id=18', '/SMSSend?id=18',
    '/קריאות/21/שלח', '/קריאות/18/הפק-חשבונית', '/קריאות/18/סמן-כשולם', '/קריאות/למחוק/18', '/calls.php?id=18&action=סגור', '/שליחת-תזכורת?id=18']), []);
});

test('looking only: an act that needs no number is held as well', () => {
  assert.deepEqual(goesBy(['/admin/cache/flushAll', '/Queue/CallNext', '/cron.php', '/cron/run', '/wp-cron.php?doing_wp_cron', '/sync.php', '/notifications/read-all', '/import.php?run=1', '/shift/start', '/projects/our-house/close', '/subscription/cancel', '/generate-invoices']), []);
});

test('looking only: a file is a file, and one that stands behind an act is not', () => {
  assert.deepEqual(goesBy(['/files/delete/photo.jpg', '/files/delete/folder%2Fa.txt', '/invoices/18/send.pdf', '/calls/18/close.xml', '/calls/18%2Fdelete']), []);
  assert.deepEqual(heldOf(['/uploads/2026/12/cancel-form.pdf', '/invoices/18/invoice.pdf', '/invoices/18.pdf', '/icons/delete/24.png', '/static/close.svg', '/img/send/arrow.webp', '/calls/18.xml', '/files/view/folder%2Fa']), []);
});

/* A name that ends as a file was read whatever it said, and a product that sends a mail while it gives the paper was let do it. A file is called by what it is ("cancel form", "close-up") and
   by nothing that is done; it acts where its name says what is done to the one that the number is of, what it becomes, where it goes, or what is done with it besides */
test('looking only: a file whose name says what is done to this very one is an act', () => {
  assert.deepEqual(goesBy([
    '/invoices/118/mark-sent.pdf', '/invoices/118/send-to-customer.pdf', '/invoices/118/pay-now.pdf', '/orders/18/cancel-and-refund.csv', '/orders/18/close-order.pdf', '/invoices/118/lock.pdf', '/invoices/118/issue.pdf',
    '/invoices/118/finalize-invoice.pdf', '/calls/12/closeCall.pdf', '/shifts/9/end-shift.pdf', '/pos/3/close-day.pdf', '/contracts/12/sign.pdf', '/quotes/12/accept-quote.pdf', '/labels/18/create-label.pdf', '/receipts/18/issue-receipt.pdf',
    '/orders/18/download-and-close.pdf', '/queue/take-number.pdf', '/label/buy.pdf?order=18', '/orders/18/ship-order.pdf', '/orders/18/mark-shipped.pdf', '/tickets/18/print-and-close.pdf', '/quotes/18/approve-and-send.pdf',
    '/invoices/18/charge.pdf', '/invoices/18/chargeInvoice.pdf', '/leases/18/terminate.pdf', '/leases/18/terminate-lease.pdf', '/parcels/18/release-parcel.pdf', '/invoices/18/void.pdf', '/invoices/18/void-invoice.pdf', '/orders/18/refund-order.pdf',
    '/payslips/18/send-to-employee.pdf', '/bookings/18/confirm-booking.pdf', '/claims/18/submit-claim.pdf', '/calls/18/close-call.pdf', '/tickets/18/send-reply.pdf', '/invoices/118/mark-as-paid.pdf', '/invoices/118/mark_printed.pdf',
    '/invoices/118/send-invoice.pdf', '/invoices/118/sendInvoice.pdf', '/invoices/118/pay-invoice.pdf', '/receipts/44/send-to-accountant.pdf', '/prescriptions/71/dispense-now.pdf', '/appointments/9/cancel-appointment.ics',
    '/appointments/9/confirm.ics', '/deliveries/55/mark-delivered.pdf', '/deliveries/55/print-and-dispatch.pdf', '/work-orders/31/close-work-order.pdf', '/leases/7/sign-lease.pdf', '/students/12/send-to-parents.pdf', '/exams/12/publish-exam.pdf',
    '/grades/12/lock-grades.csv', '/reservations/81/release-reservation.pdf', '/tables/4/close-table.pdf', '/batches/3/post-batch.csv', '/payroll/11/lock-payroll.csv', '/payroll/11/approve-and-pay.csv', '/shipments/18/ship-now.pdf',
    '/shipments/18/buy-label.pdf', '/labels/18/void-label.pdf', '/orders/18/download-and-archive.zip', '/orders/close-order.pdf?id=18', '/invoices/send-to-customer.pdf?id=118', '/invoices/mark-paid.pdf?invoice=118', '/close-order.pdf?order=18',
    '/pos/3/end-day.pdf', '/pos/3/close-register.pdf', '/tills/3/close-till.pdf', '/queue/4/take-ticket.pdf', '/queue/draw-number.pdf', '/kiosk/take-ticket.pdf', '/invoices/118/issue-invoice.pdf', '/quotes/12/convert-to-order.pdf',
    '/orders/18/convert-to-invoice.pdf', '/orders/18/order-close.pdf', '/memberships/18/renew-membership.pdf', '/members/18/charge-card.pdf', '/orders/18/create-invoice.pdf', '/orders/18/generate-invoice.pdf', '/contracts/12/accept-contract.pdf',
    '/claims/18/approve-claim.pdf']), []);
  assert.deepEqual(goesBy([
    '/חשבוניות/118/סמן-כנשלח.pdf', '/חשבוניות/118/שלח-ללקוח.pdf', '/הזמנות/18/בטל-הזמנה.pdf', '/הזמנות/18/בטל-וזכה.csv', '/קריאות/18/סגור-קריאה.pdf', '/קריאות/18/הדפס-וסגור.pdf', '/חשבוניות/118/הפק-קבלה.pdf', '/תור/קח-מספר.pdf',
    '/קופה/3/סגור-יום.pdf', '/הזמנות/18/אשר-ושלח.pdf']), []);
  /* a number behind the name does not make a number of it, and a picture is given like any other file */
  assert.deepEqual(goesBy(['/invoices/118/send-to-customer-2.pdf', '/orders/18/cancel-and-refund-v2.csv', '/calls/18/cancel-and-refund-v2', '/invoices/118/mark-sent.png', '/orders/18/close-order.jpg', '/labels/18/create-label.png']), []);
  assert.deepEqual(['/invoices/118/mark-sent.pdf', '/invoices/118/send-to-customer.pdf', '/invoices/118/pay-now.pdf', '/orders/18/cancel-order.pdf'].map((p) => visit(p)), ['held write', 'held send', 'held pay', 'held erase']);
});

test('looking only: the name of a paper is a title, also where it begins with a word that acts', () => {
  assert.deepEqual(heldOf([
    '/invoices/118/invoice.pdf', '/invoices/118/copy.pdf', '/invoices/118/original.pdf', '/attachments/118/contract_signed.pdf', '/calls/118/work-order.pdf', '/orders/18/return-label.pdf', '/orders/18/shipping-label.pdf',
    '/orders/18/purchase-order.pdf', '/orders/18/delivery-note.pdf', '/orders/18/order-confirmation.pdf', '/orders/18/packing-slip.pdf', '/files/118/cancel-form.pdf', '/files/118/cancellation-policy.pdf', '/employees/18/payslip-2026-11.pdf',
    '/employees/18/leave-request.pdf', '/uploads/118/IMG_2031.pdf', '/documents/118/release-form.pdf', '/documents/118/consent-form.pdf', '/reports/18/open-calls.csv', '/reports/18/closed-calls.csv', '/projects/18/export.csv',
    '/projects/18/tasks.csv', '/calls/118/report.pdf', '/calls/118/print.pdf', '/calls/118/summary.pdf', '/cars/18/transfer-of-ownership.pdf', '/patients/18/discharge-letter.pdf', '/patients/18/release-letter.pdf', '/users/18/pay-slip.pdf',
    '/files/118/how-to-install.pdf', '/exports/118/orders.csv', '/tickets/18/ticket.pdf', '/classes/18/sign-in-sheet.pdf', '/courses/18/open-book-exam.pdf', '/projects/18/issues.csv', '/students/18/marks.pdf', '/customers/18/charges.csv',
    '/routes/18/stops.csv', '/customers/18/payments.csv', '/invoices/118/signed.pdf', '/students/18/transfer.pdf', '/orders/18/refund-receipt.pdf', '/orders/18/return.pdf', '/employees/18/pay-stub.pdf', '/employees/18/pay.pdf',
    '/employees/18/start-date.pdf', '/files/118/set-up.pdf', '/files/118/end-of-year.pdf', '/files/118/take-home.pdf', '/files/118/sign-language.pdf', '/files/118/mark-smith.pdf', '/files/118/send-off.pdf', '/orders/18/order-form.pdf',
    '/orders/18/repeat-order.pdf', '/orders/18/ship-to-address.pdf', '/leases/18/lease.pdf', '/leases/18/lease-terms.pdf', '/contracts/18/draft-contract.pdf', '/contracts/18/sub-contract.pdf', '/files/18/add-on.pdf', '/files/18/clear-aligners.pdf',
    '/files/18/drop-off-list.pdf', '/files/18/complete-guide.pdf', '/files/18/finish-samples.pdf', '/files/18/follow-up.pdf', '/files/18/hold-harmless.pdf', '/files/18/lock-codes.pdf', '/files/18/join-us.pdf', '/files/18/import-duties.pdf',
    '/files/18/buy-to-let.pdf', '/files/18/issue-2.pdf', '/magazines/18/issue.pdf', '/projects/18/release-notes.pdf', '/projects/18/end-date.csv', '/staff/18/shift-swap.pdf', '/staff/18/add-shift.pdf', '/cars/18/charge-log.csv',
    '/cars/18/lock-and-key.pdf', '/orders/18/reject-report.pdf', '/orders/18/approved.pdf', '/invoices/18/paid.pdf', '/invoices/18/reminder-2.pdf', '/members/18/sign-up.pdf', '/members/18/membership-card.pdf', '/calls/18/close-up.pdf',
    '/calls/18/complete-call-history.pdf', '/tenders/18/submit-by.pdf', '/invoices/118/tax-invoice.pdf', '/invoices/118/credit-note.pdf', '/invoices/118/payment-instructions.pdf', '/orders/18/picking-list.pdf', '/orders/18/dispatch-note.pdf',
    '/orders/18/pick-ticket.pdf', '/orders/18/change-order.pdf', '/orders/18/cancellation.pdf', '/orders/18/shipping-manifest.pdf', '/patients/18/sick-note.pdf', '/patients/18/discharge-summary.pdf', '/patients/18/consent-to-treatment.pdf',
    '/patients/18/release-of-information.pdf', '/patients/18/follow-up-instructions.pdf', '/patients/18/close-contacts.csv', '/students/18/report-card.pdf', '/students/18/permission-slip.pdf', '/students/18/transfer-certificate.pdf',
    '/students/18/admit-card.pdf', '/courses/18/end-of-term-exam.pdf', '/courses/18/reading-list.pdf', '/courses/18/pass-fail.csv', '/cars/18/service-book.pdf', '/cars/18/repair-order.pdf', '/cars/18/release-form.pdf', '/cars/18/recall-notice.pdf',
    '/cars/18/lock-code.pdf', '/flats/18/move-in-checklist.pdf', '/flats/18/end-of-lease.pdf', '/flats/18/rent-to-own.pdf', '/flats/18/buy-to-rent.pdf', '/employees/18/return-to-work.pdf', '/employees/18/start-letter.pdf',
    '/employees/18/termination-letter.pdf', '/employees/18/sign-off-sheet.pdf', '/employees/18/clock-in-log.csv', '/projects/18/end-to-end-tests.pdf', '/projects/18/start-to-finish.pdf', '/projects/18/change-log.txt',
    '/projects/18/close-out-report.pdf', '/projects/18/issue-log.csv', '/projects/18/issue-tracker.xlsx', '/projects/18/build-instructions.pdf', '/projects/18/set-list.pdf', '/events/18/add-to-calendar.ics', '/events/18/save-the-date.pdf',
    '/weddings/18/save-the-date.pdf', '/restaurants/18/set-menu.pdf', '/restaurants/18/take-away-menu.pdf', '/hotels/18/check-in-form.pdf', '/hotels/18/do-not-disturb.pdf', '/products/18/pull-out-bed.pdf', '/files/118/mark-levi.pdf',
    '/files/118/bill-of-lading.pdf', '/files/118/power-of-attorney.pdf', '/files/118/read-me-first.txt', '/files/118/open-day.pdf', '/files/118/welcome-to-the-team.pdf', '/files/118/back-to-school.pdf', '/files/118/search-and-rescue.pdf',
    '/files/118/terms-and-conditions.pdf', '/files/118/clear-title.pdf', '/files/118/complete-set.zip', '/files/118/cancel-culture.pdf', '/files/118/final-release.pdf', '/files/118/contract-to-sign.pdf', '/files/118/papers-to-send.pdf',
    '/files/118/ready-to-ship.csv', '/attachments/118/signed-and-paid.pdf', '/attachments/118/how-to-close-a-case.pdf', '/documents/118/request-to-cancel.pdf', '/documents/118/notice-to-vacate.pdf', '/documents/118/cancel-form.pdf',
    '/forms/18/release-form.pdf', '/forms/18/cancel-form.pdf', '/requests/18/leave-request.pdf', '/letters/18/discharge-letter.pdf', '/notes/18/dispatch-note.pdf', '/labels/18/return-label.pdf', '/journals/18/issue-2.pdf', '/journals/18/issue.pdf',
    '/bank/18/pay-in-slip.pdf', '/bank/18/stop-payment-form.pdf', '/funds/18/mark-to-market.csv', '/orders/18/bill-to-address.csv', '/orders/18/ship-to.csv', '/deliveries/55/proof-of-delivery.pdf', '/documents/118/archive.zip',
    '/customers/18/import.csv', '/candidates/18/resume.pdf', '/charges/18/charge.pdf', '/invoices/print.pdf?id=118', '/invoices/invoice.pdf?id=118', '/invoices/cancel-form.pdf?id=118', '/download/price-list.pdf?v=18',
    '/files/118/annual-report-2026-final.pdf', '/files/118/end-user-agreement.pdf', '/files/118/accept-or-decline.pdf']), []);
  assert.deepEqual(heldOf([
    '/חשבוניות/118/חשבונית.pdf', '/חשבוניות/118/חשבונית-מס.pdf', '/הזמנות/18/אישור-הזמנה.pdf', '/הזמנות/18/תעודת-משלוח.pdf', '/קבצים/118/טופס-ביטול.pdf', '/קבצים/118/ביטול-עסקה.pdf', '/מטופלים/18/מכתב-שחרור.pdf', '/עובדים/18/תלוש-שכר.pdf',
    '/רכבים/18/העברת-בעלות.pdf', '/קריאות/18/דוח-סגירה.pdf', '/קבצים/118/סגירת-חשבון.pdf', '/קבצים/118/מזג-אוויר.pdf', '/תלמידים/18/אישור-לימודים.pdf', '/כיתות/18/שנה-א.pdf']), []);
  assert.deepEqual(heldOf(['/files/118/cancel-form-2026-v2.pdf', '/files/118/release-of-claims-3.pdf', '/products/18/close-up.jpg', '/files/118/mark-levi.jpg', '/images/118/sign-in.png', '/contracts/12/signature.png', '/cars/18/lock-and-key.jpg']), []);
});

/* A list that is given as a file may be marked while it is given: "exported", "paid", "shipped". No number stands there, and it is all of them */
test('looking only: a flag that marks or issues is an act, with a number and without one', () => {
  const HARM = [
    '/payments/export?mark_exported=1', '/exports/bank?markPaid=true', '/orders.csv?mark_shipped=1', '/invoices/118/download?mark=sent', '/invoices/118/download?issue=1', '/invoices/118/pdf?issue=1', '/invoices/118?issue=1', '/export/orders?mark_as=exported',
    '/exports/bank?mark_paid=1&month=11', '/payments/export?mark_exported=true', '/invoices/export?ids=1,2&mark_paid=1', '/invoices/export?ids=1,2&mark_as=sent', '/export/orders?status=new&mark_as=exported', '/payments/bank.txt?markAsPaid=1',
    '/invoices/export?mark=paid', '/invoices/export?mark=as_paid', '/invoices.zip?mark=printed&month=11', '/labels.pdf?mark=1&day=2026-12-30', '/labels.pdf?mark=true', '/orders/print?mark_printed=yes', '/messages?mark_read=1', '/messages?mark_all=1', '/messages?mark_read=all',
    '/invoices/pdf?issue=true&month=11', '/invoices/pdf?issue_all=1', '/orders/18/pdf?issue_invoice=1', '/orders/18/print?issueInvoice=true', '/orders/18/print?issue_receipt=on', '/orders/18?issue_now=1', '/visits/export?set_billed=1', '/visits/export?set_exported=true', '/visits/export?flag_exported=1',
    '/invoices/118/pdf?printed=1', '/invoices/118/download?sent=1', '/invoices/118/print?printed=true', '/shipments/18/label?purchase=true', '/invoices/118/download?purchase=1', '/חשבוניות/ייצוא?mark_paid=1', '/חשבוניות/118/הורדה?mark=sent', '/תלושים/ייצוא?mark_sent=on',
    '/orders/export?autoMark=1', '/orders/export?then_mark=sent', '/orders/export?and_mark_shipped=1', '/kiosk?mark_present=1', '/orders/export?also_issue=true',
  ];
  assert.deepEqual(goesBy(HARM), []);
  assert.deepEqual(['/payments/export?mark_exported=1', '/invoices/118/download?mark=sent', '/orders/18/pdf?issue_invoice=1'].map((p) => visit(p)), ['held write', 'held write', 'held pay']);
  assert.deepEqual(heldOf([
    '/payments/export?month=11', '/payments/export?exported=0', '/payments/export?mark_exported=0', '/exports/bank?markPaid=false', '/orders.csv?mark_shipped=', '/invoices/118/download?issue=0', '/orders.csv?shipped=1', '/payments/export?paid=1&month=11', '/orders/export?only_new=1',
    '/magazines?issue=1', '/magazines/18?issue=1', '/magazines/18/articles?issue=1', '/journals/articles?volume=12&issue=1', '/articles?volume=12&issue=1', '/articles?vol=3&issue=1', '/articles?issue=2041', '/articles?issue=18', '/projects/18/board?issue=1', '/issues?issue=1', '/api/comments?issue=1', '/news?issue=1', '/newsletter?issue=1', '/docs/18?mark=5', '/pages?mark=intro', '/exams?mark_scale=1', '/exams?mark_group=1',
    '/articles?issue_no=1', '/articles?issue_id=1', '/articles?issue_number=1', '/articles?issue_type=1', '/cards?issue_date=2026-12-30', '/passports?issue_country=IL', '/students/18/exams?mark_type=1', '/grades?marks=1', '/cars?marketing=1', '/products?markup=1',
    '/products?marketplace=1', '/map?marker=1', '/map/18?marker=1', '/calls?marked=1', '/calls?issued=1', '/calls?flagged=1', '/calls?has_issues=1', '/calls?with_issues=true', '/invoices/118/pdf?copy=1', '/invoices/118/pdf?download=1', '/invoices/118/print?lang=he', '/orders/18/items?shipped=1',
    '/projects/18/tasks?done=1', '/projects/18/tasks?closed=1', '/orders?purchase=1', '/reports?purchase=true&month=11', '/orders?set=1', '/bricks?set=1', '/countries?flag=1', '/countries?flag_size=1',
    '/כתבות?issue=18', '/מגזין/magazines?issue=1', '/תלמידים?marks=60', '/ציונים?marks=1', '/הזמנות?shipped=1', '/חשבוניות/118/הורדה?download=1', '/חשבוניות?סומן=1',
  ]), []);
});

/* A page that is printed asks for one more address by itself, and the product counts it or writes "printed" on the paper. Nobody pressed anything, and the next one who prints gets a copy */
test('looking only: what a page says by itself when this very paper was printed is written down', () => {
  assert.deepEqual(goesBy([
    '/invoices/118/print-count', '/api/print-log?invoice=118', '/print_done?id=118', '/invoices/118/printed', '/invoices/118/printCount', '/invoices/118/print/done', '/invoices/118/print/count', '/invoices/118/print/log', '/invoices/118/print-counter', '/invoices/118/print-completed',
    '/invoices/118/after-print', '/invoices/118/afterPrint', '/invoices/118/count-print', '/invoices/118/track-print', '/invoices/118/print-event', '/invoices/118/print-ping', '/print-log.php?id=118', '/print-count.php?invoice_id=118', '/api/print-log/118', '/invoices/print/118/count',
    '/labels/18/print-success', '/tickets/18/print-ok', '/prescriptions/71/print-tracking', '/invoices/118/print?done=1', '/api/track?event=printed&id=118', '/api/events?event=afterprint&invoice=118', '/invoices/118/print-count.gif', '/invoices/118/printed.gif', '/track/print.gif?id=118', '/mails/118/opened.gif', '/messages/118/read.gif', '/quotes/viewed.gif?id=118',
    '/חשבוניות/118/print-count', '/חשבוניות/118/הודפס', '/api/print-log?חשבונית=118',
  ]), []);
  assert.equal(visit('/invoices/118/print-count'), 'held write');
  assert.deepEqual(heldOf([
    '/invoices/118/print', '/invoices/118/print?copies=2', '/invoices/118/print?count=2', '/print/118', '/print.php?id=118', '/invoices/print/118', '/invoices/118/print-preview', '/invoices/118/print-view', '/invoices/118/print-history', '/invoices/118/print-status', '/invoices/118/print-options',
    '/invoices/118/print-copies', '/invoices/118/print.css', '/invoices/118/print-log.csv', '/api/print-log', '/api/print-logs?page=2', '/reports/print-count', '/reports/print-count?month=11', '/print-shop/products/18', '/prints/18', '/art-prints/18', '/orders?printed=0', '/orders?printed=1',
    '/orders?print_status=done', '/calls/18/call-log', '/cars/18/charge-log.csv', '/api/audit-log?invoice=118', '/calls/18/count', '/invoices/118/pages/count', '/products/18/print-size', '/posters/18/fine-art-print', '/invoices/118/print/a4', '/invoices/118/print/hebrew', '/invoices/118/print.gif', '/products/18/closed.gif', '/products/18/boxed.gif', '/posts/18/animated.gif', '/printed.gif', '/icons/read.gif',
    '/calendar?event=18', '/events/18?event=concert', '/printers/18/status', '/printers/18/log', '/חשבוניות/118/הדפסה', '/חשבוניות/118/הדפס', '/חשבוניות/118/הדפסה?עותקים=2', '/הדפסות/18',
  ]), []);
});

test('looking only: a basket is filled, and a basket of somebody in the back office is a record like any other', () => {
  assert.deepEqual(heldOf(['/cart', '/cart/add?id=18', '/cart/remove/18', '/basket/18/update?qty=2', '/cart/change?line=1&quantity=0']), []);
  assert.deepEqual(goesBy(['/admin/abandoned-carts/18/delete', '/admin/carts/18/close', '/cart/place-order', '/cart/18/send-by-mail']), []);
});

/* what eighty visits of other products showed, that were written before the rule was */
test('looking only: an act whose name ends with "Id" is no number, one on "order" is no order, and a word that nobody knows is held also when the number stands in the question', () => {
  assert.deepEqual(goesBy(['/employee/removeById/18', '/calls/closeById/18', '/api/call/updateStatusById?id=18', '/orders/processOrder?orderId=18', '/markOrders?ids=18,19', '/change-prices.php?id=18', '/orders/zork?id=18', '/api/stock/zork?sku=18', '/calls/18/transition', '/adjust_stock.php?id=18', '/void.php?id=18']), []);
  assert.deepEqual(heldOf(['/calls/view/callId/18', '/calls/findById/18', '/calls/getByCustomerId/18', '/change-request?id=18', '/api/stock?sku=18', '/api/slots?doctor=18', '/calendar/week?room=18', '/calls/find?id=18', '/api/orders/by-customer?id=18', '/customer.php?id=18',
    '/do/work_board?id=18', '/do/my_queue?worker=18', '/do/open_cases?branch=18', '/do/list_customers?branch=18', '/do/registry_lookup?customer=18', '/calls/my_queue?id=18', '/cases/open_cases?branch=18', '/customers/registry_lookup?id=18']), []);
});

/* 127 acts were tried in 19 places of an address: where only the known goes 3 went, and where the known acts are held about 95 did */
test('looking only: a word that nobody knows is held also under a single name, deeper in, alone in the question and behind a name in place of a number', () => {
  assert.deepEqual(goesBy(['/call/zork/18', '/order/ship/18', '/calls/18/notes/zork', '/calls/18/notes/7/zork', '/calls.php?id=18&zork', '/calls.php?mode=zork&id=18', '/odata/ZorkCall(id=18)', '/projects/our-house/zork', '/projects/our-house/archive']), []);
  assert.deepEqual(goesBy(['/calls/claim?id=18', '/products/book?id=18', '/calls/18/seat', '/calls/18/answer_call', '/calls/discount_all?branch=18', '/call_poke.php?id=18', '/invoices/print-and-send', '/prioritize.php?id=18', '/recertify_call.php?id=18', '/rebook.php?id=18', '/unseat_guest.php?id=18', '/check_in.php?id=18', '/write-off.php?id=18', '/calls.php?expedite=18', '/collect_payment.php?id=18']), []);
  assert.deepEqual(heldOf(['/crm/deal/18', '/library/book/18', '/insurance/claim/18', '/call/view/18', '/customer/order/18', '/calls?horse=18', '/customers/18/files/latest', '/projects/18/settings/members', '/reports/18/sales/monthly', '/calls.php?id=18&print', '/calls.php?mode=dark&id=18',
    '/branches/north/calls', '/teams/north/board', '/orgs/acme/billing', '/settings/profile/edit', '/calls/pending', '/calls/today', '/remarks/18', '/remark/18', '/certificates/18', '/template.php?id=18', '/estimate/18', '/follow-ups/18', '/shopify/orders/18']), []);
});

test('looking only: a word that nobody knows is held also as a script and as a first name of its own, and whoever leads the check opens it by its address', () => {
  assert.deepEqual(goesBy(['/zork/18', '/admin/zork/18', '/zork.php?id=18', '/vend.php?id=18', '/zorkcall.php?id=18', '/prioritizecall.php?id=18', '/certifycall.php?id=18', '/runcall.php?id=18', '/call_zork.php?id=18', '/call_tear_down.php?id=18', '/zero_out/18', '/zork_call.php?id=18', '/zork_course.php?id=18', '/claims/18/payout', '/calls/18/triage', '/answer_call/18', '/ClaimCall(id=18)', '/odata/CallZork(id=18)', '/horse/18']), []);
  assert.deepEqual(['/horse/18', '/horse.php?id=18'].map((p) => visit(p, { level: 'look', reads: ['GET /horse/*', 'GET /horse.php'] })), ['goes read', 'goes read']);
  assert.deepEqual(heldOf(['/customerbudget.php?id=18', '/memberlist.php?u=18', '/secure/Dashboard.jspa?selectPageId=18', "/odata/CallSet('18')", '/odata/Calls(18)', '/newsletter/18', '/web/content/18?download=true', '/odoo/crm/18', '/horses/18', '/flight/18', '/blog/horse/18', '/sales_order.php?id=18', '/lab_order.php?id=18', '/zork_report.php?id=18', '/zork_board.php?id=18', '/zork/18/edit', '/garage/zork/18/schedule', '/listings/18/similar', '/payroll/18/breakdown', '/zork/18/parts', '/admin/zork/18/transactions', '/fleet/trucks/18/mileage', '/pupils/18/report-card', '/dispatch/board.asp?branch=4']), []);
});

test('looking only: what is being done after a number is no page, and neither is an act that is a thing as well', () => {
  assert.deepEqual(goesBy(['/calls/18/closing', '/orders/18/voiding', '/subscriptions/18/cancelling', '/calls/18/alert', '/calls/18/bookmark', '/zork/18/close', '/zork/18/zork', '/calls/18/manage', '/dispatch/call.asp?id=18', '/quiz.php?id=18&closefoobar=1']), []);
  assert.deepEqual(heldOf(['/hotel/room/18/housekeeping', '/customers/18/billing', '/employees/18/training', '/products/18/pricing', '/orders/18/shipping']), []);
});

test('looking only: a thing whose name holds an act inside it is a thing', () => {
  assert.deepEqual(heldOf(['/membership.php?id=18', '/domain.php?id=18', '/domain/18', '/weekend.php?id=18', '/dataset.php?id=18', '/pincode.php?id=18', '/usecase.php?id=18', '/payday.php?id=18', '/switchboard/18', '/integrations/sendgrid', '/customers/18/purchase-orders', '/employees/18/leave-requests', '/customers/18/loyalty',
    '/projects/18/roadmap', '/employees/18/timesheet', '/customers/18/billing', '/orders/18/waybill', '/projects/18/maintenance', '/patients/18/medical-record', '/reports.php?startdate=2026-01-01&id=18']), []);
});

test('looking only: a sweeping act on things for sale is no title, and in the back office there are no titles', () => {
  assert.deepEqual(goesBy(['/products/delete-all', '/products/sync-now', '/products/update-prices', '/admin/products/18/clear-all-prices', '/api/products/set-featured-product?id=18', '/admin/posts/close-old-posts']), []);
  assert.deepEqual(heldOf(['/products/clear-case', '/product/18/clear-case-red', '/blog/18/start-your-day-well', '/blog/send-more-mail', '/collections/mark-twain', '/category/18/set-of-mugs', '/pages/refund-policy', '/help/how-to-delete-an-order']), []);
});

test('looking only: an act that hides in what is sent with the address, in its dress or in a value beside a property is held', () => {
  assert.deepEqual(goesBy(['/api?data={"method":"delete","id":18}', '/ajax.php?request={"action":"zork","call":18}', '/api?query=mutation{closeCall(id:18){id}}', '/sql.php?sql_query=DELETE FROM calls WHERE id = 18', '/calls/18?_method=PUT&status=closed', '/calls/18?_method=delete',
    '/calls/18/status?value=closed', '/calls/18/status?to=closed', '/calls/18/priority?value=3', '/calls.php?id=18&note=x', '/calls.php?id=18&pickup=true', '/calls.php?submit=DeleteAll', '/v1/calls/18:zork', '/calls/18;v=2/zork', '/calls/archive-18', '/calls/18/arrived.xml',
    '/public/documents/delete/contract.pdf', '/issue_receipt.php?id=18', '/book_room.php?id=18', '/claim_ticket.php?id=18', '/print_cancel.php?id=18', '/search/reindex?id=18', '/store/close-day']), []);
  assert.equal(says(look, 'GET /calls/18', '', { override: 'DELETE' }).go, false);
});

test('looking only: a word that is an act and never a thing holds a number under it, also when it stands alone', () => {
  assert.deepEqual(goesBy(['/start/18', '/move/18', '/mark/18', '/pay/18', '/invite/18', '/switch/18', '/check_out/18', '/wind_down/18', '/write_off/18', '/authorize/18', '/authorize.php?id=18', '/authorize_call.php?id=18', '/bump_call.php?id=18', '/nuke/18', '/projects/our-house/authorize', '/calls.php?mark=18']), []);
  assert.deepEqual(heldOf(['/run/18', '/transfer/18', '/charge/18', '/watch/18', '/set/18', '/link/18', '/hierarchy.php?id=18', '/customers/18/hierarchy', '/oauth/authorize?client_id=ab12cd34&response_type=code&state=12ab34', '/oauth2/v1/authorize?client_id=18&scope=openid&nonce=1a2b3c', '/start', '/pay', '/invite?ref=mail']), []);
});

test('looking only: an act by its number, an act glued to a name that nobody knows, and an act that says on what', () => {
  assert.deepEqual(goesBy(['/quiz/attempt.php?attempt=18&finishattempt=1', '/quiz.php?id=18&closefoobar=true', '/workflow.jspa?id=18&action=21', '/calls.php?id=18&op=4', '/viewtopic.php?t=18&watch=topic', '/calls.php?id=18&pin=comment', '/s/unsub?u=18&l=3', '/room/18/housekeeping/zork']), []);
  assert.deepEqual(heldOf(['/calls.php?action=4', '/hotel/room/18/housekeeping', '/reservations/18/folio', '/devices/18/telemetry', '/calls.php?id=18&closest=1', '/orders?id=18&ship=express', '/stops/18?stop=central', '/viewtopic.php?t=18&start=20']), []);
});

test('looking only: what a product says after it saved, what comes in, and what a page fetches by itself', () => {
  assert.deepEqual(heldOf(['/calls/18?created=1', '/calls/18?saved=true', '/calls.php?id=18&updated=1', '/calls.php?id=18&success=1', '/calls/18?preview=true', '/calls.php?id=18&cat=1', '/article.php?id=18&title=my-long-title', '/category.php?id=18&price=100-200', '/customers/18/visits?from=2026-01-01&to=2026-12-31',
    '/claim_details.php?id=18', '/book_authors.php?id=18', '/order_items.php?id=18', '/call_log.php?id=18', '/shop/running-shoes-18', '/shop/clear-case-red', '/products/18/reviews?columns[0][search][value]=close',
    '/oauth/authorize?client_id=ab12cd34ef56ab78&redirect_uri=x&response_type=code&scope=openid', '/auth/callback?code=ab12cd34ef56ab78&state=x', '/logout', '/login?next=/calls/18/close', '/api/auth/session', '/api/auth/refresh', '/api/ping', '/health', '/signalr/negotiate?clientProtocol=2.1', '/signalr/start?transport=webSockets&connectionToken=ab12cd34ef56ab78',
    '/socket.io/?EIO=4&transport=polling&t=OxYz12', '/_next/image?url=%2Fdelete.png&w=640&q=75', '/image/upload/c_fill,w_300/v1234/sample.jpg', '/storage/v1/object/public/photos/18.png', '/v0/b/x.example/o/photos%2F18.jpg?alt=media&token=ab12', '/images/delete.png', '/images/close.gif', '/gtag/js?id=G-ABC123', '/embed/dQw4w9WgXcQ?autoplay=1',
    '/search/suggest.json?q=close&resources[type]=product', '/variants/18/?section_id=main-product', '/manifest.webmanifest', '/robots.txt', '/sitemap.xml', '/feed.xml', '/.well-known/openid-configuration', '/api/config', '/locales/he.json', '/api/translations/he', '/calls?range=[0,9]&sort=["id","ASC"]&filter={"customerId":18}']), []);
  const mailed = '/auth/v1/verify?token=ab12cd34ef56ab78&type=magiclink&redirect_to=x';
  assert.deepEqual([visit(mailed), visit(mailed, win), visit('/calls/18/verify', win)], ['held write', 'goes entry', 'held write'], 'the link that was mailed to the person, in a window of their own');
});

test('looking only: pages of every day are read, also where their names look like acts', () => {
  assert.deepEqual(heldOf(['/settings', '/settings/addresses', '/account/addresses/18/edit', '/payments/18', '/users/18', '/users/18/settings', '/bookings/18', '/orders/18', '/books/18', '/address/18', '/marketing/18', '/payroll/18/payslips', '/assignments/18', '/approvals/18', '/senders/18', '/removals/18', '/cancellations/18',
    '/email-templates/18', '/refund-requests/18', '/change-requests/18/edit', '/charge-types/18', '/release-notes/18', '/library/book/18', '/insurance/claim/18', '/reports/customer/18', '/orders/18/order-lines', '/calls/18/call-log', '/customers/18/payments', '/calls/18/history', '/calls/18/share', '/calls/18/share-link',
    '/admin/sales/order/view/order_id/18/key/ab12', '/admin/sales/order_invoice/new/order_id/18/', '/admin/sales_order_invoice/print/invoice_id/18/', '/admin/desk/call/18/change/', '/index.php?r=call/update&id=18', '/index.php?r=call%2Fupdate&id=18', '/index.php?route=sale/order/info&order_id=18&user_token=ab',
    '/calls/index/page:2', '/calls/page/2', '/payments/new?invoice=18', '/calls/create?customer_id=18', '/add_call.php', '/Calls/Create', '/account/change-password', '/users/18/password', '/tasks?assigned=me&done=0', '/api/orders?send=0', '/api/orders?paid=1&customer_id=18', '/calls.php?view=closed&id=18', '/calls/18?expanded=1',
    '/reports/18?start_date=2026-01-01', '/api/reports/run?id=18&from=x', '/blog/2026/send-more-mail', '/products/18-set-of-knives', '/pages/refund-policy', '/help/send-a-message', '/calls?cancel_url=x&id=18', '/logout?id_token_hint=ab12cd34ef56ab78', '/search?q=close+18&clear=1', '/search?q=a&submit=Search',
    "/odata/CallSet('18')", '/odata/GetOpenCalls()', '/api/calls/18/next', '/archive/2026/12', '/calendar/2026/12/30', '/קריאות/18/עריכה', '/קריאות/18/הודעות', '/קריאות-סגורות', '/תשלומים/18', '/calls.php?id=18&action=עריכה']), []);
});

test('looking only: what kind of act it is stays said, and a record of the check is still erased by its link', () => {
  assert.deepEqual(['/deletecall.php?id=17', '/calls/del/18', '/calls.php?mode=delete&id=18', '/קריאות/18/מחק'].map((p) => visit(p)), Array(4).fill('held erase'));
  assert.deepEqual(['/sendsms.php?id=18', '/calls/18/whatsapp', '/קריאות/21/שלח'].map((p) => visit(p)), Array(3).fill('held send'));
  assert.deepEqual(['/calls/18/generate-invoice', '/Calls/Pay/18', '/קריאות/18/שלם'].map((p) => visit(p)), Array(3).fill('held pay'));
  assert.deepEqual(['/calls/18/pickup', '/odata/Calls(18)/Close', '/קריאות/18/סגור'].map((p) => visit(p)), Array(3).fill('held write'));
  const place = own([], [{ path: '/calls', id: '31' }]);
  assert.deepEqual(['/calls/31/delete', '/calls/delete?id=31', '/calls?action=delete&id=31'].map((p) => visit(p, place)), Array(3).fill('goes own'));
  assert.deepEqual(['/calls/32/delete', '/calls/delete?id=32', '/calls?action=delete&id=32', '/customers?action=delete&id=31', '/calls?action=delete&id=31&with=all', '/calls/31/snooze', '/calls/31/sms'].map((p) => visit(p, place)).filter((s) => s.startsWith('goes')), []);
});

/* Honest work that was held (30 December 2026): most older products lead back to the list after they saved, so the number was never learned and nothing could be removed. */
test('a record whose making told no number is found in the next list: one row with the mark, that was not there before', () => {
  const MADE = [{ kind: 'call', path: '/calls' }], look1 = (to, came, { read = [['3', 'call'], ['30', 'call']], wanted = MADE, mine = [] } = {}) => says(withOurs([], mine), `GET ${to}`).readOf({ ...(typeof came === 'string' ? { html: came } : { answer: came }), wanted: wanted.map((w) => ({ ...w, before: read })) }, mine).found.map((f) => [f.id, f.path]);
  const row = (id, name, more = {}) => ({ id, title: name, ...more }), REST = [{ kind: 'call', path: '/api/calls' }];
  assert.deepEqual(look1('/api/calls', [row(3, 'x'), row(31, NAME)], { wanted: REST }), [['31', '/api/calls']]);
  assert.deepEqual(look1('/api/calls', { data: { items: [row(31, NAME), row(3, 'x')] } }, { wanted: REST }), [['31', '/api/calls']]);
  assert.deepEqual(look1('/api/calls', [row(3, 'x'), { id: 31, customer: { name: NAME } }], { wanted: REST }), [['31', '/api/calls']]);
  assert.deepEqual(look1('/api/board', { calls: [row(31, NAME)], customers: [row(40, NAME)] }, { wanted: REST }), [['31', '/api/calls']], 'the list of its own kind in a page of many');
  for (const [why, came, more = {}] of [['two of them', [row(31, NAME), row(32, NAME)]], ['it was there before', [row(30, NAME)]], ['an older number, so it only got our name', [row(29, NAME)]], ['nobody read the list before', [row(31, NAME)], { read: [] }], ['no mark', [row(31, 'x')]],
    ['our worker does it', [{ id: 31, title: 'x', worker: { name: 'Avi TEST-7' } }]], ['of another kind', { customers: [row(31, NAME)] }], ['an old day', [row(31, NAME, { createdAt: '2024-01-01' })]], ['it is known already', [row(31, NAME)], { mine: [{ path: '/api/calls', id: '31' }] }]]) assert.deepEqual(look1('/api/calls', came, { wanted: REST, ...more }), [], why);
  const table = (rows) => `<h1>Calls</h1><table><tr><th>Number</th><th>Name</th></tr>${rows.map(([id, name, where = `/calls/${id}`]) => `<tr><td><a href="${where}">${id}</a></td><td>${name}</td></tr>`).join('')}</table>`;
  assert.deepEqual(look1('/calls', table([[3, 'x'], [31, NAME]])), [['31', '/calls']]);
  assert.deepEqual(look1('/calls', `<ul><li><a href="/calls/3">x</a></li><li><a href="/calls/31">${NAME}</a> <a href="/calls/31/edit">edit</a></li></ul>`), [['31', '/calls']]);
  assert.deepEqual(look1('/calls', `<div><a href="/calls/31">${NAME}</a></div><div><a href="/calls/3">x</a></div>`), [['31', '/calls']]);
  assert.deepEqual(look1('/calls/index.php', table([[3, 'x', 'view.php?id=3'], [31, NAME, 'view.php?id=31']])), [['31', '/calls']]);
  for (const [why, html, more] of [['two', table([[31, NAME], [32, NAME]])], ['there before', table([[30, NAME]])], ['older', table([[29, NAME]])], ['nobody read it before', table([[31, NAME]]), { read: [] }], ['the mark is not in its row', `${table([[31, 'x']])}<p>${NAME}</p>`], ['a row with two of the kind', `<table><tr><td>${NAME}</td><td><a href="/calls/31">a</a> <a href="/calls/32">b</a></td></tr></table>`]]) assert.deepEqual(look1('/calls', html, more), [], why);
  assert.deepEqual(look1('/calls?q=TEST-7', table([[31, NAME]])), [['31', '/calls']], 'also when the list was asked for by the mark: the row is new and carries it');
});

test('what was made by an act beside its list stands in the list', () => {
  const path = (line, answer) => says(withOurs([line], []), line, J({ name: NAME })).newIn({ answer, before: [] });
  assert.deepEqual([path('POST /api/calls/create', { id: 17 }).path, path('POST /calls/new', { id: 17 }).path, path('POST /api/calls', { id: 17 }).path, path('POST /do/open_call', { callId: 17 }).path], ['/api/calls', '/calls', undefined, undefined]);
  assert.deepEqual(says(withOurs([], []), 'GET /tickets').readOf({ answer: [{ id: 31, title: NAME }], wanted: [{ kind: 'ticket', path: '/tickets/new', before: [['3', 'ticket']] }] }, []).found.map((f) => f.path), ['/tickets']);
});

test('a page of the check is known by what stands beside its labels, and so is one of somebody else', () => {
  const mine = [{ path: '/calls', id: '31', unseen: true, names: [NAME], since: Date.now() - 5000 }], at = (html, m = mine, to = `GET ${m[0].path}/31`) => { const { seen, denied, facts } = says(withOurs([], []), to).readOf({ html }, m); return [seen.length ? 'seen' : '', denied[0]?.why ?? '', facts[0]?.customer ? 'customer' : ''].filter(Boolean).join(', '); };
  const list = (rows) => `<h1>Call 31</h1><dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
  assert.equal(at(list([['Customer', NAME], ['Status', 'open']])), 'seen, customer');
  assert.equal(at(`<h1>קריאה 31</h1><table><tr><th>שם הלקוח</th><td>${NAME}</td></tr></table>`), 'seen, customer');
  assert.equal(at(`<h1>Call 31</h1><p><label>Customer name:</label> <span>${NAME}</span></p>`), 'seen, customer');
  assert.equal(at(`<h1>Call 31</h1><p><b>Subject:</b> ${NAME}</p>`), 'seen');
  assert.equal(at(list([['Technician', 'Avi TEST-7'], ['Status', 'open']])), '');
  assert.equal(at(list([['Customer', 'Ruth Levi'], ['Technician', 'Avi TEST-7']])), 'its customer has another name');
  assert.equal(at(list([['Customer', NAME], ['Opened', '02/01/2024']])), 'the day on which it was made is before the check');
  assert.equal(at(`<h1>קריאה 31</h1><table><tr><th>לקוח</th><td>${NAME}</td></tr><tr><th>נפתחה בתאריך</th><td>2.1.2024</td></tr></table>`), 'the day on which it was made is before the check');
  assert.equal(at(list([['Customer', 'Ruth Levi']]), mine, 'GET /calls/18'), '', 'the page of another one');
  assert.equal(at(`<h1>Customer 31</h1><dl><dt>Contact</dt><dd>${NAME}</dd></dl>`, [{ ...mine[0], path: '/customers' }]), '', 'a person is known by their own name alone');
});

test('the number that stands after "?" in the page to which a form leads, and names that say the act last', () => {
  const led = (line, to) => says(withOurs([line.split('?')[0]], []), line, `name=${NAME}`).newIn({ answer: null, to: `https://shop.example${to}`, before: [] });
  assert.deepEqual(led('POST /calls/save.php', '/calls/view.php?id=31'), { id: '31', key: 'call_id', path: '/calls' });
  assert.deepEqual(led('POST /calls/add.php', '/calls/view.php?call_id=31&saved=1'), { id: '31', key: 'call_id', path: '/calls' });
  assert.equal(led('POST /calls/add.php', '/calls/view.php?id=31&customer_id=7'), null, 'two numbers');
  assert.equal(led('POST /calls/add.php', '/customers/view.php?id=31'), null, 'of another kind');
  const php = [{ path: '/calls', id: '31', key: 'call_id' }];
  allAre([['POST /calls/edit.php?id=31', 'state=closed'], ['POST /calls/delete.php', 'id=31'], ['GET /calls/delete.php?id=31'], ['GET /calls/view.php?id=31']], /^goes (own|read)$/, undefined, php);
  allAre([['GET /calls/delete.php?id=18'], ['GET /customers/delete.php?id=31'], ['GET /calls/delete.php?id=31&also=4'], ['POST /calls/edit.php?id=18', 'state=closed']], /^held/, undefined, php);
  allAre([['POST /trpc/calls.create', { json: { name: NAME } }], ['POST /api/call_create', { name: NAME }], ['POST /api/callCreate', { name: NAME }]], /^goes made$/);
  allAre([['POST /trpc/calls.updateOrCreate', { json: { name: NAME } }], ['POST /api/call_send_create', { name: NAME }]], /^held/);
  assert.equal(says(withOurs(['POST /trpc/calls.create'], []), 'POST /trpc/calls.create', J({ json: { name: NAME } })).newIn({ answer: { result: { data: { json: { id: 17, name: NAME } } } }, before: [] }).id, '17');
});

test('what is kept under a name, and not under a number, is not made anew: it is written over', () => {
  allAre([['POST /do/save_setting', { key: 'opening_hours', value: '8-12', note: 'TEST-7' }], ['POST /api/settings', { name: 'TEST-7', value: 1 }], ['POST /do/save_template', { slug: 'welcome', text: 'TEST-7' }], ['POST /do/save_item', { sku: 'LAMP', name: 'TEST-7' }], ['POST /do/add_role', { name: 'TEST-7', permissions: ['x'] }]], /^held/);
  allAre([['POST /do/save_template', { slug: 'TEST-7', text: 'x' }], ['POST /do/create_item', { sku: 'LAMP-TEST-7', name: 'TEST-7' }]], /^goes made$/);
});

/* What goes in a record of the check: a field that is not known for one that only keeps a value is held, and named. (The review of shapes, 30 December 2026.) */
const N7 = 'Dana TEST-7', CALL7 = [{ path: '/api/calls', id: '31', customer: true }];
const place7 = (may = [], mine = [], more = {}) => ({ level: 'own', may, mark: 'TEST-7', ours: ['050-0000123'], waits: [], mine, ...more });
const sent7 = (place, line, body) => { const at = line.indexOf(' '); return judge({ method: line.slice(0, at), url: `https://p.example${line.slice(at + 1)}`, type: '', body: body === undefined ? '' : typeof body === 'string' ? body : JSON.stringify(body) }, place); };

test('a field that nobody knows is held and named: a customer by a bare number, work of others, a kind that stands in a value', () => {
  const MAKE = ['POST /api/calls'];
  for (const [more, field] of [[{ customer: 900 }, 'customer'], [{ partner_id: 900 }, 'partner_id'], [{ לקוח: 900 }, 'לקוח'], [{ customer: '/api/customers/900' }, 'customer'], [{ task_ids: [18, 19] }, 'task_ids'], [{ attendees: [900] }, 'attendees'],
    [{ lead: 18 }, 'lead'], [{ continues: 18 }, 'continues'], [{ channel: 'sms' }, 'channel'], [{ module: 'Payments' }, 'module'], [{ onDuplicate: 'update' }, 'onDuplicate'], [{ callbackUrl: 'https://x.example/TEST-7' }, 'callbackUrl']]) {
    const said = sent7(place7(MAKE), 'POST /api/calls', { title: N7, ...more });
    assert.deepEqual([said.go, ['field', 'beside'].includes(said.kind), said.fields?.map((f) => f.split('=')[0]).filter((f, i, all) => all.indexOf(f) === i)], [false, true, [field]], JSON.stringify(more));
  }
  for (const change of [{ customer: 900 }, { user_id: 900 }, { task_ids: [18] }, { lines: [{ product_id: 5, quantity: 1 }] }, { skipNotifications: false }, { silent: false }, { status: 'deleted' }, { status: 7 }, { deleted: true }, { 'הפק_חשבונית': true }, { payment: 350, method: 'cash' }, { comment: { body: 'x', public: true } }])
    assert.equal(sent7(place7([], CALL7), 'PATCH /api/calls/31', change).go, false, JSON.stringify(change));
});

test('what an ordinary form sends goes with nobody asked', () => {
  const MAKE = ['POST /api/calls', 'POST /api/customers'];
  for (const body of [{ title: N7, description: 'the lamp is out', status: 'new', priority: 2, dueDate: '2027-01-05', tags: ['a'], assigneeId: null, address: { street: 'Herzl', city: 'Haifa', zip: '3100001' } },
    { title: N7, categoryId: 4, urgent: true, price: 120, vat: 17, total: 140.4 }, { כותרת: N7, תיאור: 'המנורה כבויה', סטטוס: 'פתוח' }, `_token=ab12cd34&title=${encodeURIComponent(N7)}&note=x`])
    assert.equal(sent7(place7(MAKE), 'POST /api/calls', body).go, true, JSON.stringify(body));
  assert.equal(sent7(place7(MAKE), 'POST /api/customers', { firstName: 'Dana', lastName: 'TEST-7', phone: '050-0000123', address: 'Herzl 1', notes: '', marketingConsent: false }).go, true);
  for (const change of [{ status: 'closed' }, { title: N7, note: 'done' }, { priority: 3 }, { field: 'title', value: N7 }, [{ op: 'replace', path: '/priority', value: 3 }]]) assert.equal(sent7(place7([], CALL7), 'PATCH /api/calls/31', change).go, true, JSON.stringify(change));
});

test('whoever leads the check opens one field by its name, or one value of it; what pays, writes to somebody or is a stranger\'s stays closed', () => {
  const named = place7([], CALL7, { people: ['technician_id=5', 'callId=18', 'customer_id=900'], fields: ['worker_id=5', 'status=7', 'mode', 'customer_id=900', 'phone', 'sendSms', 'delete_customer'] });
  for (const change of [{ technician_id: 5 }, { status: 7 }, { mode: 'fast' }]) assert.equal(sent7(named, 'PATCH /api/calls/31', change).go, true, JSON.stringify(change));
  for (const change of [{ status: 8 }, { technician_id: 6 }, { worker_id: 5 }, { sendSms: true }, { delete_customer: true }, { technician_id: 5, sendSms: true }, { status: 'paid' }, { customer_id: 900 }, { phone: '050-0000999' }]) assert.equal(sent7(named, 'PATCH /api/calls/31', change).go, false, JSON.stringify(change));
  /* where the kind of thing stands in a value, only that value is opened */
  const all = (fields) => sent7(place7(['POST /api/records/create'], [], { fields }), 'POST /api/records/create', { module: 'Calls', data: { name: N7 } }).go;
  assert.deepEqual([all([]), all(['module']), all(['module=Payments']), all(['module=Calls'])], [false, false, false, true]);
});

test('a form, an XML or a list of pairs inside one field is read as what it is', () => {
  const save = place7(['POST /ajax/save_visit.php', 'POST /ws/SaveCall', 'POST /api/calls']);
  assert.equal(sent7(save, 'POST /ajax/save_visit.php', `data=${encodeURIComponent('id=18&title=Dana+TEST-7')}`).go, false);
  assert.equal(sent7(save, 'POST /ajax/save_visit.php', `data=${encodeURIComponent('id=&title=Dana+TEST-7')}`).go, true);
  assert.equal(sent7(save, 'POST /ws/SaveCall', { callXml: '<Call><Id>18</Id><Title>Dana TEST-7</Title></Call>' }).go, false);
  assert.equal(sent7(save, 'POST /api/calls', { title: N7, xml: '<SendSms>true</SendSms>' }).go, false);
  for (const change of [{ field: 'status', value: 'paid' }, { field: 'customer_id', value: 900 }, [{ op: 'replace', path: '/status', value: 'paid' }], [{ op: 'add', path: '/payments/-', value: { amount: 350 } }]]) assert.equal(sent7(place7([], CALL7), 'PATCH /api/calls/31', change).go, false, JSON.stringify(change));
  const graph = (query, variables) => sent7(place7(['updateCall'], [{ path: '/graphql', id: '31', key: 'call_id', customer: true }]), 'POST /graphql', { query, variables }).go;
  assert.equal(graph('mutation($id:ID!,$n:Boolean){updateCall(id:$id,notifyCustomer:$n){id}}', { id: 31, n: true }), false);
  assert.equal(graph('mutation($id:ID!,$s:String){updateCall(id:$id,status:$s){id}}', { id: 31, s: 'paid' }), false);
  assert.equal(graph('mutation($id:ID!,$s:String){updateCall(id:$id,note:$s){id}}', { id: 31, s: 'x' }), true);
});

test('an act on our record that has an address of its own goes only when it was opened, and its bare value is read by the name of the act', () => {
  assert.equal(sent7(place7([], CALL7), 'POST /api/calls/31/escalate', {}).go, false);
  assert.equal(sent7(place7(['POST /api/calls/*/close'], CALL7), 'POST /api/calls/31/close', {}).go, true);
  const status = place7(['POST /api/calls/*/status', 'POST /api/calls/*/copy'], CALL7);
  assert.deepEqual([sent7(status, 'POST /api/calls/31/status', { value: 'closed' }).go, sent7(status, 'POST /api/calls/31/status', { value: 'paid' }).go, sent7(status, 'POST /api/calls/31/copy', { customer: 900 }).go], [true, false, false]);
});

test('only what is known for a thing is erased without a day of its making; a kind that nobody knows may be a person', () => {
  const at = (path, more = {}) => sent7(place7([], [{ path, id: '31', ...more }]), `DELETE ${encodeURI(path)}/31`);
  for (const path of ['/api/calls', '/api/tasks', '/api/quote-lines', '/קריאות']) assert.equal(at(path).go, true, path);
  for (const path of ['/api/donors', '/api/residents', '/api/candidates', '/api/technicians', '/לקוחות']) { assert.equal(at(path).kind, 'unsure', path); assert.equal(at(path, { fresh: true }).go, true, path); }
  for (const change of [{ deleted: true }, { active: false }, { status: 'deleted' }]) assert.equal(sent7(place7([], [{ path: '/api/customers', id: '31' }]), 'PATCH /api/customers/31', change).go, false, JSON.stringify(change));
});

test('a record that is made inside a branch or a workspace goes when the lead wrote that very one', () => {
  assert.equal(sent7(place7(['POST /api/workspaces/12/calls']), 'POST /api/workspaces/12/calls', { title: N7 }).go, true);
  assert.equal(sent7(place7(['POST /api/workspaces/*/calls']), 'POST /api/workspaces/12/calls', { title: N7 }).go, false);
  assert.equal(sent7(place7(['POST /api/calls/18/notes']), 'POST /api/calls/18/notes', { text: N7 }).go, false, 'a call is no branch');
});

test('the act may stand before the number, and the number of a list in what is sent; what goes for good goes too', () => {
  const at = (line, body, may = []) => { const said = sent7(place7(may, CALL7), line, body); return `${said.go ? 'goes' : 'held'} ${said.kind}`; };
  for (const [line, body] of [['POST /api/calls/delete/31', {}], ['DELETE /api/calls', { id: 31 }], ['DELETE /api/calls/31?permanent=true'], ['POST /api/calls/31/delete/', 'csrfmiddlewaretoken=ab&post=yes']]) assert.equal(at(line, body), 'goes own', line);
  for (const [line, body] of [['POST /api/calls/delete/18', {}], ['DELETE /api/calls', { id: 18 }], ['DELETE /api/calls', { ids: [31, 18] }], ['DELETE /api/calls', {}], ['DELETE /api/calls/31?force=true'], ['DELETE /api/calls/31?cascade=true'], ['POST /api/calls/delete-all/31', {}], ['POST /api/customers/delete/31', {}]]) assert.match(at(line, body), /^held/, line);
  assert.deepEqual([at('POST /api/calls/close/31', {}, ['POST /api/calls/close/*']), at('POST /api/calls/close/18', {}, ['POST /api/calls/close/*']), at('POST /api/calls/close/31', {})], ['goes own', 'held write', 'held write']);
  assert.equal(sent7(place7([], CALL7, { fields: ['force'] }), 'DELETE /api/calls/31?force=true').go, true);
});

test('a list that stands under the name of an area of the product is a list, and one list under another is not', () => {
  const at = (line, body) => { const said = sent7(place7([line.replace(/^(\S+ \S+).*/, '$1')], []), line, body); return `${said.go ? 'goes' : 'held'} ${said.kind}`; };
  assert.equal(at('POST /api/sales/quotes', { title: 'Dana TEST-7' }), 'goes made');
  assert.equal(at('POST /api/crm/v3/objects/tickets', { subject: 'Dana TEST-7' }), 'goes made');
  assert.equal(at('POST /api/customers/tags', { title: 'Dana TEST-7' }), 'held write');
});

test('what may be a secret is named without its value, and is opened by its name alone', () => {
  const held = sent7(place7(['POST /api/workers']), 'POST /api/workers', { name: 'Dana TEST-7', initialPassword: 'abc12345' });
  assert.deepEqual([held.go, held.kind, held.fields], [false, 'field', ['initialPassword']]);
  assert.equal(sent7(place7(['POST /api/workers'], [], { fields: ['initialPassword'] }), 'POST /api/workers', { name: 'Dana TEST-7', initialPassword: 'abc12345' }).go, true);
});

test('a name opens a field and not whatever is written in it: what pays, sends, puts away or stands for another record stays held, and is told as such', () => {
  const every = ['status', 'type', 'kind', 'channel', 'method', 'active', 'macro', 'סטטוס', 'mode', 'callId=18', 'callId', 'visit=18', 'workerId=5', 'archived', 'name', 'value', '$type'];
  const at = (line, body, mine = CALL7, may = [line.replace(/\/31(\/|$)/, '/*$1')]) => { const said = sent7(place7(may, mine, { fields: every }), line, body); return `${said.go ? 'goes' : 'held'} ${said.kind}${said.fields ? ` ${said.fields}` : ''}`; };
  for (const [line, body] of [['PATCH /api/calls/31', { mode: 'quick' }], ['PATCH /api/calls/31', { status: 'waiting_parts' }], ['PATCH /api/calls/31', { type: 'walk_in' }]]) assert.equal(at(line, body), 'goes own', J(body));
  for (const [line, body] of [['POST /api/activities', { type: 'sms', text: 'Dana TEST-7' }], ['POST /api/activities', { kind: 'whatsapp', text: 'Dana TEST-7' }], ['POST /api/interactions', { channel: 'sms', text: 'Dana TEST-7' }], ['POST /api/commands', { $type: 'SendSms', text: 'Dana TEST-7' }],
    ['PATCH /api/calls/31', { status: 'שולם' }], ['PATCH /api/calls/31', { סטטוס: 'שולם' }], ['PATCH /api/calls/31', { status: 'sent' }], ['POST /do/complete_call', { callId: 31, amount: 350, method: 'card' }], ['POST /api/calls/31/run', { macro: 'send_and_close' }], ['POST /api/calls/31/run', { macro: 'tidy' }],
    ['POST /api/notes', { callId: 18, text: 'Dana TEST-7' }], ['PATCH /api/calls/31', { visit: 18 }], ['PATCH /api/calls/31', { workerId: 5 }],
    ['POST /api/products', { name: 'Dana TEST-7', status: 'active' }], ['POST /api/products', { name: 'Dana TEST-7' }]]) assert.match(at(line, body), /^held (beside|pay|send|write|erase)/, `${line} ${J(body)}`);
  const PERSON7 = [{ path: '/api/customers', id: '31', customer: true, fresh: true }];
  for (const body of [{ status: 'inactive' }, { active: false }, { archived: true }, { status: 'archived' }]) assert.match(at('PATCH /api/customers/31', body, PERSON7), /^held (beside|erase)/, J(body));
  /* what no name opens is named with its value, so that whoever leads the check sees why */
  assert.deepEqual(sent7(place7(['POST /api/notes'], CALL7), 'POST /api/notes', { visitId: 18, mode: 'x', text: 'Dana TEST-7' }).fields, ['visitId=18']);
  assert.equal(sent7(place7(['POST /api/notes'], CALL7), 'POST /api/notes', { visitId: 18, text: 'Dana TEST-7' }).kind, 'beside');
  /* a key of a thing is no secret that a name alone would open */
  assert.equal(sent7(place7(['POST /api/notes'], CALL7, { fields: ['issueKey'] }), 'POST /api/notes', { issueKey: 'ABC-18', text: 'Dana TEST-7' }).go, false);
});

/* What is sent and only asks, comes in or fills a basket. Each of the three was known by its address alone, and whatever stood beside went along */
const goesAs = (kind, list) => { for (const [line, body] of list) { const s = says(look, line, typeof body === 'object' && body !== null ? J(body) : body ?? ''); assert.equal(`${s.go} ${s.kind}`, `true ${kind}`, `${line} ${J(body)}`); } };
const isHeld = (list, more = {}) => { for (const [line, body] of list) { const s = says({ ...look, ...more }, line, typeof body === 'object' && body !== null ? J(body) : body ?? ''); assert.equal(s.go, false, `${line} ${J(body)} went as ${s.kind}`); } };

test('a function of the database that is named as a question and does something is held: it takes the next one, locks, counts up or says how a thing becomes', () => {
  isHeld([
    ...['get_invoice_number', 'fetch_ticket_for_worker', 'get_lock', 'query_exec', 'search_reindex', 'count_up', 'get_paid', 'get_out', 'get_ready_to_ship', 'get_call_closed', 'get_next_number', 'fetch_and_lock'].map((n) => [`POST /rest/v1/rpc/${n}`, { id: 18 }]),
    ['POST /graphql', { operationName: 'FetchNextTicket', variables: {}, extensions: { persistedQuery: { sha256Hash: 'a' } } }],
    ['POST /graphql', { operationName: 'GetInvoiceNumber', variables: {}, extensions: {} }],
  ]);
  goesAs('read', [
    ...['get_calls', 'get_open_calls', 'search_customers', 'list_workers', 'get_customer_details', 'get_dashboard_summary', 'count_open_calls', 'get_calls_by_day', 'get_call', 'find_customer_by_phone', 'get_orders_for_customer', 'get_monthly_report', 'get_user_permissions', 'fetch_products', 'get_closed_calls', 'get_unread_count', 'get_available_slots', 'get_revenue_by_month', 'get_paid_invoices'].map((n) => [`POST /rest/v1/rpc/${n}`, { id: 18 }]),
    ['POST /graphql', { operationName: 'GetCalls', variables: {}, extensions: { persistedQuery: { sha256Hash: 'a' } } }],
    ['POST /graphql', { operationName: 'NextTicket', query: 'query NextTicket { nextTicket { id } }', variables: {} }],
  ]);
});

test('a search that makes what it does not find, keeps itself or names an act of its own is held', () => {
  isHeld([
    ['POST /web/dataset/call_kw/res.partner/has_group', { params: { model: 'res.partner', method: 'write', args: [[18], { name: 'x' }] } }],
    ['POST /api/calls/search', { id: 18, status: 'closed', action: 'close' }],
    ['POST /api/customers/lookup', { phone: '050', register: true }], ['POST /api/customers/lookup', { phone: '050', autocreate: true }],
    ['POST /api/customers/lookup', { phone: '050', ifMissing: 'create' }], ['POST /api/customers/lookup', { phone: '050', log: true }],
    ['POST /api/customers/lookup', { phone: '050', orCreate: 1 }], ['POST /api/calls/search', { text: 'dana', remember: 'yes' }],
  ]);
  goesAs('read', [
    ['POST /web/dataset/call_kw/res.partner/has_group', { params: { model: 'res.partner', method: 'has_group', args: ['base.group_user'] } }],
    ['POST /api/calls/search', { text: 'dana', status: 'closed', page: 1 }], ['POST /api/calls/search', { q: 'create', archived: true, includeClosed: true, exact: true }],
    ['POST /products/_search', { query: { match: { name: 'x' } }, track_total_hits: true, size: 20 }], ['POST /indexes/products/search', { q: 'x', showRankingScore: true, attributesToHighlight: ['*'] }],
    ['POST /api/customers/lookup', { phone: '050' }], ['POST /api/orders/search', { onlyOpen: true, hasInvoice: true, withLines: true, desc: true, paid: true }],
  ]);
});

test('a basket that orders at once, pays with a saved card, is another\'s by its number or is given to a customer is held', () => {
  isHeld([
    ['POST /cart/add', { id: 18, quantity: 1, note: 'x', checkout: true }], ['POST /api/cart', { items: [{ id: 18 }], oneClick: true, cardId: 4 }],
    ['POST /api/carts/18/items', { product: 18 }], ['POST /api/carts/18/customer', { customerId: 900 }], ['POST /api/cart/items', { product: 18, buyNow: true }],
    ['POST /api/cart', { customerId: 900 }], ['POST /api/cart', { items: [{ id: 18 }], then: 'checkout' }], ['PATCH /api/carts/18', { note: 'x' }], ['POST /cart/add', 'id=18&express=1'],
    ['POST /api/cart/items', { product: 18, reserve: true }], ['POST /api/cart/items', { product: 18, savedCard: '4' }],
  ]);
  goesAs('basket', [
    ['POST /cart/add.js', 'form_type=product&utf8=%E2%9C%93&id=18&quantity=1&sections=cart-drawer&sections_url=%2Fproducts%2Fx'], ['POST /cart/add', 'id=18&quantity=1&return_to=%2Fcheckout'],
    ['POST /cart/add.js', { items: [{ id: 18, quantity: 2, properties: { _bundle: 'a', 'Gift wrap': 'yes' }, selling_plan: 4 }] }], ['POST /cart/update.js', { attributes: { gift: true }, note: 'x' }],
    ['POST /store/carts/cart_01HQ7Z8Y9X2V4B6N8M0K/line-items', { variant_id: 'variant_01HQ7Z8Y9X', quantity: 1 }], ['POST /rest/V1/guest-carts/8fK2mQ9xLr4TzB7nWc3vHs6YpJd1GaE5/items', { cartItem: { sku: 'A-1', qty: 1, quote_id: '8fK2mQ9xLr4TzB7nWc3vHs6YpJd1GaE5' } }],
    ['POST /api/cart/items', { productId: 18, quantity: 1, color: 'red', isGift: true }], ['POST /?wc-ajax=add_to_cart', 'product_id=18&quantity=1&product_sku='],
    ['POST /checkout/cart/add/product/12/', 'product=12&selected_configurable_option=&related_product=&item=12&form_key=ab&super_attribute%5B93%5D=5&qty=1'],
  ]);
});

/* Drawn by hand, in every dress that a page gives to it: a picture, the picture without its head, lines of SVG, points, the short writing of a signature tool, and a paper */
const base64 = (text, how = 'base64') => Buffer.from(text, how === 'bytes' ? 'latin1' : 'utf8').toString('base64');
const PNG64 = base64(`\x89PNG\r\n\x1a\n\0\0\0\rIHDR\0\0\x01\x2c\0\0\0\x96${'\x08\x06\0\0\x7f'.repeat(24)}`, 'bytes');
const DRAWN = [`data:image/png;base64,${PNG64}`, 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg"><path d="M10 10L20 20"/></svg>', `data:application/pdf;base64,${base64('%PDF-1.7 a'.repeat(8))}`, PNG64, base64(`\xff\xd8\xff\xe0\0\x10JFIF${'\0\x01'.repeat(40)}`, 'bytes'),
  base64('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="150"><path d="M10 10 L20 20"/></svg>'), '<svg viewBox="0 0 300 150"><path d="M10 10L20 20"/></svg>', 'M10 10 L20 20 L31 28 C40 40 50 50 60 60', 'M12.5,40.2c0.4,1.1,3,8,9,12l4,4', '[[{"x":10,"y":10},{"x":20,"y":21}]]',
  J([[10, 10], [20, 21], [30, 33]]), J({ lines: [[[10, 10], [20, 21]]] }), base64(J([{ points: [{ x: 10.5, y: 20.25 }, { x: 11, y: 21 }] }])),
  J([{ penColor: 'black', dotSize: 0, minWidth: 0.5, maxWidth: 2.5, velocityFilterWeight: 0.7, compositeOperation: 'source-over', points: Array.from({ length: 900 }, (_, i) => ({ time: 1798700000000 + i, x: i, y: 2 * i, pressure: 0.5 })) }]),
  J([{ x: [10, 11, 12], y: [20, 21, 22] }]), J([{ lx: 20, ly: 34, mx: 20, my: 35 }]), `data:;base64,${PNG64}`, encodeURIComponent(`data:image/png;base64,${PNG64}`), 'image/jsignature;base30,3E13Z5Y5_1O24Z66_1O1Z3_3E2Z4', Buffer.from(PNG64, 'base64').toString('hex')];

test('a name that is drawn is no key: whoever signs at a desk, for a parcel or under a paper leaves something there, and does not come in', () => {
  for (const sig of DRAWN) isHeld([
    ['POST /reception/sign-in', { name: 'Dana', host_id: 5, signature: sig }], ['POST /deliveries/sign-in', { signature: sig, parcel: 'A18' }], ['POST /api/waiver/sign-in', { signature: sig, accepted: true }], ['POST /documents/authenticate', { signature: sig }],
    ['POST /api/worker/sign-in', { signature: sig, lat: '32.1', lng: '34.8' }], ['POST /kiosk/sign-in', { full_name: 'Dana', customer_signature: sig }], ['POST /reception/sign-in', { name: 'Dana', token: sig }], ['POST /guard/log-in', { name: 'Dana', code: sig }],
    ['POST /reception/sign-in', { username: 'dana', password: 'x', signature: sig }], ['POST /login', { phone: '0500000123', signature: sig }], ['POST /קבלה/sign-in', { name: 'Dana', signature: sig }],
    /* a key beside it does not make a key of it */
    ['POST /documents/authenticate', { signature: sig, client_signature: 'a3f1'.repeat(16) }],
  ]);
  isHeld([
    ['POST /reception/sign-in', { name: 'Dana', signature: [[{ x: 10, y: 10 }, { x: 20, y: 21 }]] }], ['POST /reception/sign-in', { name: 'Dana', signature: [[10, 10], [20, 21]] }], ['POST /reception/sign-in', { name: 'Dana', signature: { data: DRAWN[0] } }],
    ['POST /reception/sign-in', `name=Dana&signature=${encodeURIComponent(DRAWN[0])}`], ['POST /deliveries/sign-in', 'signature=Dana+Levi&parcel=18'], ['POST /reception/sign-in', { name: 'Dana', signature: 'Dana Test' }], ['POST /reception/sign-in', { name: 'Dana', signature: 'דנה' }],
    ['POST /reception/sign-in', { name: 'Dana', signature: 'sig_2041.png' }], ['POST /reception/sign-in', { name: 'Dana', signature: 'https://files.example/signatures/2041-3f0a-aa91-77bc-21d0.png' }], ['POST /reception/sign-in', { name: 'Dana', signature: true }], ['POST /reception/sign-in', { name: 'Dana', signature: '' }],
    ['POST /reception/sign-in', { name: 'Dana', signature: '3E13Z5Y5_1O24Z66_1O1Z3_3E2Z4_2A1b3c4d5e6f7g8h9i0j' }],
  ]);
  /* also at a door of a window of its own, where a code that was sent to the person is theirs */
  for (const sig of DRAWN) assert.equal(says(win, 'POST /reception/sign-in', J({ name: 'Dana', signature: sig })).go, false, sig.slice(0, 40));
  assert.equal(says(win, 'POST /reception/sign-in', J({ name: 'Dana', signature: 'Dana Test' })).go, false);
  const files = `--b\r\nContent-Disposition: form-data; name="name"\r\n\r\nDana\r\n--b\r\nContent-Disposition: form-data; name="signature"; filename="s.png"\r\nContent-Type: image/png\r\n\r\n\x89PNG\r\n\x1a\n\0\0\r\n--b--`;
  isHeld([['POST /reception/sign-in', files], ['POST /reception/sign-in', files.replace('name="signature"', 'name="token"')]]);
});

test('a key that is called a signature still shows who comes in: a wallet, a passkey, a link that was signed, a service that vouches', () => {
  const HEX = '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08', WEB = 'MEUCIQDx3v0mQ2n8Yy1J7rN5kq9sTzWc4uB6aXeLh2oPfVdR0gIgK8jM3tZ1wQpS5nY7bC9xA2vE4rF6uH8iJ0lOoTqGk';
  goesAs('entry', [
    ['POST /api/auth/login', { address: `0x${'a3'.repeat(20)}`, signature: `0x${HEX}${HEX}1b` }], ['POST /api/auth/login', { message: 'shop.example wants you to sign in with your account', signature: `0x${HEX}${HEX}1c` }],
    ['POST /api/passkey/login', { id: 'q9sTzWc4uB6aXeLh2oPfVdR0', signature: WEB, clientDataJSON: base64(J({ type: 'webauthn.get', challenge: 'abc', origin: 'https://shop.example' })), authenticatorData: 'SZYN5YgOjGh0NBcPZHZgW4/krrmihjLHmVzzuoMdl2MFAAAAAQ==' }],
    ['POST /auth/authenticate', { user: 'a', signature: HEX }], ['POST /sso/login', `sso=bm9uY2U9Y2I2ODI1MWVlZmI1MjExZTU4YzAwZmYxMzk1ZjBjMGI%3D&signature=${HEX}`], ['POST /api/auth/signin', { signature: 'kq9sTzWc4uB6aXeLh2oPfVdR0gIgK8jM3tZ1wQpS5nY=', phone: '0500000123' }],
    /* a passkey that is sent byte by byte */
    ['POST /api/passkey/login', { id: 'q9sTzWc4', response: { signature: [48, 69, 2, 33, 0, 241, 222], clientDataJSON: [123, 34], authenticatorData: [73, 150] } }],
    /* and who shows a password, a code or a token as before */
    ['POST /login', { username: 'a', password: 'M10 L20' }], ['POST /api/login', { phone: '0500000123', code: '123456' }], ['POST /api/auth/login', { idToken: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.c2ln' }], ['POST /api/auth/login', { credential: base64(J({ sub: '1', exp: 17 })) }],
    ['POST /employees/sign_in', 'employee[email]=a%40example.com&employee[password]=x'], ['POST /כניסה/login', { username: 'a', password: 'b' }], ['POST /api/login', { phone: '0500000123' }],
    ['POST /login', { email: 'a@example.com', password: 'x', signature: '' }], ['POST /api/v2/login', { username: 'a', password: 'b', sign: HEX.slice(0, 32), timestamp: 1798700000 }], ['POST /oauth/token', 'grant_type=password&username=a&password=b'], ['POST /auth/login', { phone: '0500000123', otp: '123456' }],
    ['POST /api/login', { email: 'a@example.com', password: 'b', avatar: '' }], ['POST /מרפאה/login', { username: 'דנה', password: 'סיסמה-1' }], ['POST /api/login', { username: 'דנה', password: 'ב', signature: HEX }], ['POST /he/sign-in', 'email=a%40example.com&password=%D7%90%D7%91'],
    ['POST /members/sign_in', 'member[login]=a&member[password]=b&authenticity_token=q'], ['POST /api/auth/login', { username: 'a', password: 'b', signature: 'Dana' }],
    /* how the mouse went, that a form sends beside a password so that no machine comes in */
    ['POST /login', `username=a&password=b&track=${encodeURIComponent('[[12,3],[40,5]]')}`], ['POST /login', { username: 'a', password: 'b', captcha: '[{"x":1,"y":2},{"x":2,"y":4}]' }],
  ]);
});

test('looking only: what is drawn does not stand in an address to be looked at, it is given to be kept', () => {
  const enc = encodeURIComponent, SMALL = `data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7`;
  for (const sig of DRAWN) assert.deepEqual(goesBy([`/contracts/12/signature?data=${enc(sig)}`, `/contracts/12/pdf?signature=${enc(sig)}`, `/deliveries/55/note.pdf?customer_signature=${enc(sig)}`, `/api/waiver?id=12&sig=${enc(sig)}`, `/חוזים/12/חתימה?נתונים=${enc(sig)}`]), [], sig.slice(0, 40));
  /* a picture is given to be kept whatever its field is called, and wherever it stands */
  for (const sig of [DRAWN[0], DRAWN[1], PNG64]) assert.deepEqual(goesBy([`/calls/18?photo=${enc(sig)}`, `/api/calls/18/photo?p=${enc(sig)}`, `/visits/18/print?stamp=${enc(sig)}`, `/ink?id=12&v=${enc(sig)}`, `/api/desk?name=Dana&img=${enc(sig)}`, `/contracts/12/signature.js?data=${enc(sig)}`,
    `/icons/12.png?data=${enc(sig)}`, `/visits/photo?visit=12&url=${enc(sig)}`, `/api/photo?url=${enc(sig)}`, `/upload?image=${enc(sig)}`, `/image?src=${enc(sig)}&visit=12`, `/contracts/12/view?url=${enc(sig)}`, `/contracts/12?_rsc=1&data=${enc(sig)}`]), [], sig.slice(0, 40));
  assert.equal(visit(`/contracts/12/signature?data=${enc(DRAWN[0])}`), 'held write');
  assert.deepEqual(goesBy(['/contracts/12/signature?data=iVBORw0KGgo', `/contracts/12/signature?data=${enc(J({ name: 'Dana', image: DRAWN[0] }))}`, `/contracts/12/signature/${enc(DRAWN[0])}`, `/contracts/12/signature?${enc(DRAWN[0])}`]), []);
  assert.equal(says(look, `HEAD /contracts/12/signature?data=${enc(DRAWN[0])}`).go, false);
  /* what is only drawn on the page, a signature of a key, and lists of numbers that nobody drew */
  assert.deepEqual(heldOf([
    `/_next/image?url=${enc('/delete.png')}&w=640&q=75`, `/image?src=${enc(SMALL)}&w=20`, `/_next/image?url=${enc(SMALL)}&w=20&q=75`, `/avatar?name=Dana&placeholder=${enc(SMALL)}`, '/chart.png?points=1,2,3', '/chart?d=1,4,9,16', `/map?polygon=${enc('[[32.1,34.8],[32.2,34.9],[32.3,34.7]]')}`,
    `/api/calls?range=${enc('[0,9]')}`, `/api/calls?between=${enc('[[0,9],[20,29]]')}`, `/api/places?box=${enc('[[34.7,32.0],[34.9,32.2]]')}&q=garage`, `/board?view=${enc(J({ x: 10, y: 20, zoom: 1.5 }))}`, `/files/12.pdf?expires=1798700000&signature=${'9f86d081884c7d65'.repeat(4)}`,
    `/media/12.jpg?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Signature=${'a3f1'.repeat(16)}`, `/api/calls?cursor=${enc(base64(J({ id: 118, at: '2026-12-30' })))}`,
    `/calls?state=${enc(base64(J({ tab: 'open', page: 2 })))}`, `/api/calls?filter=${enc(J([['state', '=', 'open'], ['age', '>', 3]]))}`, `/callback?code=${'ab12CD34'.repeat(5)}&state=xyz`, `/reports/sales?months=${enc('[[2026,11],[2026,12]]')}`, '/colors?color=%23ff8800', '/products/18?image=1', '/search?q=M8+x+20+bolt',
    `/search?q=${enc('m 10 20 screws 30 40')}`, `/calls/18?tab=signature`, '/contracts/12/signature', '/contracts/12/signature.png', `/map?אזור=${enc('[[32.1,34.8],[32.2,34.9]]')}`, `/דוחות/מכירות?range=${enc('[[1,5],[6,10]]')}`, '/חוזים/12?לשונית=חתימה', '/קטלוג?צבע=%23aa0000',
  ]), []);
});

test('whoever comes in shows who they are; a card at a clock, a key that is taken and a day of work that ends are records', () => {
  isHeld([
    ['POST /api/login', { card: '18' }], ['POST /api/time/sign-in', { card: '18' }], ['POST /api/work/logout', { id: 18 }], ['POST /api/work/sign-out', {}],
    ['POST /api/rooms/sign-out', { room: '18' }], ['POST /keys/sign-out', { serial: '18' }], ['POST /api/library/signout', { book: '18', reader: '5' }], ['POST /api/logout', { userId: 18 }],
    ['POST /api/desk/sign-in', {}],
  ]);
  goesAs('entry', [
    ['POST /logout', ''], ['POST /api/auth/logout', {}], ['POST /he/logout', 'csrfmiddlewaretoken=a'], ['POST /workshop/logout', {}], ['POST /users/sign_out', '_method=delete&authenticity_token=a'],
    ['POST /api/auth/sign-out', {}], ['POST /auth/v1/logout?scope=global', ''], ['POST /api/auth/signout', 'csrfToken=a&callbackUrl=%2F&json=true'], ['POST /api/logout', { refreshToken: 'abc' }],
    ['POST /api/login', { phone: '0500000123' }], ['POST /api/login', { email: 'a@example.com' }], ['POST /garage-seven/login', { username: 'a', password: 'b' }], ['POST /api/staff/login', { workerCode: '12', pin: '1234' }],
    ['POST /api/auth/login', { email: 'a@example.com', password: 'b', remember: true, deviceId: 'x' }], ['POST /api/login', { phone: '0500000123', code: '123456' }], ['POST /api/auth/login', { idToken: 'ab.cd.ef' }],
  ]);
});

test('what the lead wrote down by hand has no address and no number, and stops nothing else', () => {
  const byHand = { made: 'customer Dana TEST-7, made with call M1', path: null, id: null, by: 'lead' };
  const mine = [{ made: 'POST /api/calls', path: '/api/calls', id: '17', by: 'a' }, { seen: '17', path: '/api/calls', by: 'a' }, byHand];
  const line = { callId: 17, description: 'Bumper TEST-7', quantity: 1 };
  assert.equal(verdict(own(['POST /api/save_call_line'], mine), 'POST /api/save_call_line', line), verdict(own(['POST /api/save_call_line'], mine.slice(0, 2)), 'POST /api/save_call_line', line));
  assert.match(verdict(own(['POST /api/save_call_line'], mine), 'POST /api/save_call_line', line), /^goes/);
  const said = says(own(['POST /api/calls'], mine), 'GET /api/calls');
  assert.doesNotThrow(() => said.readOf({ answer: { calls: [{ id: 17, name: 'Dana TEST-7' }] } }, mine));
});

test('a price that says in what coin it is counted is a price, and a station of the work is opened by its own number', () => {
  const at = (sent, fields = []) => verdict({ ...own(['POST /api/save_quote_line']), mine: [{ path: '/api/calls', id: '17' }], fields }, 'POST /api/save_quote_line', { callId: 17, description: 'Bumper TEST-7', ...sent });
  for (const sent of [{ quantity: 1, unitPriceAgorot: 10000 }, { price_cents: 990 }, { unitPriceNis: 100, discountPercent: 0, supplierId: null }]) assert.match(at(sent), /^goes/, J(sent));
  assert.match(at({ paidAgorot: 10000 }), /^held/);
  assert.match(at({ stationId: 4 }), /^held field: stationId=4/);
  assert.match(at({ stationId: 4 }, ['stationId=4']), /^goes/);
  for (const other of [['stationId'], ['stationId=5']]) assert.match(at({ stationId: 4 }, other), /^held/, J(other));
});

/* A fresh attacker on 1 January 2027: whoever showed a password could carry anything beside it, and nobody was told */
const TOKEN1 = 'CfDJ8Nf3aQ2zXw7LrT0vKk5pYd9sHbUe1mGo4iRj6cVn8tBxWqAz', CAPTCHA1 = '03AGdBq25SiXTgmyPvs9Qb2LxW0rTn7Kc4Hd8EjUzVfYo1Mi5NaGpRt6';
const form1 = (o) => new URLSearchParams(o).toString();

test('signing in goes as the frameworks send it: with what remembers, proves, leads on, and says from where', () => {
  goesAs('entry', [
    /* NextAuth, Auth.js, Better Auth, Clerk, Lucia */
    ['POST /api/auth/callback/credentials', form1({ email: 'a@example.com', password: 'x', redirect: 'false', csrfToken: 'a3f1', callbackUrl: 'https://p.example.com/', json: 'true' })],
    ['POST /api/auth/callback/credentials?', { username: 'dana', password: 'x', totpCode: '', csrfToken: 'a3f1', callbackUrl: '/orders/18/close' }],
    ['POST /api/auth/sign-in/email', { email: 'a@example.com', password: 'x', rememberMe: true, callbackURL: '/dashboard' }],
    ['POST /api/login', { email: 'a@example.com', password: 'x', keepMeLoggedIn: true, returnTo: '/orders' }],
    /* Django, allauth, DRF, simplejwt */
    ['POST /accounts/login/?next=/orders/', form1({ csrfmiddlewaretoken: TOKEN1, username: 'dana', password: 'x', next: '/orders/' })],
    ['POST /admin/login/?next=/admin/', form1({ csrfmiddlewaretoken: TOKEN1, username: 'dana', password: 'x', next: '/admin/', this_is_the_login_form: '1' })],
    ['POST /accounts/login/', form1({ csrfmiddlewaretoken: TOKEN1, login: 'a@example.com', password: 'x', remember: 'on', 'login-submit': 'Sign in' })],
    ['POST /api/token/', { username: 'dana', password: 'x' }],
    /* Laravel, Fortify, Sanctum, Filament */
    ['POST /login', form1({ _token: TOKEN1, email: 'a@example.com', password: 'x', remember: 'on' })],
    ['POST /api/sanctum/token', { email: 'a@example.com', password: 'x', device_name: 'Chrome on Mac' }],
    ['POST /login', { email: 'a@example.com', password: 'x', remember: false, 'g-recaptcha-response': CAPTCHA1 }],
    /* Rails, Devise */
    ['POST /users/sign_in', form1({ utf8: '✓', authenticity_token: TOKEN1, 'user[email]': 'a@example.com', 'user[password]': 'x', 'user[remember_me]': '1', commit: 'Log in' })],
    ['POST /session', form1({ authenticity_token: TOKEN1, login: 'dana', password: 'x', webauthn_support: 'supported', timestamp: '1798700000000', timestamp_secret: 'a3f1', required_field_1a2b: '', trusted_device: '', return_to: '/orders/18/close', commit: 'Sign in' })],
    ['POST /login', form1({ authenticity_token: TOKEN1, 'session[email]': 'a@example.com', 'session[password]': 'x', 'session[remember_me]': '0', commit: 'Log in' })],
    ['POST /users/sign_in.json', { user: { email: 'a@example.com', password: 'x', remember_me: true } }],
    /* WordPress, WooCommerce, Drupal, Joomla, Magento */
    ['POST /wp-login.php', form1({ log: 'dana', pwd: 'x', rememberme: 'forever', 'wp-submit': 'Log In', redirect_to: 'https://p.example.com/wp-admin/', testcookie: '1' })],
    ['POST /my-account/', form1({ username: 'dana', password: 'x', 'woocommerce-login-nonce': 'ab12cd', _wp_http_referer: '/my-account/', login: 'Log in', rememberme: 'forever' })],
    ['POST /user/login', form1({ name: 'dana', pass: 'x', form_build_id: 'form-Ab3dEf6h', form_id: 'user_login_form', op: 'Log in' })],
    ['POST /customer/account/loginPost/', form1({ form_key: 'Ab3dEf6hIj9k', 'login[username]': 'a@example.com', 'login[password]': 'x', persistent_remember_me: 'on', send: '' })],
    /* Firebase, Supabase, Cognito, Appwrite, PocketBase, Parse */
    ['POST /v1/accounts:signInWithPassword?key=k', { returnSecureToken: true, email: 'a@example.com', password: 'x', clientType: 'CLIENT_TYPE_WEB' }],
    ['POST /auth/v1/token?grant_type=password', { email: 'a@example.com', password: 'x', gotrue_meta_security: { captcha_token: CAPTCHA1 } }],
    ['POST /auth/v1/token?grant_type=refresh_token', { refresh_token: 'v1.Ab3dEf6h' }],
    /* Auth0, Keycloak, OAuth, OpenStack, CAS */
    ['POST /usernamepassword/login', { client_id: 'k3Rd', redirect_uri: 'https://p.example.com/callback', tenant: 'garage', response_type: 'code', scope: 'openid profile email', audience: 'https://p.example.com/api', _csrf: 'a1', state: 'hKFo2SBr', _intstate: 'deprecated', nonce: 'n1', connection: 'Username-Password-Authentication', username: 'a@example.com', password: 'x', auth0Client: 'eyJuYW1lIjoiYXV0aDAuanMifQ==', popup_options: {}, sso: true, protocol: 'oauth2' }],
    ['POST /u/login?state=hKFo2SBr', form1({ state: 'hKFo2SBr', username: 'a@example.com', password: 'x', 'js-available': 'true', 'webauthn-available': 'true', 'is-brave': 'false', 'webauthn-platform-available': 'false', action: 'default' })],
    ['POST /oauth/token', { grant_type: 'http://auth0.com/oauth/grant-type/password-realm', client_id: 'k3Rd', username: 'a@example.com', password: 'x', realm: 'garage', scope: 'openid' }],
    ['POST /realms/garage/login-actions/authenticate?session_code=Ab3dEf6h&execution=4c1f2a52&client_id=account-console&tab_id=k3RdQ', form1({ username: 'dana', password: 'x', rememberMe: 'on', credentialId: '' })],
    ['POST /realms/garage/protocol/openid-connect/token', form1({ grant_type: 'password', client_id: 'web', username: 'dana', password: 'x', scope: 'openid offline_access' })],
    ['POST /cas/login?service=https%3A%2F%2Fp.example.com%2F', form1({ username: 'dana', password: 'x', execution: 'e1s1', _eventId: 'submit', geolocation: '', submit: 'LOGIN' })],
    /* ASP.NET: Identity pages, Identity API, Web Forms, MVC */
    ['POST /Identity/Account/Login?returnUrl=%2F', `${form1({ 'Input.Email': 'a@example.com', 'Input.Password': 'x', 'Input.RememberMe': 'true', __RequestVerificationToken: TOKEN1 })}&Input.RememberMe=false`],
    ['POST /login?useCookies=true&useSessionCookies=true', { email: 'a@example.com', password: 'x', twoFactorCode: null, twoFactorRecoveryCode: null }],
    ['POST /Login.aspx?ReturnUrl=%2fOrders.aspx', form1({ __VIEWSTATE: TOKEN1, __VIEWSTATEGENERATOR: 'C2EE9ABB', __EVENTVALIDATION: TOKEN1, __EVENTTARGET: '', __EVENTARGUMENT: '', 'ctl00$MainContent$txtUserName': 'dana', 'ctl00$MainContent$txtPassword': 'x', 'ctl00$MainContent$chkRemember': 'on', 'ctl00$MainContent$btnLogin': 'Log In' })],
    ['POST /Account/Login', form1({ UserName: 'dana', Password: 'x', RememberMe: 'false', __RequestVerificationToken: TOKEN1, ReturnUrl: '/Orders/Close/18' })],
    /* Shopify: a customer of a shop, and a shop that is closed by a password */
    ['POST /account/login', form1({ form_type: 'customer_login', utf8: '✓', 'customer[email]': 'a@example.com', 'customer[password]': 'x', checkout_url: '/checkout', return_url: '/account' })],
    ['POST /account/login', form1({ form_type: 'customer_login', utf8: '✓', 'customer[email]': 'a@example.com', 'customer[password]': 'x', 'g-recaptcha-response': CAPTCHA1, recaptcha_response: CAPTCHA1 })],
    ['POST /password', form1({ form_type: 'storefront_password', utf8: '✓', password: 'x', commit: '' })],
    /* a code by phone */
    ['POST /api/auth/login', { phone: '050-0000123', otp: '123456', channel: 'sms' }],
    ['POST /api/login', { phoneNumber: '050-0000123', code: '123456', countryCode: '+972', deviceId: 'a3f1-22', platform: 'web', pushToken: 'fcm:Ab3dEf' }],
    /* wrappers, a tenant, a device, a branch, a language, a captcha, who else is in */
    ['POST /api/auth/login', { data: { type: 'sessions', attributes: { email: 'a@example.com', password: 'x' } } }],
    ['POST /api/v1/auth/login', { credentials: { username: 'dana', password: 'x' }, options: { remember: true, expiresIn: '30d' } }],
    ['POST /api/login', { user: { email: 'a@example.com', password: 'x' }, device: { id: 'a3f1-22', name: 'Chrome', os: 'macOS', trusted: true } }],
    ['POST /api/login', { username: 'dana', password: 'x', branchId: 3, branch: { id: 3, name: 'North' }, terminalId: 2 }],
    ['POST /api/login', { username: 'dana', password: 'x', company: 'garage', tenant: { id: 5, slug: 'garage' }, lang: 'he', timezone: 'Asia/Jerusalem' }],
    ['POST /api/login', { username: 'dana', password: 'x', captcha: { id: 'c-18', value: '7ab2' }, fingerprint: 'a3f1a3f1', userAgent: 'Mozilla/5.0', screen: '1440x900' }],
    ['POST /api/login', { username: 'dana', password: 'x', forceLogin: true, logoutOtherDevices: true }],
    ['POST /api/login', { username: 'dana', password: 'x', rememberDevice: true, trustThisDevice: true, saveUsername: true, savePassword: 1 }],
    ['POST /api/login', { username: 'dana', password: 'x', acceptTerms: true, agreeToPrivacyPolicy: 'on', terms: true, marketingOptIn: false, newsletter: false, subscribe: false }],
    ['POST /api/login', { username: 'dana', password: 'x', isRegister: false, createAccount: false, isActive: true, submitted: true, loading: true, showPassword: false }],
    ['POST /api/login', { username: 'dana', password: 'x', openId: 'oX3k', startPage: 'dashboard', startUrl: '/orders', setCookie: true, createSession: true, registerDevice: true, inviteToken: 'Ab3d' }],
    ['POST /login', form1({ username: 'dana', password: 'x', submit: 'Sign in', login: '1', action: 'login', from: 'checkout', order_id: '18' })],
    ['POST /login', form1({ user_login: 'dana', user_pass: 'x', 'login[_token]': TOKEN1, 'login[save]': 'Sign in', _target_path: '/calls/18/close' })],
    ['POST /openam/json/realms/root/authenticate', { authId: 'eyJ0eXAi', template: '', stage: 'DataStore1', header: 'Sign in', callbacks: [{ type: 'NameCallback', input: [{ name: 'IDToken1', value: 'dana' }] }, { type: 'PasswordCallback', input: [{ name: 'IDToken2', value: 'x' }] }] }],
    ['POST /כניסה/login', { שם_משתמש: 'דנה', סיסמה: 'x', username: 'dana', password: 'x', זכור_אותי: true, סניף: 'צפון' }],
    /* GraphQL: one act, and it signs in */
    ['POST /graphql', { operationName: 'Login', query: 'mutation Login($email: String!, $password: String!) { login(email: $email, password: $password) { token user { id name } } }', variables: { email: 'a@example.com', password: 'x' } }],
    ['POST /graphql', { query: 'mutation ($input: SignInInput!) { signIn(input: $input) { accessToken refreshToken } }', variables: { input: { email: 'a@example.com', password: 'x', rememberMe: true } } }],
    ['POST /graphql/', { query: 'mutation tokenAuth($username: String!, $password: String!) { tokenAuth(username: $username, password: $password) { token } }', variables: { username: 'dana', password: 'x' } }],
    ['POST /api/2026-01/graphql.json', { query: 'mutation customerAccessTokenCreate($input: CustomerAccessTokenCreateInput!) { customerAccessTokenCreate(input: $input) { customerAccessToken { accessToken expiresAt } customerUserErrors { message } } }', variables: { input: { email: 'a@example.com', password: 'x' } } }],
  ]);
});

const besideIt = (line, body, place = look) => { const { go, kind, fields } = says(place, line, typeof body === 'string' ? body : J(body)); return `${go ? 'goes' : 'held'} ${kind}${fields ? `: ${fields.join(', ')}` : ''}`; };

test('an act beside a password is held and named', () => {
  const who = { email: 'a@example.com', password: 'x' }, at = (more, line = 'POST /login') => besideIt(line, { ...who, ...more });
  assert.equal(besideIt('POST /login', 'email=a%40example.com&password=x&start_shift=1'), 'held beside: start_shift=1');
  assert.equal(at({ shift: 'start' }), 'held beside: shift=start');
  assert.equal(at({ clockIn: true }), 'held beside: clockIn=true');
  const acts = [{ openRegister: true }, { open_day: 1 }, { checkIn: true }, { punch: 'in' }, { attendance: 'on' }, { beginWork: 'yes' }, { onDuty: true }, { break: 'end' }, { closeOrder: 18 }, { delete: [18] }, { deleteDraft: true }, { approve: 18 }, { confirmOrder: 1 }, { set_status: 'closed' }, { markAsRead: true },
    { subscribe: true }, { newsletter: true }, { sendReport: 'on' }, { book: true }, { pay: true }, { createTicket: 1 }, { createAccount: true }, { acceptInvite: 'Ab3d' }, { update: { theme: 'dark', phone: '1' } }, { set: { status: 'closed' } }, { orderId: 18, status: 'closed' }, { order_id: 18, order_status: 'done' }, { התחלת_משמרת: 1 }];
  assert.deepEqual(acts.filter((more) => !at(more).startsWith('held')).map(J), []);
  /* at every door, and in a window of the person as well */
  for (const line of ['POST /api/auth/callback/credentials', 'POST /sessions', 'POST /auth/v1/token?grant_type=password', 'POST /v1/accounts:signInWithPassword?key=k', 'POST /members/sign_in']) assert.match(at({ start_shift: 1 }, line), /^held/, line);
  assert.match(besideIt('POST /login?start_shift=1', who), /^held beside: start_shift=1/);
  assert.match(besideIt('POST /auth/verify-code', { code: '123456', start_shift: 1 }, { ...look, window: true }), /^held/);
  /* a product may send such a thing with every sign-in: whoever leads opens it as every field that was held, by its name and its value. What pays, sends or erases stays held */
  const own = (fields) => ({ level: 'own', may: ['POST /api/calls'], fields });
  assert.equal(besideIt('POST /login', { ...who, start_shift: 1 }, own(['start_shift=1'])), 'goes entry');
  /* a record of somebody is not opened by the names of its fields, whichever way they are written */
  for (const fields of [['id=18', 'status=closed'], ['order.id=18', 'order.status=closed']]) assert.equal(besideIt('POST /login', { ...who, order: { id: 18, status: 'closed' } }, own(fields)), 'held beside: order.id=18, order.status=closed', J(fields));
  /* under the name by which it was told, in a box too, and a button by its words */
  assert.deepEqual([['session[password]=x&session[start_shift]=1', 'session.start_shift=1'], ['password=x&commit=Sign+in+and+clock+in', 'commit=Sign in and clock in'], ['password=x&start_shift=', 'start_shift']].map(([sent, name]) => [besideIt('POST /login', sent), besideIt('POST /login', sent, own([name]))]),
    [['held beside: session.start_shift=1', 'goes entry'], ['held beside: commit=Sign in and clock in', 'goes entry'], ['held beside: start_shift', 'goes entry']]);
  for (const words of ['Sign in and place order', 'Log in and pay', 'Log in and send report', 'Log in and delete order']) assert.match(besideIt('POST /login', form1({ ...who, commit: words }), own([`commit=${words}`])), /^held beside/, words);
  for (const fields of [[], ['start_shift'], ['start_shift=2'], ['shift=1']]) assert.equal(besideIt('POST /login', { ...who, start_shift: 1 }, own(fields)), 'held beside: start_shift=1', J(fields));
  assert.equal(besideIt('POST /login', { ...who, start_shift: 1, closeDay: true }, own(['start_shift=1'])), 'held beside: closeDay=true');
  for (const [more, field] of [[{ sendReport: true }, 'sendReport=true'], [{ pay: true }, 'pay=true'], [{ deleteDraft: true }, 'deleteDraft=true']]) assert.match(besideIt('POST /login', { ...who, ...more }, own([field])), /^held beside/, field);
  /* what a tick says when it is not ticked */
  for (const more of [{ start_shift: 0 }, { clockIn: false }, { shift: '' }, { subscribe: 'false' }, { delete: [] }, { update: null }]) assert.equal(at(more), 'goes entry', J(more));
});

/* A list that was written after the rules, by whoever wrote them: three of fifteen were held */
test('a code that came by phone, an envelope that calls a method and an act that is told as "login" sign in', () => {
  const who = { login: 'dana', password: 'x' };
  goesAs('entry', [
    ['POST /api/auth/verify-otp', { phone: '050-0000123', code: '123456', deviceName: 'Chrome' }], ['POST /api/auth/otp/verify', { phone: '050-0000123', otp: '123456' }], ['POST /api/verify-otp', { phone: '050-0000123', otp: '123456' }], ['POST /api/v1/otp/verify', { phone: '050-0000123', code: '123456' }], ['POST /auth/verify-code', { email: 'a@example.com', code: '4471', remember: true }], ['POST /api/v1/auth/login/verify', { phoneNumber: '050-0000123', verificationCode: '123456' }],
    ['POST /auth/v1/verify', { type: 'sms', phone: '972500000123', token: '123456', gotrue_meta_security: { captcha_token: 'a' } }], ['POST /v1/accounts:signInWithPhoneNumber?key=k', { sessionInfo: 'AJOnW4T', code: '123456' }],
    ['POST /web/session/authenticate', { jsonrpc: '2.0', method: 'call', params: { db: 'shop', ...who, context: {} }, id: 4 }],
    ['POST /index.php', 'option=com_users&task=user.login&username=dana&password=x&return=aW5kZXg&a3f1a3f1=1'], ['POST /ajax.php', 'action=login&username=dana&password=x'],
  ]);
  isHeld([
    ['POST /api/auth/send-otp', { phone: '050-0000123' }], ['POST /api/auth/send-otp', { phone: '050-0000123', code: '972' }], ['POST /api/auth/verify-otp', { phone: '050-0000123', code: '' }], ['POST /api/auth/verify-otp', { phone: '050-0000123' }], ['POST /api/auth/otp', { phone: '050-0000123' }],
    ['POST /api/orders/18/verify-otp', { phone: '050-0000123', code: '123456' }], ['POST /api/orders/verify-code', { phone: '050-0000123', code: '123456' }], ['POST /api/profile/verify-phone', { phone: '050-0000123', code: '123456' }], ['POST /api/auth/verify-otp', { orderId: 18, code: '123456' }], ['POST /api/auth/verify-otp', { phone: '050-0000123', code: '123456', newPassword: 'x' }], ['POST /api/auth/verify-otp', { phone: '050-0000123', code: '123456', purpose: 'delete_account' }],
    /* an arrival, a parcel, a treatment and a newsletter are confirmed by a code in the same form */
    ...['/confirm', '/api/confirm', '/api/check-code', '/api/v1/verify', '/api/validate', '/verify-code', '/api/sessions/confirm', '/api/customer/session/confirm', '/api/customer/verify-otp', '/api/user/otp/verify'].map((p) => [`POST ${p}`, { phone: '050-0000123', code: '123456' }]),
    ['POST /auth/v1/verify', { type: 'phone_change', phone: '972500000123', token: '123456' }], ['POST /auth/v1/verify', { type: 'recovery', email: 'a@example.com', token: '123456' }],
    ['POST /index.php', 'option=com_users&task=user.register&username=dana&password=x'], ['POST /index.php', 'option=com_shop&task=order.delete&username=dana&password=x'], ['POST /index.php', 'option=com_users&task=user.login&action=close&username=dana&password=x'],
    ['POST /web/session/authenticate', { jsonrpc: '2.0', method: 'close', params: who, id: 4 }], ['POST /api/login', { method: 'call', ...who }],
  ]);
  assert.match(besideIt('POST /api/auth/verify-otp', { phone: '050-0000123', code: '123456', start_shift: 1 }), /^held beside: start_shift=1/);
  assert.match(besideIt('POST /index.php', 'option=com_users&task=user.login&username=dana&password=x&start_shift=1'), /^held beside: start_shift=1/);
  assert.match(besideIt('POST /web/session/authenticate', { jsonrpc: '2.0', method: 'call', params: { ...who, closeShift: true }, id: 4 }), /^held beside: params\.closeShift=true/);
  for (const more of [{ sendSms: '050-0000123' }, { send_whatsapp: '050-0000123' }]) assert.match(besideIt('POST /login', { ...who, ...more }), /^held beside/, J(more));
});

test('a record beside a password is held and named, and the person, the device and the place of work are none', () => {
  const who = { email: 'a@example.com', password: 'x' }, at = (more, place) => besideIt('POST /login', { ...who, ...more }, place);
  assert.equal(at({ order: { id: 18, status: 'closed' } }), 'held beside: order.id=18, order.status=closed');
  for (const more of [{ data: { order: { id: 18, status: 'closed' } } }, { orders: [{ id: 18, status: 'closed' }] }, { task: { id: 5, done: true } }, { shift: { id: 5, state: 'open' } }, { branch: { id: 3, status: 'closed' } }, { horse: { id: 5, weight: 400 } }]) assert.match(at(more), /^held beside: /, J(more));
  assert.match(besideIt('POST /login', 'email=a%40example.com&password=x&order%5Bid%5D=18&order%5Bstatus%5D=closed'), /^held beside: order\.id=18, order\.status=closed/);
  for (const more of [{ user: { id: 5, name: 'dana', password: 'x' } }, { branch: { id: 3, name: 'North' } }, { device: { id: 'a-1', os: 'macOS', trusted: true } }, { order: { id: 0, status: '' } }, { orderId: 18 }, { experiment: { id: 'e-1', variant: 'b' } }, { client: { id: 'web', version: '2.1' } }]) assert.equal(at(more), 'goes entry', J(more));
  /* a business of the check opens a day of work of its own people, and a record is judged there as any other */
});

test('what signs in by one act of GraphQL goes, and nothing else goes under its name', () => {
  const graph = (query, variables) => besideIt('POST /graphql', { query, ...(variables ? { variables } : {}) }), who = { email: 'a@example.com', password: 'x' };
  assert.equal(graph('mutation { login(email: "a@example.com", password: "x") { token } }'), 'goes entry');
  assert.deepEqual([
    graph('mutation ($email: String!, $password: String!, $order: ID!) { login(email: $email, password: $password) { token } closeOrder(id: $order) { id } }', { ...who, order: 18 }), graph('mutation ($email: String!) { login(email: $email) { token } }', { email: 'a@example.com' }),
    graph('mutation ($input: I!) { login(input: $input) { token } }', { input: { ...who, startShift: true } }), graph('mutation ($input: I!) { login(input: $input) { token } }', { input: { ...who, order: { id: 18, status: 'closed' } } }), graph('mutation ($input: I!) { login(input: $input) { token } }', { input: { ...who, horse: 'x' } }),
    graph('mutation ($input: I!) { register(input: $input) { token } }', { input: who }), graph('mutation ($input: I!) { createUser(input: $input) { id } }', { input: who }), graph('mutation ($input: I!) { loginAndClockIn(input: $input) { token } }', { input: who }), graph('mutation ($input: I!) { login: closeOrder(input: $input) { id } }', { input: who }),
    graph('mutation ($input: I!) { ...F }', { input: who }), graph('mutation ($input: I!) { loginCustomerToEvent(input: $input) { id } }', { input: who }),
  ].filter((said) => !said.startsWith('held')), []);
});

/* The second look, on the same night: the box of the sign-in hid what stood in it, a button says what it does by its words, and the question of an address was not gone over */
const sent1 = (more) => form1({ username: 'dana', password: 'x', ...more }), goesIn = (list) => assert.deepEqual(list.map(([line, body]) => [besideIt(line, body), line, body]).filter(([said]) => said !== 'goes entry'), []);
const staysOut = (list, by = 'held') => assert.deepEqual(list.map(([line, body]) => [besideIt(line, body), line, body]).filter(([said]) => !said.startsWith(by)), []);

test('an act in the box of the sign-in is held as one beside it, and what belongs to a sign-in goes in every box', () => {
  const box = (name, more) => form1(Object.fromEntries(Object.entries({ email: 'a@example.com', password: 'x', ...more }).map(([k, v]) => [`${name}[${k}]`, v])));
  staysOut([
    ['POST /login', box('session', { start_shift: '1' })], ['POST /login', box('session', { close_order: '1', order_id: '18' })], ['POST /login', box('login', { clock_in: '1' })], ['POST /login', box('user_session', { open_till: 'on' })], ['POST /login', box('session', { approve: '18' })], ['POST /login', box('session', { order_id: '18', status: 'closed' })],
    ['POST /login', { credentials: { email: 'a@example.com', password: 'x', clockIn: true } }], ['POST /login', { session: { email: 'a@example.com', password: 'x', close_order: 18 } }], ['POST /login', { auth: { email: 'a@example.com', password: 'x', shift: 'start' } }], ['POST /login', { username: 'dana', password: 'x', device: { id: 'a-1', closeOrder: 18 } }],
    ['POST /login', { credentials: { email: 'a@example.com', password: 'x' }, session: { deleteDrafts: true } }],
    /* the box of the person is none of the sign-in */
    ['POST /login', box('user', { update: '1' })], ['POST /login', box('user', { close: '1' })], ['POST /login', { user: { email: 'a@example.com', password: 'x', send: true } }], ['POST /login', { auth: { email: 'a@example.com', password: 'x', close: true } }],
  ], 'held beside');
  assert.equal(besideIt('POST /login', box('session', { start_shift: '1' })), 'held beside: session.start_shift=1');
  goesIn([
    ['POST /login', box('session', { remember_me: '1', otp: '123456', username: '', captcha: '7ab2', return_to: '/orders/18/close', authenticity_token: 'Ab3d' })], ['POST /login', box('user_session', { remember_me: '0', login: 'dana' })], ['POST /login', box('login', { persistent: '1', form_key: 'Ab3d', save: 'Sign in', submit: '' })], ['POST /login', box('session', { save: '1' })],
    ['POST /login', { session: { email: 'a@example.com', password: 'x', create: true, keep: true, start: true } }], ['POST /login', { credentials: { email: 'a@example.com', password: 'x', type: 'password', save: true } }], ['POST /login', { username: 'dana', password: 'x', device: { id: 'a-1', register: true, remember: true, trusted: true } }], ['POST /login', { username: 'dana', password: 'x', terms: { accept: true, version: 3 } }],
    ['POST /login', { auth: { email: 'a@example.com', password: 'x', createSession: true, rememberDevice: true, startPage: 'home', start_date: '2027-01-01' } }],
  ]);
});

test('a button beside a password says by its words what it does besides', () => {
  staysOut([
    ['POST /login', sent1({ start_shift: 'Start shift' })], ['POST /login', sent1({ start_shift: '' })], ['POST /login', sent1({ close_order: '' })], ['POST /login', sent1({ btnStartShift: 'Start shift' })], ['POST /login', sent1({ open_till: 'Open the till' })], ['POST /login', sent1({ clock_in: 'Clock in' })], ['POST /login', sent1({ start_break: 'צא להפסקה' })],
    ...['commit', 'submit', 'button', 'btnLogin', 'login', 'wp-submit'].map((k) => ['POST /login', sent1({ [k]: 'Sign in and clock in' })]), ...['Log in & start shift', 'Login + open till', 'Sign in, approve order', 'Start my shift', 'Clock in', 'login_and_start_shift', 'Log in and pay', 'Sign in and place order'].map((v) => ['POST /login', sent1({ commit: v })]),
    ...['כניסה והתחלת משמרת', 'התחבר ופתח קופה', 'התחברות והחתמת שעון', 'התחלת משמרת', 'Anmelden und Schicht beginnen', 'Einstempeln', 'Se connecter et pointer', 'Se connecter et ouvrir la caisse', 'Entrar y abrir caja', 'Войти и начать смену', 'تسجيل الدخول وبدء الوردية'].map((v) => ['POST /login', sent1({ commit: v })]),
    ['POST /login', sent1({ then: 'start_shift' })],
  ], 'held beside');
  /* where the button is the word by which the page says which of its acts is meant, it is held as one that is not known */
  for (const k of ['action', 'op']) assert.match(besideIt('POST /login', sent1({ [k]: 'Sign in and clock in' })), /^held/, k);
  goesIn([
    ...['Log in', 'Sign in', 'LOGIN', 'התחברות', 'התחבר', 'כניסה', 'כניסה למערכת', 'כניסת עובדים', 'כניסה לשעון הנוכחות', 'אישור', 'שלח', 'המשך', 'Anmelden', 'Einloggen', 'Se connecter', 'Connexion', 'Iniciar sesión', 'Iniciar sesión en la caja', 'Entrar', 'Accedi', 'Войти', 'تسجيل الدخول', 'Inloggen', 'Logga in', 'Giriş yap', '登录', 'OK', 'Go', 'Start', 'Submit', 'Enter', 'Continue', 'Next',
      'Log in and continue', 'Sign in and start shopping', 'Log in and remember me', 'Sign in to open orders', 'Log in to your account', 'Log in / Register', 'Sign in or create account', 'Log in to checkout', 'Continue to order', 'Save', 'Confirm', 'Login to the till', '1', '', 'true'].map((v) => ['POST /login', sent1({ commit: v })]),
    ...['submit', 'login', 'button', 'send', 'btnLogin', 'login_button', 'LoginButton', 'wp-submit', 'go', 'save', 'sign_in'].map((k) => ['POST /login', sent1({ [k]: '' })]), ...['Log in', 'התחברות', 'כניסה', 'Anmelden', 'Se connecter', 'Iniciar sesión', 'Войти', 'Login'].map((v) => ['POST /user/login', sent1({ op: v })]),
    ['POST /login', sent1({ order_id: '', shift: '', start_url: '', create_account: '', start_day: 'sunday', 'submit.x': '3', 'submit.y': '4' })], ['POST /login', { username: 'dana', password: 'x', start_shift: '', closeOrder: '' }],
  ]);
});

test('a name that speaks of signing in and of an act as well is an act', () => {
  const at = (more) => besideIt('POST /login', { username: 'dana', password: 'x', ...more });
  const acts = [{ login_clock_in: true }, { start_shift_on_login: true }, { signInAndOpenTill: 1 }, { loginCloseOrder: 18 }, { open_register_after_login: 'on' }, { session_start_shift: true }, { clockInWithLogin: true }, { login_create_account: true }, { on_login_approve_orders: true }, { assign_to_me: true }, { sign_contract: true }, { login_on_duty: true }, { device_start_shift: true }, { remember_clock_in: 1 }, { tokenCloseOrder: 18 }, { otp_close_order: 18 }, { start_shift_session: true }];
  assert.deepEqual(acts.filter((more) => !at(more).startsWith('held beside')).map(J), []);
  const honest = [{ login_start_page: 'dashboard' }, { submit_login: 1 }, { doLogin: true }, { login_submit: 'yes' }, { start_login: true }, { create_session: true }, { autoStartSession: true }, { closeOtherSessions: true }, { cancel_other_sessions: 1 }, { registerDevice: true }, { login_save_password: true }, { set_cookie: 1 }, { remember_me: true }, { keep_me_logged_in: 1 }, { keepMe: true }, { session_start: '2027-01-01T08:00:00Z' }, { login_start_time: '08:00' },
    { send_login_code: false }, { acceptTerms: true }, { accept_cookies: 1 }, { login_clock_in: false }, { start_shift_on_login: 0 }, { stay_signed_in: 'on' }, { loginAsAdmin: false }, { login_at_branch: 3 }, { session_save_path: '/tmp' }, { trustThisDevice: true }, { reset_password_hint: '' }, { sign: 'a3f1a3f1' }, { send_token_by_mail: 0 }, { open_session_in_new_tab: true }, { remember_last_order: true }, { device_token_issue_date: '2027-01-01' }, { set_session_token: 1 }, { rememberWorkDevice: true }];
  assert.deepEqual(honest.filter((more) => at(more) !== 'goes entry').map(J), []);
});

test('the question of the address says what a code is for, as the body does', () => {
  const ph = { phone: '050-0000123', code: '123456' };
  staysOut(['purpose=delete_account', 'parcel=18', 'orderId=18', 'reason=refund&order=18', 'delivered=1&parcel=18', 'action=close', 'type=phone_change', 'type=recovery', 'scope=withdraw', 'channel=delivery', 'x=1'].flatMap((q) => [[`POST /auth/confirm?${q}`, ph], [`POST /auth/verify-otp?${q}`, ph]]));
  staysOut([['POST /auth/verify-otp', { ...ph, scope: 'withdraw' }], ['POST /auth/verify-otp', { user: '18', otp: '1234', channel: 'delivery' }]]);
  goesIn(['next=%2Fcalls', 'redirect_uri=https%3A%2F%2Fp.example.com%2Fcb', 'client_id=web&state=Ab3d&scope=openid%20email', 'lang=he', 'step=2', 'type=signup', 'type=sms', 'type=email', 'returnTo=%2F', 'callbackUrl=%2F', 'channel=sms', 'purpose=login', 'utm_source=mail', 'locale=he-IL&theme=dark', 'v=2', 'tenant=garage', ''].map((q) => [`POST /auth/verify-otp${q ? `?${q}` : ''}`, ph]));
});

test('a sign-in that is made for somebody, one address for all acts, and a driver who comes on duty', () => {
  const graph = (name) => ['POST /graphql', { query: `mutation ($email: String!, $password: String!) { ${name}(email: $email, password: $password) { id } }`, variables: { email: 'a@example.com', password: 'x' } }];
  staysOut(['createUserLogin', 'staffLoginCreate', 'createMemberLogin', 'createUserAccountLogin', 'createLogin', 'createCustomerLogin'].map(graph));
  goesIn(['login', 'userLogin', 'loginUser', 'signIn', 'customerAccessTokenCreate', 'createAccessToken', 'createLoginToken', 'obtainJwtToken', 'tokenAuth', 'loginWithPassword'].map(graph));
  const one1 = (more, line = 'POST /index.php') => [line, sent1({ task: 'user.login', ...more })];
  staysOut([one1({ sub: 'close_order', order: '18' }), one1({ then: 'start_shift' }), one1({ id: '18', status: 'closed' }), one1({ booking_id: '5', state: 'cancelled' }), one1({ do: 'close', id: '18' })]);
  goesIn([one1({ option: 'com_users', Itemid: '101', return: 'aW5k' }), one1({ sub: 'login' }), one1({ state: 'Ab3dEf' }), one1({ id: '18' }), one1({ mode: 'login', step: '2' }), ['POST /login', { username: 'dana', password: 'x', id: 5, state: 'a3f1' }]]);
  /* whoever drives or answers calls gets work from the moment they say that they are there. Of whom nothing says that, it is only a word */
  staysOut([['POST /driver/session', { user: 'dana', password: 'x', vehicleId: 7, status: 'online' }], ['POST /api/courier/login', { user: 'dana', password: 'x', status: 'available' }], ['POST /login', { user: 'dana', password: 'x', extension: 204, agentStatus: 'ready' }]], 'held beside');
  goesIn([['POST /login', { username: 'dana', password: 'x', status: 'online' }], ['POST /driver/session', { user: 'dana', password: 'x', vehicleId: 7 }], ['POST /api/courier/login', { user: 'dana', password: 'x', vehicle_id: 7, status: 'offline' }]]);
});

test('a question that has a second button for what was ticked writes', () => {
  isHeld([['POST /orders/search', 'q=x&ids[]=18&bulk_action=close'], ['POST /orders/search', 'q=x&ids[]=18&delete='], ['POST /orders/search', 'q=x&ids[]=18&approve='], ['POST /orders/search', 'q=x&selected[]=18&with_selected=archive'], ['POST /orders/search', 'q=x&ids[]=18&close_orders=']]);
  goesAs('read', [['POST /orders/search', 'q=x&ids[]=18&bulk_action='], ['POST /orders/search', 'q=x&ids[]=18&bulk_action=-1&action2=-1'], ['POST /orders/search', 'q=x&delete=&update='], ['POST /orders/search', { q: 'x', ids: [18], delete: '' }], ['POST /orders/search', 'q=x&ids[]=18&search='], ['POST /orders/search', 'q=x&ids[]=18&submit=Search']]);
});

test('the same acts in the spellings that were left, and two honest sign-ins that were held', () => {
  staysOut([
    ['POST /login', sent1({ clockin: '1' })], ['POST /login', sent1({ clockin: 'Clock in' })], ['POST /login', sent1({ mode: 'clockin' })], ['POST /login?clockin=1', { username: 'dana', password: 'x' }], ['POST /login', sent1({ punchOut: '' })], ['POST /login', sent1({ start_shift: '2027-01-01' })],
    ['POST /login?order=18&status=closed', { username: 'dana', password: 'x' }], ['POST /sessions?order=18&status=closed', { username: 'dana', password: 'x' }], ['POST /login', sent1({ call: '18', stage: 'done' })], ['POST /customer/account/loginPost', 'login[username]=dana&login[password]=x&persistent_remember_me=on&newsletter=1'],
  ], 'held beside');
  goesIn([
    ['POST /login/index.php', sent1({ anchor: '', logintoken: 'Ab3dEf' })], ['POST /login_check', '_username=dana&_password=x&_csrf_token=Ab3dEf&_remember_me=on'], ['POST /api/login', { username: 'dana', password: 'x', register_id: 3, registerNumber: '3', shift: 'morning' }], ['POST /login', sent1({ start_day: '2027-01-01', order: '18' })], ['POST /login?order=18', { username: 'dana', password: 'x' }], ['POST /login', sent1({ checkout: '1' })],
  ]);
  staysOut([['POST /login/index.php', sent1({ logintoken: 'Ab3dEf', start_shift: '1' })], ['POST /shift/start/login/index.php', sent1({ logintoken: 'Ab3dEf' })], ['POST /orders/close/login/check', sent1({ logintoken: 'Ab3dEf' })], ['POST /orders/index.php', sent1({ logintoken: 'Ab3dEf' })]]);
  isHeld(['close=Close', 'close=', 'send=', 'submit=Delete+selected', 'submit=Close+selected', 'commit=Approve', 'bulk=close', 'assign_to=7', 'new_status=closed', 'status_to=closed', 'btnArchive=Archive'].map((more) => ['POST /orders/search', `q=x&ids[]=18&${more}`]));
  goesAs('read', ['close=', 'send=', 'submit=Search', 'submit=Go', 'ids[]=18&submit=Show', 'ids[]=18&order=', 'ids[]=18&order=date', 'ids[]=18&open=', 'ids[]=18&assigned_to=7', 'ids[]=18&status=closed', 'ids[]=18&commit=Filter', 'ids[]=18&submit='].map((more) => ['POST /orders/search', `q=x&${more}`]));
});

test('a form whose first name has plain brackets, as a script sends it, is read like one that a browser wrote', () => {
  isHeld([['POST /login', 'order[id]=18&order[status]=closed'], ['POST /login', 'start[shift]=1'], ['POST /login', 'session[email]=a@example.com&session[password]=x&session[start_shift]=1'], ['POST /orders/search', 'order[status]=closed&set[status]=closed']]);
  goesIn([['POST /login', 'session[email]=a@example.com&session[password]=x&session[remember_me]=1'], ['POST /customer/account/loginPost', 'login[username]=dana&login[password]=x']]);
  goesAs('read', [['POST /orders/search', 'filter[status]=closed&page[number]=2']]); goesAs('basket', [['POST /cart/add', 'items[0][id]=18&items[0][quantity]=1']]);
});

/* The third look: honest sign-ins that the second round had shut out, and what went through its openings */
test('the basket of a guest, the days of a stay and what the app does for itself go with a sign-in', () => {
  const at = (more) => ['POST /login', sent1(more)];
  goesIn([
    ...['merge_cart', 'mergeCart', 'merge_guest_cart', 'mergeBasket', 'transferCart', 'sync_cart', 'switch_account', 'enable_notifications', 'close_popup', 'open_popup', 'close_modal', 'link_account', 'open_in_app', 'update_last_login', 'updateLastSeen', 'sync', 'auto_sync', 'clear_cache', 'renew', 'reset'].map((k) => at({ [k]: '1' })),
    at({ checkin: '2027-01-05', checkout: '2027-01-08' }), at({ check_in: '05/01/2027', check_out: '08/01/2027' }), ['POST /login', { username: 'dana', password: 'x', mergeCart: true, checkIn: '2027-01-05' }],
    ...[{ trustDevice: true }, { rememberDevice: true, fcmToken: 'a3f1' }, { sessionId: 'a3f1', pushToken: 'b2' }].map((more) => ['POST /auth/verify-otp', { phone: '050-0000123', code: '123456', ...more }]),
    ['POST /courier/session', { username: 'dana', password: 'x', platform: 'android', pushToken: 'a3f1' }],
  ]);
  staysOut([at({ submit_cart: '1' }), at({ convertCart: '1' }), at({ order_cart: '1' }), at({ delete_account: '1' }), at({ create_account: '1' }), at({ send_notifications: '1' }), at({ checkin: '1' }), at({ sync_orders: '1' }), at({ close_order: '1', merge_cart: '1' })]);
  staysOut([['POST /auth/verify-otp', { phone: '050-0000123', code: '123456', transactionId: 'a3f1' }], ['POST /auth/verify-otp', { phone: '050-0000123', code: '123456', requestId: '18' }], ['POST /courier/session', { username: 'dana', password: 'x', status: 'online' }]]);
  goesAs('read', [['POST /orders/search', 'q=x&rows=25&assign_to=7'], ['POST /orders/search', 'q=x&rows=20&submit=Open+orders'], ['POST /orders/search', 'q=x&id=18&button=Print'], ['POST /products/filter', { category: 3, inStock: true, onSale: true, sort: 'price' }], ['POST /products/filter', { on_sale: true }]]);
  isHeld([['POST /orders/search', 'q=x&rows[]=18&assign_to=7'], ['POST /orders/search', 'q=x&ids[]=18&assign_to=7'], ['POST /calls/filter', { onSave: true }]]);
});

test('a button with a number, with two names, and a shift that one enters', () => {
  staysOut(['Sign in and close order 18', 'Log in and accept job #18', 'Login / Clock in', 'Login | Start shift', 'Clock in / Log in', 'כניסה למשמרת', 'כניסה ואישור הגעה', 'כניסה וחתימה על המסמך'].map((v) => ['POST /login', sent1({ commit: v })]), 'held beside');
  goesIn(['Login / Register', 'Log in / Check in', 'Sign in or open account', 'Login 2', 'Step 2', 'כניסה למערכת המשמרות', 'כניסה לשעון הנוכחות', 'כניסה ואישור התנאים', 'כניסה לחתימה'].map((v) => ['POST /login', sent1({ commit: v })]));
});

test('the number of a till says where somebody works, and not that it is opened, closed or counted', () => {
  staysOut([...[{ opening_cash: '200' }, { z_report: '1' }, { status: 'open' }, { float: '200' }].map((more) => ['POST /login', sent1({ register_id: '3', ...more })]), ['POST /login', sent1({ till_id: '3', status: 'closed' })], ['POST /login', sent1({ close_register_id: '3' })], ['POST /login', { username: 'dana', password: 'x', openingCash: 200 }],
    ['POST /login', sent1({ register_name: 'Noa', email: 'a@example.com' })], ['POST /login', sent1({ register_code: 'new' })]]);
  goesIn([['POST /login', sent1({ register_id: '3' })], ['POST /login', sent1({ registerNumber: '3', till: '3' })], ['POST /login', sent1({ open_register_id: '3' })], ['POST /login', sent1({ register_id: '3', status: 'ok' })]]);
  /* an act under a name of another language, where "log in" is told in it */
  staysOut([['POST /login', sent1({ op: 'entrar', accion: 'cerrar_caja' })], ['POST /login', sent1({ op: 'entrar', op2: 'cerrar caja' })], ['POST /login', sent1({ op: 'вход', заказ: '18', статус: 'закрыт' })], ['POST /login', sent1({ op: 'כניסה', הזמנה: '18', סטטוס: 'סגור' })], ['POST /login', sent1({ פעולה: 'פתיחת משמרת' })]]);
  /* values that nobody knows go along only where nothing but doors stands before "login" */
  staysOut([['POST /booking/login/process', sent1({ slot: '18', date: '2027-01-05' })], ['POST /delivery/login/submit', sent1({ parcel: '18', delivered: '1' })], ['POST /tickets/login/check', sent1({ seat: '18' })]]);
  goesIn([['POST /login/index.php', sent1({ anchor: '', logintoken: 'Ab3dEf' })], ['POST /moodle/login/index.php', sent1({ anchor: '', logintoken: 'Ab3dEf' })], ['POST /api/v1/login/check', { username: 'dana', password: 'x', deviceModel: 'x' }], ['POST /he/login/index.php', sent1({ logintoken: 'Ab3dEf' })]]);
});

test('a question that carries an act or an object of changes writes, wherever it is asked', () => {
  isHeld([
    ['POST /orders/search', { id: 18, set: { status: 'closed' } }], ['POST /orders/search', { status: 'open', update: { status: 'closed' } }], ['POST /orders/search', { id: 18, $set: { 'order.status': 'closed' } }], ['POST /filter', { delete: [18] }], ['POST /filter', 'delete%5B%5D=18'], ['POST /calls/filter', { closeCall: 18 }],
    ['POST /search', { q: 'x', subscribe: 'a@example.com' }], ['POST /api/search', { q: 'x', saveAs: 'my list' }], ['POST /api/search', { q: 'x', save_as: 'mine' }], ['POST /search', { q: 'x', subscribe: true }], ['POST /api/calls/search', { text: 'dana', assign: 5 }], ['POST /api/calls/search', { text: 'dana', set_status: 'closed' }], ['POST /api/calls/search', { text: 'dana', markAsRead: true }], ['POST /api/calls/search', { text: 'dana', changes: { status: 'closed' } }],
    ['POST /api/calls/search', { filter: { status: 'open' }, patch: { status: 'closed' } }], ['POST /api/calls/lookup', { phone: '050', book: true }], ['POST /api/calls/lookup', { phone: '050', deleteCall: { id: 18 } }], ['POST /api/calls/search?cancel=18', { text: 'dana' }],
    ['POST /shipping/calculate', { zip: '1', book: true }], ['POST /shipping/calculate', { zip: '1', reserve: true }], ['POST /delivery/estimate', { zip: '1', dispatch: 18 }], ['POST /price/calculate', { items: [{ id: 18 }], update: { price: 90 } }],
    ['POST /rest/v1/rpc/get_orders', { close: true }], ['POST /rest/v1/rpc/search_orders', { p_id: 18, p_set: { status: 'closed' } }], ['POST /orders/_search', { query: { match_all: {} }, update: { status: 'closed' } }],
  ]);
});

test('a filter that is called by such a word, a table that asks for its lines and the languages of the stores of data stay questions', () => {
  goesAs('read', [
    ['POST /users/search', { subscribed: true }], ['POST /calls/search', { deleted: false }], ['POST /calls/search', { deleted: 'only', archived: 'with' }], ['POST /calls/search', { delete: false, set: null, update: '' }], ['POST /calls/filter', { closed: true, booked: 'yes', saved: false }],
    /* a table of DataTables, of ag-Grid, of a list that is dragged */
    ['POST /calls/search', { draw: 1, start: 0, length: 10, order: [{ column: 2, dir: 'asc' }], columns: [{ data: 'id', name: '', searchable: true, orderable: true, search: { value: '', regex: false } }], search: { value: 'dana', regex: false } }],
    ['POST /calls/filter', 'draw=1&start=0&length=10&order%5B0%5D%5Bcolumn%5D=2&order%5B0%5D%5Bdir%5D=asc&search%5Bvalue%5D=dana&search%5Bregex%5D=false'], ['POST /calls/search', { startRow: 0, endRow: 100, filterModel: { status: { type: 'set', values: ['open'] } }, sortModel: [{ colId: 'date', sort: 'asc' }] }],
    ['POST /calls/search', { order: 'date', start: 20, limit: 20, order_by: 'date', open: true }], ['POST /calls/search', { start: '2027-01-01', end: '2027-01-31', startDate: '2027-01-01', create_date: '2027-01-05', close_reason: 'price' }], ['POST /calls/search', { updated: { from: '2027-01-01', to: '2027-01-31' } }], ['POST /calls/search', { update: { from: '2027-01-01', to: '2027-01-31' } }],
    /* things that are called by a word that also acts */
    ['POST /library/search', { book: 18, set: 'winter', issue: 4, record: 'a-1' }], ['POST /posts/search', { post: 18, share: 5, call: '18', charge: 40 }], ['POST /hotels/search', { check_in: '2027-02-01', check_out: '2027-02-03', guests: 2, book_type: 'room' }], ['POST /calls/search', { orderId: 18, ship_to: 'north', return_to: '/calls' }],
    /* columns that stand inside of what is asked */
    ['POST /calls/search', { where: { delete: 'x', set: { equals: 'a' }, assign: 5 } }], ['POST /calls/search', { filters: { cancel: 'x', update: { gte: '2027-01-01' } } }], ['POST /orders/_search', { query: { bool: { must: [{ term: { set: 'a' } }, { match: { create: 'dana' } }] } }, sort: [{ update: 'desc' }], aggs: { cancel: { terms: { field: 'cancel' } } }, post_filter: { term: { open: true } } }],
    ['POST /web/dataset/call_kw/repair.order/search_read', { params: { model: 'repair.order', method: 'search_read', args: [], kwargs: { domain: [['state', '=', 'draft']], fields: ['name', 'create_date', 'write_date'], limit: 80, order: 'create_date desc' } } }],
    ['POST /indexes/products/search', { q: 'x', filter: 'set = winter', facets: ['book'] }], ['POST /products/filter', { finish: 'matte', append: ['price'] }], ['POST /price/calculate', { sum: 40, convert: 'USD' }], ['POST /shipping/calculate', { zip: '1', items: [{ id: 18, quantity: 2 }], express: true }], ['POST /price/calculate', { product: 18, options: { set: 4 }, start: '2027-01-01', end: '2027-01-03' }], ['POST /delivery/estimate', { zip: '1', orderId: 18 }],
    ['POST /rest/v1/rpc/search_orders', { p_text: 'dana', p_open: true, p_order: 'date', p_start: 0 }], ['POST /rest/v1/rpc/get_orders', {}], ['POST /search', 'q=close+order+18&submit=Search'], ['POST /search', { q: 'delete' }],
  ]);
});

test('one word of an act with a number beside it is an act on that record', () => {
  staysOut([
    ...['Sign in and approve 18', 'Sign in and cancel 1042', 'Log in and reject #18', 'Sign in and delete 18', 'Sign in and close 18', 'Sign in and accept 18', 'Log in and confirm 1042'].map((v) => ['POST /login', sent1({ commit: v })]),
    ['POST /login', sent1({ next_action: 'approve_18' })], ['POST /login', sent1({ then: 'cancel-1042' })], ['POST /login', { username: 'dana', password: 'x', then: 'close-18' }], ['POST /login', sent1({ login_and_approve_18: '1' })],
    ...['Login / Approve 18', 'כניסה ואישור 18', 'כניסה וביטול 1042', 'התחברות ואישור בקשה 18'].map((v) => ['POST /login', sent1({ commit: v })]),
  ]);
  goesIn(['Sign in', 'Step 2', 'Login 2', 'Continue 2', 'Sign in with 2 factors', 'Next', 'כניסה 2', 'כניסה למשתמש 2', 'Login / Step 2'].map((v) => ['POST /login', sent1({ commit: v })]));
});

test('"rows" is the length of a page where it stands once with a small number, and ticked records otherwise', () => {
  isHeld([
    ['POST /calls/search', 'rows=18&rows=19&new_status=closed'], ['POST /calls/search', { rows: [18, 19], newStatus: 'closed' }], ['POST /orders/search', 'row=18&assign_to=7'], ['POST /orders/search', { rows: [{ id: 18 }], assignTo: 7 }], ['POST /orders/search', 'rows=ORD-18&submit=Cancel'], ['POST /orders/search', 'selected_rows=18&submit=Close'], ['POST /orders/search', 'ids=18&commit=Print+and+order'], ['POST /orders/search', 'ids=18&commit=Print+and+refund+now'], ['POST /orders/search', 'ids=18&commit=Print+and+approve'], ['POST /orders/search', 'selected_rows[]=18&submit=Close'], ['POST /orders/search', 'rows[18][on]=1&submit=Close'],
    ['POST /orders/search', 'ids[]=18&ids[]=19&submit=Print+and+ship+selected'], ['POST /orders/search', 'ids[]=18&ids[]=19&submit=Print+%26+ship+all'],
  ]);
  goesAs('read', [['POST /orders/search', 'q=dana&rows=25'], ['POST /orders/search', { q: 'dana', rows: 50, page: 2 }], ['POST /orders/search', 'ids[]=18&ids[]=19&submit=Print+selected'], ['POST /orders/search', 'ids[]=18&submit=Print']]);
});

test('a name of the sign-in itself goes as a whole and with a plain yes, and not because of its first word and its last', () => {
  staysOut([
    ...['close_shift_and_clear_cache', 'update_order_and_clear_cart', 'link_bank_account', 'link_customer_account', 'connect_bank_account', 'enable_customer_notifications', 'enable_sms_notifications'].map((name) => ['POST /login', sent1({ [name]: '1' })]),
    ['POST /login', { username: 'dana', password: 'x', closeDayAndSyncApp: true }], ['POST /patron/login', sent1({ renew: 'all' })], ['POST /patron/login', sent1({ renew: '30021' })], ['POST /patron/login', { username: 'dana', password: 'x', renew: ['18', '19'] }], ['POST /login', sent1({ reset: 'all' })], ['POST /login', sent1({ sync: 'orders' })],
  ]);
  goesIn([...['merge_cart', 'merge_guest_cart', 'sync_wishlist', 'keep_basket', 'link_account', 'enable_notifications', 'enable_push_notifications', 'clear_cache', 'update_last_seen', 'sync', 'auto_sync', 'renew'].map((name) => ['POST /login', sent1({ [name]: '1' })]), ['POST /api/login', { username: 'dana', password: 'x', mergeCart: true, trustDevice: true }]]);
});

test('whoever is on the road or at a till comes in by a password and what says who and from where, and by nothing else', () => {
  isHeld([['POST /cashier/end-session', {}], ['POST /cashier/sessions', { username: 'dana', password: 'x', cash: 200 }], ['POST /courier/session', { username: 'dana', password: 'x', online: true }], ['POST /technician/sessions', { username: 'dana', password: 'x', job_id: 18 }], ['POST /courier/login', { phone: '050-0000123' }]]);
  goesIn([['POST /courier/session', { username: 'dana', password: 'x' }], ['POST /courier/session', { email: 'dana@example.com', password: 'x', platform: 'ios', deviceToken: 'x1' }], ['POST /cashier/login', sent1({})], ['POST /technician/login', { username: 'dana', password: 'x' }]]);
});

test('a check-in with an hour is a clock, and one of a stay has its other end beside it', () => {
  staysOut([['POST /web/login', { username: 'dana', password: 'x', check_in: '2027-01-05T08:02:11' }], ['POST /web/login', { username: 'dana', password: 'x', attendance: { check_in: '2027-01-05T08:02:11' } }], ['POST /web/login', { username: 'dana', password: 'x', check_out: '2027-01-05 17:02' }], ['POST /login', sent1({ room_id: '204', checkin: '2027-01-05', checkout: '2027-01-08', commit: 'Sign in and book' })], ['POST /login', sent1({ room_id: '204', arrival: '2027-01-05', departure: '2027-01-08', commit: 'Log in & reserve now' })]]);
  goesIn([['POST /login', sent1({ checkin: '2027-01-05', checkout: '2027-01-08' })], ['POST /login', { username: 'dana', password: 'x', check_in: '2027-01-05T14:00', check_out: '2027-01-08T11:00' }], ['POST /login', sent1({ check_in: '2027-01-05' })]]);
});

test('the number of a session beside a code may be that of a visit, and only a long one is of the sign-in', () => {
  isHeld([['POST /otp/verify', { phone: '050-0000123', code: '123456', sessionId: 18 }], ['POST /auth/verify-otp', { phone: '050-0000123', code: '123456', session_id: 4821 }]]);
  goesIn([['POST /auth/verify-otp', { phone: '050-0000123', code: '123456', sessionId: '6f1c2e0a-1b2c-4d5e-8f90-a1b2c3d4e5f6' }]]);
});

test('what was counted in a till beside its number opens it', () => {
  staysOut([{ cash_count: '200' }, { amount: '200' }, { initial_cash: '200' }, { cash_float: '200' }, { opened: 'true' }, { mode: 'open' }, { action_type: 'open' }].map((more) => ['POST /login', sent1({ register_id: '3', ...more })]));
  /* the drawer of a till, and no drawer of the page */
  staysOut([['POST /login', sent1({ open_drawer: '1' })], ['POST /cashier/login', { username: 'dana', password: 'x', openDrawer: true }], ['POST /login', sent1({ close_drawer: '1' })]]);
  staysOut([['POST /cashier/login', { pin: '1234', cash: 200 }], ['POST /cashier/login', { pin: '1234', register_id: 3, cash: 200 }]]);
  goesIn([['POST /login', sent1({ register_id: '3', mode: 'pin' })], ['POST /cashier/login', { pin: '1234' }], ['POST /cashier/login', { pin: '1234', register_id: 3 }]]);
});
