// Full use: everything that can be done in the product, what a person did, what only the round went over, and what nobody ever did.
// And the memory of the runs: who played, what they were asked, so that the next run is another one.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { audit, bench, finding, scenario } from './audit-bench.mjs';

const ORDERS = { title: 'קריאות', for: 'x', state: 'built', can: { open: 'לפתוח קריאה', fix: 'לתקן טלפון', cancel: 'לבטל קריאה', print: 'להדפיס דף' } };
const BILLS = { title: 'חשבוניות', for: 'y', state: 'built', can: {} };

const made = (t, parts = { orders: ORDERS, menu: BILLS }) => {
  const b = bench(t);
  b.git('init', '-q', '.');
  b.files({ 'package.json': { dependencies: { next: '16' } }, 'app/orders/page.tsx': '1', 'app/menu/page.tsx': '1' });
  b.tool('map');
  b.mapFile = path.join(b.projectHome(), 'map.json');
  b.write = (more) => {
    const map = b.read(b.mapFile);
    for (const [name, p] of Object.entries(more)) map.parts[name] = { ...map.parts[name], ...p };
    writeFileSync(b.mapFile, JSON.stringify(map));
  };
  b.write(parts);
  return b;
};
/** A full run with a map: one person who fixed a telephone, and a round that cancelled. */
const data = (more = {}, did = ['orders.fix'], round = ['orders.cancel']) => audit({
  findings: [finding({ area: 'קריאות' })], scenarios: [scenario({ did })], coverage: [{ role: 'מוקדנית', areas: { קריאות: 'played', חשבוניות: 'seen' } }],
  not_played: { חשבוניות: 'רק מסתכלים שם' }, round: [{ ...audit().round[0], part: 'קריאות', did: round }], ...more,
});
const covered = (b, run) => /<section id="covered"[^]*?<\/section>/.exec(b.page(run))[0].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('in a full run every part says what can be done in it, and a part that only shows says so with {}', (t) => {
  const b = made(t, { orders: { ...ORDERS, can: undefined }, menu: BILLS }), run = b.start('full');
  b.fill(run, data({}, [], []));
  const said = b.refused('check', run);
  assert.match(said, /map\.json: .*can.*orders/);
  assert.doesNotMatch(said, /can.*menu/);
  b.write({ orders: { can: ['לפתוח'] } });
  assert.match(b.refused('check', run), /map\.json.*\{"cancel": .*orders/);
  b.write({ orders: ORDERS });
  assert.match(b.tool('check', run), /^ok/);
});

test('what was done is called by its name in the map, and an unknown name is refused', (t) => {
  const b = made(t), run = b.start('full');
  b.fill(run, data({}, ['orders.fly'], ['cancel']));
  const said = b.refused('check', run);
  assert.match(said, /S1\.did: orders\.fly.*orders\.open, orders\.fix/);
  assert.match(said, /round\[0\]\.did: cancel/);
  b.fill(run, data({}, 'orders.fix'));
  assert.match(b.refused('check', run), /S1\.did: a list/);
});

test('in a full run with a map a scenario that was played says what was done in it', (t) => {
  const b = made(t), run = b.start('full');
  b.fill(run, data({ scenarios: [scenario()] }));
  assert.match(b.refused('check', run), /S1\.did: .*orders\.fix/);
  b.fill(run, data({}, []));
  assert.match(b.tool('check', run), /^ok/, 'somebody may have got to nothing');
});

test('the report says how much of what can be done was done by a person, how much only by the round, and what nobody did', (t) => {
  const b = made(t), run = b.start('full');
  b.fill(run, data());
  b.tool('report', run);
  const said = covered(b, run);
  assert.match(said, /1 מתוך 4/);
  assert.match(said, /לבטל קריאה/);
  assert.match(said, /לפתוח קריאה/);
  assert.match(said, /להדפיס דף/);
  assert.doesNotMatch(said, /לתקן טלפון/, 'what was done needs no line');
  const short = /<section id="short"[^]*?<\/section>/.exec(b.page(run))[0].replace(/<[^>]+>/g, ' ');
  assert.match(short, /1 מתוך 4/);
});

test('a map without "can" draws the page as before', (t) => {
  const b = made(t, { orders: { ...ORDERS, can: undefined }, menu: { ...BILLS, can: undefined } }), run = b.start('area', '--area', 'קריאות');
  b.fill(run, data({ mode: 'area', area: 'קריאות' }, [], []));
  b.tool('report', run);
  assert.doesNotMatch(covered(b, run), /מתוך 0/);
});

test('the next run is told what nobody ever did, over all the runs', (t) => {
  const b = made(t);
  b.whole(data());
  const said = b.tool('start', '--mode', 'full');
  assert.match(said, /nobody ever did[^\n]*2 of 4[^\n]*\n.*orders\.open \(לפתוח קריאה\).*orders\.print/);
  assert.doesNotMatch(said, /orders\.fix/);
  assert.match(b.tool('map'), /nobody ever did[^\n]*2 of 4/i);
});

test('the next run is told who played before and what they were asked, and that it takes others', (t) => {
  const b = made(t);
  assert.doesNotMatch(b.tool('start', '--mode', 'full', '--language', 'en'), /played before/);
  b.whole(data({ scenarios: [scenario({ did: [], persona: 'דבורה, 58, יום ראשון', goal: 'לתקן טלפון' })] }));
  const said = b.tool('start', '--mode', 'full');
  assert.match(said, /played before[^\n]*other people[^\n]*\n\s+run \d+: .*דבורה.*לתקן טלפון/);
  assert.match(said, /backbone/);
});

test('in full and in a part, somebody who played in a run before does not come again; when what was mended is tried again they may', (t) => {
  const b = made(t), who = (persona) => ({ scenarios: [scenario({ did: [], persona })] });
  b.whole(data(who('דבורה, 58, יום ראשון')));
  const run = b.start('full');
  b.fill(run, data({ ...who('דבורה, מוקדנית ותיקה'), findings: [finding({ area: 'קריאות', state: 'open' })] }));
  assert.match(b.refused('check', run), /S1\.persona: דבורה.*run 1/);
  b.fill(run, data({ ...who('שמעון, מוקדן ותיק'), findings: [finding({ area: 'קריאות', state: 'open' })] }));
  assert.match(b.tool('check', run), /^ok/);
  const again = b.start('retest');
  b.fill(again, data({ mode: 'retest', ...who('דבורה, 58, יום ראשון'), findings: [finding({ area: 'קריאות', state: 'open' })] }));
  assert.match(b.tool('check', again), /^ok/);
});

test('who was sent to do something and did not get there is told apart from what nobody was sent to do', (t) => {
  const b = made(t), run = b.start('full'), sent = (ids, did = ['orders.fix']) => data({ scenarios: [scenario({ did, sent: ids })] });
  b.fill(run, sent(['orders.fly']));
  assert.match(b.refused('check', run), /S1\.sent: orders\.fly/);
  b.fill(run, sent(['orders.fix', 'orders.print']));
  b.tool('report', run);
  const said = covered(b, run), [there, never] = [said.indexOf('נשלחו לשם ולא הגיעו'), said.indexOf('מה שאף אחד לא עשה')];
  assert.ok(there > 0 && never > there, said);
  assert.match(said.slice(there, never), /להדפיס דף/);
  assert.match(said.slice(never), /לפתוח קריאה/);
  assert.doesNotMatch(said.slice(never), /להדפיס דף/);
  assert.match(b.tool('start', '--mode', 'full'), /sent there and did not get to it: orders\.print \(להדפיס דף\)/);
});

test('what a sweeper wrote that it did is not lost on the way to the report', (t) => {
  const b = made(t), run = b.start('full'), wrote = (did) => {
    mkdirSync(path.join(run, 'results'), { recursive: true });
    writeFileSync(path.join(run, 'results', 'sweep-1.json'), JSON.stringify({ round: [{ screen: 'כרטיס קריאה', did, tried: { sight: 'ok' } }], claims: [] }));
  };
  b.tool('share', run, '--parts', 'orders');
  wrote(['orders.cancel']);
  b.fill(run, data({}, ['orders.fix'], []));
  assert.match(b.refused('check', run), /round: .*sweep-1.*orders\.cancel/);
  wrote(['orders.edit']);
  assert.match(b.refused('check', run), /round: .*sweep-1.*orders\.edit.*round_names/);
  // the file of whoever saw it stays as they wrote it: the lead says which deed of the map each name is, or why it is none
  b.fill(run, data({ round_names: { 'orders.edit': 'orders.cancel' } }, ['orders.fix'], []));
  assert.match(b.refused('check', run), /round: .*sweep-1.*no row has them in "did": orders\.cancel/, 'what it is has to stand in the round');
  b.fill(run, data({ round_names: { 'orders.edit': 'orders.cancel' } }, ['orders.fix'], ['orders.cancel']));
  assert.match(b.tool('check', run), /^ok/);
  b.fill(run, data({ round_names: { 'orders.edit': 'רק פתח את הטופס' } }));
  assert.match(b.tool('check', run), /^ok/);
  b.fill(run, data({ round_names: { 'orders.edit': '' } }));
  assert.match(b.refused('check', run), /round_names\.orders\.edit/);
  b.fill(run, data({}, ['orders.fix'], ['orders.cancel']));
  wrote(['orders.cancel']);
  assert.match(b.tool('check', run), /^ok/);
});

test('what no way leads to has a row in the report, and what only looks as if it works has one of its own: a menu does lead there', (t) => {
  const b = made(t), run = b.start('full'), dead = finding({ id: 'U2', title: 'לדף המודפס אין קישור מאף מסך', kind: 'dead', area: 'קריאות' }), hollow = finding({ id: 'U3', title: 'הכפתור לא עושה כלום', kind: 'hollow', area: 'קריאות' });
  const tried = { ...audit().round[0].tried, way: ['U2', 'U3'] };
  b.fill(run, data({ findings: [finding({ area: 'קריאות' }), dead, hollow], round: [{ ...audit().round[0], part: 'קריאות', did: ['orders.cancel'], tried }] }));
  b.tool('report', run);
  const said = covered(b, run);
  assert.match(said, /מקומות מתים: עובדים, ואין דרך להגיע אליהם 1[^]{0,40}אין קישור מאף מסך/);
  assert.match(said, /נראים כאילו הם עובדים, ואין מאחוריהם כלום 1[^]{0,40}לא עושה כלום/);
  b.fill(run, data({ findings: [finding({ area: 'קריאות' }), hollow], round: [{ ...audit().round[0], part: 'קריאות', did: ['orders.cancel'], tried: { ...tried, way: ['U3'] } }] }));
  b.tool('report', run);
  assert.doesNotMatch(covered(b, run), /מקומות מתים/, 'a thing that a menu leads to is not called a dead place');
  const other = made(t), none = other.start('full');
  other.fill(none, data());
  other.tool('report', none);
  assert.doesNotMatch(covered(other, none), /מקומות מתים/);
});

test('the name that the map gives a deed is for the tool, and where a person reads it is pointed at', (t) => {
  const b = made(t), run = b.start('full');
  b.fill(run, data({ findings: [finding({ area: 'קריאות', fix: 'להוסיף כפתור ליד orders.cancel' })] }));
  assert.match(b.tool('check', run), /U1\.fix: orders\.cancel/);
  b.fill(run, data());
  assert.doesNotMatch(b.tool('check', run), /programmer/);
});

test('what can be done is said in the language of the report, because the page shows it', (t) => {
  const b = made(t, { orders: { ...ORDERS, can: { ...ORDERS.can, cancel: 'Cancel an order', print: 'PDF' } }, menu: BILLS }), run = b.start('full');
  b.fill(run, data());
  const said = b.refused('check', run);
  assert.match(said, /map\.json.*orders\.cancel/);
  assert.doesNotMatch(said, /orders\.fix|orders\.print/, 'one word of its own is a name');
  b.write({ orders: { can: ORDERS.can } });
  assert.match(b.tool('check', run), /^ok/);
});
