// A form against its limits: which other value each field is given, and what came of it. No browser here: what the page did comes in as words (form-page.mjs).
// Two signs have to agree before a line is hard: what the server and the page said, and what stands there when it is opened again. Where they do not, or where one
// of them was not seen, the line is weak: a false hard one costs whoever reads it ten looks.

/* a number that is a name: nobody counts with it */
const CODED = /code|zip|post|card|cvv|\bid\b|passport|licen|serial|קוד|מיקוד|כרטיס|ת"ז|תעודת|דרכון|רישיון/i;
const PHONE = /phone|mobile|\btel\b|cell|טלפון|נייד/i, MAIL = /e-?mail|מייל|דוא/i, NAMED = /name|title|subject|label|שם|כותרת|נושא/i;

/** The kind of a field, by its type and by what it says of itself. A price in an ordinary field is a number too. */
export function kindOf({ tag, type, inputmode, label = '', name = '', value = '', secret }) {
  if (secret || type === 'password') return 'secret';
  if (tag === 'select') return 'choice';
  const plain = { number: 'number', range: 'number', date: 'date', 'datetime-local': 'moment', month: 'month', time: 'time', week: 'other', email: 'mail', tel: 'phone', url: 'link', checkbox: 'tick', radio: 'one', file: 'file', color: 'other' }[type];
  if (plain) return plain;
  if (MAIL.test(name) || MAIL.test(label)) return 'mail';
  if (PHONE.test(name) || PHONE.test(label)) return 'phone';
  if (/^(numeric|decimal)$/.test(inputmode ?? '') || (/^\d{1,7}([.,]\d+)?$/.test(value) && !/^0\d/.test(value) && !CODED.test(`${name} ${label}`))) return 'number';
  return tag === 'textarea' ? 'long' : 'text';
}

const day = (iso, more) => { const at = new Date(`${iso}T12:00:00Z`); at.setUTCDate(at.getUTCDate() + more); return at.toISOString().slice(0, 10); };
const minute = (time, more) => { const [h, m] = time.split(':').map(Number), at = Math.min(23 * 60 + 59, Math.max(0, h * 60 + m + more)); return `${String(Math.floor(at / 60)).padStart(2, '0')}:${String(at % 60).padStart(2, '0')}`; };
const given = (v) => v !== undefined && v !== null && v !== '';
const long = (n, mark) => (mark.length < n ? mark + 'x'.repeat(n - mark.length) : 'x'.repeat(n));
const signed = (text, mark) => (mark ? `${text} ${mark}` : text);

/** The other values of one field, the most telling first: [in words, what is typed]. `mark` goes into those that have letters, so that the record is known again. */
function valuesOf(field, { mark = '', other } = {}) {
  const { kind, value = '', min, max, maxlength, options = [] } = field, out = [], add = (name, typed) => { if (typed !== value && !out.some(([, t]) => t === typed)) out.push([name, typed]); };
  const most = Number(maxlength) > 0 ? Number(maxlength) : null, lengths = () => { if (most) { add(`the most, ${most}`, long(most, mark)); add(`one more than the most, ${most + 1}`, long(most + 1, mark)); } else add('300 letters', long(300, mark)); };
  const isPair = other && given(other.value) && given(value);
  if (kind === 'number') {
    add('nothing', '');
    add('below zero', '-1');
    add('a comma', '1,500');
    if (given(max)) { add(`the most, ${max}`, String(max)); add(`one more than the most, ${max}`, String(Number(max) + 1)); }
    if (given(min)) add(`one less than the least, ${min}`, String(Number(min) - 1));
    add('zero', '0');
    add('a part', '12.5');
    add('letters', 'abc');
    add('a very large one', '999999999999');
  } else if (['date', 'moment', 'month', 'time'].includes(kind)) {
    const cut = (iso) => (kind === 'month' ? iso.slice(0, 7) : kind === 'moment' ? `${iso}T${value.slice(11) || '10:00'}` : iso), whole = (v) => (kind === 'month' ? `${v}-15` : v.slice(0, 10));
    add('nothing', '');
    if (isPair) {
      const [name, by] = other.first ? ['an end before its beginning', -1] : ['a beginning after its end', 1];
      add(name, kind === 'time' ? minute(other.value, by * 30) : cut(day(whole(other.value), by * (kind === 'month' ? 31 : 1))));
    }
    if (kind !== 'time') {
      if (given(max)) add(`one more than the most, ${max}`, cut(day(whole(max), kind === 'month' ? 31 : 1)));
      if (given(min)) add(`one less than the least, ${min}`, cut(day(whole(min), kind === 'month' ? -31 : -1)));
      add('long past', cut('1950-01-01'));
      add('far ahead', cut('2199-12-31'));
    }
  } else if (kind === 'choice') {
    const open = options.filter((o) => !o.off), empty = open.find((o) => o.value === '' || o.value === '0' && /^[^\p{L}\p{N}]*$/u.test(o.text));
    if (empty) add('nothing', empty.value);
    const others = open.filter((o) => o !== empty && o.value !== value);
    for (const o of others.length > 2 ? [others[0], others.at(-1)] : others) add(`another choice: ${o.text}`, o.value);
  } else if (kind === 'one') {
    for (const o of options.filter((x) => !x.off && x.value !== value).slice(0, 2)) add(`another choice: ${o.text}`, o.value);
  } else if (kind === 'tick') add(value === 'yes' ? 'not ticked' : 'ticked', value === 'yes' ? 'no' : 'yes');
  else if (kind === 'mail') {
    add('nothing', '');
    add('no @ in it', signed('dana', mark).replace(' ', '.'));
    add('only spaces', '   ');
    add('spaces around', `  ${value || 'dana@example.com'}  `);
    lengths();
  } else if (kind === 'phone') {
    const digits = (value || '050-0000123').replace(/\D+$/, '');
    add('nothing', '');
    add('letters', 'abc');
    add('a digit missing', digits.slice(0, -1));
    add('a digit too many', `${digits}9`);
    add('only spaces', '   ');
  } else if (['text', 'long', 'link'].includes(kind)) {
    add('nothing', '');
    add('only spaces', '   ');
    lengths();
    add('signs of code', signed('<b>x</b> & "y" \'z\'', mark));
    add('spaces around', `  ${signed((value || 'Dana Example').trim(), mark)}  `);
    add('another alphabet', signed('Zoë Łucja שלום 😀', mark));
  }
  return out;
}

const DATES = ['date', 'moment', 'month', 'time'];
/** The field that a date goes with: the one of its kind right before it or after it in the form, where they stand in their order. */
function pairOf(fields, field) {
  if (!DATES.includes(field.kind) || !given(field.value)) return undefined;
  const all = fields.filter((f) => f.kind === field.kind && given(f.value)), at = all.indexOf(field);
  /* the first and the second of each two: a table of hours has seven of them */
  const mate = all[at % 2 ? at - 1 : at + 1];
  if (!mate) return undefined;
  return at % 2 ? (mate.value <= field.value ? { value: mate.value, first: true } : undefined) : (field.value <= mate.value ? { value: mate.value, first: false } : undefined);
}

export const canTry = (field) => !field.off && !['secret', 'file', 'other'].includes(field.kind);

/** What is tried, a turn to each field and the most telling first. `only`: words of the fields that are wanted. */
export function toTry(fields, { most = 40, only } = {}) {
  const open = fields.filter(canTry);
  const plain = (text) => String(text ?? '').trim().toLowerCase();
  const wanted = !only?.length ? open : only.flatMap((word) => {
    const found = open.filter((f) => [f.key, f.label, f.name].some((x) => plain(x) === plain(word))), near = found.length ? found : open.filter((f) => [f.key, f.label, f.name].some((x) => plain(x).includes(plain(word))));
    if (!near.length) throw new Error(`there is no field "${word}" to try. There are: ${open.map((f) => f.key).join(' | ')}`);
    return near;
  });
  /* where one row stands after another, all of the first row before the same fields of the others */
  const twin = (field) => fields.some((f) => f.kind === field.kind && field.key.replace(/ \(\d+\)$/, '') === f.key && f !== field), all = [...new Set(wanted)], out = [];
  for (const some of [all.filter((f) => !twin(f)), all.filter(twin)]) {
    const lists = some.map((field) => valuesOf(field, { other: pairOf(fields, field) }).map(([name, typed]) => ({ key: field.key, name, typed })));
    for (let i = 0; lists.some((l) => i < l.length); i += 1) for (const list of lists) if (i < list.length) out.push(list[i]);
  }
  return out.slice(0, most);
}

/* letters that make no word, so that nothing else on a page holds them by chance */
const LETTERS = { latin: 'bcdfghjklmnpqrstvwxz', hebrew: 'גדזחטכלמנסעפצקרשת' };
/** The word that makes the record of one step known again, in the letters of the name that it is added to. */
export function markFor(value, probe, step) {
  const letters = /[א-ת]/.test(value) ? LETTERS.hebrew : LETTERS.latin, n = letters.length, at = (i) => letters[i % n];
  const word = `${letters === LETTERS.latin ? 'z' : 'ז'}${at(probe)}${at(Math.floor(step / n))}${at(step)}`;
  return letters === LETTERS.latin ? word[0].toUpperCase() + word.slice(1) : word;
}
/** The field that says who or what a record is. */
export const nameField = (fields) => { const free = fields.filter((f) => f.kind === 'text' && !f.off && given(f.value) && !given(f.list)); return free.find((f) => NAMED.test(f.name ?? '') || NAMED.test(f.label)) ?? free[0] ?? null; };

/** For a form that makes a record: a name, a mail and a phone of its own for each step. A second one alike may be refused for being there already, and that says nothing of the value. */
export function tagged(fields, probe, step) {
  const named = nameField(fields), mark = markFor(named?.value ?? '', probe, step), values = {}, marks = [], unsure = [];
  if (named) { const room = Number(named.maxlength) > 0 ? Number(named.maxlength) - mark.length - 1 : Infinity; values[named.key] = `${named.value.slice(0, Math.max(0, room))} ${mark}`.trim(); marks.push(mark); }
  for (const f of fields) {
    if (f.off || !given(f.value) || f === named) continue;
    if (f.kind === 'mail' && f.value.includes('@')) values[f.key] = f.value.replace('@', `.${markFor('', probe, step).toLowerCase()}@`);
    else if (f.kind === 'phone' && f.value.replace(/\D/g, '').length >= 9) {
      /* counted down from the end: the samples of a product begin at the beginning */
      const digits = [...String(999 - ((probe * 41 + step) % 400))];
      values[f.key] = [...f.value].reverse().map((c) => (/\d/.test(c) && digits.length ? digits.pop() : c)).reverse().join('');
      unsure.push(values[f.key]);
    } else continue;
    marks.push(values[f.key]);
  }
  return { mark, named: named?.key ?? null, values, marks, unsure };
}
/** The value of a step with the mark in it, where the field that is tried is the one that carries the mark. */
export const typedWith = (fields, step, mark) => valuesOf(fields.find((f) => f.key === step.key), { mark, other: pairOf(fields, fields.find((f) => f.key === step.key)) }).find(([name]) => name === step.name)?.[1] ?? step.typed;

/* Two values, one against the other */

/** Every number that this writing may mean: a comma may be of thousands or of parts. Null where it holds something else than one number. */
export function numbersIn(text) {
  const bare = String(text ?? '').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim(), found = bare.match(/[-−]?\s?[₪$€£]?\s?\d[\d.,\s'’]*/g);
  if (!found || found.length !== 1 || /\d\s*[a-zא-ת%]/i.test(bare)) return null;
  const one = found[0].replace(/[−]/, '-').replace(/[₪$€£\s'’]/g, '').replace(/[.,]$/, ''), minus = /^-|^[₪$€£]\s*-|[-−]\s*[₪$€£]/.test(bare) ? -1 : 1, digits = one.replace(/^-/, '');
  const ways = [digits.replaceAll(',', ''), digits.replaceAll('.', '').replace(',', '.')].map(Number).filter((n) => Number.isFinite(n));
  return ways.length ? [...new Set(ways.map((n) => n * minus))] : null;
}

/** `same`; `spaces`, cut off or joined; `look`, the same letters in another writing; `cut`, only its beginning; `other`. */
export function sameAs(kind, sent, stands) {
  const tidy = (v) => String(v ?? '').replace(/\r\n?/g, '\n').normalize('NFC'), a = tidy(sent), b = tidy(stands);
  if (a === b) return 'same';
  if (kind === 'number') {
    const [m, n] = [numbersIn(a), numbersIn(b)];
    if (m && n && m.some((x) => n.includes(x))) return 'same';
  }
  if (kind === 'time' && a.slice(0, 5) === b.slice(0, 5) && a.length >= 5) return 'same';
  if (kind === 'moment' && a.slice(0, 16) === b.slice(0, 16) && a.length >= 16) return 'same';
  const flat = (v) => v.replace(/[\s\u200e\u200f]+/g, ' ').trim();
  if (flat(a) === flat(b)) return 'spaces';
  if (kind === 'phone' && a.replace(/\D/g, '') && a.replace(/\D/g, '').replace(/^972/, '0') === b.replace(/\D/g, '').replace(/^972/, '0')) return 'look';
  if (flat(a).toLowerCase() === flat(b).toLowerCase()) return 'look';
  if (!['number', ...DATES, 'choice', 'one', 'tick'].includes(kind) && flat(b).length >= 2 && flat(a).startsWith(flat(b).replace(/\s*(\.{3}|…)$/, ''))) return 'cut';
  return 'other';
}

/* What came of a step */

const fold = (text) => String(text).replace(/[\w-]*\d(?:[\w-]|[.,:](?=\d))*/g, '#').replace(/\s+/g, ' ').trim();
const wentOut = (seen) => (seen.answers ?? []).filter((a) => a.method !== 'GET');
/** The words that this step brought and that did not come when the form went through as it was. */
const newWords = (seen, base) => { const usual = new Set((base?.said ?? []).map((s) => fold(s.text ?? s))); return (seen.said ?? []).filter((s) => /\p{L}/u.test(s.text) && !usual.has(fold(s.text))); };
const samePlace = (a = '', b = '') => { const [x, y] = [a, b].map((p) => p.split('/')); return a === b || (x.length === y.length && x.slice(0, -1).every((part, i) => part === y[i])); };
const wentAlike = (seen, base) => {
  const [a, b] = [wentOut(seen), wentOut(base)].map((list) => [...new Set(list.map((x) => `${x.method} ${Math.floor(x.status / 100)}`))].sort().join());
  return a === b && !!seen.form === !!base.form && samePlace(seen.landed, base.landed);
};

/** What stands there now against what was sent: `yes`, `no` (the old one, or no record), `other`, or null where it was not seen. */
function stored(seen, mode, kind) {
  if (mode === 'makes') return seen.made === true ? (seen.stands === undefined || ['same', 'spaces', 'look'].includes(sameAs(kind, seen.held, seen.stands)) ? 'yes' : 'other') : seen.made === false ? 'no' : null;
  if (seen.stands === undefined || sameAs(kind, seen.held, seen.before) === 'same') return null;
  if (['same', 'spaces', 'look'].includes(sameAs(kind, seen.held, seen.stands))) return 'yes';
  return sameAs(kind, seen.before, seen.stands) === 'same' ? 'no' : 'other';
}

/** `broke`, `browser` (it alone refused), `refused`, `taken`, `lost` (it went like the first one, and does not stand there), `both` (refused, and it stands there), `unclear`. */
export function outcomeOf(seen, base, mode, kind = seen.kind) {
  const went = wentOut(seen);
  if (went.some((a) => a.status >= 500) || seen.answers?.some((a) => a.status >= 500)) return 'broke';
  if (seen.bubble !== undefined && !went.length) return 'browser';
  const stands = stored(seen, mode, kind), words = newWords(seen, base).length > 0, alike = wentAlike(seen, base);
  const stopped = seen.dead || went.some((a) => a.status >= 400) || (!went.length && wentOut(base).length > 0), refusing = stopped || (words && !alike);
  if (stands === 'yes' || stands === 'other') return refusing ? 'both' : 'taken';
  if (stands === 'no') {
    if (refusing || words || !alike) return 'refused';
    /* it went like the first one but for the word that said "saved" */
    return base.said?.length && !seen.said?.length ? 'refused' : 'lost';
  }
  return refusing ? 'refused' : alike && !words ? 'taken' : 'unclear';
}

const show = (value) => { const text = String(value ?? ''); return text === '' ? 'nothing' : /^\s+$/.test(text) ? `${text.length} spaces` : `"${text.length > 60 ? `${text.slice(0, 40)}…" (${[...text].length} letters)` : `${text}"`}`; };
const words = (seen, base) => newWords(seen, base).map((s) => s.text).slice(0, 2).map((t) => (t.length > 120 ? `${t.slice(0, 120)}…` : t)).join(' / ');
/** Whether the words of a refusal call the field by its name. */
const wordsOf = (text) => String(text).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/** The words of a refusal name the field: one of the words of its label stands in them; a word of two letters counts when it is the first of the label and stands there by itself. */
const names = (said, label) => { const parts = wordsOf(label); return said.some((s) => parts.some((w, i) => (w.length >= 3 ? s.text.toLowerCase().includes(w) : i === 0 && w.length === 2 && wordsOf(s.text).includes(w)))); };
const HARD = { broke: 1, another: 1, required: 1, silent: 1, wiped: 1 };

/** Every step with what came of it, and the lines that differ or are worth a look. `twice`: the words with which the same form was refused a second time, unchanged. `once`: the fields that each one had of its own, because it stands only once. */
export function judge({ mode, base, fields, steps, twice = [], once = [], how = {}, today = new Date().toISOString().slice(0, 10) }) {
  const of = (key) => fields.find((f) => f.key === key) ?? { key, kind: 'text', label: key };
  const all = steps.map((seen) => { const field = of(seen.key), kind = field.kind; return { seen, field, kind, came: outcomeOf(seen, base, mode, kind) }; });
  /* a field that was seen to keep another value than its first one: only there does an old value that still stands say something */
  const keeps = new Set(all.filter(({ seen, came, kind }) => came === 'taken' && seen.stands !== undefined && stored(seen, mode, kind) === 'yes').map(({ seen }) => seen.key));
  /* a form that adds something to another place stands there as at first, whatever was sent: nothing is seen in it */
  const blind = mode === 'changes' && !keeps.size && all.some(({ came }) => came === 'lost');
  /* a day or an hour that was moved may be refused by itself: the same words for several fields say nothing of a value */
  const saidFor = new Map();
  if (once.length) for (const { seen, came } of all) if (came === 'refused') for (const s of newWords(seen, base)) saidFor.set(fold(s.text), new Set([...saidFor.get(fold(s.text)) ?? [], seen.key]));
  const before = new Set([...twice.map(fold), ...[...saidFor].filter(([, keys]) => keys.size > 1).map(([text]) => text)]), found = [], rows = [];
  for (const { seen, field, kind, came } of all) {
    const say = (rule, text, more = {}) => found.push({ rule, hard: !!HARD[rule] && !more.weak, field, seen, text, shot: more.checked ? seen.checked ?? seen.shot : seen.shot });
    const said = newWords(seen, base), told = said.length ? `it says "${words(seen, base)}"` : 'nothing new is said', at = `${field.label || field.key}, ${seen.name}`;
    const same = seen.stands === undefined ? null : sameAs(kind, seen.held, seen.stands), low = numbersIn(seen.held)?.[0], onlyThere = seen.by && seen.by !== 'form';
    const again = said.length > 0 && said.every((s) => before.has(fold(s.text)));
    const row = { key: seen.key, name: seen.name, typed: seen.typed, held: seen.held, ...(seen.stands === undefined ? {} : { stands: seen.stands }), ...(seen.mark ? { record: seen.mark } : {}) };
    if (came === 'refused' && seen.form && seen.emptied?.length) say('wiped', `${at}: the refusal emptied what was filled in ${seen.emptied.join(', ')}`);
    if (came === 'refused' && again) { rows.push({ ...row, came: 'not known', why: once.length ? `${told}: maybe because of ${once.join(', ')}, which each has of its own` : 'refused because of what was made before' }); continue; }
    rows.push({ ...row, came: came === 'browser' ? 'refused by the browser' : came === 'lost' && blind ? 'went' : came, why: came === 'refused' ? told : came === 'broke' ? `the server answered ${seen.answers.find((a) => a.status >= 500).status}` : came === 'browser' ? seen.bubble : came === 'lost' && blind && seen.said?.length ? `it says "${seen.said.map((s) => s.text).slice(0, 3).join(' / ')}"` : '' });
    if (came === 'broke') say('broke', `${at}: the server broke (${seen.answers.find((a) => a.status >= 500).status}); ${told}`);
    if (came === 'browser') say('browser', '');
    if (came === 'unclear') say('unclear', `${at}: it is not clear whether it was taken; ${told}`);
    if (came === 'both') say('both', `${at}: it seems refused (${told}), and ${show(seen.stands)} stands there all the same`, { checked: true });
    if (came === 'lost') {
      if (blind) say('went', `${at}: it went like the first one, and this form does not show what came of it. Look where it is counted`);
      else if (mode === 'makes') say('unseen', `${at}: it went like the first one, and no record of it was seen`);
      else say(keeps.has(seen.key) ? 'another' : 'lost', `${at}: it went like the first one, and ${show(seen.stands)} still stands there, not ${show(seen.held)}`, { checked: true });
    }
    if (came === 'refused') {
      if (!said.length) {
        if (seen.dead) say('dead', `${at}: the button cannot be pressed, and nothing says why`);
        else if (seen.marked) say('marked', `${at}: refused; the field is marked, and no words say why`);
        else say('silent', `${at}: it was not taken, and nothing new is said anywhere on the page`);
      } else if (!said.some((s) => s.near) && !names(said, field.label || field.key) && !names(said, field.options?.find((o) => o.value === seen.held)?.text ?? '')) say('nameless', `${at}: refused, and the words neither stand by the field nor name it: "${words(seen, base)}"`);
    }
    if (came !== 'taken') continue;
    if (field.required && seen.held === '') say('required', `${at}: the field says that it is required, and the form was taken without it`, { weak: !['', undefined].includes(seen.stands), checked: true });
    else if (field.required && !String(seen.held).trim()) say('blank', `${at}: only spaces were taken where something is required`, { checked: true });
    else if (seen.held === '' && ['other', 'cut'].includes(same)) say('filled', `${at}: left empty, and ${show(seen.stands)} stands there`, { checked: true });
    else if (['other', 'cut'].includes(same)) {
      const [a, b] = [numbersIn(seen.held)?.[0], numbersIn(seen.stands)?.[0]], far = kind === 'number' && a !== undefined && b !== undefined && Math.abs(a - b) >= 1;
      const text = `${at}: it was taken, ${show(seen.held)} was sent and ${show(seen.stands)} stands there`;
      if (mode === 'makes' && !keeps.has(seen.key) && sameAs(kind, field.value, seen.stands) === 'same') say('shown', `${text}, the first value: that place was not seen to hold another one`, { checked: true });
      else if (onlyThere && !far) say('shown', `${text} (read from ${seen.by === 'row' ? 'its row' : 'its page'}, where it may only be shown so)`, { checked: true });
      else say('another', said.length ? `${text}; ${told}` : text, { weak: said.length > 0, checked: true });
    } else if (same === 'spaces') say('trimmed', '');
    else if (same === 'look') say('written', `${at}: ${show(seen.held)} was sent and ${show(seen.stands)} stands there, the same in another writing`, { checked: true });
    if (['other', 'cut'].includes(same)) continue;
    if (/^(zero|below zero)$/.test(seen.name) && low <= 0) say('low', `${at}: ${show(seen.held)} was taken`, { checked: true });
    if (/^an? (end|beginning) (before|after)/.test(seen.name)) say('order', `${at}: ${show(seen.held)} was taken`, { checked: true });
    if (/^one (more|less) than/.test(seen.name) && seen.held === seen.typed) say('beyond', `${at}: ${show(seen.held)} was taken, beyond what the field itself allows`, { checked: true });
    if (seen.name === 'long past' && String(field.value).slice(0, 10) >= today) say('odd', `${at}: ${show(seen.held)} was taken, where a day ahead stood`, { checked: true });
    if (['no @ in it', 'letters'].includes(seen.name) && seen.held === seen.typed && ['mail', 'phone', 'number'].includes(kind)) say('odd', `${at}: ${show(seen.held)} was taken`, { checked: true });
  }
  return { rows, ...(blind ? { unseen: true } : {}), ...linesOf(found, how, fields) };
}

/* what comes again and again is one line, with the steps that it stands for */
const TOGETHER = {
  browser: (list) => `the browser alone refused, and whether the server refuses it too is not known: ${list}`,
  trimmed: (list) => `spaces at the ends were cut off: ${list}`,
};
function linesOf(found, how, fields) {
  const groups = new Map();
  for (const line of found) { const key = TOGETHER[line.rule] || line.rule === 'wiped' ? line.rule : `${line.rule} ${line.hard} ${line.field.key}`; groups.set(key, [...groups.get(key) ?? [], line]); }
  const out = [...groups.values()].map((list) => {
    const [{ rule, hard, field, seen, text, shot }] = list, byFields = (some) => [...new Set(some.map((l) => l.field))].map((f) => `${f.label || f.key} (${some.filter((l) => l.field === f).map((l) => l.seen.name).join(', ')})`).join('; ');
    const byField = byFields(list), more = rule === 'wiped' ? (list.length > 1 ? [byFields(list.slice(1))] : []) : list.slice(1).map((l) => l.seen.name);
    return { rule, hard, key: field.key, name: seen.name, says: TOGETHER[rule] ? TOGETHER[rule](byField) : `${text}${more.length ? `. The same came of: ${more.join(', ')}` : ''}`, sent: seen.held, stands: seen.stands, steps: stepsOf(how, fields, field, seen), shot };
  });
  const number = (list, letter) => list.map(({ hard, ...line }, i) => ({ n: `${letter}${i + 1}`, ...line }));
  return { differs: number(out.filter((l) => l.hard), 'D'), look: number(out.filter((l) => !l.hard), 'L') };
}

/** The steps of a line in words that a person can repeat. */
function stepsOf({ address = 'the address of the form', open, send = 'the button' }, fields, field, seen) {
  const filled = fields.filter((f) => f.key !== field.key && !f.off && given(f.value)).slice(0, 8).map((f) => `${f.label || f.key}: ${f.kind === 'secret' ? '(hidden)' : show(seen.filled?.[f.key] ?? f.value)}`);
  return [`open ${address}${open ? ` and press "${open}"` : ''}`, ...(filled.length ? [`fill: ${filled.join('; ')}`] : []), `in ${field.label || field.key} put ${show(seen.typed)} instead of ${show(field.value)}${seen.typed !== seen.held ? ` (the field holds ${show(seen.held)})` : ''}`, `press "${send}"`, 'open it again and read what stands there'];
}

/* From what the browser gave back to what is judged */

/** An address without what differs from record to record. */
export const placeOf = (url) => { try { const at = new URL(url), way = `${at.pathname}${/^#!?\//.test(at.hash) ? at.hash : ''}`; return way.split('/').map((p) => (/\d/.test(p) && /^[\w-]+$/.test(p) ? '#' : p.split('?')[0])).join('/'); } catch { return String(url); } };

/** Does the form make a record, or change one? Opened anew, the first is empty and the second holds what stands there. */
export function modeOf(fresh, filled) {
  const written = filled.filter((f) => ['text', 'long', 'mail', 'phone', 'number', 'link'].includes(f.kind) && !f.off && given(f.value)), named = nameField(filled);
  const still = (f) => given(fresh.find((x) => x.key === f.key)?.value);
  if (named) return still(named) ? 'changes' : 'makes';
  return written.length && written.filter(still).length * 2 >= written.length ? 'changes' : 'makes';
}

/** The form that stands there after sending is that of what was made, and not the one that was sent: it stands at another address. */
const elsewhere = (raw) => !!raw.opened?.address && !!raw.landed && placeOf(raw.landed) !== placeOf(raw.opened.address);
const LETTERED = ['text', 'long', 'mail', 'phone', 'number', 'link', 'date', 'moment', 'month', 'time'];
/** What one step brought, as `judge` takes it. `where`: at which place of a row or a page each field was seen in the first two records that were made. */
export function digest(raw, { key, fields, mode, marks = [], where = {}, base } = {}) {
  const field = fields.find((f) => f.key === key), answers = (raw.answers ?? []).map((a) => ({ method: a.method, path: placeOf(a.url), status: a.status }));
  /* what cannot be opened any more after it was sent is broken too */
  if (raw.again && !raw.again.fields && raw.again.status >= 500) answers.push({ method: 'GET', path: placeOf(raw.again.address ?? ''), status: raw.again.status });
  const old = new Set((raw.before ?? []).map((l) => l.text)), folded = new Set((raw.before ?? []).map((l) => fold(l.text))), row = raw.made?.row, seen = new Set([...(row?.cells ?? [])]), out = [];
  /* the words of a refusal often stand in one line with the label before them */
  const labels = [...old].filter((t) => t.length > 1).sort((a, b) => b.length - a.length), bare = (text) => { const l = labels.find((x) => text.startsWith(`${x} `)); return l ? text.slice(l.length).trim() : text; };
  /* the page itself shows what was typed, whole or cut */
  const shows = (text) => { const start = text.replace(/\s*(\.{3}|…)$/, ''); return given(raw.held) && (text === raw.held || text === raw.stands?.[key] || (start.length >= 8 && raw.held.startsWith(start))); };
  const mine = (text) => marks.some((m) => text.includes(m)) || seen.has(text) || shows(text);
  for (const line of raw.lines ?? []) {
    if (old.has(line.text) || mine(line.text) || (!line.calls && folded.has(fold(line.text))) || (!raw.form && line.cell && !line.calls)) continue;
    out.push({ text: bare(line.text), ...(line.near ? { near: true } : {}) });
  }
  for (const text of (raw.came ?? []).flatMap((t) => t.split('\n')).map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean)) if (!old.has(text) && !folded.has(fold(text)) && !mine(text) && !out.some((l) => l.text.includes(bare(text)) || bare(text).includes(l.text))) out.push({ text: bare(text) });
  for (const a of raw.asked ?? []) out.push({ text: a.text });
  const kindIn = (k) => fields.find((f) => f.key === k);
  const emptied = raw.form && raw.after ? Object.entries(raw.after).filter(([k, v]) => k !== key && v === '' && given(raw.sent?.[k]) && LETTERED.includes(kindIn(k)?.kind)).map(([k]) => k) : [];
  const went = answers.some((a) => a.method !== 'GET');
  const step = {
    answers, landed: placeOf(raw.landed ?? ''), form: !!raw.form, said: out, emptied, ...(raw.dead ? { dead: true } : {}), ...(raw.marked ? { marked: true } : {}), ...(raw.asked?.length ? { asked: raw.asked } : {}),
    ...(raw.bubble !== undefined && !went && !out.length ? { bubble: raw.bubble } : {}), ...(field ? { held: raw.held, before: raw.opened?.fields?.find((f) => f.key === key)?.value } : {}), filled: raw.filled,
  };
  if (mode === 'changes') { if (raw.stands && key) { step.stands = raw.stands[key]; step.by = 'form'; } return step; }
  /* a refusal may be drawn at an address of its own, with all that was typed: only where the first one led is what was made */
  const read = !raw.form || (elsewhere(raw) && step.landed === base?.landed);
  const found = !!raw.made && (!!row || raw.made.title || raw.made.page || raw.made.fields.some((f) => read && marks.some((m) => String(f.value).includes(m))));
  step.made = !marks.length ? null : found ? true : base ? (base.made ? false : null) : null;
  if (found && key && where[key] && (read || where[key].in !== 'fields' || where[key].inside)) { const at = readAt(raw, where[key]); if (at !== undefined && !(raw.held === '' && where[key].in !== 'fields')) { step.stands = at; step.by = where[key].in === 'fields' ? 'form' : where[key].in === 'cell' ? 'row' : 'page'; } }
  return step;
}

const bareCell = (text) => (/^[-–—]$/.test(text) ? '' : text);
/** What stands at the place where this field was seen. */
function readAt(raw, at) {
  if (at.in === 'cell') { const cells = raw.made?.row?.cells; return cells?.length === at.of ? bareCell(cells[at.n]) : undefined; }
  if (at.in === 'fields') { const f = (at.inside ? raw.inside?.fields : raw.made?.fields)?.find((x) => x.name === at.name); return f?.value; }
  const lines = raw.inside?.lines ?? [], n = lines.findIndex((l) => l.toLowerCase().startsWith(at.label.toLowerCase()));
  if (n < 0) return undefined;
  const rest = lines[n].slice(at.label.length).replace(/^\s*[:\-–]\s*/, '').trim();
  return bareCell(rest || lines[n + 1] || '');
}
/** Where each field is seen in what was made: only a place that showed the very value in both of the first two records counts. */
export function whereSeen(fields, one, two) {
  const out = {}, both = [one, two].filter(Boolean);
  if (!both.length) return out;
  for (const f of fields.filter(canTry)) {
    const shown = (raw) => { const v = raw.sent?.[f.key]; return f.options ? [v, f.options.find((o) => o.value === v)?.text] : [v]; };
    if (!both.every((raw) => given(shown(raw)[0]))) continue;
    const fits = (raw, text) => text !== undefined && shown(raw).some((v) => given(v) && ['same', 'spaces', ...(f.kind === 'phone' || f.kind === 'mail' ? ['look'] : [])].includes(sameAs(f.kind, v, text)));
    const ways = [
      ...(f.name ? [{ in: 'fields', inside: true, name: f.name }, ...(both.some((raw) => raw.form && !elsewhere(raw)) ? [] : [{ in: 'fields', name: f.name }])] : []),
      ...(one.made?.row?.cells ?? []).map((_, n, all) => ({ in: 'cell', n, of: all.length })), { in: 'line', label: f.label },
    ];
    const good = ways.filter((way) => both.every((raw) => fits(raw, readAt(raw, way)))), cells = good.filter((w) => w.in === 'cell');
    const best = good.find((w) => w.in === 'fields') ?? (cells.length === 1 ? cells[0] : null) ?? good.find((w) => w.in === 'line');
    /* a choice is seen by its words and not by its value: only its fields say it whole */
    if (best && !(f.options && best.in !== 'fields')) out[f.key] = best;
  }
  return out;
}

/** The next value of a field that may stand only once: a day a week later, another choice, one more. */
export function moved(field, k, mark) {
  const { kind, value } = field;
  if (kind === 'date') return day(value, 7 * k);
  if (kind === 'moment') return `${day(value.slice(0, 10), 7 * k)}${value.slice(10)}`;
  if (kind === 'time') return minute(value, 30 * k);
  if (kind === 'number') return String(Number(value) + k);
  if (['choice', 'one'].includes(kind)) { const open = field.options.filter((o) => !o.off && given(o.value)), at = open.findIndex((o) => o.value === value); return open[(at + k) % open.length]?.value ?? value; }
  return ['text', 'long'].includes(kind) ? `${value}${mark}` : value;
}
/** Which fields may be what stands only once, when the same form is refused a second time: those that the words name, then days and hours, then what was chosen. A day comes before an hour: it has only so many of them. */
export const mayStandOnce = (fields, said) => {
  const open = fields.filter((f) => canTry(f) && given(f.value)), named = open.filter((f) => names(said, f.label));
  const days = named.some((f) => f.kind === 'time') ? open.filter((f) => ['date', 'moment'].includes(f.kind)) : [];
  return [...new Set([...days, ...named, ...open.filter((f) => DATES.includes(f.kind)), ...open.filter((f) => ['one', 'choice'].includes(f.kind)).reverse()])].slice(0, 3);
};
