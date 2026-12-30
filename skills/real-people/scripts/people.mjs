#!/usr/bin/env node
// The tool of the skill real-people. Node 20 or newer, no package to install, no request to any network.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { Problem, readJson, writeJson, writeWhole } from '../../ux-audit/scripts/lib/base.mjs';
import { homeOf, rootOf } from '../../ux-audit/scripts/lib/places.mjs';
import { report } from '../../ux-audit/scripts/lib/report.mjs';
import { auditOf, runFolder, runsOf } from '../../ux-audit/scripts/lib/runs.mjs';
import { draftInWords, draftOf, problemsOfJobs } from './lib/jobs.mjs';
import { cameOf, clean, doneBy, keep, markOf, matchOf, readBack, takeIn, toldOf, waitingInWords, waits } from './lib/came.mjs';
import { makeSheet, printOf } from './lib/sheet.mjs';
import { leftOf, readTable, simulatedOf, tableInWords } from './lib/shop.mjs';

const HELP = `people.mjs draft RUN [--again]          jobs for people who exist, out of the findings of a finished run: a proposal, to be finished
people.mjs page RUN                     the page for three people, once nothing in the jobs is open
people.mjs take RUN FILE…               what the page saved, one file or several; the same page again takes the place of what it said before
people.mjs waiting RUN                  the stops that nobody has said yet what they were
people.mjs match RUN 1.J2 U1 U3         what a stop was: findings, or: new "what it is", or: nothing "why"
people.mjs join RUN                     all of it beside the findings: in audit.json and in the report
people.mjs shop RUN FILE.csv            a shop's own numbers, visits by stage: [--came|--basket|--checkout|--paid "column"] [--period "which days"]
people.mjs left RUN S1=basket P1-A=paid how far each simulated person got who came to buy: came, basket, checkout, paid`;

/** What a run holds of real people. "tidy" leaves results/, and nothing there reads a folder in it. */
const inRun = (run, name) => path.join(run, 'results', 'real-people', name);

/** The run that was named, or the last one that has a report. */
function finished(named) {
  const root = rootOf('.'), run = named ? runFolder(root, named) : runsOf(homeOf(root)).filter((r) => existsSync(path.join(r.folder, 'report.html'))).pop()?.folder;
  if (!run) throw new Problem(`no run here has a report yet. Which one? Its folder, or its name\n${HELP}`);
  if (!existsSync(path.join(run, 'report.html'))) throw new Problem(`${run} has no report yet. Real people come after it, and it does not wait for them`);
  return { run, data: auditOf(run) };
}
const jobsIn = (run) => readJson(inRun(run, 'jobs.json'), null) ?? (() => { throw new Problem('no jobs yet: people.mjs draft RUN'); })();
const askedIn = (run) => (print) => readJson(inRun(run, `asked-${print}.json`), null);
const stand = (run) => { const came = cameOf(inRun(run, 'came.json')); return { came, done: doneBy(came, askedIn(run)) }; };
const toMend = (file, wrong) => new Problem([`${wrong.length} to mend in ${file}:`, ...wrong.map((w) => `  ${w}`)].join('\n'));

const COMMANDS = {
  draft([named], { again }) {
    const { run, data } = finished(named), file = inRun(run, 'jobs.json');
    if (existsSync(file) && !again) throw new Problem(`${file}: jobs.json is there already, and somebody may have worked on it. Go on with it, or --again to begin anew`);
    const asked = draftOf(run, data);
    if (!asked.jobs.length) throw new Problem('there is no job to ask: no finding that is open was met by somebody at a job of theirs');
    writeJson(file, asked);
    return draftInWords(asked, data, file);
  },
  page([named]) {
    const { run, data } = finished(named), asked = jobsIn(run), { wrong, look } = problemsOfJobs(asked, run, data);
    if (wrong.length) throw toMend(inRun(run, 'jobs.json'), wrong);
    const file = inRun(run, 'real-people.html');
    writeJson(inRun(run, `asked-${printOf(asked)}.json`), asked);
    writeWhole(file, makeSheet(asked, path.basename(run)));
    return [file, ...(look.length ? ['to look at:', ...look.map((l) => `  ${l}`)] : [])].join('\n');
  },
  take([named, ...files]) {
    const { run, data } = finished(named);
    if (!files.length) throw new Problem('which file? The one that the page saved: people.mjs take RUN FILE');
    // each is read before anything is written: of several, one that is refused leaves all as it was
    const backs = files.map((file) => readBack(path.resolve(file), { run: path.basename(run), askedOf: askedIn(run) }));
    let { came } = stand(run);
    const said = backs.map((back, i) => { const now = takeIn(came, back); came = now.came; return now.older ? `${path.basename(files[i])}: older than what is there from the same page, and nothing of it was taken` : null; });
    writeJson(inRun(run, 'came.json'), came);
    const { done } = stand(run);
    return [`${new Set(done.map((r) => r.n)).size} people, ${done.length} jobs`, ...said.filter(Boolean), ...waitingInWords(done, data)].join('\n');
  },
  waiting([named]) { const { run, data } = finished(named); return waitingInWords(stand(run).done, data).join('\n'); },
  match([named, at, ...words]) {
    const { run, data } = finished(named), { came, done } = stand(run), row = done.find((r) => r.at.toUpperCase() === String(at ?? '').toUpperCase());
    if (!row) throw new Problem(`${at ?? 'which stop?'}: nobody did that. There are ${done.map((r) => r.at).join(', ') || 'none'}`);
    writeJson(inRun(run, 'came.json'), keep(came, row, matchOf(words, data)));
    return waitingInWords(stand(run).done, data).join('\n');
  },
  join([named]) {
    const { run, data } = finished(named), { done } = stand(run), open = done.filter(waits), file = path.join(run, 'audit.json'), before = readFileSync(file, 'utf8'), shop = readJson(inRun(run, 'shop.json'), null);
    if (!done.length && !shop) throw new Problem('nothing came back yet, and nothing is missing without it: the report stands as it is');
    if (open.length) throw new Problem([`${open.length} wait for a word, and nothing goes into the report before: ${open.map((r) => r.at).join(', ')}`, ...waitingInWords(done, data)].join('\n'));
    const { stages, splits, no_split, period, simulated } = shop ?? {};
    data.real_people = { ...(done.length ? toldOf(done) : {}), ...(shop ? { shop: { ...(period ? { period } : {}), stages, splits, no_split, ...(simulated ? { simulated } : {}) } } : {}) };
    if (done.length) for (const f of data.findings) { const mark = markOf(f, done); if (f.state === 'fixed' && mark.is !== 'seen') delete f.real_people; else f.real_people = mark; }
    return withReport(run, file, before, data);
  },
  shop([named, table], { period, ...chosen }) {
    const { run } = finished(named);
    if (!table) throw new Problem('which table? people.mjs shop RUN FILE.csv');
    const read = readTable(path.resolve(table), chosen), { simulated } = readJson(inRun(run, 'shop.json'), {});
    writeJson(inRun(run, 'shop.json'), { ...(period ? { period: clean(period) } : {}), ...read, ...(simulated ? { simulated } : {}) });
    return [tableInWords(read), ...(simulated ? [] : ['Now how far each simulated person got who came to buy: people.mjs left RUN S1=basket P1-A=paid'])].join('\n');
  },
  left([named, ...words]) {
    const { run, data } = finished(named), shop = readJson(inRun(run, 'shop.json'), null);
    if (!shop) throw new Problem('first the numbers of the shop, that they stand beside: people.mjs shop RUN FILE.csv');
    writeJson(inRun(run, 'shop.json'), { ...shop, simulated: simulatedOf(leftOf(words, data)) });
    return 'now: people.mjs join RUN';
  },
};
const VALUED = ['came', 'basket', 'checkout', 'paid', 'period'];

/** What there is to tell, in three lines, when it cannot be told on the page. */
function inShort({ findings, real_people: real }) {
  const of = (is) => findings.filter((f) => f.real_people?.is === is).map((f) => f.id).join(', ') || 'none';
  return [...(real.people ? [`  they met too: ${of('seen')}`, `  went through and did not meet: ${of('not_seen')}`, ...real.only_they.map((x) => `  only they: ${x.what}`)] : []), ...(real.shop ? [`  the shop: ${JSON.stringify(real.shop.stages)}, simulated: ${JSON.stringify(real.shop.simulated ?? {})}`] : [])].join('\n');
}

/** The audit as it is now, and the page made of it again. Where the page cannot be made, the audit stays as it was. */
function withReport(run, file, before, data) {
  writeJson(file, data);
  try { report(run); } catch (error) {
    writeWhole(file, before);
    throw error instanceof Problem ? new Problem(`${error.message}\nNothing was joined: the report of this run cannot be made again as it stands, as one of an earlier version. Tell the owner yourself:\n${inShort(data)}`) : error;
  }
  return path.join(run, 'report.html');
}

/** Words, and options that begin with two dashes. One that takes a value is named in `valued`. */
function parse(words, valued = []) {
  const [command, ...rest] = words, options = {}, plain = [];
  while (rest.length) {
    const word = rest.shift();
    if (!word.startsWith('--')) { plain.push(word); continue; }
    const name = word.slice(2);
    if (valued.includes(name) && rest[0] === undefined) throw new Problem(`${word} needs a value`);
    options[name] = valued.includes(name) ? rest.shift() : true;
  }
  return { command, plain, options };
}

try {
  if (Number(process.versions.node.split('.')[0]) < 20) throw new Problem(`Node ${process.versions.node} is too old: version 20 or newer is needed (https://nodejs.org)`);
  const { command, plain, options } = parse(process.argv.slice(2), VALUED);
  if (!command || /^(-h|--help|help)$/.test(command) || options.help) process.stdout.write(`${HELP}\n`);
  else if (!Object.hasOwn(COMMANDS, command)) throw new Problem(`"${command}" is no command\n${HELP}`);
  else process.stdout.write(`${await COMMANDS[command](plain, options)}\n`);
} catch (error) {
  // what has to be done otherwise is said in words; only a fault of our own shows where it is
  const plain = error instanceof Problem || (typeof error.code === 'string' && error.path);
  process.stderr.write(`${plain ? error.message : error.stack}\n`);
  process.exitCode = 1;
}
