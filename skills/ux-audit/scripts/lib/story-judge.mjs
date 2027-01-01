// What the account of a story concludes by itself, and nothing here knows the product. Five things, each out of answers that somebody gave by looking, all after the same act:
//   nobody  open, and no list of anybody shows it                     closed  the record says that it is over, and what is open stands on no list
//   waits   settled, and a place still says that it waits             amount  it stands there with another amount, or a total is not what its rows make
//   untold  somebody should know, and none of their places says it
// Where an answer is missing nothing is concluded, and what was not looked at is told. An answer that is neither yes nor no is a note of its own (`other`).
import { askedNow, cents, has, sameName, shouldKnow, stateOf } from './story.mjs';

const is = (q, ...what) => what.includes(q.said?.is);
const at = (q) => (q.at ? `${q.at}, as ${q.as}` : q.as ? `as ${q.as}` : 'anywhere');
const quote = (text) => (text ? `"${text}"` : '');
const joined = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);
/** "/orders and /payments, as office; /my, as customer" */
export const placesIn = (qs) => { const by = new Map(); for (const q of qs) if (q.at) by.set(q.as, [...(by.get(q.as) ?? []), q.at]); return [...by].map(([as, list]) => `${joined([...new Set(list)])}, as ${as}`).join('; '); };
export const lineInWords = (l) => `${quote(l.what || l.name)}${l.amount === undefined ? '' : `, ${l.amount}`}${l.who ? ` (${l.who}${l.to ? ` to ${l.to}` : ''})` : ''}`;

/** An amount that stands there is right when it is this line's, or the total of what the same one has to give the same other. */
function otherAmount(q, line, open) {
  const shown = q.said?.amount;
  if (typeof shown !== 'number' || line?.amount === undefined || !is(q, 'yes', 'other')) return false;
  const total = open.filter((l) => l.amount !== undefined && sameName(l.who, line.who) && sameName(l.to, line.to)).reduce((sum, l) => sum + l.amount, 0);
  return ![line.amount, cents(total)].includes(cents(Math.abs(shown)));
}

/** The conclusions out of the answers that were given after one act, and what of it was right: {notes, right: Set of keys}. */
function after(state, act, qs, lines) {
  const notes = [], right = new Set(), open = [...lines.values()].filter((l) => l.open);
  const put = (key, q, kind, says) => notes.push({ key, n: q.n, kind, says, shot: q.said?.shot });
  const over = qs.filter((q) => q.ask === 'over'), ended = over.find((q) => is(q, 'yes'));
  for (const line of open) {
    const own = qs.filter((q) => ['open', 'where', 'list'].includes(q.ask) && q.lines.includes(line.name)), pages = own.filter((q) => q.ask === 'open');
    if (!own.length) continue;
    const lists = own.filter((q) => !q.own), inside = own.filter((q) => q.own), what = lineInWords(line), looked = placesIn(pages) || 'nowhere: there is no such place';
    const unseen = lists.length > 0 && lists.every((q) => is(q, 'no')), seenInside = inside.some((q) => is(q, 'yes')), clear = inside.every((q) => is(q, 'yes', 'no'));
    let none = false;
    if (unseen && clear && ended) {
      none = !seenInside;
      put(`list|${line.name}`, lists[0], 'closed', `the record says that it is over (${quote(ended.said.words)}, ${at(ended)}), and this is still open: ${what}. ${seenInside ? 'It stands only on its own page, which nobody has a reason to open any more, and on no list' : 'Nothing shows it'}. Looked at: ${looked}`);
    } else if (unseen && clear && !seenInside) {
      none = true;
      put(`list|${line.name}`, lists[0], 'nobody', `this is open, and stands on nobody's list: ${what}. Looked at: ${looked}`);
    } else if (own.every((q) => q.said)) right.add(`list|${line.name}`);
    for (const role of shouldKnow(line)) {
      const theirs = own.filter((q) => q.ask !== 'list' && sameName(q.as, role)), key = `knows|${line.name}|${role}`;
      if (!none && theirs.length && theirs.every((q) => is(q, 'no'))) put(key, theirs[0], 'untold', `${role} should know of this, and nothing says it to them: ${what}. Looked at: ${placesIn(theirs) || 'there is no place where they would see it'}`);
      else if (theirs.some((q) => is(q, 'yes'))) right.add(key);
    }
    for (const q of pages) {
      const key = `amount|${q.at}|${q.as}|${line.name}`;
      if (otherAmount(q, line, open)) put(key, q, 'amount', `${at(q)}: it says ${quote(q.said.words) || q.said.amount}, which is ${q.said.amount}, and by the account it is ${line.amount}${(line.was ?? []).includes(q.said.amount) ? ': as it was before it changed' : ''}: ${what}`);
      else if (q.said) right.add(key);
    }
  }
  for (const q of qs) {
    if (q.ask === 'waits') {
      const key = `waits|${q.at}|${q.as}`, of = q.lines.map((name) => lines.get(name)).filter(Boolean);
      if (is(q, 'yes')) put(key, q, 'waits', `${at(q)}: it still says ${quote(q.said.words)}, and this is settled: ${of.map((l) => `${lineInWords(l)}, since day ${state.acts[l.settled]?.day ?? '?'}`).join('; ')}`);
      else if (is(q, 'no')) right.add(key);
    }
    if (q.ask === 'sum' && typeof q.said?.amount === 'number' && typeof q.said?.rows === 'number') {
      const key = `sum|${q.at}|${q.as}|${q.sum}`;
      if (cents(q.said.amount) !== cents(q.said.rows)) put(key, q, 'amount', `${at(q)}: the total "${q.sum}" says ${q.said.amount}, and its rows make ${q.said.rows}`); else right.add(key);
    }
    if (is(q, 'other') && !notes.some((x) => x.n === q.n)) put(`other|${q.n}`, q, 'other', `${at(q)}: asked ${questionOf(q, lines, state)}. What stands there: ${quote(q.said.words)}`);
  }
  for (const a of state.acts) for (const role of a.knows) {
    const theirs = qs.filter((q) => ['heard', 'where'].includes(q.ask) && q.act === a.n && sameName(q.as, role)), key = `heard|${a.n}|${role}`;
    if (theirs.length && theirs.every((q) => is(q, 'no'))) put(key, theirs[0], 'untold', `${role} should hear that this happened, and nothing says it to them: ${quote(a.did)}, day ${a.day}. Looked at: ${placesIn(theirs) || 'there is no place where they would see it'}`);
    else if (theirs.some((q) => is(q, 'yes'))) right.add(key);
  }
  return { notes, right };
}

/** A question in few words, as it is told afterwards. */
export function questionOf(q, lines, state) {
  const of = (q.lines ?? []).map((name) => lines.get(name)).filter(Boolean).map(lineInWords).join('; '), did = quote(state.acts[q.act]?.did);
  return { open: `whether it is seen here that this is open: ${of}`, waits: `whether anything still says that this waits: ${of}`, heard: `whether it is told that ${did} happened`, over: 'whether the record says that it is over',
    sum: `what the total "${q.sum}" says and what its rows make`, where: `where ${q.as} would see ${q.act === undefined ? of : did}`, list: `on which list this would stand: ${of}` }[q.ask] ?? q.ask;
}

/**
 * The whole of what the account says:
 * {id, record, turn, says, by, notes: [{n, kind, says, day, shot}], missed: [{n?, ask, at?, as?, day}], now: the questions of today, days: [{day, did, by, notes, looked}], open: [lines], answered}
 */
export function judge(story) {
  const state = stateOf(story), last = state.acts.length - 1, now = askedNow(state), notes = new Map(), missed = [], perAct = [];
  let answered = 0;
  state.acts.forEach((act) => {
    const { lines } = act, qs = act.n === last ? now : state.asked.filter((q) => q.after === act.n), { notes: made, right } = after(state, act, qs, lines);
    const heard = (q) => ['heard'].includes(q.ask) && qs.some((x) => x.ask === 'heard' && x.act === q.act && sameName(x.as, q.as) && is(x, 'yes'));
    missed.push(...qs.filter((q) => !q.said && !heard(q)).map((q) => ({ ...q, day: act.day, asked: questionOf(q, lines, state) })));
    answered += qs.filter((q) => q.said).length;
    for (const { key, ...note } of made) {
      const first = notes.get(key);
      if (first) Object.assign(first, { still: act.day, right: undefined, in: [...first.in, act.n] }); else notes.set(key, { ...note, day: act.day, did: act.did, in: [act.n] });
    }
    for (const key of right) { const first = notes.get(key); if (first && !first.in.includes(act.n) && !first.right) Object.assign(first, { right: act.day }); }
    perAct.push({ act, looked: qs.some((q) => q.said) });
  });
  if (!answered && !missed.length && state.by !== 'walk') missed.push({ ask: 'nothing', day: state.day, asked: 'anything: nothing is owed in it, or no place was named' });
  const told = [...notes.values()].sort((a, b) => a.n - b.n).map(({ in: seen, still, right, did, ...note }) => ({ ...note, acts: seen,
    says: `${note.says}. Seen on day ${note.day}${did ? `, after ${quote(did)}` : ''}.${still && still !== note.day ? ` Still so on day ${still}.` : ''}${right ? ` On day ${right} it was right.` : ''}` }));
  const days = [];
  for (const { act, looked } of perAct) {
    let day = days.find((d) => d.day === act.day);
    if (!day) days.push(day = { day: act.day, did: [], notes: [], looked: false, quiet: true });
    if (act.did) day.did.push(act.did);
    day.looked ||= looked;
    day.quiet &&= act.quiet;
    day.notes.push(...told.filter((x) => x.acts.includes(act.n) && !day.notes.includes(x.n)).map((x) => x.n));
  }
  return { id: state.id, record: state.record, turn: state.turn, says: state.says, by: state.by, notes: told, missed, now: now.filter((q) => q.n), days, open: [...state.lines.values()].filter((l) => l.open), answered, state };
}
