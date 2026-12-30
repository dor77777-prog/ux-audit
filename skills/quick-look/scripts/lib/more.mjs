// What runs in the page after it was read: sums, counts of visitors, and what opened on a low phone.
// Sent as text, so it uses nothing but the tools that `readScreen` left on the window. Where a number may be right in another way, it is not told.

/** A total that no way of adding what stands above it gives. */
export function readSums() {
  const { shown, plain, sig, pathOf, boxOf, texts } = window[Symbol.for('quick')], odd = [];
  const TOTAL = /^((grand|sub|order|basket|cart|invoice)[ -]?)?(total|sum)( \([^)\d]*\)| due| to pay| amount)?\s*:?$|^amount due\s*:?$|^(סה["״׳']{0,2}כ|סך הכו?ל)( לתשלום| הזמנה| לחשבונית)?\s*:?$|^(gesamt|gesamtsumme|summe|zwischensumme|totale|importe total|итого|всего|المجموع|الإجمالي)\s*:?$/iu;
  const SUMMARY = /total|סה["״׳']{0,2}כ|סך הכו?ל|סכום ביניים|summe|gesamt|итого|المجموع/iu, SUB = /sub-?total|סכום ביניים|zwischensumme/iu, TAX = /\b(vat|tax|gst|iva|tva|mwst)\b|מע["״׳']{0,2}מ|ндс/iu;
  const SIGN = '[₪$€£¥₽]|ש["״]ח|ILS|USD|EUR|GBP', NUMBER = String.raw`[\d][\d.,'’\u00a0\u202f]*`;
  const whole = new RegExp(`^[\\u200e\\u200f\\s]*([-−–]?)\\s*(${SIGN})?\\s*([-−–]?)\\s*(${NUMBER})\\s*(${SIGN})?[\\u200e\\u200f\\s]*$`, 'iu'), money = new RegExp(`([-−–]?)\\s*(?:(?:${SIGN})\\s*([-−–]?)\\s*(${NUMBER})|(${NUMBER})\\s*(?:${SIGN}))`, 'giu');
  const read = (text) => {
    const t = text.replace(/['’\s\u00a0\u202f]/g, '').replace(/[.,]+$/, ''), end = /[.,](\d{1,2})$/.exec(t), cents = end ? Number(`0.${end[1]}`) : 0, rest = end ? t.slice(0, end.index) : t;
    if (/[.,]/.test(rest) && !/^\d{1,3}([.,]\d{3})+$/.test(rest)) return null;
    if (!end && /^\d+\.\d{3}$/.test(rest)) return null;
    return Number(rest.replace(/[.,]/g, '')) + cents;
  };
  const amount = (text) => { const m = whole.exec(text); if (!m) return null; const n = read(m[4]); return n === null ? null : (m[1] || m[3] ? -n : n); };
  const amounts = (text) => [...text.matchAll(money)].map((m) => { const n = read(m[3] ?? m[4]); return n === null ? null : (m[1] || m[2] ? -n : n); }).filter((n) => n !== null);
  /* how far two sums may be apart: what is written may be rounded */
  const near = (many, all) => (all.every(Number.isInteger) ? 0.5 * many + 0.01 : 0.011 * (many + 1));
  /* every sum that these can come to, each in one of its ways; null when they are too many to know */
  const ways = (options) => { let sums = new Set([0]); for (const some of options) { const next = new Set(); for (const s of sums) for (const o of some) next.add(Math.round((s + o) * 100) / 100); if (next.size > 30_000) return null; sums = next; } return sums; };
  const fits = (sums, total, off) => sums === null || [...sums].some((s) => Math.abs(Math.abs(s) - Math.abs(total)) <= off);
  const taxed = (el, total, lines) => TAX.test(el.textContent) && Math.abs(total) > Math.abs(lines) && Math.abs(total) <= 1.3 * Math.abs(lines);
  const tell = (label, total, lines, el) => { const what = `sum: ${sig(el)}`; if (!odd.some((o) => o.what === what)) odd.push({ kind: 'sum', what, words: `${label.replace(/\s*:$/, '')} ${total} ≠ ${Number.isInteger(lines) ? lines : lines.toFixed(2)}`.slice(0, 90), box: boxOf(el), path: pathOf(el) }); };

  const part = !!document.querySelector('[rel=next], [class*=pagina i], [aria-label*=pagina i], [aria-rowcount]') || [...document.querySelectorAll('a, button')].some((el) => /^(next|older|load more|show more|more|הבא|הבאים|עוד|טען עוד|הצג עוד|להציג עוד|לעוד)(?!\p{L})/iu.test(plain(el.textContent))) || /\d+\s*[-–]\s*\d+\s*(of|מתוך|from|\/)\s*\d+/i.test(document.body.innerText);
  for (const table of part ? [] : document.querySelectorAll('table')) {
    if (!shown(table) || table.querySelector('table') || [...table.rows].some((r) => !shown(r) || [...r.cells].some((c) => c.rowSpan > 1))) continue;
    const rows = [...table.rows].map((tr) => { const cells = []; for (const c of tr.cells) for (let i = 0; i < Math.min(c.colSpan, 30); i += 1) cells.push(i === c.colSpan - 1 ? plain(c.innerText) : ''); return { tr, cells, parts: tr.cells.length, label: [...tr.cells].map((c) => plain(c.innerText)).find(Boolean) ?? '', head: [...tr.cells].every((c) => c.tagName === 'TH') }; });
    const at = rows.findIndex((r) => TOTAL.test(r.label));
    if (at < 0) continue;
    const above = rows.slice(0, at).filter((r) => !r.head), first = above[0]?.parts, isLine = (r) => r.parts === first && !SUMMARY.test(r.label), lines = above.filter(isLine), extra = above.filter((r) => !isLine(r));
    if (lines.length < 2 || lines.length > 300) continue;
    for (const [c, text] of rows[at].cells.entries()) {
      const total = amount(text), found = lines.map((r) => (/^[-–—]?$/.test(r.cells[c] ?? '') ? 0 : amount(r.cells[c])));
      if (total === null || found.includes(null) || found.filter(Boolean).length < 2) continue;
      const sum = (all) => all.reduce((a, b) => a + b, 0), off = near(lines.length, [total, ...found]), free = extra.map((r) => amount(r.cells[c] ?? '')).filter(Boolean).slice(0, 6).map((n) => [0, n, -n]);
      const good = (base) => fits(ways([[base], ...free]), total, off);
      /* the column may be the price of one, and the rows may be of kinds of which not all are counted */
      const times = first > 2 ? lines[0].cells.map((_, k) => (k === c ? null : lines.map((r) => amount(r.cells[k] ?? '')))).filter((q) => q && !q.includes(null)).map((q) => sum(q.map((n, i) => n * found[i]))) : [];
      const kinds = lines[0].cells.map((_, k) => (k === c ? null : lines.map((r) => r.cells[k] ?? ''))).filter((k) => k && new Set(k).size > 1 && new Set(k).size <= 5 && new Set(k).size < lines.length)
        .some((k) => fits(ways([...new Set(k)].map((kind) => [0, sum(found.filter((_, i) => k[i] === kind))])), total, off));
      if ([sum(found), ...times].some(good) || kinds || [2, 3].some((n) => Math.abs(sum(found) - n * total) <= off * n) || taxed(table, total, sum(found))) continue;
      tell(rows[at].label, text, sum(found), rows[at].tr);
      break;
    }
  }

  /* the summary of a basket: rows one under another, each with words and an amount of money, the last of them the total */
  for (const { node, el } of texts) {
    if (!TOTAL.test(plain(node.data)) || el.closest('table')) continue;
    let row = el;
    for (let i = 0; i < 4 && row.parentElement && !amounts(plain(row.innerText)).length; i += 1) row = row.parentElement;
    const own = amounts(plain(row.innerText));
    if (own.length !== 1 || plain(row.innerText).length > 60) continue;
    const top = row.getBoundingClientRect().top, before = [...row.parentElement.children].slice(0, [...row.parentElement.children].indexOf(row)).filter(shown).map((r) => ({ r, text: plain(r.innerText), found: amounts(plain(r.innerText)) })).filter((r) => r.found.length);
    if (before.length < 2 || before.length > 12 || before.some((b) => b.r.getBoundingClientRect().bottom > top + 3)) continue;
    const all = before.reduce((n, b) => n + Math.abs(b.found.at(-1)), 0), sub = before.some((b) => SUB.test(b.text)), total = own[0];
    /* a total that is more than all of these has lines that stand elsewhere */
    if (total > all + 0.02 && !sub) continue;
    const options = before.map((b) => { const q = [...b.text.matchAll(/(?<![\d.,])\d{1,2}(?![\d.,])/g)].map((m) => Number(m[0])); return [0, ...b.found.flatMap((n) => [n, -n, ...q.map((k) => n * k)])]; });
    if (fits(ways(options), total, near(before.length, [total, ...before.flatMap((b) => b.found)])) || taxed(row.parentElement, total, all)) continue;
    tell(plain(node.data), plain(row.innerText).replace(plain(node.data), '').trim(), all, row);
  }
  return odd;
}

/** The same count of a visitor twice for one opening of a page, in what waits here for the makers of counts. */
export function readCounts() {
  const odd = [], seen = new Map(), add = (name, key) => { const n = (seen.get(key) ?? 0) + 1; seen.set(key, n); if (n === 2) odd.push({ kind: 'counted', what: `counted: ${name}`, words: name }); };
  const text = (value) => { try { return JSON.stringify(value, (k, v) => (/^gtm\.|uniqueEventId|^event_?id$/i.test(k) ? undefined : v)); } catch { return String(Math.random()); } };
  const lists = Object.keys(window).filter((k) => /datalayer/i.test(k) && Array.isArray(window[k]));
  for (const list of lists) for (const one of window[list]) {
    if (!one || typeof one !== 'object') continue;
    if (Object.prototype.toString.call(one) === '[object Arguments]') { if (one[0] === 'config') add(`config ${one[1]}`, `${list} config ${one[1]}`); else if (one[0] === 'event') add(String(one[1]), `${list} event ${text([one[1], one[2]])}`); } else if (typeof one.event === 'string' && !one.event.startsWith('gtm.')) add(one.event, `${list} ${text(one)}`);
  }
  for (const one of window.fbq?.queue ?? []) if (/^track/.test(one?.[0])) add(String(one[/Single/.test(one[0]) ? 2 : 1]), `fbq ${text([one[0], one[1], one[2]])}`);
  if (Array.isArray(window.ttq)) for (const one of window.ttq) if (['page', 'track'].includes(one?.[0])) add(String(one[1] ?? 'page'), `ttq ${text([...one])}`);
  return odd;
}

/** Of each window that lies open over the page: its lowest button, and whether a person can come to it as high as the screen is now. */
export function readLow() {
  const { shown, plain, sig, pathOf, chain } = window[Symbol.for('quick')], goes = (el) => /auto|scroll|overlay/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 1;
  const fixed = (el) => chain(el).find((a) => getComputedStyle(a).position === 'fixed' || a.matches('dialog:modal'));
  const still = [document.documentElement, document.body].some((el) => /hidden|clip/.test(getComputedStyle(el).overflowY)), found = [];
  const buttons = [...document.querySelectorAll('button, [role=button], input[type=submit], a[href]')].filter((el) => shown(el) && !el.closest('[aria-hidden="true"], [inert]') && el.getBoundingClientRect().height > 7);
  const windows = new Map();
  for (const el of buttons) { const over = fixed(el); if (over) windows.set(over, [...(windows.get(over) ?? []), el]); }
  for (const [over, all] of windows) {
    const box = over.getBoundingClientRect();
    if (box.height < 0.3 * innerHeight || box.right < 20 || box.left > innerWidth - 20 || box.top > innerHeight - 40) continue;
    const last = all.sort((a, b) => a.getBoundingClientRect().bottom - b.getBoundingClientRect().bottom).at(-1), around = chain(last), between = around.slice(0, around.indexOf(over) + 1);
    for (const a of between) if (goes(a)) a.scrollTop += last.getBoundingClientRect().bottom - Math.min(a.getBoundingClientRect().bottom, innerHeight) + 4;
    const r = last.getBoundingClientRect();
    found.push({ path: pathOf(last), what: `low: ${sig(last)}`, words: plain(last.innerText || last.value || last.getAttribute('aria-label')).slice(0, 60), by: Math.round(Math.max(r.bottom - innerHeight, -r.top)), window: !!last.closest('dialog, [role=dialog], [role=alertdialog], [aria-modal="true"]'), still });
  }
  return found;
}
