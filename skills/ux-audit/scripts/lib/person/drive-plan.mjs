// Which controls `drive` uses, in what order and with what value, and what follows from what one of them opened. No browser here: a look at the page comes in as words.
import { shapeOf } from './controls.mjs';
import { kindOf, markFor } from './probe.mjs';

/* Words of a button that say what it does, in both languages. As little as possible hangs on them: what they miss is caught by the question that comes before the act, or by the look after it */
const WORDS = {
  leaves: /\b(sign|log)[\s-]?(out|off)\b|התנתק|התנתקות|להתנתק|יציאה מהמערכת|^יציאה$/i,
  pays: /^(pay|buy|check ?out|purchase|refund)\b|\bplace (the |my |your )?order\b|^(שלם|לשלם|לתשלום|קנה|קנייה|רכישה|לרכישה|לקופה|זיכוי)/i,
sends: /\b((e-?)?mail|sms|whatsapp)\b|\b(send|message|notify|text)\b.*\b(customers?|clients?|suppliers?|guests?|patients?|students?|tenants?|users?|members?|every(body|one)|all|link|message|invit\w+)\b|\bto (all|every)\b|^(invite|call|notify)\b|וואטסאפ|ווטסאפ|סמס|מסרון|במייל|(שלח|שליחת|לשלוח).*(ל?לקוח|הודע|מייל|ספק|קישור|לכולם|הזמנ)|הודעה ל|להודיע|לכל ה|^הזמן (משתמש|חבר)/i,
  erases: /\b(delete|remove|erase|trash|destroy|clear all|reset all|wipe)\b|מחק|מחיק|למחוק|הסר|הסרה|להסיר|אפס הכל|איפוס/i,
  closes: /\b(close|cancel|finish|complete|end|archive|reject|refuse|decline|approve|accept|confirm|lock|submit|deactivate|disable|block|void|stop|publish|ship|deliver|transfer|convert|merge)\b|סגור|סגיר|לסגור|בטל|ביטול|לבטל|סיים|סיום|לסיים|ארכיון|דחה|דחי|לדחות|סרב|סירוב|לסרב|אשר|אישור|לאשר|נעל|השבת|חסום|פרסם|העבר|מזג/i,
};
/* A person is shut out of the product, or told on: it is done to somebody and not to the record, and the product may have no way back. A customer, a job or a room that is blocked is a record. */
const SHUTS = /^(un)?(block|ban|suspend|mute|report|expel|kick( out)?|impersonate) ((the|this|that) )?(user|member)s?$|^(ל?חסום|חסימת|(ל|ביטול )חסימת|ל?השעות|השעיית|ל?השתיק|השתקת|דיווח על|לדווח על|ל?הרחיק|הרחקת) (את )?ה?(משתמש|חבר)(ת|ים|ות)?$/i;
export const shutsOut = (words) => SHUTS.test(String(words ?? '').trim());
const WAY_OUT = /^(cancel|close|dismiss|back|never ?mind|discard( changes)?|no|not now|exit|x|×|✕|✖|ביטול|בטל|סגור|סגירה|חזרה|חזור|לא|לא עכשיו)[.!]?$/i;
/* of these alone nobody expects that anything is kept */
const THROWS = /^(cancel|dismiss|never ?mind|discard( changes)?|no|ביטול|בטל|לא)[.!]?$/i;
const SAVES = /^(save|update|apply|ok|done|set|store|add|create|send|submit|post|confirm|continue|yes|שמור|שמירה|לשמור|עדכן|עדכון|לעדכן|אישור|אשר|לאשר|החל|הוסף|הוספה|להוסיף|צור|יצירה|ליצור|שלח|שליחה|לשלוח|סיום|כן|המשך|רשום|קבע)(?![\p{L}])/iu;
/** Words that say that a record is changed and kept, and not that something is only counted or shown. */
const KEEPS = /\b(save|update|set|assign|mark|add|pin|star|follow|open|reopen|start|hide|rename|move|tag|enable|turn on|turn off)\b|שמור|עדכן|קבע|סמן|הוסף|הצמד|פתח מחדש|שייך|שבץ|הפעל/i;
export const says = { out: (w) => WAY_OUT.test(w), throws: (w) => THROWS.test(w), saves: (w) => SAVES.test(w), keeps: (w) => KEEPS.test(w) || WORDS.closes.test(w) || WORDS.erases.test(w) };

export const EARLY = 0, EDIT = 1, ACT = 2, LATE = 3, LAST = 4;
const PRESSED = ['act', 'send', 'view'];
/** How late a control is used: what only shows, what edits, what acts, what closes, what erases. */
export function rankOf(c) {
  if (['field', 'tick', 'choice'].includes(c.kind)) return EDIT;
  if (WORDS.erases.test(c.words)) return c.part ? LATE : LAST;
  if (c.opens || c.kind === 'view') return EARLY;
  if (says.out(c.words) && c.form !== undefined) return ACT;
  return WORDS.closes.test(c.words) ? LATE : ACT;
}
/** Why this one is left alone, or null. */
export function whyNot(c, { last } = {}) {
  if (c.kind === 'file') return 'it asks for a file';
  if (c.secret) return 'it holds a secret';
  if (PRESSED.includes(c.kind)) {
    if (WORDS.leaves.test(c.words)) return 'it signs out';
    if (WORDS.pays.test(c.words)) return 'it pays';
    if (shutsOut(c.words)) return 'it shuts a person out of the product: by hand, and only one that the check made';
    if (WORDS.sends.test(c.words) || c.outside) return 'it sends to the outside';
  }
  if (c.off) return 'it cannot be pressed now';
  return !last && rankOf(c) === LAST ? 'it deletes: --last, or two records and more in --on' : null;
}

/** Which buttons may be pressed to keep a value that was put beside them: none that closes, erases, pays, sends or only leaves. */
export const saversOf = (look) => look.controls.filter((c) => ['act', 'send'].includes(c.kind) && c.own && !says.out(c.words) && rankOf(c) < LATE && !whyNot({ ...c, off: false })).map((c) => `${c.key}#${c.nth}`);
export const stepOf = (c, more = {}) => ({ how: 'mouse', key: c.key, nth: c.nth, words: c.words, kind: c.kind, rank: rankOf(c), ...(c.opens ? { opens: true } : {}), ...(c.folded ? { folded: true } : {}), ...(c.native ? { native: true } : {}), open: [], ...more });
const plain = (text) => String(text ?? '').trim().toLowerCase();

/** Is this the page of one record? There whatever is taken out of a row is a part of it, and in a list it is a record of its own. */
export function ofOne(url) {
  const u = new URL(url, 'http://x'), [route] = u.hash.slice(1).split('?'), named = (part) => part && shapeOf(`/${part}`) === '/#';
  return [u.pathname, route].some((path) => path.split('/').some(named)) || [...u.searchParams].some(([name, v]) => !/^(p|page|pg|offset|start|cursor)$/i.test(name) && named(v));
}

/** { steps, left }: what is used, in its order, and what is left alone and why. A link to another page and what belongs to the whole product are not spoken of. */
export function planOf(look, { only, last } = {}) {
  const one = ofOne(look.url);
  /* a link to the content is outside of the page until the keyboard comes to it, and one to the page that is open does nothing, and rightly */
  let own = look.controls.filter((c) => c.own && c.kind !== 'link' && c.win === undefined && !(c.kind === 'view' && (c.out || c.here))).map((c) => (one && c.row ? { ...c, part: true } : c));
  const nowhere = [];
  if (only?.length) {
    const all = own;
    own = [...new Set(only.flatMap((word) => {
      const exact = all.filter((c) => plain(c.words) === plain(word)), near = exact.length ? exact : all.filter((c) => plain(c.words).includes(plain(word)));
      if (!near.length) nowhere.push({ words: word, why: 'it does not stand on this page' });
      return near;
    }))];
    if (!own.length) throw new Error(`there is no control "${nowhere.map((n) => n.words).join('", "')}" on this page. There are: ${[...new Set(all.map((c) => c.words))].slice(0, 40).join(' | ')}`);
  }
  const steps = [], left = [...nowhere];
  /* of the choices that exclude each other, one that is not chosen says it for all */
  const groups = new Set(), alike = (c) => own.filter((x) => x.key === c.key);
  /* what is written into a form is saved by its button: the field is as late as that button is, and left alone with it */
  const sends = (c) => {
    if (!['field', 'tick', 'choice'].includes(c.kind) || c.form === undefined) return undefined;
    /* of several, the one that only sends: it may sleep until something is written, and the one that closes the record too is not what the field is for */
    const all = look.controls.filter((x) => x.kind === 'send' && x.form === c.form);
    return all.find((x) => rankOf(x) < LATE && !says.out(x.words) && !whyNot({ ...x, off: false }, { last })) ?? all[0];
  };
  for (const c of own) {
    const by = sends(c), late = by && whyNot(by, { last }), why = whyNot(c, { last }) ?? (late && !by.off ? late.replace(/^it (\w+s)/, 'what saves it $1') : null);
    if (why) { left.push({ words: c.words, key: c.key, why }); continue; }
    /* one form in each of many rows: the first says it for all, and the first that is not chosen already where they are choices */
    const same = alike(c), of = same.length;
    if (of > 2 && (same.find((x) => !x.chosen && !x.odd) ?? same[0]) !== c) continue;
    if (c.group) { if (c.v === 'yes' || groups.has(c.group)) continue; groups.add(c.group); }
    steps.push(stepOf(c, { ...(by && rankOf(by) >= LATE ? { rank: rankOf(by) } : {}), ...(of > 2 ? { of } : {}) }));
  }
  return { steps: steps.map((s, i) => [s, i]).sort(([a, i], [b, j]) => a.rank - b.rank || i - j).map(([s]) => s), left };
}

const day = (iso, more) => { const at = new Date(`${iso}T12:00:00Z`); at.setUTCDate(at.getUTCDate() + more); return at.toISOString().slice(0, 10); };
/** One ordinary other value for a field, never the one that stands there. `k` counts the tries of the table, so that no two are alike. */
export function ordinary(field, { n, k, today = new Date().toISOString().slice(0, 10) }) {
  const { v = '', min, max, maxlength } = field, kind = kindOf({ tag: field.tag, type: field.type, inputmode: field.inputmode, label: field.words, name: field.name, value: v }), hebrew = /[א-ת]/.test(v || field.words || '');
  const mark = markFor(hebrew ? 'א' : '', n, k), room = Number(maxlength) > 0 ? Number(maxlength) : Infinity, step = 1 + (k % 5);
  if (kind === 'number') {
    const by = Number(field.step) > 0 ? Number(field.step) : 1, now = Number(v.replace(/,/g, '')) || 0, least = min === undefined || min === '' ? 0 : Number(min), most = max === undefined || max === '' ? Infinity : Number(max);
    for (const to of [now + (step + 1) * by, now + by, now - by, least, most]) if (to >= least && to <= most && to !== now) return String(Math.round(to * 1000) / 1000);
    return String(now + by);
  }
  if (kind === 'date' || kind === 'moment' || kind === 'month') {
    const iso = kind === 'month' ? `${v || today.slice(0, 7)}-01`.slice(0, 10) : (v || today).slice(0, 10), to = kind === 'month' ? day(iso, 31 * step) : [day(iso, step), day(iso, -step)].find((d) => (!max || d <= max.slice(0, 10)) && (!min || d >= min.slice(0, 10))) ?? day(iso, step);
    return kind === 'month' ? to.slice(0, 7) : kind === 'moment' ? `${to}T${v.slice(11, 16) || '10:00'}` : to;
  }
  if (kind === 'time') { const [h, m] = (v || '10:00').split(':').map(Number), all = (h * 60 + m + step * 30) % 1440; return `${String(Math.floor(all / 60)).padStart(2, '0')}:${String(all % 60).padStart(2, '0')}`; }
  if (kind === 'mail') return `dana.${markFor('', n, k).toLowerCase()}@example.com`;
  if (kind === 'phone') return `050-0000${String(999 - ((n * 41 + k) % 400))}`;
  if (kind === 'link') return `https://example.com/${markFor('', n, k).toLowerCase()}`;
  /* what an earlier step wrote there is taken off first, or the name would grow from step to step */
  const base = v.trim().replace(/(^|\s)(Z[a-z]{3}|ז[א-ת]{3})$/, '') || (hebrew ? 'ניסיון' : 'Trial'), before = base.slice(0, Math.max(0, Math.min(room - mark.length - 1, 120))).trim();
  return `${before ? `${before} ` : ''}${mark}`.slice(0, room);
}

/** Is it the same page still? One that has a window or a tab in its address is. */
export const samePage = (a, b) => { const of = (url) => { const u = new URL(url); return `${u.origin}${u.pathname}${u.hash.split('?')[0].includes('/') ? u.hash.split('?')[0] : ''}`; }; return of(a.url) === of(b.url); };
const inWindow = (look) => look.controls.filter((c) => c.win !== undefined);
/** What stands there after a press and did not before: a window or a form (`form`), or a menu (`menu`), and the controls in it. One button in the place of the one that was pressed is its way back. */
export function openedBy(before, after, pressed) {
  if (!samePage(before, after)) return { window: false, fresh: [], form: false, menu: false };
  /* one more row of what stands there already is nothing that opened */
  const was = new Set(before.controls.filter((c) => !c.folded).map((c) => c.key));
  const window = after.windows.length > before.windows.length, fresh = window ? inWindow(after) : after.controls.filter((c) => c.own && !c.folded && !was.has(c.key));
  const fields = fresh.filter((c) => ['field', 'tick', 'choice'].includes(c.kind) && !c.menu);
  const swapped = fresh.length === 1 && pressed && !after.controls.some((c) => c.key === pressed.key && c.nth === (pressed.nth ?? 0));
  return { window, fresh, form: window || fields.length > 0, menu: !window && !fields.length && fresh.length > 0 && !swapped };
}

/** What is to be done after one control was used once: what it opened, the other way round, and the keyboard. */
export function afterStep(step, result, { judged, last } = {}) {
  const turn = result.turns?.at(-1), next = [], typed = turn?.saved && [turn.put ?? []].flat();
  /* where the button that keeps a value was what opened it, the value is put and the button pressed */
  const here = typed ? { key: turn.saved.key, nth: turn.saved.nth, words: turn.saved.words, kind: 'send', put: typed.map(({ key, nth, kind, to }) => ({ key, nth, kind, v: to })) } : { key: step.key, nth: step.nth, words: step.words, kind: step.kind, ...(step.folded ? { folded: true } : {}) };
  if (!turn || step.how !== 'mouse' || step.second) return [];
  const within = [], add = (c, more) => { if (!whyNot(c, { last })) within.push(stepOf(c, more)); }, asked = turn.asked.some((a) => a.kind === 'confirm');
  /* it was answered with "no" at first: whatever asks before it acts comes late */
  if (asked && !step.yes) return [{ ...step, yes: true, rank: Math.max(step.rank, LATE) }];
  const came = openedBy(turn.before, turn.after, step), open = [...step.open, here];
  if (came.form && (judged?.opened ?? true) && open.length <= 2 && !step.open.some((o) => o.form)) {
    const inside = open.map((o, i) => (i === open.length - 1 ? { ...o, form: true } : o)), outs = came.fresh.filter((c) => c.kind !== 'field' && says.out(c.words));
    const fields = came.fresh.some((c) => ['field', 'tick', 'choice'].includes(c.kind));
    /* the way there is pressed again for each of them, so the opener is the last of what is opened, and the step is of the opener */
    const filled = came.fresh.filter((c) => ['field', 'tick', 'choice'].includes(c.kind)).map(({ key, nth, kind, words, v, tag, type, name, min, max, maxlength, step: by, inputmode, win }) => ({ key, nth, kind, words, v, tag, type, name, min, max, maxlength, step: by, inputmode, win })), leave = { ...step, how: 'cancelled', open, fields: filled, window: came.window };
    for (const c of outs) next.push({ ...leave, out: c.words, by: { key: c.key, nth: c.nth } });
    for (const out of ['Escape', 'beside', 'back']) if (came.window || out === 'Escape') next.push({ ...leave, out });
    const acts = came.fresh.filter((c) => ['act', 'send'].includes(c.kind) && !outs.includes(c)), sends = acts.find((c) => says.saves(c.words)) ?? acts.find((c) => c.kind === 'send');
    /* what the window is there for comes last: it may close the record */
    for (const c of [...acts.filter((x) => x !== sends), ...acts.filter((x) => x === sends)]) add(c, { open: inside, rank: Math.max(rankOf(c), step.rank === EARLY ? ACT : step.rank), ...(c === sends && fields ? { fields: filled } : {}) });
  } else if (came.menu && step.open.length < 1) for (const c of came.fresh) if (['act', 'send', 'tick', 'choice'].includes(c.kind)) add(c, { open, item: true, rank: Math.max(rankOf(c), step.rank) });
  /* where another button stands in its place now, the key is tried on whichever of the two stands there */
  const back = thereAndBack(step, turn), swap = back[0]?.turns.find((t) => t.ref)?.ref;
  return [...next, ...back, ...keyOf(step, judged).map((s) => (swap ? { ...s, swap } : s)), ...within];
}
/** What can be undone is undone and done again: a tick, a choice, or a button that another one took the place of ("Close", and then "Open again"). */
function thereAndBack(step, { before, loaded }) {
  const it = (look) => look.controls.find((c) => c.key === step.key && c.nth === step.nth), vOf = (look) => it(look)?.v, [v0, v1] = [vOf(before), vOf(loaded)], ref = ({ key, nth, words, kind }) => ({ key, nth, words, kind });
  /* one of several that exclude each other is undone by choosing the one that stood before it */
  const { group, form } = it(before) ?? {}, stood = group !== undefined && before.controls.find((c) => c.group === group && c.form === form && c.v === 'yes');
  if (group !== undefined) return stood && v0 === 'no' && v1 === 'yes' ? [{ ...step, how: 'twice', turns: [{ ref: ref(stood) }, { ref: ref(step) }] }] : [];
  if (v0 !== undefined && v1 !== undefined && v1 !== v0 && step.kind !== 'field' && step.kind !== 'view' && !step.opens) return [{ ...step, how: 'twice', turns: step.kind === 'choice' && step.native ? [{ v: v0 }, { v: v1 }] : [{}, {}] }];
  if (step.kind !== 'act' || step.open.length || v0 !== undefined || loaded.controls.some((c) => c.key === step.key && c.nth === step.nth)) return [];
  const had = new Set(before.controls.map((c) => c.key)), fresh = loaded.controls.filter((c) => c.own && !c.folded && !c.off && c.kind === 'act' && !had.has(c.key)), [other] = fresh;
  if (fresh.length !== 1 || whyNot(other)) return [];
  /* the third time leaves it as it was before the first, so that the keyboard finds it there. What took its place may be what closes the record, and is as late then */
  return [{ ...step, how: 'twice', rank: Math.max(step.rank, rankOf(other)), turns: [{ ref: ref(other) }, { ref: ref(step) }, { ref: ref(other) }] }];
}
/** The same by the keyboard. A native list of choices and a field to write in are of the keyboard anyway. */
export function keyOf(step, judged) {
  if (step.kind === 'field' || (step.kind === 'choice' && step.native) || step.fields) return [];
  const keys = step.kind === 'tick' ? ['Space'] : step.native && step.kind !== 'send' && judged?.effect?.writes.length ? ['Enter'] : step.native ? ['Enter'] : ['Enter', 'Space'];
  return keys.map((press) => ({ ...step, how: 'key', press, mouse: judged?.effect ?? { writes: [] } }));
}

const idOf = (s) => `${s.key}#${s.nth ?? 0} ${s.how} ${s.press ?? ''} ${s.out ?? ''}`;
/** The queue with what follows from the last step in it, in its order. A menu that was opened brings what the page showed already while it was closed: that is used once. */
export function queueWith(queue, next, done) {
  const used = new Set([...queue, ...done].map(idOf)), had = new Set(), late = (s) => (s.second ? -1 : s.rank);
  return [...next.filter((s) => !s.item || !used.has(idOf(s))), ...queue].map((s, i) => [s, i]).sort(([a, i], [b, j]) => late(a) - late(b) || i - j).map(([s]) => s).filter((s) => {
    const id = `${idOf(s)} ${s.yes ?? ''} ${s.second ?? ''} ${s.open.map((o) => `${o.key}#${o.nth}`)}`;
    return !had.has(id) && !!had.add(id);
  });
}
/** How many of the first steps may go to the browser in one call: alike in how late they come, and none that is asked about, closes something or is tried again. */
export function inOneGo(queue, most) {
  const alone = (s) => s.alone || s.second || s.yes || s.rank >= LATE, other = queue.findIndex((s) => alone(s) || s.rank !== queue[0].rank);
  return Math.max(1, Math.min(most, other < 0 ? queue.length : other));
}
