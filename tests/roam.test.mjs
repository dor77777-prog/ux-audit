// What `roam` decides without a browser: which addresses are of one kind, which links do something, which words are raw, and how signs are told.
import test from 'node:test';
import assert from 'node:assert/strict';

const { shape, addressOf, actsOf, kindOf, nextOf, rawIn, findings, group, table, beside } = await import('../skills/ux-audit/scripts/lib/person/signs.mjs');

test('addresses with a number or a long code are of one kind', () => {
  assert.equal(kindOf('http://a.example/calls/7'), kindOf('http://a.example/calls/8'));
  assert.equal(kindOf('http://a.example/o/6f1c2a52-9a1e-4f0e-8a51-0c3b7c1d2e3f/edit'), '/o/:id/edit');
  assert.equal(kindOf('http://a.example/list?page=2&state=open'), '/list?page&state');
  assert.equal(kindOf('http://a.example/#/calls/7'), '/#/calls/:id');
  assert.notEqual(kindOf('http://a.example/calls'), kindOf('http://a.example/users'));
});

test('an address after # is a page only when it is a route', () => {
  assert.equal(addressOf('http://a.example/p#/calls'), 'http://a.example/p#/calls');
  assert.equal(addressOf('http://a.example/p#top'), 'http://a.example/p');
});

test('one of each kind comes before a second of the same kind', () => {
  const at = (path) => ({ url: `http://a.example${path}` });
  assert.equal(nextOf([at('/calls/8'), at('/users')], new Map([['/calls/:id', 1]])), 1);
  assert.equal(nextOf([at('/calls/8'), at('/calls/9')], new Map([['/calls/:id', 1]])), 0);
});

test('a link whose words or address do something is not opened', () => {
  for (const [words, path] of [['Sign out', '/bye'], ['', '/logout'], ['Delete my account', '/a'], ['Cancel', '/o/3'], ['Export', '/x'], ['', '/orders/3/approve'], ['התנתק', '/a'], ['מחק', '/a'], ['ביטול הזמנה', '/a'], ['', '/report.csv'], ['Next', '/a?action=close']]) assert.ok(actsOf({ words, url: `http://a.example${path}` }), `${words} ${path}`);
  for (const [words, path] of [['Closed calls', '/calls/closed'], ['Approvals', '/approvals'], ['Payments', '/payments'], ['אישורים', '/a'], ['Sender', '/senders'], ['הל שלם החל מ־₪38', '/#/p/8']]) assert.equal(actsOf({ words, url: `http://a.example${path}` }), null, `${words} ${path}`);
});

test('raw things count only as a whole word or value of their own', () => {
  const of = (text) => rawIn(text).map((r) => r.what);
  for (const [text, what] of [['undefined', 'undefined'], ['Total: NaN ₪', 'NaN'], ['[object Object]', '[object Object]'], ['Due Invalid Date', 'Invalid Date'], ['Hi {{name}}', '{{name}}'], ['You have %s calls', '%s'], ['menu.title', 'menu.title'], ['orders.empty_state', 'orders.empty_state']]) assert.deepEqual(of(text), [what], text);
  for (const text of ['undefined.js', 'see nan@example.com', 'https://a.example/undefined', 'Nan Fineman', 'dana.levi', 'example.co.il', 'www.example.com', 'report.final.pdf', 'version 2.0.1', 'e.g.', '50% sale', 'app.go', 'home.tmpl', 'settings.yaml', 'errors.log', 'user_model.rb', 'docker_compose.yml', 'In this language a name that was never given a value is undefined, and reading it is allowed', 'node.js']) assert.deepEqual(of(text), [], text);
});

const look = (more = {}) => ({ url: 'http://a.example/x', status: 200, texts: ['A page'], title: 'A', links: [], bad: [], errors: [], held: 0, broken: [], empty: false, waiting: false, sideways: false, pale: [], cut: [], over: [], nameless: [], small: [], dead: [], dir: 'ltr', lang: 'en', took: 300, ...more });
const whats = (signs, hard) => signs.filter((s) => s.hard === hard).map((s) => s.sign);

test('a page with nothing wrong gives no sign', () => assert.deepEqual(findings(look()), []));

test('each hard sign', () => {
  for (const [sign, more] of [['error', { status: 500 }], ['nothing', { status: 404 }], ['part', { bad: [{ status: 500, url: 'http://a.example/api/x', type: 'fetch' }] }], ['script', { errors: [{ text: 'x is not a function', other: false }] }], ['picture', { broken: ['/a.png'] }], ['raw', { texts: ['NaN'] }], ['empty', { empty: true, texts: [] }], ['waiting', { waiting: true }], ['wide', { sideways: true }]]) assert.deepEqual(whats(findings(look(more)), true), [sign], sign);
});

test('what may come of what the check itself held is weak', () => {
  const signs = findings(look({ held: 1, errors: [{ text: 'gtag is not defined', other: false }] }));
  assert.deepEqual([whats(signs, true), whats(signs, false)], [[], ['script']]);
  assert.deepEqual(findings(look({ errors: [{ text: 'boom', other: true }] })).filter((s) => s.hard), []);
  assert.deepEqual(findings(look({ bad: [{ status: 404, url: 'http://a.example/favicon.ico', type: 'other' }] })), []);
});

test('weak signs', () => {
  const signs = findings(look({ pale: ['grey (2.1)'], cut: ['A long'], over: ['Save'], nameless: ['button'], small: ['x'], dead: ['More'], took: 4000, url: 'http://a.example/x?mail=a@example.com' }));
  assert.deepEqual(whats(signs, false).sort(), ['address', 'cut', 'dead', 'nameless', 'over', 'pale', 'slow', 'small']);
});

test('the same sign on many pages is one line, and keeps its number', () => {
  const pages = [1, 2, 3, 4, 5].map((n) => ({ url: `http://a.example/p/${n}`, signs: findings(look({ texts: ['NaN'] })) }));
  const lines = group(pages);
  assert.equal(lines.length, 1);
  assert.deepEqual([lines[0].id, lines[0].pages, lines[0].first.length], ['D1', 5, 3]);
  const more = group([{ url: 'http://a.example/q', signs: findings(look({ status: 500 })) }, ...pages], lines);
  assert.deepEqual(more.map((l) => [l.id, l.sign]), [['D1', 'raw'], ['D2', 'error']]);
});

test('a direction or a language unlike the rest is weak', () => {
  const pages = ['rtl', 'rtl', 'rtl', 'ltr'].map((dir, i) => ({ url: `http://a.example/${i}`, dir, lang: 'he', signs: [] }));
  assert.deepEqual(group(pages).map((l) => [l.sign, l.pages, l.hard]), [['direction', 1, false]]);
});

test('the table is short, and says the ceiling', () => {
  const pages = Array.from({ length: 300 }, (_, i) => ({ url: `http://a.example/p/${i}`, kind: '/p/:id', signs: findings(look({ texts: [`k${i}.title`] })) }));
  const said = table({ pages, lines: group(pages), skipped: Array.from({ length: 200 }, (_, i) => ({ url: `http://a.example/delete/${i}`, words: 'Delete', why: 'delete' })), queue: [{ url: 'http://a.example/p/998' }, { url: 'http://a.example/p/999' }], most: 300, member: 'dana', file: 'f.json' });
  assert.ok(said.length <= 100, `${said.length}`);
  assert.match(said.join('\n'), /300 pages of 1 kind/);
  assert.match(said.join('\n'), /the ceiling of 300 was reached.*1 kind/);
});

test('two members held against each other', () => {
  const list = (...paths) => ({ pages: paths.map((p) => ({ url: `http://a.example${p}` })), skipped: [], queue: [] });
  const said = beside('a', list('/', '/admin'), 'b', list('/', '/mine')).join('\n');
  assert.match(said, /only a reaches[\s\S]*\/admin[\s\S]*only b reaches[\s\S]*\/mine/);
});

test('the file of a table has the one shape of the four commands', () => {
  const pages = [1, 2].map((n) => ({ url: `http://a.example/p/${n}`, signs: findings(look({ texts: ['NaN'], small: [`b${n}`], pale: ['x'] })) }));
  const lines = group(pages);
  lines[0].picture = '/run/shots/roam-a-D1.png';
  const { differs, look: weak } = shape(lines, '/run');
  assert.deepEqual(differs, [{ n: 'D1', says: '"NaN" among the words (2 pages: /p/1 /p/2)', picture: 'shots/roam-a-D1.png' }]);
  assert.deepEqual(weak.map((l) => l.n), ['L1', 'L2']);
  assert.match(weak[1].says, /too small for a finger: b1.*2 pages/);
});

test('undefined inside words that somebody wrote is only something to look at', () => {
  for (const text of ['Fix undefined variable', 'NaN in totals', 'Hello undefined']) assert.deepEqual(findings(look({ texts: [text] })).map((s) => [s.sign, s.hard]), [['raw', false]], text);
  for (const text of ['undefined', '(NaN)', 'Total: NaN', '₪NaN', 'NaN ₪', 'Name: undefined']) assert.deepEqual(whats(findings(look({ texts: [text] })), true), ['raw'], text);
});

test('a part that is not for this visitor is weak', () => {
  for (const status of [401, 403]) assert.deepEqual(findings(look({ bad: [{ status, url: 'http://a.example/api/me', type: 'fetch' }] })).map((s) => [s.sign, s.hard]), [['part', false]]);
});

test('beside: what waits or was not opened for one is not said to be the other\'s alone, and a kind comes first', () => {
  const list = (paths, more = {}) => ({ pages: paths.map((p) => ({ url: `http://a.example${p}` })), skipped: [], queue: [], ...more });
  const said = beside('a', list(['/', '/x', '/y', '/admin/7']), 'b', list(['/'], { queue: [{ url: 'http://a.example/x' }], skipped: [{ url: 'http://a.example/y' }] })).join('\n');
  assert.doesNotMatch(said, /\/x|\/y/);
  assert.match(said, /only a reaches[^\n]*1 kind[\s\S]*\/admin\/7/);
});
