// What `drive` does inside the browser. As in page.mjs, each function is sent there as text and uses nothing from outside itself but what it is given. `standsHere` and `openerHere`
// run in the page, beside `controlsHere(true)` which has kept the elements of its controls for them; `driveStep` runs in the tool's own process.

/** What stands on the page now: its lines, what each of its controls holds, the windows over it and the number of rows of each list. */
export function standsHere() {
  const tidy = (t) => String(t ?? '').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/[\s\u00a0\u202f]+/g, ' ').trim(), els = window.__uxControls ?? [];
  const seen = (el) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true }), boxOf = (el) => el.getBoundingClientRect(), shown = (el) => seen(el) && boxOf(el).width > 0 && boxOf(el).height > 0;
  const up = (el) => el.parentElement ?? el.getRootNode().host ?? null, inside = (box, el) => { for (let at = el; at; at = up(at)) if (at === box) return true; return false; };
  const roots = [document.body ?? document.documentElement];
  for (let i = 0; i < roots.length; i += 1) for (const el of roots[i].querySelectorAll('*')) if (el.shadowRoot) roots.push(el.shadowRoot);

  /* a window: what calls itself one, or a box that is fixed over the middle of the page and has something to press in it */
  const WINDOW = 'dialog[open], [role=dialog], [role=alertdialog], [aria-modal=true]', windows = roots.flatMap((root) => [...root.querySelectorAll(WINDOW)]).filter(shown);
  for (let at = document.elementFromPoint(innerWidth / 2, innerHeight / 2), box = null; ; at = up(at)) {
    if (at && getComputedStyle(at).position === 'fixed' && boxOf(at).width * boxOf(at).height > innerWidth * innerHeight * 0.06) box = at;
    if (at) continue;
    if (box && !box.querySelector('main, nav') && els.some((el) => inside(box, el)) && !windows.some((w) => inside(box, w) || inside(w, box))) windows.push(box);
    break;
  }
  const outer = windows.filter((w) => !windows.some((o) => o !== w && inside(o, w))), winOf = (el) => { const i = outer.findIndex((w) => inside(w, el)); return i < 0 ? undefined : i; };
  const nameOf = (box) => tidy(box.getAttribute('aria-label') || box.querySelector('h1, h2, h3, h4, legend, [role=heading]')?.textContent).slice(0, 60);

  const trail = (el, by, most) => { const out = []; for (let at = el; at && at !== document.body && out.length < most; at = up(at)) out.unshift(by(at)); return out.join('>'); };
  const nth = (el) => (el.parentNode ? [...el.parentNode.children].indexOf(el) : 0), MENU = '[role=menu], [role=listbox], [class*="dropdown-menu"], [class~="menu"], [popover]';
  /* where something is called out. It is a line of its own, also in the middle of others */
  const CALLS = '[role=alert], [role=status], [aria-live]:not([aria-live=off]), [class*="toast" i], [class*="snackbar" i], [class*="flash" i], [class*="alert" i], [class*="notif" i], [class*="error" i], [class*="message" i]';
  const lines = [], blocks = new Map();
  for (const root of roots) {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walk.nextNode(); node && lines.length < 600; node = walk.nextNode()) {
      const el = node.parentElement;
      if (!el || !node.data.trim() || el.closest('script, style, noscript, option, select, textarea, [data-ux-secret]') || !seen(el)) continue;
      let block = el.closest('button, a[href], summary, [role=button], [role=tab], [role=menuitem]');
      if (!block) for (block = el; block.parentElement && !block.matches(CALLS) && getComputedStyle(block).display.startsWith('inline') && getComputedStyle(block).display !== 'inline-block';) block = block.parentElement;
      const was = blocks.get(block);
      if (was) { was.t += node.data; continue; }
      const win = winOf(el), made = { t: node.data, at: trail(block, (x) => x.localName, 5), spot: trail(block, nth, 40), ...(win === undefined ? {} : { win }), ...(el.closest(MENU) && !el.closest('nav') ? { menu: true } : {}), ...(el.closest('tr, li, [role=row], [role=listitem], article') ? { row: true } : {}), ...(el.closest(CALLS) ? { calls: true } : {}) };
      blocks.set(block, made);
      lines.push(made);
    }
  }
  const lists = roots.flatMap((root) => [...root.querySelectorAll('table, ul, ol, [role=list]')]).filter((el) => shown(el) && !el.closest(`nav, ${MENU}`)).slice(0, 40).map((el) => ({ at: trail(el, nth, 40), rows: (el.localName === 'table' ? [...el.querySelectorAll('tr')].filter((r) => r.querySelector('td')) : [...el.children]).filter(shown).length }));

  const own = (el) => {
    const part = el.closest('nav, header, footer, aside, [role=navigation], [role=banner], [role=contentinfo]'), within = el.closest('main, [role=main], article, dialog, [role=dialog]');
    if (!part || (within && inside(within, part))) return true;
    /* a head or a side with the name of the record in it, and no menu, is of the page */
    return !/^(nav|footer)$/.test(part.localName) && !!part.querySelector('h1, h2') && !part.querySelector('nav, [role=navigation]') && part.querySelectorAll('a[href]').length < 4;
  };
  const yes = (v) => (v === null || v === 'mixed' ? undefined : v === 'true' ? 'yes' : 'no'), attr = (el, name) => el.getAttribute(name);
  const holds = (el) => {
    if (/^(checkbox|radio)$/.test(el.type)) return el.checked ? 'yes' : 'no';
    if (el.localName === 'select') return el.value;
    if ('value' in el && /^(input|textarea)$/.test(el.localName) && !/^(button|submit|reset|image|file)$/.test(el.type)) return el.value;
    if (el.isContentEditable) return tidy(el.innerText);
    return yes(attr(el, 'aria-checked')) ?? yes(attr(el, 'aria-pressed')) ?? (/^(option|tab|radio)$/.test(attr(el, 'role') ?? '') ? yes(attr(el, 'aria-selected')) : undefined);
  };
  /* before the beginning of the page, or above it, where nobody can scroll to */
  const away = (el) => { const r = boxOf(el), right = getComputedStyle(document.documentElement).direction === 'rtl' || document.body?.dir === 'rtl'; return r.bottom + scrollY <= 0 || (right ? r.left >= document.documentElement.clientWidth : r.right + scrollX <= 0); };
  /* which of a row of buttons is the chosen one is told by a class or by a word for those who listen. Where one only looks other than all the rest (`odd`), it may be, and it may as
     well be the one that everybody is to press */
  const button = (el) => !/^(input|textarea|select)$/.test(el.localName), rowOf = (el) => (el.parentElement?.matches('li') ? el.parentElement.parentElement : el.parentElement), CHOSEN = /^(is-|--?)?(active|selected|current|chosen|on)$/i;
  const markOf = (el) => `${[...el.classList].filter((x) => !/focus|hover|ripple|touch/i.test(x)).sort().join(' ')}|${['aria-selected', 'aria-current', 'aria-pressed', 'data-state', 'data-active'].map((name) => attr(el, name) ?? '').join('|')}`;
  const markIn = (el) => {
    const mark = markOf(el), row = rowOf(el), others = els.filter((x) => x !== el && x.localName === el.localName && button(x) && rowOf(x) === row).map(markOf), said = /^(true|page|step|date|time)$/.test(attr(el, 'aria-current') ?? '') || attr(el, 'aria-selected') === 'true';
    return { mark, set: row ? trail(row, nth, 40) : '', ...(said || (others.length && !others.includes(mark) && [...el.classList].some((x) => CHOSEN.test(x))) ? { chosen: true } : others.length > 1 && !others.includes(mark) && new Set(others).size === 1 ? { odd: true } : {}) };
  };
  const values = els.map((el) => {
    const secret = el.type === 'password' || el.hasAttribute('data-ux-secret') || /one-time-code|cc-/.test(el.autocomplete ?? ''), form = el.form ?? el.closest('form'), input = /^(input|textarea|select)$/.test(el.localName), win = winOf(el), v = secret ? '' : holds(el);
    return {
      ...(v === undefined ? {} : { v: String(v).slice(0, 400) }), ...(own(el) ? { own: true } : {}), ...(away(el) ? { out: true } : {}), ...(el.localName === 'a' && el.href === location.href && attr(el, 'href') !== '#' ? { here: true } : {}), ...(win === undefined ? {} : { win }), ...(secret ? { secret } : {}), ...(form ? { form: [...document.forms].indexOf(form) } : {}), ...(button(el) ? markIn(el) : {}), ...(el.matches('button, a[href], summary, input, select, textarea') ? { native: true } : {}),
      ...(el.type === 'radio' ? { group: `${el.name}` } : {}), ...(/^(mailto|tel|sms|whatsapp):/i.test(attr(el, 'href') ?? '') ? { outside: true } : {}), ...(el.closest('[aria-readonly=true]') || el.readOnly ? { off: true } : {}), ...(el.closest('tr, li, [role=row], [role=listitem]') ? { row: true } : {}),
      ...(input ? { tag: el.localName, type: el.type, name: el.name || el.id || '', ...(el.required ? { required: true } : {}), ...Object.fromEntries(['min', 'max', 'maxlength', 'step', 'inputmode'].map((k) => [k, attr(el, k)]).filter(([, x]) => x && x !== 'any')) } : {}),
    };
  });
  const text = document.body?.innerText.trim() ?? '';
  return { title: document.title, lines: lines.map((l) => ({ ...l, t: tidy(l.t).slice(0, 200) })).filter((l) => l.t), values, windows: outer.map((w) => ({ name: nameOf(w) })), lists, ...(text.length < 3 && !document.querySelector('img, canvas, svg, iframe, input, video') ? { blank: true } : {}), ...(document.querySelector('[rel=next], [class*="paginat" i], [class*="pager" i]') ? { more: true } : {}) };
}

/** What stands there to open the closed menu in which this control is. */
export function openerHere(i) {
  const el = window.__uxControls?.[i], details = el?.closest('details:not([open])');
  if (details) return details.querySelector('summary');
  let box = null;
  for (let at = el; at && at !== document.body; at = at.parentElement) if (/^(menu|listbox)$/.test(at.getAttribute('role') ?? '') || getComputedStyle(at).display === 'none' || /(^|[-_\s])(menu|dropdown-menu|popover|popup|dropdown-content)([-_\s]|$)/i.test(at.getAttribute('class') ?? '')) box = at; else if (box) break;
  if (!box) return null;
  const by = box.id && document.querySelector(`[aria-controls="${CSS.escape(box.id)}"], [popovertarget="${CSS.escape(box.id)}"]`), before = box.previousElementSibling;
  return by || (before?.matches('button, [role=button], summary, a, [aria-haspopup]') ? before : before?.querySelector('button, [role=button]') ?? [...box.parentElement.querySelectorAll('button, [role=button], a')].find((x) => !box.contains(x)) ?? box.parentElement);
}

/**
 * One control used once in one way: the page is loaded anew and read, the control is used and what came is read, and the page is loaded anew and read again. That last load is
 * the first one of the next step, so several steps go in one call (`order.steps`, begun within `order.most` ms).
 * `order.do`: `see` reads the page twice over, each time loaded anew; `stand` reads it as it stands; `use` takes steps of drive-plan.mjs; `home` opens the address and no more.
 */
export async function driveStep(tab, order, { ux, quiet, clean, unheard, controlsHere, keyOf, standsHere, openerHere, markSecrets }) {
  const context = tab.context(), wait = (ms) => quiet(tab.waitForTimeout(ms)), shapeOf = () => quiet(tab.evaluate(() => `${location.href} ${document.readyState} ${document.body?.innerText.length} ${document.body?.getElementsByTagName('*').length} ${!!document.querySelector('[aria-busy="true"]')}`), String(Math.random()));
  const often = (request) => (ux.seen.get(`${request.method()} ${request.url().split('?')[0]}`)?.length ?? 0) >= 6 && request.method() === 'GET' && !request.isNavigationRequest();
  /* a page that listens all day long never ends asking: as in form-page.mjs, a stream is not waited for */
  const listens = (request, still) => /^(eventsource|websocket|ping|media)$/.test(request.resourceType()) || (still >= 1000 && !/^(document|xhr|fetch)$/.test(request.resourceType())) || (still >= 1500 && (request.timing()?.responseStart ?? -1) > 0);
  const rest = async (from, still = 220, most = 5000) => {
    for (let shape = '', since = Date.now(); Date.now() - from < most && !unheard();) {
      await wait(50);
      const now = (await shapeOf()).replace(/ \d+ (?=\d+ (true|false)$)/, (n) => ` ${Math.round(Number(n) / 4)} `);
      if (now !== shape) { shape = now; since = Date.now(); }
      if (![...ux.pending].some(([request, asked]) => asked >= from && !often(request) && !listens(request, Date.now() - since)) && Date.now() - since >= still && !now.includes(' loading ')) return;
    }
  };
  /* windows of the system would stop the whole step: what they ask is written down and answered as the step says */
  const calm = (yes) => quiet(tab.evaluate((ok) => {
    const tell = (kind, text) => { window.__uxAsks?.(kind, String(text)); };
    window.alert = (text) => tell('alert', text);
    window.print = () => tell('print', '');
    window.confirm = (text) => { tell('confirm', text); return ok; };
    window.prompt = (text, given) => { tell('confirm', text); return ok ? given || 'Trial' : null; };
  }, !!yes));
  /* it is told to this side at once: an act that leads to another page takes with it whatever was written down in the one before */
  if (!ux.asks) { ux.asks = []; await quiet(context.exposeFunction('__uxAsks', (kind, text) => { ux.asks.push({ kind, text }); })); }
  const askedNow = async () => ux.asks.splice(0).map((a) => ({ ...a, text: clean(a.text) }));
  /* whoever listens for the leaving goes with the page (form-page.mjs says why) */
  const load = async (yes) => {
    await quiet(tab.evaluate(() => { document.open(); document.close(); }));
    if (tab.url().split('#')[0] === order.address.split('#')[0]) await quiet(tab.goto('about:blank'));
    const from = Date.now(), answer = await quiet(tab.goto(order.address, { timeout: 8000, waitUntil: 'load' }), null);
    await rest(from, 150);
    await calm(yes);
    return answer?.status() ?? 0;
  };
  const look = async () => {
    for (let n = 0; n < 2; n += 1) {
      const got = await quiet(tab.evaluate(controlsHere, true), null), mine = got && order.words ? await quiet(tab.evaluate(rowsOf, { words: order.words, many: got.controls.map((c) => c.many > 1) }), []) : [], stands = got && await quiet(tab.evaluate(standsHere), null);
      if (!stands || stands.values.length !== got.controls.length) { await wait(200); continue; }
      const count = new Map(), { values, ...rest1 } = stands;
      const controls = got.controls.map((c, i) => { const one = { ...c, ...values[i], words: clean(c.words) }, key = clean(keyOf(c)), n1 = count.get(key) ?? 0; count.set(key, n1 + 1); return { ...one, ...(mine[i] ? { mine: true } : {}), ...(one.v === undefined ? {} : { v: clean(one.v) }), key, nth: n1 }; });
      return { url: clean(got.url), ...rest1, lines: stands.lines.map((l) => ({ ...l, t: clean(l.t) })), controls, ...(stands.more || controls.some((c) => !c.opens && /^(next|more|load more|show more|older|הבא|עוד|הצג עוד|טען עוד)(\s|$)/i.test(c.words)) ? { more: true } : {}) };
    }
    return { url: tab.url(), title: '', lines: [], controls: [], windows: [], lists: [], unread: true };
  };
  /* its menu may be called by who wrote this record, or by what stands in it now: then it is known by what it is itself, a button with no words by its picture */
  /* which controls stand in the row of one record, known by its words. Of a button that stands in every row the first one alone was kept: here it is the one of this row */
  const rowsOf = ({ words, many }) => {
    const said = (el) => (el.innerText ?? '').toLowerCase().includes(words.toLowerCase()), called = (el) => `${el.localName} ${el.type ?? ''} ${(el.innerText ?? '').trim()} ${el.getAttribute('aria-label') ?? ''} ${el.title ?? ''}`, kept = window.__uxControls ?? [];
    return kept.map((el, i) => {
      for (let at = el.parentElement, n = 0; at && !at.matches('body, main, table, tbody, ul, ol') && n < 8; at = at.parentElement, n += 1) {
        const rows = [...at.parentElement.children].filter((x) => x.localName === at.localName), row = rows.length > 1 || at.matches('tr, li, [role=row], [role=listitem]');
        /* a list of one has no other row beside it */
        if (said(at)) return !at.querySelector('h1, table, [role=table]') && (row || !at.querySelector('h2, ul, ol'));
        const twin = many[i] && row && rows.filter(said).flatMap((x) => [...x.querySelectorAll(el.localName)]).find((x) => called(x) === called(el));
        if (twin) { kept[i] = twin; return true; }
      }
      return false;
    });
  };
  const itself = (key) => key?.split('|').slice(3).join('|');
  const indexOf = (seen, ref) => {
    /* the button of another form, or one with no words in another place, looks the same and does something else */
    const placeOf = (key) => key?.split('|')[1], stranger = (c) => placeOf(c.key) !== placeOf(ref.key) && (c.kind === 'send' || placeOf(ref.key)?.startsWith('form') || itself(ref.key).startsWith('('));
    /* the button of a row is that of the row of this record, and of no other one */
    if (ref.mine) return seen.controls.findIndex((c) => c.key === ref.key && c.mine);
    const all = seen.controls, exact = all.findIndex((c) => c.key === ref.key && c.nth === (ref.nth ?? 0)), like = exact < 0 && itself(ref.key) ? all.filter((c) => c.kind === ref.kind && itself(c.key) === itself(ref.key) && !stranger(c)) : [], near = like.filter((c) => c.key.split('|')[1] === ref.key.split('|')[1]);
    if (exact >= 0 || like.length) return exact >= 0 ? exact : all.indexOf(near[ref.nth ?? 0] ?? near[0] ?? like[0]);
    return all.findIndex((c) => c.kind === ref.kind && c.words === ref.words && ref.words && (!ref.key || !stranger(c)));
  };
  const element = async (i) => (await quiet(tab.evaluateHandle((n) => window.__uxControls?.[n] ?? null, i), null))?.asElement() ?? null;
  const press = async (el) => {
    if (await quiet(el.click({ timeout: 1500 }).then(() => true), false)) return true;
    const label = (await quiet(el.evaluateHandle((x) => x.labels?.[0] ?? null), null))?.asElement();
    return !!label && quiet(label.click({ timeout: 1200 }).then(() => true), false);
  };
  /** The element of a control, with the menu around it opened where it stands in a closed one. */
  const find = async (ref, seen) => {
    let now = seen ?? await look(), i = indexOf(now, ref);
    if (i >= 0 && now.controls[i].folded) {
      const opener = (await quiet(tab.evaluateHandle(openerHere, i), null))?.asElement(), from = Date.now();
      if (opener) { await press(opener); await rest(from, 120, 2500); now = await look(); i = indexOf(now, ref); if (i >= 0 && now.controls[i].folded) { await quiet(opener.hover({ timeout: 800 })); await wait(200); now = await look(); i = indexOf(now, ref); } }
    }
    const el = i >= 0 && !now.controls[i].folded ? await element(i) : null;
    return el && { el, i, c: now.controls[i], seen: now };
  };
  const valueOf = (el) => quiet(el.evaluate((x) => (/^(checkbox|radio)$/.test(x.type) ? (x.checked ? 'yes' : 'no') : x.isContentEditable && !('value' in x) ? x.innerText.trim() : /^(input|textarea|select)$/.test(x.localName) ? x.value : (['aria-checked', 'aria-pressed', 'aria-selected'].map((a) => x.getAttribute(a)).find(Boolean) === 'true' ? 'yes' : 'no'))), '');
  /** Another value into a control, as a person would. What it really holds afterwards is what counts. */
  const set = async ({ el, c }, v) => {
    const from = await valueOf(el), put = { key: c.key, nth: c.nth, kind: c.kind, from: clean(from) };
    if (c.tag === 'select') {
      const to = await quiet(el.evaluate((x, wanted) => { const free = [...x.options].filter((o) => !o.disabled && (o.value !== '' || o.value === wanted)), i = free.findIndex((o) => o.value === x.value); return (free.find((o) => o.value === wanted || (wanted && o.text.trim() === wanted)) ?? free.filter((o) => o.value !== x.value)[Math.max(0, i) % Math.max(1, free.length - 1)])?.value ?? null; }, v ?? null), null);
      const was = clean(await quiet(el.evaluate((x) => x.selectedOptions[0]?.text.trim() ?? ''), ''));
      if (to === null || to === from) return { ...put, to: from, none: true };
      await quiet(el.selectOption({ value: to }, { timeout: 1500 }));
      return { ...put, was, to: clean(to), text: clean(await quiet(el.evaluate((x) => x.selectedOptions[0]?.text.trim() ?? ''), '')) };
    }
    if (c.kind === 'tick' || c.kind === 'choice') { if (v === undefined || v !== from) await press(el); return { ...put, to: await valueOf(el) }; }
    if (v === undefined) return { ...put, to: from, none: true };
    if (/^(date|time|datetime-local|month|week|range|color|number)$/.test(c.type ?? '')) await quiet(el.fill(v, { timeout: 1500 }));
    else {
      await quiet(el.click({ timeout: 1200 }));
      await quiet(el.focus());
      await quiet(tab.keyboard.press('ControlOrMeta+a'));
      await quiet(tab.keyboard.insertText(v));
    }
    return { ...put, to: clean(await valueOf(el)) };
  };
  const snap = async (path) => {
    if (!path || unheard()) return;
    await quiet(tab.evaluate(markSecrets, { secrets: ux.secrets }));
    await quiet(tab.screenshot({ path, scale: 'device', type: 'png', timeout: 6000, style: 'html,body{overflow-x:clip!important}', mask: [tab.locator('[data-ux-secret]')] }));
  };

  if (order.do === 'home') return { status: await load() };
  if (order.do === 'stand') return { look: await look(), address: tab.url() };
  /** What the server answered and which scripts broke, from now until it is asked to stop. */
  const listen = () => {
    const answers = [], errors = [], pages = context.pages().length, told = ux.told.length, files = ux.files?.length ?? 0;
    let anew = false;
    const heard = (response) => {
      const request = response.request(), method = request.method(), status = response.status();
      let main = false;
      try { main = request.isNavigationRequest() && request.frame() === tab.mainFrame(); } catch { /* another tab */ }
      if (main) anew = true;
      if (method === 'GET' && status < 500) return;
      let body = '';
      try { body = request.postData() ?? ''; } catch { /* no text */ }
      answers.push({ method, path: clean(new URL(request.url()).pathname), status, ...(main ? { page: true } : {}), ...(/graphql|"query"\s*:/.test(`${request.url()} ${body}`) && !/\bmutation\b/.test(body) && /\bquery\b|"query"\s*:\s*"\s*\{/.test(body) ? { reads: true } : {}) });
    };
    const broke = (error) => { if (errors.length < 10) errors.push(clean(String(error?.message ?? error)).slice(0, 300)); };
    context.on('response', heard);
    tab.on('pageerror', broke);
    return { answers, errors, wrote: () => answers.some((a) => a.method !== 'GET') || [...ux.pending.keys()].some((r) => r.method() !== 'GET'), stop: async () => {
      context.off('response', heard);
      tab.off('pageerror', broke);
      const said = ux.told.slice(told).map((x) => (x === 'file' ? 'it asks for a file' : x.startsWith('program') ? `it opens another program (${x.slice(8)})` : x === 'picker' ? 'it asks for a file' : ''));
      if ((ux.files?.length ?? 0) > files || ux.saving?.size) said.push('a file was made');
      const extra = context.pages().slice(pages);
      for (const one of extra) await quiet(one.close());
      return { answers, errors, ...(anew ? { anew } : {}), ...(extra.length || said.some(Boolean) ? { told: [...new Set([...said.filter(Boolean), ...(extra.length ? ['a new tab opened'] : [])])].join(', ') } : {}) };
    } };
  };

  if (order.do === 'see') {
    const looks = [], usual = new Set(), thrown = new Set(), first = listen(), status = await load();
    looks.push(await look());
    /* long enough for a clock, and for what a page draws a moment later */
    await wait(1100);
    looks.push(await look());
    await load();
    looks.push(await look());
    const { answers, errors } = await first.stop();
    for (const a of answers) if (a.method !== 'GET') usual.add(`${a.method} ${a.path}`);
    for (const e of errors) thrown.add(e);
    return { looks, status, usual: [...usual], thrown: [...thrown], broke: answers.filter((a) => a.status >= 500) };
  }

  /** What saves the value that was just put into this control: the button of its form, or one beside it that says so. */
  const saverOf = async (at, before) => {
    const now = await look(), { c } = at, plain = /^(save|update|apply|done|ok|שמור|שמירה|עדכן|עדכון|החל|אישור|סיום)(\s|$)/i, woke = now.controls.findIndex((x) => ['act', 'send'].includes(x.kind) && x.own && !x.off && !x.folded && plain.test(x.words) && x.win === c.win && !before.controls.some((o) => o.key === x.key && o.nth === x.nth && !o.off && !o.folded));
    const savers = order.savers ?? [], ofForm = c.form === undefined ? [] : now.controls.flatMap((x, i) => (x.kind === 'send' && x.form === c.form && !x.folded ? [i] : [])), saves = ofForm.filter((i) => savers.includes(`${now.controls[i].key}#${now.controls[i].nth}`));
    /* a form that one button sends and another one closes the record with: the first of the two, once it is awake */
    const inForm = saves.find((i) => !now.controls[i].off) ?? saves[0] ?? ofForm[0] ?? -1, beside = inForm >= 0 || woke >= 0 ? -1 : await quiet(at.el.evaluate((el, { words, any }) => {
      for (let box = el.parentElement, n = 0; box && n < 6 && !box.matches('main, body, form, section, article'); box = box.parentElement, n += 1) {
        const near = (list) => list.filter((i) => box.contains(window.__uxControls[i])), [said] = near(words), all = near(any);
        if (said !== undefined) return said;
        /* the one button beside the one field is its own, whatever its words */
        if (all.length) return all.length === 1 && box.querySelectorAll('input:not([type=hidden]), select, textarea').length === 1 ? all[0] : -1;
      }
      return -1;
    }, Object.fromEntries([['words', (x) => plain.test(x.words)], ['any', () => true]].map(([name, is]) => [name, now.controls.flatMap((x, i) => (['act', 'send'].includes(x.kind) && x.form === c.form && !x.off && savers.includes(`${x.key}#${x.nth}`) && is(x) ? [i] : []))]))), -1), i = inForm >= 0 ? inForm : woke >= 0 ? woke : beside;
    return i < 0 ? null : { el: await element(i), c: now.controls[i] };
  };
  const bubbleOf = (el) => quiet(el.evaluate((x) => { const f = x.form ?? x.closest('form'), wrong = f && !f.noValidate && !x.formNoValidate && [...f.elements].find((e) => e.matches(':invalid') && e.localName !== 'fieldset'); return wrong ? wrong.validationMessage : null; }), null);
  /** Every field of the window or the form that was opened, each with another value. */
  const fillAll = async (fields) => {
    const puts = [];
    for (const f of fields) { const at = await find(f); if (at && !at.c.off && !at.c.secret && !(at.c.group && at.c.v === 'yes')) { const put = await set(at, f.v); if (!put.none && put.to !== put.from) puts.push(put); } }
    return puts;
  };
  /** Opens what leads to the control, one press after the other. */
  const openTo = async (refs) => {
    for (const ref of refs ?? []) {
      for (const put of ref.put ?? []) { const field = await find(put); if (field) await set(field, put.v); }
      const at = await find(ref), from = Date.now(); if (!at || !await press(at.el)) return false;
      await rest(from, 150, 4000);
    }
    return true;
  };

  const did = [], began = Date.now();
  /* the page as it was loaded last, and nobody touched it since */
  let fresh = null;
  for (const one of order.steps) {
    const from = Date.now();
    if (did.length && from - began > order.most) break;
    const raw = await stepOf(one);
    if (unheard()) return { did };
    did.push({ ...raw, ms: Date.now() - from });
    if (raw.gone) break;
  }
  return { did };

  async function stepOf({ step, turns, fills, shots = [] }) {
    const out = { turns: [] }, yes = step.yes || step.how === 'cancelled';
    if (fresh) await calm(yes);
    else {
      const status = await load(yes);
      fresh = await look();
      if (status >= 400 || fresh.blank) return { gone: true, status };
    }
    const start = fresh, kept = await stored();
    for (const now of turns) {
      const turn = { before: fresh, answers: [], errors: [], asked: [] };
      fresh = null;
      if (!await openTo(step.open)) return { ...out, missing: true };
      /* what the way there changed is not of the act itself */
      if (step.open?.length && step.how === 'mouse') turn.stood = await look();
      if (step.how === 'cancelled') await leaveIt(turn, step, fills); else if (!await useIt(turn, step, now, fills)) return { ...out, missing: true };
      out.turns.push(turn);
      if (unheard() || !turn.after) return out;
      await snap(shots[0]);
      /* what stands there once it is loaded anew is looked at elsewhere (walk.mjs) */
      if (step.once) return out;
      /* what is stored a moment later is stored: the second look gives it that moment */
      if (step.second) await wait(1200);
      const again = await load(yes);
      turn.loaded = await look();
      await snap(shots[1]);
      if (again >= 400) { turn.loaded.gone = true; return { ...out, gone: true }; }
      fresh = turn.loaded;
    }
    /* A press that changed a part of the page for another one, which only the browser remembers ("write in the old editor"): what comes next would look in vain for all that stood there.
       What the browser keeps is put back as it was. Where the server was told of it, or a sign-in was renewed on the way, nothing is touched. */
    const has = new Set(fresh.controls.map((c) => c.key)), lost = start.controls.filter((c) => c.own && !c.folded && !has.has(c.key)).length;
    if (kept && lost > 2 && start.url === fresh.url && !out.turns.some((t) => t.answers.some((a) => a.method !== 'GET' && !a.reads)) && await putBack(kept)) { await load(yes); fresh = await look(); }
    return out;
  }
  /** What the browser itself remembers for this address. It stays in the browser: it may hold a sign-in, and is never written down. */
  async function stored() { return quiet(tab.evaluate(() => ({ at: location.origin, local: Object.entries(localStorage), session: Object.entries(sessionStorage) })), null); }
  async function putBack(kept) {
    return quiet(tab.evaluate(({ at, local, session }) => {
      if (location.origin !== at) return false;
      let other = false;
      for (const [box, was] of [[localStorage, new Map(local)], [sessionStorage, new Map(session)]]) {
        for (const k of Object.keys(box)) if (!was.has(k)) { box.removeItem(k); other = true; }
        for (const [k, v] of was) if (box.getItem(k) !== v) { box.setItem(k, v); other = true; }
      }
      return other;
    }, kept), false);
  }

  /** The control is used, and whatever keeps its value is pressed. */
  async function useIt(turn, step, now, fills) {
    const wanted = now.ref ?? step, found = await find(wanted) ?? (step.swap && await find(step.swap));
    if (!found) return false;
    /* of several that exclude each other, one that is chosen by now has nothing to do: another of them is taken */
    const spare = found.c.group !== undefined && found.c.v === 'yes' ? found.seen.controls.find((x) => x.group === found.c.group && x.form === found.c.form && x.v === 'no' && !x.off) : null, at = (spare && await find(spare)) || found, ref = at.c;
    /* a button that sleeps until something is written wakes by what is put first */
    if (at.c.off && !now.prior && !fills?.length) return false;
    if (ref.key !== step.key || ref.nth !== step.nth) turn.used = { key: ref.key, nth: ref.nth };
    const from = Date.now(), typing = ['field', 'tick', 'choice'].includes(at.c.kind) && step.how !== 'key', { c, el } = at;
    const ears = listen();
    if (fills) turn.put = await fillAll(fills);
    if (at.c.off && !now.prior) {
      let open = false;
      for (const end = Date.now() + 2000; !open && Date.now() < end;) { open = await quiet(el.evaluate((x) => !x.matches(':disabled, [aria-disabled=true]')), false) || !((await find(ref))?.c.off ?? true); if (!open) await wait(100); }
      if (!open) { await ears.stop(); return false; }
    }
    if (step.how === 'key') {
      for (const more of now.with ?? []) { const other = await find(more); if (other) await set(other, more.v); }
      if (now.prior) { const prior = await find(now.prior); if (prior) turn.put = await set(prior, now.prior.v); }
      const again = await find(ref), target = again?.el ?? el;
      const reached = await quiet(target.evaluate((x) => { x.focus(); let a = document.activeElement; while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement; const own = a === x || (x.contains(a) && a !== document.body); return own && (x.tabIndex >= 0 || /^(tab|menuitem\w*|option|radio|treeitem)$/.test(x.getAttribute('role') ?? '') || x.type === 'radio'); }), false);
      if (!reached) turn.unreachable = true;
      else await quiet(tab.keyboard.press(step.press));
    } else if (!typing) { if (!await press(el)) { await ears.stop(); turn.covered = true; turn.told = 'it cannot be pressed: something lies over it'; turn.after = await look(); return true; } }
    else {
      for (const more of now.with ?? []) { const other = await find(more); if (other) await set(other, more.v); }
      const own = now.with?.length ? await find(ref) ?? at : at;
      turn.put = await set(own, now.v);
      if (!turn.put.none) {
        await rest(from, 200);
        if (c.kind === 'field' && !ears.wrote()) { await quiet(own.el.evaluate((x) => x.blur())); await rest(Date.now(), 200); }
        if (!ears.wrote() && !await opensNow(turn.before)) {
          const saver = await saverOf(own, turn.before);
          if (saver?.el) { turn.saved = { key: saver.c.key, nth: saver.c.nth, words: saver.c.words }; const pressed = Date.now(); await press(saver.el); await rest(pressed); if (!ears.wrote()) { const bubble = await bubbleOf(saver.el); if (bubble) turn.bubble = clean(bubble); } }
          else {
            /* some fields save a moment after the last letter, and some at Enter */
            for (const until = Date.now() + 900; Date.now() < until && !ears.wrote();) await wait(80);
            if (!ears.wrote() && c.kind === 'field' && c.tag === 'input') { await quiet(own.el.focus()); await quiet(tab.keyboard.press('Enter')); }
          }
        }
      }
    }
    await rest(typing ? Date.now() : from);
    if (!typing && !ears.wrote() && ['send'].includes(c.kind)) { const bubble = await bubbleOf(el); if (bubble) turn.bubble = clean(bubble); }
    turn.after = await look();
    turn.asked = await askedNow();
    /* a value that goes back by itself */
    const at2 = turn.after.controls.find((x) => x.key === c.key && x.nth === c.nth);
    if (at2?.v !== undefined && at2.v !== c.v && step.how === 'mouse') { await wait(700); turn.later = await look(); }
    Object.assign(turn, await ears.stop());
    return true;
  }
  async function opensNow(was) { const now = await look(); return now.windows.length > was.windows.length; }

  /** What opened is filled and left without its save, opened once more, and left again. */
  async function leaveIt(turn, step, fills) {
    turn.opened = await look();
    const ears = listen();
    turn.put = await fillAll(fills ?? []);
    await rest(Date.now(), 200, 2500);
    turn.early = ears.answers.filter((a) => a.method !== 'GET').length || undefined;
    const from = Date.now(), windows = turn.opened.windows.length;
    if (step.out === 'Escape') await quiet(tab.keyboard.press('Escape'));
    else if (step.out === 'back') await quiet(tab.goBack({ timeout: 3000, waitUntil: 'commit' }));
    else if (step.out === 'beside') { await look(); const point = await quiet(besidePoint(), null); if (!point) turn.told = 'nothing beside it can be pressed'; else await quiet(tab.mouse.click(point.x, point.y)); }
    else { const by = await find({ ...step.by, kind: 'act', words: step.out }); if (by) await press(by.el); else turn.told = 'its way out was not there'; }
    await rest(from);
    turn.after = await look();
    turn.asked = await askedNow();
    if (step.window ? turn.after.windows.length >= windows && step.out !== 'back' : turn.put.some((p) => turn.after.controls.some((c) => c.key === p.key && c.nth === p.nth))) turn.stays = true;
    Object.assign(turn, await ears.stop());
    if (!turn.stays && step.out !== 'back' && turn.after.url === turn.before.url && !turn.answers.length && await openTo(step.open)) turn.reopened = await look();
  }
  /** A point beside the window that lies over the page, where nothing of the page would be pressed. */
  async function besidePoint() {
    return tab.evaluate(() => {
      const up = (el) => el.parentElement ?? el.getRootNode().host ?? null, CALLED = 'dialog[open], [role=dialog], [role=alertdialog], [aria-modal=true]';
      let holder = [...document.querySelectorAll(CALLED)].findLast((el) => el.checkVisibility());
      if (!holder) for (let at = document.elementFromPoint(innerWidth / 2, innerHeight / 2); at; at = up(at)) if (getComputedStyle(at).position === 'fixed') holder = at;
      if (!holder) return null;
      /* the holder may be the shade itself: the window is the smallest box in it that has all of its controls */
      const mine = window.__uxControls.filter((el) => holder.contains(el));
      let box = mine[0]?.parentElement ?? holder;
      while (box !== holder && !(mine.every((el) => box.contains(el)) && (getComputedStyle(box).backgroundColor !== 'rgba(0, 0, 0, 0)' || box.parentElement === holder))) box = box.parentElement ?? holder;
      const r = box.getBoundingClientRect(), points = [[6, 6], [innerWidth - 7, 6], [6, innerHeight - 7], [innerWidth - 7, innerHeight - 7], [6, innerHeight / 2], [innerWidth - 7, innerHeight / 2], [innerWidth / 2, 6], [innerWidth / 2, innerHeight - 7]];
      for (const [x, y] of points) {
        if (x > r.left - 4 && x < r.right + 4 && y > r.top - 4 && y < r.bottom + 4) continue;
        const hit = document.elementFromPoint(x, y);
        if (hit && !hit.closest('a, button, input, select, textarea, label, summary, [role=button], [onclick]')) return { x, y };
      }
      return null;
    });
  }
}
