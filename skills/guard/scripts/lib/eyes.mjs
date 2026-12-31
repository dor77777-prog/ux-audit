// What runs inside the browser and inside the browser tool, sent there as text: each function uses nothing but what it is given.
// `lines` everything that is written on the screen, `at` what stands at a point, `seek` where a thing that was learned stands now.

/** In one document. `ask` is { at: {x, y} } or { seek: target } or { words, within } (do they stand here, and since when) or nothing. */
export function inside(ask) {
  const PRESS = 'a[href], button, label, summary, input[type=button], input[type=submit], input[type=reset], input[type=image], input[type=checkbox], input[type=radio], [role=button], [role=link], [role=tab], [role=menuitem], [role=option], [role=checkbox], [role=radio], [role=switch]';
  const FIELD = 'input:not([type=button]):not([type=submit]):not([type=reset]):not([type=image]):not([type=checkbox]):not([type=radio]):not([type=hidden]), textarea, select, [contenteditable=""], [contenteditable=true]';
  const ROW = 'tr, li, [role=row], [role=listitem]';
  const tidy = (text) => String(text ?? '').replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim();
  const up = (el) => el.parentElement ?? el.getRootNode().host ?? null;
  const near = (el, selector) => { for (let at = el; at; at = up(at)) if (at.matches(selector)) return at; return null; };
  const holds = (a, b) => { for (let at = b; at; at = at.parentNode ?? at.host) if (at === a) return true; return false; };
  const shown = (el) => { if (!el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const hidden = (el) => el.type === 'password' || el.hasAttribute('data-ux-secret');
  const roots = [document.body ?? document.documentElement];
  for (let i = 0; i < roots.length; i += 1) for (const el of roots[i].querySelectorAll('*')) if (el.shadowRoot) roots.push(el.shadowRoot);
  const all = (selector) => roots.flatMap((root) => [...root.querySelectorAll(selector)]);

  /* What is written in an element, as it is seen, and beside a field the word that stands before it. */
  const textOf = (el) => tidy(el.innerText ?? el.textContent).slice(0, 160);
  const labelOf = (el) => {
    const by = el.getAttribute('aria-labelledby'), said = by && by.split(/\s+/).map((id) => el.getRootNode().getElementById?.(id)?.textContent ?? '').join(' ');
    const own = tidy([...(el.labels ?? [])].map((l) => [...l.childNodes].filter((n) => !holds(n, el)).map((n) => n.textContent).join(' ')).join(' ')) || tidy(el.getAttribute('aria-label')) || tidy(said);
    if (own) return own.slice(0, 80);
    if (tidy(el.placeholder)) return tidy(el.placeholder).slice(0, 80);
    for (let at = el.previousSibling, n = 0; at && n < 4; at = at.previousSibling, n += 1) { if (at.nodeType === 1 && at.matches(`${FIELD}, br + br`)) break; if (tidy(at.textContent)) return tidy(at.textContent).slice(-80); }
    return tidy(el.title).slice(0, 80);
  };
  const isTick = (el) => el.matches('input[type=checkbox], input[type=radio], [role=checkbox], [role=radio], [role=switch]');
  const kindOf = (el) => (el.matches(FIELD) ? 'field' : isTick(el) ? 'tick' : el.matches('a[href], [role=link]') ? 'link' : el.matches(PRESS) ? 'button' : 'text');
  const nameOf = (el) => (el.matches(FIELD) ? labelOf(el) : isTick(el) ? tidy(`${labelOf(el)} ${el.value === 'on' ? '' : el.value ?? ''}`) : textOf(el) || tidy(el.getAttribute('aria-label')) || tidy(el.matches('input') ? el.value || el.alt : '') || tidy(el.title) || tidy(el.querySelector('img[alt], svg title')?.alt ?? el.querySelector('svg title')?.textContent)).slice(0, 160);
  const keyOf = (el) => (el.matches(FIELD) || isTick(el) ? el.id || el.name || '' : el.id || '') || '';
  const styleOf = (el) => `${el.tagName} ${typeof el.className === 'string' ? tidy(el.className) : ''}`;
  const rowOf = (el) => {
    const plain = near(el, ROW);
    if (plain) return textOf(plain);
    const least = textOf(el).length + 6;
    for (let at = el; at && at !== document.body; at = up(at)) if (at.parentElement && [...at.parentElement.children].filter((n) => styleOf(n) === styleOf(at)).length > 1 && textOf(at).length > least) return textOf(at);
    return '';
  };
  const offOf = (el) => el.disabled === true || el.getAttribute('aria-disabled') === 'true' || !!el.closest('fieldset:disabled');
  const own = (el) => tidy([...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join(' '));
  /* something that is pressed and does not say so: the outermost that shows the hand */
  const handOf = (el) => { if (getComputedStyle(el).cursor !== 'pointer') return null; let at = el; while (at.parentElement && getComputedStyle(at.parentElement).cursor === 'pointer') at = at.parentElement; return at; };

  /* whole words, as an eye reads them: a geresh and an apostrophe are one, and so are the dashes */
  const flat = (text) => text.toLowerCase().replace(/[\u05f3\u2018\u2019`\u00b4]/g, "'").replace(/[\u05f4\u201c-\u201e]/g, '"').replace(/[\u05be\u2010-\u2014]/g, '-');
  const has = (text, words) => { const [t, w] = [flat(tidy(text)), flat(tidy(words))]; for (let at = t.indexOf(w); w && at !== -1; at = t.indexOf(w, at + 1)) if ((!/[\p{L}\p{N}]/u.test(w[0]) || !/[\p{L}\p{N}]/u.test(t[at - 1] ?? '')) && (!/[\p{L}\p{N}]/u.test(w.at(-1)) || !/[\p{L}\p{N}]/u.test(t[at + w.length] ?? ''))) return true; return false; };

  /* what a press reaches of a wide page: on a phone it is less than what the browser calls its window */
  const eye = window === top ? window.__guardEye?.() : null, view = eye ? { left: eye.left, top: eye.top, right: eye.left + eye.width, bottom: eye.top + eye.height } : { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
  const hitAt = (x, y) => { let hit = document.elementFromPoint(x, y); while (hit?.shadowRoot) { const inner = hit.shadowRoot.elementFromPoint(x, y); if (!inner || inner === hit) break; hit = inner; } return hit; };
  const pressables = () => all(PRESS).filter(shown);
  /* What somebody means who only says its words: something that is pressed, and else the words themselves. */
  const byWords = (words) => {
    const things = pressables(), leaves = all('*').filter((el) => own(el) && shown(el)), is = (el) => flat(nameOf(el)) === flat(tidy(words));
    for (const found of [things.filter(is), things.filter((el) => has(nameOf(el), words)), leaves.filter((el) => flat(own(el)) === flat(tidy(words))), leaves.filter((el) => has(own(el), words))]) {
      const list = found.filter((el) => !found.some((n) => n !== el && holds(el, n)) && !(el.tagName === 'LABEL' && found.includes(el.control)));
      if (list.length) return list.every((el) => el.href && el.href === list[0].href) ? list.slice(0, 1) : list;
    }
    return [];
  };
  /* Those of a list that stand in the same row, or on the same card, as some words. When the row of the words has none and its neighbours do, there is none: the neighbour's is never taken for it. */
  const besideOf = (words, list) => {
    const found = new Set(), classes = (el) => tidy(typeof el.className === 'string' ? el.className : '').split(' ').filter(Boolean);
    const kin = (a, b) => a.tagName === b.tagName && (styleOf(a) === styleOf(b) || classes(a).some((c) => classes(b).includes(c)));
    const says = (el) => { let text = textOf(el); for (const p of el.querySelectorAll(PRESS)) text = text.replace(textOf(p), ''); return /[\p{L}\p{N}]/u.test(text); };
    for (const leaf of [...all('*').filter((el) => has(own(el), words)), ...all(FIELD).filter((el) => has(String(el.value ?? ''), words))].filter(shown)) {
      const row = near(leaf, `${ROW}, article`), take = (box) => { const mine = list.filter((el) => holds(box, el)); for (const el of mine) found.add(el); return mine.length > 0; };
      if (row && (take(row) || !row.matches('li, [role=listitem]'))) continue;
      let at = row ?? leaf, alone = true;
      for (; at && at !== document.body; at = up(at)) {
        const others = [...at.parentElement?.children ?? []].filter((n) => n !== at && kin(n, at));
        if (others.length) alone = false;
        if (others.length && (take(at) || others.some((n) => says(n) && list.some((el) => holds(n, el))))) break;
      }
      // nothing else of any kind stands beside it
      if (alone && list.length === 1) found.add(list[0]);
    }
    return [...found];
  };
  /* in a row that carries the mark of another round, and not the one of this */
  const isTheirs = (el, mark) => { const row = near(el, ROW), marks = row ? [...new Set([...textOf(row).matchAll(new RegExp(mark.any, 'giu'))].map((m) => m[0]))] : []; return marks.length === 1 && !has(textOf(row), mark.own); };
  const candidates = (target) => {
    const same = (el) => kindOf(el) === target.kind, clean = (text) => text.toLowerCase(), noNumbers = (text) => clean(text).replace(/\d+/g, '#');
    if (target.kind === 'any') return byWords(target.words);
    if (target.kind === 'field' && target.mark) { const fields = all(FIELD).filter(shown), exact = fields.filter((el) => flat(nameOf(el)) === flat(target.words)); return exact.length ? exact : fields.filter((el) => has(nameOf(el), target.words)); }
    if (target.kind === 'field') {
      /* a field for a file that nothing names: by its look alone, and by its place among those that look so */
      if (target.file && !target.key && !target.name) return all('input[type=file]').filter((el) => shown(el) && !nameOf(el) && !keyOf(el) && styleOf(el) === target.style);
      const fields = all(FIELD).filter(shown), byKey = target.key ? fields.filter((el) => keyOf(el) === target.key) : [];
      return byKey.length === 1 ? byKey : fields.filter((el) => target.name && clean(nameOf(el)) === clean(target.name));
    }
    if (target.kind === 'text') {
      const leaves = all('*').filter((el) => own(el) && shown(el)), exact = leaves.filter((el) => clean(own(el)) === clean(target.words ?? target.name));
      return exact.length ? exact : leaves.filter((el) => has(textOf(el), target.words ?? target.name));
    }
    const things = pressables();
    if (!target.name) return things.filter((el) => same(el) && !nameOf(el) && styleOf(el) === target.style);
    const ways = [
      (el) => same(el) && clean(nameOf(el)) === clean(target.name), (el) => same(el) && target.words && has(nameOf(el), target.words), (el) => same(el) && noNumbers(nameOf(el)) === noNumbers(target.name),
      (el) => clean(nameOf(el)) === clean(target.name), (el) => target.words && has(nameOf(el), target.words),
    ];
    for (const way of ways) { const found = things.filter(way); if (found.length) return found; }
    return [];
  };
  const names = (kind) => [...new Set((kind === 'field' ? all(FIELD).filter(shown) : pressables().filter((el) => ['button', 'link'].includes(kindOf(el)))).map(nameOf).filter(Boolean))].slice(0, 200);

  const describe = (x, y) => {
    const hit = hitAt(x, y);
    if (!hit) return null;
    const el = near(hit, FIELD) ?? near(hit, PRESS), hand = el ? null : handOf(hit);
    const words = tidy(own(hit)).slice(0, 120);
    if (el) {
      // the word beside a field is pressed for the field's sake
      const target = { kind: kindOf(el), ...(el.type === 'file' ? { file: true } : {}), name: nameOf(el), key: keyOf(el), row: rowOf(el), style: styleOf(el), off: offOf(el), ...(hidden(el) ? { secret: true } : {}) };
      const list = candidates(target);
      return { ...target, nth: Math.max(0, list.indexOf(el)), of: list.length, beside: names(target.kind) };
    }
    if (!words) return { kind: 'blank', name: '' };
    const target = { kind: 'text', name: words, row: hand ? textOf(hand) : rowOf(hit) }, list = candidates(target);
    return { ...target, nth: Math.max(0, list.indexOf(hit)), of: list.length, beside: [] };
  };

  const wordsIn = (text) => new Set(tidy(text).toLowerCase().split(' ').filter(Boolean));
  const alike = (a, b) => { const [one, two] = [wordsIn(a), wordsIn(b)]; const both = [...one].filter((w) => two.has(w)).length; return both / Math.max(1, one.size + two.size - both); };
  /** The one that is meant: alone, or in the row that says the same as then, or in the same place of as many as there were. */
  const pick = (list, target) => {
    if (list.length < 2) return list[0] ?? null;
    const near = list.map((el) => (target.row ? alike(rowOf(el), target.row) : 0)), best = Math.max(...near), first = list.filter((_, i) => near[i] === best);
    if (first.length === 1 && best > 0) return first[0];
    return list.length === target.of && first.includes(list[target.nth]) ? list[target.nth] : null;
  };
  const seek = (target) => {
    const every = candidates(target), list = !target.mark ? every : target.within ? besideOf(target.within, every) : every.filter((el) => !isTheirs(el, target.mark));
    if (every.length && !list.length) return { count: every.length, [target.within ? 'nomark' : 'theirs']: true };
    // whoever only said the words never gets the first one of several
    const el = target.mark ? (list.length === 1 ? list[0] : null) : pick(list, target);
    if (!el) return { count: list.length, names: names(target.kind) };
    if (offOf(el) && !target.off) return { count: 1, off: true };
    const inWindow = () => { const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return x > view.left && y > view.top && x < view.right && y < view.bottom; };
    const was = inWindow(), stood = el.getBoundingClientRect(), screens = Math.ceil(Math.max(0, view.top - stood.bottom, stood.top - view.bottom) / (view.bottom - view.top));
    if (!was || ask.closer || !holds(el, hitAt(...middle(el)) ?? null)) el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    // the first line of it that is free: words that run over two lines have nothing in their middle, and a long row may hold a button there
    const spots = [middle(el), ...[...el.getClientRects()].slice(0, 3).flatMap((r) => [[r.left + r.width / 2, r.top + r.height / 2], [r.left + Math.min(12, r.width / 4), r.top + r.height / 2], [r.right - Math.min(12, r.width / 4), r.top + r.height / 2]])];
    const free = spots.find(([x, y]) => { const hit = hitAt(x, y); return hit && (holds(el, hit) || (el.labels && [...el.labels].some((l) => holds(l, hit)))); });
    if (!free) return { count: 1, covered: true };
    return { count: 1, x: free[0], y: free[1], moved: !was, ...(screens ? { screens } : {}), name: nameOf(el) };
  };
  function middle(el) { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }

  /* Everything that is written, thing by thing: a row of a table, a button, a paragraph, and what stands in each field. */
  const groups = new Map();
  let letters = 0;
  for (const root of roots) {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walk.nextNode(); node && letters < 60000; node = walk.nextNode()) {
      const el = node.parentElement;
      if (!el || !node.data.trim() || el.closest('script, style, noscript, option, select, textarea, [data-ux-secret]') || !shown(el)) continue;
      let key = near(el, 'tr, [role=row]') ?? near(el, PRESS);
      if (!key) { key = el; while (key.parentElement && getComputedStyle(key).display.startsWith('inline')) key = key.parentElement; }
      groups.set(key, `${groups.get(key) ?? ''} ${node.data}`);
      letters += node.length;
    }
  }
  const lines = [...groups.values()].map((text) => tidy(text).slice(0, 240)), written = [...groups.values()];
  for (const el of all(FIELD)) {
    if (!shown(el) || hidden(el)) continue;
    const value = tidy(el.tagName === 'SELECT' ? el.selectedOptions[0]?.text : el.value).slice(0, 160);
    // what a person typed into this page is no word of the product, until the page is opened again and says it
    if (value && !window.__guardTyped?.has(el)) written.push(value);
    if (value || el.placeholder) lines.push(value ? `${labelOf(el) === tidy(el.placeholder) ? '' : `${labelOf(el)}: `}${value}` : tidy(el.placeholder));
  }
  for (const el of all('input[type=checkbox], input[type=radio]')) if (el.checked && shown(el)) lines.push(`(x) ${nameOf(el)}`);

  const proof = () => {
    const { words, within } = ask, both = (text) => has(text, words) && (!within || has(text, within)), times = [...window.__guardWhen ?? []].filter(([text]) => both(text)).map(([, since]) => since);
    return { holds: within ? besideOf(within, all('*').filter((el) => has(own(el), words) && shown(el))).length > 0 || written.some(both) : written.some(both), since: times.length ? Math.min(...times) : null };
  };

  let at = document.activeElement;
  while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement;
  const focus = at && at !== document.body && document.hasFocus() && at.tagName !== 'IFRAME' ? { kind: kindOf(at), name: nameOf(at), key: keyOf(at), row: rowOf(at), ...(hidden(at) ? { secret: true } : {}) } : null;
  return { lines: lines.filter(Boolean), focus, ...(ask?.at ? { target: describe(ask.at.x, ask.at.y) } : {}), ...(ask?.seek ? { found: seek(ask.seek) } : {}), ...(ask?.words ? proof() : {}), ...(ask === undefined ? { written: written.map((text) => tidy(text).slice(0, 400)) } : {}) };
}

/** In every document: the names of what the page tells its counters, out of the queues that it keeps for them (`dataLayer`, `fbq.queue` and their like). Their scripts come from outside and are held, so the queue is all that is seen of it. */
export function queues() {
  if (window.__guardCounts) return;
  const read = new WeakMap(), VERB = /^(event|_?track\w*|send|capture|logEvent)$/i;
  const own = (thing, key) => { try { return Object.getOwnPropertyDescriptor(thing, key)?.value; } catch { return undefined; } };
  const nameOf = (entry) => {
    if (!entry || typeof entry !== 'object') return null;
    const name = typeof entry.event === 'string' ? entry.event : typeof entry[0] === 'string' && VERB.test(entry[0]) ? entry[1] : null;
    return typeof name === 'string' && /^[\p{L}_$][\p{L}\p{N}_ .:$/-]{0,59}$/u.test(name) && !name.startsWith('gtm.') ? name.replace(/\d+/g, '#') : null;
  };
  window.__guardCounts = () => {
    const names = [];
    for (const key of Object.getOwnPropertyNames(window)) {
      const thing = own(window, key);
      if (!thing || !['object', 'function'].includes(typeof thing)) continue;
      const list = [thing, own(thing, 'queue'), own(thing, 'q')].find((l) => Array.isArray(l));
      if (!list) continue;
      for (const entry of list.slice(Math.min(read.get(list) ?? 0, list.length), 5000)) { const name = nameOf(entry); if (name) names.push(`${name}|${key}`); }
      read.set(list, list.length);
    }
    return names;
  };
  /* when it is hidden it is too late to say anything: the browser asked it before it began to leave */
  addEventListener('beforeunload', () => { const names = window.__guardCounts(); try { if (names.length) window.__guardTell(names); } catch { /* the page is going */ } }, true);
}

/** In every document: what was written on the screen since the last look, also when it went away before anybody looked, and since when each of it stood there after the last press. It reads only after something changed, four times a second at most. */
export function passing(read) {
  if (window.__guardPassed) return;
  const seen = new Set(), when = window.__guardWhen = new Map(), typed = window.__guardTyped = new WeakSet();
  let waits = false, last = 0;
  const take = () => { waits = false; last = Date.now(); try { const { lines, written } = read(); for (const line of lines) if (seen.size < 3000) seen.add(line); for (const line of written) if (when.size < 3000 && !when.has(line)) when.set(line, last); } catch { /* a page that is only now being built */ } };
  const changed = () => { if (!waits) { waits = true; setTimeout(take, Math.max(40, last + 250 - Date.now())); } };
  new MutationObserver(changed).observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'open', 'aria-hidden'] });
  const pressed = (event) => { if (event.type === 'change' ? event.target?.type !== 'file' : !event.isTrusted) return; when.clear(); try { window.__guardPress(Date.now()); } catch { /* nobody listens yet */ } };
  for (const kind of ['pointerdown', 'keydown', 'change']) addEventListener(kind, pressed, true);
  addEventListener('input', (event) => { const at = event.composedPath()[0]; if (at instanceof Element) typed.add(at); }, true);
  window.__guardPassed = () => { const lines = [...seen]; seen.clear(); return lines; };
}

/** Once for a browser, beside the hands: what goes out, by name. Never what stands in it. */
export async function ears(page, { origins }, fns) {
  const context = page.context();
  if (context.__guard) return true;
  const heard = { calls: [], aside: null }, KEYS = ['en', 'ev', 'event', 'event_name', 'eventName', 'event_type', 'eventType'];
  context.__guard = heard;
  const noNumbers = (text) => text.replace(/[0-9a-f]{8}-[0-9a-f-]{27}|[0-9a-f]{16,}/gi, '*').replace(/\d+/g, '#');
  const inText = (text) => {
    const found = [];
    const go = (thing, deep) => { if (!thing || typeof thing !== 'object' || deep > 4 || found.length > 50) return; for (const [k, v] of Object.entries(thing)) if (typeof v === 'string') { if (KEYS.includes(k)) found.push(v); } else go(v, deep + 1); };
    if (/^\s*[[{]/.test(text)) try { go(JSON.parse(text), 0); return found; } catch { return found; }
    for (const line of text.split('\n').slice(0, 100)) { const said = new URLSearchParams(line); found.push(...KEYS.flatMap((k) => said.getAll(k))); }
    return found;
  };
  heard.namesOf = (request) => {
    const method = request.method(), url = request.url(), type = request.resourceType(), sends = !['GET', 'HEAD', 'OPTIONS'].includes(method);
    if (!/^https?:/.test(url)) return [];
    const at = new URL(url), inside = origins.includes(at.origin), counter = ['ping', 'image'].includes(type);
    if (!sends && (inside ? !counter : !['ping', 'image', 'fetch', 'xhr'].includes(type))) return [];
    // what a person wrote may stand under the same key in what the product stores: there only a name with the look of a name is taken
    const shape = inside && !counter ? /^[A-Za-z_$][\w.:$-]{0,59}$/ : /^[\p{L}_$][\p{L}\p{N}_ .:$/-]{0,59}$/u;
    let body = '';
    try { body = sends ? request.postDataBuffer()?.toString('utf8') ?? '' : ''; } catch { /* it cannot be read */ }
    const names = [...inText(at.search.slice(1)), ...inText(body.slice(0, 100000))].filter((n) => shape.test(n)), where = inside ? noNumbers(at.pathname) : at.host;
    return names.length ? names.map((n) => `${noNumbers(n)}|${where}`) : sends ? [`${method} ${where}`] : [];
  };
  const isAside = (of) => { try { return !!heard.aside && of() === heard.aside; } catch { return false; } };
  context.on('request', (request) => { if (!isAside(() => request.frame().page()) && heard.calls.length < 2000) heard.calls.push(...heard.namesOf(request)); });
  await context.exposeBinding('__guardTell', (from, names) => { if (!isAside(() => from.page)) heard.calls.push(...names); });
  await context.exposeBinding('__guardPress', (_, at) => { heard.pressed = at; });
  for (const script of [`(${fns.queues})()`, `(${fns.passing})(${fns.inside})`]) {
    await context.addInitScript(script);
    for (const tab of context.pages()) for (const frame of tab.frames()) await frame.evaluate(script).catch(() => undefined);
  }
  return true;
}

/** The part of a page that a press reaches: on a phone a page that is too wide or too high for it is moved about beneath the glass, and the browser goes on counting from its corner. */
export function eyeOf() {
  const v = visualViewport;
  return { left: v.offsetLeft, top: v.offsetTop, width: v.width, height: v.height };
}

/** Over all the frames of the page that is in front. A thing that is sought may still be on its way: it is waited for, three seconds at most, or as long as `wait` says. So are words that have to come up, or with `gone` to go. */
export async function look(page, ask, fns) {
  const context = page.context(), tab = context.pages().at(-1), quiet = (promise, other) => promise.catch(() => other);
  const frames = tab.frames().slice(0, 20);
  const shift = async (frame) => {
    if (!frame.parentFrame()) return { x: 0, y: 0, width: Infinity, height: Infinity };
    const element = await quiet(frame.frameElement(), null), box = element && await quiet(element.boundingBox(), null);
    if (!box) return null;
    const inset = await quiet(element.evaluate((el) => ({ x: el.clientLeft, y: el.clientTop })), { x: 0, y: 0 });
    return { x: box.x + inset.x, y: box.y + inset.y, width: box.width, height: box.height };
  };
  const eye = async () => await quiet(frames[0].evaluate(`(window.__guardEye = ${fns.eyeOf})()`), null) ?? { left: 0, top: 0, width: Infinity, height: Infinity };
  let where = frames[0], closer = false;
  const stands = await eye();
  if (ask.at) ask = { ...ask, at: { x: ask.at.x + stands.left, y: ask.at.y + stands.top } };
  if (ask.at) for (const frame of frames.slice(1)) {
    const box = await shift(frame);
    if (box && ask.at.x >= box.x && ask.at.y >= box.y && ask.at.x < box.x + box.width && ask.at.y < box.y + box.height) where = frame;
  }
  const until = Date.now() + (ask.wait ?? (ask.seek ? 3000 : 0));
  let quietly = 0;
  for (;;) {
    const out = { url: tab.url(), title: await quiet(tab.title(), ''), lines: [], focus: null };
    let found = null, target = null, holds = false, since = null;
    for (const frame of frames) {
      const box = await shift(frame);
      if (!box) continue;
      const said = await quiet(frame.evaluate(fns.inside, { ...(ask.at && frame === where ? { at: { x: ask.at.x - box.x, y: ask.at.y - box.y } } : {}), ...(ask.seek ? { seek: ask.seek, closer } : {}), ...(ask.words ? { words: ask.words, within: ask.within } : {}) }), null);
      if (!said) continue;
      out.lines.push(...said.lines);
      out.focus ??= said.focus;
      holds ||= said.holds === true;
      if (said.since) since = Math.min(since ?? Infinity, said.since);
      if (said.target) target = said.target;
      if (said.found && (said.found.x !== undefined || !found || (found.x === undefined && said.found.count > found.count))) {
        const now = said.found.x === undefined ? box : await shift(frame);
        found = { ...said.found, ...(said.found.x === undefined ? {} : { x: said.found.x + now.x, y: said.found.y + now.y }), names: [...new Set([...(found?.names ?? []), ...(said.found.names ?? [])])] };
      } else if (said.found?.names && found) found.names = [...new Set([...(found.names ?? []), ...said.found.names])];
    }
    if (found?.x !== undefined) {
      // from the page to the glass, where the hands press
      const now = await eye(), x = found.x - now.left, y = found.y - now.top;
      if (!closer && (x < 0 || y < 0 || x >= now.width || y >= now.height)) { closer = true; continue; }
      found = { ...found, x, y, moved: found.moved || closer };
    }
    if (ask.words) {
      // words that came and went are a message, and enough; what `stays` has to stand there. What is gone has to be gone twice: a page that is only now being built says nothing either
      quietly = ask.gone && !holds && out.lines.length ? quietly + 1 : 0;
      const fine = ask.gone ? quietly > 1 : holds || (since !== null && !ask.stays), pressed = context.__guard?.pressed;
      if (!fine && Date.now() < until) { await tab.waitForTimeout(250); continue; }
      return { holds, fine, ...(fine && !ask.gone && since && pressed && since >= pressed ? { ms: since - pressed } : {}) };
    }
    if (ask.seek && found?.x === undefined && Date.now() < until) { await tab.waitForTimeout(300); continue; }
    if (ask.calls) {
      out.calls = [];
      out.passed = [];
      for (const frame of frames) {
        out.calls.push(...await quiet(frame.evaluate(() => window.__guardCounts?.() ?? []), []));
        out.passed.push(...await quiet(frame.evaluate(() => window.__guardPassed?.() ?? []), []));
      }
      out.calls.push(...context.__guard?.calls.splice(0) ?? []);
    }
    return { ...out, ...(ask.at ? { target } : {}), ...(ask.seek ? { found } : {}) };
  }
}

/** Each address opened anew in a tab beside, and what is written there: what the product really kept. `late` is what went out of the page itself since the last look. */
export async function again(page, addresses, fns) {
  const context = page.context(), heard = context.__guard, quiet = (promise, other) => promise.catch(() => other), read = [];
  await page.waitForTimeout(500);
  const late = heard?.calls.splice(0) ?? [];
  for (const url of addresses) {
    const tab = await context.newPage(), calls = [];
    if (heard) heard.aside = tab;
    tab.on('dialog', (dialog) => { quiet(dialog.dismiss()); });
    tab.on('request', (request) => { calls.push(...heard?.namesOf(request) ?? []); });
    try {
      await tab.goto(url, { timeout: 10000, waitUntil: 'load' });
      await quiet(tab.waitForLoadState('networkidle', { timeout: 4000 }));
      let shape = '', since = Date.now();
      for (const from = Date.now(); Date.now() - from < 5000 && Date.now() - since < 500;) {
        const now = await quiet(tab.evaluate(() => `${document.body?.innerText.length} ${document.body?.getElementsByTagName('*').length}`), '');
        if (now !== shape) { shape = now; since = Date.now(); }
        await tab.waitForTimeout(120);
      }
      const lines = [];
      for (const frame of tab.frames().slice(0, 20)) {
        lines.push(...((await quiet(frame.evaluate(fns.inside, null), null))?.lines ?? []));
        calls.push(...await quiet(frame.evaluate(() => window.__guardCounts?.() ?? []), []));
      }
      read.push({ lines, calls });
    } catch { read.push(null); }
    await quiet(tab.close());
  }
  if (heard) heard.aside = null;
  return { late, read };
}
