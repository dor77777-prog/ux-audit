// The command of the guard, where it opens no browser: what it refuses, what it lists, and that its page names nothing that is not there.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { audit, bench, printOf } from './audit-bench.mjs';
import { COMMANDS as AUDIT } from '../skills/ux-audit/scripts/lib/commands.mjs';

const SKILL = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'guard'), GUARD = path.join(SKILL, 'scripts', 'guard.mjs');
const { COMMANDS, parse } = await import('../skills/guard/scripts/lib/command.mjs');

/** Runs the guard in the project of a bench, with a person's home of its own: what stands in it tells whether a browser was opened. */
function guard(b, ...args) {
  const home = path.join(b.root, 'person');
  const r = spawnSync(process.execPath, [GUARD, ...args], { encoding: 'utf8', cwd: b.project, env: { ...b.env, UX_AUDIT_PERSON_HOME: home } });
  assert.doesNotMatch(r.stderr, /\n\s+at .+:\d+:\d+/, 'it fell');
  assert.ok(!existsSync(home), 'no browser was opened');
  return { code: r.status, said: r.stdout + r.stderr };
}
const record = (address = 'http://localhost:4600/', more = {}) => ({
  member: 's1', between: [], outside: [], sessions: [{ at: '2026-12-30T09:00:00.000Z', device: 'phone', hands: 'both', zoom: 100, dark: false, address, origins: [new URL(address).origin], signedIn: false, ...more }],
  jobs: [{ name: 'one', entries: [{ at: '2026-12-30T09:00:01.000Z', act: 'press', words: 'Password' }, { at: '2026-12-30T09:00:02.000Z', act: 'type', text: 'Kq7-horse-55' }, { at: '2026-12-30T09:00:03.000Z', act: 'press', words: 'Enter' }] }],
});
function played(t, address, more) {
  const b = bench(t), run = b.whole(audit());
  b.files({ 'people/s1/record.json': record(address, more) }, run);
  return { b, run };
}

test('the list says which ways there are, what has to be given for them, and where each finding is; and no word that is hidden', (t) => {
  const { b, run } = played(t, undefined, { signedIn: true }), { code, said } = guard(b, 'list', run, '--language', 'en');
  assert.equal(code, 0, said);
  assert.match(said, /S1: 4 steps/);
  assert.match(said, /step 3.*GUARD_S1_2/);
  assert.match(said, /--state s1=FILE/);
  assert.match(said, /U1 \[/);
  assert.doesNotMatch(said, /horse/);
});

test('a run whose records are gone, and one of a place that real people use, are refused, each in its own words', (t) => {
  const b = bench(t), empty = b.whole(audit());
  assert.match(guard(b, 'keep', empty, '--folder', b.root, '--up', 'x').said, /records .* are gone/);
  const real = played(t, 'https://shop.example.com/');
  const { code, said } = guard(real.b, 'keep', real.run, '--folder', real.b.root, '--up', 'x');
  assert.equal(code, 1);
  assert.match(said, /real people use/);
});

test('an address that nobody called a place for trying is refused before anything opens, whatever stands beside it', (t) => {
  const { b, run } = played(t);
  const { code, said } = guard(b, 'keep', run, '--address', 'https://shop.example.com');
  assert.equal(code, 1);
  assert.match(said, /https:\/\/shop\.example\.com.*real people/s);
  assert.match(said, /--is trial/);
  assert.match(guard(b, 'keep', run, '--address', 'http://localhost:1', '--also', 'https://api.example.com').said, /https:\/\/api\.example\.com/);
});

test('the project itself is never started, and a command with a key in it is not taken', (t) => {
  const { b, run } = played(t), before = printOf(b.project);
  assert.match(guard(b, 'keep', run, '--folder', b.project, '--up', 'node server.js').said, /not a copy/);
  const copy = path.join(b.root, 'the copy');
  mkdirSync(copy);
  const { said } = guard(b, 'keep', run, '--folder', copy, '--up', 'DB=postgres://u:hunter22@localhost/x node server.js');
  assert.match(said, /settings of the copy/);
  assert.doesNotMatch(said, /hunter22/);
  assert.equal(printOf(b.project), before);
});

test('walking before anything was kept says what comes first, and a word that is not known is refused with those that are', (t) => {
  const { b, run } = played(t);
  assert.match(guard(b, 'walk', run).said, /keep/);
  assert.match(guard(b, 'keep', run).said, /--folder.*--up.*--address/s);
  assert.match(guard(b, 'walk', '--fodler', 'x').said, /--fodler.*--folder/s);
  assert.match(guard(b, 'run').said, /keep, walk, list/);
  assert.equal(guard(b, '--help').code, 0);
});

test('the page of the skill names commands and options that the tool takes, and says every one of them', () => {
  const page = readFileSync(path.join(SKILL, 'SKILL.md'), 'utf8'), named = new Set([...page.matchAll(/(?<![\w-])--([a-z]+)/g)].map((m) => m[1])), known = new Set(Object.values(COMMANDS).flatMap((c) => Object.keys(c.options)));
  // these belong to audit.mjs and to person.mjs, whose lines stand on the page too
  assert.deepEqual([...named].filter((o) => !known.has(o) && !['is', 'says', 'save', 'name', 'help'].includes(o)), []);
  assert.deepEqual([...known].filter((o) => !named.has(o) && o !== 'language'), []);
  for (const [, line] of page.matchAll(/^\s*G ((?:keep|walk|list)[^\n]*)$/gm)) assert.doesNotThrow(() => parse(line.match(/"[^"]*"|\S+/g).map((w) => w.replace(/^"|"$/g, ''))), line);
  // and what it says of audit.mjs is there as well
  for (const [, words] of page.matchAll(/`T ([a-z][^`]*)`/g)) {
    const command = Object.keys(AUDIT).filter((n) => words === n || words.startsWith(`${n} `)).sort((a, b) => b.length - a.length)[0];
    assert.ok(command, `"T ${words}" is no command`);
    for (const [, option] of words.matchAll(/--([a-z-]+)/g)) assert.ok(option in (AUDIT[command].options ?? {}), `--${option} is not an option of ${command}`);
  }
  assert.match(page, /^description: .*[\u0590-\u05FF]/m);
  assert.ok(page.split('\n').length < 90, 'short');
});

test('nothing in the guard is newer than Node 20', () => {
  for (const file of ['guard.mjs', 'lib/command.mjs', 'lib/rounds.mjs', 'lib/eyes.mjs', 'lib/facts.mjs', 'lib/place.mjs', 'lib/tell.mjs', 'lib/walk.mjs', 'lib/steps.mjs', 'lib/play.mjs', 'lib/living.mjs']) {
    const text = readFileSync(path.join(SKILL, 'scripts', file), 'utf8');
    assert.doesNotMatch(text, /Object\.groupBy|Map\.groupBy|Promise\.withResolvers|import\.meta\.(dirname|filename|main)|\.(union|intersection|difference|isSubsetOf)\(|Promise\.try|URL\.parse\(|Array\.fromAsync|RegExp\.escape|\bglobSync/, file);
  }
});
