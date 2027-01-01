// The books of a real place: what was said of each address, what the check made there and what became of it, and what the report says of all that.
import { createHash } from 'node:crypto';
import { appendFileSync } from 'node:fs';
import path from 'node:path';
import { Problem, readJson, writeJson } from './base.mjs';
import { backWhereReal } from './clock/command.mjs';
import { alone } from './lock.mjs';
import { closedForGood, notAReading } from './person/real.mjs';
import { addressesOf, endOfSpace, insideOf, isHere, levelOf, madeFile, madeOf, placesOf, realOf, recordsOf, refusedOf, sentOf, signedInReal, takenOf, waitingToGo } from './real.mjs';
import { runsOf } from './runs.mjs';
import { apartIn, spacesOf } from './space-words.mjs';
import { keepWord, realBefore, realInHomeOf, saidIn } from './word.mjs';

const CLOSED = { pay: 'pays', send: 'sends something to somebody', erase: 'erases', everything: 'is one address for everything that the product does' };

function originOf(address) {
  let url;
  try { url = new URL(address); } catch { url = null; }
  if (!['http:', 'https:'].includes(url?.protocol)) throw new Problem(`${address}: an address that begins with http:// or https://`);
  return url.origin;
}

/** The words of --may and of --reads: a method and a path, where * is one whole part of it, or the name of one operation. */
function entriesOf(text, option, closedOf) {
  const entries = String(text).split(',').map((e) => e.trim()).filter(Boolean);
  if (!entries.length) throw new Problem(`${option} is empty`);
  return entries.map((entry) => {
    if (/^DELETE\b/.test(entry)) throw new Problem(`${option} ${entry}: what the check made is removed by its number, and nothing else. DELETE is not opened`);
    const asked = /^(?:GET|POST|PUT|PATCH) \/\S*$/.test(entry) && entry.split(' ')[1].split('/').every((part) => part === '*' || !part.includes('*'));
    const operation = /^[A-Za-z_]\w*$/.test(entry) && !/^(get|post|put|patch|head)$/i.test(entry);
    if (!asked && !operation) throw new Problem(`${option} ${entry}: "POST /api/calls" (GET, POST, PUT or PATCH; * stands for one part of the path), or the name of one operation, "createCall"`);
    const closed = closedOf(entry);
    if (closed) throw new Problem(`${option} ${entry}: this ${CLOSED[closed]}, and stays closed on a real place`);
    return entry;
  });
}

/** By these a product knows somebody, so they are nobody's: a phone, a mail, a plate. A word alone is no such number. */
function ownNumbers(text, closed) {
  const list = String(text).split(',').map((v) => v.trim()).filter(Boolean);
  if (!list.length) throw new Problem('--ours is empty: the phones, mails and numbers that the check may give to its records');
  for (const v of list) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.replace(/\D/g, '').length < 5) throw new Problem(`--ours ${v}: a phone, a mail or a number (a plate, an identity number), 5 digits at least`);
    if (closed.includes(v)) throw new Problem(`--ours ${v}: the product showed it on somebody who is there. Another one`);
  }
  return list;
}

/** Fields of our record that only keep a value: "mode", or with the one value that was looked up, "status=2". */
function fieldNames(text) {
  const list = String(text).split(',').map((v) => v.trim()).filter(Boolean);
  if (!list.length) throw new Problem('--fields is empty: the fields that were held, by their names');
  for (const v of list) if (!/^[$\p{L}_][\p{L}\d_.$@[\]: -]*(=[^=]+)?$/u.test(v)) throw new Problem(`--fields ${v}: the name of one field, "mode", or a name with its value, "status=2"`);
  return list;
}

/** The test people of the check who work there, by the number that a field sends: "workerId=5". */
function peopleNumbers(text) {
  const list = String(text).split(',').map((v) => v.trim()).filter(Boolean);
  if (!list.length) throw new Problem('--people is empty: the test people of the check, "workerId=5"');
  for (const v of list) {
    if (!/^[\p{L}_][\p{L}\d_-]*=[\w-]+$/u.test(v)) throw new Problem(`--people ${v}: a field and the number of a test person in it, "workerId=5"`);
    if (/customer|client|patient|guest|student|tenant|subscriber|lead|buyer|call|ticket|order|visit|case|invoice|payment|product|item/i.test(v.split('=')[0])) throw new Problem(`--people ${v}: only somebody who works there. A customer is made by the check, and a record is known by its own number`);
  }
  return list;
}

/** Two phones and a mail that are nobody's, the same ones for as long as the run is open. */
function madeUp(run, origin) {
  const seed = createHash('sha256').update(`${path.basename(run)} ${origin}`).digest(), three = (at) => 100 + (seed.readUInt16BE(at) % 900);
  const [a, b] = [three(0), three(2)];
  return [`050-0000${a}`, `050-0000${a === b ? (b === 999 ? 100 : b + 1) : b}`, `check-${three(4)}${three(6)}@example.com`];
}

/** Writes into run.json what was said of one address. What was said of it before gives way. */
export function sayPlace(run, address, { is, says, may, mark, ours, fields, people, reads, stays }) {
  const origin = originOf(address), file = path.join(run, 'run.json');
  if (mark !== undefined && may === undefined) throw new Problem('--mark goes with --may: the words that every record of the check carries');
  if (stays !== undefined && !stays.trim()) throw new Problem('--stays is empty: who said that records of the check may stay there, and which');
  if (is === undefined && may === undefined && ours === undefined && fields === undefined && people === undefined && reads === undefined && stays === undefined) throw new Problem('what is this place: --is trial or --is real');
  if (is === 'trial' && says === undefined) throw new Problem('--is trial needs --says "who said so, and where it stands"');
  return alone(path.dirname(path.dirname(run)), () => {
    const about = readJson(file, {}), said = { is: is ?? (levelOf(run, origin).level === 'trial' ? 'trial' : 'real') }, before = realBefore(run, origin);
    if (says !== undefined) said.says = says.trim();
    // a business of the check stands on its own words: whatever else is said of the place, it stays (space.mjs)
    const space = about.places?.[origin]?.space, inside = !!space && !endOfSpace(space);
    if (space) said.space = space;
    if (inside && said.is === 'trial') throw new Problem(`${origin}: "${space.name}" is there, a business of the check in a living system. First its end: audit.mjs space gone, stays or failed`);
    if (may !== undefined) {
      if (said.is === 'trial') throw new Problem(`${origin} is a place for trying, so everything is open there. A place of this computer that real people use: --is real`);
      if (says === undefined) throw new Problem('--may needs --says "who said so, and where it stands"');
      if (mark === undefined) throw new Problem('--may needs --mark "words that every record of the check carries"');
      if ((mark.match(/\p{L}/gu) ?? []).length < 4) throw new Problem('--mark: 4 letters at least, so that a record of the check is not taken for another');
      said.may = entriesOf(may, '--may', closedForGood);
      said.mark = mark.trim();
    }
    if (reads !== undefined) {
      if (said.is === 'trial') throw new Problem(`${origin} is a place for trying, so everything is open there`);
      if (says === undefined) throw new Problem('--reads needs --says "how it is known that it only reads, and where that stands"');
      said.reads = entriesOf(reads, '--reads', notAReading);
      // what was opened for records stays: this only adds what reads
      const was = about.places?.[origin];
      if (may === undefined && was?.may) Object.assign(said, { may: was.may, mark: was.mark, says: `${was.says}; ${said.says}` });
    } else if (about.places?.[origin]?.reads && said.is === 'real') said.reads = about.places[origin].reads;
    if (ours !== undefined) {
      // added to what was opened for records, and changes nothing else of what was said
      const was = about.places?.[origin];
      if (!said.may && !was?.may && !inside) throw new Problem('--ours goes with records of the check: --may first, or a business of the check: space open');
      if (says === undefined) throw new Problem('--ours needs --says "where each was looked for in the product, and that it was not found"');
      if (!said.may) Object.assign(said, { ...was, ...(reads === undefined ? {} : { reads: said.reads }), says: [was.says, says.trim()].filter(Boolean).join('; ') });
      said.ours = [...new Set([...(was?.ours ?? []), ...ownNumbers(ours, takenOf(run, origin))])];
    } else if ((said.may || inside) && about.places?.[origin]?.ours) said.ours = about.places[origin].ours;
    // both are added to what was opened for records, and change nothing else of what was said
    for (const [option, text, read, needs] of [['fields', fields, fieldNames, 'where it stands what each of them does'], ['people', people, peopleNumbers, 'who made each of them for the check']]) {
      const was = about.places?.[origin];
      if (text === undefined) { if (said.may && was?.[option] && !said[option]) said[option] = was[option]; continue; }
      if (!said.may && !was?.may) throw new Problem(`--${option} goes with records of the check: --may first`);
      if (says === undefined) throw new Problem(`--${option} needs --says "${needs}"`);
      if (!said.may) Object.assign(said, { ...was, ...(reads === undefined ? {} : { reads: said.reads }), says: `${was.says}; ${says.trim()}` });
      said[option] = [...new Set([...(was?.[option] ?? []), ...read(text)])];
    }
    if (stays !== undefined) {
      // it is said of records that were opened, and changes nothing else of what was said
      const was = about.places?.[origin];
      if (!said.may && !was?.may) throw new Problem('--stays goes with records of the check: --may first');
      if (!said.may) Object.assign(said, { ...was, ...(says === undefined ? {} : { says: said.says }) });
      said.stays = stays.trim();
    }
    // of an address of this computer the project keeps the word for its next runs. Whoever falls between the two files leaves the place real
    if (said.is === 'real') keepWord(run, origin, said);
    writeJson(file, { ...about, places: { ...about.places, [origin]: said } });
    if (is === 'trial') keepWord(run, origin, said);
    return [`${origin}: ${placeInWords(run, origin)}`, ...(is === 'trial' && before ? [takenBack(origin, before)] : []), ...(said.is === 'real' ? backWhereReal(run, origin) : [])].join('\n');
  });
}

/** A place that real people used, by the word of this run or of an earlier one, is for trying now: what that changes, for whoever said so. */
const takenBack = (origin, before) => (before.origin === origin ? `that real people use it, ${saidIn(before)}, is taken back: from now on it is for trying in the next runs too. Whoever of the check is in there comes in anew: close, and open again`
  : `under its other name, ${before.origin}, it stays real (${saidIn(before)}) until the same is said of that one`);

function placeInWords(run, origin) {
  const said = placesOf(run)[origin] ?? {}, at = levelOf(run, origin), before = said.is === 'real' && !said.from ? null : realBefore(run, origin);
  if (at.level === 'trial') return said.is ? `a place for trying, says: ${said.says}` : 'this computer';
  if (at.level === 'space') return `real, and the check has a business of its own there: "${at.space.name}". What of it is open and what was held: audit.mjs space${numbersInWords(run, origin, at)}`;
  return `${at.level === 'own' ? `real, and records of the check may be made: ${at.may.join(', ')}; mark: "${at.mark}"${said.stays ? `; may stay: ${said.stays}` : at.waits.length ? `; waits for the first one to be seen gone: ${at.waits.join(', ')}` : ''}${at.fields ? `; fields that were opened: ${at.fields.join(', ')}` : ''}${at.people ? `; test people of the check: ${at.people.join(', ')}` : ''}${numbersInWords(run, origin, at)}` : `real: looking only${before ? `, as it was ${saidIn(before)}. A place for trying by now? --is trial --says "…"` : said.is ? '' : isHere(origin) ? ', because another address of this run is real. A place for trying? --is trial' : ''}`}${at.reads ? `; only reads: ${at.reads.join(', ')}` : ''}`;
}

function numbersInWords(run, origin, { ours = [] }) {
  const taken = takenOf(run, origin);
  return [ours.length ? `; its own: ${ours.join(', ')}` : '', taken.length ? `; seen on somebody who is there, and closed: ${taken.join(', ')}` : '',
    ours.length ? '' : `; a phone, a mail or a plate goes into a record only after it was looked for in the product and not found. These are nobody's: audit.mjs place ${origin} --ours "${madeUp(run, origin).join(', ')}" --says "where they were looked for". Where the product writes or calls by itself, the person's own phone and mail instead`].join('');
}

export function placesInWords(run) {
  const addresses = [...new Set([...addressesOf(run), ...realInHomeOf(run)])];
  if (!addresses.length) return 'no address is known in this run yet';
  const { went, held, names } = sentOf(run);
  // the names are what --may is written with
  const named = (go) => { const rows = names.filter((r) => r.go === go); return [...rows.slice(0, 15).map((r) => `  ${r.what} ${r.n} (${r.kind})`), ...(rows.length > 15 ? [`  and ${rows.length - 15} more names`] : [])]; };
  const counted = (kinds) => Object.entries(kinds).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([kind, n]) => `${kind} ${n}`).join(', ') || 'nothing';
  return [...addresses.map((origin) => `${origin}: ${placeInWords(run, origin)}`), `went out: ${counted(went)}`, ...named(true), `held: ${counted(held)}`, ...named(false)].join('\n');
}

const nameOf = (run) => path.basename(run);

/** One line is added for each thing: the hands write into the same file, and nothing in it is written over. */
const note = (run, row) => appendFileSync(madeFile(run), `${JSON.stringify({ ...row, at: new Date().toISOString() })}\n`);

export function addMade(run, what) {
  const said = what.trim().replace(/\s+/g, ' ');
  if (!said) throw new Problem('made add: say what came into being');
  note(run, { made: said, path: null, id: null, by: 'lead' });
  return `${madeOf(run).at(-1).n} written: ${said}`;
}

export function settleMade(run, numbers, how, why) {
  const says = why.trim().replace(/\s+/g, ' '), list = [...new Set(numbers.split(',').map((n) => n.trim().toUpperCase()).filter(Boolean))];
  if (!says) throw new Problem(`made ${how}: the reason is empty`);
  if (!list.length) throw new Problem(`made ${how}: which one, M1`);
  return alone(path.dirname(path.dirname(run)), () => {
    const rows = madeOf(run);
    for (const n of list) {
      const row = rows.find((r) => r.n === n);
      if (!row) throw new Problem(`${n}: no such record was made in this run. audit.mjs made list ${nameOf(run)}`);
      if (row.gone || row.stays) throw new Problem(`${n} is settled already: ${row.gone ? 'gone' : 'stays'}: ${row.gone ?? row.stays}`);
    }
    for (const n of list) note(run, { settles: n, how, says });
    return `${list.join(', ')}: ${how}`;
  });
}

/* Why a record has no number. One whose act went out stands here from that moment on, whatever came back */
const noNumber = (r) => (!r.went ? 'no number' : r.status === undefined ? 'no number: no answer came, so nobody knows whether it was made'
  : r.status >= 400 ? `no number: the product answered ${r.status}, and may have made it all the same` : 'no number: the product did not say it');
const numberOf = (r) => (r.id === null || r.id === undefined ? noNumber(r) : `id ${r.id} · ${r.denied ? `NOT OURS: ${r.denied}. It was there before the check, which may have changed it: nobody touches it again, and the person is told at once, with this number` : r.seen ? 'seen with its mark' : 'not seen with its mark yet'}`);

export function madeInWords(run) {
  const rows = madeOf(run), left = waitingToGo(run);
  const line = (r) => [r.n, r.made, numberOf(r), `by ${r.by}`, r.erased ? `erased by the hands (${r.erased})` : r.leaving ? 'an erasing went out, and the product did not say that it is gone' : 'not erased by the hands',
    r.gone ? `gone: ${r.gone}` : r.stays ? `stays: ${r.stays}` : 'waits'].join(' · ');
  /* what stands in a record of the check goes with it, but for what turned out to be somebody else's, or was never seen */
  const inside = insideOf(run).map((r) => [`in ${r.in.join(', ')}: ${r.act}`, numberOf(r), `by ${r.by}`, ...(r.id ? [] : [`look whether it went with ${r.in[0]}`])].join(' · '));
  const refused = new Map();
  for (const { act, status } of refusedOf(run)) refused.set(`${act} (${status})`, (refused.get(`${act} (${status})`) ?? 0) + 1);
  return [...(rows.length ? rows.map(line) : ['nothing was made in a real place in this run']), ...inside, ...[...refused].map(([what, times]) => `the product did not take: ${what}${times > 1 ? `, ${times} times` : ''}`),
    ...(left.length ? [`${left.length} wait. After you have seen it: audit.mjs made gone ${left[0].n} "how it was seen" --run ${nameOf(run)}. One that stays: made stays ${left[0].n} "why, and where it stands"`] : [])].join('\n');
}

/** Of every run of this home: how many records still wait in the real place. */
export const unremoved = (home) => runsOf(home).map((r) => ({ run: r.run, n: waitingToGo(r.folder).length })).filter((r) => r.n);

export const listCommand = (run) => `audit.mjs made list ${run}`;

/** What "start" begins with, a line for each such run. "status" says the same in the person's language. */
export const warning = (rows) => rows.map(({ run, n }) => `WARNING: ${n === 1 ? '1 record that the check made in a real place waits' : `${n} records that the check made in a real place wait`} to be removed (run ${run}). See them: ${listCommand(run)}\n`).join('');

/** What became of the records, out of made.jsonl, which stays with the run. */
function recordsMade(run) {
  const made = madeOf(run);
  return {
    made: made.length, gone: made.filter((r) => r.gone).length,
    stays: made.filter((r) => r.stays).map((r) => ({ what: [r.made, r.id].filter(Boolean).join(' '), why: r.stays })),
  };
}

/**
 * What audit.json says of the real places of a run, or null when it was on none. Presses that were held, without what only counts visitors, and without what went out later by the very same name: that was done after all.
 * "tidy" takes the records of the people: what was counted out of them is then taken from `kept`, as it was written before.
 */
export function placeOf(run, kept) {
  const own = spacesOf(run), spaces = own.length ? { spaces: own } : {};
  if (kept && !recordsOf(run).length) return { ...kept, ...recordsMade(run), ...spaces };
  const real = realOf(run);
  if (!real.length) return null;
  const { names } = sentOf(run), went = new Set(names.filter((x) => x.go).map((x) => x.what)), held = names.filter((x) => !x.go && !went.has(x.what)), count = (rows) => rows.reduce((all, x) => all + x.n, 0), of = (...kinds) => count(held.filter((x) => kinds.includes(x.kind)));
  // what cannot be read is held as what would be kept, and so is every kind that has no word here; who somebody is, as what would be sent
  const named = { pay: of('pay'), send: of('send', 'contact', 'tells'), erase: of('erase', 'unsure') }, all = count(held);
  const apart = apartIn(run);
  return {
    real, held: { pay: named.pay, send: named.send, write: all - named.pay - named.send - named.erase, erase: named.erase },
    ...recordsMade(run), ...spaces,
    // whoever signed in to a business of the check alone saw nobody who exists
    ...(signedInReal(run) && !real.every((origin) => apart.includes(origin)) ? { signedIn: true } : {}),
  };
}
