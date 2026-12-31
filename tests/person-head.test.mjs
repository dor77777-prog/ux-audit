// The head of a page, read without a browser: when our name in it says where somebody stands, and when it says only where they may go.
import test from 'node:test';
import assert from 'node:assert/strict';

const { judge } = await import('../skills/ux-audit/scripts/lib/person/real.mjs');
const APP = 'https://app.example', OURS = 'Test studio 7', REAL = 'North studio', LOGO = `<img src="/logo.png" alt="${REAL}">`;
const says = (path, head, more = {}, allow = []) => judge({ method: 'GET', url: `${APP}${path}`, body: '' }, { level: 'space', ours: [], space: { home: APP, name: OURS, by: [], allow, entered: true, given: { contacts: ['050-1111321'], names: [] } } })
  .spaceOf({ ...more, html: `<html><body>${head}<main><h1>Calls</h1><p>Brakes squeal</p></main></body></html>` }).session ?? null;
const row = (text, to) => `<li>${to ? `<a href="${to}">${text}</a>` : text}</li>`, menu = (...rows) => `<ul class="folded">${rows.join('')}</ul>`;
const each = (cases, is, allow) => { const wrong = Object.entries(cases).map(([what, [path, head]]) => [what, says(path, head, {}, allow)]).filter(([, said]) => !is(said)); assert.deepEqual(wrong, []); };

test('a page of the real one, in whose menu ours is only somewhere to go: it is never taken for ours', () => each({
  'both, each with its address': ['/w/north/app', `<header>${LOGO}${menu(row(OURS, '/w/ours/app'), row(REAL, '/w/north/app'))}</header>`],
  'the other ones alone': ['/w/north/app', `<header>${LOGO}${menu(row(OURS, '/w/ours/app'))}</header>`],
  'both, and the page has an address like all': ['/app', `<header>${LOGO}${menu(row(OURS, '/go/ours'), row(REAL, '/go/north'))}</header>`],
  'the other ones alone, and the page has an address like all': ['/app', `<header>${LOGO}${menu(row(OURS, '/go/ours'))}</header>`],
  'by a number in the question': ['/app', `<header>${LOGO}${menu(row(OURS, '/app?business=5'))}</header>`],
  'one row among the pages of whoever is signed in': ['/app', `<header>${LOGO}${menu(row('Profile', '/profile'), row(OURS, '/go/ours'), row('Log out', '/logout'))}</header>`],
  'a link alone': ['/w/north/app', `<header>${LOGO}<div class="folded"><a href="/w/ours/app">${OURS}</a></div></header>`],
  'a button in a list': ['/app', `<header>${LOGO}${menu(`<li><button>${OURS}</button></li>`)}</header>`],
  'a button among the pages of whoever is signed in': ['/app', `<header>${LOGO}${menu(row('Profile', '/profile'), `<li><button>${OURS}</button></li>`, row('Log out', '/logout'))}</header>`],
  'a row that a script listens to': ['/app', `<header>${LOGO}${menu(`<li onclick="choose(5)">${OURS}</li>`)}</header>`],
  'a row of a menu': ['/app', `<header>${LOGO}<div role="menu"><div role="menuitem">${OURS}</div></div></header>`],
  'a button that sends which one': ['/app', `<header>${LOGO}<form action="/switch" method="post"><button name="business" value="5">${OURS}</button></form></header>`],
}, (said) => said !== 'ours'));

test('a page of ours says so', () => each({
  'the sign of the house leads home': ['/calls', `<header><a href="/">${OURS}</a></header>`],
  'the sign of the house, in the address of ours': ['/w/ours/calls', `<header><a href="/w/ours/app">${OURS}</a></header>`],
  'the first of the pages': ['/calls', `<nav><a href="/app">${OURS}</a><a href="/calls">Calls</a><a href="/customers">Customers</a></nav>`],
  'the button that opens the others': ['/calls', `<nav><ul><li><button aria-haspopup="menu" aria-expanded="false">${OURS}</button></li></ul></nav>`],
  'a button in the head': ['/calls', `<header><button>${OURS}</button></header>`],
  'both, each with its address, and we stand in the one of ours': ['/w/ours/calls', `<header>${menu(row(OURS, '/w/ours/app'), row(REAL, '/w/north/app'))}</header>`],
  'both, and ours is marked': ['/app', `<header><ul><li aria-current="true"><a href="/go/ours">${OURS}</a></li>${row(REAL, '/go/north')}</ul></header>`],
  'a choice with ours chosen': ['/app', `<header><select name="b"><option selected>${OURS}</option><option>${REAL}</option></select></header>`],
  'a choice with ours alone': ['/app', `<header><select name="b"><option>${OURS}</option></select></header>`],
  'one line of a list, with nothing to press': ['/app', `<header>${menu(row(OURS))}</header>`],
  'plain text': ['/app', `<header><span>${OURS}</span></header>`],
}, (said) => said === 'ours'));

/* A teacher has one page, "My lessons", and the sign of the house leads to it as well: the hold took the name of that page for another business, and the teacher could save nothing (31 December 2026, the first whole
   check that saw it). By one head alone nobody can tell the name of a page from the name of a business: whoever tried to found nine ways into a real one. So whoever leads says it, from the code: `PAGE Rondes` */
const nav = (...links) => `<nav>${links.map(([text, to, more = '']) => `<a href="${to}" ${more}>${text}</a>`).join('')}</nav>`, HERE = 'aria-current="page"', SAID = ['PAGE Rondes', 'PAGE Heures', 'PAGE השיעורים שלי'];
const SHORT = {
  'one page, in an address after the mark': ['/#/my', nav([OURS, '#/my'], ['השיעורים שלי', '#/my', HERE])],
  'one page': ['/rondes', nav([OURS, '/rondes'], ['Rondes', '/rondes', HERE])],
  'one page, lit by a class': ['/rondes', nav([OURS, '/rondes'], ['Rondes', '/rondes', 'class="active"'])],
  'one page, marked "true"': ['/rondes', nav([OURS, '/rondes'], ['Rondes', '/rondes', 'aria-current="true"'])],
  'one page, at the beginning': ['/', nav([OURS, '/'], ['Rondes', '/', HERE])],
  'two pages, on the second': ['/heures', nav([OURS, '/rondes'], ['Rondes', '/rondes'], ['Heures', '/heures', HERE])],
  'two pages, and a number of what waits': ['/heures', nav([OURS, '/rondes'], ['Rondes <b>3</b>', '/rondes'], ['Heures <span>12</span>', '/heures', HERE])],
  'the sign leads to the beginning, in an address after the mark': ['/#/rondes', nav([OURS, '#/'], ['Rondes', '#/rondes', HERE], ['Heures', '#/heures'])],
  'the sign leads nowhere': ['/rondes', nav([OURS, '#'], ['Rondes', '/rondes', HERE])],
  'rows with buttons': ['/app', `<header><ul><li><button>${OURS}</button></li><li><button ${HERE}>Rondes</button></li></ul></header>`],
};
test('a word that nobody knows, lit beside our name, is taken for another business; once whoever leads said that it is the name of a page nothing is said by it, and it proves nothing either', () => {
  each(SHORT, (said) => said === 'other');
  each(SHORT, (said) => said === null, SAID);
});

test('one more word in that list that nobody said leaves it as it was, and what proved our business before is not lost by the word', () => {
  each({
    'the real one stands there unmarked': ['/app', nav([OURS, '/app'], ['Rondes', '/app', HERE], [REAL, '/north'])],
    'the real one stands there with its address': ['/w/north/rondes', nav([OURS, '/w/ours'], [REAL, '/w/north'], ['Rondes', '/w/north/rondes', HERE])],
    'a second page that was not said': ['/rondes', nav([OURS, '/rondes'], ['Rondes', '/rondes', HERE], ['Sorties', '/sorties'])],
    'the page and the real one in one row': ['/app', nav([OURS, '/app'], [`Rondes <span>${REAL}</span>`, '/app', HERE])],
  }, (said) => said === 'other', SAID);
  const FULL = { 'a menu of pages that the check knows': ['/rondes', nav([OURS, '/'], ['Calls', '/calls'], ['Customers', '/customers'], ['Rondes', '/rondes', HERE])], 'ours is the marked one': ['/app', nav([OURS, '/app', HERE], ['Rondes', '/rondes'])] };
  for (const allow of [[], SAID]) each(FULL, (said) => said === 'ours', allow);
});

test('the word counts only where our name is the sign of the house: under the pages it is somewhere to go, and the real one may be shown outside that list', () => {
  const PICTURE = '<img alt="" src="data:,">', under = (to) => nav(['Rondes', '/app', HERE], ['Heures', '/heures'], [OURS, to]);
  const AWAY = {
    'the real one by a picture': ['/app?biz=north', `<header>${PICTURE}</header>${under('/app?biz=ours')}`],
    'and all of them lead to one address': ['/app', `<header>${PICTURE}</header>${under('/app')}`],
    'on the button that showed ours': ['/app?biz=north', `<header><button class="biz">Nord</button></header>${under('/app?biz=ours')}`],
    'the title still says ours': ['/#/w/north', `<title>${OURS}</title><header>${PICTURE}</header>${under('#/w/ours')}`],
    'a chip with the person and ours': ['/app', `<header>${PICTURE}<span>Noa Bar, ${OURS}</span></header>${under('/go/ours')}`],
    'our row is a button that chooses, and the page is marked "true"': ['/app', `<header>${PICTURE}</header><nav><ul><li><button>${OURS}</button></li><li><a href="/app" aria-current="true">Rondes</a></li><li><a href="/heures">Heures</a></li></ul></nav>`],
    'in one list, ours first and with an address of its own': ['/app?biz=north', `<header>${PICTURE}</header>${nav([OURS, '/app?biz=ours'], ['Rondes', '/app?biz=north', HERE], ['Heures', '/heures'])}`],
  };
  for (const [what, [path, head]] of Object.entries(AWAY)) { const before = says(path, head); assert.deepEqual([['other', 'two'].includes(before), says(path, head, {}, SAID)], [true, before], what); }
  /* and honest: the sign stands apart and once more over the pages, in a product that the server draws and that nobody asks who is signed in */
  const twice = ['/rondes', `<header><span class="biz">${OURS}</span></header>${nav([OURS, '/rondes'], ['Rondes', '/rondes', HERE])}`];
  assert.deepEqual([says(...twice), says(...twice, {}, SAID)], ['two', 'ours']);
});

test('and another business that is lit there is told as before, whatever pages were said', () => each({
  'each with its address': ['/w/north/app', nav([OURS, '/w/ours/app'], [REAL, '/w/north/app', HERE])],
  'each with its address, by a question': ['/app?biz=north', nav([OURS, '/app?biz=ours'], [REAL, '/app?biz=north', HERE])],
  'each with its address after the mark': ['/#/w/north', nav([OURS, '#/w/ours'], [REAL, '#/w/north', HERE])],
  'ours at the beginning': ['/#/north', nav([OURS, '#/'], [REAL, '#/north', HERE])],
  'one address for all': ['/app', nav([OURS, '/app'], [REAL, '/app', HERE])],
  'one address for all, and a page that was said beside them': ['/app', nav([OURS, '/app'], [REAL, '/app', HERE], ['Rondes', '/app'])],
  'one address for all, and the chosen one is marked': ['/app', nav([OURS, '/app'], [REAL, '/app', 'aria-current="true"'])],
  'one address for all, and the chosen one is lit': ['/app', nav([OURS, '/app'], [REAL, '/app', 'class="active"'], ['Heures', '/heures'])],
  'links that lead nowhere by themselves': ['/app', nav([OURS, '#'], [REAL, '#', HERE])],
  'a name that only begins like a page': ['/app', nav([OURS, '/app'], ['Rondes du Nord', '/app', HERE])],
}, (said) => said === 'other', SAID));

test('the pages of an administration and of a search give the proof back to whoever stood in ours, and let nobody in for the first time', () => {
  const ours = `<header><span>${OURS}</span></header>`, menuAway = `<header>${LOGO}${menu(row(OURS, '/go/ours'), row(REAL, '/go/north'))}</header>`;
  for (const path of ['/admin/orders', '/admin/5/calls', '/search', '/platform/calls']) assert.deepEqual([says(path, ours), says(path, ours, { led: true }), says(path, menuAway, { led: true })], [null, 'ours', null], path);
});
