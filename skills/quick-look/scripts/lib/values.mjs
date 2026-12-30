// What an answer says of somebody: each value with the name of its field, and how much it weighs in the hands of whoever was not given it.

const MONEY = new Set('sum sums amount amounts income revenue revenues turnover profit profits margin balance debt debts owed owes paid unpaid received earned earnings salary salaries wage wages payroll commission commissions bonus bonuses expenses costs spent hours'.split(' '));
const ofMoney = (key) => key.replace(/([a-z\d])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z]+/).some((word) => MONEY.has(word));
const OF_A_PERSON = /mail|phone|mobile|tel$|address|street|birth|passport|salary|wage|iban|card|(^|_)id_?(number|card)|customer|client|tenant|patient|student/i;
const isMail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
/* 2026-12-30 is made of digits and lines too, and so is a time in thousandths */
const isPhone = (value) => /^[+(0][\d\s()-]{8,19}$/.test(value) && value.replace(/\D/g, '').length >= 9 && value.replace(/\D/g, '').length <= (value.startsWith('+') ? 15 : 12);

export const personal = ({ value, key }) => isMail(value) || isPhone(value) || OF_A_PERSON.test(key);
/** Surely of one person, by its form or by its field. A street, or a kind of client, may stand in a table that a whole system shares. */
export const ofOnePerson = ({ value, key }) => isMail(value) || isPhone(value) || (/phone|mobile|birth|passport|iban|salary|wage|id_?number|id_?card/i.test(key) && /\d/.test(value))
  || (/^(customer|client|tenant|patient|student|member|guest|parent)(_?name)?$/i.test(key) && /\p{L}.*\s+\S/u.test(value));

function each(body, take) {
  let said, count = 0;
  try { said = JSON.parse(body); } catch { return; }
  const look = (at, key, deep) => {
    if (deep > 8 || at === null || count > 8000) return;
    if (Array.isArray(at)) at.forEach((one) => look(one, key, deep + 1));
    else if (typeof at === 'object') { take(at, key); for (const [name, value] of Object.entries(at)) look(value, name, deep + 1); }
    else { count += 1; take(at, key); }
  };
  look(said, '', 0);
}

/** Every value that says something, by itself: { value, key, whole, sum }. A yes, a short number and a word of two letters say nothing, but a short number of money or of hours does, as far as its field says so. */
export function valuesIn(body) {
  const found = new Map();
  each(body, (at, key) => {
    if (!['string', 'number'].includes(typeof at)) return;
    const value = String(at), whole = typeof at === 'string' ? at.trim().length >= 4 : Math.abs(at) >= 1000;
    const sum = ofMoney(key) && /^[₪$€£]?\s*-?\d[\d.,]*\s*[₪$€£]?$/.test(value.trim()) && /[1-9]/.test(value);
    if (whole || sum) found.set(value, { value, key, whole, sum });
  });
  return found;
}
/** Whatever an answer let a role know: the values, and every number, however short. */
export function knownIn(body) {
  const all = new Set(valuesIn(body).keys());
  each(body, (at) => { if (typeof at === 'number') all.add(String(at)); });
  return all;
}
/** The records of an answer that have a number of their own and hold something of one person, each as it stands. */
export function recordsIn(body) {
  const all = new Set();
  each(body, (at) => { if (at && typeof at === 'object' && Object.keys(at).some((k) => /^(_?id|uuid|guid)$/i.test(k)) && Object.entries(at).some(([key, value]) => ['string', 'number'].includes(typeof value) && ofOnePerson({ key, value: String(value) }))) all.add(JSON.stringify(at)); });
  return all;
}

/** What of the first one's own data came back to another who was never given it. */
export function cameBack(first, other, known) {
  const got = valuesIn(other);
  return [...valuesIn(first).values()].filter((v) => got.has(v.value) && !known.has(v.value) && (v.whole || got.get(v.value).key === v.key));
}

/**
 * Whether what came back is to be told, and as what: { how, sums }, or null. `how` is what shows that it was not meant for them; between two
 * businesses (`apart`) nothing has to show it, and something of one person is enough. A sum of money alone is told only from a screen that is
 * not theirs, and as a question.
 */
export function weigh({ how, apart }, back) {
  const whole = back.filter((v) => v.whole), one = back.some(ofOnePerson);
  if (apart && (one || (['not theirs', 'list closed'].includes(how) && whole.length >= 2))) return { how: 'business' };
  if (how === 'business') return null;
  if (back.some(personal)) return { how };
  if (how === 'stranger') return null;
  if (whole.length >= 2 && whole.some((v) => !v.sum)) return { how };
  if (['closed', 'hidden'].includes(how) && back.some((v) => v.sum)) return { how, sums: true };
  return whole.length >= 2 ? { how } : null;
}
