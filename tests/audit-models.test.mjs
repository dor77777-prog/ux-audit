// Who does what on which model: the person chooses, for a project or for one run, and the people and the page say it.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { hostname } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { audit, bench, finding, scenario } from './audit-bench.mjs';
import { PRESETS, ROLES, inWords, readChoice } from '../skills/ux-audit/scripts/lib/models.mjs';

const castOf = (b, run) => b.read(path.join(run, 'cast.json')).people;
const kept = (b, run) => b.read(path.join(run, 'run.json')).models;
const settings = (b) => b.read(path.join(b.projectHome(), 'settings.json')).models;
const open = (b, ...more) => b.start('full', ...more);
const THREE = 'people=opus+sonnet+haiku';

test('a preset, one model for everybody, or a list by commas over what stands', () => {
  assert.deepEqual(readChoice('strong'), { people: ['opus'], sweeper: 'opus', examiner: 'opus', checker: 'opus', reader: 'sonnet' });
  assert.deepEqual(readChoice('light'), { people: ['sonnet'], sweeper: 'sonnet', examiner: 'opus', checker: 'opus', reader: 'sonnet' });
  assert.deepEqual(readChoice('mixed'), { ...readChoice('strong'), people: ['opus', 'sonnet', 'haiku'] });
  for (const one of ['opus', 'sonnet', 'haiku', 'fable', 'same']) assert.deepEqual(readChoice(one), { people: [one], sweeper: one, examiner: one, checker: one, reader: one });
  assert.deepEqual(readChoice(' people = opus+sonnet , checker=fable '), { ...readChoice('strong'), people: ['opus', 'sonnet'], checker: 'fable' });
  assert.deepEqual(readChoice('checker=haiku', readChoice('light')), { ...readChoice('light'), checker: 'haiku' });
  assert.deepEqual(readChoice('light', readChoice('haiku')), readChoice('light'), 'a preset says all of them anew');
});

test('a word that is not there is refused with what there is', () => {
  for (const bad of ['', 'cheap', 'tester=opus', 'people=gpt', 'people=', 'checker', 'people=opus,sonnet', 'sweeper=opus+sonnet', 'opus+sonnet', 'people=opus checker=opus', 'people=opus+']) {
    assert.throws(() => readChoice(bad), (e) => e.name === 'Problem' || e.constructor.name === 'Problem', bad);
  }
  assert.throws(() => readChoice('people=gpt'), /opus, sonnet, haiku, fable, same/);
  assert.throws(() => readChoice('tester=opus'), /people, sweeper, examiner, checker, reader/);
  assert.throws(() => readChoice('cheap'), /strong, light, mixed/);
  assert.throws(() => readChoice('sweeper=opus+sonnet'), /people/);
});

test('each role is told with what to start its agent, and "same" by the name of the model of the conversation', () => {
  const said = inWords(readChoice('people=opus+sonnet, sweeper=same'));
  for (const role of ROLES) assert.match(said, new RegExp(`^ +${role} .*`, 'm'));
  assert.match(said, /ux-checker.*model: "opus"/);
  assert.match(said, /ux-reader.*model: "sonnet"/);
  assert.match(said, /ux-tester.*opus, sonnet.*audit\.mjs cast/);
  const sweeper = said.split('\n').find((l) => /ux-sweeper/.test(l));
  assert.match(sweeper, /model that this conversation runs on/);
  assert.doesNotMatch(sweeper, /model: "same"|model: "inherit"/);
});

test('what the presets name is what the pages of the agents carry', () => {
  const pageOf = (name) => /^model: (\w+)/m.exec(readFileSync(new URL(`../agents/ux-${name}.md`, import.meta.url), 'utf8'))[1];
  const strong = PRESETS.strong.choice;
  assert.deepEqual([pageOf('tester'), pageOf('sweeper'), pageOf('examiner'), pageOf('checker'), pageOf('reader')], [strong.people[0], strong.sweeper, strong.examiner, strong.checker, strong.reader]);
});

test('"models" says what stands, who chose it, the presets and what was measured, also before any run', (t) => {
  const b = bench(t), said = b.tool('models');
  assert.match(said, /nobody chose yet/);
  for (const name of Object.keys(PRESETS)) assert.match(said, new RegExp(`^ +${name} `, 'm'));
  assert.match(said, /measured[^\n]*strong/);
  assert.match(said, /\/model/);
  assert.equal(existsSync(path.join(b.projectHome(), 'settings.json')), false, 'to look chooses nothing');
});

test('a choice is kept for the project, and a list goes over what stands', (t) => {
  const b = bench(t);
  assert.match(b.tool('models', 'light'), /chosen for this project/);
  b.tool('models', 'checker=fable');
  assert.deepEqual(settings(b), { ...readChoice('light'), checker: 'fable' });
  assert.match(b.tool('models'), /chosen for this project/);
  b.refused('models', 'cheap');
  assert.deepEqual(settings(b), { ...readChoice('light'), checker: 'fable' });
});

test('with --run the choice is for the open run alone, in either order of the words', (t) => {
  const b = bench(t);
  b.tool('models', 'light');
  const run = open(b);
  assert.match(b.tool('models', 'haiku', '--run'), /chosen for this run/);
  assert.deepEqual(kept(b, run), readChoice('haiku'));
  b.tool('models', '--run', 'checker=opus');
  assert.deepEqual(kept(b, run), { ...readChoice('haiku'), checker: 'opus' });
  assert.deepEqual(settings(b), readChoice('light'));
  assert.match(b.tool('models'), /chosen for this run/);
});

test('--run writes into no closed run, and into none of several', (t) => {
  const b = bench(t);
  assert.match(b.refused('models', 'light', '--run'), /open/);
  assert.match(b.refused('models', '--run'), /which|choice/i);
  const run = b.whole(audit());
  assert.match(b.refused('models', 'light', '--run'), /open/);
  assert.equal(kept(b, run), undefined);
  open(b);
  open(b);
  assert.match(b.refused('models', 'light', '--run'), /several/);
});

test('"--run" of the other commands takes its value as before', (t) => {
  const b = bench(t);
  assert.match(b.refused('place', 'https://example.com', '--run'), /--run needs RUN/);
  assert.match(b.refused('place', '--run'), /--run needs RUN/);
});

test('"start" says what stands, and --models is for that run alone', (t) => {
  const b = bench(t);
  let said = b.tool('start', '--mode', 'quick', '--language', 'en');
  assert.match(said, /^models: nobody chose yet \(strong\)$/m);
  b.tool('models', 'light');
  said = b.tool('start', '--mode', 'quick');
  assert.match(said, /^models: light, chosen for this project: .*people sonnet.*checker opus/m);
  said = b.tool('start', '--mode', 'quick', '--models', 'people=haiku');
  assert.match(said, /^models: chosen for this run: people haiku, sweeper sonnet/m);
  const run = /^run: (.+)$/m.exec(said)[1];
  assert.deepEqual(kept(b, run), { ...readChoice('light'), people: ['haiku'] });
  assert.deepEqual(settings(b), readChoice('light'));
});

test('a wrong choice at "start" opens no run', (t) => {
  const b = bench(t);
  assert.match(b.refused('start', '--mode', 'quick', '--language', 'en', '--models', 'cheap'), /strong, light, mixed/);
  assert.equal(existsSync(path.join(b.projectHome(), 'runs')), false);
});

test('each person is dealt a model: the first for whoever hands a record on, and three different ones in a group', (t) => {
  const b = bench(t), run = open(b, '--models', THREE), said = b.tool('cast', run), people = castOf(b, run);
  assert.ok(people.filter((p) => p.id.startsWith('FLOW')).every((p) => p.model === 'opus'));
  for (const panel of ['P1-', 'P2-']) assert.equal(new Set(people.filter((p) => p.id.startsWith(panel)).map((p) => p.model)).size, 3, panel);
  assert.notEqual(people.find((p) => p.id === 'P1-A').model, people.find((p) => p.id === 'P2-A').model, 'one seat is not always one model');
  assert.deepEqual(people.filter((p) => p.id.startsWith('S')).map((p) => p.model), ['opus', 'sonnet', 'haiku', 'opus']);
  for (const p of people) assert.match(said, new RegExp(`^${p.id}  [^\\n]*\\n  model: ${p.model}\\b`, 'm'));
});

test('who is dealt does not turn on the models', (t) => {
  const one = bench(t), other = bench(t), first = open(one), second = open(other, '--models', THREE);
  // who is dealt turns on the name of the run, and the name holds the minute
  const same = path.join(path.dirname(second), path.basename(first));
  renameSync(second, same);
  one.tool('cast', first);
  other.tool('cast', same);
  const without = (b, run) => castOf(b, run).map(({ model, ...p }) => p);
  assert.deepEqual(without(one, first), without(other, same));
  assert.ok(castOf(one, first).every((p) => p.model === 'opus'));
});

test('asked again, those who were dealt keep their model; "same" is said in words; an older cast still prints', (t) => {
  const b = bench(t), run = open(b, '--models', 'sonnet');
  b.tool('cast', run);
  b.tool('models', 'same', '--run');
  const said = b.tool('cast', run, '--alone', '1'), people = castOf(b, run);
  assert.equal(people[0].model, 'sonnet');
  assert.equal(people[people.length - 1].model, 'same');
  assert.match(said, /model: the model that this conversation runs on/);
  assert.doesNotMatch(said, /model: same/);
  const file = path.join(run, 'cast.json');
  writeFileSync(file, JSON.stringify({ people: people.map(({ model, ...p }) => p) }));
  assert.doesNotMatch(b.tool('cast', run, '--show'), /model:/);
});

const after = { ease: 3, again: 'no', tell: 'x', missed: [], change: 'y' };
const result = (id) => ({ id, jobs: [{ job: 'fix', end: 'done', moves: 12, wrong: 3 }], stops: [], after });
const seat = (id, goal) => scenario({ id, goal, persona: 'דנה, יום ראשון', status: 'pass', findings: [] });

/** A run with a group, one job of one's own, and these models dealt. */
function grouped(t, models) {
  const b = bench(t), run = b.start('area', '--area', 'calls');
  const ids = ['P1-A', 'P1-B', 'P1-C', 'P2-A', 'P2-B', 'S1'];
  b.fill(run, audit({ mode: 'area', area: 'calls', panel_not: undefined, cast_not: 'by hand', scenarios: ids.map((id) => seat(id, id.startsWith('P') ? `job ${id.slice(0, 2)}` : 'own')), group: { agree: [{ says: 'x', who: ['P1-A', 'P1-B'] }], split: [] }, findings: [finding()] }));
  b.files(Object.fromEntries(ids.map((id) => [`results/${id}.json`, result(id)])), run);
  if (models) b.files({ 'cast.json': { people: ids.map((id, i) => ({ id, name: 'דנה', persona: 'דנה, יום ראשון', ...(models[i] ? { model: models[i] } : {}) })) } }, run);
  return { b, run };
}
const lineOf = (said, id) => said.split('\n').find((l) => l.startsWith(`  ${id} `));

test('"group" says who ran on which model, for a job whose people did not all run on one', (t) => {
  const { b, run } = grouped(t, ['opus', 'sonnet', 'same', 'haiku', 'haiku', 'opus']), said = b.tool('group', run);
  assert.match(lineOf(said, 'P1-A'), /model: opus$/);
  assert.match(lineOf(said, 'P1-C'), /model: the one of the conversation$/);
  for (const id of ['P2-A', 'P2-B', 'S1']) assert.doesNotMatch(lineOf(said, id), /model/);
});

test('the page says beside each person which model, when they ran on several', (t) => {
  const { b, run } = grouped(t, ['opus', 'sonnet', 'same', 'haiku', 'haiku', 'opus']);
  b.tool('report', run);
  const part = /<section id="group"[^]*?<\/section>/.exec(b.page(run))[0];
  // five sit at the panels, and one came alone
  assert.equal(part.split('<small>מודל: ').length - 1, 6);
  assert.ok(part.includes('Haiku') && part.includes('זה של השיחה'));
});

test('one model for all, or none that is known, is not said beside anybody', (t) => {
  for (const models of [['opus', 'opus', 'opus', 'opus', 'opus', 'opus'], null]) {
    const { b, run } = grouped(t, models);
    b.tool('report', run);
    assert.doesNotMatch(/<section id="group"[^]*?<\/section>/.exec(b.page(run))[0], /מודל:/);
    assert.doesNotMatch(b.tool('group', run), /model:/);
  }
});

test('a choice for the project says so when the open run holds its own', (t) => {
  const b = bench(t);
  open(b, '--models', 'haiku');
  assert.match(b.tool('models', 'light'), /kept for the project[^\n]*open run[^\n]*its own/);
});

test('a file of settings that a person wrote by hand, with one name for the people, is read', (t) => {
  const b = bench(t), run = open(b);
  writeFileSync(path.join(b.projectHome(), 'settings.json'), JSON.stringify({ models: { people: 'sonnet' } }));
  b.tool('cast', run);
  assert.ok(castOf(b, run).every((p) => p.model === 'sonnet'));
});

test('the small word of the model stands on a line of its own also beside a name in the table', () => {
  assert.match(readFileSync(new URL('../skills/ux-audit/report.html', import.meta.url), 'utf8'), /\.seats th small[^{]*\{ display: block/);
});

test('a wrong word that a person wrote by hand into the settings is said with where it stands, and no run is opened', (t) => {
  const b = bench(t);
  open(b);
  const file = path.join(b.projectHome(), 'settings.json'), runs = () => readdirSync(path.join(b.projectHome(), 'runs')).length;
  for (const [models, said] of [[{ people: 'gpt' }, /gpt: no such model/], [{ people: [] }, /no such model/], [{ tester: 'opus' }, /tester: no such role/]]) {
    writeFileSync(file, JSON.stringify({ models }));
    assert.match(b.refused('models'), said);
    assert.match(b.refused('models'), /settings\.json/);
    assert.match(b.refused('start', '--mode', 'quick'), said);
    assert.equal(runs(), 1);
  }
});

test('a choice for one run waits until nobody else writes in this home: what was said of a place at the same moment is not lost', async (t) => {
  const b = bench(t), run = open(b), file = path.join(run, 'run.json'), lock = path.join(b.projectHome(), '.lock'), place = 'http://localhost:4321';
  // another command holds the home, as "place" does while it reads run.json and writes it
  writeFileSync(lock, JSON.stringify({ pid: process.pid, host: hostname(), at: Date.now(), word: 'x' }));
  const before = b.read(file), chosen = b.beside('models', 'light', '--run');
  await new Promise((done) => { setTimeout(done, 1500); });
  assert.deepEqual(b.read(file), before, 'it was written while somebody else held the home');
  writeFileSync(file, JSON.stringify({ ...before, places: { [place]: { is: 'real' } } }));
  rmSync(lock);
  assert.equal((await chosen).status, 0);
  assert.deepEqual([b.read(file).places, kept(b, run)], [{ [place]: { is: 'real' } }, readChoice('light')]);
});
