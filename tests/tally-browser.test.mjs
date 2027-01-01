// `tally` in a real browser: the numbers that stand on links against the rows that the links open, on a small product that the server draws. A right one gives
// no line at all, and each fault planted alone gives its own.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { kit, page } from './hands-kit.mjs';

const PEOPLE = ['Dana', 'Omer', 'Noa'], LABELS = ['paint', 'wood', 'glass'];
const TASKS = Array.from({ length: 23 }, (_, i) => ({ id: 201 + i, name: `${['Mend the gate', 'Order the boards', 'Paint the wall'][i % 3]} ${i + 1}`, state: i % 4 === 3 ? 'closed' : 'open', who: PEOPLE[(i * 2) % 3], label: LABELS[i % 3] }));
const SIZE = 10, wrong = [];
const fits = (q) => TASKS.filter((t) => (q.state === 'any' || t.state === (q.state ?? 'open')) && (!q.who || t.who === q.who) && (!q.label || t.label === q.label));

function drawn(url, fault) {
  const q = Object.fromEntries(url.searchParams), root = `/${fault}`, path = url.pathname.slice(root.length) || '/', to = (more) => `${root}/tasks?${new URLSearchParams(more)}`;
  const number = (more) => fits(more).length + (fault === 'closed' && more.state === 'closed' ? 1 : 0);
  const nav = `<nav><a href="${root}/">Yard</a> <a href="${root}/tasks">Tasks <b>${fits({}).length + (fault === 'two' && path === '/people' ? 2 : 0)}</b></a> <a href="${root}/people">People</a> <a href="/wrong/out?logout=1">Sign out 1</a></nav>`;
  const foot = `<footer><a href="/wrong/x?export=1">Export 5</a> 2026 <a href="${root}/news">News of 14 March</a></footer>`;
  if (path === '/people') return page(`${nav}<main><h1>People</h1><ul class="people">${PEOPLE.map((who) => `<li><a href="${to({ who })}">${who}</a> <span>${number({ who })}</span></li>`).join('')}</ul></main>${foot}`);
  if (path !== '/tasks') return page(`${nav}<main><h1>Yard</h1><p>Written 5 minutes ago</p><div class="tiles"><a href="${to({ state: 'open' })}">Open ${number({ state: 'open' })}</a> <a href="${to({ state: 'closed' })}">Closed ${number({ state: 'closed' })}</a> <a href="${to({ state: 'any' })}">All ${number({ state: 'any' })}</a></div></main>${foot}`);
  const rows = fits(q), at = Number(q.page || 1), now = rows.slice((at - 1) * SIZE, at * SIZE), label = (l) => (fault === 'label' && l === 'wood' ? 'glass' : l);
  return page(`${nav}<main><h1>Tasks</h1><table><thead><tr><th>Task</th><th>Label</th><th>Who</th></tr></thead><tbody>${now.map((t) => `<tr><td><a href="${root}/tasks/${t.id}">${t.name}</a></td><td><a href="${to({ label: label(t.label), state: 'any' })}">${t.label}</a></td><td>${t.who}</td></tr>`).join('')}</tbody></table>
  <p class="pages">${at > 1 ? `<a href="${to({ ...q, page: at - 1 })}">Previous</a> ` : ''}${rows.length > at * SIZE ? `<a rel="next" href="${to({ ...q, page: at + 1 })}">Next</a>` : ''}</p></main>${foot}`);
}
const hands = kit((url, q, r) => {
  if (url.pathname.startsWith('/wrong/')) wrong.push(url.href);
  r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  r.end(drawn(url, url.pathname.split('/')[1]));
});
before(() => hands.start());
after(() => hands.stop());

let runs = 0;
async function tally(path, ...more) {
  const member = `t${runs += 1}`;
  await hands.enter(member, path, 'computer');
  let said = await hands.ok('tally', member, ...more);
  for (let n = 0; n < 4 && /--more 1$/m.test(said); n += 1) said = await hands.ok('tally', member, '--more', '1');
  return { member, said, data: JSON.parse(readFileSync(join(hands.run, 'tables', `tally-${member}-1.json`), 'utf8')) };
}

test('a right product: every number is the rows that its link opens, over all their pages, and nothing that acts is opened', async () => {
  wrong.length = 0;
  const { said, data, member } = await tally('/right/', '--on', '/right/people, /right/tasks');
  assert.deepEqual(data.differs, [], said);
  assert.deepEqual(data.look, [], said);
  assert.deepEqual(wrong, []);
  assert.match(said.split('\n')[0], new RegExp(`tables/tally-${member}-1\\.json`));
  /* open, closed, all, tasks and three people */
  assert.match(said, /7 numbers on links are the rows that come/);
  assert.match(said, /3 links in rows lead to a list that holds the row/);
  assert.deepEqual([data.command, data.member, data.where], ['tally', member, '/right/']);
  /* the member still stands where they stood */
  await hands.ok('press', member, 'Closed 5');
});

for (const [fault, says, on] of [
  ['closed', /^"Closed 6" on \/closed\/ opens 5 rows\. \d other numbers of its kind are right/, '/closed/people'],
  ['two', /^"Tasks" says 18 on \/two\/ and 20 on \/two\/people|^"Tasks 20" on \/two\/people opens 18 rows/, '/two/people'],
]) test(`${fault}: it is found, seen twice, with a picture, and nothing else is said`, async () => {
  const { said, data } = await tally(`/${fault}/`, '--on', on);
  assert.ok(data.differs.length, said);
  for (const d of data.differs) {
    assert.match(d.says, says, said);
    assert.ok(d.steps.length >= 2, said);
    assert.ok(existsSync(join(hands.run, d.picture)) && d.picture.startsWith('shots/'), d.picture);
  }
  assert.match(said, /^D1 .*\n {3}steps: open /m);
});

test('a link in a row that opens a list without that row: asked about, with the row', async () => {
  const { said, data } = await tally('/label/tasks');
  assert.deepEqual(data.differs, [], said);
  assert.equal(data.look.length, 1, said);
  assert.match(data.look[0].says, /"wood" in the row "Order the boards \d+.*opens a list of \d rows, and that row is not in it/);
});
