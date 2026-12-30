// The people of a run: dealt by the tool, so that they are not alike, and are not those of the runs before.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { audit, bench, scenario } from './audit-bench.mjs';
import { parse } from '../skills/ux-audit/scripts/lib/person/args.mjs';

const castOf = (b, run) => b.read(path.join(run, 'cast.json')).people;
const keyOf = (p) => Object.values(p.is).join('|');

test('a full run gets a backbone, two panels of three and some who come alone, each with a card that says how they go about it', (t) => {
  const b = bench(t), run = b.start('full', '--language', 'he'), said = b.tool('cast', run), people = castOf(b, run);
  assert.deepEqual(people.map((p) => p.id), ['FLOW1-A', 'FLOW1-B', 'FLOW1-C', 'FLOW1-D', 'FLOW1-E', 'P1-A', 'P1-B', 'P1-C', 'P2-A', 'P2-B', 'P2-C', 'S1', 'S2', 'S3', 'S4', 'WORK1']);
  assert.equal(new Set(people.map((p) => p.name)).size, people.length);
  for (const p of people) {
    assert.match(p.persona, new RegExp(`^${p.name}, ${p.age}, `));
    assert.match(p.persona, /[א-ת]/);
    assert.ok(p.age >= 18 && p.age <= 76 && p.moves > 0 && p.wrong > 0 && Array.isArray(p.open));
    assert.ok(said.includes(p.persona) && p.acts.every((a) => said.includes(a)), p.id);
    assert.ok(p.acts.length >= 1, `${p.id} has no act`);
    assert.ok(said.includes(`Patience for each job: ${p.moves} moves, ${p.wrong} wrong turns.`), p.id);
  }
});

test('the three of a panel are far from each other, and whoever hands the record on is ordinary', (t) => {
  const b = bench(t), run = b.start('full');
  b.tool('cast', run);
  const people = castOf(b, run), of = (start) => people.filter((p) => p.id.startsWith(start));
  for (const panel of ['P1-', 'P2-']) {
    const three = of(panel);
    for (const axis of ['knows', 'skill']) assert.equal(new Set(three.map((p) => p.is[axis])).size, 3, `${panel} ${axis}`);
    assert.ok(three.some((p) => p.is.body !== 'none'), `${panel}: somebody whose eyes or hands are not like the others'`);
    for (const [axis, plain] of [['language', 'own'], ['around', 'quiet'], ['temper', 'calm'], ['body', 'none']]) {
      const odd = three.map((p) => p.is[axis]).filter((level) => level !== plain);
      assert.equal(new Set(odd).size, odd.length, `${panel} ${axis}: two share ${odd}, and nobody can tell by what they part`);
    }
  }
  assert.ok(of('FLOW').every((p) => p.is.knows === 'weeks' && p.is.body === 'none' && p.is.temper === 'calm'));
  assert.equal(new Set(people.filter((p) => !/^(FLOW|WORK)/.test(p.id)).map(keyOf)).size, 10, 'no two are the same');
  const ORDINARY = ['weeks', 'usual', 'headings', 'calm', 'own', 'none', 'quiet'];
  for (const p of people) assert.ok(Object.values(p.is).filter((level) => !ORDINARY.includes(level)).length <= 4, `${p.id} is everything at once: ${keyOf(p)}`);
  const rare = new Set(people.flatMap((p) => Object.entries(p.is).map(([axis, level]) => `${axis}.${level}`)));
  assert.ok(rare.size >= 18, `the levels are spread: ${[...rare].join(' ')}`);
});

test('what few people have in life, few of the group have: each is there, and none of them is most of the group', (t) => {
  const b = bench(t);
  for (let i = 0; i < 5; i += 1) {
    const run = b.start('full');
    b.tool('cast', run);
    const people = castOf(b, run).filter((p) => !/^(FLOW|WORK)/.test(p.id)), share = (axis, level) => people.filter((p) => p.is[axis] === level).length;
    for (const [axis, level] of [['language', 'second'], ['around', 'cut']]) {
      assert.ok(share(axis, level) >= 1 && share(axis, level) <= 4, `run ${i + 1}: ${share(axis, level)} of ${people.length} have ${axis} ${level}`);
    }
    assert.ok(share('body', 'none') >= 3, `run ${i + 1}: ${share('body', 'none')} of ${people.length} have nothing that limits their body`);
  }
});

test('what a limit means is held by the hands, not by the wish', (t) => {
  const b = bench(t);
  let seen = 0;
  for (let i = 0; i < 4; i += 1) {
    const run = b.start('full');
    b.tool('cast', run);
    for (const p of castOf(b, run)) {
      if (p.is.body === 'small') { assert.deepEqual(p.open.slice(0, 2), ['--zoom', '150']); seen += 1; }
      if (p.is.body === 'keys') { assert.deepEqual(p.open.slice(0, 2), ['--hands', 'keyboard']); seen += 1; }
      // who ends sooner ends by wrong turns: with fewer moves a long job would end for them whatever the product does
      if (p.is.temper === 'gives_up') assert.ok(p.wrong <= 3);
      assert.equal(p.moves, p.is.skill === 'low' ? 50 : 40, p.id);
      assert.deepEqual(p.open.slice(-4), ['--moves', String(p.moves), '--wrong', String(p.wrong)]);
      assert.equal(parse(['open', 'x', '--run', 'r', '--address', 'http://localhost:1', '--device', 'phone', ...p.open]).wrong, p.wrong, 'the hands take it as it is');
    }
  }
  assert.ok(seen > 1);
});

test('each brings something that is not so, and each something else: dealt, and written into what they know with the names of this product', (t) => {
  const b = bench(t), before = [];
  for (let i = 0; i < 3; i += 1) {
    const run = b.start('full', '--language', i % 2 ? 'he' : 'en'), said = b.tool('cast', run), people = castOf(b, run), own = people.filter((p) => !/^(FLOW|WORK)/.test(p.id));
    assert.ok(people.filter((p) => /^(FLOW|WORK)/.test(p.id)).every((p) => !p.brings), 'whoever hands the record on brings it right: a wrong name there spoils it for all the others');
    assert.ok(own.every((p) => p.brings?.kind && p.brings.write), `run ${i + 1}`);
    assert.equal(new Set(own.map((p) => p.brings.kind)).size, own.length, 'no two of a run bring the same');
    for (const p of own) assert.ok(said.includes(`${p.brings.kind === 'lacking' ? 'What they do not have' : 'Not so, and they do not know it'} (${p.brings.kind}): ${p.brings.write}`), p.id);
    before.push(own.map((p) => p.brings.kind));
  }
  assert.ok(new Set(before.flat()).size >= 12, 'over three runs every kind was brought');
  const last = Object.values(before.flat().reduce((n, k) => ({ ...n, [k]: (n[k] ?? 0) + 1 }), {}));
  assert.ok(Math.max(...last) - Math.min(...last) <= 1, 'what was brought the least comes first');
});

test('somebody may leave: the line of whoever comes of their own will is there to be copied', (t) => {
  const b = bench(t);
  assert.match(b.tool('cast', b.start('full')), /customer, a guest, a visitor[^]*\n  - Nobody makes them do this/);
});

test('no name and no kind of an earlier run comes again, over many runs', (t) => {
  const b = bench(t), names = new Set(), kinds = new Set();
  for (let i = 0; i < 9; i += 1) {
    const run = b.start('full', '--language', i % 2 ? 'he' : 'en');
    b.tool('cast', run);
    for (const p of castOf(b, run)) {
      assert.ok(!names.has(p.name), `${p.name} came again in run ${i + 1}`);
      names.add(p.name);
      if (/^(FLOW|WORK)/.test(p.id)) continue;
      assert.ok(!kinds.has(keyOf(p)), `${keyOf(p)} came again in run ${i + 1}`);
      kinds.add(keyOf(p));
    }
  }
});

test('a part gets fewer, more can be asked for, and those who were dealt stay', (t) => {
  const b = bench(t), run = b.start('area', '--area', 'orders');
  b.tool('cast', run);
  const first = castOf(b, run);
  assert.deepEqual(first.map((p) => p.id), ['FLOW1-A', 'FLOW1-B', 'FLOW1-C', 'P1-A', 'P1-B', 'P1-C', 'S1', 'S2']);
  b.tool('cast', run, '--alone', '2', '--panels', '1', '--backbone', '0');
  const more = castOf(b, run);
  assert.deepEqual(more.slice(0, first.length), first);
  assert.deepEqual(more.slice(first.length).map((p) => p.id), ['P2-A', 'P2-B', 'P2-C', 'S3', 'S4']);
  assert.match(b.tool('cast', run, '--show'), new RegExp(first[0].name));
  assert.equal(castOf(b, run).length, more.length, 'to look deals nobody');
  assert.match(b.refused('cast', run, '--alone', 'many'), /--alone/);
});

test('a small check gets two or three who come alone', (t) => {
  const b = bench(t), run = b.start('quick');
  b.tool('cast', run);
  assert.deepEqual(castOf(b, run).map((p) => p.id), ['S1', 'S2', 'S3']);
});

test('in a whole check the people come from the dealing, and are called in the report as they were dealt', (t) => {
  const b = bench(t), run = b.start('full'), { panel_not, ...data } = audit();
  b.fill(run, { ...data, mode: 'full' });
  assert.match(b.refused('check', run), /cast: .*audit\.mjs cast/);
  b.tool('cast', run);
  b.fill(run, data);
  const said = b.refused('check', run), who = castOf(b, run).find((p) => p.id === 'S1');
  assert.doesNotMatch(said, /cast: /);
  assert.match(said, new RegExp(`S1\\.persona: ${who.name}`));
  b.fill(run, { ...data, scenarios: [scenario({ persona: who.persona })] });
  assert.doesNotMatch(b.refused('check', run), /S1\.persona/);
  assert.ok(existsSync(path.join(run, 'cast.json')));
});

test('what somebody brought that is not so is told with what came of it, and what went in unseen is a finding or says why not', (t) => {
  const b = bench(t), run = b.start('full'), { panel_not, ...data } = audit();
  b.tool('cast', run);
  const who = castOf(b, run).find((p) => p.id === 'S1'), fill = (brought, more = {}) => b.fill(run, { ...data, scenarios: [scenario({ persona: who.persona, ...(brought ? { brought } : {}), ...more })] });
  const said = (...how) => (fill(...how), b.refused('check', run)), rest = { panel_not: 'רק אדם אחד', work_not: 'רק אדם אחד' }, clean = (...how) => {
    fill(...how);
    b.fill(run, { ...b.read(path.join(run, 'audit.json')), ...rest });
    assert.match(b.tool('check', run), /^ok/);
  };
  const quiet = { status: 'pass', findings: [] };
  assert.match(said(), new RegExp(`S1\\.brought: .*${who.brings.kind}`));
  assert.match(said({ what: 'טלפון ישן', came: 'fine' }), /S1\.brought\.came: one of caught, mended, stopped, through, unused/);
  assert.match(said({ what: 'טלפון ישן', came: 'through' }, quiet), /S1\.brought: .*finding.*why/);
  clean({ what: 'טלפון ישן', came: 'caught' }, quiet);
  clean({ what: 'טלפון ישן', came: 'through', why: 'רק הלקוחה יכולה לדעת' }, quiet);
  clean({ what: 'טלפון ישן', came: 'through' });
  clean(undefined, { ...quiet, status: 'untested' });
});

test('one person of a whole check does the work of a period, and comes to its end with what they wrote down', (t) => {
  const b = bench(t), run = b.start('full'), said = b.tool('cast', run), who = castOf(b, run).find((p) => p.id === 'WORK1');
  assert.deepEqual(Object.values(who.is), ['weeks', 'usual', 'headings', 'calm', 'own', 'none', 'quiet'], 'somebody ordinary: what it shows is of the work');
  const [work, end] = said.slice(said.indexOf('WORK1  ')).split('WORK1-END  ');
  for (const words of [/by heart/, /called away/, /TIRED/, /"paper"/, /"forgotten"/, /"piled"/, /"slow"/, /"mine"/, /that date is typed/]) assert.match(work, words);
  for (const words of [/paper/, /"sums"/]) assert.match(end, words);
  assert.ok(end.includes(who.persona), 'the same person');
  assert.equal(castOf(b, run).filter((p) => p.id.startsWith('WORK')).length, 1, 'dealt once');
});

test('a part, a small check and a second try have no long work, unless it is asked for', (t) => {
  const b = bench(t), long = (run) => castOf(b, run).filter((p) => p.id.startsWith('WORK')).map((p) => p.id);
  for (const mode of ['area', 'quick', 'retest']) {
    const run = b.start(mode, ...(mode === 'area' ? ['--area', 'orders'] : []));
    assert.doesNotMatch(b.tool('cast', run), /WORK1/);
    assert.deepEqual(long(run), [], mode);
  }
  const run = b.start('full');
  b.tool('cast', run, '--work', '0');
  assert.deepEqual(long(run), []);
  b.tool('cast', run, '--work', '1');
  assert.deepEqual(long(run), ['WORK1']);
});
