// The commands: one table, from which the words are parsed, the help is written, and the instructions are checked.
import path from 'node:path';
import { Problem } from './base.mjs';
import { cast, castInWords, castOf } from './cast.mjs';
import { claimsInWords, claimsOf, takenBy } from './claims.mjs';
import { compare, compareInWords } from './compare.mjs';
import { doctor, doctorInWords } from './doctor.mjs';
import { due, dueInWords } from './due.mjs';
import { groupInWords, toldOf } from './group.mjs';
import { DECIDED, inState, ledgerOf, lineOf, settle, takeIds, waitsForALook } from './ledger.mjs';
import { look, lookInWords } from './look.mjs';
import { makeMap, mapInWords } from './map.mjs';
import { auditsOf, canOf, useInWords } from './use.mjs';
import { addPerson, peopleOf, personGone, personLine } from './people.mjs';
import { homeOf, moveHome, rootOf, settingsOf } from './places.mjs';
import { freePorts } from './ports.mjs';
import { checked, mapOfRun, report } from './report.mjs';
import { MODES, jargonOf } from './rules.mjs';
import { auditOf, runFolder, runsOf, start } from './runs.mjs';
import { heavyOf, tidy } from './tidy.mjs';
import { wordsOf } from './words.mjs';

const home = (a) => homeOf(rootOf(a.options.project ?? '.'));
const root = (a) => rootOf(a.options.project ?? '.');
const json = (data) => JSON.stringify(data, null, 2);

/** The language of what is said to a person: what was asked for, or what the last audit was written in. */
const language = (a, at) => a.options.language ?? settingsOf(at).language ?? 'en';

/** Less than this, in megabytes, is not worth a word. */
const HEAVY = 50;

const RUN = { name: 'RUN', optional: true };
const JSON_OPTION = { json: { says: 'the same as data, for a program' } };
const LANGUAGE = { language: { value: 'he|en', says: 'the language of the words; without it, the language of the last run' } };

export const COMMANDS = {
  doctor: {
    says: 'is this computer ready: Node, the browser tool, a browser that opens, pictures, the home. Each line: fine, or the one thing to do',
    options: { 'no-browser': { says: 'do not open a browser now' }, ...JSON_OPTION, ...LANGUAGE },
    act: async (a) => {
      const at = home(a), words = wordsOf(language(a, at)), said = await doctor(at, words, { browser: !a.options['no-browser'] });
      return { text: a.options.json ? json(said) : doctorInWords(said, words), code: said.ok ? 0 : 1 };
    },
  },
  look: {
    says: 'what can be told of the project by reading: its kind, how it starts, roles, what may reach real people. Each line with its file and how sure it is',
    options: { avoid: { value: 'a,b', says: 'what is closed: not opened and not named. Each item is a path, the beginning of a name, or a pattern with *. One that closes nothing is said' }, ...JSON_OPTION },
    more: ['It runs nothing and writes nothing. A variable is named, and said to be empty, local, a place for trying or real; its value is never printed. Whatever is not plainly local is real.', '"file says" is written in the file that stands beside it; "guess" is told from a name alone.'],
    act: (a) => {
      const said = look(root(a), String(a.options.avoid ?? '').split(','));
      return a.options.json ? json(said) : lookInWords(said);
    },
  },
  map: {
    says: 'the map of the product, map.json in the home: its parts by the pages of each, its records, who played where and what was never played. Made again, it adds what is new and keeps what was written into it',
    options: { avoid: { value: 'a,b', says: 'what is closed, as in look. It is remembered' }, ...JSON_OPTION },
    act: (a) => {
      const at = home(a), made = makeMap(root(a), at, a.options.avoid === undefined ? undefined : String(a.options.avoid).split(',').map((s) => s.trim()).filter(Boolean));
      return a.options.json ? json(made.map) : mapInWords(made, at, useInWords(made.map, auditsOf(at)));
    },
  },
  ports: {
    says: 'free ports for the copies of the product (3, or as many as you say): nobody on this computer answers there, by either of its two ways',
    words: [{ name: 'N', optional: true }],
    act: async (a) => {
      const many = a.words[0] ?? '3';
      if (!/^([1-9]|1\d|20)$/.test(many)) throw new Problem('ports: how many, a whole number from 1 to 20');
      const ports = await freePorts(Number(many));
      if (ports.length < many) throw new Problem(`ports: only ${ports.length} were found free`);
      return `${ports.join(' ')}\nAfter a start: ask once, and see in the log of your own server that it was asked. No line there: somebody else answers, take another port.`;
    },
  },
  home: {
    says: 'where the audits of this project are kept',
    options: { set: { value: 'DIR', says: 'keep them there from now on; what exists moves along. A place inside the project has to be outside git' } },
    act: (a) => (a.options.set ? moveHome(root(a), a.options.set) : home(a)),
  },
  start: {
    says: 'open a run: its folder, a draft to fill, and what is known (open, fixed, refused, the test people)',
    options: {
      mode: { value: MODES.join('|'), must: true, says: 'how much is checked' },
      area: { value: '"…"', says: 'which part, for --mode area' },
      language: { value: 'he|en', says: 'the language of the report; it is remembered for the next runs' },
    },
    act: (a) => {
      const heavy = heavyOf(runsOf(home(a)).filter((r) => r.reported).map((r) => r.folder));
      return `${start(root(a), a.options)}${heavy < HEAVY ? '' : `\nthe runs before hold ${heavy} MB that no report needs. They go with: audit.mjs tidy`}`;
    },
  },
  id: {
    says: 'the next number for a finding, kept for this run alone (two runs at once never get the same)',
    words: [RUN],
    options: { many: { value: 'N', says: 'several at once' } },
    act: (a) => {
      const many = Number(a.options.many ?? 1);
      if (!Number.isInteger(many) || many < 1 || many > 200) throw new Problem('--many: a number from 1 to 200');
      const folder = runFolder(root(a), a.words[0]);
      return takeIds(path.dirname(path.dirname(folder)), path.basename(folder), many).join(' ');
    },
  },
  claims: {
    says: 'what the agents of the run noted (RUN/results) and stands nowhere in audit.json yet, a line each: it goes into a finding, or is left out with a reason',
    words: [RUN],
    options: { all: { says: 'also what was taken already, and by which finding' } },
    act: (a) => {
      const folder = runFolder(root(a), a.words[0]);
      return claimsInWords(claimsOf(folder), takenBy(auditOf(folder)), a.options.all);
    },
  },
  cast: {
    says: 'deal the people of the run: a name, an age, and a level in seven things (how well they know the product, skill, how they read, temper, language, body, what goes on around them), as orders for the card. None who played here before',
    words: [RUN],
    options: { backbone: { value: 'N', says: 'how many hands the one record goes through' }, panels: { value: 'N', says: 'how many jobs are done by three people each' }, alone: { value: 'N', says: 'how many have a job of their own' }, show: { says: 'only print those who were dealt' }, ...JSON_OPTION },
    more: ['Without numbers: 5 hands, 2 panels and 4 alone in "full", 3, 1 and 2 in "area", 3 alone in "quick". Asked again with numbers, it adds, and those who were dealt stay.'],
    act: (a) => {
      const run = runFolder(root(a), a.words[0]), asked = {};
      for (const name of ['backbone', 'panels', 'alone']) {
        if (a.options[name] === undefined) continue;
        if (!/^\d{1,2}$/.test(a.options[name])) throw new Problem(`--${name}: how many, a whole number`);
        asked[name] = Number(a.options[name]);
      }
      const people = a.options.show ? castOf(run) : cast(run, asked);
      return a.options.json ? json(people) : castInWords(run, people);
    },
  },
  group: {
    says: 'the people of the run beside each other: the same job by those who are not alike, how each ended, and what they said when it was over',
    words: [RUN],
    act: (a) => groupInWords(toldOf(runFolder(root(a), a.words[0]))),
  },
  check: {
    says: 'every problem of audit.json at once. Without RUN: the run that is open',
    words: [RUN],
    act: (a) => {
      const run = runFolder(root(a), a.words[0]), data = checked(run), map = mapOfRun(run);
      const words = jargonOf(data, map ? canOf(map).map((c) => c.id) : []);
      return [`ok: ${data.scenarios.length} scenarios, ${data.findings.length} findings, ${data.conclusions.length} conclusions, ${data.proposals.length} proposals`,
        ...(words.length ? ['Only a programmer knows these words. Say them in plain ones, or leave them when the reader is a programmer:', ...words.map((w) => `  ${w}`)] : [])].join('\n');
    },
  },
  report: {
    says: 'report.html beside audit.json, one file with its pictures, and what was seen goes into the memory of the project. It may be made again',
    words: [RUN],
    act: (a) => report(runFolder(root(a), a.words[0])),
  },
  tidy: {
    says: 'what no report needs goes: pictures that no finding shows, copies of the product, saved entries, logs. For one run, or for every run here that has its report. Stop your servers and browsers first',
    words: [RUN],
    act: (a) => (a.words[0] ? tidy([runFolder(root(a), a.words[0])], true) : tidy(runsOf(home(a)).filter((r) => r.reported).map((r) => r.folder), false)),
  },
  status: {
    says: 'what is open, and what was said to be fixed and not looked at again',
    options: { ...JSON_OPTION, ...LANGUAGE },
    act: (a) => {
      const at = home(a), ledger = ledgerOf(at), { say } = wordsOf(language(a, at));
      const rows = (state) => inState(ledger, state), waits = rows('fixed').filter(([, f]) => waitsForALook(f));
      const as = (list) => list.map(([id, f]) => ({ id, ...f }));
      if (a.options.json) return json({ runs: ledger.runs, open: as(rows('open')), waits: as(waits), accepted: as(rows('accepted')), refused: as(rows('refused')) });
      const open = rows('open'), out = [`${say('status.runs', { n: ledger.runs.length })}, ${open.length ? say('status.open', { n: open.length }) : say('status.none')}`, ...open.map(lineOf)];
      for (const [key, list] of [['waits', waits], ['accepted', rows('accepted')], ['refused', rows('refused')]]) if (list.length) out.push(`${say(`status.${key}`)}: ${list.map(([id]) => id).join(', ')}`);
      return out.join('\n');
    },
  },
  settle: {
    says: 'what the person decided of a finding. One that was refused is not raised again',
    words: [{ name: 'ID' }, { name: DECIDED.join('|') }, { name: '"why"' }],
    act: (a) => {
      const [id, state, why] = a.words;
      if (!DECIDED.includes(state)) throw new Problem(`${state}: one of ${DECIDED.join(', ')}`);
      return `${settle(home(a), id, state, why)} ${state}`;
    },
  },
  due: {
    says: 'what changed since the last run, and which one is worth running now: nothing, quick, area, retest or full, with the reason',
    options: { ...JSON_OPTION, ...LANGUAGE },
    more: ['It counts by git, from the commit of the last run. The numbers it decides by are printed, and stand in settings.json of the home;', 'there "areas": {"orders": ["app/orders", "components/order*"]} gives the parts of the product names of your own.'],
    act: (a) => {
      const at = home(a), said = due(root(a), at);
      return a.options.json ? json(said) : dueInWords(said, wordsOf(language(a, at)));
    },
  },
  compare: {
    says: 'runs beside each other: every finding and every scenario in each, and what came back, stays open, or got worse. Without RUN: all of them',
    words: [{ name: 'RUN', optional: true, many: true }],
    options: { ...JSON_OPTION, ...LANGUAGE },
    act: (a) => {
      const at = home(a), said = compare(at, { only: a.words }), words = compareInWords(said, wordsOf(language(a, at)));
      return a.options.json ? json(said) : words;
    },
  },
  'people add': {
    says: 'write down a test person that the audit made',
    words: [{ name: 'NAME' }],
    options: {
      role: { value: '"…"', must: true, says: 'the role in the product' },
      via: { value: '"…"', must: true, says: 'how to come in, in words, never a password' },
      remove: { value: '"…"', must: true, says: 'how to remove this person again' },
      made: { value: '"…"', says: 'where they were made (a seed, a screen, a script)' },
    },
    act: (a) => personLine(addPerson(home(a), { name: a.words[0], ...a.options })),
  },
  'people list': {
    says: 'who is still there',
    options: { all: { says: 'also those who were removed' }, ...JSON_OPTION },
    act: (a) => {
      const people = peopleOf(home(a)).filter((p) => a.options.all || !p.gone);
      if (a.options.json) return json(people);
      return people.length ? people.map(personLine).join('\n') : 'no test people are written';
    },
  },
  'people gone': {
    says: 'this person was removed from the product',
    words: [{ name: 'NAME or ID' }],
    act: (a) => personLine(personGone(home(a), a.words[0])),
  },
};

const ALWAYS = { project: { value: 'DIR', says: 'the project, when the tool is not run from its folder' }, help: { says: 'this text, or the text of one command' } };

/** The words of the command line as {command, words, options}. Whatever is not in the table is refused. */
export function parse(given) {
  const plain = [], options = {}, raw = [...given];
  let only = false;
  const seen = [];
  while (raw.length) {
    const word = raw.shift();
    if (only || !/^--?[a-zA-Z]/.test(word)) plain.push(word);
    else if (word === '--') only = true;
    else {
      const [, name, , value] = /^--?([\w-]+)(=([^]*))?$/.exec(word) ?? [];
      if (!name) throw new Problem(`${word}: not an option of this tool`);
      seen.push({ name: name === 'h' ? 'help' : name, value, raw });
      const last = seen[seen.length - 1];
      if (last.value === undefined && takesValue(last.name)) {
        if (!raw.length || /^--[a-zA-Z]/.test(raw[0])) throw new Problem(`--${last.name} needs ${valueOf(last.name)} after it`);
        last.value = raw.shift();
      }
    }
  }
  let command = plain.length ? plain.shift() : undefined;
  if (command && !COMMANDS[command] && plain.length && COMMANDS[`${command} ${plain[0]}`]) command = `${command} ${plain.shift()}`;
  for (const { name, value } of seen) options[name] = value ?? true;
  if (options.help || !command) return { help: true, command: COMMANDS[command] ? command : undefined };
  const does = COMMANDS[command];
  if (!does) {
    const near = Object.keys(COMMANDS).filter((c) => c.startsWith(`${command} `));
    throw new Problem(near.length ? `${command}: one of ${near.map((c) => c.slice(command.length + 1)).join(', ')}` : `${command}: no such command. audit.mjs --help lists them`);
  }
  for (const { name, value } of seen) {
    const known = does.options?.[name] ?? ALWAYS[name];
    if (!known) throw new Problem(`--${name}: not an option of "${command}". It takes: ${Object.keys(does.options ?? {}).map((o) => `--${o}`).join(', ') || 'none'}`);
    if (!known.value && value !== undefined) throw new Problem(`--${name} takes no value`);
    if (known.value && /^[a-z]+(\|[a-z]+)+$/.test(known.value) && name !== 'language' && !known.value.split('|').includes(value)) throw new Problem(`--${name}: one of ${known.value.split('|').join(', ')}`);
    if (known.value && !String(value).trim()) throw new Problem(`--${name} is empty`);
  }
  for (const [name, o] of Object.entries(does.options ?? {})) if (o.must && options[name] === undefined) throw new Problem(`${command} needs --${name} ${o.value} (${o.says})`);
  const wants = does.words ?? [], many = wants.some((w) => w.many);
  if (!many && plain.length > wants.length) throw new Problem(`${command}: too many words ("${plain[wants.length]}"). Words with spaces go inside quotes. ${formOf(command)}`);
  const missing = wants.filter((w) => !w.optional)[plain.filter((w) => w.trim()).length];
  if (missing) throw new Problem(`${command} needs ${missing.name}: ${formOf(command)}`);
  return { command, words: plain, options };
}

const every = () => [...Object.values(COMMANDS).map((c) => c.options ?? {}), ALWAYS];
const takesValue = (name) => every().some((o) => o[name]?.value);
const valueOf = (name) => every().find((o) => o[name]?.value)[name].value;

export function formOf(command) {
  const c = COMMANDS[command];
  const words = (c.words ?? []).map((w) => (w.optional ? `[${w.name}${w.many ? ' …' : ''}]` : w.name));
  const options = Object.entries(c.options ?? {}).map(([name, o]) => {
    const form = `--${name}${o.value ? ` ${o.value}` : ''}`;
    return o.must ? form : `[${form}]`;
  });
  return ['audit.mjs', command, ...words, ...options].join(' ');
}

export function helpOf(command) {
  if (command) {
    const c = COMMANDS[command], rows = Object.entries(c.options ?? {});
    return [formOf(command), `  ${c.says}`, ...(c.more ? ['', ...c.more] : []), ...(rows.length ? ['', ...rows.map(([name, o]) => `  --${name}${o.value ? ` ${o.value}` : ''}: ${o.says}`)] : [])].join('\n');
  }
  return [
    'The tool of the skill ux-audit. Node 20 or newer, nothing to install, nothing is sent anywhere.',
    'Run it from the project\'s folder, or with --project DIR. It writes nothing into the project.',
    'RUN is the folder of a run or its name; without it, the one run that is open.',
    '',
    ...Object.entries(COMMANDS).flatMap(([name, c]) => [formOf(name), `    ${c.says}`]),
    '',
    'audit.mjs <command> --help says more of one command. It ends with 0 when all is well and with 1 when something has to be mended.',
  ].join('\n');
}
