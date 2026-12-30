// What the agents of a run wrote down, and whether the report took it or said why not: nothing that somebody saw is lost on the way.
import assert from 'node:assert/strict';
import test from 'node:test';
import { audit, bench, finding } from './audit-bench.mjs';

const RESULTS = {
  'results/S4.json': { id: 'S4', stops: [{ where: 'כרטיס קריאה', wanted: 'לתקן טלפון', got: 'אין איפה' }, { where: 'רשימה', got: 'השורה נעלמה' }], words: ['סלוט'], not_for_me: ['החוזה מתחיל בינואר, ובכרטיס כתוב דצמבר'], slips: ['לחצתי בלי לקרוא'], keep: ['מהיר'] },
  'results/sweep-1.json': { round: [], claims: [{ id: 'W1', act: 'twice', where: 'כרטיס קריאה', got: 'שתי קריאות', weight: 'P2' }] },
  'results/examine-1.json': { findings: [{ title: 'שני מקומות לאותו לקוח', where: 'לקוחות', happened: 'כל אחד מחזיק טלפון אחר' }], handoffs: [{ from: 'מוקדנית', to: 'טכנאי', what: 'קריאה חדשה', sees: 'כרטיס', back: '', result: 'ok' }, { from: 'טכנאי', to: 'מוקדנית', what: 'חלק חסר', sees: 'שום דבר', back: '', result: 'silent' }], patterns: ['אותה סיבה'], right: ['טוב'] },
  'results/check-1.json': { claims: [{ id: 'C1', what: 'product', seen: 'חזר' }], seen_on_the_way: ['התאריך מופיע הפוך'] },
  'results/pictures.json': { pictures: [{ id: 'U1', picture: 'shots/S1-01.png', says: 'shows' }] },
  'results/map-1.json': { orders: { title: 'קריאות' }, suspicions: ['הכפתור לא עושה כלום'] },
};
const ALL = ['S4:1', 'S4:2', 'S4:word-1', 'S4:other-1', 'sweep-1:W1', 'examine-1:1', 'examine-1:hand-2', 'check-1:way-1', 'map-1:suspicion-1'];

function run(t, data, results = RESULTS) {
  const b = bench(t), at = b.start(data.mode);
  b.fill(at, data);
  b.files(results, at);
  return { b, at };
}

test('whatever an agent wrote stands in a finding, or among what was left out with the reason', (t) => {
  const bare = run(t, audit()), out = bare.b.refused('check', bare.at);
  assert.match(out, /9 things that were noted are neither in a finding .*from.* nor in left_out/);
  for (const id of ALL) assert.ok(out.includes(id), id);
  assert.match(out, /audit\.mjs claims/);
  const told = run(t, audit({ findings: [finding({ from: ['S4:1', 'sweep-1:W1', 'examine-1:1', 'examine-1:hand-2', 'S4:other-1'] })], left_out: [{ claims: ['S4:2', 'S4:word-1', 'check-1:way-1'], why: 'לא חזר אצל הבודק' }, { claims: ['map-1:suspicion-1'], why: 'ידוע: known-issues 3' }] }));
  assert.match(told.b.tool('check', told.at), /^ok/);
});

test('a name that nobody wrote is refused, and so is a thing left out with no reason, or in both places', (t) => {
  const rest = (claims) => [{ claims, why: 'לא חזר' }];
  const of = (more) => { const { b, at } = run(t, audit(more)); return b.refused('check', at); };
  assert.match(of({ findings: [finding({ from: ['S9:4'] })], left_out: rest(ALL) }), /U1\.from: S9:4/);
  assert.match(of({ left_out: [{ claims: ALL, why: '' }] }), /left_out\[0\]\.why/);
  assert.match(of({ findings: [finding({ from: ['S4:1'] })], left_out: rest(ALL) }), /S4:1 .*both/);
});

test('a file that an agent left broken is said by its name, and does not pass for nothing', (t) => {
  const { b, at } = run(t, audit(), { 'results/S4.json': '{"id": "S4", ' });
  assert.match(b.refused('check', at), /results\/S4\.json/);
  assert.match(b.tool('claims', at), /results\/S4\.json/);
});

test('claims shows what was not taken yet, in a line each with its place and its words', (t) => {
  const { b, at } = run(t, audit({ findings: [finding({ from: ['S4:1'] })] })), out = b.tool('claims', at);
  assert.doesNotMatch(out, /S4:1\b/);
  assert.match(out, /S4:2 +רשימה · השורה נעלמה/);
  assert.match(out, /sweep-1:W1 +P2 · כרטיס קריאה · שתי קריאות/);
  assert.match(out, /examine-1:1 +שני מקומות לאותו לקוח · לקוחות · כל אחד מחזיק טלפון אחר/);
  assert.match(out, /examine-1:hand-2 +טכנאי · מוקדנית · חלק חסר · שום דבר/);
  assert.doesNotMatch(out, /hand-1/, 'what arrived whole is no question');
  assert.match(out, /check-1:way-1 +התאריך מופיע הפוך/);
  assert.match(b.tool('claims', at, '--all'), /S4:1 +כרטיס קריאה · אין איפה +\(U1\)/);
});

test('what a role came for and did not find on its screen is a note like any other, and what stood there is not', (t) => {
  const line = (answer, more = {}) => ({ role: 'מוקדנית', area: 'קריאות', line: `לדעת מי הטכנאי ${answer}`, answer, where: 'כרטיס קריאה', ...more });
  const { b, at } = run(t, audit(), { 'results/needs-1.json': { needs: [line('there'), line('missing'), line('elsewhere'), line('differs', { got: 'שני שמות' })] } }), out = b.tool('claims', at);
  assert.doesNotMatch(out, /need-1\b/);
  assert.match(out, /needs-1:need-2 +מוקדנית · קריאות · לדעת מי הטכנאי missing · missing · כרטיס קריאה/);
  assert.match(out, /needs-1:need-3 .*elsewhere/);
  assert.match(out, /needs-1:need-4 .*שני שמות/);
});

test('a draft with nothing in it can be asked too, and a run that has no agents is asked for nothing', (t) => {
  const b = bench(t), at = b.start('full');
  b.files(RESULTS, at);
  assert.match(b.tool('claims', at), /S4:2/);
  const quiet = run(t, audit({ mode: 'quick' }), {});
  assert.match(quiet.b.tool('check', quiet.at), /^ok/);
  assert.match(quiet.b.tool('claims', quiet.at), /nothing/);
});

test('what somebody comes for and can do without is kept in the file and asks nothing; lines that nobody answered are told in one', (t) => {
  const line = (answer, without) => ({ role: 'מוקדנית', area: 'קריאות', line: 'לדעת מי הטכנאי', answer, where: 'כרטיס', got: '', ...(without === undefined ? {} : { without }) });
  const { b, at } = run(t, audit(), { 'results/needs-1.json': { needs: [line('missing', 'phone'), line('missing', ''), line('differs', 'wrong'), line(''), line('')] } }), out = b.tool('claims', at);
  assert.match(out, /^3 of 3 things/m);
  assert.match(out, /needs-1:need-1 /);
  assert.match(out, /needs-1:need-3 /);
  assert.match(out, /needs-1:unanswered +2 /);
});

test('a picture that does not show its finding to somebody who was not there is changed, or the finding says so in words', (t) => {
  const told = { from: ALL.filter((id) => id !== 'check-1:way-1') }, left_out = [{ claims: ['check-1:way-1'], why: 'לא חזר' }];
  const with_ = (says, more = {}) => { const { b, at } = run(t, audit({ findings: [finding({ ...told, ...more })], left_out }), { ...RESULTS, 'results/pictures.json': { pictures: [{ id: 'U1', picture: 'shots/S1-01.png', says }] } }); return [b, at]; };
  const [b, at] = with_('wrong moment');
  assert.match(b.refused('check', at), /U1: .*S1-01\.png.*wrong moment/);
  for (const [says, more] of [['shows'], ['cannot be seen', { evidence: [], no_picture: 'שום דבר לא קרה: כתוב רק "נשמר"' }]]) { const [x, there] = with_(says, more); assert.match(x.tool('check', there), /^ok/); }
});

test('where somebody repeated the claims, somebody fresh also held the pictures beside the findings', (t) => {
  const { 'results/pictures.json': _, ...without } = RESULTS;
  const { b, at } = run(t, audit({ findings: [finding({ from: ALL })] }), without);
  assert.match(b.refused('check', at), /results\/pictures\.json/);
});

/** A run with one finding, its pictures, and what those who held them wrote. */
function pictured(t, more, held, asks = 3) {
  const from = ALL.filter((id) => id !== 'check-1:way-1'), b = bench(t), at = b.start('full'), about = at + '/run.json';
  b.files({ 'run.json': { ...b.read(about), asks } }, at);
  b.fill(at, audit({ findings: [finding({ from, ...more })], left_out: [{ claims: ['check-1:way-1'], why: 'לא חזר' }] }), ['S1-01.png', 'S1-02.png', 'S1-03.png']);
  b.files({ ...RESULTS, ...Object.fromEntries(Object.entries(held).map(([name, pictures]) => [`results/${name}.json`, { pictures }])) }, at);
  return { b, at };
}
const row = (n, says = 'shows', more = {}) => ({ id: 'U1', picture: `shots/S1-0${n}.png`, says, ...more });

test('a picture that came in the place of another is held too, or it is as good as the first', (t) => {
  const swapped = { evidence: ['shots/S1-02.png'] };
  const alone = pictured(t, swapped, { pictures: [row(1, 'wrong moment')] });
  assert.match(alone.b.refused('check', alone.at), /1 findings? stands? beside a picture that nobody held.*U1 \(shots\/S1-02\.png\).*pictures-2\.json/);
  const again = pictured(t, swapped, { pictures: [row(1, 'wrong moment')], 'pictures-2': [row(2)] });
  assert.match(again.b.tool('check', again.at), /^ok/);
  const worse = pictured(t, swapped, { pictures: [row(2)], 'pictures-2': [row(2, 'cannot be seen')] });
  assert.match(worse.b.refused('check', worse.at), /U1: .*S1-02\.png.*cannot be seen/, 'the last word counts');
});

test('a picture that does not show it goes: a sentence beside it does not make it show', (t) => {
  const { b, at } = pictured(t, { no_picture: 'שום דבר לא קרה' }, { pictures: [row(1, 'cannot be seen')] });
  assert.match(b.refused('check', at), /U1: .*S1-01\.png.*cannot be seen/);
});

test('a change is shown by two pictures, before and after, and they are held together', (t) => {
  const two = { evidence: ['shots/S1-01.png', 'shots/S1-02.png'] }, both = row(1, 'shows', { after: 'shots/S1-02.png' });
  const good = pictured(t, two, { pictures: [both] });
  assert.match(good.b.tool('check', good.at), /^ok/);
  const other = pictured(t, { evidence: ['shots/S1-01.png', 'shots/S1-03.png'] }, { pictures: [both] });
  assert.match(other.b.refused('check', other.at), /U1 \(shots\/S1-01\.png/);
});

test('whoever held them under other names is understood, and a run from before is asked for what it was asked', (t) => {
  const named = pictured(t, {}, { pictures: [{ finding: 'U1', picture: 'shots/S1-01.png', verdict: 'wrong screen' }] });
  assert.match(named.b.refused('check', named.at), /U1: .*wrong screen/);
  const before = pictured(t, { evidence: ['shots/S1-02.png'] }, { pictures: [row(1, 'wrong moment')] }, 2);
  assert.match(before.b.tool('check', before.at), /^ok/);
});
