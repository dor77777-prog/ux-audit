// One control used once: what came of it, and which two things in it cannot both be right. Three looks at the page come in as words: as it opened, after the act, and loaded
// anew. A line is `sure` only where the product itself said that something is kept (it took it with a good answer, or called it done) and the page says otherwise, or where the
// machine broke. Whatever hangs on what the product means is weak: an untrue hard line costs whoever reads it ten looks.
import { ofOne, openedBy, samePage, says } from './drive-plan.mjs';

const DONE = /\b(saved|updated|success(fully)?|done|created|added|stored|sent|changed|marked|set|moved|assigned|removed|deleted|closed|opened|approved|applied)\b|נשמר|עודכן|בוצע|נוסף|נוצר|הצלחה|בהצלחה|שונה|סומן|הוגדר|הועבר|שויך|שובץ|הוסר|נמחק|נסגר|נפתח|אושר|נרשם|נקבע/i;
const WRONG = /\b(not|error|fail(ed|ure)?|invalid|wrong|must|required|cannot|can't|unable|missing|denied|forbidden|too (long|short|many|large))\b|(^|\s)לא(\s|$)|שגיא|נכשל|חובה|חסר|אי אפשר|אסור|תקין/i;
/* what a browser says of a page that was left, or of a window with no screen: no word of the product */
const OURS = /failed to fetch|networkerror|load failed|abort|resizeobserver|clipboard|permission denied|notallowed|play\(\)|user gesture|document is not focused/i;
const ASKS = /search|query|filter|find|look-?up|suggest|autocomplete|preview|calc|estimate|quote|validate|check|analytics|telemetry|metrics|beacon|track|sentry|collect|heartbeat|ping|presence|seen/i;
const TIMED = /\d{1,2}:\d{2}|\bago\b|just now|\btoday\b|a (second|minute|moment)|לפני|הרגע|עכשיו|היום/i;
const fold = (text) => text.replace(/\d[\d.,:/-]*/g, '#');
const quoted = (text, most = 60) => `"${text.length > most ? `${text.slice(0, most)}…` : text}"`;

/** The lines of the second look whose place held other words in the first. */
const others = (a, b) => { const was = new Map(a.lines.map((l) => [l.spot, l.t])); return b.lines.filter((l) => was.has(l.spot) && was.get(l.spot) !== l.t).map((l) => ({ ...l, old: was.get(l.spot) })); };
const noted = (wild, { spot, t, old }) => (fold(old) === fold(t) ? wild.folds.add(fold(t)) : wild.spots.add(spot));
/** What is different between fresh loads with nobody touching anything: a clock, a random number, an advertisement. */
export function movesAlone(looks) {
  const wild = { folds: new Set(), spots: new Set(), keys: new Set() };
  for (let i = 1; i < looks.length; i += 1) {
    const [a, b] = [looks[i - 1], looks[i]];
    for (const l of others(a, b)) noted(wild, l);
    for (const c of b.controls) { const old = a.controls.find((x) => x.key === c.key && x.nth === c.nth); if (old && old.v !== c.v) wild.keys.add(c.key); }
  }
  return wild;
}
/** An advertisement may be the same twice before anything is used. So whatever an act left as it was and sent nothing about, and is another on the next load, is learned on the way. */
export function learnFrom(wild, turn, usual = []) {
  const { before, after, loaded } = turn;
  if (!after || !loaded || loaded.gone || before.url !== loaded.url || writesOf(turn, usual).length) return;
  const was = new Map(after.lines.map((l) => [l.spot, l.t])), moved = others(before, loaded);
  if (moved.length <= 3) for (const l of moved) if (was.get(l.spot) === l.old) noted(wild, l);
}
/* the words of the page itself: not of a window or a menu that lies over it, and not what is only called out */
const pageLines = (look, wild) => look.lines.filter((l) => l.win === undefined && !l.menu && !l.calls && !wild.folds.has(fold(l.t)) && !wild.spots.has(l.spot));
/** The lines of the one that the other has not: first what stands in its own place, so that of two alike the right one is missed. */
const less = (list, other) => {
  const left = [...other], take = (l, same) => { const i = left.findIndex((x) => x.t === l.t && same(x, l)); return i >= 0 && !!left.splice(i, 1); }, rest = list.filter((l) => !take(l, (x) => x.spot === l.spot && x.at === l.at));
  return rest.filter((l) => !take(l, () => true));
};
/** Which lines went and which came, and which took the place of which. A time that went on is no difference. */
export function changedLines(a, b, wild) {
  let gone = less(pageLines(a, wild), pageLines(b, wild)), came = less(pageLines(b, wild), pageLines(a, wild));
  const pairs = [];
  for (const from of gone) { const to = came.find((l) => (l.spot === from.spot || l.at === from.at) && !pairs.some((p) => p.to === l)); if (to) pairs.push({ from, to }); }
  const still = pairs.filter((p) => TIMED.test(p.to.t) && fold(p.from.t) === fold(p.to.t));
  gone = gone.filter((l) => !still.some((p) => p.from === l));
  came = came.filter((l) => !still.some((p) => p.to === l));
  return { gone, came, pairs: pairs.filter((p) => !still.includes(p)) };
}
const controlIn = (look, step) => look?.controls.find((c) => c.key === step.key && c.nth === step.nth);
const called = (before, after) => less(after.lines.filter((l) => l.calls), before.lines.filter((l) => l.calls));
/** What was pressed looks chosen now, by a class or by a word for those who listen. */
const markedIn = (before, after, step) => { const [a, b] = [before, after].map((look) => controlIn(look, step)?.mark); return a !== undefined && b !== undefined && a !== b; };
const bare = (text) => text.replace(/[\u200e\u200f,]/g, '');

/** Does this value stand on the page itself: in its words, or in a field that stands in no window, and is not `but`? */
export function standsOn(look, put, but) {
  const to = String(put.to ?? ''), words = put.text ?? to, iso = /^(\d{4})-(\d\d)-(\d\d)/.exec(to), number = /^-?\d+(\.\d+)?$/.test(to);
  if (!words.trim() || put.kind === 'tick') return false;
  const day = iso && new RegExp(`(^|\\D)(0?${Number(iso[3])}[./ -]0?${Number(iso[2])}|0?${Number(iso[2])}[./ -]0?${Number(iso[3])})(\\D|$)|${iso[0]}`);
  const chosen = put.kind === 'choice', has = (t) => (chosen ? t === words || t.endsWith(` ${words}`) || t.includes(`: ${words}`) : iso ? day.test(t) : number ? new RegExp(`(^|[^\\d.])${to.replace('.', '\\.')}(\\.0+)?([^\\d]|$)`).test(bare(t)) : t.includes(words));
  return look.lines.some((l) => l.win === undefined && !l.menu && !l.calls && has(l.t)) || look.controls.some((c) => !(but && c.key === but.key && c.nth === (but.nth ?? 0)) && c.win === undefined && c.own && !c.folded && (put.key === undefined || c.kind !== 'choice') && c.v !== undefined && c.v === to);
}

/** What was sent and is to be kept: no reading, nothing that the page sends anyway, nothing that only counts visitors. */
export function writesOf(turn, usual) {
  return turn.answers.filter((a) => !['GET', 'HEAD', 'OPTIONS'].includes(a.method) && !a.reads && !(a.method === 'POST' && ASKS.test(a.path)) && !usual.includes(`${a.method} ${a.path}`));
}
const shape = (path) => path.split('?')[0].split('/').map((p) => (/\d/.test(p) ? '#' : p)).join('/');
const inWords = (list) => [...new Set(list.map((a) => `${a.method} ${a.path} ${a.status}`))].slice(0, 3).join(', ');

/* a button that keeps what is written beside it, and makes nothing new with it */
const KEEPING = /^(save|update|apply|set|change|assign|move|mark|שמור|שמירה|שמירת|לשמור|עדכן|עדכון|לעדכן|החל|שנה|שינוי|לשנות|שייך|שיוך|לשייך|שבץ|שיבוץ|לשבץ|העבר|להעביר|סמן|לסמן|קבע|לקבוע)/i;
/** Is the form of this control one that makes a new thing each time? Then it is empty again afterwards, and rightly. */
function makesNew(look, step, saved) {
  const own = controlIn(look, step);
  if (own?.form === undefined) return false;
  const written = look.controls.filter((c) => c.form === own.form && c.kind === 'field' && !/^(number|date|time|month|datetime-local|range)$/.test(c.type ?? ''));
  return written.length ? !written.some((c) => c.v) : !KEEPING.test(saved?.words ?? '');
}

/** The fields that a press wrote into, though nobody typed in them: a bar that puts signs into a text, a button that takes a proposal over. */
const writtenIn = (before, after, step, wild) => after.controls.flatMap((c) => {
  const was = ['field', 'tick', 'choice'].includes(c.kind) && !(c.key === step.key && c.nth === step.nth) && !wild.keys.has(c.key) && before.controls.find((x) => x.key === c.key && x.nth === c.nth);
  return was && was.v !== undefined && c.v !== undefined && was.v !== c.v ? [{ words: c.words, from: was.v, to: c.v }] : [];
});

/** `{ came, lines: [{ kind, sure, says }], effect }` of one step. `ctx`: `wild` (movesAlone), `usual` (what the page sends when it opens), `thrown` (the errors that it has anyway). */
export function judgeStep(step, { turns }, { wild, usual = [], thrown = [] }) {
  const lines = [], add = (kind, sure, text, more) => { if (!lines.some((l) => l.kind === kind)) lines.push({ kind, sure, says: text, ...more }); }, seen = [];
  let effect = { writes: [] };
  for (const [n, turn] of turns.entries()) {
    const { before, after, loaded, put } = turn, writes = writesOf(turn, usual), bad = writes.filter((a) => a.status >= 400), good = writes.filter((a) => a.status < 400 && a.status !== 202), calls = after ? called(before, after) : [];
    const fell = turn.answers.filter((a) => a.status >= 500), errors = turn.errors.filter((e) => !OURS.test(e) && !thrown.includes(e));
    if (fell.length) add('broke', true, `the server broke: ${inWords(fell)}`);
    if (errors.length) add('script', true, `a script of the page broke: ${quoted(errors[0], 160)}`);
    if (!after || !loaded) continue;
    /* the way back of the browser may lead to where nothing was yet */
    const emptied = after.blank && !(step.how === 'cancelled' && step.out === 'back');
    if ((emptied || loaded.blank) && !before.blank) add('blank', true, `the page is empty ${emptied ? 'after it' : 'once it is loaded anew'}`);
    const now = changedLines(before, after, wild), kept = changedLines(before, loaded, wild), opened = openedBy(before, after, turn.used ?? step);
    const done = calls.some((l) => DONE.test(l.t) && !WRONG.test(l.t)), no = calls.find((l) => WRONG.test(l.t)) ?? now.came.find((l) => WRONG.test(l.t) && !DONE.test(l.t) && l.t.length < 160);
    /* a form that a server drew again under a good answer, with other words beside it, was as a rule not taken */
    const again = good.some((a) => a.page && a.status === 200) && !done, says1 = no ? `, and it says ${quoted(no.t, 90)}` : calls.length ? `, and it says ${quoted(calls[0].t, 90)}` : '';
    const v = [before, after, turn.later, loaded].map((look) => controlIn(look, step)?.v), took = (good.length > 0 || done) && !bad.length && !fell.length && !no && !again;
    const wrote = !put && samePage(before, after) ? writtenIn(before, after, step, wild) : [];
    const claim = good.length ? `the server took it (${inWords(good)})` : 'the page called it done';
    effect = { writes: [...new Set([...effect.writes, ...writes.map((a) => `${a.method} ${shape(a.path)}`)])], opened: effect.opened || opened.form || opened.menu, marked: markedIn(before, after, step) ? controlIn(after, step).set ?? '' : effect.marked, changed: effect.changed || markedIn(before, after, step) || now.gone.length + now.came.length + calls.length > 0 || (v[0] !== undefined && v[1] !== v[0]) || wrote.length > 0 || before.url !== after.url || (!!turn.told && !turn.covered) };
    const base = { turn, n, step, now, kept, v, took, claim, writes, good, bad, no, calls, opened, add, wild, fell, wrote };
    if (step.how === 'cancelled') left(base);
    else if (step.how === 'key') byKey({ ...base, effect });
    else if (turn.asked.some((a) => a.kind === 'confirm') && !step.yes) { if (good.length && (kept.pairs.length || kept.gone.length)) add('asked', true, `it asked ${quoted(turn.asked[0].text)}, was answered with no, and did it all the same: ${inWords(good)}${kept.pairs[0] ? `, ${quoted(kept.pairs[0].to.t)} stands there instead of ${quoted(kept.pairs[0].from.t)}` : ''}`); }
    else used(base);
    seen.push(wordsOf(base, says1));
    if (step.how === 'mouse' && loaded.lines.length) agrees(before, loaded, wild, add);
  }
  /* the button that took its place is its way back only where this one stands there again afterwards: "Pack it" may as well bring "Sent off", and in a list the next
     row comes into its place */
  const other = step.turns?.[0]?.ref, many = (look) => look.controls.filter((c) => c.key === step.key).length, undone = !other || step.kind !== 'act' || (ofOne(turns[0].before.url) && many(turns[0].loaded ?? turns[0].before) > many(turns[0].before));
  if (step.how === 'twice' && turns.length > 1 && turns.every((t) => t.loaded) && !lines.length && undone) {
    const [first, last] = [turns[0].before, turns[1].loaded], { gone, came } = changedLines(first, last, wild), rest = [...gone, ...came].filter((l) => !l.row && !TIMED.test(l.t) && !countsRows(l.t, first, last));
    if (rest.length) add('undone', false, `done, undone and done again, the page is not as after the first time: ${rest.slice(0, 2).map((l) => `${quoted(l.t)} ${came.includes(l) ? 'is new' : 'is gone'}`).join(', ')}`);
  }
  return { came: [...new Set(seen)].join('; then ') || 'nothing', lines, effect };
}

/** One use, by a press or by a value: was it kept as it was shown? */
function used({ turn, step, now, kept, wild, v: [v0, v1, later, v2], took, claim, good, writes, bad, no, calls, opened, add, fell, wrote }) {
  const { before, after, loaded, put } = turn, view = step.kind === 'view' || step.opens, stays = samePage(before, after), changed = stays && v0 !== undefined && v1 !== undefined && v1 !== v0;
  const word = (v) => named(v !== undefined && v === own?.from && own.was ? own.was : v !== undefined && v === own?.to && own.text ? own.text : v);
  const rows = (look) => look.lines.filter((l) => l.row).length, narrows = good.every((a) => a.method === 'POST') && rows(before) !== rows(after) && step.kind !== 'field' && !turn.saved, own = put && !Array.isArray(put) && !put.none ? put : null;
  /* what was put stands on the page as something of its own: a label that was added, a line that was made */
  const elsewhere = own && standsOn(loaded, own) && (v0 === '' || !standsOn(before, own)), saving = turn.saved && KEEPING.test(turn.saved.words);
  /* one that makes something new is empty afterwards. One that saves and still holds what was put keeps it, or so it says */
  const makes = elsewhere || (makesNew(before, step, turn.saved) && !(saving && v1 === own?.to));
  /* words that came with it and that nobody knows may be the reason */
  const doubt = calls.some((l) => !DONE.test(l.t)) || (turn.saved && !saving && controlIn(before, step)?.form === undefined), unknown = doubt || stays && now.came.some((l) => !l.row && !DONE.test(l.t) && !now.pairs.some((p) => p.to === l));
  if (fell.length || turn.put?.none) return;
  /* saved, and led elsewhere: the page of one record that holds the old value still did not keep it. A page that makes a record is as it was, and rightly */
  const old = stays ? v1 === v0 : v0 !== '' && ofOne(before.url);
  if (own && own.to !== own.from && own.from === v0 && old && took && !makes && (v0 === '' || !stays ? saving : !turn.saved || saving)) {
    const put1 = `it was ${word(v0)}, was set to ${word(own.to)}, and ${claim}`;
    if (v2 === v0) { add('unstored', !unknown, `${put1}. ${stays ? `It is ${word(v0)} again, and also once the page is loaded anew` : `Once its page is opened anew it is ${word(v0)} again`}`); return; }
    if (['tick', 'choice'].includes(step.kind)) { add('alone', !unknown, `${put1}, and it went back to ${word(v0)} by itself. Once the page is loaded anew it is ${word(v2)}`); return; }
  }
  if (changed && later !== undefined && later === v0 && v0 !== '' && !bad.length && took) { add('alone', !doubt, `it was ${word(v0)}, was set to ${word(v1)}, and went back to ${named(later)} by itself, though ${claim}`); return; }
  if (changed && v2 === v0 && !view) {
    if (took && !narrows && !makes) add('unstored', !doubt, `it was ${word(v0)}, was set to ${word(v1)}, and ${claim}. Once the page is loaded anew it is ${word(v2)} again`);
    else if (bad.length && !no && !calls.length) add('silent', false, `the server refused it (${inWords(bad)}) and the page says nothing of it`);
    else if (!writes.length && !/search|filter|חיפוש|סינון/i.test(step.words) && !no && turn.bubble === undefined && !narrows && !opened.window) add('unsaved', false, 'it changed on the screen, nothing was sent, and it is gone once the page is loaded anew');
  } else if (bad.length && !no && !calls.length) add('silent', false, `the server refused it (${inWords(bad)}) and the page says nothing of it`);
  /* what was typed stood on the page as something of its own, and does not any more */
  if (stays && put?.to && writes.length && !['tick', 'choice'].includes(step.kind) && standsOn(after, put, step) && !standsOn(before, put) && !standsOn(loaded, put)) add('unstored', took && !loaded.more, `${quoted(put.to)} was typed and sent, and stood on the page${took ? `; ${claim}` : ''}. Once the page is loaded anew it stands nowhere`);
  const onTheWay = turn.stood ? changedLines(before, turn.stood, wild).pairs : [];
  const back = !stays ? [] : now.pairs.filter((p) => !onTheWay.some((q) => q.from.t === p.from.t && q.to.t === p.to.t) && kept.gone.every((l) => l.t !== p.from.t) && kept.came.every((l) => l.t !== p.to.t) && !(put?.to && p.to.t.includes(put.to)));
  if (['act', 'send'].includes(step.kind) && !view && back.length && writes.length && took) {
    const means = good.some((a) => a.method !== 'POST') || calls.some((l) => DONE.test(l.t)) || says.keeps(step.words);
    /* "Added", written behind the words of a form, is a message that goes, and may as well be the state of a record */
    const behind = back.every(({ from, to }) => to.t.startsWith(from.t) && DONE.test(to.t.slice(from.t.length)));
    add('unstored', means && !narrows && !doubt && !behind, `${quoted(back[0].to.t)} stood there instead of ${quoted(back[0].from.t)}, and ${claim}. Once the page is loaded anew it is ${quoted(back[0].from.t)} again`);
  }
  if (!now.gone.length && !now.came.length && !changed && !wrote.length && !writes.length && !calls.length && !opened.fresh.length && !opened.window && before.url === after.url && !turn.asked.length && !turn.told && turn.bubble === undefined && !fell.length && step.kind !== 'field' && !step.open?.length && !markedIn(before, after, step) && !controlIn(before, step)?.chosen) {
    /* one that looks other than the rest of its row may be the chosen one. That is known once another of them was pressed and took its look (drive.mjs) */
    const it = controlIn(before, step);
    add('nothing', false, 'nothing happens', it?.odd ? { set: it.set } : {});
  }
}
const named = (v) => (v === '' ? 'empty' : v === 'yes' ? 'on' : v === 'no' ? 'off' : quoted(String(v)));

/** A window or a form that was filled and left without its save: is anything of it kept? */
function left({ turn, step, kept, good, add }) {
  const { before, opened, loaded, reopened } = turn, puts = [turn.put ?? []].flat(), saves = opened?.controls.some((c) => (c.win !== undefined || step.window === false) && ['act', 'send'].includes(c.kind) && says.saves(c.words) && !says.out(c.words));
  const stood = puts.find((p) => standsOn(loaded, p) && !standsOn(before, p)), by = `left by ${step.out === 'beside' ? 'a press beside it' : step.out === 'back' ? 'the way back of the browser' : step.out}`;
  /* a line in the page that is written in place is kept by a press beside it in many products, and what is kept while it is typed is kept: there Cancel alone promises otherwise */
  const sure = says.throws(step.out) || (saves && !turn.early && (step.window !== false || step.out === 'Escape'));
  if (stood && (saves || says.throws(step.out))) { add('cancel', sure, `${by}, and what was typed is kept all the same: ${quoted(String(stood.text ?? stood.to))} stands on the page once it is loaded anew${good.length ? ` (${inWords(good)})` : ''}`); return; }
  if (says.throws(step.out) && good.length && kept.pairs.length) add('cancel', false, `${by}, and something was sent and changed: ${inWords(good)}, ${quoted(kept.pairs[0].to.t)} stands there instead of ${quoted(kept.pairs[0].from.t)}`);
  const holds = reopened && puts.find((p) => p.key !== undefined ? reopened.controls.some((c) => c.key === p.key && c.nth === (p.nth ?? 0) && c.v === p.to && p.from !== p.to) : reopened.controls.some((c) => (c.win !== undefined || step.window === false) && c.v === p.to));
  if (holds && saves) add('keeps', false, `${by} and opened once more, it shows what was thrown away (${quoted(String(holds.text ?? holds.to))}) and not what is kept`);
  if (turn.stays && step.out === 'Escape' && step.window) add('stays', false, 'Escape does not close it');
}

/** What a press does, a key has to do too. */
function byKey({ turn, step, writes, effect, add, opened }) {
  const mouse = step.mouse ?? { writes: [] }, did = mouse.opened || mouse.changed || mouse.writes.length > 0, path = (w) => w.split(' ')[1];
  if (turn.unreachable) { if (did) add('nokey', false, 'the keyboard does not reach it'); return; }
  const more = effect.writes.filter((w) => !mouse.writes.some((m) => path(m) === path(w)));
  /* a tick may be taken off at another address than it is put on, and where it was not tried both ways nobody knows of that */
  if (more.length && !turn.answers.some((a) => a.status >= 500)) { add('key', ['act', 'send', 'view'].includes(step.kind) || !!step.both, `${step.press} on it sends ${more.join(', ')}, which a press does not: a press ${mouse.writes.length ? `sends ${mouse.writes.join(', ')}` : mouse.opened ? 'opens something' : 'sends nothing'}`); return; }
  if (did && turn.bubble === undefined && !effect.writes.length && !effect.changed && !opened.fresh.length && !opened.window) add('nokey', false, `${step.press} does nothing`, { nothing: true });
}

/* a number that is the number of rows of a list */
const oneNumber = (t) => { const all = t.match(/\d+/g); return all?.length === 1 && !TIMED.test(t) && !/[.,:/₪$€%-]\d|\d[.,:/₪$€%]/.test(t) ? Number(all[0]) : null; };
const countsRows = (t, ...looks) => { const n = oneNumber(t); return n !== null && looks.some((look) => look.lists.some((l) => l.rows === n)); };
/** What agreed on the page before the act and does not after it: a number beside a list, a state that stands in two places. */
function agrees(before, loaded, wild, add) {
  for (const list of before.lists) {
    const now = loaded.lists.find((l) => l.at === list.at);
    if (!now || now.rows === list.rows || before.more || loaded.more || list.rows < 2) continue;
    for (const line of pageLines(before, wild).filter((l) => !l.row && oneNumber(l.t) === list.rows && /\p{L}/u.test(l.t))) {
      const then = loaded.lines.find((l) => l.at === line.at && fold(l.t) === fold(line.t));
      if (then && oneNumber(then.t) !== now.rows && !loaded.lists.some((l) => l.rows === oneNumber(then.t) && l.at !== list.at)) add('number', false, `${quoted(line.t)} was the number of rows of a list, and now ${quoted(then.t)} stands beside ${now.rows} rows`);
    }
  }
  /* what is written on a button is what it does, and no state */
  const { pairs } = changedLines(before, loaded, wild), does = new Set(before.controls.filter((c) => ['act', 'send'].includes(c.kind)).map((c) => c.words)), short = (t) => t.length <= 24 && !/\d/.test(t) && /\p{L}/u.test(t) && !does.has(t);
  for (const { from, to } of pairs) if (short(from.t) && short(to.t) && !from.row) {
    const twin = pageLines(before, wild).find((l) => l !== from && l.t === from.t && l.spot !== from.spot && !l.row), still = twin && loaded.lines.find((l) => l.t === from.t && l.at === twin.at && l.win === undefined && !l.menu);
    if (still) { add('state', false, `${quoted(from.t)} stood in two places: now one says ${quoted(to.t)} and the other still ${quoted(from.t)}`); return; }
  }
}

const wayOf = (url) => { const u = new URL(url); return `${u.pathname}${u.search}${u.hash}`; };
function wordsOf({ turn, step, now, v, writes, opened, fell, wrote }, says1) {
  const out = [], { put, saved } = turn;
  if (turn.unreachable) return 'the keyboard does not reach it';
  if (put?.none) return step.kind === 'choice' ? 'nothing else can be chosen' : 'nothing else can be put into it';
  if (put && !Array.isArray(put)) out.push(`${named(String(put.was ?? put.from ?? ''))} -> ${named(String(put.text ?? put.to))}${saved ? `, ${saved.words}` : ''}`);
  else if (put?.length && step.how === 'mouse') out.push(`${put.length} fields filled`);
  if (step.how === 'cancelled') out.push(`filled, ${step.out}${turn.stays ? ', it stays open' : ''}`);
  if (turn.asked[0]?.kind === 'print') out.push('it prints');
  else if (turn.asked.length) out.push(`it asks ${quoted(turn.asked[0].text)}${step.yes ? ', yes' : turn.asked[0].kind === 'confirm' ? ', no' : ''}`);
  if (turn.bubble !== undefined) out.push(`the browser stopped it: ${quoted(turn.bubble)}`);
  if (writes.length || fell.length) out.push(inWords([...writes, ...fell.filter((a) => !writes.includes(a))]));
  if (opened.window && step.how !== 'cancelled') out.push(`a window opened${turn.after.windows.at(-1)?.name ? ` (${quoted(turn.after.windows.at(-1).name, 40)})` : ''}`);
  else if (opened.menu) out.push(`opened: ${opened.fresh.slice(0, 5).map((c) => c.words).join(', ')}`);
  else if (opened.form && step.how !== 'cancelled') out.push('a form opened');
  if (!samePage(turn.before, turn.after)) return `${[...out, `leads to ${wayOf(turn.after.url)}`, ...(turn.told ? [turn.told] : [])].join(', ')}${says1}`;
  if (now.pairs.length) out.push(now.pairs.slice(0, 2).map((p) => `${quoted(p.from.t, 40)} -> ${quoted(p.to.t, 40)}`).join(', '));
  else if (now.came.length && !opened.fresh.length) out.push(`came: ${now.came.slice(0, 2).map((l) => quoted(l.t, 50)).join(', ')}`);
  else if (now.gone.length && !opened.fresh.length) out.push(`gone: ${now.gone.slice(0, 2).map((l) => quoted(l.t, 50)).join(', ')}`);
  else if (!put && v[0] !== undefined && v[1] !== undefined && v[0] !== v[1]) out.push(`${named(v[0])} -> ${named(v[1])}`);
  if (wrote.length) out.push(`${quoted(wrote[0].words, 40)}: ${named(wrote[0].from)} -> ${named(wrote[0].to)}`);
  if (turn.before.url !== turn.after.url) out.push(`leads to ${wayOf(turn.after.url)}`);
  if (turn.told) out.push(turn.told);
  const quiet = markedIn(turn.before, turn.after, step) ? 'it is marked now' : step.open?.length && step.how === 'mouse' && !turn.after.windows.length ? 'what was open is closed' : controlIn(turn.before, step)?.chosen ? 'nothing: it is the chosen one already' : 'nothing';
  return `${out.join(', ') || quiet}${says1}`;
}
