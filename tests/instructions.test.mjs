// The instructions against the tool: what a page of the skill tells Claude to write, the tool has to take.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { SKILL, WIDE, bench } from './audit-bench.mjs';
import { COMMANDS } from '../skills/ux-audit/scripts/lib/commands.mjs';
import { HANDS, HELP, TESTER } from '../skills/ux-audit/scripts/lib/person/args.mjs';
import { AGAIN } from '../skills/ux-audit/scripts/lib/group.mjs';
import { REASONS } from '../skills/ux-audit/scripts/lib/space-words.mjs';
import { TURNS } from '../skills/ux-audit/scripts/lib/story.mjs';
import { ACTS, COVERED, KINDS, PRIORITIES, PROOFS, RESULTS, STATES, STATUSES } from '../skills/ux-audit/scripts/lib/rules.mjs';

const AGENTS = path.join(SKILL, '..', '..', 'agents');
const pages = [path.join(SKILL, 'SKILL.md'), ...readdirSync(path.join(SKILL, 'references')).map((f) => path.join(SKILL, 'references', f)), ...readdirSync(AGENTS).map((f) => path.join(AGENTS, f))];
const reportPage = readFileSync(path.join(SKILL, 'references', 'report.md'), 'utf8');
const example = JSON.parse(/```json\n([^]*?)\n```/.exec(reportPage)[1]);

/** What the agents of the example wrote, in the forms that their own pages give them. */
const NOTED = {
  'results/FLOW1-A.json': { id: 'FLOW1-A', stops: [{ where: 'Home page', got: 'Nothing about a spend that waits' }], words: ['"Spend"'], not_so: [{ knew: 'The name of the part', was: 'Two parts are called so', told_by: 'I noticed myself' }] },
  'results/FLOW1-B.json': { id: 'FLOW1-B', stops: [{ where: 'Call, spends', got: '"Refused", and no reason' }] },
  'results/check-1.json': { claims: [{ id: 'C1', seen: 'The same, twice' }], seen_on_the_way: ['The reason is not in the list of spends either'] },
  'results/pictures.json': { pictures: example.findings.map((f) => ({ id: f.id, picture: f.evidence[0], says: 'shows', look: 'right' })) },
  'results/sweep-1.json': { claims: [{ id: 'W2', where: 'Call', got: 'Two spends for a moment' }] },
  'story/ST1.json': { id: 'ST1', events: [
    { kind: 'open', record: 'A spend of 240', turn: 'refused', says: 'Asked for on Monday, refused on Tuesday' },
    { kind: 'owes', line: 'answer', who: 'manager', to: 'technician', what: 'say yes or no', day: 1, did: 'The technician asked for a part' },
    { kind: 'places', as: 'manager', places: ['Home page'] },
    { kind: 'done', line: 'answer', day: 2, did: 'The manager refused it, with a reason' },
    { kind: 'ask', questions: [{ n: 1, ask: 'waits', at: 'Home page', as: 'manager', lines: ['answer'], after: 1, day: 2 }] },
    { kind: 'saw', n: 1, is: 'no' },
  ] },
};

test('the example of audit.json passes the check, and makes a report', (t) => {
  const b = bench(t), run = b.start(example.mode, '--language', example.language);
  const pictures = new Set([...example.scenarios, ...example.findings].flatMap((r) => r.evidence ?? []));
  for (const file of pictures) writeFileSync(path.join(run, file), WIDE);
  b.fill(run, example, []);
  b.files(NOTED, run);
  assert.match(b.tool('check', run), /^ok/);
  b.tool('report', run);
});

test('the table of values holds every value that the check takes, and no other', () => {
  const row = (name) => new RegExp(`^\\| \`${name}\` \\|(.*)\\|$`, 'm').exec(reportPage)?.[1] ?? '';
  for (const [name, values] of Object.entries({ status: STATUSES, kind: KINDS, state: STATES, proof: PROOFS, result: RESULTS, coverage: COVERED })) {
    for (const v of values) assert.ok(row(name).includes(`\`${v}\``), `${name}: ${v} is not explained`);
  }
  for (const p of PRIORITIES) assert.match(reportPage, new RegExp(`^\\| \`${p}\` \\|`, 'm'));
});

test('the sweeper is told of every act that the check asks for, and of no other', () => {
  const told = [...readFileSync(path.join(AGENTS, 'ux-sweeper.md'), 'utf8').matchAll(/^\| `([a-z]+)` \|/gm)].map((m) => m[1]);
  assert.deepEqual(told, ACTS);
});

test('a card can open the way to sending inside a trial copy, and never to paying, ordering or deleting', () => {
  const tester = readFileSync(path.join(AGENTS, 'ux-tester.md'), 'utf8'), lead = readFileSync(path.join(SKILL, 'references', 'testers.md'), 'utf8');
  assert.match(tester, /Nothing is paid, ordered for real or deleted[^.]*, whatever your card says/);
  assert.match(tester, /`PLACE` that says where the messages go/);
  assert.match(lead, /PLACE: messages of this copy go to the folder/);
  assert.match(lead, /`T look` named as able to reach real people/);
});

test('a file of settings and keys is opened by nobody, masked neither: whoever reads code is told so', () => {
  const never = readFileSync(path.join(SKILL, 'SKILL.md'), 'utf8').split('## What is never done')[1].split('\n## ')[0];
  assert.match(never, /`\.env`[^\n]*is not opened[^\n]*masked[^\n]*first letters[^\n]*`T look`/);
  assert.match(never, /`\.env`[^\n]*`\.env\.example`[^\n]*is not opened/);
  for (const one of ['ux-examiner.md', 'ux-sweeper.md', 'ux-checker.md']) assert.match(readFileSync(path.join(AGENTS, one), 'utf8'), /`\.env`[^\n]*`\.env\.example`[^\n]*is not opened[^\n]*masked/, one);
});

test('a checker says which note was tried, and the reader writes what the check reads', () => {
  const form = (agent) => JSON.parse(/```json\n([^]*?)\n```/.exec(readFileSync(path.join(AGENTS, agent), 'utf8'))[1]);
  assert.ok(Array.isArray(form('ux-checker.md').claims[0].of), 'without it nobody can count how often a finding came back');
  const { notes, ...reading } = form('ux-reader.md');
  assert.deepEqual(Object.values(notes), ['gone', 'told', 'lost', 'U7']);
  assert.deepEqual(Object.fromEntries(Object.entries(reading).map(([field, [row]]) => [field, Object.keys(row)])), { lines: ['at', 'line', 'says', 'is'], passes_by: ['finding', 'note', 'lost', 'weight'], thin: ['note', 'line', 'is'] });
  const skill = readFileSync(path.join(SKILL, 'SKILL.md'), 'utf8');
  assert.match(skill, /every mode[^\n]*`ux-reader`/);
  assert.match(skill, /`T sheet`/);
  for (const field of ['answered', 'reading_not', 'repeated']) assert.match(reportPage, new RegExp(`^\\| [^|]*\`${field}\``, 'm'), field);
});

test('what a tester is asked at the end is what the tool reads', () => {
  const page = readFileSync(path.join(AGENTS, 'ux-tester.md'), 'utf8'), form = /"after": (\{[^}]*\})/.exec(page)[1];
  assert.deepEqual(Object.keys(JSON.parse(form)), ['ease', 'again', 'tell', 'missed', 'change']);
  assert.deepEqual(JSON.parse(form).again.split('|'), AGAIN);
});

test('whoever has a shell of their own is told that nothing is stopped by its name', () => {
  // A checker once stopped "seq 1 60" by name, while others beside it were waiting in the same words.
  for (const who of ['ux-checker.md', 'ux-examiner.md', 'ux-sweeper.md']) {
    const page = readFileSync(path.join(AGENTS, who), 'utf8');
    assert.match(page, /Close every browser you opened/, who);
    assert.match(page, /never by a name \(`pkill`, `killall`\)/, who);
  }
});

/** Every line of a page is paid for each time it is read, so whoever wants more takes something out. In bytes. */
const LONGEST = { 'SKILL.md': 18800, 'circles.md': 7600, 'connect.md': 7200, 'own-business.md': 11150, 'people.md': 6100, 'real.md': 11900, 'testers.md': 12600 };
/* without it each agent thinks as hard as the conversation that started it: a person who keeps their own at the highest pays for that in seventy agents, and nobody measured what it brings */
test('whoever works in an audit thinks as hard as it was measured, and not as hard as the conversation that began it', () => {
  for (const file of [...readdirSync(AGENTS).filter((f) => f.endsWith('.md')).map((f) => path.join(AGENTS, f)), path.join(SKILL, 'SKILL.md')]) assert.match(readFileSync(file, 'utf8').split(/^---$/m)[1], /^effort: medium$/m, path.basename(file));
});

test('a page does not grow by itself, and what a living system alone needs stands in its own page', () => {
  const of = (name) => pages.find((p) => path.basename(p) === name);
  for (const [name, most] of Object.entries(LONGEST)) {
    assert.ok(of(name), `${name} is not there`);
    const { length } = readFileSync(of(name));
    assert.ok(length <= most, `${name}: ${length} bytes, and ${most} are the most`);
  }
  // the question of a system of one business stands in the page of real places, and nothing else of these commands
  for (const page of pages) if (path.basename(page) !== 'own-business.md') assert.doesNotMatch(readFileSync(page, 'utf8'), /`T space(?! ask --mark)|--made/, path.basename(page));
});

const own = () => readFileSync(path.join(SKILL, 'references', 'own-business.md'), 'utf8');
test('the page of a business of the check is reached from every place where somebody would need it', () => {
  for (const name of ['SKILL.md', 'real.md', 'people.md']) {
    const page = readFileSync(pages.find((p) => path.basename(p) === name), 'utf8');
    assert.match(page, name === 'SKILL.md' ? /\]\(references\/own-business\.md\)/ : /\]\(own-business\.md(#[a-z-]+)?\)/, name);
  }
});

test('the examples of a business are of no single kind: what the package is for is every system that holds many', () => {
  assert.doesNotMatch(own(), /מוסך|garage|mechanic/i);
  for (const l of ['he', 'en']) assert.doesNotMatch(readFileSync(path.join(SKILL, 'words', `${l}.json`), 'utf8'), /מוסך|מוסכ|garage|mechanic|מכונא/i, l);
});

test('where businesses order from each other the check only looks: the hold does not know such an order, so the page says it and the commands ask', () => {
  assert.match(own(), /order, book, bid or write to another\*\*[^\n]*The hold does not know such an order[^\n]*only look[^\n]*copy[^\n]*`--apart`/);
  for (const command of ['open', 'given']) assert.match(own(), new RegExp(`T space ${command} URL[^\\n]*--apart`), command);
});

test('the page of a business of the check names every reason that the tool takes, and no other', () => {
  const told = [...own().matchAll(/^\| `([a-z]+)` \|/gm)].map((m) => m[1]);
  assert.deepEqual(told, REASONS);
});

test('every command that the instructions name is there, with the options they give it', () => {
  const names = Object.keys(COMMANDS);
  // The commands that open and close a business come from another hand. As long as not one of them is in, the page may name them already; with the first one all are asked for.
  const coming = names.some((n) => n.startsWith('space') && n !== 'space ask') ? /(?!)/ : /^space( (open|given|allow|gone|stays|returned|failed|looked)\b.*)?$/;
  let seen = 0;
  for (const page of pages) {
    for (const [, words] of readFileSync(page, 'utf8').matchAll(/`(?:T|audit\.mjs) ([a-z][^`]*)`/g)) {
      if (coming.test(words)) continue;
      const command = names.filter((n) => words === n || words.startsWith(`${n} `)).sort((a, b) => b.length - a.length)[0];
      assert.ok(command, `${path.basename(page)}: "${words}" is no command`);
      for (const [, option] of words.matchAll(/--([a-z-]+)/g)) assert.ok(option in (COMMANDS[command].options ?? {}), `${path.basename(page)}: --${option} is not an option of ${command}`);
      seen += 1;
    }
  }
  assert.ok(seen > 12, `only ${seen} commands were found in the pages`);
});

test('every page that a page links to is there', () => {
  for (const page of pages) {
    for (const [, to] of readFileSync(page, 'utf8').matchAll(/\]\((?!https?:)([^)#]+)(?:#[^)]*)?\)/g)) assert.doesNotThrow(() => readFileSync(path.join(path.dirname(page), to)), `${path.basename(page)}: ${to}`);
  }
});

test('the help of the hands names every command and every option that they take, and no other', () => {
  const said = new Set([...HELP.matchAll(/(?:^ {2}|\| )([a-z][a-z-]*)(?= |$)/gm)].map((m) => m[1]));
  assert.deepEqual([...said].filter((c) => c in HANDS).sort(), Object.keys(HANDS).sort());
  const options = new Set(Object.values(HANDS).flatMap((c) => [...(c.flags ?? []), ...(c.switches ?? [])]).concat('over'));
  assert.deepEqual([...new Set([...HELP.matchAll(/--([a-z][a-z-]*)/g)].map((m) => m[1]))].sort(), [...options].sort());
});

test('what the instructions tell a tester to do with the hands, the hands can do', () => {
  const tester = readFileSync(path.join(AGENTS, 'ux-tester.md'), 'utf8');
  const told = [...tester.matchAll(/`(?:HANDS )?([a-z]+) ME\b/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(told)].sort(), [...TESTER].sort());
  for (const page of pages) {
    for (const [, command, rest] of readFileSync(page, 'utf8').matchAll(/`(?:person\.mjs )?(open|state|fill-secret|record|strip|close|press …|net)\b([^`]*)`/g)) {
      const spec = HANDS[command.split(' ')[0]];
      for (const [, option] of rest.matchAll(/--([a-z-]+)/g)) assert.ok([...(spec.flags ?? []), ...(spec.switches ?? [])].includes(option), `${path.basename(page)}: --${option} is not an option of ${command}`);
    }
  }
});

/** What came to Node after 18.0, or never stood in it. Whatever is really needed of these is written in another way. */
const NEWER = [
  [/\.(toSorted|toReversed|toSpliced)\(/, 'Node 20'], [/\bimport\.meta\.(dirname|filename)\b/, 'Node 20.11'], [/\b(Object|Map)\.groupBy\(/, 'Node 21'], [/\bPromise\.(withResolvers|try)\(/, 'Node 22'], [/\bArray\.fromAsync\(/, 'Node 22'],
  [/\.(isWellFormed|toWellFormed)\(/, 'Node 20'], [/\bURL\.(canParse|parse)\(/, 'Node 18.17'], [/\bprocess\.loadEnvFile\(/, 'Node 20'], [/\bstyleText\b/, 'Node 20'], [/\bglobSync\b|node:sqlite/, 'Node 22'], [/\bnew WebSocket\(/, 'Node 22'],
  [/\bwith \{ type: ['"]json['"] \}/, 'Node 18.20'], [/\.(intersection|difference|symmetricDifference|isSubsetOf|isSupersetOf|isDisjointFrom)\(/, 'Node 22'], [/\breaddirSync\(.*recursive/, 'Node 18.17'], [/\.parentPath\b/, 'Node 18.20'], [/\/[dgimsuy]*v[dgimsuy]*(?=[,;)\].])/, 'Node 20'], [/\bcrypto\.hash\(/, 'Node 21'],
];
test('one version of Node is asked for everywhere: the oldest that the browser of the testers runs on', () => {
  const at = (f) => readFileSync(path.join(SKILL, '..', '..', f), 'utf8');
  assert.equal(JSON.parse(at('package.json')).engines.node, '>=20');
  for (const f of ['README.md', 'README.he.md', 'install.mjs', 'skills/ux-audit/scripts/audit.mjs', 'skills/ux-audit/scripts/lib/doctor.mjs', 'skills/ux-audit/scripts/lib/commands.mjs', 'skills/ux-audit/words/he.json', 'skills/ux-audit/words/en.json']) {
    assert.match(at(f), /\b20\b/, f);
    assert.doesNotMatch(at(f), /Node 18|[Vv]ersion 18|גרסה 18|צריך 18|[<=] 18\b/, f);
  }
});

// Stricter than what is promised, and it costs nothing.
test('nothing that is newer than Node 18 is used', () => {
  const files = [];
  const into = (folder) => readdirSync(folder, { withFileTypes: true }).forEach((d) => (d.isDirectory() ? into(path.join(folder, d.name)) : /\.mjs$/.test(d.name) && files.push(path.join(folder, d.name))));
  into(path.join(SKILL, 'scripts'));
  files.push(path.join(SKILL, '..', '..', 'install.mjs'));
  assert.ok(files.length > 25);
  for (const file of files) for (const [way, since] of NEWER) assert.doesNotMatch(readFileSync(file, 'utf8'), way, `${path.basename(file)}: since ${since}`);
});

test('a story over days is played by one examiner of its own, whose page is short and whose commands are there', () => {
  const page = readFileSync(path.join(SKILL, 'references', 'lenses.md'), 'utf8'), lens = page.split(/^## 12\. /m)[1]?.split(/^## /m)[0] ?? '';
  assert.ok(lens, 'lens 12');
  assert.ok(lens.trim().split('\n').length <= 25, `${lens.trim().split('\n').length} lines`);
  for (const turn of TURNS) assert.ok(lens.includes(`\`${turn}\``), turn);
  for (const command of Object.keys(COMMANDS).filter((c) => c.startsWith('story '))) assert.ok(lens.includes(`T ${command}`), command);
  assert.match(page, /a fifth the twelfth/);
  const step = readFileSync(path.join(SKILL, 'SKILL.md'), 'utf8').split('\n').find((l) => l.includes('agents `ux-examiner`'));
  assert.match(step, /In `full`, five agents[^]*\(lens 12[^]*In `area` these three alone/);
  assert.match(readFileSync(path.join(AGENTS, 'ux-examiner.md'), 'utf8'), /^\*\*When you get lens 12:\*\*.*`T story`/m);
  assert.deepEqual(Object.keys(example.stories[0]), ['id', 'came'], 'the rest is written by the tool');
  assert.match(reportPage, /^\| `stories`, `story_not` \|/m);
});
