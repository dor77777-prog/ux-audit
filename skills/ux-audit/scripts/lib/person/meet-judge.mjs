// What came of a meeting of two on one record, for `meet`: what is surely a fault, what somebody has to look at, and what is right. Nothing here opens a browser.
//
// A round: { i, first, typed, record, f, second, itself, thens }. `f`: what the act of the first changed, as both see it on pages that were loaded anew. Each of `thens` is one act of
// the second on a page that is older than that: { then, typed, after, offered, akin, s, stored, undone, undoneB, itself, did: { answers, said, errors, naked, keeps, landed } }.
// `known`: what each form or button says and stores when nobody meets anybody.
import { shapeOf } from './controls.mjs';
import { kindIn } from './meet-plan.mjs';

/** What is known of an act when it is done alone is known of its button: a form says the same whichever field of it was changed. */
export const usualKey = (a) => `${a.page}|${a.how === 'save' || a.sends ? 'make' : a.how}|${a.form ?? a.key}${a.open ? ` < ${a.open.key}` : ''}`;
/** What a page says, without what is of this one time: numbers, and what was typed. */
export const foldSaid = (text, typed) => { let t = String(text); for (const one of [typed].flat()) if (one && String(one).length > 2) t = t.split(String(one)).join('*'); return t.replace(/\d[\d.,:/-]*/g, '#').replace(/\s+/g, ' ').trim().toLowerCase(); };

const EMPTY = new Set(`error errors an a the there occurred happened has have been something anything went wrong please try trying again later failed failure fail could not cannot can t couldn cant didn did do be completed complete processed
  save saved saving update updated request bad invalid conflict data server internal unknown unexpected oops ooops sorry unable to action operation we us our your was is it this in on at of moment problem issue internal ok
  שגיאה שגיאת אירעה התרחשה קרתה הייתה תקלה בעיה משהו השתבש אצלנו נסו נסה נסי לנסות שוב אנא בבקשה מאוחר יותר לא ניתן היה הצלחנו הצליח הצליחה לשמור נשמר נשמרה לעדכן עודכן לבצע בוצע את הפעולה פעולה הבקשה בקשה נכשלה נכשל נכשלו
  בנתונים הנתונים נתונים תקין תקינה תקינים בשרת השרת שרת פנימית ידועה צפויה אופס סליחה מצטערים עוד רגע אפשר השמירה שמירה כעת כרגע של זה אישור`.split(/\s+/));
/** Words that say only that it did not go. */
export const isVague = (text) => String(text).toLowerCase().split(/[^\p{L}]+/u).filter(Boolean).every((w) => EMPTY.has(w));

const WRITTEN = ['text', 'long', 'number', 'date', 'moment', 'time', 'link', 'mail', 'phone', 'month'];
const isWritten = (a) => !a.field || WRITTEN.includes(kindIn(a.field)), puts = (a) => ['save', 'set', 'make'].includes(a.how), nameOf = (key) => key.split('|').at(-1);
const sameForm = (a, b) => a.how === 'save' && b.how === 'save' && a.page === b.page && a.form === b.form && sameWay(a, b), sameWay = (a, b) => a.open?.key === b.open?.key;

/* how long the page took, or how large it is: it tells nobody anything */
const MEASURE = /^[\d.,:\s]*(ms|s|sec|kb|mb|b)?$/i, heardIn = (did) => (did.said ?? []).filter((w) => !MEASURE.test(w));

/** One act of the second: { came, finds: [{ rule, hard }], words }. `hard` says only that nothing speaks against it: whether it was seen twice is asked by `judge`. */
export function outcomeOf(t, round, known, mine = {}) {
  const { then, did } = t, { first } = round, alone = known[usualKey(then)], same = first.id === then.id || (first.key === then.key && first.page === then.page && first.how === then.how && sameWay(first, then) && first.pick === then.pick), rival = !same && first.item && then.item && sameWay(first, then);
  if (t.itself) return { came: 'told by itself', finds: [], words: [] };
  const always = (alone?.stores ? alone.said : []).map((w) => foldSaid(w)), heard = heardIn(did), words = heard.filter((w) => !always.includes(foldSaid(w, t.typed))), usual = heard.length > 0 && !words.length, silent = !heard.length;
  const failed = did.answers.find((a) => a.status >= 500), refused = did.answers.find((a) => a.status >= 400), broke = (did.errors ?? []).filter((e) => !(alone?.errors ?? []).includes(e));
  const one = (rule, hard = false) => ({ came: CAME[rule] ?? rule, finds: [{ rule, hard }], words }), right = (came) => ({ came, finds: [], words });
  if (failed && !alone?.broke) return one('broke', true);
  if (did.naked && !alone?.naked) return one('naked', true);
  /* the row of an old list leads to what the record is now, or to a word about it */
  if (then.how === 'follow') return round.f.gone && silent ? one('silent') : right(heard.length ? 'told' : 'it opens as it is now');
  /* what she was told in words that this button does not always say, she was told: a doubt about it speaks for the product */
  const untold = silent || (usual && !!alone);
  if (t.undone) {
    /* a value that comes back with a form that never meant it; what stands on no page of today; the same button, which now does the opposite. Anything else may be meant: a note opens a request again */
    const carried = puts(first) && (sameForm(first, then) || (puts(then) && isWritten(first))) || (then.how === 'save' && (then.holds ?? []).some((k) => nameOf(k) === t.undone)), sure = same || carried || (!t.offered && !t.akin);
    if (sure) return one('wiped', untold && !!t.undoneB);
    return words.length ? right('told') : one('undone');
  }
  if (!t.stored && alone && !alone.stores && heard.length && heard.every((w) => alone.said.map((k) => foldSaid(k)).includes(foldSaid(w, t.typed)))) return right(refused ? 'refused, as it is without a meeting' : 'it leaves nothing on this record, with a meeting or without');
  if (t.stored) {
    /* where nobody heard this button before, its words may be its usual ones */
    if (words.length) return right(alone?.stores || same || !t.offered ? 'told' : 'both stand');
    if (same && puts(then) && then.how !== 'make' && String(t.typed) === String(round.typed)) return right('both stand');
    /* what the first one put was there, and gave way to hers. A form that adds leaves both: two payments */
    const told = round.f.came.filter((l) => l.includes(String(round.typed))), gone = told.length > 0 && told.every((l) => t.s.went.includes(l)) && !t.s.came.some((l) => l.includes(String(round.typed))),
      /* the line that held it holds hers now. That a history below still names both is no value that stands */
      swapped = told.some((l) => t.s.went.includes(l) && t.typed !== undefined && t.s.came.includes(l.split(String(round.typed)).join(String(t.typed))));
    /* a form that is opened after the change shows it: whoever writes over it has seen it */
    if (same && puts(then) && did.held !== undefined && String(did.held) === String(round.typed)) return right('the form showed what the other one put');
    const gave = gone || swapped || Object.entries(t.s.fields).some(([key, [from]]) => key.endsWith(`|${first.key}`) && (String(from) === String(round.typed) || !WRITTEN.includes(kindIn(first.field ?? {}))));
    if (rival || (same && puts(then) && then.how !== 'make')) return gave ? one('last') : right('both stand');
    const was = new Set(round.f.came.map((l) => foldSaid(l, round.typed))), copies = t.s.came.every((l) => was.has(foldSaid(l, t.typed))) && !t.s.went.length && !Object.keys(t.s.fields).length;
    if (!t.offered && same && copies) return one('twice');
    if (!t.offered) return one('past', !t.akin && untold);
    return right('both stand');
  }
  if (!puts(then) && !refused && usual && !broke.length) {
    /* what this button leaves when nobody meets anybody, best as she herself left it. None of it stands there: the words are not true. A part of it: "it is yours now", and it is the
       other one's; or it is closed, by him and not by her, and the words are true enough. All of it: it was so already */
    const left = (mine[usualKey(then)] ?? alone).came ?? [], stands = new Set((round.stands ?? []).map((l) => foldSaid(l))), gone = left.filter((l) => !stands.has(foldSaid(l)));
    if (round.stands && gone.length && !same) return one('said', gone.length === left.length);
    if (round.stands && gone.length && mine[usualKey(then)]) return one('said', gone.length === left.length);
    if (same || (left.length && !gone.length)) return right('it was so already');
  }
  if (same && !puts(then) && !refused) return right(broke.length && silent ? 'the script broke, and it was so already' : 'it was so already');
  if (broke.length && !words.length) return one('script', silent);
  if (usual && alone?.stores) return one('said', puts(then));
  const finds = [];
  if (words.length) { if (words.every(isVague)) finds.push({ rule: 'why', hard: false }); } else if (refused || (silent && (puts(then) ? alone?.stores !== false : alone?.stores))) finds.push({ rule: 'silent', hard: false });
  if (did.keeps === false && puts(then) && (finds.length || words.length)) finds.push({ rule: 'retype', hard: false });
  return { came: words.length ? (finds.some((f) => f.rule === 'why') ? CAME.why : 'told') : finds.length ? CAME.silent : 'nothing came of it', finds, words };
}

const CAME = { broke: 'an error of the machine', naked: 'a naked page', wiped: 'wiped', undone: 'undone', past: 'went through on what is over', last: 'the last one wins', twice: 'two alike', said: 'said and not stored', script: 'the script broke', why: 'refused, and not why', silent: 'refused without a word', retype: 'typed for nothing' };
const HARD = ['broke', 'naked', 'wiped', 'said', 'past', 'script'], WEAK = ['wiped', 'said', 'past', 'script', 'last', 'undone', 'twice', 'silent', 'why', 'retype'];

/**
 * The whole table: { tried, differs, look }. A hard line is told where it came twice, on a record of its own or once more on the same, and nothing spoke against it; an error of the
 * machine is told also when it came once. One hard line for one act of the first and one kind of fault; one weak line for each kind.
 */
export function judge(t) {
  const { member: ann, with: ben, known } = t, pairs = new Map();
  for (const round of t.rounds) for (const then of round.thens) {
    const id = `${round.first.id} >> ${then.then.id}`;
    if (!pairs.has(id)) pairs.set(id, { first: round.first, then: then.then, plays: [] });
    pairs.get(id).plays.push({ round, t: then, ...outcomeOf(then, round, known, t.mine ?? {}) });
  }
  const hard = new Map(), weak = new Map(), put = (map, key, x) => { if (!map.has(key)) map.set(key, []); map.get(key).push(x); };
  const tried = [...pairs.values()].map((pair) => {
    const last = pair.plays.at(-1), rules = [...new Set(pair.plays.flatMap((p) => p.finds.map((f) => f.rule)))];
    for (const rule of rules) {
      const with_ = pair.plays.filter((p) => p.finds.some((f) => f.rule === rule)), clean = with_.filter((p) => p.finds.some((f) => f.rule === rule && f.hard));
      const itself = pair.plays.find((p) => p.t.itself), machine = ['broke', 'naked'].includes(rule), play = clean.at(-1) ?? with_.at(-1);
      const sure = HARD.includes(rule) && !itself && (rule === 'broke' ? clean.length > 0 : clean.length > 1 && clean.length === pair.plays.length);
      const doubt = sure ? '' : itself ? `the page told her by itself after ${seconds(itself.t.after ?? itself.round.itself)}; this came when it was pressed before that` : HARD.includes(rule) && clean.length === 1 && pair.plays.length === 1 ? (t.done ? 'seen once: there was no second record to try it on' : 'seen once so far: it is tried again when this goes on') : HARD.includes(rule) && pair.plays.length > 1 && with_.length < pair.plays.length ? `it came ${with_.length === 1 ? 'once' : `${with_.length} times`} of ${pair.plays.length}` : '';
      put(sure ? hard : weak, sure ? `${rule} ${pair.first.id}` : machine ? `${rule} once` : rule, { rule, pair, play, doubt });
    }
    const found = pair.plays.find((p) => p.finds.length) ?? last;
    return { first: pair.first.key, then: pair.then.key, page: shapeOf(pageOf(t, last.round.record, pair.then.page)), came: found.came, ...(pair.then.send || pair.first.send ? { with: [...new Set([pair.first.send?.key, pair.then.send?.key].filter(Boolean))] } : {}) };
  });
  for (const m of t.moments ?? []) {
    const sides = Object.values(m.did), failed = sides.find((d) => d.answers.some((a) => a.status >= 500)), alone = known[usualKey(m.act)], x = { rule: failed ? 'broke' : 'twice', moment: m, doubt: '' };
    const lines = m.s.came.map((l) => foldSaid(l)), many = (l) => lines.filter((k) => k === l).length, usual = (l) => Math.max(1, (alone?.came ?? []).filter((k) => k === l || k === foldSaid(l)).length, (alone?.came ?? []).filter((k) => foldSaid(k) === l).length);
    const own = m.typed && (alone?.came ?? ['*']).some((l) => l.includes('*')), doubled = own ? undefined : lines.find((l) => many(l) > usual(l));
    /* each added something of its own: it stands there, or it was lost on the way */
    const heard = (name) => heardIn(m.did[name]).every((w) => (alone?.said ?? []).map((k) => foldSaid(k)).includes(foldSaid(w, m.typed?.[name])));
    const lost = own && !failed ? Object.keys(m.typed).find((name) => heard(name) && !m.s.came.some((l) => l.includes(m.typed[name])) && !m.did[name].answers.some((a) => a.status >= 400)) : undefined;
    if (lost) put(weak, 'said', { ...x, rule: 'said', lost });
    const nothing = !m.s.any && !lost && !failed && alone?.stores && sides.every((d) => d.answers.length && !d.answers.some((a) => a.status >= 400));
    if (nothing) put(weak, 'undone', { ...x, rule: 'undone', nothing });
    /* one went through and the other one was refused: with a word that this button does not always say, or without any */
    const late = m.s.any && !failed && !lost && Object.keys(m.did).find((name) => m.did[name].answers.some((a) => a.status >= 400)), mute = late && !heardIn(m.did[late]).length ? late : undefined;
    if (mute) put(weak, 'silent', { ...x, rule: 'silent', mute });
    if (failed) put(hard, `broke moment ${m.act.id}`, x); else if (doubled) put(weak, 'twice', { ...x, line: m.s.came.filter((l) => foldSaid(l) === doubled) });
    tried.push({ first: m.act.key, then: m.act.key, page: shapeOf(pageOf(t, m.record, m.act.page)), came: failed ? CAME.broke : lost ? CAME.said : doubled ? CAME.twice : nothing ? CAME.undone : own && m.s.any ? (Object.keys(m.typed).every((name) => m.s.came.some((l) => l.includes(m.typed[name]))) ? 'at the same moment: both stand' : 'at the same moment: one thing, and the other one was told') : mute ? CAME.silent : late && !heard(late) ? 'at the same moment: one thing, and the other one was told' : m.s.any ? 'at the same moment: one thing' : 'at the same moment: nothing', moment: true });
  }
  const order = (list) => (a, b) => list.indexOf(a[1][0].rule) - list.indexOf(b[1][0].rule);
  const differs = [...hard].sort(order(HARD)).map(([, xs]) => ({ rule: xs[0].rule, says: hardly(xs, ann, ben), steps: stepsOf(t, xs[0], ann, ben), pics: xs.flatMap((x) => [x.play?.t.shot, x.play?.t.again].filter(Boolean)).slice(0, 2) }));
  const look = [...weak].sort(order(WEAK)).map(([, xs]) => ({ rule: xs[0].rule, says: weakly(xs, ann, ben), steps: stepsOf(t, xs[0], ann, ben), pics: xs.map((x) => x.play?.t.shot).filter(Boolean).slice(0, 1) }));
  return { tried, differs, look };
}

/** The buttons that said to the second one what they always say while nothing changed: what they leave when she is alone has to be known, to say whether that was true. */
export const unsure = (t) => [...new Map(t.rounds.flatMap((round) => round.thens.filter((x) => !x.itself && !puts(x.then) && !t.mine?.[usualKey(x.then)] && x.did.said.length && !x.s.any && outcomeOf(x, round, t.known).came === 'it was so already').map((x) => [usualKey(x.then), x.then]))).values()];
/** What both press at one moment: each button once, what makes something first. A form is sent as it stands: two who write down the same payment. */
export const togetherOf = (acts, known, most = 4) => [...new Map(acts.filter((a) => { const k = known[usualKey(a)]; return k?.stores && !a.list && !a.open && a.how !== 'set' && a.rank < 3 && (a.how !== 'save' || k.adds); })
  .map((a) => [usualKey(a), a.how === 'save' ? { id: `p ${a.form}`, page: a.page, how: 'press', key: a.send.key, form: a.form, sends: true, words: a.send.words, menu: a.send.menu, rank: a.rank } : a])).values()].sort((a, b) => !!known[usualKey(b)].adds - !!known[usualKey(a)].adds || a.rank - b.rank).slice(0, most);
/** What is worth a second try: what would be hard and came once. `alone`: nobody knows yet what this button says when nobody meets anybody, and then nobody can say that she was told. */
export function doubtful(t) {
  const pairs = new Map();
  for (const round of t.rounds) for (const then of round.thens) { const id = `${round.first.id} >> ${then.then.id}`; pairs.set(id, [...pairs.get(id) ?? [], { round, then }]); }
  return [...pairs.values()].filter((plays) => plays.length === 1).flatMap(([{ round, then }]) => {
    const knows = !!t.known[usualKey(then.then)], sure = (known) => outcomeOf(then, round, known).finds.some((f) => f.hard && f.rule !== 'broke');
    /* as if it always said these very words, and always left something that does not stand here */
    const usual = { ...t.known, [usualKey(then.then)]: { said: then.did?.said ?? [], stores: true, came: ['?'] } };
    return sure(t.known) ? [{ first: round.first, then: then.then }] : !knows && !then.itself && sure(usual) ? [{ first: round.first, then: then.then, alone: true }] : [];
  });
}

const pageOf = (t, record, page) => (page?.startsWith('@') ? t.pages?.[page] ?? record : record + (page ?? ''));
const seconds = (ms) => `${(Math.round(ms / 100) / 10).toFixed(1)} s`, q = (text, most = 90) => { const one = String(text ?? '').replace(/\s+/g, ' ').trim(); return `"${one.length > most ? `${one.slice(0, most)}…` : one}"`; };
const saidOf = (x) => { const said = heardIn(x.play.t.did); return said.length ? `the page said ${said.slice(0, 2).map((w) => q(w)).join(' / ')}` : 'the page said nothing'; };
/* the field as it is written on the page, where it is the one that was changed */
const fieldName = (round, name) => (round.first.words?.toLowerCase() === name ? round.first.words : name);
/* what is chosen, by the words that are read there */
const readAs = (round, value) => round.first.field?.field?.options?.find((o) => o.value === value)?.text ?? value;
const shortly = (a) => (a.item ? `a choice in ${q(a.open.words, 40)}` : a.early ? `${shortly({ ...a, early: false })}, in a form that was open before` : a.how === 'save' ? `${q(a.words, 40)} with ${q(a.send?.words, 40)}` : a.how === 'follow' ? 'the row in the list' : a.how === 'tick' ? 'the box of the row' : q(a.words, 40));
const answerOf = (did) => { const a = did.answers.find((x) => x.status >= 500) ?? did.answers.find((x) => x.status >= 400) ?? did.answers.at(-1); return a ? `${a.method} ${a.path} ${a.status}` : 'nothing was sent'; };
/** What the act of the first left behind, in words. */
function changeOf(round) {
  const { f } = round, [key, both] = Object.entries(f.fields)[0] ?? [];
  if (f.gone) return 'the record does not open any more';
  if (key) return `${q(fieldName(round, nameOf(key)), 40)} holds ${q(readAs(round, both[1]), 40)}`;
  if (f.came.length) return `it says ${q(f.came[0], 60)}`;
  return f.closed.length ? `${q(nameOf(f.closed[0]), 40)} can be used no more` : 'something is different';
}
function hardly(xs, ann, ben) {
  const { rule, play, moment } = xs[0], also = [...new Set(xs.slice(1).map((x) => shortly(x.pair.then)))];
  if (moment) return `${ann} and ${ben} pressed ${q(moment.act.words)} at the same moment, and the machine broke: ${Object.values(moment.did).map(answerOf).join(', and ')}`;
  const { round, t } = play, then = shortly(t.then), first = shortly(round.first), tail = also.length ? `. The same with ${also.join(', ')}` : '';
  const from = Object.values(round.f.fields)[0]?.[0];
  return {
    broke: `after ${ben} used ${first}, ${then} on the page that ${ann} had open breaks the machine: ${answerOf(t.did)}, and ${saidOf(xs[0])}`,
    naked: `after ${ben} used ${first}, ${then} on the page that ${ann} had open leads to a naked page of the machine: ${answerOf(t.did)}, ${saidOf(xs[0])}`,
    wiped: `the change of ${ben} is gone, and nobody was told: after it ${changeOf(round)}; then ${ann} used ${then} on the page that she had open, and ${from !== undefined && t.undone ? `${q(fieldName(round, t.undone))} holds ${q(readAs(round, from), 40)} again` : round.f.gone ? 'the record is there again' : `it says ${q(t.undone, 60)} again`}, for both of them; ${saidOf(xs[0])}`,
    said: `it says that it went through, and nothing is stored: after ${ben} used ${first}, ${ann} used ${then} on the page that she had open${t.typed ? ` with ${q(t.typed, 40)}` : ''}; ${saidOf(xs[0])}, as always, and nothing of it stands there when it is loaded anew`,
    past: `it goes through on what is over: after ${ben} used ${first} (${changeOf(round)}) a page of today does not offer ${then} any more, and from the page that ${ann} had open it was stored all the same${t.s.came.length ? `: ${q(t.s.came[0], 60)}` : ''}; ${saidOf(xs[0])}`,
    script: `the script of the page breaks: after ${ben} used ${first}, ${ann} used ${then} on the page that she had open; ${q(t.did.errors[0])}, nothing is stored, and the page said nothing`,
  }[rule] + tail;
}
function weakly(xs, ann, ben) {
  const { rule } = xs[0], pairs = xs.filter((x) => x.pair), list = [...new Set(pairs.map((x) => `${shortly(x.pair.first)}, then ${shortly(x.pair.then)}`))], where = `${list.slice(0, 5).join('; ')}${list.length > 5 ? `; and ${list.length - 5} more` : ''}`;
  const doubts = [...new Set(xs.map((x) => x.doubt).filter(Boolean))], doubt = doubts.length ? ` (${doubts.join('; ')})` : '', said = pairs.length ? saidOf(pairs[0]) : '';
  const lost = xs.filter((x) => x.lost).map((x) => `at the same moment ${ann} and ${ben} both used ${q(x.moment.act.words)}: what ${x.lost} put (${q(x.moment.typed[x.lost], 40)}) is nowhere, and what ${x.lost} saw was ${q(x.moment.did[x.lost].said[0] ?? 'nothing')}`).join('; ');
  const both = (same) => [...new Set(pairs.filter((x) => (x.pair.first.key === x.pair.then.key) === same).map((x) => (same ? shortly(x.pair.then) : `${shortly(x.pair.first)}, then ${shortly(x.pair.then)}`)))].join('; ');
  const moment = xs.filter((x) => x.moment && x.line).map((x) => `at the same moment ${q(x.moment.act.words)} made ${x.line.slice(0, 2).map((l) => q(l, 50)).join(' and ')}`).join('; ');
  return {
    wiped: `after the second act the change of ${ben} is gone; ${said}. ${where}`,
    said: [lost, both(true) && `both used the same button, ${ann} was told that it is done, and what stands there is of ${ben}: ${both(true)}`, both(false) && `the page says that it went through, and nothing that is seen changed: ${both(false)}`].filter(Boolean).join('; '),
    past: `what a page of today does not offer went through from the old one; ${said}. ${where}`,
    script: `the script of the page broke. ${where}`,
    broke: `the machine broke, seen once. ${where}`, naked: `a naked page of the machine. ${where}`,
    last: `both changed the same thing: what ${ann} put stands, what ${ben} put is gone, and nobody was told that there were two; ${said}. Is that meant? ${where}`,
    undone: [where && `the second act took back what the first one did, and nobody was told. Is that meant? ${where}`, ...xs.filter((x) => x.nothing).map((x) => `at the same moment both pressed ${q(x.moment.act.words)}, both were answered, and nothing of it stands`)].filter(Boolean).join('; '),
    twice: `one thing was made two times: ${[moment, where].filter(Boolean).join('; ')}`,
    silent: [where && `what ${ann} did was not stored, and nothing told her so. ${where}`, ...xs.filter((x) => x.mute).map((x) => `at the same moment both pressed ${q(x.moment.act.words)}: one went through, and ${x.mute} was refused without a word`)].filter(Boolean).join('; '),
    why: `${ann} was refused in words that do not say why: ${[...new Set(pairs.flatMap((x) => x.play.words))].slice(0, 3).map((w) => q(w, 60)).join(', ')}. ${where}`,
    retype: `${ann} was refused, and what she had typed was gone. ${where}`,
  }[rule] + doubt;
}
/** The way there, in steps that a person can walk again. */
function stepsOf(t, x, ann, ben) {
  if (x.moment) return [`${ann} and ${ben} both open ${x.moment.record}`, `both press ${q(x.moment.act.words)} at one moment`, 'load it anew'];
  const { round, t: then } = x.play, page = (a) => pageOf(t, round.record, a.page), shows = (a) => (a.open ? `presses ${q(a.open.words, 40)}` : ''), put = (a, typed) => (a.item ? `chooses ${typed ? q(typed, 40) : 'one'}` : a.how === 'save' ? `puts ${typed ? q(typed, 40) : 'another value'} into ${q(a.words, 40)} and presses ${q(a.send?.words, 40)}` : a.how === 'set' ? `puts ${typed ? q(typed, 40) : 'another value'} into ${q(a.words, 40)}` : a.how === 'make' ? `fills the form${typed?.length ? ` (${q([typed].flat()[0], 40)})` : ''} and presses ${q(a.words, 40)}` : a.how === 'follow' ? 'presses the row of the record' : a.how === 'tick' ? `ticks the box of the row and presses ${q(a.words, 40)}` : `presses ${a.menu ? `${q(a.menu, 40)} and there ` : ''}${q(a.words, 40)}`);
  const early = then.then.early ? `, ${shows(then.then)}` : '', later = !early && shows(then.then) ? `${shows(then.then)} and ` : '';
  return [`${ann} opens ${page(then.then)}${early} and leaves it open`, `${ben} opens ${page(round.first)}${shows(round.first) ? `, ${shows(round.first)}` : ''} and ${put(round.first, round.typed)}: ${changeOf(round)}`, `${ann}, on the page as it stands there, ${later}${put(then.then, then.typed)}`, 'both load it anew'];
}
