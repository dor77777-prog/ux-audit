// What could be done in the product and what nobody did: how it is kept, counted, joined and named. No browser: what a page showed is written here as the page would tell it.
import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { actsIn, askedOf, EVERY, ROUTES, spread } from '../skills/ux-audit/scripts/lib/acts.mjs';
import { actsCommand } from '../skills/ux-audit/scripts/lib/acts-words.mjs';
import { added, kindOfValue, leaves, roleFrom, screenOf } from '../skills/ux-audit/scripts/lib/person/acts.mjs';

const at = (path) => `http://localhost:4870${path}`;
const c = (kind, words, more = {}) => ({ kind, words, place: 'main', ...more });
const act = (words, more) => c('act', words, more), field = (words, more) => c('field', words, { name: words.toLowerCase(), ...more }), link = (words, to, more) => c('link', words, { to: at(to), ...more });
const look = (path, controls, windows = []) => ({ controls: { url: at(path), controls, windows } });
const did = (path, how, hit, more = {}) => ({ how, url: at(path), hit, windows: [], ...more });
/** A run whose members saw and did these: { desk: [[page, [acts]], …] }. A name "desk.anna" is anna who came in as desk. */
function run(t, members, { files = {}, real } = {}) {
  const folder = mkdtempSync(path.join(tmpdir(), 'ux-acts-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  mkdirSync(path.join(folder, 'acts'));
  const write = (name, data) => { mkdirSync(path.dirname(path.join(folder, name)), { recursive: true }); writeFileSync(path.join(folder, name), JSON.stringify(data)); };
  const more = (who, steps) => {
    const [role, member = role] = who.split('.'), file = path.join(folder, 'acts', `${member}.json`), book = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { member, role, screens: {} };
    for (const [page, acted = []] of steps) added(book, { ...page, acted }, { real });
    writeFileSync(file, JSON.stringify(book));
    return book;
  };
  const books = Object.fromEntries(Object.entries(members).map(([who, steps]) => [who, more(who, steps)]));
  for (const [name, data] of Object.entries(files)) write(name, data);
  return { folder, books, more, write, acts: (o) => actsIn(folder, o), says: (o) => actsCommand(folder, o), line: (screen, why) => actsIn(folder).screens.find((s) => s.screen === screen)?.lines.find((l) => l.why === why) };
}
const words = (line) => line?.things.map((x) => x.c.words) ?? null;

test('what is typed is ordinary or odd, by the field that it goes into', () => {
  const kinds = (list, type) => list.map((x) => kindOfValue(x, type));
  assert.deepEqual(kinds(['a plain note', 'הערה רגילה', "45 דק'", '12', '050-0000123', 'Dana Cohen, 3rd floor', "it's ready and it can't wait for tomorrow", '2.5']), Array(8).fill('ordinary'));
  assert.deepEqual(kinds(['', '   ', ' x', 'x'.repeat(100), '<b>x</b>', '😀 hello', "O'Brien", "ז'אן", 'Zoë', '-3', '0', '1,200', 'Привет']), Array(13).fill('odd'));
  assert.deepEqual([...kinds(['12', '3', '450'], 'number'), ...kinds(['12.5', '99999999', 'abc'], 'number')], ['ordinary', 'ordinary', 'ordinary', 'odd', 'odd', 'odd']);
  assert.deepEqual([kindOfValue('desk@example.com', 'email'), kindOfValue('desk@', 'email'), kindOfValue('050-0000123', 'tel'), kindOfValue('123', 'tel'), kindOfValue('31/02/2027', 'date'), kindOfValue('02/03/2027', 'date')], ['ordinary', 'odd', 'ordinary', 'odd', 'odd', 'ordinary']);
});

test('a screen is its address without the record, what narrows it and the page of the list', () => {
  assert.deepEqual(['/orders/1042?tab=notes', '/orders?state=open&page=2', '/#/orders/77?x=1', '/index.php?page=orders&id=3', '/?view=board', '/orders?view=board', '/'].map((p) => screenOf(at(p))),
    ['/orders/#', '/orders', '/#/orders/#', '/index.php?page=orders', '/?view=board', '/orders', '/']);
  assert.equal(screenOf(at('/%D7%AA%D7%9C%D7%9E%D7%99%D7%93%D7%99%D7%9D/1042?q=%D7%A2')), '/תלמידים/#', 'in the letters of its people');
  assert.deepEqual([roleFrom('states/desk.json'), roleFrom('C/x/front desk.json'), roleFrom(undefined)], ['desk', 'front desk', undefined]);
  assert.deepEqual([{ words: 'Cancel' }, { words: 'ביטול' }, { words: '×' }, { words: '', nameless: true }, { words: 'Keep editing' }, { words: 'להשאיר פתוח' }, { words: 'Leave page' }, { words: 'Cancel the order' }, { words: 'Close order' }, { words: 'Save' }].map(leaves), [true, true, true, true, true, true, false, false, false, false]);
});

test('a control is kept once for each screen, and what was done is counted with it; no number of a record is in the file', (t) => {
  const pin = act('Pin'), { books } = run(t, { desk: [[look('/orders/1042', [pin, act('Close order')])], [look('/orders/1042', [pin]), [did('/orders/1042', 'mouse', pin)]], [look('/orders/77', [pin]), [did('/orders/77', 'key', pin, { key: 'Enter' }), did('/orders/77', 'twice', pin)]]] });
  assert.deepEqual(Object.keys(books.desk.screens), ['/orders/#']);
  assert.deepEqual(Object.values(books.desk.screens['/orders/#'].controls).map((x) => [x.words, x.used]), [['Pin', { mouse: 2, key: 1, twice: 1 }], ['Close order', undefined]]);
  assert.doesNotMatch(JSON.stringify(books.desk.screens), /1042|77/);
});

test('the share, and what is left by its kind', (t) => {
  const page = [act('Pin'), act('Close order'), field('Note'), field('Price', { type: 'number' }), c('tick', 'Urgent'), act('More', { opens: 'menu' }), c('act', 'Archive', { menu: 'More', folded: true }), link('Orders', '/orders')];
  const { acts, line } = run(t, { desk: [[look('/orders/1042', page), [did('/orders/1042', 'mouse', page[0]), did('/orders/1042', 'type', page[2], { holds: 'ordinary' }), did('/orders/1042', 'type', page[3], { holds: 'odd' })]]] });
  const all = acts();
  assert.deepEqual([all.done, all.of, all.parts], [2, 7, { press: [1, 3], odd: [1, 2], choose: [0, 1], menu: [0, 1] }]);
  assert.deepEqual([words(line('/orders/#', 'press')), words(line('/orders/#', 'odd')), words(line('/orders/#', 'choose')), words(line('/orders/#', 'menu'))], [['Close order', 'Archive'], ['Note'], ['Urgent'], ['More']]);
  assert.deepEqual(all.links, [0, 1], 'a link to another page is counted apart');
  assert.equal(all.screens[0].lines.some((l) => l.things.some((x) => x.c.words === 'Orders')), false);
  const away = run(t, { desk: [[look('/a', [act('Pin'), link('Orders', '/orders'), c('link', 'Our page elsewhere', { to: 'https://elsewhere.example.com/orders/list' })])]] });
  assert.deepEqual(away.acts().links, [0, 1], 'and one that leaves the product is none of its screens');
});

test('Enter in a field presses the button that sends it, and the fields that stood empty got nothing', (t) => {
  const save = c('send', 'Save'), note = field('Note', { sends: { ...save, empty: [field('Price')] } });
  const { books } = run(t, { desk: [[look('/new', [save, field('Note'), field('Price')]), [did('/new', 'key', note, { key: 'Enter' })]]] }), own = Object.values(books.desk.screens['/new'].controls);
  assert.deepEqual(own.map((x) => [x.words, x.used]), [['Save', { key: 1 }], ['Price', { nothing: 1 }], ['Note', undefined]]);
});

test('a window is left when its cancel, Escape or the page beside it closed it, and not when what it is for was done', (t) => {
  const open = act('Rename'), inside = { place: 'window Rename' }, ok = c('send', 'Rename it', inside), no = act('Cancel', inside), own = [open, field('New name', inside), ok, no], here = ['window Rename'];
  const { acts, line, more } = run(t, { desk: [[look('/a', own, here), [did('/a', 'mouse', open)]], [look('/a', own), [did('/a', 'mouse', ok, { windows: here })]]] });
  assert.deepEqual(words(line('/a', 'leave')), ['window Rename']);
  assert.equal(line('/a', 'press'), undefined, 'its cancel is the way out, and is not told as a button besides');
  more('desk', [[look('/a', own, here), [did('/a', 'mouse', open)]], [look('/a', own), [did('/a', 'key', null, { key: 'Escape', windows: here })]]]);
  assert.equal(line('/a', 'leave'), undefined);
  assert.deepEqual(acts().parts.leave, [1, 1]);
});

test('a window that a button of every row opens is called by the button, and not by whose row it was', (t) => {
  const stop = act('Stop work', { many: 9 }), of = (name) => [`window ${name}: stop work`], inside = (name) => act('Yes, stop', { place: of(name)[0] });
  const { books, line } = run(t, { desk: [
    [look('/staff', [stop])], [look('/staff', [stop, inside('Dana')], of('Dana')), [did('/staff', 'mouse', stop)]], [look('/staff', [stop, inside('Dana')], of('Dana'))],
    [look('/staff', [stop]), [did('/staff', 'mouse', inside('Dana'), { windows: of('Dana') })]], [look('/staff', [stop, inside('Avi')], of('Avi')), [did('/staff', 'mouse', stop)]]] });
  assert.deepEqual(Object.values(books.desk.screens['/staff'].controls).map((x) => [x.kind, x.words, x.place, x.used]), [['act', 'Stop work', 'main', { mouse: 2 }], ['act', 'Yes, stop', 'window "Stop work"', { mouse: 1 }], ['window', '', 'window "Stop work"', { done: 1 }]]);
  assert.deepEqual(words(line('/staff', 'leave')), ['window "Stop work"']);
});

test('a question of the system that was answered with yes alone is still to be answered with no', (t) => {
  const close = act('Close order'), { line, more } = run(t, { desk: [[look('/a', [close]), [did('/a', 'mouse', close), { how: 'ok' }]]] });
  assert.deepEqual(words(line('/a', 'leave')), ['Close order']);
  more('desk', [[look('/a', [close]), [did('/a', 'mouse', close), { how: 'cancel' }]]]);
  assert.equal(line('/a', 'leave'), undefined);
});

test('two filters are on together when the one is used after the other on the same list, or when the address says so', (t) => {
  const state = c('view', 'Open', { filter: 'state' }), label = c('view', 'paint', { filter: 'label' }), who = c('view', 'Anna', { filter: 'who' }), all = [state, label, who];
  const { line, more } = run(t, { desk: [[look('/orders', all)], [look('/orders?state=open', all), [did('/orders', 'mouse', state)]], [look('/orders?state=open&label=paint', all), [did('/orders?state=open', 'mouse', label)]]] });
  assert.deepEqual(words(line('/orders', 'pair')).sort(), ['label with who', 'state with who']);
  more('desk', [[look('/orders?who=anna&state=open', all)]]);
  assert.deepEqual(words(line('/orders', 'pair')), ['label with who']);
});

test('the way to where one stands already is nothing to do', (t) => {
  const tabs = [c('view', 'All', { to: at('/orders') }), c('view', 'Open', { to: at('/orders?state=open'), asks: ['state'], filter: 'state' })], { acts, more } = run(t, { desk: [[look('/orders', tabs)]] });
  assert.equal(acts().of, 1);
  more('desk', [[look('/orders?state=open', tabs), [did('/orders', 'mouse', tabs[1])]]]);
  assert.deepEqual([acts().done, acts().of], [1, 2], 'from the narrow list the way back to all is an act');
});

test('one role alone used it while another sees it too: told, and no part of the share', (t) => {
  const pin = act('Pin'), { line, acts } = run(t, { 'desk.anna': [[look('/a', [pin]), [did('/a', 'mouse', pin)]]], 'desk.dana': [[look('/a', [pin])]], office: [[look('/a', [pin])]] });
  assert.deepEqual(line('/a', 'role').things.map((x) => [x.c.words, x.c.by, x.c.others]), [['Pin', 'desk', ['office']]]);
  assert.deepEqual([acts().done, acts().of], [1, 1]);
  assert.deepEqual(acts().members.map((m) => `${m.member} ${m.role}`), ['anna desk', 'dana desk', 'office office']);
});

test('what stands around every page is told once, under its own name', (t) => {
  const out = act('Sign out', { place: 'header' }), help = act('Help', { place: 'header' }), pages = ['/a', '/b', '/c', '/d'].map((p) => [look(p, [out, help, act(`Do ${p}`)])]);
  const { acts } = run(t, { desk: [...pages, [look('/a', [help]), [did('/a', 'mouse', help)]]] }), every = acts().screens.find((s) => s.screen === EVERY);
  assert.deepEqual([every.done, every.of, words(every.lines[0])], [1, 2, ['Sign out']]);
  assert.equal(acts().of, 6);
});

test('pages of things that are named in the address are one screen, when the same stands on them', (t) => {
  const own = ['/products/blue-chair', '/products/red-lamp', '/products/oak-table', '/products/sale'].map((p, i) => [look(p, i < 3 ? [act('Add to cart'), act('Save for later')] : [act('Sort'), act('Compare'), act('Share')])]);
  const { acts } = run(t, { shopper: own });
  assert.deepEqual(acts().screens.map((s) => [s.screen, s.of]).sort(), [['/products/*', 2], ['/products/sale', 3]]);
  /* each form carries the name of its page, and one of the pages has a number in its name */
  const shops = ['/shops/oak-house', '/shops/blue-paint', '/shops/north-tools', '/shops/unit-900'].map((p, i) => [look(p, [c('send', 'Order', { place: i === 3 ? 'form *' : `form ${p}` }), act('Call', { place: 'section Hours' })])]);
  shops.unshift([look('/shops/closed-one', [link('Back', '/shops')])]);
  assert.deepEqual(run(t, { shopper: shops }).acts().screens.map((s) => [s.screen, s.lines[0].things.map((x) => `${x.c.words} ${x.c.place}`)]), [['/shops/*', ['Order form *', 'Call section Hours']]]);
});

test('a line keeps its name when its page turns out to be one of many', (t) => {
  const page = (p) => [look(p, [act('Order'), act('Call')])], { acts, more } = run(t, { desk: [page('/shops/oak-house')] }), first = acts().screens[0].lines[0].n;
  more('desk', [page('/shops/blue-paint'), page('/shops/north-tools')]);
  assert.deepEqual(acts().screens.map((s) => [s.screen, s.lines[0].n]), [['/shops/*', first]]);
});

test('a control that a short list names by its record is the one that a long list calls by a star', (t) => {
  const star = act('Call *', { place: 'main', many: 20, spot: 's1' }), two = act('Call Dana', { spot: 's1' });
  const { acts } = run(t, { desk: [[look('/a', [star, act('Add')])]], office: [[look('/a', [two]), [did('/a', 'mouse', two)]]] });
  assert.deepEqual([acts().done, acts().of], [1, 2]);
});

test('a screen on which nobody did anything is one line, with one name', (t) => {
  const { acts, says, more } = run(t, { desk: [[look('/a', [act('Pin'), field('Note'), field('Price')])]] });
  assert.deepEqual(acts().screens[0].lines.map((l) => [l.why, l.n, l.things.length]), [['none', 'acts:1', 3]]);
  assert.match(says(), /acts:1 +nobody did anything here: 1 button \(Pin\), 2 fields/);
  assert.match(says({ page: '/a' }), /1 button \(Pin\), 2 fields \(Note, Price\)/, 'one screen alone is told in every word');
  more('desk', [[look('/a', []), [did('/a', 'type', field('Note'), { holds: 'odd' })]]]);
  assert.match(says(), /acts:1 +never pressed: Pin; never typed into: Price$/m, 'its name stays when a part was done, and it is one line');
});

test('how each is called: in each row, inside its menu, with no name, and hidden as it was seen', (t) => {
  const all = [act('Pin'), act('Edit', { many: 8 }), act('*', { many: 15 }), act('Copy', { menu: 'More', folded: true }), act('', { nameless: 'trash', spot: 'x' }), act('Send', { place: 'form Letter' }), act('Undo', { folded: true })];
  const { says } = run(t, { desk: [[look('/a', all), [did('/a', 'mouse', all[0])]]] });
  assert.match(says(), /never pressed: Edit \(in each row\), \* \(one of 15\), Copy \[menu More\], a button with no name \(trash\), Send \[form Letter\], Undo \(hidden until something shows it\)$/m);
});

test('a name stays: what is done goes from its line, what joins later joins it, and a line that somebody took is closed', (t) => {
  const page = [act('Pin'), act('Close order'), act('Send'), field('Note')], pin = [did('/a', 'mouse', page[0])];
  const { folder, line, more, write, says } = run(t, { desk: [[look('/a', page), pin]] }), first = line('/a', 'press').n;
  assert.deepEqual(words(line('/a', 'press')), ['Close order', 'Send']);
  more('desk', [[look('/a', [...page, act('Print')]), [did('/a', 'mouse', page[2])]]]);
  assert.deepEqual([line('/a', 'press').n, words(line('/a', 'press'))], [first, ['Close order', 'Print']]);
  write('results/sweep-1.json', { round: [], claims: [], took: [first] });
  assert.equal(line('/a', 'press').given, 'sweep-1');
  assert.match(says(), new RegExp(`${first} .*Close order.*\\(sweep-1 took it, and this still stands\\)`));
  more('desk', [[look('/a', [...page, act('Refund')])]]);
  const lines = actsIn(folder).screens[0].lines.filter((l) => l.why === 'press').map((l) => [l.given, words(l)]);
  assert.deepEqual(lines, [['sweep-1', ['Close order', 'Print']], [undefined, ['Refund']]], 'what came after the line was taken has a name of its own');
});

test('to read it twice changes nothing on the disk, and a line of its own is a range too', (t) => {
  const { folder, acts } = run(t, { desk: [[look('/a', [act('Pin'), act('Send')]), [did('/a', 'mouse', act('Pin'))]]] }), names = path.join(folder, 'acts', '_names.json');
  acts();
  const before = [readFileSync(names, 'utf8'), statSync(names).mtimeMs];
  acts();
  assert.deepEqual([readFileSync(names, 'utf8'), statSync(names).mtimeMs], before);
  assert.deepEqual([spread('acts:3-5'), spread('acts:7'), spread('sweep-1:left-2')], [['acts:3', 'acts:4', 'acts:5'], ['acts:7'], ['sweep-1:left-2']]);
});

test('a line that somebody says cannot be done is answered too, with a reason and not without one', (t) => {
  const { line, write, says } = run(t, { desk: [[look('/a', [act('Pin'), act('Send'), field('Note')]), [did('/a', 'mouse', act('Pin'))]]] }), press = line('/a', 'press').n, odd = line('/a', 'odd').n;
  write('results/sweep-2.json', { round: [], claims: [], not: { [press]: 'it writes to a real phone', [odd]: ' ', phone: 'no such' } });
  assert.deepEqual([line('/a', 'press').given, line('/a', 'odd').given], ['sweep-2', undefined]);
  assert.match(says(), new RegExp(`${press} .*\\(sweep-2 says why it cannot be\\)`));
  write('audit.json', { not_tried: [{ left: [`${odd}-9`], what: 'an unusual note', why: 'no time' }] });
  assert.equal(line('/a', 'odd').given, 'not_tried', 'and what the report names');
});

test('what sift and probe did by themselves is taken out of their tables', (t) => {
  const list = [c('choice', 'State', { filter: 'state', name: 'state', choices: ['open', 'closed'] }), c('choice', 'Label', { filter: 'label', name: 'label', choices: ['paint', 'wood'] }), field('Search', { filter: 'q', name: 'q' })];
  const form = [field('Price', { type: 'number' }), field('Note'), c('send', 'Save')];
  const kinds = [{ id: 'k1', name: 'state', what: 'narrow', choices: ['c1'] }, { id: 'k2', name: 'label', what: 'narrow', choices: ['c2'] }];
  const sift = { command: 'sift', member: 'anna', address: '/orders?state=open', kinds, choices: [{ id: 'c1', kind: 'k1', how: 'select', name: 'state', label: 'State', words: 'closed' }, { id: 'c2', kind: 'k2', how: 'select', name: 'label', label: 'Label', words: 'paint' }], readings: { '': { steps: [] }, c1: { steps: ['c1'] }, 'c1+c2': { steps: ['c1', 'c2'] } } };
  const probe = { command: 'probe', member: 'anna', address: at('/new'), send: 'Save', fields: [{ key: 'Price', label: 'Price', name: 'price', kind: 'number', value: '12' }, { key: 'Note', label: 'Note', name: 'note', kind: 'text', value: 'x' }], tries: [{ key: 'Price', name: 'below zero', typed: '-3' }, { key: 'Note', name: 'nothing', typed: '' }] };
  const { acts, line } = run(t, { 'desk.anna': [[look('/orders', list)], [look('/new', form)]] }, { files: { 'tables/sift-anna-1.json': sift, 'tables/probe-anna-1.json': probe } }), { parts } = acts();
  assert.deepEqual(parts, { choose: [2, 2], odd: [1, 3], pair: [1, 3], press: [1, 1] });
  assert.deepEqual(words(line('/orders', 'pair')).sort(), ['label with q', 'q with state']);
  assert.deepEqual([words(line('/new', 'odd')), words(line('/orders', 'odd'))], [['Note'], ['Search']]);
});

test('what drive and meet used by themselves is done: each way, the window that was left, the menu that was opened on the way, and by whom', (t) => {
  const list = [act('Close'), act('Reopen', { opens: 'window' }), field('Why', { place: 'window "Reopen"' }), c('send', 'Do it', { place: 'window "Reopen"' }), act('Cancel', { place: 'window "Reopen"' }), act('More', { opens: 'menu' }), act('Pin 3 lines', { menu: 'More', folded: true }), c('choice', 'State', { name: 'state', choices: ['open', 'held'] }), act('Lock')];
  const drive = { command: 'drive', member: 'anna', on: ['/orders/7'], tried: [{ key: 'act|main||close', page: '/orders/#', how: ['mouse', 'key', 'twice'] }, { key: 'act|main||reopen', page: '/orders/#', how: ['cancelled'] }, { key: 'field|window "Reopen"||why', page: '/orders/#', how: ['cancelled'] },
    { key: 'act|main|More|pin # lines', page: '/orders/#', how: ['mouse'] }, { key: 'choice|main||state', page: '/orders/#', how: ['mouse'] }, { key: 'act|main||nobody saw this', page: '/orders/#', how: ['mouse'] }, { key: 'act|main||close', page: '/elsewhere', how: ['mouse'] }] };
  const meet = { command: 'meet', member: 'anna', with: 'ben', records: [{ asked: '/orders/8' }], tried: [{ first: 'send|window "Reopen"||do it', then: 'act|main||lock', page: '/orders/#', came: 'refused' }] };
  const people = { 'desk.anna': [[look('/orders/7', list, ['window "Reopen"'])]], 'boss.ben': [[look('/orders/7', list, ['window "Reopen"'])]] }, before = run(t, people), after = run(t, people, { files: { 'tables/drive-anna-1.json': drive, 'tables/meet-anna-1.json': meet } });
  assert.equal(before.acts().screens.find((s) => s.screen === '/orders/#').done, 0);
  const { screens, parts } = after.acts(), at = screens.find((s) => s.screen === '/orders/#');
  assert.deepEqual(at.lines.filter((l) => ['press', 'menu', 'leave', 'choose', 'odd', 'none'].includes(l.why)).map((l) => [l.why, words(l)]), [['odd', ['Why']]], JSON.stringify(parts));
  assert.deepEqual([...at.things.find((x) => x.c.words === 'Lock').c.by.keys(), ...at.things.find((x) => x.c.words === 'Do it').c.by.keys()], ['desk', 'boss'], 'the first one changed it, and the member pressed on the old page');
  assert.ok(!at.lines.some((l) => l.why === 'key' && words(l).includes('Close')));
  assert.deepEqual(Object.keys(at.things.find((x) => x.c.words === 'Close').c.by.get('desk')).sort(), ['key', 'mouse'], 'there and back is no second press');
});

test('what walk used by itself is done by the role whose act it was, whoever the table is called after', (t) => {
  const list = [act('Approve'), field('Why')], people = { 'desk.anna': [[look('/orders/7', list)]], 'boss.ben': [[look('/orders/7', list)]] };
  const walk = { command: 'walk', member: 'anna', number: 1, tried: [{ key: 'act|main||approve', page: '/orders/#', role: 'boss', how: ['mouse'] }, { key: 'field|main||why', page: '/orders/#', role: 'boss', how: ['mouse'] }] };
  const at = run(t, people, { files: { 'tables/walk-anna-1.json': walk } }).acts().screens.find((s) => s.screen === '/orders/#'), by = (words) => [...at.things.find((x) => x.c.words === words).c.by];
  assert.deepEqual([by('Approve').map(([role]) => role), by('Why').map(([role]) => role)], [['boss'], ['boss']]);
});

test('a record on which two roles act, and nobody walked its routes: one line, asked for until walk did it or somebody says why not', (t) => {
  const list = [act('Approve')], people = { desk: [[look('/orders/7', list), [did('/orders/7', 'mouse', list[0])]]], boss: [[look('/orders/8', list), [did('/orders/8', 'mouse', list[0])]]] };
  const r = run(t, people), line = () => r.acts().screens.find((s) => s.screen === ROUTES)?.lines[0], open = (asks) => askedOf(r.folder, { mode: 'area', asks }).open.filter((l) => l.screen === ROUTES).length;
  assert.equal(line().why, 'walk');
  assert.match(r.says(), /from one role to another\n {2}acts:\d+ +nobody walked the many routes of a record that several roles act on: boss, desk \(\/orders\/#\)[^\n]*HANDS walk/);
  assert.match(r.says(), /^1 of 1 things that can be done here were done/, 'it is no part of the share');
  assert.equal(open(8), 1);
  assert.equal(open(7), 0, 'a run of an older version is not asked');
  r.write('results/sweep-2.json', { took: [line().n] });
  assert.equal(open(8), 1, 'to take it is not to do it');
  r.write('results/sweep-2.json', { not: { [line().n]: 'the desk may not do a thing here' } });
  assert.equal(open(8), 0);
  r.write('results/sweep-2.json', {});
  r.write('tables/walk-anna-1.json', { command: 'walk', member: 'desk', number: 1, tried: [], walked: [] });
  assert.equal(open(8), 1, 'a walk that walked nothing');
  /* every route had its turn, and hardly an act of them was done: that is no walk */
  r.write('tables/walk-anna-1.json', { command: 'walk', member: 'desk', number: 1, tried: [], walked: [1, 2], little: [3, 90] });
  assert.match(r.says(), /hardly anything of the many routes of a record [^\n]* was walked \(3 of 90 acts\)[^\n]*routes[^\n]*--again/);
  r.write('tables/walk-anna-1.json', { command: 'walk', member: 'desk', number: 1, tried: [], walked: [1] });
  assert.equal(line(), undefined);
  assert.equal(run(t, { desk: people.desk }).acts().screens.some((s) => s.screen === ROUTES), false, 'one role alone passes nothing on');
  assert.equal(run(t, { desk: [[look('/orders', list), [did('/orders', 'mouse', list[0])]]], boss: [[look('/orders', list), [did('/orders', 'mouse', list[0])]]] }).acts().screens.some((s) => s.screen === ROUTES), false, 'a page that is of no record');
});

test('an address that a page shows of its own record is one link, and not another one for each record', (t) => {
  const own = (n, key) => c('view', `http://localhost:4870/#/a/${n}-${key}`, { to: at(`/#/a/${n}-${key}?new=1`), asks: ['new'] });
  const r = run(t, { visitor: [[look('/#/a/1299-2a6b1ca5', [act('Move'), own(1299, '2a6b1ca5')])], [look('/#/a/1311-8df38caa', [act('Move'), own(1311, '8df38caa')])]] });
  assert.equal(r.acts().screens[0].of, 2);
});

test('sign-ins that were kept for each agent apart are one role: d1-desk and d2-desk are the desk', (t) => {
  const list = [act('Approve')], used = [[look('/orders/7', list), [did('/orders/7', 'mouse', list[0])]]], seen = [[look('/orders/7', list)]];
  const r = run(t, { 'd1-desk.sweep-1-x': used, 'd2-desk.sweep-2-x': seen, 'd1-boss.sweep-1-y': seen, 'd2-boss.sweep-2-y': seen, 'p1-a': seen, 'p2-a': seen, visitor: seen }, { files: { 'tables/walk-anna-1.json': { command: 'walk', member: 'sweep-1-x', number: 1, walked: [1], tried: [{ key: 'act|main||approve', page: '/orders/#', role: 'd2-boss', how: ['mouse'] }] } } });
  const at = r.acts().screens.find((s) => s.screen === '/orders/#');
  assert.deepEqual(at.roles, ['boss', 'desk', 'p1-a', 'p2-a', 'visitor'], 'a letter is no role');
  assert.deepEqual([...at.things[0].c.by.keys()].sort(), ['boss', 'desk']);
  assert.match(r.says({ role: 'desk' }), /orders/);
});

test('probe is about the form of its button, also where a row of the list has a field of the same name', (t) => {
  const list = [c('choice', 'Role', { many: 3, name: 'role' }), c('choice', 'Role', { name: 'role', place: 'form New', choices: ['Buyer', 'Keeper', 'Owner'], now: 'Buyer' }), c('send', 'Add', { place: 'form New' }), c('send', 'Keep it', { place: 'window Away' })];
  const table = { command: 'probe', member: 'desk', address: at('/people'), send: 'Add', fields: [{ key: 'Role', label: 'Role', name: 'role', kind: 'choice', value: 'x' }], tries: [{ key: 'Role', name: 'another choice: Keeper', typed: 'y' }] };
  const { acts } = run(t, { desk: [[look('/people', list), [did('/people', 'mouse', list[3])]]] }, { files: { 'tables/probe-desk-1.json': table } }), lines = acts().screens[0].lines;
  assert.deepEqual(lines.filter((l) => l.why === 'choose').flatMap((l) => l.things.map((x) => x.c.place)), ['main']);
  assert.deepEqual(lines.filter((l) => l.why === 'option').flatMap((l) => l.things.map((x) => x.c.never)), [['Owner']]);
  assert.deepEqual(lines.filter((l) => l.why === 'twice').flatMap(words), ['Add'], 'and the way out of a window is not asked twice');
});

test('a round of sift that found no rows held nothing together, and one that ended left no pair out', (t) => {
  const list = [c('choice', 'State', { filter: 'state', name: 'state' }), c('choice', 'Label', { filter: 'label', name: 'label' })];
  const table = (rows) => ({ command: 'sift', member: 'desk', address: '/orders', kinds: [{ id: 'k1', name: 'state', what: 'narrow', choices: ['c1'] }, { id: 'k2', name: 'label', what: 'narrow', choices: ['c2'] }], choices: [{ id: 'c1', kind: 'k1', how: 'select', name: 'state', label: 'State', words: 'closed' }, { id: 'c2', kind: 'k2', how: 'select', name: 'label', label: 'Label', words: 'paint' }],
    rule: { by: 'link' }, readings: { '': { steps: [], pages: [rows], on: [], stands: ['c1', 'c2'], counts: {} }, c1: { steps: ['c1'], pages: [rows], on: [], stands: [], counts: {} }, c2: { steps: ['c2'], pages: [rows], on: [], stands: [], counts: {} } } });
  const { line } = run(t, { desk: [[look('/orders', list)]] }, { files: { 'tables/sift-desk-1.json': table([]) } });
  assert.deepEqual(words(line('/orders', 'pair')), ['label with state']);
});

test('two filters that were never together: the one that tries them is named, and a field for words has to be told to it', (t) => {
  const list = (kind) => [c('choice', 'State', { filter: 'state', spot: 'a' }), c(kind, 'Find', { filter: 'q', spot: 'b' }), act('Pin')], says = (kind) => run(t, { desk: [[look('/orders', list(kind)), [did('/orders', 'mouse', act('Pin'))]]] }).says();
  assert.match(says('choice'), /never on together: q with state\. "sift" tries them(;|$)/m);
  assert.match(says('field'), /never on together: q with state\. "sift --search WORD" tries them, with a word that finds rows; where the search of the page is another field, by hand(;|$)/m);
});

test('a menu that sift opened to choose in it was opened, also where its choices stand on the page only then', (t) => {
  const list = [act('Label', { opens: 'menu', spot: 'a' }), act('More', { opens: 'menu', spot: 'b' })], choice = (id, words) => ({ id, kind: 'k1', how: 'menu', at: 0, menu: 'Label', label: 'Label', words });
  const table = { command: 'sift', member: 'desk', address: '/orders', rule: { by: 'link' }, kinds: [{ id: 'k1', name: 'Label', what: 'narrow', choices: ['c1', 'c2'] }], choices: [choice('c1', 'red'), choice('c2', 'blue')], readings: { '': { steps: [], pages: [[['a'], ['b']]] }, c1: { steps: ['c1'], pages: [[['a']]] } } };
  assert.equal(run(t, { desk: [[look('/orders', [...list, act('Pin')]), [did('/orders', 'mouse', act('Pin'))]]] }).line('/orders', 'menu').things.length, 2);
  const { line } = run(t, { desk: [[look('/orders', [...list, act('Pin')]), [did('/orders', 'mouse', act('Pin'))]]] }, { files: { 'tables/sift-desk-1.json': table } });
  assert.deepEqual(words(line('/orders', 'menu')), ['More']);
});

test('sift knows a filter by its words and the page by its name: they are one, what it was not given stays open, and the pages that it turned were turned', (t) => {
  const list = [c('choice', 'State', { filter: 'state', name: 'state' }), c('choice', 'Label', { filter: 'label', name: 'label' }), field('Name', { filter: 'name', name: 'name' }), c('view', 'Next', { asks: ['page'], to: at('/orders?page=2') })];
  const rows = [['a'], ['b']], table = { command: 'sift', member: 'desk', address: '/orders', rule: { by: 'link' }, kinds: [{ id: 'k1', name: 'State', what: 'narrow', choices: ['c1'] }, { id: 'k2', name: 'Label', what: 'narrow', choices: ['c2'] }, { id: 'k3', name: 'State + Label', what: 'narrow', choices: [] }],
    choices: [{ id: 'c1', kind: 'k1', how: 'select', name: 'state', label: 'State', words: 'closed' }, { id: 'c2', kind: 'k2', how: 'select', name: 'label', label: 'Label', words: 'paint' }], readings: { '': { steps: [], pages: rows }, a: { steps: ['c1'], pages: [['a']] }, b: { steps: ['c1', 'c2'], pages: [['a']] } } };
  const { line } = run(t, { desk: [[look('/orders', list)]] }, { files: { 'tables/sift-desk-1.json': table } });
  assert.deepEqual([words(line('/orders', 'pair')).sort(), line('/orders', 'choose')], [['label with name', 'name with state'], undefined]);
});

test('a word that found nothing was held with no other filter, and the pairs of the field stay open', (t) => {
  const list = [c('choice', 'State', { filter: 'state', name: 'state' }), field('Find', { filter: 'q', name: 'q' }), act('Pin')];
  const table = (found) => ({ command: 'sift', member: 'desk', address: '/orders', rule: { by: 'link' }, kinds: [{ id: 'k1', name: 'State', what: 'narrow', choices: ['c1'] }, { id: 'k2', name: 'search', what: 'search', choices: ['s1'] }],
    choices: [{ id: 'c1', kind: 'k1', how: 'select', name: 'state', label: 'State', words: 'closed' }, { id: 's1', kind: 'k2', how: 'search', words: 'paint' }], readings: { '': { steps: [], pages: [['a', 'b']] }, c1: { steps: ['c1'], pages: [['a']] }, s1: { steps: ['s1'], pages: [found] }, ...(found.length ? { 'c1+s1': { steps: ['c1', 's1'], pages: [['a']] } } : {}) } });
  const pair = (found) => words(run(t, { desk: [[look('/orders', list), [did('/orders', 'mouse', act('Pin'))]]] }, { files: { 'tables/sift-desk-1.json': table(found) } }).line('/orders', 'pair'));
  assert.equal(pair(['a']), null);
  assert.deepEqual(pair([]), ['q with state']);
});

test('the word of sift is put down to the field that its address names, and one that led to another page narrowed nothing here', (t) => {
  const list = [field('Search', { name: 'q', type: 'search', place: 'form /search', spot: 'a' }), c('choice', 'State', { filter: 'state', name: 'state', spot: 'b' }), field('Name', { filter: 'name', name: 'name', spot: 'c' }), act('Pin', { spot: 'd' })];
  const table = (url) => ({ command: 'sift', member: 'desk', address: '/orders', rule: { by: 'link' }, kinds: [{ id: 'k1', name: 'State', what: 'narrow', choices: ['c1'] }, { id: 'k2', name: 'search', what: 'search', choices: ['s1'] }],
    choices: [{ id: 'c1', kind: 'k1', how: 'select', name: 'state', label: 'State', words: 'closed' }, { id: 's1', kind: 'k2', how: 'search', words: 'paint 4' }], readings: { '': { steps: [], url: '/orders', pages: [['a', 'b']] }, c1: { steps: ['c1'], url: '/orders?state=closed', pages: [['a']] }, s1: { steps: ['s1'], url, pages: [['a']] } } });
  const after = (url) => { const { line, folder } = run(t, { desk: [[look('/orders', list), [did('/orders', 'mouse', act('Pin', { spot: 'd' }))]]] }, { files: { 'tables/sift-desk-1.json': table(url) } }), at = actsIn(folder).screens[0]; return [at.things.filter((x) => x.c.kind === 'field').map((x) => [x.c.words, [...x.c.by.values()].some((u) => u.value)]), words(line('/orders', 'pair'))]; };
  assert.deepEqual(after('/search?q=paint+4'), [[['Search', true], ['Name', false]], ['name with state']]);
  assert.deepEqual(after('/orders?name=paint%204'), [[['Search', false], ['Name', true]], null]);
  /* where the address says nothing and two fields could be the one, neither is */
  assert.deepEqual(after('/orders'), [[['Search', false], ['Name', false]], ['name with state']]);
});

test('the choice that stands as the page opens is no choice that nobody saw', (t) => {
  const state = c('choice', 'State', { choices: ['open', 'closed', 'on hold'], now: 'open' }), { acts } = run(t, { desk: [[look('/a', [state]), [did('/a', 'choose', state, { chosen: 'closed' })]]] });
  assert.deepEqual(acts().screens[0].lines.filter((l) => l.why === 'option').map((l) => l.things[0].c.never), [['on hold']]);
});

test('a place that is real keeps no choices, and a run with nothing kept says so and is not an error', (t) => {
  const { books } = run(t, { desk: [[look('/a', [c('choice', 'Customer', { choices: ['one', 'two'] })])]] }, { real: true });
  assert.equal(JSON.stringify(books).includes('"choices"'), false);
  const { folder } = run(t, {});
  assert.equal(actsIn(folder), null);
  assert.match(actsCommand(folder), /nothing is kept/);
  assert.equal(actsCommand(folder, { json: true }), 'null');
});

test('one screen, one role, and the same as data', (t) => {
  const own = [act('Pin'), act('Send')], { says } = run(t, { desk: [[look('/a/1', own), [did('/a/1', 'mouse', own[0])]], [look('/b', [act('Undo')])]], office: [[look('/b', [act('Undo')])]] });
  assert.match(says({ page: '/a/#' }), /never pressed: Send/);
  assert.doesNotMatch(says({ page: '/a/#' }), /Undo/);
  assert.match(says({ page: '/a/#' }), /never with the keyboard: Pin/, 'one screen is told with what is light');
  assert.doesNotMatch(says(), /never with the keyboard: Pin/);
  assert.match(says({ all: true }), /never with the keyboard: Pin/);
  assert.doesNotMatch(says({ role: 'office' }), /Send/);
  const two = run(t, { desk: [[look('/b', [act('Undo'), act('Erase')])]], office: [[look('/b', [act('Undo')])]] });
  assert.match(two.says({ role: 'office' }), /\/b +0 of 1 /, 'the share of what this role sees');
  assert.doesNotMatch(two.says({ role: 'office' }), /Erase/);
  assert.throws(() => says({ page: '/nowhere' }), /--page: nobody saw a screen "\/nowhere"\. There are: \/a\/#, \/b/);
  assert.throws(() => says({ role: 'boss' }), /--role: nobody came in as "boss"/);
  const data = JSON.parse(says({ json: true }));
  assert.deepEqual([data.done, data.of, data.screens.map((s) => s.screen).sort()], [1, 3, ['/a/#', '/b']]);
  assert.ok(data.screens.every((s) => s.lines.every((l) => /^acts:\d+$/.test(l.n) && l.says)));
});
