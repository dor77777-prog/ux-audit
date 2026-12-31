// The business of the check as the hands keep it: what one browser learnt inside it the others know, and what a person is told there. docs/OWN-BUSINESS.md
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { relative } from 'node:path';
import { insideFile, insideOfRun, isOpening, keepSpace, markOf, membersOf } from '../space.mjs';
import { withLock } from './store.mjs';

const homesOf = (places) => [...new Set(Object.values(places).filter((p) => p.level === 'space').map((p) => p.space.home))];
/* these say something of one browser, and nothing to another */
const ALONE = ['in', 'out', 'state', 'refused', 'opened'];

/** What was written by each member after `read`, how far each file goes, and nothing of whoever asks, who knows it. */
function newRows(run, read = {}, but = null) {
  const rows = [], upTo = { ...read };
  for (const member of membersOf(run)) {
    const file = insideFile(run, member), from = read[member] ?? 0;
    if (member === but || !existsSync(file) || statSync(file).size <= from) continue;
    const bytes = readFileSync(file), end = bytes.lastIndexOf(10) + 1;
    for (const line of bytes.subarray(from, end).toString('utf8').split('\n')) if (line) try { const row = JSON.parse(line); if (!ALONE.includes(row[1])) rows.push(row); } catch { /* a line that was cut */ }
    upTo[member] = end;
  }
  return { rows, upTo };
}

/* The homes of which whoever saved this state could not read everything. A state that says nothing of it, as those before 3.1.1, is taken for one that could not */
const unreadIn = (file, homes) => {
  try { const { unread } = JSON.parse(readFileSync(file, 'utf8')).uxAudit; return homes.filter((home) => unread.includes(home)); } catch { return homes; }
};

/** For a browser that opens: what is known inside until now, and whether what lets it in was saved by somebody who was in. That opens the eyes and not the hands: nothing is written before the product shows our name there. */
export function atTheDoor(who, places, stateFile) {
  const homes = homesOf(places);
  if (!homes.length) return {};
  const { rows, upTo } = newRows(who.run), mark = stateFile ? markOf(stateFile) : null, saved = mark ? insideOfRun(who.run).flatMap((m) => m.rows).filter(([, what, v]) => what === 'state' && v === mark).map(([home]) => home) : [];
  who.insideRead = upTo;
  return { inside: rows, ...(mark ? { signed: Object.fromEntries(homes.map((home) => [home, saved.includes(home) ? 'in' : 'state'])), unread: unreadIn(stateFile, homes) } : {}) };
}

/**
 * One act of one browser. What the others learnt goes with it, and what it learnt is written down before anybody else goes on. As long as the business is not open
 * one of the check acts there at a time: two who sign up at once would open two.
 */
export async function insideAct(who, places, act) {
  const homes = homesOf(places);
  if (!homes.length) return act({});
  const whole = async () => {
    const { rows, upTo } = newRows(who.run, who.insideRead, who.member), result = await act({ ...(rows.length ? { inside: rows } : {}), insideTo: who.insideTo ?? 0 });
    if (!result.dialog) who.insideRead = upTo;
    if (result.inside) {
      const { rows: fresh, upTo: heard } = result.inside, known = fresh.filter(Array.isArray);
      if (known.length) appendFileSync(insideFile(who.run, who.member), `${known.map((r) => JSON.stringify(r)).join('\n')}\n`, { mode: 0o600 });
      who.insideTo = heard;
      who.isIn = result.isIn;
      who.unread = result.unread;
      result.spaces = fresh.filter((r) => !Array.isArray(r));
      keepSpace(who.run, who.member, known, result.spaces);
      /* one that was given stands beside the businesses of real people: a browser that came in to another one does not stay there */
      if (result.spaces.some((s) => s.kind === 'other' && s.given)) who.expelled = true;
    }
    return result;
  };
  const opening = homes.filter((home) => isOpening(who.run, home));
  return opening.length ? withLock(`space-${createHash('sha1').update(`${who.run} ${opening[0]}`).digest('hex').slice(0, 12)}`, whole) : whole();
}

/**
 * What this browser could not read goes along inside the state that it saves: a number that its pages kept from there is nobody's, also in the next browser, in the next run and in a round. `ask` hears what came
 * until the state was saved; where it cannot be heard nothing is sure. What was heard, or null.
 */
export async function noteUnread(who, places, file, ask) {
  const homes = homesOf(places);
  if (!homes.length) return null;
  const result = who.dialog ? null : await ask().catch(() => null), heard = result && !result.dialog ? result : null;
  writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, 'utf8')), uxAudit: { unread: heard ? who.unread ?? homes : homes } }), { mode: 0o600 });
  return heard;
}

/** A saved state carries that whoever saved it was in: known by the file itself, so that another one does not pass for it. */
export function keepState(who, file) {
  if (who.isIn?.length) appendFileSync(insideFile(who.run, who.member), `${who.isIn.map((home) => JSON.stringify([home, 'state', markOf(file), relative(who.run, file)])).join('\n')}\n`, { mode: 0o600 });
}

export const inWords = ({ name }) => `the business of the check "${name}": looking only until the product shows that name to whoever is signed in, and then the whole work inside it`;

/* what a person is told */

/** The entry with which the lead opens one: a number in the address stands for every number, and an operation is called by its name */
const entryOf = (what) => { const [method, at, ...names] = what.split(' '); return names.length ? names.join(', ') : `${method} ${at.split('/').map((p) => (/^\d+$|^(?=.*\d)[\w-]{12,}$/.test(p) ? '*' : p)).join('/')}`; };
const NOT_OUT = 'It did not go out, and what the page says of it now is not its fault';
const opensIt = (rows, why) => `Whoever leads this check opens it: audit.mjs space allow URL "${[...new Set(rows.map((r) => entryOf(r.what)))].join(', ')}" --says "${why}"`;
const HELD = {
  outside: () => 'this browser is not in the business of the check yet, and until then it only looks. Sign in, or sign up, as your card says: the work goes on from the moment at which the product shows its name. Whoever signed in or chose it already: open the page anew, since what stood there before proves nothing',
  unproved: (_, { name }) => `this browser came in with a state that was saved before, or another business may have been chosen in it since, and the product did not show the name "${name}" after that: nothing says whose business it is now. ${NOT_OUT}. Open the page anew, or the first screen, where that name stands, and try again. Where that is not enough another one is still chosen in this browser: choose "${name}" there first`,
  again: () => `the business was opened already, and there is one at a time. Go in by signing in. ${NOT_OUT}`,
  nameless: (_, { name }) => `the business of the check is called "${name}", letter for letter: by that name whoever has the system knows it. Write that name and try again. ${NOT_OUT}`,
  another: (_, { name }) => `this belongs to another business, and real people work there. ${NOT_OUT}. Leave it, and write down what you did and what you saw: that one business reaches another is a finding. That somebody who works in both may choose between them is no finding: stay in "${name}"`,
  older: () => `this was there before the business of the check, so it belongs to somebody else. ${NOT_OUT}. Leave it, and write down where you saw it: that one business sees another is a finding`,
  whose: (rows) => `it would have written down somebody who is not one of the check's own (${[...new Set(rows.flatMap((r) => r.fields ?? []))].join(', ')}), and the product may write or call there. ${NOT_OUT}. Use the phone and the mail that your card gives. Whoever leads this check names another one with audit.mjs place URL --ours`,
  unshown: () => `nobody of the check was shown this record inside the business, so it may be somebody else's. ${NOT_OUT}. Open it once on the screen, from its list, and try again`,
  unsure: (rows) => `the product showed this record, and nothing says that it is of the business of the check: neither its name, nor a word that the check wrote. ${NOT_OUT}. Open it once on the screen, where more of it is seen, and try again. ${opensIt(rows, 'the file and the line that ask whose it is')}`,
  many: (rows) => `it would have changed many records at once, and nobody said which. ${NOT_OUT}. Do it to one record, or go on without it. ${opensIt(rows, 'the file and the line that keep it inside one business')}`,
  shared: () => `this list is of all the businesses, and a change in it would be seen by all of them. ${NOT_OUT}. Choose from it as much as you like. That one business may change it is a finding: write it down`,
  paper: (rows) => `it writes down an invoice, a receipt or a payment. ${NOT_OUT}. ${opensIt(rows, 'the file and the line that show that it stays in the system')}`,
  tells: (rows) => `it would have been sent to somebody. ${NOT_OUT}. ${opensIt(rows, 'the yes of whoever runs the check, whose own phone and mail it goes to')}`,
  pay: () => `it would have been a real payment. ${NOT_OUT}, and nobody gets further here`,
  system: () => `this is of the whole system, and not of one business. ${NOT_OUT}, and nobody gets further here. That somebody of a business gets as far as this is a finding: write it down`,
  stopped: () => `one business was seen in another, and nothing is written until whoever leads this check looked at it: audit.mjs space looked URL --says "…". ${NOT_OUT}`,
  unlisted: (_, { name }) => `into "${name}" one signs in only as somebody of the list that was given with it, and this phone or mail is not on it: it may be somebody's who really works there. ${NOT_OUT}. Take the phone or the mail of your card`,
  tries: () => `the product said that there were too many tries to sign in, and the people who really work there share that count. Nobody of the check signs in there any more in this run: go on with a state that was saved, or say that you could not get in. ${NOT_OUT}`,
  given: () => `this business was made for the check by somebody else, and only they close it or change its plan. ${NOT_OUT}, and nobody gets further here`,
  unread: () => `the check cannot read what this is. ${NOT_OUT}`,
  write: () => `the check cannot read what this open line would have done. ${NOT_OUT}`,
};
const WHY = { older: 'it was there before that business', another: 'it carries the name or the number of another one', stranger: 'it is somebody whom the check did not write there' };
/* a short menu, where the name of the only page is lit beside the name of the business */
const PAGE_THERE = (name) => `. Is the word that is marked beside "${name}" at the top only the name of a page of this product, as "My lessons" in a short menu, and no business? Whoever leads this check reads it in the code, and says every page of that menu as it stands on the screen, with what the code adds there for a reader ("My lessons (current)"): audit.mjs space allow URL "PAGE My lessons, PAGE My hours" --says "the file and the line of the menu". Never the name of a business, and not where a row of that menu leads to another one. After that come in anew: open, and sign in`;
const COME = {
  in: ({ name }) => `the product shows "${name}" as the business of whoever is signed in: the work inside it is open`,
  left: ({ name }) => `the product no longer knows who is signed in here: this browser only looks, until somebody of "${name}" signs in again`,
  two: ({ name }) => `the product shows more than one business for whoever is signed in. Until "${name}" stands there alone this browser only looks${PAGE_THERE(name)}`,
  fell: ({ name, page }) => `nothing says any more that this browser stands in "${name}": a page was opened that does not say whose it is, what goes with its requests changed, or another text stands where that name stood, as when another business is chosen. Until the product shows that name again it only looks. Open the page anew: where the name stands there, the work goes on at once, and where another one stands, choose "${name}" first${page ? `. Is ${page} a screen of "${name}" that shows no name (a till, a page to sign)? Whoever leads this check opens it: audit.mjs space allow URL "SCREEN ${page}" --says "the file and the line of that screen". After that open the first screen, where the name stands, once, and come back` : ''}`,
  tries: ({ name }) => `the product says that there were too many tries to sign in. Nobody of the check signs in to "${name}" any more in this run: go on with a state that was saved`,
  other: ({ name, given, went = [] }) => (given ? `the product shows another business for whoever signed in, and not "${name}": this browser was closed at once. ${went.length ? `Since "${name}" was last seen here this went out, and it may stand in the other one: ${went.join(', ')}. Say so at once in your answer: whoever leads this check looks there and tells the person` : 'Nothing was written there'}. Write down who you came in as` : `the product shows another business for whoever is signed in, and not "${name}": this browser only looks. Leave that one as it is`) + PAGE_THERE(name),
};

/** Coming in and going out within one act: only where it ended is told, and nothing when it ended where it began. */
const comeAndGone = (spaces) => {
  const told = spaces.filter((s) => COME[s.kind]), moves = (home) => told.filter((s) => s.home === home && ['in', 'left', 'two', 'fell'].includes(s.kind));
  return told.filter((s) => { const all = moves(s.home); return !all.includes(s) || (s === all.at(-1) && !(s.kind === 'in' && ['left', 'fell'].includes(all[0].kind))); });
};

/** What a person is told of what happened inside, or on the way there. What says that one business sees another comes first. */
export function toldInside(result) {
  const spaces = result.spaces ?? [], held = (result.sent ?? []).filter((s) => !s.go && s.space && HELD[s.kind]);
  return [...spaces.filter((s) => s.kind === 'leak').map(({ of, id, what, why, name }) => `ONE BUSINESS SEES ANOTHER: ${of} ${id} was shown inside "${name}" (${what}), and ${WHY[why] ?? why}. Nobody touches it, and nothing is written there until whoever leads this check looked at it. Write down now what you see of it on the screen, and where you stand`),
    ...comeAndGone(spaces).map((s) => COME[s.kind](s)),
    ...[...new Set(held.map((s) => s.kind))].map((kind) => { const rows = held.filter((s) => s.kind === kind); return `held by this check: ${HELD[kind](rows, { name: rows[0].space })}`; })];
}
