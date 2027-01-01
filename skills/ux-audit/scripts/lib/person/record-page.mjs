// What `trace` does inside the browser. As in page.mjs, each function is sent there as text and uses nothing from outside itself but what it is given.

/** Everything that this document says of one record, known by its words: its rows with the names of their columns, its own page, the numbers beside headings and tabs, the buttons. */
export function recordHere(words) {
  const tidy = (text) => String(text ?? '').replace(/[\u00ad\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim(), plain = (text) => tidy(text).toLowerCase();
  const roots = [document];
  for (let i = 0; i < roots.length; i += 1) for (const el of roots[i].querySelectorAll('*')) if (el.shadowRoot) roots.push(el.shadowRoot);
  const all = (selector) => roots.flatMap((root) => [...root.querySelectorAll(selector)]), shown = (el) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !el.closest('[data-ux-secret]'); };
  const wanted = plain(words), letter = /[\p{L}\p{N}]/u;
  /* whole words: "Dana" is not found in "Danaher" */
  const has = (text) => { const t = plain(text); for (let at = t.indexOf(wanted); at >= 0; at = t.indexOf(wanted, at + 1)) if (!(letter.test(wanted[0]) && letter.test(t[at - 1] ?? '')) && !(letter.test(wanted.at(-1)) && letter.test(t[at + wanted.length] ?? ''))) return true; return false; };
  const CONTROL = 'a[href], button, summary, input[type=submit], input[type=button], [role=button], [role=menuitem], [role=link]';
  const callOf = (el) => { const name = tidy(el.matches('input') ? el.value : el.innerText) || tidy(el.getAttribute('aria-label')) || tidy(el.title) || tidy(el.querySelector('img[alt]')?.alt); return name && name.length <= 60 ? `${name}${el.matches(':disabled, [aria-disabled=true]') ? ' (closed)' : ''}` : ''; };
  const buttonsIn = (box) => [...new Set([...box.querySelectorAll(CONTROL)].filter(shown).filter((el) => !has(el.innerText)).map(callOf).filter(Boolean))].slice(0, 30);
  /* what stands in a box without its buttons and the words that are only for choosing */
  const textOf = (el) => { const field = el.matches('input, select, textarea') ? el : el.querySelector('select, input:not([type=hidden]):not([type=checkbox]):not([type=radio]), textarea'); if (field && field.type !== 'password' && !tidy(el.innerText).replace(tidy(field.innerText), '').trim()) return tidy(field.matches('select') ? field.selectedOptions[0]?.text : field.value); const copy = [...el.querySelectorAll('button, [role=button], select, script, style')].filter(shown).map((b) => tidy(b.innerText)); let text = tidy(el.innerText); for (const c of copy) if (c) text = tidy(text.replace(c, ' ')); return text.slice(0, 200); };

  /* where a row leads inside this product */
  const wayTo = (at) => `${at.pathname}${at.search}${at.hash.length > 2 ? at.hash : ''}`.replace(/(.)\/$/, '$1');
  const linksIn = (row) => [...new Set([...row.querySelectorAll('a[href]'), ...(row.matches('a[href]') ? [row] : [])].map((a) => { try { return new URL(a.href, location.href); } catch { return null; } }).filter((to) => to?.origin === location.origin).map(wayTo))].filter((to) => to !== wayTo(location)).slice(0, 12);
  const rows = [], taken = new Set(), columns = {};
  const headsOf = (row) => { const table = row.closest('table, [role=table], [role=grid], [role=treegrid]'); const heads = table && [...table.querySelectorAll('tr, [role=row]')].find((r) => r !== row && r.querySelector('th, [role=columnheader]') && !r.querySelector('td, [role=cell], [role=gridcell]')); return heads ? [...heads.children].map((c) => tidy(c.innerText).replace(/[▲▼↑↓⇅\s]+$/, '')) : []; };
  /* of a row that is no table: each piece of words that stands in a box of its own, and what is written in the row itself */
  const ownWords = (x) => tidy([...x.childNodes].filter((c) => c.nodeType === 3 || /^(b|strong|em|i|a|span|time|small|br)$/.test(c.localName ?? '') && !c.matches?.(CONTROL.replace('a[href], ', ''))).map((c) => c.textContent).join(' '));
  const cellsOf = (row) => { if (row.matches('tr, [role=row]')) return [...row.children].map(textOf); const out = []; const walk = (x) => { if (!shown(x) || x.matches(CONTROL.replace('a[href], ', ''))) return; if ([...x.childNodes].some((c) => c.nodeType === 3 && c.data.trim())) { out.push(ownWords(x).slice(0, 200)); for (const child of x.children) if (!child.matches('b, strong, em, i, a, span, time, small, br')) walk(child); return; } for (const child of x.children) walk(child); }; walk(row); return out; };
  const alike = (el) => [...el.parentElement?.children ?? []].filter((x) => x.localName === el.localName).length > 1;
  const found = all('body *').filter((el) => !el.matches('script, style, noscript, option') && [...el.childNodes].some((c) => c.nodeType === 3 && c.data.trim()) && plain(el.textContent).includes(wanted) && (has(el.textContent) || has(el.innerText)) && shown(el));
  const loose = [];
  let heading = false;
  for (const el of found) {
    if (el.closest('h1, h2, [role=heading][aria-level="1"]')) { heading = true; continue; }
    if (el.closest('nav, title')) continue;
    let row = el.closest('tr, [role=row], [role=listitem], li, article');
    for (let up = el, n = 0; !row && up.parentElement && !up.matches('body, main, form, section') && n < 5; up = up.parentElement, n += 1) if (alike(up) && !up.matches('span, b, i, strong, em, br, small, p, dt, dd, label, td') && (up === el ? plain(up.innerText) !== wanted && up.children.length > 1 : tidy(up.innerText) !== tidy(el.innerText))) row = up;
    /* two cells are a name and what stands under it, and no row of a list */
    if (!row || (row.matches('tr') && !headsOf(row).length && row.children.length <= 2)) { loose.push(el); continue; }
    if (taken.has(row)) continue;
    taken.add(row);
    const heads = headsOf(row), cells = cellsOf(row), facts = {};
    cells.forEach((text, i) => { if (!text) return; const name = heads.length === cells.length && heads[i] ? heads[i] : String(i + 1); facts[name] ??= text; });
    if (heads.length === cells.length) for (const [i, name] of heads.entries()) if (name && !columns[name]) columns[name] = [...new Set([...row.closest('table, [role=table], [role=grid], [role=treegrid]').querySelectorAll('tr, [role=row]')].filter((r) => r.children.length === heads.length && !r.querySelector('th, [role=columnheader]')).slice(0, 200).map((r) => textOf(r.children[i])).filter((t) => t && t.length <= 40))].slice(0, 40);
    if (rows.length < 8) rows.push({ facts, cells: cells.filter(Boolean).slice(0, 30), buttons: buttonsIn(row), links: linksIn(row) });
  }

  /* its own page: the words stand there, or in a field of it, and in no row */
  const labelOf = (el) => { const copy = el.labels?.[0]?.cloneNode(true); for (const x of copy?.querySelectorAll('input, select, textarea, button') ?? []) x.remove(); return tidy(copy?.textContent) || tidy(el.getAttribute('aria-label')); };
  const fields = all('input:not([type=hidden]):not([type=password]):not([type=submit]):not([type=button]):not([type=search]), select, textarea').filter((el) => shown(el) || el.type === 'checkbox'), inField = fields.some((el) => el.localName !== 'select' && has(el.value));
  const page = heading || (!rows.length && (loose.length > 0 || inField)), facts = {}, doubles = new Set();
  /* the foot of the whole page speaks of the page: how long it took, which version it is */
  const foot = (el) => { const f = el.closest('footer, [role=contentinfo]'); return !!f && !f.parentElement?.closest('article, aside, main, section, li, dialog, [role=dialog], [role=main]'); };
  const know = (name, value) => { const key = tidy(name).replace(/\s*[*:]+$/, ''); if (!key || key.length > 40 || !tidy(value)) return; if (facts[key] !== undefined && facts[key] !== tidy(value)) doubles.add(key); else facts[key] = tidy(value).slice(0, 200); };
  if (page) {
    for (const dt of all('dt').filter(shown)) { const dd = dt.nextElementSibling; if (dd?.matches('dd')) know(dt.innerText, textOf(dd)); }
    for (const tr of all('tr').filter((r) => shown(r) && r.children.length === 2 && !headsOf(r).length)) know(tr.children[0].innerText, textOf(tr.children[1]));
    for (const el of fields) {
      const name = labelOf(el);
      if (!name || el.type === 'radio' || el.hasAttribute('data-ux-secret')) continue;
      if (el.localName === 'select') { know(name, el.selectedOptions[0]?.text); columns[name] ??= [...el.options].map((o) => tidy(o.text)).slice(0, 40); } else if (el.type !== 'checkbox') know(name, el.value);
    }
    for (const el of all('p, li, div, span').filter((x) => shown(x) && !x.querySelector('input, select, textarea, p, li, div, table') && !x.closest('nav, table, dl, label') && !foot(x))) { const m = /^([^:]{2,30}):\s+(\S.{0,80})$/.exec(tidy(el.innerText)); if (m) know(m[1], m[2]); }
    /* a name that stands twice with two values is of things inside the record */
    for (const key of doubles) delete facts[key];
  }
  const lines = [...new Set(loose.map((el) => { let block = el; while (block.parentElement && getComputedStyle(block).display.startsWith('inline')) block = block.parentElement; return tidy(block.innerText).slice(0, 200); }))].filter((l) => !Object.values(facts).includes(l)).slice(0, 12);

  /* the numbers beside a heading, a tab or an entry of the menu */
  const numbers = [], known = new Set();
  for (const el of all('h1, h2, h3, h4, caption, legend, summary, [role=heading], [role=tab], nav a, nav button, [role=navigation] a, [aria-selected], [aria-current], [class*=tab] a, [class*=tab] button').filter(shown)) {
    const text = tidy(el.innerText), m = /^(.{1,50}?)[\s(:·•-]*(\d[\d,.]*)\+?\)?$/.exec(text) ?? /^()(\d[\d,.]*)\s*(\D{2,50})$/.exec(text), by = tidy(m?.[1] || m?.[3]);
    /* a day or a year in a heading counts nothing */
    if (/^(\d{1,2}[.,]){0,2}(19|20)\d\d$/.test(m?.[2] ?? '')) continue;
    if (!m || !by || !letter.test(by) || known.has(by) || /\d$/.test(by) || (el.matches('h1, h2') && has(text))) continue;
    known.add(by);
    numbers.push({ by, n: m[2].replace(/[.,]$/, '') });
  }
  const outside = 'nav, header, footer, aside, [role=navigation], [role=banner], [role=tablist]';
  return { rows, ...(page ? { page } : {}), facts, columns, lines, numbers: numbers.slice(0, 30), buttons: page ? [...new Set(all(CONTROL).filter((el) => shown(el) && !el.closest(outside)).map(callOf).filter(Boolean))].slice(0, 30) : [], heading: tidy(all('h1, h2, [role=heading]').find(shown)?.innerText).slice(0, 80) || tidy(document.title).slice(0, 80), first: tidy(document.body?.innerText).slice(0, 160) };
}

/** One address: the page is loaded anew, and read when it rests. Nothing on it is pressed. */
export async function openRecord(tab, order, { ux, quiet, clean, unheard, recordHere, markSecrets }) {
  const wait = (ms) => quiet(tab.waitForTimeout(ms));
  /* to leave a page that is half filled asks nothing: whoever listens for the leaving is called in the order in which they came, so a listener of ours comes too late; the page is emptied, and all of them go with it */
  await quiet(tab.evaluate(() => { document.open(); document.close(); }));
  if (tab.url().split('#')[0] === order.address.split('#')[0]) await quiet(tab.goto('about:blank'));
  const from = Date.now(), answer = await quiet(tab.goto(order.address, { timeout: 12000, waitUntil: 'load' }), null);
  /* a page that listens all day long never ends asking: a stream is not waited for, nor an answer that began and goes on while the page has rested for a while. Of the script of a worker that all tabs share the browser never says that it has come: what is no answer to a question holds a resting page for one second */
  const listens = (request, still) => /^(eventsource|websocket|ping|media)$/.test(request.resourceType()) || (still >= 1000 && !/^(document|xhr|fetch)$/.test(request.resourceType())) || (still >= 1500 && (request.timing()?.responseStart ?? -1) > 0);
  const often = (request) => (ux.seen.get(`${request.method()} ${request.url().split('?')[0]}`)?.length ?? 0) >= 3;
  for (let shape = '', since = Date.now(); Date.now() - from < 14000 && !unheard();) {
    await wait(100);
    const now = await quiet(tab.evaluate(() => `${location.href} ${document.readyState} ${document.body?.innerText.length} ${document.body?.getElementsByTagName('*').length} ${!!document.querySelector('[aria-busy="true"]')}`), String(Math.random()));
    if (now !== shape) { shape = now; since = Date.now(); }
    if (![...ux.pending].some(([request, asked]) => asked >= from && !often(request) && !listens(request, Date.now() - since)) && Date.now() - since >= 350 && !now.includes(' loading ')) break;
  }
  if (order.quiet || unheard()) return { landed: tab.url() };
  const frames = await Promise.all(tab.frames().slice(0, 10).map((frame) => quiet(frame.evaluate(recordHere, order.words), null)));
  const seen = frames.find((f) => f && (f.rows.length || f.page)) ?? frames[0] ?? { rows: [], facts: {}, columns: {}, lines: [], numbers: [], buttons: [], heading: '' };
  await Promise.all(tab.frames().map((frame) => quiet(frame.evaluate(markSecrets, { secrets: ux.secrets }))));
  if (order.shot) await quiet(tab.screenshot({ path: order.shot, scale: 'device', type: 'png', timeout: 8000, style: 'html,body{overflow-x:clip!important}', mask: tab.frames().map((f) => f.locator('[data-ux-secret]')) }));
  return { ...JSON.parse(clean(JSON.stringify(seen))), status: answer?.status() ?? (tab.url().startsWith('chrome-error:') ? 0 : 200), landed: tab.url() };
}
