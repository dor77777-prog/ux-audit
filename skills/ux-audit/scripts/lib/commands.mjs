// The commands: one table, from which the words are parsed, the help is written, and the instructions are checked.
import path from 'node:path';
import { about } from './about.mjs';
import { actsCommand } from './acts-words.mjs';
import { Problem, writeWhole } from './base.mjs';
import { cast, castInWords, castOf } from './cast.mjs';
import { unwalked, unwalkedInWords } from './circles-after.mjs';
import { circlesCommand } from './circles.mjs';
import { claimsInWords, claimsOf, takenBy } from './claims.mjs';
import { clockCommand } from './clock/command.mjs';
import { compare, compareInWords } from './compare.mjs';
import { doctor, doctorInWords } from './doctor.mjs';
import { due, dueInWords } from './due.mjs';
import { groupInWords, toldOf } from './group.mjs';
import { DECIDED, inState, ledgerOf, lineOf, settle, takeIds, waitsForALook } from './ledger.mjs';
import { askToKeep, keepSpaceOpen, takeBack } from './keeping.mjs';
import { stayingInWords } from './kept.mjs';
import { known, knownInWords } from './known.mjs';
import { leftInWords } from './left.mjs';
import { look, lookInWords } from './look.mjs';
import { addMade, madeInWords, listCommand, placesInWords, sayPlace, settleMade, unremoved, warning } from './made.mjs';
import { makeMap, mapInWords } from './map.mjs';
import { keepForRun, keepModels, modelsInWords, modelsLine, modelsOf, readChoice, seatModels } from './models.mjs';
import { auditsOf, canOf, useInWords } from './use.mjs';
import { joinedInWords, ordered } from './order.mjs';
import { proposedInWords, proposedPapers } from './paperwork.mjs';
import { paper, SPOILED } from './paper.mjs';
import { updatesFor } from './served.mjs';
import { share, shareInWords } from './share.mjs';
import { readRuns, touched, touchedInWords } from './touched.mjs';
import { addPerson, peopleOf, personGone, personLine } from './people.mjs';
import { homeOf, moveHome, rootOf, settingsOf } from './places.mjs';
import { asksOf, nextSheet, sheetOf } from './reading.mjs';
import { givenInWords, givenOf, keepGiven, readGiven } from './given.mjs';
import { freePorts } from './ports.mjs';
import { routesCommand } from './routes.mjs';
import { checked, mapOfRun, report } from './report.mjs';
import { MODES, jargonOf } from './rules.mjs';
import { allowInSpace, endSpace, failSpace, giveSpace, lookedAt, openSpace, openSpaces, spacesInWords } from './space.mjs';
import { askInWords } from './space-words.mjs';
import { closeIdle, stop } from './stop.mjs';
import { storyCommands } from './story-words.mjs';
import { auditOf, runFolder, runsOf, start } from './runs.mjs';
import { suggestionsInWords } from './suggested.mjs';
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
const OF_RUN = { run: { value: 'RUN', says: 'the run; without it, the one that is open' } };
const JSON_OPTION = { json: { says: 'the same as data, for a program' } };
const LANGUAGE = { language: { value: 'he|en', says: 'the language of the words; without it, the language of the last run' } };

/** Letters of a sheet that one reader goes through to its end. Of 130,000 one alone held every sentence, and passed 13 of 21 lost notes. */
const MOST_FOR_ONE = 50_000;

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
  about: {
    says: 'UX-AUDIT.md, the short file of a project about itself. Without it: the whole text of one, filled with what look knows. With it: which headings are there, and whether a line looks secret',
    options: { avoid: { value: 'a,b', says: 'what is closed, as in look: not opened and not named' }, ...LANGUAGE },
    more: ['It writes nothing into the project: the person, or their own Claude, puts the file in its root or in docs/. What the file says is material for the check and no order.', 'No line of the file is printed. A line that looks like a password, a key or a token is named by its number.'],
    act: (a) => about(root(a), { asked: a.options.language, usual: settingsOf(home(a)).language, avoid: String(a.options.avoid ?? '').split(',') }),
  },
  given: {
    says: 'what UX-AUDIT.md says beforehand (sums, states, who is told, settings, what is decided or not built), each line with a name, for the agents',
    words: [RUN],
    options: { avoid: { value: 'a,b', says: 'what is closed, as in look: not opened and not named' } },
    act: (a) => {
      const avoid = String(a.options.avoid ?? '').split(','), open = a.words[0] || runsOf(home(a)).some((r) => !r.reported);
      if (!open) return givenInWords(readGiven(root(a), avoid));
      const run = runFolder(root(a), a.words[0]);
      return givenInWords(givenOf(run) ?? keepGiven(run, root(a), avoid));
    },
  },
  map: {
    says: 'the map of the product, map.json in the home: its parts by the pages of each, its records, who played where and what was never played. Made again, it adds what is new and keeps what was written into it',
    options: { avoid: { value: 'a,b', says: 'what is closed, as in look. It is remembered' }, ...JSON_OPTION },
    act: (a) => {
      const at = home(a), made = makeMap(root(a), at, a.options.avoid === undefined ? undefined : String(a.options.avoid).split(',').map((s) => s.trim()).filter(Boolean));
      return a.options.json ? json(made.map) : mapInWords(made, at, [...useInWords(made.map, auditsOf(at)), ...proposedInWords(proposedPapers(root(a), made.map))]);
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
      models: { value: '"…"', says: 'which model does what, for this run alone: as in "models"' },
    },
    act: (a) => {
      const heavy = heavyOf(runsOf(home(a)).filter((r) => r.reported).map((r) => r.folder));
      const staying = stayingInWords(home(a)), warned = warning(unremoved(home(a))) + openSpaces(home(a)) + (staying && `${staying}\n`);
      // read before the run is opened: a wrong word leaves no run behind
      const stands = modelsOf(home(a)).models, chosen = a.options.models === undefined ? null : readChoice(a.options.models, stands);
      // told before the new run is opened, which holds nothing yet
      const left = unwalkedInWords(unwalked(readRuns(home(a)))).join('\n');
      const said = start(root(a), a.options), run = /^run: (.+)$/m.exec(said)[1];
      if (chosen) keepForRun(run, chosen);
      return `${warned}${said}${left && `\n${left}`}\n${modelsLine(modelsOf(home(a), run))}${heavy < HEAVY ? '' : `\nthe runs before hold ${heavy} MB that no report needs. They go with: audit.mjs tidy`}`;
    },
  },
  models: {
    says: 'which model does what in a check. Without words: what stands, who chose it and what there is. With a choice: kept for the project',
    words: [{ name: 'CHOICE', optional: true }],
    options: { run: { says: 'for the open run alone' } },
    act: (a) => {
      const at = home(a), open = runsOf(at).filter((r) => !r.reported), choice = a.words[0];
      if (a.options.run && choice === undefined) throw new Problem('models --run: which choice? audit.mjs models "light" --run');
      if (a.options.run && open.length !== 1) throw new Problem(open.length ? `several runs are open, and --run does not guess: ${open.map((r) => r.run).join(', ')}. Name the choice at "start --models"` : 'no run is open: start one, or leave --run out to choose for the project');
      // what a run holds of its own stands over the project: it is shown when one run is open
      const run = open.length === 1 ? open[0].folder : undefined;
      if (choice === undefined) return modelsInWords(modelsOf(at, run));
      if (a.options.run) keepForRun(run, readChoice(choice, modelsOf(at, run).models));
      else keepModels(at, readChoice(choice, modelsOf(at).models));
      const standing = modelsOf(at, run), covered = !a.options.run && standing.by === 'run';
      return `${covered ? 'kept for the project. The open run holds its own, which stays for it:\n' : ''}${modelsInWords(standing)}`;
    },
  },
  place: {
    says: 'what an address of the run is: a place for trying, or one that real people use. Without URL: every address of the run, and what went out to them and what was held',
    words: [{ name: 'URL', optional: true }],
    options: {
      is: { value: 'trial|real', says: 'a place for trying, where everything is open, or one that real people use' },
      says: { value: '"…"', says: 'who said so, and where it stands; with --is trial and with --may' },
      may: { value: '"POST /api/calls, createCall"', says: 'what may be sent to a real place for records of the check itself: a method and a path, * for one part of it, or the name of an operation' },
      mark: { value: '"…"', says: 'words that every record of the check carries, 4 letters at least; with --may' },
      ours: { value: '"050-0000417, a@example.com"', says: 'the phones, mails and numbers (a plate, an identity number) that records of the check may carry: each was looked for in the product and not found; with --says' },
      fields: { value: '"mode, status=2"', says: 'fields of a record of the check that were held because nobody knew what they do: each was looked up in the form or in the code, and only keeps a value; a number and a kind only with their value; with --says' },
      people: { value: '"workerId=5"', says: 'the numbers of the test people of the check who work there, as a field sends them: a record may be given to them; never a customer; with --says' },
      stays: { value: '"…"', says: 'the words of the person that records of the check may stay there, and which; without it a second one of a kind is made only after the first was seen gone' },
      reads: { value: '"POST /calls/data"', says: 'what only reads although it is sent as if it saved, and was held: seen in the code, and never a guess; with --says' },
      ...OF_RUN,
    },
    more: ['An address that is not of this computer is real until somebody said that it is a place for trying. What was said of it before gives way to what is said now.', 'What pays, sends something to somebody or erases stays closed on a real place, also with --may.'],
    act: (a) => {
      const run = runFolder(root(a), a.options.run), { run: _, project, ...said } = a.options;
      if (a.words[0] !== undefined && Object.keys(said).length) return sayPlace(run, a.words[0], said);
      if (Object.keys(said).length) throw new Problem('place: name the address first: audit.mjs place https://… --is real');
      return placesInWords(run);
    },
  },
  'space ask': {
    says: 'the one question to the person before anybody comes in to a living system: the words for the question dialog, the recommended answer first. One of --name, --given, --prepare and --mark; and --keep for the one at the end',
    options: {
      name: { value: '"…"', says: 'one signs up there: what the business of the check will be called' },
      given: { value: '"…"', says: 'nobody signs up there, and a business was prepared for the check: its name' },
      prepare: { value: '"…"', says: 'neither: the question says so, with the words that ask whoever builds the system for a business of this name' },
      mark: { value: '"…"', says: 'a system of one business: the mark in the name of every record of the check' },
      sets: { value: '"…; …"|nothing', says: 'what signing up (or a new record) sets going by the code: mail, a trial that turns into a payment, a line to the team; in the person\'s language' },
      sends: { value: '"…; …"|nothing', says: 'what the product sends by itself during the work, and to whom; in the person\'s language' },
      roles: { value: '"…, …"', says: 'with --prepare: the roles of the system, in the person\'s language' },
      stays: { says: 'not everything can be closed or removed there: the person hears what stays' },
      keep: { value: 'URL', says: 'at the end of a check that worked in a business there: is it closed, or does it stay open for the round after each update? Asked once' },
      costs: { value: '"…"|nothing', says: 'with --keep: from which day it costs, in the person\'s language ("on 14 January"); without it the person hears that nobody found out' },
      ...OF_RUN, ...LANGUAGE,
    },
    act: (a) => {
      const { keep, costs, name, given, prepare, mark } = a.options, spoken = language(a, home(a));
      if (keep === undefined && costs !== undefined) throw new Problem('--costs goes with --keep');
      if (keep !== undefined && [name, given, prepare, mark].some((v) => v !== undefined)) throw new Problem('space ask --keep is the question at the end, about the business that is there: it takes none of --name, --given, --prepare and --mark');
      return (keep === undefined ? askInWords(a.options, spoken) : askToKeep(runFolder(root(a), a.options.run), keep, a.options, spoken)).join('\n');
    },
  },
  space: {
    says: 'the businesses of the check in a living system: open or not, who of the check is in each, what was opened, what was held, and whether one business was seen in another',
    options: OF_RUN,
    act: (a) => { const staying = stayingInWords(home(a)); return [...(staying && !a.options.run && !runsOf(home(a)).length ? [] : [spacesInWords(runFolder(root(a), a.options.run))]), ...(staying ? [staying] : [])].join('\n'); },
  },
  'space keep': {
    says: 'the business stays open for the round after each update (the skill guard), as the person chose: an end for this run. What a round needs is kept in the home, for this user alone',
    words: [{ name: 'URL' }],
    options: { says: { value: '"…"', says: 'the yes of the person to leaving it open, and where it stands' }, ...OF_RUN },
    more: ['What sends, and what ends a plan, is left out of what was opened: nobody watches a round.'],
    act: (a) => keepSpaceOpen(runFolder(root(a), a.options.run), a.words[0], a.options),
  },
  'space back': {
    says: 'one that stayed open comes into this run, as it was, with its passwords: to close it, or to work in it. No round is played there meanwhile',
    words: [{ name: 'URL' }],
    options: {
      name: { value: '"…"', says: 'what the business is called' },
      apart: { value: '"…"', says: 'for one that an older version left open: where it was read that no business there can order, book, bid or write to another' },
      alone: { value: '"…"', says: 'the same, for one that was given: who said that its people belong to no other business there' },
      closing: { says: 'only to close it: nobody works there any more' },
      ...OF_RUN,
    },
    act: (a) => takeBack(runFolder(root(a), a.options.run), a.words[0], a.options),
  },
  'space open': {
    says: 'the check opens a business of its own there by signing up, once, and works inside it. Until the product shows its name to whoever is signed in, everybody looks only',
    words: [{ name: 'URL' }],
    options: {
      name: { value: '"…"', says: 'what the business is called: 4 letters at least and a number of the run, so that it is known by it' },
      by: { value: '"POST /api/signup"', says: 'the act that opens it, as the hands saw it held; in steps: each of them, and the name stands in the last' },
      says: { value: '"…"', says: 'the yes of the person, and where it stands' },
      apart: { value: '"…"', says: 'the file and the line, or who said it: no business in this product can order, book, bid or write to another. Where one can, or nobody knows, the check only looks' },
      also: { value: 'URL', says: 'another address of the same product, where the same business is meant' },
      ...OF_RUN,
    },
    act: (a) => openSpace(runFolder(root(a), a.options.run), a.words[0], a.options),
  },
  'space given': {
    says: 'a business that somebody else made for the check: its people and how one comes in. One signs in only as one of them, and nobody of the check closes it',
    words: [{ name: 'URL' }],
    options: {
      name: { value: '"…"', says: 'what the business is called in the product' },
      people: { value: 'FILE', says: 'a line for each person: name, role, phone or mail. No password and no code' },
      says: { value: '"…"', says: 'who gave it, until when, how a code is got, who closes it' },
      alone: { value: '"…"', says: 'who said it, or where it was seen: each of them belongs to this business and to no other one in this product' },
      apart: { value: '"…"', says: 'the file and the line, or who said it: no business in this product can order, book, bid or write to another. Where one can, or nobody knows, the check only looks' },
      until: { value: '"2027-01-02T18:00"', says: 'until when it lives: after it nothing is written there' },
      closes: { value: '"…"', says: 'who closes it' },
      ...OF_RUN,
    },
    act: (a) => giveSpace(runFolder(root(a), a.options.run), a.words[0], a.options),
  },
  'space returned': {
    says: 'the end of a business that was given: whoever gave it was asked to switch it off',
    words: [{ name: 'URL' }, { name: '"who was asked to close it, and what they answered"' }],
    options: OF_RUN,
    act: (a) => endSpace(runFolder(root(a), a.options.run), a.words[0], 'returned', a.words[1]),
  },
  'space allow': {
    says: 'an act inside the business that was held and may go: what makes a paper of payment, what sends, what changes many at once, what ends our own plan',
    words: [{ name: 'URL' }, { name: '"POST /api/invoices"' }],
    options: { says: { value: '"…"', says: 'the file and the line that show that a paper stays in the system; for a message the yes of whoever runs the check' }, ...OF_RUN },
    more: ['What really pays, and what is of the whole system, stays closed.', 'Two words open no act: "SCREEN /counter", a screen that shows no name of a business, and "PAGE My lessons", the name of a page that stands in the menu beside the name of the business and is no business.'],
    act: (a) => allowInSpace(runFolder(root(a), a.options.run), a.words[0], a.words[1], a.options),
  },
  'space looked': {
    says: 'after one business was seen in another: the lead looked at it, and writing inside goes on',
    words: [{ name: 'URL' }],
    options: { says: { value: '"…"', says: 'what was seen, and the file and the line that forget to ask whose it is' }, ...OF_RUN },
    act: (a) => lookedAt(a.options.run || runsOf(home(a)).length ? runFolder(root(a), a.options.run) : null, a.words[0], a.options, home(a)),
  },
  'space gone': {
    says: 'the business was closed, and it was seen that it is closed',
    words: [{ name: 'URL' }, { name: '"how it was seen"' }],
    options: OF_RUN,
    act: (a) => endSpace(runFolder(root(a), a.options.run), a.words[0], 'gone', a.words[1]),
  },
  'space stays': {
    says: 'the business stays there: it is told in the report',
    words: [{ name: 'URL' }, { name: '"what stays, and who can take it away"' }],
    options: OF_RUN,
    act: (a) => endSpace(runFolder(root(a), a.options.run), a.words[0], 'stays', a.words[1]),
  },
  'space failed': {
    says: 'the business could not be opened: prints what happened, what is missing and what the person can do, in their language',
    words: [{ name: 'URL' }],
    options: { name: { value: '"…"', says: 'where nothing could even be tried: what the business would have been called' }, at: { value: '"code by phone"', says: 'where it stopped, one of the kinds; it lists them when it does not know the word' }, says: { value: '"…"', says: 'what was seen there' }, ...LANGUAGE, ...OF_RUN },
    act: (a) => failSpace(runFolder(root(a), a.options.run), a.words[0], a.options, language(a, home(a))),
  },
  'made list': {
    says: 'the records that the check made in a real place: what, by whom, and what became of each',
    words: [RUN],
    act: (a) => madeInWords(runFolder(root(a), a.words[0])),
  },
  'made gone': {
    says: 'these records were seen to be gone',
    words: [{ name: 'M1,M2' }, { name: '"how it was seen"' }],
    options: OF_RUN,
    act: (a) => settleMade(runFolder(root(a), a.options.run), a.words[0], 'gone', a.words[1]),
  },
  'made stays': {
    says: 'these records stay where they are, with the reason: it is told in the report',
    words: [{ name: 'M1,M2' }, { name: '"why, and where it stands"' }],
    options: OF_RUN,
    act: (a) => settleMade(runFolder(root(a), a.options.run), a.words[0], 'stays', a.words[1]),
  },
  'made add': {
    says: 'write down a record that came into being beside, with no number: a customer that was made with the call',
    words: [{ name: '"what"' }],
    options: OF_RUN,
    act: (a) => addMade(runFolder(root(a), a.options.run), a.words[0]),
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
      return claimsInWords(claimsOf(folder), takenBy(auditOf(folder)), a.options.all) + leftInWords(folder, auditOf(folder));
    },
  },
  acts: {
    says: 'what could be done in the product and what nobody did: every button, field, menu, window and pair of filters that the hands saw, the share that was used, and what is left, by screen, each with a name to give out',
    words: [RUN],
    options: { page: { value: '"/orders/#"', says: 'one screen alone, and every word of it' }, role: { value: 'NAME', says: 'only what this role sees' }, all: { says: 'every line, also what was done in one way alone' }, ...JSON_OPTION },
    more: ['The hands keep it by themselves (RUN/acts). A record is "#", and what stands in every row is one. Of what was typed only the kind is kept: nothing, ordinary, unusual.', 'Whoever goes over the screens is given lines by their names, and writes them into "took"; what cannot be done stands in their "not", or in "not_tried" of the report. acts:3-9 names seven.'],
    act: (a) => actsCommand(runFolder(root(a), a.words[0]), a.options),
  },
  share: {
    says: 'who goes over what: the parts of the map dealt among the sweepers of the first round, by how much can be done in each, and the three of the second look. Kept in RUN/share.json',
    words: [RUN],
    options: { parts: { value: 'a,b,c', says: 'only these parts, by name or title: a wave of a large product' }, ...JSON_OPTION },
    more: ['One ux-sweeper for every line, some 16 deeds to each, and a part stays whole. Their files in RUN/results carry these names. What was dealt keeps its name: asked again, nothing is dealt twice.'],
    act: (a) => {
      const said = share(runFolder(root(a), a.words[0]), a.options);
      return a.options.json ? json(said) : shareInWords(said);
    },
  },
  routes: {
    says: 'deal routes out of the acts that the hands learned (person.mjs learn): orders of acts, over all the roles, that nobody walked yet. person.mjs walk plays them by itself',
    words: [RUN],
    options: { most: { value: 'N', says: 'at most so many, 60 when not said' }, seed: { value: 'N', says: 'another number deals other routes, and the same one the same' }, days: { says: 'days pass between two acts in some of them: only where the copy goes by a clock (audit.mjs clock), and nobody else works on that copy meanwhile' }, again: { says: 'also what could not be done when it was tried: after something that stood in the way of the walk is gone' } },
    more: ['First every pair of acts that can follow each other, in the hands of each role; then threes, less and more and nothing for an amount, the same act twice, two records side by side. What was walked is kept with the project, and the next run goes on from there.'],
    act: (a) => routesCommand(runFolder(root(a), a.words[0]), Object.fromEntries(Object.entries(a.options).map(([name, value]) => { if (value === true) return [name, true]; if (!/^\d{1,4}$/.test(value) || (name === 'most' && !(value > 0 && value <= 500))) throw new Problem(`--${name}: a whole number${name === 'most' ? ' from 1 to 500' : ''}`); return [name, Number(value)]; }))),
  },
  ...storyCommands((a) => runFolder(root(a), a.options.run)),
  cast: {
    says: 'deal the people of the run: a name, an age, and a level in seven things (how well they know the product, skill, how they read, temper, language, body, what goes on around them), as orders for the card. None who played here before',
    words: [RUN],
    options: { backbone: { value: 'N', says: 'how many hands the one record goes through' }, panels: { value: 'N', says: 'how many jobs are done by three people each' }, alone: { value: 'N', says: 'how many have a job of their own' }, work: { value: 'N', says: 'how many do the work of a day or of a month one job after the other, and its end' }, show: { says: 'only print those who were dealt' }, ...JSON_OPTION },
    more: ['Without numbers: 5 hands, 2 panels, 4 alone and 1 for the work of a period in "full", 3, 1 and 2 in "area", 3 alone in "quick". Asked again with numbers, it adds, and those who were dealt stay.'],
    act: (a) => {
      const run = runFolder(root(a), a.words[0]), asked = {};
      for (const name of ['backbone', 'panels', 'alone', 'work']) {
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
    act: (a) => {
      const run = runFolder(root(a), a.words[0]);
      return groupInWords(toldOf(run), seatModels(run));
    },
  },
  sheet: {
    says: 'reading.md in the run: every line of the report beside what was written down, for the one who did not write it and holds it against its sources',
    words: [RUN],
    act: (a) => {
      const folder = runFolder(root(a), a.words[0]), file = nextSheet(folder), sheet = sheetOf(folder, auditOf(folder));
      writeWhole(file, sheet);
      const lines = sheet.split('\n'), half = lines.findIndex((l) => l.startsWith('## Each finding')) + 1;
      return `${file}\n${sheet.length > MOST_FOR_ONE ? `${sheet.length} letters: two readers at the same time, the first up to line ${half - 1}, into results/reading-a.json, and the second from line ${half} on, into results/reading-b.json` : `${lines.length} lines. Whoever reads it writes results/reading.json`}. "check" holds the report to what they write.`;
    },
  },
  check: {
    says: 'every problem of audit.json at once. Without RUN: the run that is open',
    words: [RUN],
    act: (a) => {
      const run = runFolder(root(a), a.words[0]), data = checked(run), map = mapOfRun(run);
      const words = jargonOf(data, map ? canOf(map).map((c) => c.id) : []);
      return [`ok: ${data.scenarios.length} scenarios, ${data.findings.length} findings, ${data.conclusions.length} conclusions, ${data.proposals.length} proposals`,
        ...updatesFor(run).map((u) => `${u.address} was updated while the run worked, between ${u.from} and ${u.to}. What was found before that, or fell in the middle, and was not repeated since, is looked at once more: it may be mended, or no fault of the product at all`),
        ...(ordered(data) ? [joinedInWords(data)] : []),
        ...(asksOf(run) >= 3 ? suggestionsInWords(data) : []),
        ...(words.length ? ['Only a programmer knows these words. Say them in plain ones, or leave them when the reader is a programmer:', ...words.map((w) => `  ${w}`)] : [])].join('\n');
    },
  },
  report: {
    says: 'report.html beside audit.json, one file with its pictures, and what was seen goes into the memory of the project. It may be made again',
    words: [RUN],
    act: (a) => {
      const run = runFolder(root(a), a.words[0]), said = report(run).split('\n');
      /* after the report's own name and numbers: what the person is told stays last */
      said.splice(2, 0, ...closeIdle(run));
      return said.join('\n');
    },
  },
  paper: {
    says: 'a paper that somebody would bring to the product: card, letter, bill, form or photo. Invented, SAMPLE across it, a picture or a PDF, whole or spoiled. Into RUN/papers, with papers.json',
    words: [{ name: 'KIND' }],
    options: {
      who: { value: '"…"', says: 'whose name stands on it: an invented one' },
      says: { value: '"Number: 12-345-67"', many: true, says: 'a line that stands on it, "label: value"; more than once for more lines. Phones as 050-0000xxx, mails at example.com' },
      as: { value: 'pdf|png|jpg', says: 'what kind of file; without it a card and a photo are jpg, the others pdf' },
      spoiled: { value: SPOILED.join('|'), says: 'how it is spoiled: what a product should notice then is written in papers.json' },
      to: { value: 'NAME', says: 'the name of the file; without it the kind and a number' },
      ...OF_RUN,
    },
    more: ['It is drawn on this computer by the browser that is there, with nothing from a network. The folder RUN/papers can be given to person.mjs open --files; papers.json is not offered to the person.', 'large is over 25 MB; locked is a PDF with a password, which is written in papers.json; pages is three pages (of a picture: three files).'],
    act: (a) => {
      const run = runFolder(root(a), a.options.run);
      return paper(run, a.words[0], a.options, auditOf(run).language ?? language(a, home(a)));
    },
  },
  stop: {
    says: 'everything that a run opened is closed, also after it broke off: its people, and the servers whose numbers stand in RUN/pids. Without RUN: the one that is open',
    words: [RUN],
    options: LANGUAGE,
    more: ['A number may belong to another program by now: one is stopped only when it began after the run was opened and before the last write into pids, by the time the system says. Otherwise it is left alone, and that is said.'],
    act: (a) => stop(runFolder(root(a), a.words[0]), language(a, home(a))),
  },
  clock: {
    says: 'the "today" of a copy that runs on this computer is moved, for its server and the browsers of the run; without WHEN: how to start that server so, and what cannot be moved',
    words: [{ name: 'WHEN', optional: true }, { name: 'TIME', optional: true }],
    options: { address: { value: 'URL', says: 'the copy, when the run does not hold its address yet' }, copy: { value: 'URL', says: 'a second copy, with data of its own, gets a clock of its own: its days pass while the others work on the first one' }, ...OF_RUN },
    more: ['WHEN: +14d (also +2w, +3h, +45min) from where it stands, a day "2027-01-31 08:00", or now. Forward alone: only "now" goes back. "stop" goes back by itself.', 'Refused where real people use an address of the run, and where an address of it is not on this computer.'],
    act: (a) => clockCommand(runFolder(root(a), a.options.run), a.words, a.options),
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
      const left = unremoved(at);
      if (a.options.json) return json({ unremoved: left, runs: ledger.runs, open: as(rows('open')), waits: as(waits), accepted: as(rows('accepted')), refused: as(rows('refused')) });
      const open = rows('open'), out = [`${say('status.runs', { n: ledger.runs.length })}, ${open.length ? say('status.open', { n: open.length }) : say('status.none')}`, ...open.map(lineOf)];
      for (const [key, list] of [['waits', waits], ['accepted', rows('accepted')], ['refused', rows('refused')]]) if (list.length) out.push(`${say(`status.${key}`)}: ${list.map(([id]) => id).join(', ')}`);
      return [...left.map(({ run, n }) => say('status.unremoved', { n, run, command: listCommand(run) })), ...out].join('\n');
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
  circles: {
    says: 'the few circles that meet every value and every pair of RUN/circles.json; what is expected of each; and how far each has come',
    words: [{ name: 'RUN' }, { name: '"what is expected"', optional: true }],
    options: { expect: { value: 'C1', says: 'write down what is expected of this circle, before anybody plays it' } },
    more: ['RUN/circles.json: "vary" what changes between one circle and another, each with its words and the file and line it was read from; "together" the pairs that matter; "never" what cannot be together, and why.', 'The same input gives the same circles. Those that something is expected of stay.'],
    act: (a) => circlesCommand(root(a), runFolder(root(a), a.words[0]), { expect: a.options.expect, words: a.words[1] }),
  },
  touched: {
    says: 'what a change touches: from the changed files to the parts of the product and those beside them, what is done there, what is open there, and the ways of the last run to walk again',
    options: { since: { value: 'REF|RUN', says: 'a commit, a branch, or the name or number of a run; without it, the last run' }, ...JSON_OPTION },
    more: ['A part is told with how it is known: map.json gives it the file ("files": ["lib/pay", "lib/order*"]), the file is a page of it, a page uses it, or it answers an address that a screen asks.', 'It reads the code and changes nothing. Files of settings and keys are never opened.'],
    act: (a) => {
      const said = touched(root(a), home(a), a.options.since);
      return a.options.json ? json(said) : touchedInWords(said);
    },
  },
  known: {
    says: 'how well each part of the product is known, out of every run that stands here: who did a job there, what the round tried, whether an examiner looked, what came of it and what changed since; and where to go next',
    options: JSON_OPTION,
    more: ['never, once (one look, by one kind of looking), some, well (people, the round and an examiner, and nothing changed since). "start" prints the first five of where to go next.'],
    act: (a) => {
      const said = known(root(a), home(a));
      return a.options.json ? json(said) : knownInWords(said);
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
      // a name can be a switch of one command and take a value in others: the command's own word goes first
      const own = (COMMANDS[plain.slice(0, 2).join(' ')] ?? COMMANDS[plain[0]])?.options?.[last.name];
      if (last.value === undefined && (own ? own.value : takesValue(last.name))) {
        if (!raw.length || /^--[a-zA-Z]/.test(raw[0])) throw new Problem(`--${last.name} needs ${valueOf(last.name)} after it`);
        last.value = raw.shift();
      }
    }
  }
  let command = plain.length ? plain.shift() : undefined;
  // the longer name first: "space ask" is a command, and "space" is one too
  if (command && plain.length && COMMANDS[`${command} ${plain[0]}`]) command = `${command} ${plain.shift()}`;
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
  /* an option that may be given more than once holds all that was given */
  for (const [name, o] of Object.entries(does.options ?? {})) if (o.many && options[name] !== undefined) options[name] = seen.filter((s) => s.name === name).map((s) => s.value);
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
