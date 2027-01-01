// A business of the check inside a living system: what the lead says of it, what the hands write down, and what of it still waits. docs/OWN-BUSINESS.md
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { Problem, readJson, writeJson } from './base.mjs';
import { alone } from './lock.mjs';
import { keptAt, keptOf, writeKept } from './kept.mjs';
import { closedForGood, judge } from './person/real.mjs';
import { endOfSpace, isHere, madeFile, placesOf, recordsOf, spaceAt } from './real.mjs';
import { runsOf } from './runs.mjs';
import { failedInWords, reasonOf } from './space-words.mjs';
import { realBefore } from './word.mjs';

export const originOf = (address) => {
  let url;
  try { url = new URL(address); } catch { url = null; }
  if (!['http:', 'https:'].includes(url?.protocol)) throw new Problem(`${address}: an address that begins with http:// or https://`);
  return url.origin;
};
const isText = (v) => typeof v === 'string' && v.trim() !== '', neat = (v) => v.trim().replace(/\s+/g, ' ');
const said = (options, name, of) => { if (!isText(options[name])) throw new Problem(`--${name} is missing: ${of}`); return neat(options[name]); };
const CLOSED = { pay: 'pays', send: 'sends something to somebody', erase: 'erases', everything: 'is one address for everything that the product does' };

/** The words of --by and of `space allow`: a method and a path, where * is one whole part of it, or the name of one operation. */
function entriesOf(text, option, methods) {
  const entries = String(text ?? '').split(',').map((e) => e.trim()).filter(Boolean);
  if (!entries.length) throw new Problem(`${option} is empty: "POST /api/signup", or the name of one operation, "signUp"`);
  /* "PAGE Leads, invite": a bare word is the name of an operation, and would open it */
  if (methods.includes('PAGE') && entries.some((e) => /^PAGE( |$)/.test(e)) && !entries.every((e) => /^PAGE( |$)/.test(e))) throw new Problem(`${option}: names of pages stand alone, each with PAGE before it, "PAGE My lessons, PAGE My hours". Whatever else is opened is said apart`);
  for (const entry of entries) {
    const [method, at] = entry.split(' ');
    if (method === 'SCREEN' && methods.includes(method)) {
      if (!/^SCREEN \/[^\s*?#]+$/.test(entry)) throw new Problem(`${option} ${entry}: a screen is said by its exact address, "SCREEN /counter", with no * and nothing after it`);
      continue;
    }
    if (method === 'PAGE' && methods.includes(method)) {
      if (!/^PAGE [^*;]*\p{L}{2}[^*;]*$/u.test(entry) || entry.length > 65) throw new Problem(`${option} ${entry}: the name of a page is said word for word as it stands in the menu, "PAGE My lessons", with no * and a comma between two`);
      continue;
    }
    const asked = entry.split(' ').length === 2 && methods.includes(method) && /^\/\S*$/.test(at) && at.split('/').every((p) => p === '*' || !p.includes('*'));
    if (!asked && (!/^[A-Za-z_]\w*$/.test(entry) || /^(get|post|put|patch|delete|head)$/i.test(entry))) throw new Problem(`${option} ${entry}: "POST /api/signup" (${methods.join(', ')}; * stands for one part of the path), or the name of one operation, "signUp"`);
    if (closedForGood(entry) === 'everything') throw new Problem(`${option} ${entry}: this ${CLOSED.everything}. Name the operation`);
  }
  return entries;
}

/** One change of run.json, alone. `act` gets what was said of the address and the business that is there now, or null. */
function change(run, origin, act) {
  const file = path.join(run, 'run.json');
  return alone(path.dirname(path.dirname(run)), () => {
    const about = readJson(file, {}), was = about.places?.[origin] ?? {}, space = was.space && !endOfSpace(was.space) ? was.space : null;
    const { space: next, says } = act(space, was);
    writeJson(file, { ...about, places: { ...about.places, [origin]: { ...was, is: was.is ?? 'real', space: next } } });
    return says;
  });
}
/** Whoever has the system knows the business by its name, and removes it */
function nameOf(options) {
  const name = said(options, 'name', 'what the business is called');
  if ((name.match(/\p{L}/gu) ?? []).length < 4 || !/\d/.test(name)) throw new Problem(`--name "${name}": 4 letters and a number at least, so that it is not taken for the business of somebody`);
  return name;
}
export const notForTrying = (was, origin, run) => { if (was.is === 'trial' || (!was.is && isHere(origin) && !realBefore(run, origin))) throw new Problem(`${origin} is a place for trying: everything is open there, and no business apart is needed. A place of this computer that real people use: audit.mjs place ${origin} --is real`); };
/** The business of this run at an address; `was` is what the run says of the place, for one that is at its end. */
export const there = (space, origin, was) => { if (!space && was?.space?.kept) throw new Problem(`${origin}: "${was.space.name}" stays open there, for the round after each update. To close it, or to work in it, take it back first: audit.mjs space back ${origin} --name "${was.space.name}"`); if (!space) throw new Problem(`${origin}: no business of the check is said there in this run. First: audit.mjs space open ${origin} --name "…" --by "POST /api/signup" --says "…"`); return space; };

/* In a market, in tenders, in a network of suppliers, whoever stands rightly in the business of the check orders from a real one by two presses, and the hold cannot tell that from the work inside */
const apartOf = ({ apart }, command, origin, name) => {
  if (isText(apart)) return neat(apart);
  throw new Problem(`${command}: say also --apart "…", the file and the line, or who said it: no business in this product can order, book, bid or write to another. The hold does not tell such an order from the work inside, and it would reach real people. One can, or nobody knows: only look there, and play the work in a copy. Write it down: audit.mjs space failed ${origin} --name "${name}" --at other --says "businesses order from each other there"`);
};
/** What was not said yet of a business that an older version opened or kept: [the option, what it says]. */
export const notSaid = ({ apart, given }) => [
  ...(isText(apart) ? [] : [['--apart', 'no business there can order, book, bid or write to another (the file and the line, or who said it)']]),
  ...(!given || isText(given.alone) ? [] : [['--alone', 'the people of it belong to it and to no other one there (who said it, or where it was seen)']]),
];

export function openSpace(run, address, options) {
  const origin = originOf(address);
  const name = nameOf(options), says = said(options, 'says', 'the yes of the person, and where it stands');
  const by = entriesOf(said(options, 'by', 'the act that opens it, as the hands saw it held: "POST /api/signup"'), '--by', ['POST', 'PUT', 'PATCH']);
  for (const entry of by) { const closed = closedForGood(entry); if (['pay', 'erase'].includes(closed)) throw new Problem(`--by ${entry}: this ${CLOSED[closed]}, and opens no business`); }
  const apart = apartOf(options, 'space open', origin, name);
  const also = options.also === undefined ? null : String(options.also).split(',').map((a) => originOf(a.trim()));
  return change(run, origin, (space, was) => {
    notForTrying(was, origin, run);
    if (space?.given) throw new Problem(`${origin}: "${space.name}" was given to the check there, and there is one at a time. When it was given back: audit.mjs space returned ${origin} "who was asked to close it"`);
    if (keptAt(path.dirname(path.dirname(run)), origin, name)) throw new Problem(`${origin}: "${name}" stays open there from an earlier check. Give the new one another name, or take that one back: audit.mjs space back ${origin} --name "${name}"`);
    if (space?.opened) throw new Problem(`${origin}: "${space.name}" is open already, and there is one at a time. When it was closed: audit.mjs space gone ${origin} "how it was seen"`);
    return { space: { name, by: by.join(', '), says, apart, ...(also ? { also } : {}) }, says: `${origin}: "${name}", not open yet. The act that opens it goes once, with this name in it: ${by.join(', ')}. Until the product shows that name to whoever is signed in, everybody looks only` };
  });
}

/** The people of a business that was given, a line for each: name, role, phone or mail. What stands in a line that is refused is not printed: somebody may have written a password there. */
function peopleOf(file) {
  if (!existsSync(file)) throw new Problem(`--people ${file}: there is no such file`);
  const rows = readFileSync(file, 'utf8').split(/\r?\n/).map((line, i) => ({ n: i + 1, cells: line.split(/\t|,|;|\|/).map((c) => c.trim()) })).filter(({ cells }) => cells.some(Boolean));
  if (!rows.length) throw new Problem(`--people ${file}: nobody stands in it. A line for each person: name, role, phone or mail`);
  return rows.map(({ n, cells: [name, role, contact = '', ...more] }) => {
    if (more.some(Boolean)) throw new Problem(`--people, line ${n}: a name, a role, and one phone or mail. No password and no code: they are typed in the window, or read by a command that the project names`);
    const mail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact), phone = /^[+\d][\d ()./-]*$/.test(contact) && contact.replace(/\D/g, '').length >= 7;
    if (!name || !role || (!mail && !phone)) throw new Problem(`--people, line ${n}: a name, a role, and a phone or a mail`);
    return { name, role, ...(mail ? { mail: contact } : { phone: contact }) };
  });
}

/** A business that somebody else made for the check. Nobody opens it, closes it or erases it, and one signs in only as one of its people. */
export function giveSpace(run, address, options) {
  const origin = originOf(address), name = nameOf(options), people = peopleOf(path.resolve(said(options, 'people', 'a file with a line for each person: name, role, phone or mail')));
  const says = said(options, 'says', 'who gave it, until when, how a code is got, who closes it');
  /* whoever belongs to a real business as well may be moved there by a link, a tab or a second browser, without a word on the screen, and what they save would stand in it */
  if (!isText(options.alone)) throw new Problem(`space given: say also --alone "…", who said it or where you saw it: each of these people belongs to "${name}" and to no other business in this product. Whoever belongs to a real one too can be moved there by one link, and what they save would stand in it. Somebody does, or nobody knows: ask whoever gave the business for people who belong to it alone`);
  const apart = apartOf(options, 'space given', origin, name);
  const more = Object.fromEntries(['until', 'closes'].filter((k) => isText(options[k])).map((k) => [k, neat(options[k])]));
  return change(run, origin, (space, was) => {
    notForTrying(was, origin, run);
    if (space?.opened) throw new Problem(`${origin}: "${space.name}" is there already, and there is one at a time. Its end first: audit.mjs space ${space.given ? 'returned' : 'gone'} ${origin} "…"`);
    return { space: { name, says, apart, given: { people, alone: neat(options.alone), ...more } }, says: `${origin}: "${name}", given to the check, ${people.length} people. One signs in only as one of them, each once: save the state and use it again. Nothing is written until the product shows that name to whoever is signed in` };
  });
}

/** What the hold says of an entry of `space allow` once it is opened, with one body. */
export function heldIn(entry, body, { name, given, unwatched }) {
  const [method, at] = entry.includes(' ') ? entry.split(' ') : ['POST', '/graphql'], sent = entry.includes(' ') ? body : { query: `mutation { ${entry} }`, variables: body };
  return judge({ method, url: `https://app.example${at.replaceAll('*', '1')}`, type: 'application/json', body: JSON.stringify(sent) }, { level: 'space', space: { in: true, name, own: [], shown: { 1: [''] }, allow: [entry], ...(given ? { given: {} } : {}), ...(unwatched ? { unwatched } : {}) } });
}

/** What was held and is opened, for as long as the business is open. What really pays, and what is of the whole system, is never opened; our own plan may be ended. */
export function allowInSpace(run, address, what, options) {
  const origin = originOf(address), entries = entriesOf(what, 'space allow', ['POST', 'PUT', 'PATCH', 'DELETE', 'GET', 'SCREEN', 'PAGE']).map((e) => (e.startsWith('PAGE ') ? neat(e) : e));
  return change(run, origin, (space, was) => {
    const { name } = there(space, origin, was), says = said(options, 'says', 'for a paper of payment the file and the line that show that it stays in the system; for a message the yes of whoever runs the check');
    for (const entry of entries) {
      if (entry.startsWith('SCREEN ')) continue;
      if (entry.startsWith('PAGE ')) { if (entry.toLowerCase().includes(name.toLowerCase()) || name.toLowerCase().includes(entry.slice(5).toLowerCase())) throw new Problem(`space allow ${entry}: that is the name of the business of the check. The name of a page is said word for word as it stands in the menu, and never the name of a business`); continue; }
      const heldBy = (body) => { const { kind } = heldIn(entry, body, space); return ['pay', 'system', 'given'].includes(kind) ? kind : null; };
      const kind = heldBy({}) && heldBy({ plan: 'none' });
      if (kind) throw new Problem(`space allow ${entry}: this ${kind === 'pay' ? CLOSED.pay : kind === 'given' ? 'ends a business that was given to the check, and only whoever gave it does that' : 'is of the whole system and not of one business'}, and stays closed`);
    }
    const allow = [...(space.allow ?? []).filter((a) => !entries.includes(a.what)), ...entries.map((e) => ({ what: e, says }))];
    return { space: { ...space, allow }, says: `${origin}: opened in "${name}": ${allow.map((a) => a.what).join(', ')}` };
  });
}

/** The end of it. `returned`: one that was given, and whoever gave it was asked to close it. `gone`: closed, and seen to be closed. `stays`: nobody can close it from outside, and it is told who can. */
export function endSpace(run, address, how, text) {
  const origin = originOf(address), says = neat(text ?? '');
  return change(run, origin, (space, was) => {
    there(space, origin, was);
    if (!says) throw new Problem(`space ${how}: the words are empty`);
    if (!!space.given !== (how === 'returned')) throw new Problem(`${origin}: "${space.name}" ${space.given ? `was given to the check, and is not closed by it: audit.mjs space returned ${origin} "who was asked to close it, and what they answered"` : 'was opened by the check: audit.mjs space gone, or space stays'}`);
    if (space.given && !space.opened) throw new Problem(`${origin}: nobody of the check got into "${space.name}". What came in the way: audit.mjs space failed ${origin} --at "code by phone" --says "…"`);
    if (!space.opened) throw new Problem(`${origin}: "${space.name}" was not opened, as far as the check saw. What came in the way: audit.mjs space failed ${origin} --at "code by phone" --says "…"`);
    return { space: { ...space, [how]: how === 'returned' ? { at: new Date().toISOString(), says } : says }, says: `${origin}: "${space.name}" ${{ gone: 'is gone', returned: 'was given back' }[how] ?? 'stays there, and the report says so'}: ${says}. From now on this address is only looked at` };
  });
}

export function failSpace(run, address, options, language) {
  const origin = originOf(address);
  return change(run, origin, (space, was) => {
    // where one cannot sign up and nothing was prepared there was no act to say before it: the name alone
    if (!space && isText(options.name)) { notForTrying(was, origin, run); space = { name: nameOf(options) }; }
    if (!space) throw new Problem(`${origin}: no business of the check is said there in this run. Where one cannot even be tried: --name "…", as it would have been called`);
    const at = reasonOf(said(options, 'at', 'where it stopped')), says = said(options, 'says', 'what was seen there');
    if (space.opened) throw new Problem(`${origin}: "${space.name}" is open since ${space.opened}. At its end: ${space.given ? 'space returned' : 'space gone, or space stays'}`);
    const failed = { at, says };
    return { space: { ...space, ...(space.says ? {} : { says }), failed }, says: failedInWords({ ...failed, name: space.name, ...(space.given ? { given: true } : {}) }, language).join('\n') };
  });
}

/** After one business was seen in another: the lead looked at it, and writing goes on. What was locked stays locked, and something else of the kind stops it again. Where a round saw it no run has the business: it stands with the one that stays open. */
export function lookedAt(run, address, options, home = path.dirname(path.dirname(run))) {
  const origin = originOf(address), file = run && path.join(run, 'run.json');
  return alone(home, () => {
    const about = run ? readJson(file, {}) : {}, space = about.places?.[origin]?.space, open = (run ? leaksOf(run) : []).filter((l) => l.space === origin && !l.looked), waits = keptOf(home).filter((k) => k.address === origin && k.leaks?.some((l) => !l.looked));
    if (!open.length && waits.length) {
      const says = said(options, 'says', 'what was seen, and the file and the line that forget to ask whose it is');
      for (const k of waits) writeKept(home, { ...k, leaks: k.leaks.map((l) => (l.looked ? l : { ...l, looked: says })) });
      return `${origin}: looked at, and the next round is played again in ${waits.map((k) => `"${k.name}"`).join(', ')}. What belongs to another business stays closed. It is a finding of the first weight: write it down`;
    }
    if (!space && !keptOf(home).some((k) => k.address === origin)) there(null, origin);
    if (!open.length) throw new Problem(`${origin}: nobody saw one business in another there, or it was looked at already`);
    const says = said(options, 'says', 'what was seen, and the file and the line that forget to ask whose it is');
    note(run, { space: origin, looked: [...new Set(open.map((l) => l.leak))], says });
    writeJson(file, { ...about, places: { ...about.places, [origin]: { ...about.places[origin], space: { ...space, looked: says } } } });
    return `${origin}: looked at, and work in "${space.name}" goes on. What belongs to another business stays closed. It is a finding of the first weight: write it down`;
  });
}

const note = (run, row) => appendFileSync(madeFile(run), `${JSON.stringify({ ...row, at: new Date().toISOString() })}\n`);
const rowsOf = (file) => (existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean).flatMap((line) => { try { return [JSON.parse(line)]; } catch { return []; } }) : []);

/** Each kind in which one business was seen in another, once, with whether the lead looked at it. */
export function leaksOf(run) {
  const rows = rowsOf(madeFile(run)).filter((r) => r.space), out = [];
  for (const r of rows) if (r.leak && !out.some((l) => l.space === r.space && l.leak === r.leak)) out.push({ ...r }); else if (r.looked) for (const l of out) if (l.space === r.space && r.looked.includes(l.leak)) l.looked = r.says;
  return out;
}

/* WHAT THE HANDS WRITE */

/** What everybody of the check knows of its business, a file for each person: [home, what, value, kind, why] in each line. */
export const insideFile = (run, member) => path.join(run, 'people', member, 'inside.jsonl');
export const membersOf = (run) => { const folder = path.join(run, 'people'); return existsSync(folder) ? readdirSync(folder) : []; };
export const insideOfRun = (run) => membersOf(run).map((member) => ({ member, rows: rowsOf(insideFile(run, member)).filter(Array.isArray) })).filter((m) => m.rows.length);
export const isOpening = (run, home) => { const space = placesOf(run)[home]?.space; return !!space && !space.opened && !space.given && !endOfSpace(space); };
export const markOf = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');

/** What one act taught: the business is open, by what number it is called, and what of another one was seen in it. */
export function keepSpace(run, member, rows, spaces) {
  for (const { home, of, why, id, what } of spaces.filter((s) => s.kind === 'leak')) note(run, { space: home, leak: `${of} ${why}`, id, what, by: member });
  for (const home of new Set(rows.map(([h]) => h))) {
    // whoever is in proves that it is open, also when the answer to the act that opened it was lost
    const of = (which) => rows.filter(([h, what]) => h === home && what === which).map(([, , v]) => v), own = of('own'), [cameIn] = of('in'), at = of('opened')[0] ?? (cameIn && new Date(Number(cameIn)).toISOString());
    if (!own.length && !at) continue;
    const file = path.join(run, 'run.json');
    alone(path.dirname(path.dirname(run)), () => {
      const about = readJson(file, {}), space = about.places?.[home]?.space;
      if (!space) return;
      const next = { ...space, ...(at && !space.opened ? { opened: at } : {}) };
      const number = own.find((v) => /\d/.test(v)), names = [...new Set([...(space.names ?? []), ...own.filter((v) => /^[a-z][a-z\d-]*$/i.test(v))])];
      if (number && !next.number) next.number = number;
      if (names.length) next.names = names;
      writeJson(file, { ...about, places: { ...about.places, [home]: { ...about.places[home], space: next } } });
    });
  }
}

/* WHAT IS SAID OF IT */

const spacesIn = (run) => Object.entries(placesOf(run)).filter(([, p]) => p.space).map(([origin, { space }]) => ({ origin, space, end: endOfSpace(space) }));

/** What has to be said before a report is made, a line each. */
export function waitsOfSpaces(run) {
  const out = spacesIn(run).filter(({ end }) => !end).map(({ origin, space }) => (space.given ? `the business of the check "${space.name}" at ${origin} was given to it${space.opened ? `. Ask whoever gave it to switch it off, then: audit.mjs space returned ${origin} "who was asked, and what they answered". When the person wants a round there after each update: audit.mjs space keep ${origin} --says "…"` : `, and nobody got in. What came in the way: audit.mjs space failed ${origin} --at "code by phone" --says "what was seen"`}` : space.opened
    ? `the business of the check "${space.name}" at ${origin} is still open. Close it and see that it is closed, then: audit.mjs space gone ${origin} "how it was seen". When nobody can close it from outside: audit.mjs space stays ${origin} "what stays, and who can take it away". When the person wants a round there after each update: audit.mjs space keep ${origin} --says "…"`
    : `the business of the check "${space.name}" at ${origin} was said and not opened. What came in the way: audit.mjs space failed ${origin} --at "code by phone" --says "what was seen"`));
  const left = leaksOf(run).filter((l) => !l.looked);
  if (left.length) out.push(`one business was seen in another at ${[...new Set(left.map((l) => l.space))].join(', ')} (${left.map((l) => `${l.leak.split(' ')[0]} ${l.id}, ${l.what}`).join('; ')}), and nobody said that it was looked at: audit.mjs space looked ${left[0].space} --says "…"`);
  return out;
}

export function spacesInWords(run) {
  const all = spacesIn(run);
  if (!all.length) return 'no business of the check is said in this run';
  const inside = insideOfRun(run), sent = recordsOf(run).flatMap((r) => (r.sessions ?? []).length ? Object.values(r.sent ?? {}).map((s) => ({ ...s, origins: r.sessions.flatMap((x) => x.origins ?? []) })) : []);
  return all.flatMap(({ origin, space, end }) => {
    const held = {}, isThere = (at) => at === origin || spaceAt(run, at)?.home === origin;
    for (const { go, kind, n = 1, origins } of sent) if (!go && !['counts', 'itself'].includes(kind) && origins.some(isThere)) held[kind] = (held[kind] ?? 0) + n;
    const who = inside.filter(({ rows }) => rows.filter(([home, what]) => home === origin && ['in', 'out'].includes(what)).at(-1)?.[1] === 'in').map((m) => m.member);
    const leaks = leaksOf(run).filter((l) => l.space === origin);
    return [`${origin}: "${space.name}"${space.number ? `, number ${space.number}` : ''}, ${end ? `${end}: ${space[end].says ?? space[end]}` : space.opened ? `open since ${space.opened}` : space.given ? 'given, and nobody of the check got in yet' : `not open yet; it opens by ${space.by}`}`,
      ...leaks.map((l) => `  ONE BUSINESS SEES ANOTHER: ${l.leak.split(' ')[0]} ${l.id}, seen by ${l.by} at ${l.what}${l.looked ? `; looked at: ${l.looked}` : `. Nothing is written there until: audit.mjs space looked ${origin} --says "…"`}`),
      ...(space.given ? [`  its people: ${space.given.people.map((p) => `${p.name} (${p.role})`).join(', ')}`] : []), ...(end ? [] : space.opened ? [`  in it: ${who.join(', ') || 'nobody'}`] : inside.some(({ rows }) => rows.some(([home, what]) => home === origin && what === 'used')) ? ['  the act that opens it went out, and the product did not show the name yet: something of it may be there'] : []), `  opened: ${(space.allow ?? []).map((a) => `${a.what} (${a.says})`).join(', ') || 'nothing'}`,
      `  held: ${Object.entries(held).sort((a, b) => b[1] - a[1]).map(([kind, n]) => `${kind} ${n}`).join(', ') || 'nothing'}`];
  }).join('\n');
}

/** What "start" begins with: a business of an earlier run that nobody closed. */
export const openSpaces = (home) => runsOf(home).flatMap((r) => spacesIn(r.folder).filter(({ space, end }) => space.opened && !end).map(({ origin, space }) => `WARNING: the business of the check "${space.name}" at ${origin} is still open (run ${r.run}). See it: audit.mjs space --run ${r.run}\n`)).join('');
