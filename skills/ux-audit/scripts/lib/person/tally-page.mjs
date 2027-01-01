// `tally`, what is seen: each function is sent as text and uses nothing from outside itself. `numbersHere` runs in a page after `readList` (sift-page.mjs), and
// `openLists` in the tool's own process: it opens addresses in tabs of its own beside the member's, reads each list over all its pages, and presses nothing but the way on.

/** The links that can be seen here: [{ url, text, beside, label, trail, row, x, y }]. `row`: which row of the list it stands in; `beside`: a number that stands alone beside it. */
export function numbersHere() {
  const tidy = (t) => String(t ?? '').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/[\s\u00a0\u202f]+/g, ' ').trim();
  const first = (el) => (typeof el.className === 'string' ? el.className : el.getAttribute('class') ?? '').trim().split(/\s+/)[0].replace(/\d+/g, '');
  const rows = window.__uxSift?.rows ?? [], rowOf = new Map(rows.map((r, i) => [r, i])), out = [];
  /* marked as the one that is chosen now */
  const isOn = (a) => [a, a.closest('li, [role=tab]')].some((el) => el && (/(^|[-_\s])(active|current|selected|chosen)([-_\s]|$)/i.test(typeof el.className === 'string' ? el.className : '') || /^(true|page)$/.test(el.getAttribute('aria-current') ?? '') || el.getAttribute('aria-selected') === 'true' || el.getAttribute('aria-pressed') === 'true'));
  for (const a of document.querySelectorAll('a[href]')) {
    if (out.length >= 600) break;
    if (!/^https?:$/.test(a.protocol) || a.origin !== location.origin || a.hasAttribute('download') || a.closest('[aria-hidden=true], pre, code')) continue;
    if (!a.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || !a.getClientRects().length) continue;
    let row = -1;
    for (let at = a; at; at = at.parentElement) if (rowOf.has(at)) { row = rowOf.get(at); break; }
    const text = tidy(a.innerText), up = a.parentElement;
    /* a number beside it belongs to it only where nothing else stands there */
    let beside = '';
    if (!/\d/.test(text) && up && up.querySelectorAll('a[href]').length === 1) { const rest = tidy(tidy(up.innerText).replace(text, ' ')); if (/^\(?\d[\d,]*\)?$/.test(rest)) beside = rest; }
    if (row < 0 && !/\d/.test(text) && !beside) continue;
    const trail = [];
    for (let at = a; at && at !== document.body && trail.length < 5; at = at.parentElement) trail.unshift(`${at.localName}.${first(at)}`);
    const box = a.getBoundingClientRect();
    out.push({ url: a.href.replace(/#(?![!/]).*$/, ''), text: text.slice(0, 120), ...(beside ? { beside } : {}), label: tidy(a.getAttribute('aria-label') || a.title || '').slice(0, 60), trail: trail.join('>'), ...(isOn(a) ? { chosen: true } : {}), row, x: Math.round(box.x + scrollX), y: Math.round(box.y + scrollY) });
  }
  return out;
}

/** `order`: { urls: [{ url, shot, mark }], tabs, lasts, ceiling: {pages, rows} }. Each: { url, asked, status, list: {found, sign, rows, whole}, links }, or { asked, failed }. Those that the time did not carry are not in the answer. */
export async function openLists(page, order, { readList, numbersHere }) {
  const context = page.context(), ux = context.__ux, mine = context.pages().at(-1), until = Date.now() + order.lasts;
  const heard = ux ? Object.fromEntries(['said', 'told', 'held', 'fell', 'files', 'papers', 'sent'].map((k) => [k, ux[k].length])) : {};
  const session = await mine.evaluate(() => [location.origin, Object.entries(sessionStorage)]).catch(() => null), size = mine.viewportSize();
  const waiting = [...order.urls], done = [];
  const lane = async () => {
    const tab = await context.newPage(), pending = new Set();
    await tab.addInitScript((kept) => {
      window.alert = () => {}; window.confirm = () => false; window.prompt = () => null; window.print = () => {};
      if (kept && location.origin === kept[0]) try { for (const [k, v] of kept[1]) if (sessionStorage.getItem(k) === null) sessionStorage.setItem(k, v); } catch { /* closed to the page */ }
    }, session);
    if (size) await tab.setViewportSize(size).catch(() => {});
    tab.on('request', (r) => pending.add(r));
    for (const name of ['requestfinished', 'requestfailed']) tab.on(name, (r) => pending.delete(r));
    const rest = async (started) => {
      let shape = '', since = Date.now();
      for (;;) {
        await tab.waitForTimeout(50);
        const now = await tab.evaluate(() => { const t = document.body?.innerText ?? ''; let h = 0; for (let i = 0; i < t.length; i += 1) h = (h * 31 + t.charCodeAt(i)) | 0; return `${document.readyState} ${h} ${!!document.querySelector('[aria-busy="true"]')}`; }).catch(() => String(Date.now()));
        if (now !== shape) { shape = now; since = Date.now(); }
        const still = Date.now() - since;
        if (now.startsWith('complete') && still >= (pending.size ? 1200 : 200)) return;
        if (Date.now() - started > 8000) return;
      }
    };
    const read = (ask = { trail: null, tokens: null }) => tab.evaluate(readList, ask).catch(() => null);
    const wordsIn = (r) => r.rows.map((x) => x.words).join('\n');
    try {
      while (waiting.length && Date.now() + 3500 < until) {
        const one = waiting.shift(), started = Date.now(), got = { asked: one.url };
        let response = null;
        try { pending.clear(); await tab.goto('about:blank'); response = await tab.goto(one.url, { waitUntil: 'commit', timeout: 8000 }); } catch (error) { got.failed = /Download is starting/.test(error.message) ? 'a file' : 'it did not open'; done.push(got); continue; }
        await rest(started);
        const ask = one.ask ?? undefined;
        let r = await read(ask);
        if (!r) { await tab.waitForTimeout(300); r = await read(ask); }
        if (!r) { got.failed = 'it could not be read'; done.push(got); continue; }
        Object.assign(got, { url: tab.url(), status: response?.status() ?? 200, links: await tab.evaluate(numbersHere).catch(() => []) });
        if (one.shot) {
          if (one.mark) await tab.evaluate(({ x, y }) => scrollTo(Math.max(0, x - innerWidth / 2), Math.max(0, y - innerHeight / 2)), one.mark).catch(() => {});
          await tab.screenshot({ path: one.shot, type: 'png', scale: 'css', timeout: 4000, style: 'html,body{overflow-x:clip!important}' }).then(() => { got.shot = one.shot; }, () => {});
        }
        const { found } = r, again = ask ?? { trail: r.trail, tag: r.tag, tokens: r.tokens, sign: r.sign, others: r.others }, { sign } = again, rows = [...r.rows];
        let whole = r.rows.length < 500;
        for (let n = 1; r.next; n += 1) {
          if (n >= order.ceiling.pages || rows.length >= order.ceiling.rows || Date.now() + 1500 > until) { whole = false; break; }
          const el = (await tab.evaluateHandle((i) => window.__uxSift?.els[i] ?? null, r.next.i).catch(() => null))?.asElement(), before = wordsIn(r), began = Date.now(), how = r.next.how, had = r.rows.length;
          if (!el) break;
          if (!await el.click({ timeout: 1500 }).then(() => true, () => false)) await el.evaluate((n2) => n2.click()).catch(() => {});
          await rest(began);
          const now = await read(again);
          if (!now) { whole = false; break; }
          if (wordsIn(now) === before || !now.found) break;
          rows.push(...(how === 'more' ? now.rows.slice(had) : now.rows));
          r = now;
        }
        /* a list that grows when one comes to its end */
        while (found && whole && !r.next && r.rows.length > 4 && r.rows.length === rows.length && Date.now() + 1500 < until) {
          const began = Date.now();
          await tab.evaluate(() => { window.__uxSift.rows.at(-1)?.scrollIntoView({ block: 'end' }); scrollTo(0, document.documentElement.scrollHeight); }).catch(() => {});
          await rest(began);
          const now = await read(again);
          if (!now || now.rows.length <= r.rows.length) break;
          rows.push(...now.rows.slice(r.rows.length));
          r = now;
          if (rows.length >= order.ceiling.rows) whole = false;
        }
        got.list = { found, sign, ask: again, ...(ask ? { by: 'like' } : {}), whole, rows: rows.map(({ links, words }) => ({ links: links.slice(0, 6), words: words.slice(0, 120) })) };
        done.push(got);
      }
    } finally { await tab.close().catch(() => {}); }
  };
  try { await Promise.all(Array.from({ length: Math.min(order.tabs, waiting.length) }, lane)); } finally {
    /* what was heard of these tabs goes with them: the member's next look tells of the member's page alone */
    if (ux) for (const [name, length] of Object.entries(heard)) if (ux[name].length > length) ux[name].length = length;
    await mine.bringToFront().catch(() => {});
  }
  return done;
}
