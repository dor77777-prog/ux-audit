// A shop's own numbers: one table that its owner took out of the shop's reports, visits by stage. Read by the names of its columns, and where they do not say, asked and not guessed.
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { Problem, isObject } from '../../../ux-audit/scripts/lib/base.mjs';
import { clean } from './came.mjs';

export const STAGES = ['came', 'basket', 'checkout', 'paid'], PARTS = ['page', 'device', 'source', 'country'];
/** On fewer than this a number moves with every visitor, and proves nothing. */
export const FEW = 100;
const MOST_BYTES = 20_000_000, MOST_ROWS = 6;
const IN_WORDS = { page: 'first page', device: 'device', source: 'source', country: 'country' };

/** A rate, a sum of money or a basket that was left is no count of a stage, whatever else its name says. The earlier of two periods is another table. */
const NO_COUNT = /rate|%|percent|ratio|value|revenue|amount|sales|price|average|payment info|abandon|previous|comparison|שיעור|אחוז|יחס|שווי|סכום|מחזור|הכנס|ממוצע|מחיר|נטוש|קודמת/;
/** The first that fits is taken: "sessions that completed checkout" is of whoever paid. */
const STAGE = [
  ['paid', /complet|purchas|\bpaid\b|transactions?|\borders?\b|\bconversions?\b|\bconverted\b|השלימ|שילמ|שולמ|רכש|רכיש|(?:^|\s)קנו(?:\s|$)|קניות|הזמנות|עסקאות/],
  ['checkout', /check ?-?outs?\b|קופה|לתשלום|צ'?ק ?-?אאוט/],
  ['basket', /\bcarts?\b|basket|\bbags?\b|עגל|(?:^|\s)[לב]?סל(?:\s|$)|הוספות לסל/],
  ['came', /sessions?|visits?|visitors?|\busers?\b|\bcame\b|ביקור|מבקר|כניסות|סשנ|נכנס|(?:^|\s)באו(?:\s|$)|(?:^|\s)הגיעו לחנות/],
];
const PART = [
  ['page', /landing|first page|entry page|page path|(?:דף|עמוד) (?:ה)?(?:נחיתה|כניסה|ראשון|פתיחה)/],
  ['device', /device|מכשיר/], ['country', /country|מדינה|ארץ/], ['source', /source|referrer|channel|medium|מקור|ערוץ|הפני/],
];
const PERSON = /e-?mail|phone|address|(?:first|last|billing|shipping|customer) ?name|customer id|^customer$|order (?:id|name|number)|דוא"?ל|אימייל|מייל|טלפון|כתובת|שם (?:ה)?לקוח|^לקוח$|שם פרטי|שם משפחה|מספר (?:ה)?הזמנה/;
const ADVERTISING = [/impressions?|חשיפות/, /\bclicks?\b|קליקים|הקלקות/, /\bspen[dt]\b|\bcost\b|הוצאה|הוצא/, /campaign name|ad ?set|ad name|קמפיין/, /\bctr\b|\bcpm\b|\bcpc\b|roas/];
const TOTAL = /^(?:totals?|summary|sum|סה["״']?כ|סך ה?כו?ל)/;

const plain = (v) => String(v ?? '').toLowerCase().replace(/[_\u00a0]+/g, ' ').replace(/[״”“]/g, '"').replace(/\s+/g, ' ').trim();
const named = (all) => all.map((c) => `"${clean(c).slice(0, 60)}"`).join(', ');

/** The text of a file, in whichever of the usual ways it was written down. */
function textOf(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { return new TextDecoder('windows-1255').decode(bytes); }
}

/** Lines of cells, a quoted cell with whatever is in it. The sign between them is the one that parts the first line the most. */
function cellsOf(words) {
  const first = words.split(/\r?\n/).find((l) => l.trim() && !l.startsWith('#')) ?? '', bare = first.replace(/"[^"]*"/g, ''), sign = [',', ';', '\t', '|'].map((s) => [bare.split(s).length, s]).sort((a, b) => b[0] - a[0])[0][1];
  const lines = [['']];
  let quoted = false;
  for (let i = 0; i < words.length; i += 1) {
    const c = words[i], line = lines[lines.length - 1];
    if (c === '"' && quoted && words[i + 1] === '"') { line[line.length - 1] += '"'; i += 1; } else if (c === '"' && (quoted || !line[line.length - 1].trim())) quoted = !quoted;
    else if (!quoted && c === sign) line.push(''); else if (!quoted && c === '\n') lines.push(['']); else if (quoted || c !== '\r') line[line.length - 1] += c;
  }
  // some reports begin with lines of their own, "# ...". Below the names of the columns such a sign is of the number of an order
  const whole = lines.map((l) => l.map((c) => c.trim())).filter((l) => l.some(Boolean));
  return whole.slice(Math.max(0, whole.findIndex((l) => !l[0].startsWith('#'))));
}

/** A count, with its thousands parted or not; nothing written is none. */
function countOf(cell) {
  const v = cell.replace(/[\s\u00a0\u202f'’]/g, '');
  if (v === '' || v === '-' || v === '–') return 0;
  if (/^\d+$/.test(v)) return Number(v);
  if (/^\d{1,3}([,.]\d{3})+$/.test(v)) return Number(v.replace(/[,.]/g, ''));
  return /^\d+[.,]0+$/.test(v) ? Math.trunc(Number(v.replace(',', '.'))) : null;
}

const stageOf = (name) => (NO_COUNT.test(plain(name)) ? null : STAGE.find(([, sign]) => sign.test(plain(name)))?.[0] ?? null);
/** The page itself, without what an advertisement ties to its end. */
const nameOf = (part, v) => (part === 'page' ? clean(v).replace(/^[a-z]+:\/\/[^/]+/i, '').replace(/[?#].*$/, '').replace(/(.)\/$/, '$1') || '/' : clean(v)).slice(0, 80);
const sum = (rows, at) => rows.reduce((n, r) => n + r[at], 0);

/** {stages, columns, splits, no_split, missing}: what the table says, or a Problem that says what is not sure in it. `chosen` holds the names of columns that were given by hand. */
export function readTable(file, chosen = {}) {
  if (!existsSync(file)) throw new Problem(`${path.basename(file)} is not there`);
  if (statSync(file).size > MOST_BYTES) throw new Problem(`${path.basename(file)} is too large to be a table of visits by stage`);
  const bytes = readFileSync(file);
  if (bytes.subarray(0, 2).toString('latin1') === 'PK' || bytes.subarray(0, 4).toString('latin1') === '%PDF') throw new Problem('that is no CSV. Out of the shop\'s report, or out of the sheet: save as CSV');
  let all = cellsOf(textOf(bytes).replace(/^\ufeff/, ''));
  if (all.length < 2) throw new Problem('no table is in it: a line with the names of the columns, and lines of numbers below');

  // two columns, a stage in each line: the same table standing on its side
  if (all.every((l) => l.length <= 3) && !all[0].some(stageOf)) {
    const sides = all.filter((l) => stageOf(l[0]) && countOf(l[1] ?? '') !== null);
    if (sides.length >= 2) all = [sides.map((l) => l[0]), sides.map((l) => l[1])];
  }
  const head = all[0].map((h, i) => h || `column ${i + 1}`);
  let lines = all.slice(1).map((l) => head.map((_, i) => l[i] ?? ''));

  const persons = head.filter((h) => PERSON.test(plain(h)));
  if (persons.length) throw new Problem(`it holds customers or orders one by one (${named(persons)}), and the check never needs them. What it needs is visits by stage: how many came, put something in the basket, reached the checkout and paid. Take this file away from here`);
  if (lines.some((l) => l.some((c) => /[^\s@]+@[^\s@]+\.[^\s@]{2,}/.test(c)))) throw new Problem('there are addresses of mail in it, and nobody\'s address is needed. Take that column out, or bring the table of visits by stage');
  if (ADVERTISING.filter((sign) => head.some((h) => sign.test(plain(h)))).length >= 2) throw new Problem('that is a table of the advertising. It counts otherwise than the shop, the two never agree, and who paid is said by the shop alone. Bring the one of the shop: visits by stage');

  const columns = {}, unsure = [];
  for (const stage of STAGES) {
    const given = chosen[stage];
    if (given !== undefined) {
      const at = head.findIndex((h) => plain(h) === plain(given));
      if (at < 0) throw new Problem(`no column "${clean(given)}". There are ${named(head)}`);
      columns[stage] = at;
      continue;
    }
    const fits = head.flatMap((h, i) => (stageOf(h) === stage && !Object.values(columns).includes(i) ? [i] : []));
    if (fits.length > 1) unsure.push(`${stage}: ${named(fits.map((i) => head[i]))} could each be it. Ask the owner, then: --${stage} "${head[fits[0]]}"`);
    else if (fits.length) [columns[stage]] = fits;
  }
  if (unsure.length) throw new Problem(['not sure which column is which:', ...unsure.map((u) => `  ${u}`)].join('\n'));
  const there = STAGES.filter((s) => columns[s] !== undefined);
  if (there.length < 2 || columns.came === undefined) throw new Problem(`not sure what is what in it. Its columns: ${named(head)}. Say it by hand: ${STAGES.map((s) => `--${s} "column"`).join(' ')}. What is not there is left out, but how many came has to be`);

  const parts = PART.flatMap(([part, sign]) => { const at = head.findIndex((h, i) => sign.test(plain(h)) && !Object.values(columns).includes(i)); return at < 0 ? [] : [[part, at]]; });
  lines = lines.filter((l) => !TOTAL.test(plain(l.find(Boolean))));
  const rows = lines.map((l) => ({ cells: l, ...Object.fromEntries(there.map((s) => {
    const n = countOf(l[columns[s]]);
    if (n === null) throw new Problem(`"${clean(l[columns[s]]).slice(0, 30)}" stands in "${head[columns[s]]}", and that is no count. Is it another column? --${s} "column"`);
    return [s, n];
  })) }));
  if (!rows.length) throw new Problem('there are no lines of numbers in it');
  // a line of totals without its name: first or last, and as much as all the others together
  const isTotal = (r) => rows.length > 2 && r.came > 0 && there.every((s) => r[s] * 2 === sum(rows, s));
  const counted = isTotal(rows[0]) ? rows.slice(1) : isTotal(rows[rows.length - 1]) ? rows.slice(0, -1) : rows;

  const stages = Object.fromEntries(there.map((s) => [s, sum(counted, s)])), notes = [];
  for (const s of there.slice(1)) if (stages[s] > stages.came) throw new Problem(`not sure: ${stages[s]} in "${head[columns[s]]}" and only ${stages.came} in "${head[columns.came]}". More cannot ${s === 'paid' ? 'pay' : 'go on'} than came: one of the two counts something else`);
  if (stages.paid > stages.checkout) notes.push(`more paid (${stages.paid}) than reached the checkout (${stages.checkout}): orders that did not come through the shop's pages, or a column that counts something else. Ask the owner`);
  if (stages.checkout > stages.basket) notes.push(`more reached the checkout (${stages.checkout}) than the basket (${stages.basket}): a button that goes straight to paying, or a column that counts something else`);
  const splits = parts.map(([by, at]) => {
    const groups = new Map();
    for (const r of counted) { const name = nameOf(by, r.cells[at]) || '?'; groups.set(name, [...(groups.get(name) ?? []), r]); }
    const every = [...groups].map(([name, of]) => ({ name, ...Object.fromEntries(there.map((s) => [s, sum(of, s)])) })).sort((a, b) => b.came - a.came);
    return { by, rows: every.slice(0, MOST_ROWS), more: Math.max(0, every.length - MOST_ROWS) };
  }).filter((s) => s.rows.length > 1).sort((a, b) => PARTS.indexOf(a.by) - PARTS.indexOf(b.by));
  return { stages, columns: Object.fromEntries(there.map((s) => [s, clean(head[columns[s]])])), missing: STAGES.filter((s) => !there.includes(s)), splits, no_split: PARTS.filter((p) => !parts.some(([q]) => q === p)), notes };
}

const of = (r) => STAGES.filter((s) => r[s] !== undefined).map((s) => `${s} ${r[s].toLocaleString('en')}`).join(', ');
export function tableInWords(table) {
  return ['taken from these columns, and it is worth a look that each is what it says:', ...Object.entries(table.columns).map(([s, name]) => `  ${s}: "${name}", ${table.stages[s].toLocaleString('en')}`),
    ...(table.missing.length ? [`not in the table: ${table.missing.join(', ')}`] : []), ...table.notes.map((n) => `to ask: ${n}`),
    ...table.splits.flatMap((s) => [`by ${IN_WORDS[s.by]}:`, ...s.rows.map((r) => `  ${r.name}: ${of(r)}${r.came < FEW ? ' (few: proves nothing)' : ''}`), ...(s.more ? [`  and ${s.more} more`] : [])]),
    ...(table.no_split.length ? [`not parted by ${table.no_split.map((p) => IN_WORDS[p]).join(', ')}: ${table.splits.length ? 'the same report can be taken out with them' : 'the rate of a whole shop misleads, for machines fill baskets too. The same report can be taken out with them'}`] : []),
    ...(table.stages.came < FEW ? [`it stands on ${table.stages.came} visits: few, and proves nothing`] : [])].join('\n');
}

/** How far each simulated person got who came to buy: `S1=basket` got something into the basket, and no farther. */
export function leftOf(words, data) {
  const known = new Map((data.scenarios ?? []).filter((s) => isObject(s) && s.status !== 'untested').map((s) => [s.id.toUpperCase(), s.id])), last = {};
  for (const word of words) {
    const [id, stage] = word.split('=');
    if (!known.has(id.toUpperCase())) throw new Problem(`${id} is not among the people who played`);
    if (!STAGES.includes(stage)) throw new Problem(`${word}: ID=stage, how far they got: ${STAGES.join(', ')}`);
    last[known.get(id.toUpperCase())] = stage;
  }
  if (!Object.keys(last).length) throw new Problem(`how far each simulated person got who came to buy: people.mjs left RUN S1=basket P1-A=paid. One of ${STAGES.join(', ')}`);
  return last;
}
/** Counted, and never made into a rate: they are a handful, and made up. */
export const simulatedOf = (last) => ({ of: Object.keys(last).length, ...Object.fromEntries(STAGES.map((s, i) => [s, Object.values(last).filter((l) => STAGES.indexOf(l) >= i).length])) });
