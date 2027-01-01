// What two members do on one record, for `meet`: the acts that its pages offer, which of them the first one does and which the second, in what order, and what is put into a field.
import { shutsOut } from './drive-plan.mjs';
import { kindOf, markFor } from './probe.mjs';

/* the least that hangs on words, in both languages: what ends a record comes last, because after it there is nothing more to do on that one */
const TAKES = /\b(delete|remove|cancel|discard|destroy|void|erase)\b|מחיק|למחוק|ביטול|לבטל|הסר/i, ENDS = /\b(close|lock|finish|complete|archive|end|done|resolve|reject|refuse|decline|deny|deliver(ed)?|approve)\b|סגיר|לסגור|נעיל|לנעול|סיום|סיימ|לסיים|ארכיון|לארכב|דחי|לדחות|סירוב|לסרב|מסרתי|אישור|לאשר/i, ADDS = /\b(add|send|write|note|comment|message|save)\b|הוספ|להוסיף|שליח|לשלוח|הערה|הודעה|שמיר|לשמור/i;
/** 0: it adds, 1: nobody knows, 2: it ends the record, 3: it takes it away. */
export const rankOf = (words) => (TAKES.test(words) ? 3 : ENDS.test(words) ? 2 : ADDS.test(words) ? 0 : 1);
/* what is of the visit, or of what is shown, and not of the record */
const NOT_OF_IT = /^(sign|log) ?(out|in|off)\b|^(search|find|filter|sort|print|export|download|help|copy|share|back|undo|refresh|reload|language|show|view|preview|next|previous|theme)\b|^(יציאה|התנתק|חיפוש|לחפש|סינון|הדפס|ייצוא|הורד|עזרה|העתק|שיתוף|חזרה|להציג|הצג|לנסות שוב|הבא|הקודם)/i;
/* what shows a form in the place of what stands there */
const EDITS = /^(edit|rename|change|modify|update)\b|עריכ|לערוך|לשנות|שינוי/i, LOCKS = /\block\b|נעיל|לנעול/i, LEAVES = /^(cancel|close|dismiss|back|discard|no|not now|×|✕|x|ביטול|לא|חזרה|סגירה|סגור)$/i;
const plain = (t) => String(t ?? '').replace(/\s+/g, ' ').trim().toLowerCase();

/* of the fields of a form: the first ones are those in which a mark of ours is seen again */
const ORDER = ['text', 'long', 'number', 'choice', 'date', 'moment', 'time', 'link', 'mail', 'phone', 'month', 'tick'];
const fieldOf = (c) => ({ ...c.field, label: c.words, name: c.field?.name ?? '' });
export const kindIn = (c) => (c.kind === 'tick' ? 'tick' : kindOf(fieldOf(c)));
const canPut = (c) => !!c.field && !c.off && ORDER.includes(kindIn(c)) && c.field.type !== 'radio';
const WRITTEN = ['text', 'long', 'number', 'date', 'moment', 'time', 'link', 'mail', 'phone', 'month'];

const act = (how, c, more = {}) => ({ id: [c.page, how, more.send?.key ?? '', c.key].join(' '), page: c.page, how, key: c.key, words: c.words === '*' && c.like?.length ? c.like[0] : c.words, rank: rankOf(more.send?.words ?? c.words), ...(c.menu ? { menu: c.menu } : {}), ...(c.group !== undefined ? { group: c.group } : {}), ...(c.writes ? { writes: true } : {}), ...more });
/** The buttons that may show a form or a menu that is not on the page yet: what they open is looked at before anybody meets. */
export const openersOf = (controls) => controls.filter((c) => c.kind === 'act' && !c.shell && !c.off && !c.folded && !c.menu && c.place !== 'nav' && !c.writes && rankOf(c.words) < 2 && !NOT_OF_IT.test(c.words) && !controls.some((f) => f.sentBy === c.i && f.page === c.page)
  && ((c.opens && !controls.some((x) => x.menu && plain(x.menu) === plain(c.words))) || EDITS.test(c.words) || /edit|pencil|rename/i.test(c.nameless ?? ''))).slice(0, 6);
/**
 * The acts of the pages of a record. `save`: one field of a form that is filled, and its button; `make`: a form with nothing in it, filled and sent; `press`: a button; `set`: a field
 * that no button sends. Of the shell of the product, and of what cannot be used, nothing; but a button that wakes up once something is written is one of its form.
 * `opened`: [{ by: { key, n, words, page }, controls }], what stands there only after a button was pressed: a form in the place of a title, or a menu. Its acts have `open`.
 */
export function actsOf(controls, opened = []) {
  const inside = opened.flatMap(({ by, controls: list }) => {
    const choices = list.filter((c) => ['choice', 'tick'].includes(c.kind) && !c.field && !c.off), acts = actsOf(list.map((c) => ({ ...c, menu: undefined, folded: undefined }))).filter((a) => !LEAVES.test(a.words) && !(choices.length && a.how === 'set'));
    const with_ = (a, more = {}) => ({ ...a, id: `${a.id} < ${by.key}${by.n ?? ''}${more.pick ? ' another' : ''}`, open: by, ...more }), forms = acts.filter((a) => ['save', 'make'].includes(a.how));
    /* of a menu one choice, and another one for the second */
    const [item] = choices.length ? choices.map((c) => ({ ...act('press', c), words: 'one of them', rank: 1 })) : [], buttons = acts.filter((a) => a.how === 'press').slice(0, forms.length ? 0 : 2);
    return [...forms.map((a) => with_(a)), ...(forms.length ? [] : item ? [with_(item, { item: true, pick: 0 }), with_(item, { item: true, pick: 1 })] : buttons.length ? buttons.map((a) => with_(a)) : acts.filter((a) => a.how === 'set').slice(0, 1).map((a) => with_(a)))];
  });
  const known = new Set(opened.map((o) => `${o.by.page}|${o.by.key}|${o.by.n ?? 0}`)), sleeping = (c) => ['send', 'act'].includes(c.kind) && controls.some((f) => f.sentBy === c.i && f.page === c.page && canPut(f));
  const out = [...inside], mine = controls.filter((c) => !c.shell && (!c.off || sleeping(c)) && c.place !== 'nav' && !known.has(`${c.page}|${c.key}|${c.n ?? 0}`));
  for (const c of mine) {
    if (['send', 'act'].includes(c.kind) || c.deed) {
      if (NOT_OF_IT.test(c.words) || shutsOut(c.words)) continue;
      const fields = mine.filter((f) => f.sentBy === c.i && f.page === c.page), can = fields.filter(canPut), written = can.filter((f) => WRITTEN.includes(kindIn(f)));
      const send = { key: c.key, words: c.words, ...(c.menu ? { menu: c.menu } : {}), ...(c.off ? { off: true } : {}) }, filled = written.filter((f) => String(f.field.value).trim());
      /* an opener whose menu is known is no act of its own */
      if (!fields.length) { if (!(c.opens && mine.some((x) => x.menu && plain(x.menu) === plain(c.words)))) out.push(act('press', c)); continue; }
      if (!can.length) { out.push(act('press', c)); continue; }
      /* a name that stands there is of a record that is changed; a day or a number may be a usual one for a new thing */
      if (!written.length || filled.length * 2 >= written.length || filled.some((f) => ['text', 'long', 'mail', 'phone'].includes(kindIn(f)))) for (const f of can.slice().sort((a, b) => ORDER.indexOf(kindIn(a)) - ORDER.indexOf(kindIn(b)))) out.push({ ...act('save', f, { send, form: c.key }), field: f, holds: fields.map((x) => x.key) });
      else {
        /* what ends the record without asking for a word is pressed so by most people */
        if (!c.off && rankOf(c.words) > 1 && !can.some((f) => f.field.required)) out.push(act('press', c));
        out.push({ ...act('make', c, { form: c.key, ...(c.off ? { off: true } : {}) }), fill: can });
      }
      continue;
    }
    /* of forms that stand in every row the button is read once: what is like a field of the first row is sent as well */
    const sent = c.sentBy !== undefined || (c.n > 0 && controls.some((x) => x.key === c.key && x.page === c.page && x.sentBy !== undefined));
    if (['field', 'choice', 'tick'].includes(c.kind) && !sent && canPut(c) && !/search|חיפוש/i.test(`${c.words} ${c.field.type}`)) out.push({ ...act('set', c), field: c });
  }
  const seen = new Set();
  return out.filter((a) => !seen.has(a.id) && seen.add(a.id));
}

const PLAYED = { save: 0, set: 1, make: 1, follow: 1, tick: 2, press: 2 };
/* of what the first one does: what is changed in place, a choice, what is added, what nobody knows, and then what ends it */
const inFirst = (list) => list.map((a, i) => ({ a, i, at: a.item ? 0.5 : a.how === 'save' && a.rank < 2 ? a.rank / 10 : a.rank > 1 ? 10 + a.rank + (LOCKS.test(a.words) ? 0.5 : a.how === 'make' ? 0.2 : 0) : 1 + a.rank + PLAYED[a.how] / 10 })).sort((x, y) => x.at - y.at || x.i - y.i).map(({ a }) => a);
const inTurn = (list) => list.slice().sort((a, b) => a.rank - b.rank || PLAYED[a.how] - PLAYED[b.how]);
const formsOf = (acts) => [...new Set(acts.filter((a) => a.how === 'save').map((a) => a.page + a.form))].map((form) => acts.filter((a) => a.how === 'save' && a.page + a.form === form));
/** The acts that these words mean: by the button, by the field, or by the menu. */
function meant(acts, words) {
  const out = [];
  for (const word of words) {
    const says = (a) => [a.words, a.send?.words, a.menu && `${a.menu} > ${a.words}`].filter(Boolean).map(plain), exact = acts.filter((a) => says(a).includes(plain(word))), near = exact.length ? exact : acts.filter((a) => says(a).some((w) => w.includes(plain(word))));
    if (!near.length) throw new Error(`there is no "${word}" to do there. There are: ${[...new Set(acts.map((a) => (a.send ? `${a.send.words} (${a.words})` : a.words)))].join(' | ') || 'none'}`);
    out.push({ word, found: near });
  }
  return out;
}
/** Who does what: [{ first, thens }], and in `spare` those that wait in the line behind, for a first one that turns out to do nothing. `ben` and `ann`: what each of the two can do there. `records`: how many there are, because what ends a record uses it up. */
export function planOf({ ben, ann, does, then, most = 30, records = Infinity }) {
  const byField = (list, word) => list.some((a) => plain(a.words) === plain(word));
  let firsts, behind = [];
  /* what stands in the page of the list as well is of the parent, and a bar over a text only writes into it */
  /* the same button, pressed as it stands and with its form filled */
  const twin = (list, a) => a.how === 'make' && list.some((x) => x.how === 'press' && x.key === a.key && x.page === a.page && x.open?.key === a.open?.key);
  const least = (a) => a.aside || a.writes, forms = (list) => formsOf(list).sort((x, y) => !!y[0].open - !!x[0].open);
  if (does?.length) firsts = meant(ben, does).flatMap(({ word, found }) => (byField(found, word) ? found.filter((a) => plain(a.words) === plain(word)).slice(0, 1) : [...formsOf(found).map((f) => f[0]), ...found.filter((a) => a.how !== 'save')]));
  else {
    const own = ben.filter((a) => !a.list && !least(a) && !twin(ben, a)), some = (how, n) => own.filter((a) => a.how === how).slice(0, n), presses = own.filter((a) => a.how === 'press' && !a.item), items = own.filter((a) => a.item && !a.pick);
    const all = [...forms(own).map((f) => f[0]), ...own.filter((a) => a.how !== 'save' && !a.pick), ...ben.filter((a) => !a.list && !least(a) && twin(ben, a))];
    firsts = inFirst([...forms(own).slice(0, 2).map((f) => f[0]), ...items.slice(0, 1), ...some('set', 1), ...inTurn(own.filter((a) => a.how === 'make')).filter((a, i, all) => i === all.findIndex((x) => (x.rank < 2) === (a.rank < 2))), ...[1, 2, 3, 0].flatMap((r) => presses.filter((a) => a.rank === r).slice(0, 2))]).slice(0, 8);
    /* what adds may close too, but nobody would say so: only what surely ends comes after what nobody knows */
    behind = [...inFirst(all.filter((a) => !firsts.includes(a))), ...ben.filter((a) => a.aside && !a.list), ...ben.filter((a) => a.writes && !a.aside && !a.list)];
    while (firsts.length < 4 && behind.some((a) => a.aside)) firsts.push(...behind.splice(behind.findIndex((a) => a.aside), 1));
  }
  const wanted = then?.length ? meant(ann, then) : null, all = wanted ? [...new Set(wanted.flatMap((w) => w.found))] : ann, named = new Set((wanted ?? []).filter((w) => byField(w.found, w.word)).flatMap((w) => w.found));
  /* the second one ends the record only where that is asked for, or where there are records enough (after a button of the first one that record is used up as it is); and an old list says something else than the record only once that was ended or taken away */
  const ends = firsts.filter((a) => a.rank > 1), spare = (first, a) => wanted || (a.list ? !ends.length || first.rank > 1 : first.rank > 1 || !['press', 'make'].includes(a.how) || a.rank < 2 || (records > 3 && (first.how === 'press' || (first === firsts[0] && (a.rank < 3 || records > 5)))));
  const enough = all.filter((a) => !least(a)).length > 3, sameMenu = (a, first) => a.open?.key === first.open?.key && a.open?.page === first.open?.page, oneItem = all.find((a) => a.item);
  const pairs = (first) => {
    const saves = formsOf(all).flatMap((form) => {
      const same = form.find((a) => a.key === first.key), other = form.find((a) => a !== same);
      const asked = form.filter((a) => named.has(a)), both = asked.length ? asked : same ? [same, ...(other ? [other] : [])] : form.slice(0, 1);
      /* a form that was open while the record changed holds what was there before: of the form that the first one used, that is played as well */
      return first.open && first.how === 'save' && form[0].page === first.page && form[0].form === first.form && form[0].open?.key === first.open.key ? [...both, { ...both.at(-1), id: `${both.at(-1).id} early`, early: true }] : both;
    });
    const others = all.filter((a) => a.how !== 'save' && (wanted || (!(enough && least(a)) && (!twin(all, a) || a.key === first.key))) && (!a.item || (first.item ? sameMenu(a, first) : a === oneItem)));
    /* the same button comes first: after another act of hers it may be offered again, and then nothing is known of it */
    const again = (a) => (a.how === 'press' && a.key === first.key ? 0 : 1);
    return { first, thens: inTurn([...saves, ...others].filter((a) => spare(first, a))).sort((a, b) => again(a) - again(b)) };
  };
  const out = firsts.map(pairs).filter((r) => r.thens.length);
  /* no more than were asked for: of each list the least telling goes first, and one always stays */
  /* what ends the record tells most after the first of all, and after what ends it as well; a note after that is the heaviest of what adds */
  const tells = (r, a) => (a.key === r.first.key || a.early ? 6 : a.how === 'save' ? 5 : a.how === 'make' ? 4 : 0) + (r.first.rank > 1 || r === out[0] ? a.rank * 2 : a.rank ? 1 : 0) + (a.list ? 1 : 0);
  while (out.reduce((n, r) => n + r.thens.length, 0) > most) {
    const r = out.reduce((x, y) => (y.thens.length >= x.thens.length ? y : x));
    if (r.thens.length === 1) { out.splice(out.length - 2 >= 0 ? out.length - 2 : 0, 1); continue; }
    r.thens.splice(r.thens.indexOf(r.thens.reduce((x, y) => (tells(r, y) <= tells(r, x) ? y : x))), 1);
  }
  out.spare = behind.map(pairs).filter((r) => r.thens.length).map((r) => ({ ...r, thens: r.thens.slice(0, 6) }));
  return out;
}

const day = (iso, more) => { const at = new Date(`${iso}T12:00:00Z`); at.setUTCDate(at.getUTCDate() + more); return at.toISOString().slice(0, 10); };
const minute = (time, more) => { const [h, m] = time.split(':').map(Number), at = (h * 60 + m + more + 1440) % 1440; return `${String(Math.floor(at / 60)).padStart(2, '0')}:${String(at % 60).padStart(2, '0')}`; };
/** The value that is put into a field the `n`th time: never the one that stands there, and each time another one. Null where there is none. */
export function valueFor(c, n, on = new Date().toISOString().slice(0, 10)) {
  const f = c.field, kind = kindIn(c), is = String(f.value ?? ''), mark = markFor(is || (f.rtl ? 'א' : ''), Math.floor(n / 300) + 3, n), room = Number(f.maxlength) > 0 ? Number(f.maxlength) : Infinity;
  if (kind === 'tick') return is === 'yes' ? 'no' : 'yes';
  if (kind === 'choice') { const open = (f.options ?? []).filter((o) => !o.off && o.value !== '' && o.value !== is); return open.length ? open[(n - 1) % open.length].value : null; }
  if (kind === 'number') {
    const now = Number(is.replace(/[,\s]/g, '') || f.min || 0), step = Number(f.step) > 0 ? Number(f.step) : 1, up = now + step * n, less = now - step * n;
    if (is && less >= Math.max(Number(f.min ?? 1), now / 2)) return String(less);
    if (f.max === undefined || f.max === '' || up <= Number(f.max)) return String(up);
    /* there is a most: round and round between the least and it, the nearest below first */
    const low = f.min !== undefined && f.min !== '' ? Number(f.min) : Math.min(1, now), below = Math.max(0, Math.floor((now - low) / step)), above = Math.max(0, Math.floor((Number(f.max) - now) / step));
    if (!below && !above) return null;
    const at = (n - 1) % (below + above);
    return String(at < below ? now - step * (at + 1) : now + step * (at - below + 1));
  }
  /* the same day of another week: on the day after many places are closed */
  const today = on, weeks = 7 * (1 + ((n - 1) % 12));
  if (kind === 'date') { const up = day(is || today, weeks); return f.max && up > f.max ? day(is || today, -weeks) : up; }
  if (kind === 'moment') return is ? `${day(is.slice(0, 10), weeks)}${is.slice(10)}` : `${day(today, weeks)}T10:00`;
  if (kind === 'time') return minute(is || '10:00', 5 * n);
  if (kind === 'month') return day(`${is || today.slice(0, 7)}-15`, 30 * n).slice(0, 7);
  if (kind === 'mail') return is.includes('@') ? is.replace('@', `.${mark.toLowerCase()}@`) : `meet${markFor('', 3, n).toLowerCase()}@example.com`;
  if (kind === 'phone') { const end = String(100 + (n % 900)); return is.replace(/\D/g, '').length >= 9 ? `${is.slice(0, -3)}${end}` : `050-0000${end}`; }
  if (kind === 'link') return is ? `${is.replace(/\/$/, '')}/${mark.toLowerCase()}` : `https://example.com/${mark.toLowerCase()}`;
  return is.trim() ? `${is.slice(0, Math.max(0, room - mark.length - 1))} ${mark}`.trim() : mark.slice(0, room);
}
/** An act in the words of a person. */
export function actInWords(a, typed) {
  const put = typed === undefined || typed === null ? '' : ` "${typed}"`, where = a.menu ? `in "${a.menu}" ` : '';
  if (a.item) return `choose${put || (a.pick ? ' another one' : ' one')} in "${a.open.words}"`;
  if (a.open) return `${a.early ? `with "${a.open.words}" open from before` : `open "${a.open.words}"`}, ${actInWords({ ...a, open: undefined }, typed)}`;
  return { save: `put${put || ' another value'} into "${a.words}" and press "${a.send?.words}"`, set: `${where}put${put || ' another value'} into "${a.words}"`, make: `fill the form and press "${a.words}"`, press: `${where}press "${a.words}"`, follow: `press the row of the record`, tick: `tick the box of the record and press "${a.then ?? 'what comes'}"` }[a.how];
}
