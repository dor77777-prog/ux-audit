// `audit.mjs clock`: moves the "today" of a copy that runs on this computer, of its server (shift.mjs, py/sitecustomize.py) and of the browsers of the run's
// members (../person/clock.mjs). Forward alone, or back to now. No request is sent anywhere.
import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Problem, pause, writeJson } from '../base.mjs';
import { closedTo } from '../person/gate.mjs';
import { alive } from '../person/store.mjs';
import { addressesOf, isHere, levelOf, placesOf, standing } from '../real.mjs';
import { carryWords } from '../word.mjs';
import { clockFile, clockOf, copiesOf, marksOf, minuteOf, portOf } from './record.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MOST = 20 * 366 * 86_400_000;
const FORM = '"+14d" (also +2w, +3h, +45min), "2027-01-31" or "2027-01-31 08:00", or "now"';
const BACK = 'going back is refused, for what was written at the later time would then lie ahead of the product\'s today, and it may sort, count, send or refuse wrongly: only "clock now" goes back, and records that were made meanwhile keep their later dates';
const NOT_MOVED = 'Not moved: the time of a database (NOW()), of another server, the stamp of a file, and what Node writes by itself (the Date header), code that asks Temporal, and a timer that already waits (start the work of the night by its own command). A sign-in or a token may end with the move, and what another service signs by its own time may be refused: that is the clock and no fault.';

/** The addresses of the run and the one that was named, or the copy with a clock of its own alone. Throws where the clock of one of them may not be moved. */
function placesFor(run, address, copy) {
  const originOf = (said, name) => { try { return said === undefined ? null : new URL(said).origin; } catch { throw new Problem(`${name}: not an address: ${said}`); } };
  const own = originOf(copy, '--copy'), named = originOf(address, '--address');
  const origins = own ? [own] : [...new Set([...(named ? [named] : []), ...addressesOf(run)])];
  const closed = closedTo('clock', standing(run, origins));
  if (closed) throw new Problem(`${closed}. Nothing was moved`);
  const far = origins.find((o) => !isHere(o));
  if (far) throw new Problem(`${far} is not on this computer: the clock is moved only where a copy runs here. Nothing was moved`);
  return origins;
}

/** The shift that brings "today" to what was asked. */
function shiftFor(words, shift) {
  const asked = words.join(' ').trim(), today = new Date(Date.now() + shift);
  if (asked === 'now') return { shift: 0, asked };
  if (/^-/.test(asked)) throw new Problem(BACK);
  const step = /^\+(\d{1,5})(min|h|d|w)$/.exec(asked), day = /^(\d{4})-(\d\d)-(\d\d)(?:[ T](\d\d):(\d\d))?$/.exec(asked);
  let to = null;
  if (step) {
    const [, many, unit] = step;
    to = new Date(today);
    /* a day is a day of the calendar, also over the night on which the clocks change */
    if (unit === 'd' || unit === 'w') to.setDate(to.getDate() + Number(many) * (unit === 'w' ? 7 : 1));
    else to.setTime(to.getTime() + Number(many) * (unit === 'h' ? 3_600_000 : 60_000));
  } else if (day) {
    const [, y, m, d, h, min] = day;
    to = new Date(today);
    to.setFullYear(+y, m - 1, +d);
    if (h) to.setHours(+h, +min, 0, 0);
    if (to.getMonth() !== m - 1 || to.getDate() !== +d || +h > 23 || +min > 59) to = null;
  }
  if (!to) throw new Problem(`clock: ${asked} is no time. Say ${FORM}`);
  const next = shift + (to.getTime() - today.getTime());
  if (to.getTime() < today.getTime() - 60_000) throw new Problem(BACK);
  if (!(next <= MOST)) throw new Problem('clock: at most twenty years ahead');
  return { shift: Math.max(0, Math.round(next)), asked };
}

/* the programs that were started with the clock and run now */
const taking = (run, copy) => new Set(marksOf(run, copy).map((m) => m.pid).filter(alive)).size;

/** Writes a move into the run. `by`: who moved it, when it was not the command. `at`: the addresses whose day it is, kept because nobody of the run may have been there yet. */
function keep(run, { shift, asked }, by, copy, at = []) {
  const was = clockOf(run, copy), took = taking(run, copy);
  writeJson(clockFile(run, copy), { shift, at: [...new Set([...was.at, ...at])], moves: [...was.moves, { at: new Date().toISOString(), asked, to: minuteOf(shift), by: shift - was.shift, took, ...(by ? { who: by } : {}) }] });
  /* longer than what a server keeps of the file before it reads it again */
  pause(300);
}

/**
 * Moves the clock of the run's copy, for this command and for whoever plays many routes. `words`: what was asked, as of the command. `copy`: the address or
 * the port of the copy that has a clock of its own, which moves then alone.
 * @returns {{ shift: number, today: string, took: number }} `took`: the running programs that were started with the clock.
 */
export function moveClock(run, words, { address, copy: said } = {}) {
  const copy = /^\d+$/.test(said) ? `http://localhost:${said}` : said;
  const asked = [words].flat(), back = asked.join(' ') === 'now';
  /* the way back stands open also where a place was said to be real: it only takes a shift away */
  const at = back ? [] : placesFor(run, address, copy);
  if (!back && !at.length) throw new Problem('no address of this run is known yet, so nothing says that its copy runs here: name it, audit.mjs clock +14d --address http://localhost:PORT');
  if (!back || clockOf(run, copy).shift) keep(run, shiftFor(asked, clockOf(run, copy).shift), undefined, copy, at);
  const { shift } = clockOf(run, copy);
  return { shift, today: minuteOf(shift), took: taking(run, copy) };
}

/** For the end of a run, `stop` and `report`: no shift is left behind, in no copy. `true` when there was one. `only`: these clocks alone, `undefined` is that of the run. */
export function backToNow(run, by = 'stop', only = [undefined, ...copiesOf(run)]) {
  const moved = only.filter((copy) => clockOf(run, copy).shift);
  for (const copy of moved) keep(run, { shift: 0, asked: 'now' }, by, copy);
  return moved.length ? true : null;
}

const daysOf = (shift) => `${Math.round(shift / 86_400_000)} days ahead`;
/* the addresses whose day a clock is. A copy with a clock of its own is known by its port, and by the name that was said of it */
const whoseDay = (run, copy) => { const all = [...new Set([...clockOf(run, copy).at, ...addressesOf(run)])].filter(isHere), own = all.filter((at) => portOf(at) === copy); return copy ? (own.length ? own : [`http://localhost:${copy}`]) : all; };
const isForTrying = (run, at) => { try { return levelOf(run, at).level === 'trial'; } catch { return false; } };

/**
 * An address was said to be real: no server there keeps another day, in whichever run of the project it was moved, and neither does one that counts as real from
 * now on because of it: the real place may be that very server, under its outside name or behind a screen at another port. Returns that in words, a line for each
 * clock, also for one that stays ahead because it is called a copy, or because the word is of another run.
 */
export function backWhereReal(run, address) {
  const port = isHere(address) ? portOf(address) : null, holds = path.dirname(path.resolve(run)), all = path.basename(holds) === 'runs' && existsSync(holds) ? readdirSync(holds, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => path.join(holds, d.name)) : [run];
  return all.flatMap((one) => [undefined, ...copiesOf(one)].flatMap((copy) => {
    const { shift } = clockOf(one, copy);
    if (!shift) return [];
    const at = whoseDay(one, copy);
    if (at.length && at.every((o) => portOf(o) !== port && isForTrying(one, o))) return [`the day at ${at.join(', ')} stands ${daysOf(shift)} (moved in the run ${path.basename(one)}) and stays so, because that is a copy. If it is the server of ${address}: audit.mjs clock now --run "${one}"${copy ? ` --copy ${copy}` : ''}`];
    backToNow(one, 'place', [copy]);
    return [`the day of the server there stood ${daysOf(shift)} (moved in the run ${path.basename(one)}), and is back to now. What was written there meanwhile keeps its later dates`];
  }));
}

/** Somebody comes in at these addresses: what an earlier run said of them is heard now (word.mjs), and takes the day back as if it were said now. In words. */
export function hearWords(run, origins) {
  const words = carryWords(run, origins), places = words.length ? placesOf(run) : {};
  return [...words, ...origins.filter((at) => places[at]?.from).flatMap((at) => backWhereReal(run, at)).filter((line) => / and is back to now\./.test(line))];
}

const todayLine = (shift, copy) => `today in the copy${copy ? ` at ${copy}, by a clock of its own` : ''}: ${minuteOf(shift)}${shift ? ` (moved by ${Math.round(shift / 8_640_000) / 10} days)` : ' (not moved)'}`;

/* How a server is started. A file URL holds no space and no letter of another script, so NODE_OPTIONS takes it as it is */
function howToStart(run, copy) {
  const py = path.join(run, 'clock-py');
  mkdirSync(py, { recursive: true });
  copyFileSync(path.join(HERE, 'py', 'sitecustomize.py'), path.join(py, 'sitecustomize.py'));
  const node = `--import=${pathToFileURL(path.join(HERE, 'shift.mjs')).href}`, file = clockFile(run, copy);
  if (process.platform === 'win32') {
    const q = (s) => `'${s.replaceAll("'", "''")}'`;
    return ['  Node (PowerShell), added to what NODE_OPTIONS holds already:', `    $env:UX_AUDIT_CLOCK=${q(file)}; $env:NODE_OPTIONS=${q(`${node} `)}+$env:NODE_OPTIONS; <its own start command>`,
      '  Python:', `    $env:UX_AUDIT_CLOCK=${q(file)}; $env:PYTHONPATH=${q(`${py};`)}+$env:PYTHONPATH; <its own start command>`];
  }
  const q = (s) => `'${s.replaceAll("'", `'\\''`)}'`;
  return ['  Node:', `    UX_AUDIT_CLOCK=${q(file)} NODE_OPTIONS="${node} $NODE_OPTIONS" <its own start command>`,
    '  Python:', `    UX_AUDIT_CLOCK=${q(file)} PYTHONPATH=${q(py)}\${PYTHONPATH:+:$PYTHONPATH} <its own start command>`];
}

export function clockCommand(run, words, { address, copy } = {}) {
  if (!words.length) {
    placesFor(run, address, copy);
    /* from here on whoever comes in there goes by the clock of that copy, and not by that of the run */
    if (copy && !existsSync(clockFile(run, copy))) writeJson(clockFile(run, copy), { shift: 0, moves: [] });
    return [todayLine(clockOf(run, copy).shift, copy), 'Start the copy\'s server so (stop it first if it runs), and it goes by this clock, also while it runs:', ...howToStart(run, copy),
      ...(copy ? ['Its data has to be its own: a copy of the file or the folder that holds it, or a database that the seeds filled anew. On the same data the days would pass for everybody.'] : []),
      'Anything else cannot be moved: make the records older by the project\'s own functions.', NOT_MOVED, `Move it: audit.mjs clock${copy ? ` --copy ${copy}` : ''} ${FORM}`].join('\n');
  }
  const { shift, took } = moveClock(run, words, { address, copy });
  const ahead = shift || copy ? [] : copiesOf(run).filter((c) => clockOf(run, c).shift);
  return [todayLine(shift, copy), ...ahead.map((c) => `the copy at ${c} has a clock of its own and stands ${daysOf(clockOf(run, c).shift)}: audit.mjs clock now --copy ${c}`),
    took ? `${took} program${took === 1 ? ' that was' : 's that were'} started with it, and ${took === 1 ? 'goes' : 'go'} by it at once.`
      : 'No program that was started with it is running: the server does not see this move (audit.mjs clock says how to start it).',
    `The browser of each member${copy ? ' who works there' : ''} goes by it from its next page on: reload.`, NOT_MOVED].join('\n');
}
