// The commands of the guard: keep the ways on the version before, walk them on the version now, list what there is.
import { existsSync, rmSync } from 'node:fs';
import path from 'node:path';
import { Problem, clock, readJson, writeJson } from '../../../ux-audit/scripts/lib/base.mjs';
import { ledgerOf } from '../../../ux-audit/scripts/lib/ledger.mjs';
import { homeOf, rootOf, settingsOf } from '../../../ux-audit/scripts/lib/places.mjs';
import { levelOf, realOf } from '../../../ux-audit/scripts/lib/real.mjs';
import { runFolder, runsOf } from '../../../ux-audit/scripts/lib/runs.mjs';
import { holdsSecret, plainlySecret } from '../../../ux-audit/scripts/lib/secrets.mjs';
import { storedWays, waysFolder } from '../../../ux-audit/scripts/lib/ways.mjs';
import { keptOf, tells, verdict } from './facts.mjs';
import { checkCopy } from './place.mjs';
import { playRound } from './play.mjs';
import { stayingAt } from './living.mjs';
import { eachChain, leave, takePicture } from './rounds.mjs';
import { keptInWords, tell, wordsOf } from './tell.mjs';
import { learned, variableOf } from './walk.mjs';

const PLACE = {
  folder: { value: 'DIR', says: 'a copy of the product that stands outside the project, with settings that you wrote. It is cloned for each way, and stays as it is' },
  up: { value: '"COMMAND"', says: 'what starts the product in the copy and stays as long as it does. It gets a free port in the variable PORT' },
  ports: { value: 'PORT,API_PORT', says: 'the variables from which the product takes its ports, the one that people open first. PORT=4600 for a product that knows its port by heart: then one way at a time' },
  address: { value: 'URL', says: 'instead of a copy: a place for trying that runs already. Its data is not fresh, so the words of the screens are not compared' },
  also: { value: 'URL', many: true, says: 'another address that the product needs, beside --address' },
  state: { value: 'WHO=FILE', many: true, says: 'a signed-in state, for a member that came in signed in (*=FILE for all of them)' },
  most: { value: 'N', says: 'how many ways are walked at once (3)' },
  only: { value: 's1,s2', says: 'these ways alone' },
  language: { value: 'he|en', says: 'the language of what is told; without it, the one of the report' },
};
const RUN = 'RUN is the folder of a run of the check, or its name; without it, the last one that fits.';

export const COMMANDS = {
  keep: { says: 'walks each way of a run twice on the version BEFORE the change, and keeps what came both times', options: PLACE, act: keep },
  walk: { says: 'walks what was kept on the version NOW, looks twice at whatever differs, and tells it. What was given to "keep" is remembered', options: PLACE, act: walk },
  list: { says: 'which ways there are, what each needs, and which findings they lead to. It opens nothing', options: { language: PLACE.language }, act: list },
  round: { named: '[NAME]', says: 'after each update of a system: a few steps that were written once, played in a place for trying that is there for good, or in a living system inside the business of the check that the person left open. An answer for each step, what differs from the round before, and a last line that says passed or not. Without a NAME, the one that there is; where there is none it says how its steps are written', options: { language: PLACE.language }, act: playRound },
};

export function parse(given) {
  const [command, ...rest] = given, words = [], options = {};
  if (!command || ['--help', '-h', 'help'].includes(command) || rest.includes('--help')) return { help: true };
  const does = COMMANDS[command];
  if (!does) throw new Problem(`${command}: no such command. There are: ${Object.keys(COMMANDS).join(', ')}`);
  while (rest.length) {
    const word = rest.shift();
    if (!word.startsWith('--')) { words.push(word); continue; }
    const [, name, , joined] = /^--([\w-]*)(=([^]*))?$/.exec(word) ?? [], known = does.options[name];
    if (!known) throw new Problem(`${word}: not an option of "${command}". It takes: ${Object.keys(does.options).map((o) => `--${o}`).join(', ')}`);
    const value = joined ?? rest.shift();
    if (value === undefined || !value.trim() || (joined === undefined && value.startsWith('--'))) throw new Problem(`--${name} needs ${known.value} after it`);
    if (known.many) (options[name] ??= []).push(value); else options[name] = value;
  }
  if (words.length > 1) throw new Problem(`too many words ("${words[1]}"). A folder with a space in its name goes inside quotes`);
  if (options.most !== undefined && !/^[1-8]$/.test(options.most)) throw new Problem('--most: a number from 1 to 8');
  return { command, run: words[0], options };
}

export const helpOf = () => [
  'The guard walks again, without a model, what the simulated people of a check did, and tells what is new, what is mended and what was there before.',
  'Run it from the folder of the project. It changes nothing in it.', RUN, '',
  ...Object.entries(COMMANDS).flatMap(([name, c]) => [`guard.mjs ${name} ${c.named ?? '[RUN]'} [options]`, `    ${c.says}`]), '',
  ...Object.entries(PLACE).map(([name, o]) => `  --${name} ${o.value}: ${o.says}`), '',
  'It ends with 0 when nothing differs (a round: it passed), with 3 when something does (it did not), and with 1 when it could not be done (a round also: the check itself held a step).',
].join('\n');

const keptFile = (run) => path.join(waysFolder(run), 'kept.json');
const say = (text) => process.stderr.write(`${text}\n`);

/** The run that is meant: the one that was named, or the last that has what is needed. */
function runOf(named, has, otherwise) {
  const root = rootOf('.'), home = homeOf(root);
  if (named) return { root, home, run: runFolder(root, named) };
  const last = runsOf(home).filter((r) => has(r.folder)).at(-1);
  if (!last) throw new Problem(otherwise);
  return { root, home, run: last.folder };
}

function waysIn(run) {
  const stored = storedWays(run);
  if (stored?.ways.length) return stored;
  if (realOf(run).length) throw new Problem(`${path.basename(run)}: its people worked in a place that real people use. The guard walks only what was done in a place for trying`);
  throw new Problem(`${path.basename(run)}: the records of its people are gone, and no ways were kept of them. A run that ends its work with "audit.mjs tidy" of this version keeps its ways; for an earlier one a new check is needed`);
}

/** Where the ways are walked: a copy that is cloned for each, or an address that somebody called a place for trying. */
function placeFrom(options, before, { root, run, home }) {
  const given = options.address || options.folder || options.up ? { ...before, ...(options.address ? { folder: undefined, up: undefined } : { address: undefined, also: undefined }), ...options } : { ...before, ...options };
  if (given.address) {
    const origins = [given.address, ...(given.also ?? [])].map((text) => { try { const at = new URL(text); if (/^https?:$/.test(at.protocol)) return at.origin; } catch { /* said below */ } throw new Problem(`${text} is not an address`); });
    const [stays] = stayingAt(home, origins);
    if (stays) throw new Problem(`${stays.address} is an address that real people use: the ways of a check save, send and order wherever its people were, and are not walked there. In "${stays.name}", which stays open there, a round of its own is played after each update: guard.mjs round. Everything else is walked again on a copy on this computer (--folder, --up)`);
    for (const origin of origins) if (levelOf(run, origin).level !== 'trial') throw new Problem(`${origin} is an address that real people use, until somebody said otherwise: the ways save, send and order, and nothing of that is done there. A copy on this computer is the way (--folder, --up). If it surely is a place for trying, the person says so, and it is written down first: audit.mjs place ${origin} --is trial --says "who said so, and where it stands" --run ${run}`);
    return { address: origins[0], also: origins.slice(1) };
  }
  if (!given.folder || !given.up) throw new Problem('where is the product? Either a copy: --folder DIR --up "COMMAND", or a place for trying that runs already: --address URL');
  if (plainlySecret(given.up) || holdsSecret(given.up)) throw new Problem('the command of --up seems to hold a password or a key, and it would be written down. It goes into the settings of the copy');
  const folder = path.resolve(given.folder);
  checkCopy(folder, root);
  const ports = [].concat(given.ports ?? 'PORT').flatMap((p) => p.split(','));
  for (const p of ports) if (!/^[A-Za-z_]\w*(=\d{2,5})?$/.test(p)) throw new Problem(`--ports ${p}: the name of a variable, or NAME=4600`);
  return { folder, up: given.up, ports };
}

function statesFrom(options, before) {
  const states = { ...before };
  for (const text of options.state ?? []) {
    const [, who, file] = /^([^=]+)=(.+)$/.exec(text) ?? [];
    if (!who || !existsSync(file)) throw new Problem(`--state ${text}: WHO=FILE, and the file has to be there`);
    states[who.toLowerCase()] = path.resolve(file);
  }
  return states;
}

function chosen(ways, only) {
  if (!only) return ways;
  const names = only.toLowerCase().split(',').map((n) => n.trim()).filter(Boolean), unknown = names.filter((n) => !ways.some((w) => w.id === n));
  if (unknown.length) throw new Problem(`--only ${unknown.join(', ')}: no such way. There are: ${ways.map((w) => w.id).join(', ')}`);
  return ways.filter((w) => names.includes(w.id));
}

/** The steps at which a finding was seen: only of them a picture is kept. */
function watchOf(findings, ways) {
  const watch = new Map(ways.map((w) => [w.id, new Set()]));
  for (const f of findings) if (f.way && f.step !== null) watch.get(f.way)?.add(f.step);
  return watch;
}
const languageOf = (options, run, home) => options.language ?? readJson(path.join(run, 'audit.json'), {}).language ?? settingsOf(home).language ?? 'en';
const bare = (walk) => ({ ...walk, steps: walk.steps.map(({ shot, point, target, ...step }) => step) });

async function keep({ run: named, options }) {
  const at = runOf(named, (folder) => storedWays(folder)?.ways.length, 'no run here kept ways of its people. First a check: the skill ux-audit'), { run, home } = at;
  const { ways: all, findings } = waysIn(run), ways = chosen(all, options.only), place = placeFrom(options, {}, at), states = statesFrom(options, {});
  const watch = watchOf(findings, ways), kept = [], shots = path.join(waysFolder(run), 'shots');
  if (ways.length === all.length) rmSync(shots, { recursive: true, force: true });
  await eachChain(ways, { place, run, states, watch, most: Number(options.most ?? 3) }, async (chain, once) => {
    const first = await once(), known = chain.map((way) => learned(way, first.get(way.id)));
    say(`${chain.map((w) => w.id).join(', ')}: walked once`);
    const second = await once(known);
    for (const way of known) {
      const walks = [first, second].map((w) => w.get(way.id));
      for (const step of watch.get(way.id)) takePicture(walks[1].steps[step]?.shot, path.join(shots, `${way.id}-${step}.png`));
      kept.push(keptOf(way, walks.map(bare)));
    }
    say(`${chain.map((w) => w.id).join(', ')}: walked twice`);
  });
  kept.sort((a, b) => all.findIndex((w) => w.id === a.id) - all.findIndex((w) => w.id === b.id));
  const data = { version: 1, at: clock().minute, fresh: !place.address, place, states, ways: kept, findings: findings.filter((f) => !f.way || kept.some((k) => k.id === f.way)) };
  writeJson(keptFile(run), data, 0o600);
  leave();
  return { text: keptInWords(data, wordsOf(languageOf(options, run, home))), code: kept.some((w) => w.until > 1) ? 0 : 1 };
}

/** What the owner chose to leave as it is. It is never raised again, whatever became of it. */
const LEFT = ['refused', 'accepted'];

async function walk({ run: named, options }) {
  const at = runOf(named, (folder) => existsSync(keptFile(folder)), 'nothing was kept here yet. First, on the version before the change: guard.mjs keep'), { run, home } = at;
  if (!existsSync(keptFile(run))) throw new Problem(`${path.basename(run)}: nothing was kept yet. First, on the version before the change: guard.mjs keep`);
  const kept = readJson(keptFile(run)), place = placeFrom(options, kept.place, at), states = statesFrom(options, kept.states), settled = ledgerOf(home).findings;
  const ways = chosen(kept.ways.filter((w) => w.until > 1), options.only);
  if (!ways.length) throw new Problem(`${path.basename(run)}: none of its ways could be kept, so there is nothing to walk`);
  const here = { ...kept, fresh: kept.fresh && !place.address, findings: kept.findings.filter((f) => !LEFT.includes(settled[f.id]?.state) && (!options.only || ways.some((w) => w.id === f.way))) };
  const watch = watchOf(here.findings, ways), walks = new Map(), about = { fresh: here.fresh };
  await eachChain(ways, { place, run, states, watch, most: Number(options.most ?? 3) }, async (chain, once) => {
    const first = await once(), ids = chain.map((w) => w.id), said = verdict({ ways: chain, findings: here.findings.filter((f) => ids.includes(f.way)) }, new Map(ids.map((id) => [id, [first.get(id)]])), about);
    const again = tells(said) || said.findings.some((f) => ['gone', 'changed'].includes(f.is)), second = again ? await once() : null;
    for (const id of ids) walks.set(id, [first.get(id), ...(second ? [second.get(id)] : [])]);
    say(`${ids.join(', ')}: ${again ? 'something differs, walked twice' : 'as it was'}`);
  });
  const said = verdict(here, walks, about), now = path.join(waysFolder(run), 'now'), pictures = {};
  rmSync(now, { recursive: true, force: true });
  const last = (id) => walks.get(id)?.at(-1), kindly = (file) => (existsSync(file) ? file : undefined);
  for (const f of said.findings) if (['gone', 'changed'].includes(f.is) && f.step !== null) {
    const seen = last(f.way);
    pictures[f.id] = { before: kindly(path.join(waysFolder(run), 'shots', `${f.way}-${f.step}.png`)), now: takePicture((seen?.steps[f.step] ?? seen?.steps.at(-1))?.shot, path.join(now, `${f.id}.png`)) };
  }
  for (const s of said.stops) pictures[`${s.ways[0]}-${s.step}`] = { now: takePicture((last(s.ways[0])?.steps[s.kind === 'quiet' || s.guess ? s.step : s.step - 1])?.shot, path.join(now, `${s.ways[0]}-${s.step}.png`)) };
  leave();
  const differs = tells(said) || said.findings.some((f) => ['gone', 'changed'].includes(f.is));
  return { text: tell({ said, kept: here, walked: ways.map((w) => w.id), words: wordsOf(languageOf(options, run, home)), pictures }), code: differs ? 3 : 0 };
}

function list({ run: named, options }) {
  const { run, home } = runOf(named, (folder) => existsSync(keptFile(folder)) || storedWays(folder)?.ways.length, 'no run here kept ways of its people. First a check: the skill ux-audit');
  const { ways, findings } = waysIn(run), { say: word } = wordsOf(languageOf(options, run, home)), settled = ledgerOf(home).findings, name = (id) => id.toUpperCase();
  return {
    text: [
      word('list.head', { run: path.basename(run), n: ways.length }),
      ...ways.flatMap((w) => [
        `  ${word('list.way', { way: name(w.id), n: w.steps.length, asks: w.asks ? `, ${w.asks}` : '' })}`, ...(w.signedIn ? [word('list.state', { way: w.id })] : []),
        ...w.steps.flatMap((s, i) => (s.hidden || s.act === 'fill-secret' ? [word('list.hidden', { step: i + 1, name: s.from ?? variableOf(w.id, i) })] : [])),
      ]),
      ...findings.filter((f) => !LEFT.includes(settled[f.id]?.state)).map((f) => `  ${word('list.finding', { ...f, where: f.way ? word(f.step === null ? 'list.whole' : 'list.where', { way: name(f.way), step: f.step + 1 }) : word('list.nowhere') })}`),
    ].join('\n'),
  };
}
