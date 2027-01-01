// What `probe` does inside the browser. As in page.mjs, each function is sent there as text and uses nothing from outside itself but what it is given.
// `formHere` and `linesHere` run in the page, `probeStep` in the tool's own process.

/**
 * The form of the button with these words, and every field of it. The elements are kept in the page (`__uxForm`) for the hands. Several such buttons: the one in whose form the
 * cursor is, else the only form in which something was filled, else `at`, the place among them that was taken at first; else none, and how many there are.
 */
export function formHere({ send, at }) {
  const roots = [document];
  for (let i = 0; i < roots.length; i += 1) for (const el of roots[i].querySelectorAll('*')) if (el.shadowRoot) roots.push(el.shadowRoot);
  const all = (selector) => roots.flatMap((root) => [...root.querySelectorAll(selector)]);
  const tidy = (text) => String(text ?? '').replace(/[\u00ad\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/[’‘`´׳]/g, "'").replace(/[“”„״]/g, '"').replace(/\s+/g, ' ').trim();
  const plain = (text) => tidy(text).toLowerCase();
  const shown = (el) => { const r = el.getBoundingClientRect(); return el.checkVisibility({ visibilityProperty: true }) && r.width > 0 && r.height > 0; };
  /* what stands in a box that is closed to nothing, or outside the page where no scrolling leads, has a size of its own and is seen by nobody: a bait for robots, a trap for a browser that fills in by itself */
  const reached = (el) => {
    const r = el.getBoundingClientRect(), root = document.documentElement;
    if (r.bottom + scrollY <= 0 || (getComputedStyle(root).direction === 'rtl' ? r.left + scrollX >= root.clientWidth : r.right + scrollX <= 0)) return false;
    for (let up = el.parentElement ?? el.getRootNode().host; up; up = up.parentElement ?? up.getRootNode().host) { const box = up.getBoundingClientRect(); if ((box.width <= 1 || box.height <= 1) && /hidden|clip/.test(getComputedStyle(up).overflow)) return false; }
    return true;
  };
  const FIELDS = 'input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=reset]):not([type=image]), textarea, select, [contenteditable=""], [contenteditable=true]';
  const fieldsOf = (scope) => [...new Set([...scope.querySelectorAll(FIELDS), ...(scope.elements ?? [])])].filter((el) => el.matches(FIELDS));
  const scopeOf = (button) => { if (button.form) return button.form; for (let up = button.closest('form') ?? button.parentElement; up; up = up.parentElement ?? up.getRootNode().host) if (up.matches('form') || fieldsOf(up).length) return up; return null; };
  const wanted = plain(send), called = (el) => [el.matches('input') ? el.value : el.innerText, el.getAttribute('aria-label')].map(plain);
  const pressable = all('button, input[type=submit], input[type=button], input[type=image], [role=button], a[href]').filter(shown);
  const exact = pressable.filter((el) => called(el).includes(wanted)), found = (exact.length ? exact : pressable.filter((el) => called(el).some((w) => w && ` ${w} `.includes(` ${wanted} `)))).filter(scopeOf);
  const front = found.filter((el) => el.closest('dialog[open], [role=dialog], [role=alertdialog], [aria-modal=true]')), list = front.length ? front : found;
  delete window.__uxForm;
  if (!list.length) return { none: true };
  const cursor = (() => { let el = document.activeElement; while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement; return el; })();
  const isFilled = (el) => (/^(checkbox|radio)$/.test(el.type) ? el.checked !== el.defaultChecked : el.tagName === 'SELECT' ? false : el.value !== undefined && el.value !== el.defaultValue);
  let button = at === undefined ? null : list[at] ?? null;
  if (!button && at === undefined) {
    const held = list.filter((b) => scopeOf(b).contains(cursor) && cursor !== document.body), filled = list.filter((b) => fieldsOf(scopeOf(b)).some(isFilled));
    button = list.length === 1 ? list[0] : held.length === 1 ? held[0] : filled.length === 1 ? filled[0] : null;
  }
  if (!button) return { several: list.length };
  const scope = scopeOf(button), parts = {}, fields = [];
  const labelOf = (el) => {
    const own = (node) => { const copy = node.cloneNode(true); for (const x of copy.querySelectorAll('input, select, textarea, button, option, script, style')) x.remove(); return tidy(copy.textContent); };
    const by = el.getAttribute('aria-labelledby')?.split(/\s+/).map((id) => el.getRootNode().getElementById?.(id)?.textContent ?? '').join(' ');
    let text = tidy([...el.labels ?? []].map(own).join(' ')) || tidy(el.getAttribute('aria-label')) || tidy(by);
    for (let node = el.previousSibling, n = 0; !text && node && n < 3; node = node.previousSibling, n += 1) { if (node.nodeType === 1 && node.matches('input, select, textarea, button')) break; text = tidy(node.textContent).slice(-60); }
    return text || tidy(el.placeholder) || tidy(el.title) || tidy(el.name) || tidy(el.id);
  };
  const valueOf = (el) => (el.type === 'checkbox' ? (el.checked ? 'yes' : 'no') : el.isContentEditable && !('value' in el) ? el.innerText.replace(/\n$/, '') : el.value ?? '');
  const put = (label, more, els) => {
    const clean = tidy(label).replace(/\s*[*:]+\s*$/, '').slice(0, 60) || 'a field with no name';
    let key = clean;
    for (let n = 2; parts[key]; n += 1) key = `${clean} (${n})`;
    parts[key] = els;
    fields.push({ key, label: clean, ...more });
  };
  const asks = (el, label) => !!el.required || el.getAttribute('aria-required') === 'true' || /\*/.test(label) || (/(^|[\s(])(required|חובה)([\s)]|$)/i.test(label) && !/not required|optional|לא חובה/i.test(label));
  for (const el of fieldsOf(scope)) {
    const label = labelOf(el), secret = el.type === 'password' || el.hasAttribute('data-ux-secret') || /one-time-code|cc-csc/.test(el.autocomplete ?? '');
    if (![el, ...el.labels ?? []].some((x) => shown(x) && reached(x))) continue;
    const off = el.matches(':disabled') || !!el.readOnly || el.getAttribute('aria-disabled') === 'true';
    if (el.type === 'radio') {
      if (Object.values(parts).some((els) => els.includes(el))) continue;
      const group = el.name ? fieldsOf(scope).filter((x) => x.type === 'radio' && x.name === el.name) : [el], legend = tidy(el.closest('fieldset')?.querySelector('legend')?.textContent) || tidy(el.closest('[role=radiogroup]')?.getAttribute('aria-label'));
      put(legend || el.name || label, { tag: 'input', type: 'radio', name: el.name, required: group.some((x) => x.required), off: group.every((x) => x.matches(':disabled')), value: group.find((x) => x.checked)?.value ?? '', options: group.map((x) => ({ value: x.value, text: labelOf(x), off: x.matches(':disabled') })) }, group);
      continue;
    }
    const min = el.getAttribute('min'), max = el.getAttribute('max'), most = el.getAttribute('maxlength');
    put(label, {
      tag: el.localName, type: el.type ?? 'text', name: el.name || el.id || '', required: asks(el, label), ...(off ? { off } : {}), ...(secret ? { secret } : {}), value: secret ? '' : valueOf(el), filled: !!valueOf(el),
      ...(min ? { min } : {}), ...(max ? { max } : {}), ...(most ? { maxlength: most } : {}), ...(el.step && el.step !== 'any' ? { step: el.step } : {}), ...(el.getAttribute('inputmode') ? { inputmode: el.getAttribute('inputmode') } : {}), ...(el.getAttribute('list') ? { list: true } : {}),
      ...(el.localName === 'select' ? { options: [...el.options].map((o) => ({ value: o.value, text: tidy(o.text).slice(0, 60), off: o.disabled })) } : {}),
    }, [el]);
  }
  window.__uxForm = { scope, button, parts };
  /* the browser itself stops such a form before anything goes out, and says so in a bubble of its own */
  const natively = scope.matches('form') && !scope.noValidate && !button.formNoValidate && (button.type === 'submit' || button.type === 'image'), wrong = natively ? fieldsOf(scope).find((el) => el.matches(':invalid')) : null;
  const marks = Object.fromEntries(Object.entries(parts).map(([key, [el]]) => [key, `${el.getAttribute('aria-invalid')} ${el.className} ${el.parentElement?.className}`]));
  return { at: list.indexOf(button), of: list.length, window: !!scope.closest('dialog, [role=dialog], [aria-modal=true]'), fields, marks, dead: button.matches(':disabled, [aria-disabled=true]'), ...(wrong ? { bubble: wrong.validationMessage } : {}) };
}

/** Every line of words that is seen in this document, and of each whether it stands in a list, calls out, or stands beside the field `key` of the form. */
export function linesHere(key) {
  const roots = [document.body ?? document.documentElement], out = [], blocks = new Map(), field = key && window.__uxForm?.parts[key]?.[0];
  for (let i = 0; i < roots.length; i += 1) for (const el of roots[i].querySelectorAll('*')) if (el.shadowRoot) roots.push(el.shadowRoot);
  const box = field?.isConnected ? field.getBoundingClientRect() : null, told = field?.isConnected ? `${field.getAttribute('aria-describedby') ?? ''} ${field.getAttribute('aria-errormessage') ?? ''}`.split(/\s+/).filter(Boolean) : [];
  const range = document.createRange();
  for (const root of roots) {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walk.nextNode(); node && out.length < 3000; node = walk.nextNode()) {
      const el = node.parentElement;
      if (!el || !node.data.trim() || el.closest('script, style, noscript, option, select, textarea') || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
      let block = el;
      while (block.parentElement && getComputedStyle(block).display.startsWith('inline')) block = block.parentElement;
      range.selectNodeContents(node);
      const r = range.getBoundingClientRect(), beside = !!box && r.width > 0 && (told.some((id) => el.closest(`#${CSS.escape(id)}`)) || (r.top < box.bottom + 56 && r.bottom > box.top - 56 && r.left < box.right + 200 && r.right > box.left - 200));
      const line = blocks.get(block);
      if (line) { line.text += node.data; line.near ||= beside; continue; }
      const made = { text: node.data, near: beside, ...(el.closest('td, th, li, dd, [role=cell], [role=gridcell], [role=listitem]') ? { cell: true } : {}), ...(el.closest('[role=alert], [role=status], [aria-live], .error, .errors, .alert, .toast, .flash, .notice, .warning') ? { calls: true } : {}) };
      blocks.set(block, made);
      out.push(made);
    }
  }
  return out.map((line) => ({ ...line, text: line.text.replace(/\s+/g, ' ').trim().slice(0, 300) })).filter((line) => line.text);
}

/** The row, and the page, of a record that is known by one of these words: its cells, and the address that leads into it. `fields`: what stands in the fields of this page. */
export function madeHere(marks) {
  const tidy = (text) => String(text ?? '').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim();
  const roots = [document.body ?? document.documentElement];
  for (let i = 0; i < roots.length; i += 1) for (const el of roots[i].querySelectorAll('*')) if (el.shadowRoot) roots.push(el.shadowRoot);
  const has = (text) => marks.some((m) => String(text ?? '').includes(m)), out = { fields: [], title: false };
  const ROW = 'tr, li, [role=row], [role=listitem], article';
  const alike = (el) => { const all = [...el.parentElement?.children ?? []].filter((x) => x.localName === el.localName); return all.length > 1; };
  for (const root of roots) {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walk.nextNode(); node && !out.row; node = walk.nextNode()) {
      const el = node.parentElement;
      if (!el || !has(node.data) || el.closest('script, style, noscript, textarea, select, [data-ux-secret]') || !el.checkVisibility({ visibilityProperty: true })) continue;
      if (el.closest('h1, h2, title')) { out.title = true; continue; }
      let row = el.closest(ROW);
      for (let up = el, n = 0; !row && up.parentElement && up !== document.body && n < 6; up = up.parentElement, n += 1) if (alike(up) && !/^(span|b|i|strong|em|br|small|p)$/.test(up.localName) && up.innerText.trim() !== tidy(node.data)) row = up;
      if (!row) { out.page = true; continue; }
      const cells = row.localName === 'tr' || row.getAttribute('role') === 'row' ? [...row.children] : [row, ...row.querySelectorAll('*')].filter((x) => [...x.childNodes].some((c) => c.nodeType === 3 && c.data.trim()) && !x.closest('button, script, style, option'));
      const inside = (a) => { const at = new URL(a.href, location.href), last = at.hash.length > 2 ? at.hash : at.pathname; return at.origin === location.origin && (has(a.textContent) || a.contains(row) || /\/(edit|\d+|[0-9a-f-]{16,})\/?$/i.test(last)) && !/delete|remove|cancel|approve|pay|send|logout|sign-?out/i.test(last); };
      const links = [...row.querySelectorAll('a[href]'), ...(row.closest('a[href]') ? [row.closest('a[href]')] : [])].filter(inside), link = links.find((a) => /edit/i.test(a.href)) ?? links[0];
      out.row = { cells: cells.slice(0, 40).map((c) => tidy(c.innerText ?? c.textContent).slice(0, 400)), ...(link ? { link: link.href } : {}) };
    }
  }
  for (const root of roots) for (const el of root.querySelectorAll('input:not([type=hidden]):not([type=password]):not([type=submit]):not([type=button]), textarea, select')) {
    /* a window that was closed keeps what was typed in it, and nobody sees it */
    if (el.hasAttribute('data-ux-secret') || (el.type === 'radio' && !el.checked) || out.fields.length >= 80 || !el.checkVisibility({ visibilityProperty: true })) continue;
    out.fields.push({ name: el.name || el.id || '', type: el.type, value: el.type === 'checkbox' ? (el.checked ? 'yes' : 'no') : el.value, ...(el.localName === 'select' ? { text: tidy(el.selectedOptions[0]?.text) } : {}) });
  }
  return out;
}

/**
 * One step: the page is opened anew, the form is filled as it was with one other value in it, sent, and read; and then, where it is asked for, opened again, read, and put back.
 * `order.do`: `see` reads the form that stands there and keeps what is hidden in it, in the memory of this browser alone; `open` opens it anew and reads it; `step` is the whole.
 */
export async function probeStep(tab, order, { ux, quiet, clean, unheard, formHere, linesHere, madeHere, markSecrets }) {
  const { send, at, address, open } = order, context = tab.context(), out = {};
  const wait = (ms) => quiet(tab.waitForTimeout(ms));
  const kept = (ux.probes ??= {})[order.id] ??= {};
  let home = null;
  /* the form may stand in a frame */
  const find = async (place = at) => {
    let several = null;
    for (const frame of tab.frames().slice(0, 20)) { const form = await quiet(frame.evaluate(formHere, { send, at: place }), null); if (form?.fields) { home = frame; return form; } if (form?.several) several = form; }
    return several ?? { none: true };
  };
  const linesOf = async (key) => (await Promise.all(tab.frames().slice(0, 20).map((frame) => quiet(frame.evaluate(linesHere, key), [])))).flat().map((l) => ({ ...l, text: clean(l.text) }));
  const shapeOf = () => quiet(tab.evaluate(() => `${location.href} ${document.readyState} ${document.body?.innerText.length} ${document.body?.getElementsByTagName('*').length} ${!!document.querySelector('[aria-busy="true"]')}`), String(Math.random()));
  const often = (request) => (ux.seen.get(`${request.method()} ${request.url().split('?')[0]}`)?.length ?? 0) >= 3 && request.method() === 'GET' && !request.isNavigationRequest();
  /* a page that listens all day long never ends asking: a stream is not waited for, nor an answer that began and goes on while the page has rested for a while. Of the script of a worker that all tabs share the browser never says that it has come: what is no answer to a question holds a resting page for one second */
  const listens = (request, still) => /^(eventsource|websocket|ping|media)$/.test(request.resourceType()) || (still >= 1000 && !/^(document|xhr|fetch)$/.test(request.resourceType())) || (still >= 1500 && (request.timing()?.responseStart ?? -1) > 0);
  const rest = async (from, still = 250, most = 6000) => {
    for (let shape = '', since = Date.now(); Date.now() - from < most && !unheard();) {
      await wait(60);
      const now = await shapeOf();
      if (now !== shape) { shape = now; since = Date.now(); }
      if (![...ux.pending].some(([request, asked]) => asked >= from && !often(request) && !listens(request, Date.now() - since)) && Date.now() - since >= still && !now.includes(' loading ')) return;
    }
  };
  /* windows of the system would stop this whole step: what they say is written down, an "are you sure" is answered with no */
  const calm = () => Promise.all(tab.frames().map((frame) => quiet(frame.evaluate(() => {
    if (window.__uxAsked) return;
    window.__uxAsked = [];
    window.alert = (text) => { window.__uxAsked.push({ kind: 'alert', text: String(text) }); };
    window.confirm = (text) => { window.__uxAsked.push({ kind: 'confirm', text: String(text) }); return false; };
    window.prompt = (text) => { window.__uxAsked.push({ kind: 'prompt', text: String(text) }); return null; };
  }))));
  const asked = async () => (await Promise.all(tab.frames().map((frame) => quiet(frame.evaluate(() => window.__uxAsked ?? []), [])))).flat().map((a) => ({ ...a, text: clean(a.text) }));

  /* the words of `--open`: a button that stands once, or "words of its row > the button", or what is pressed first and what is pressed then */
  const pressIn = (words, rows, place) => tab.evaluateHandle(({ words: name, rows: around, place: nth }) => {
    const roots = [document];
    for (let i = 0; i < roots.length; i += 1) for (const el of roots[i].querySelectorAll('*')) if (el.shadowRoot) roots.push(el.shadowRoot);
    const plain = (text) => String(text ?? '').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
    const all = roots.flatMap((root) => [...root.querySelectorAll('button, a, summary, input[type=button], input[type=submit], [role=button], [role=menuitem], [role=tab], [role=link], [onclick], tr, li')]).filter((el) => el.checkVisibility({ visibilityProperty: true }));
    const called = all.filter((el) => [el.matches('input') ? el.value : el.innerText, el.getAttribute('aria-label'), el.title].some((w) => plain(w) === plain(name))), found = called.filter((el) => !called.some((other) => other !== el && el.contains(other)));
    window.__uxPlaces = found.length;
    if (found.length < 2) return found[0] ?? null;
    if (nth !== undefined && !around) return found[nth] ?? null;
    for (const row of around ?? []) {
      const near = found.filter((el) => { for (let up = el.parentElement, n = 0; up && n < 8; up = up.parentElement, n += 1) { if (found.some((o) => o !== el && up.contains(o))) return false; if (plain(up.innerText).includes(plain(row))) return true; } return false; });
      if (near.length === 1) { window.__uxPlace = found.indexOf(near[0]); return near[0]; }
    }
    return nth === undefined ? null : found[nth] ?? null;
  }, { words, rows, place });
  /* Leaving a page that is half filled asks nothing here. The browser calls whoever listens for the leaving in the order in which they came, so a listener of ours comes too late: the page is emptied, and all of them go with it */
  const leave = () => quiet(tab.evaluate(() => { document.open(); document.close(); }));
  const openAnew = async () => {
    await leave();
    const bare = (url) => url.split('#')[0];
    if (bare(tab.url()) === bare(address)) await quiet(tab.goto('about:blank'));
    const from = Date.now(), answer = await quiet(tab.goto(address, { timeout: 8000, waitUntil: 'load' }), null);
    await rest(from, 120);
    await calm();
    if (open) {
      const parts = open.split(' > ').map((p) => p.trim()), last = parts.at(-1), rows = parts.length > 1 ? [...parts.slice(0, -1), ...order.alsoRows ?? []] : null;
      let el = (await pressIn(last, rows, order.openAt)).asElement();
      if (!el && rows) { const first = (await pressIn(parts[0])).asElement(); if (first) { await quiet(first.click({ timeout: 2000 })); await rest(Date.now(), 120); el = (await pressIn(last)).asElement(); } }
      const [places, place] = await tab.evaluate(() => [window.__uxPlaces, window.__uxPlace]);
      if (!el) return { missing: open, places };
      if (place !== undefined) out.openAt = place;
      const pressed = Date.now();
      await quiet(el.click({ timeout: 3000 }));
      await rest(pressed, 120);
    }
    for (const until = Date.now() + 4000; ;) {
      const form = await find();
      if (form.fields && (order.count === undefined || form.fields.length >= order.count || Date.now() > until - 2500)) return { ...form, status: answer?.status() };
      if (Date.now() > until || unheard()) return { gone: true, status: answer?.status() };
      await wait(100);
    }
  };
  const partOf = async (key, n = 0) => (await quiet(home.evaluateHandle(([k, i]) => window.__uxForm?.parts[k]?.[i] ?? null, [key, n]), null))?.asElement() ?? null;
  const setTo = async (field, value, asTyped) => {
    const { key } = field;
    if (field.type === 'radio') { const n = field.options.findIndex((o) => o.value === value), el = n >= 0 && await partOf(key, n); if (el) await quiet(el.evaluate((x) => x.click())); return; }
    const el = await partOf(key);
    if (!el) return;
    if (field.type === 'checkbox') { if (await quiet(el.isChecked(), false) !== (value === 'yes')) await quiet(el.evaluate((x) => x.click())); return; }
    if (field.tag === 'select') {
      /* what can be chosen may hang on another field, and come only now */
      for (const until = Date.now() + 2500; Date.now() < until && !await quiet(el.evaluate((x, v) => [...x.options].some((o) => o.value === v), value), true);) await wait(80);
      await quiet(el.selectOption({ value }, { timeout: 1500 }));
      return;
    }
    if (!asTyped || /^(date|time|datetime-local|month|week|range|color)$/.test(field.type)) { await quiet(el.fill(value, { timeout: 2000, force: true }), undefined); return; }
    /* as a person would: what is there is marked, and the field takes what it takes. A limit of letters holds only so */
    await quiet(el.focus());
    await quiet(tab.keyboard.press('ControlOrMeta+a'));
    await quiet(tab.keyboard.press('Backspace'));
    if (value) await quiet(tab.keyboard.insertText(value));
    await quiet(el.evaluate((x) => x.blur()));
  };
  const fill = async (form, values) => {
    for (const field of form.fields) {
      const value = field.secret ? kept[field.key] : values[field.key];
      if (value === undefined || field.off || field.type === 'file') continue;
      /* a field may have been drawn again since: its value is asked for now */
      if (field.secret || value !== await valueNow(field)) await setTo(field, value);
    }
  };
  const valueNow = async (field) => { const now = (await find()).fields?.find((f) => f.key === field.key); return now?.value; };
  const press = async () => {
    const answers = [], heard = (response) => {
      const request = response.request();
      let main = false;
      try { main = request.isNavigationRequest() && request.frame() === tab.mainFrame(); } catch { /* another tab */ }
      if (request.method() !== 'GET' || main) answers.push({ method: request.method(), url: request.url(), status: response.status() });
    };
    context.on('response', heard);
    const pages = context.pages().length, from = Date.now(), button = (await home.evaluateHandle(() => window.__uxForm.button)).asElement();
    await quiet(button.click({ timeout: 2500 }));
    await rest(from);
    return { from, answers, done: async () => { context.off('response', heard); for (const extra of context.pages().slice(pages)) await quiet(extra.close()); } };
  };
  const snap = async (path, key) => {
    if (!path) return;
    const el = key && home && await partOf(key);
    if (el) await quiet(el.evaluate((x) => { const r = x.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) x.scrollIntoView({ block: 'center' }); }));
    await Promise.all(tab.frames().map((frame) => quiet(frame.evaluate(markSecrets, { secrets: ux.secrets }))));
    await quiet(tab.screenshot({ path, scale: 'device', type: 'png', timeout: 6000, style: 'html,body{overflow-x:clip!important}', mask: tab.frames().map((f) => f.locator('[data-ux-secret]')) }));
  };
  const told = (form) => (form.fields ? { ...form, fields: form.fields.map((f) => ({ ...f, value: clean(f.value) })) } : form);
  const read = async (form) => Object.fromEntries((form.fields ?? []).map((f) => [f.key, clean(f.value)]));

  if (order.do === 'see') {
    const form = await find();
    if (!form.fields) return { form };
    for (const f of form.fields.filter((x) => x.secret)) { const value = await quiet((await partOf(f.key)).evaluate((x) => x.value), ''); if (value) { kept[f.key] = value; if (!ux.secrets.includes(value)) ux.secrets.push(value); } }
    /* how many places the words of `--open` have is known before the page is left */
    let places;
    if (open) { await pressIn(open.split(' > ').at(-1)); places = await tab.evaluate(() => window.__uxPlaces); }
    return { form: told(form), address: tab.url(), places };
  }
  const opened = await openAnew();
  out.opened = { ...told(opened), address: tab.url() };
  if (order.do === 'open' || !opened.fields) { if (order.shot) await snap(order.shot); return out; }

  await fill(opened, order.fill);
  if (order.do === 'fill') return out;
  const filled = await find();
  if (!filled.fields) return { ...out, opened: { gone: true } };
  out.filled = await read(filled);
  const { put } = order, before = await linesOf(put?.key);
  if (put) { const field = filled.fields.find((f) => f.key === put.key); if (!field) return { ...out, lacks: put.key }; await setTo(field, put.typed, true); await wait(60); }
  const ready = await find();
  if (!ready.fields) return { ...out, opened: { gone: true } };
  out.held = put ? clean(ready.fields.find((f) => f.key === put.key)?.value ?? '') : null;
  if (put && (order.known ?? []).includes(out.held)) return { ...out, known: true };
  out.sent = await read(ready);
  out.dead = ready.dead;
  await calm();
  await quiet(home.evaluate(() => {
    window.__uxCame = [];
    new MutationObserver((changes) => { for (const c of changes) for (const node of c.type === 'characterData' ? [c.target] : c.addedNodes) { const text = (node.innerText ?? node.data ?? '').trim(); if (text && text.length < 300 && window.__uxCame.length < 100) window.__uxCame.push(text); } }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }));
  const went = ready.dead ? { answers: [], from: Date.now(), done: () => undefined } : await press();
  let after = await find(), lines = await linesOf(put?.key);
  const isNew = () => lines.some((l) => !before.some((b) => b.text === l.text));
  /* "nothing is said" is said only after a while: some words come late */
  if (after.fields && !isNew() && !unheard()) for (const until = Date.now() + 1200; Date.now() < until && !isNew();) { await wait(150); lines = await linesOf(put?.key); }
  if (after.fields) after = await find();
  await went.done?.();
  const came = await quiet(home.evaluate(() => window.__uxCame ?? []), []);
  Object.assign(out, {
    answers: went.answers, landed: tab.url(), form: !!after.fields, before, lines, came: after.fields ? came.map(clean) : [], asked: await asked(),
    after: after.fields ? await read(after) : null, marked: !!after.fields && !!put && after.marks[put.key] !== ready.marks[put.key], ...(after.bubble !== undefined ? { bubble: after.bubble } : {}),
  });
  await snap(order.shot, put?.key);
  if (order.marks) {
    out.made = await quiet(tab.evaluate(madeHere, order.marks), null);
    if (order.follow && out.made?.row?.link) {
      const from = Date.now();
      await leave();
      if (out.made.row.link.split('#')[0] === tab.url().split('#')[0]) await quiet(tab.goto('about:blank'));
      await quiet(tab.goto(out.made.row.link, { timeout: 8000, waitUntil: 'load' }));
      await rest(from, 150);
      out.inside = { ...await quiet(tab.evaluate(madeHere, order.marks), {}), address: tab.url(), lines: (await linesOf()).map((l) => l.text).slice(0, 200) };
      await snap(order.checked);
    }
  }
  if (order.check && !unheard()) {
    const again = await openAnew();
    out.again = told(again);
    if (again.fields) {
      out.stands = await read(again);
      await snap(order.checked, put?.key);
      /* put back at once: whatever stands there now and not at first */
      const differ = again.fields.filter((f) => !f.off && !f.secret && f.type !== 'file' && order.back[f.key] !== undefined && order.back[f.key] !== f.value);
      if (differ.length) {
        await fill(again, order.back);
        await find();
        const back = await press();
        await back.done?.();
        out.back = back.answers.map((a) => a.status);
      }
    }
  }
  return out;
}
