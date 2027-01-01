// `sift`, what is seen and pressed. Each function is sent as text, so it uses nothing from outside itself but what it is given: `readList` runs in the page, and
// `walkList` in the tool's own process, as `act` does (page.mjs).

/**
 * The list of this page and what stands beside it: { found, trail, tokens, rows, choices, next, search, around, texts }. `ask`: { rows: words of one row, trail, tokens: how the
 * list looked before, search: whether a field for searching is wanted, column: the cell of each row to bring, left: what nobody is sure about is listed }.
 * What can be pressed stays in `window.__uxSift`, by its number.
 */
export function readList(ask) {
  const tidy = (t) => String(t ?? '').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/[\s\u00a0\u202f]+/g, ' ').trim();
  const cut = (t, n) => tidy(t).slice(0, n);
  const shown = (el) => { if (!el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const classOf = (el) => (typeof el.className === 'string' ? el.className : el.getAttribute('class') ?? '');
  const idOf = (el) => (el.id && !/[\d:]/.test(el.id) ? `#${el.id}` : '');
  const trailOf = (el) => { const out = []; for (let at = el; at && at !== document.documentElement; at = at.parentElement) out.unshift(at.localName + idOf(at)); return out.join('>'); };
  const plain = (t) => tidy(t).toLowerCase();

  /* Rows. */
  const AWAY = 'nav, footer, select, [role=navigation], [role=menu], [role=menubar], [role=tablist], [role=listbox], [role=radiogroup], [role=toolbar]';
  const NO_ROW = /(^|[-_ ])(head|header|thead|empty|no-?results?|no-?data|placeholder|skeleton|loading|spacer|divider)([-_ ]|$)/i;
  const KIDS = /^(div|article|section|a|li|tr|dl|details|figure)$|-/;
  const tokensOf = (el) => [...new Set([...el.querySelectorAll('*')].slice(0, 60).map((n) => `${n.localName}.${classOf(n).split(/\s+/)[0].replace(/\d+/g, '')}`))];
  const linkOf = (a) => {
    let u;
    try { u = new URL(a.getAttribute('href') ?? '', location.href); } catch { return null; }
    if (!/^https?:$/.test(u.protocol)) return null;
    const bare = u.pathname + u.search === location.pathname + location.search;
    /* a part after the # is an address of its own in an app of one page */
    const [route, query = ''] = u.hash.slice(1).split('?');
    if (bare && !route) return null;
    return (u.origin === location.origin ? '' : u.origin) + u.pathname + (route ? `#${route}` : '') + (query || u.search ? `?${query || u.search.slice(1)}` : '');
  };
  const toSelf = (a) => { try { const u = new URL(a.href); return u.origin === location.origin && u.pathname === location.pathname && u.search !== location.search; } catch { return false; } };
  const isRow = (el) => {
    if (!shown(el) || NO_ROW.test(classOf(el)) || !tidy(el.innerText)) return false;
    if (el.localName === 'tr') { const cells = [...el.cells]; return cells.some((c) => c.localName === 'td') && !(cells.length === 1 && (cells[0].colSpan > 1 || el.closest('table')?.tHead?.rows[0]?.cells.length > 1)); }
    return !el.querySelector('[role=columnheader]') && !/^(button|separator|presentation|none|tab|option|menuitem\w*)$/.test(el.getAttribute('role') ?? '');
  };
  const kidsOf = (el) => {
    if (/^(tbody|ul|ol)$/.test(el.localName)) return [...el.children].filter((k) => /^(tr|li)$/.test(k.localName) && isRow(k));
    const by = new Map();
    for (const k of el.children) if (KIDS.test(k.localName) && isRow(k)) by.set(k.localName, [...(by.get(k.localName) ?? []), k]);
    return [...by.values()].sort((a, b) => b.length - a.length)[0] ?? [];
  };
  /* boxes are rows only when they are made alike; the parts of a page are not */
  const alike = (rows) => {
    if (/^(tr|li)$/.test(rows[0].localName) || rows.length < 2) return true;
    const each = rows.slice(0, 40).map((r) => [classOf(r).split(/\s+/)[0], ...tokensOf(r)]), times = new Map();
    for (const t of each.flat()) times.set(t, (times.get(t) ?? 0) + 1);
    return each.reduce((sum, own) => sum + own.filter((t) => times.get(t) >= each.length / 2).length / own.length, 0) / each.length >= 0.6;
  };
  const sameWords = (row, words) => plain(row.innerText).includes(words);
  const hint = ask.rows ? plain(ask.rows) : null;
  const semantic = (el) => (/^(tbody|ul|ol)$/.test(el.localName) || /^(list|feed|grid|table|rowgroup)$/.test(el.getAttribute('role') ?? '') ? 1.4 : 1);
  const groups = [], lone = [];
  const signOf = (el) => `${trailOf(el)} ${classOf(el).split(/\s+/)[0]}`;
  for (const el of document.querySelectorAll('tbody, ul, ol, div, section, main, article, form, fieldset, [role=list], [role=feed], [role=grid], [role=rowgroup]')) {
    if (el.closest(AWAY) || (el.closest('header') && !el.closest('main, article, dialog'))) continue;
    const rows = kidsOf(el);
    if (!rows.length) continue;
    /* choices in a row are no rows of a list */
    if (rows.filter((r) => { const a = r.localName === 'a' ? r : r.querySelector('a[href], button'); return a && tidy(a.innerText) === tidy(r.innerText) && (a.localName === 'button' || toSelf(a)); }).length > rows.length * 0.6) continue;
    if (!alike(rows)) continue;
    /* the room that it fills, and not the room that it has: three names across the whole page are less than a narrow table of thirteen rows */
    const area = rows.reduce((sum, r) => { const b = r.getBoundingClientRect(); return sum + b.height * Math.min(b.width, Math.max(60, tidy(r.innerText).length * 9)); }, 0);
    (rows.length < 2 && !hint && !ask.trail ? lone : groups).push({ el, rows, trail: trailOf(el), sign: signOf(el), score: area * (rows.length > 1 ? 1 - 1 / rows.length : 0.2) * semantic(el) * (el.closest('aside') ? 0.3 : 1) });
  }
  groups.sort((a, b) => b.score - a.score);
  const near = (g, tokens = ask.tokens) => { const own = new Set(g.rows.slice(0, 5).flatMap(tokensOf)); return !tokens.length || tokens.filter((t) => own.has(t)).length >= tokens.length * 0.5; };
  /* The parts of a page are no rows: one of them holds the list itself, and its neighbours have nothing like it. Rows that are made alike may hold a list too, an order
     that stands open with its lines, so there it has to be nearly all that is in the row. */
  const tall = (el) => el.getBoundingClientRect().height;
  const holdsAnother = (g) => {
    const first = classOf(g.rows[0]).split(/\s+/)[0], twins = /^(tr|li)$/.test(g.rows[0].localName) || (first && g.rows.filter((r) => classOf(r).split(/\s+/)[0] === first).length > g.rows.length / 2);
    return groups.some((h) => {
      if (h === g || h.rows.length < Math.max(2, twins ? Math.max(5, g.rows.length * 2) : g.rows.length)) return false;
      const row = g.rows.find((r) => r.contains(h.el));
      if (!row || h.rows.reduce((sum, r) => sum + tall(r), 0) < tall(row) * (twins ? 0.6 : 0.15)) return false;
      return g.rows.filter((r) => r !== row && groups.some((x) => x.trail === h.trail && r.contains(x.el))).length < (g.rows.length - 1) / 2;
    });
  };
  let best = null;
  if (ask.trail) {
    const known = groups.filter((g) => ask.others?.includes(g.sign)), may = groups.filter((g) => !known.includes(g) && near(g));
    best = may.find((g) => g.trail === ask.trail && (!ask.sign || g.sign === ask.sign)) ?? may.find((g) => g.trail === ask.trail)
      ?? may.find((g) => g.rows[0].localName === ask.tag && ask.tokens.length && !known.some((h) => h.el.contains(g.el) || g.el.contains(h.el)));
  }
  else { const own = hint ? groups.filter((g) => g.rows.some((r) => sameWords(r, hint))) : groups; best = own.find((g) => !holdsAnother(g)) ?? own[0]; }
  /* one list that is written in several pieces (a heading of a day, and its rows under it): the pieces stand side by side and are made alike */
  let rows = best?.rows ?? [], pieces = 1;
  if (best) {
    const beside = groups.filter((g) => g === best || (g.trail === best.trail && classOf(g.el) === classOf(best.el) && (g.el.parentElement === best.el.parentElement || (g.el.parentElement.parentElement === best.el.parentElement.parentElement && classOf(g.el.parentElement) === classOf(best.el.parentElement)))));
    if (beside.length > 1) { pieces = beside.length; rows = beside.flatMap((g) => g.rows).sort((a, b) => (a.compareDocumentPosition(b) & 4 ? -1 : 1)); }
  }
  if (rows.length === 1 && ask.trail && /^(no |nothing|none|there are no|אין |לא נמצא)/i.test(tidy(rows[0].innerText))) rows = [];
  const listEl = best?.el ?? (ask.trail ? [...document.querySelectorAll(ask.trail.split('>').at(-1))].find((el) => trailOf(el) === ask.trail) : null) ?? null;
  const cellAt = (row, column) => { let at = 0; for (const c of row.cells ?? []) { if (at === column) return c; at += c.colSpan; } return null; };
  const valueOf = (cell) => { if (!cell) return ''; const time = cell.querySelectorAll('time[datetime]'); return time.length === 1 && tidy(time[0].innerText) === tidy(cell.innerText) ? time[0].getAttribute('datetime') : cut(cell.innerText, 80); };
  const table = listEl?.closest('table') ?? null;
  /* what a row says, without the names of its buttons */
  const wordsOf = (r) => { const all = tidy(r.innerText); let text = all; for (const b of r.querySelectorAll('button, [role=button]')) text = text.replace(tidy(b.innerText), ' '); return cut(tidy(text) || all, 300); };
  const tokens = ask.tokens ?? rows.slice(0, 5).map(tokensOf).reduce((a, b) => a.filter((t) => b.includes(t)), rows[0] ? tokensOf(rows[0]) : []);
  /* what looks like the list and is not it, a row that stays above it or the part of the page that holds both: where nothing fits what is chosen it stands there alone, and is not to be taken for the list then */
  const others = best && !ask.trail && tokens.length ? [...new Set([...groups, ...lone].filter((g) => g.sign !== best.sign && near(g, tokens)).map((g) => g.sign))].slice(0, 20) : undefined;
  const out = {
    ...(ask.trail ? {} : { sign: best?.sign, others }),
    found: !!best, trail: best?.trail ?? ask.trail, tag: rows[0]?.localName ?? ask.tag, tokens, pieces, url: location.pathname + location.search + location.hash,
    rows: rows.slice(0, 500).map((r) => ({ links: [...new Set([...(r.localName === 'a' ? [r] : []), ...r.querySelectorAll('a[href]')].map(linkOf).filter(Boolean))].slice(0, 8), words: wordsOf(r), ...(ask.column === undefined ? {} : { value: valueOf(cellAt(r, ask.column)) }) })),
  };
  const els = [], inRow = (el) => rows.some((r) => r.contains(el));
  const holdsList = (el) => (listEl ? el.contains(listEl) : /^(body|main)$/.test(el.localName));

  /* What narrows it, orders it and turns it. */
  const VERB = /^(delete|remove|erase|archive|close|mark|send|save|add|new|create|edit|import|export|download|print|pay|buy|cancel|approve|reject|confirm|submit|sign|log ?(in|out)|invite|assign|move|merge|publish|reset|refresh|sync|select|undo|apply|start|stop|pause|upload|share|copy|duplicate|מחק|מחיקה|מחיקת|הסר|הסרה|הסרת|סגור|סגירה|סגירת|סמן|סימון|שלח|שליחה|שליחת|שמור|שמירה|הוסף|הוספה|הוספת|חדש|חדשה|צור|יצירה|יצירת|ערוך|עריכה|עריכת|ייבוא|ייצוא|יצוא|הורד|הורדה|הדפס|הדפסה|שלם|תשלום|קנה|בטל|ביטול|אשר|אישור|דחה|התחבר|התנתק|יציאה|כניסה|הזמן|העבר|פרסם|אפס|רענן|בחר|החל|העתק|שכפל|שתף|נקה)(?![\p{L}\p{M}'-])/iu;
  const HARD_VERB = /^(delete|remove|erase|send|save|pay|buy|export|import|download|print|mark |log ?out|sign ?out|archive all|close all|clear|add |create|מחק|מחיק|הסר|שלח|שליח|שמור|שמיר|שלם|ייצוא|יצוא|ייבוא|הורד|הדפס|סמן|התנתק|יציאה|נקה|הוסף|צור|סגור הכל|סגור את|מחק הכל)/iu;
  const ALL = /^(show )?(all|any|every|everything|everyone|הכל|הכול|כל|כולם|כולן|alle|alles|tous|toutes|tout|todos|todas|todo|tutti|tutte|все|全部|すべて)(?![\p{L}])/iu;
  const BAD_NAME = /^(action|do|op|cmd|act|delete|del|remove|archive|close|mark|done|toggle|confirm|approve|cancel|logout|signout|sign_?out|lang|language|locale|hl|theme|export|format|print|download|new|add|create|edit|modal|token|_method|layout|display|mode)$/i;
  const BAD_VALUE = /^(delete|remove|logout|signout|export|csv|pdf|xlsx?|print|mark.*)$/i;
  const FILTERS = /(^|[^a-z])(filters?|facets?|refine|search|tabs?|segment(ed|s)?|pills?|chips?|tool-?bar)([^a-z]|$)|סינון|סנן|מסננ/i;
  const ORDERS = /(?<![\p{L}])(sort|sorted|order by|מיון|מיין|למיין|סדר לפי)(?![\p{L}])/iu;
  const says = (el) => `${classOf(el)} ${el.id} ${el.getAttribute('aria-label') ?? ''} ${el.getAttribute('name') ?? ''}`;
  const upTo = (el, is, most = 6) => { for (let at = el, n = 0; at && n < most && !holdsList(at); at = at.parentElement, n += 1) if (is(at)) return at; return null; };
  const forFilters = (el) => !!upTo(el, (at) => FILTERS.test(says(at)) || /^(tablist|search)$/.test(at.getAttribute('role') ?? ''));
  const formOf = (el) => {
    const form = el.closest('form');
    if (!form || holdsList(form)) return null;
    const method = (form.getAttribute('method') ?? '').toLowerCase();
    let here = true;
    try { here = new URL(form.getAttribute('action') || location.href, location.href).pathname === location.pathname; } catch { here = false; }
    return method === 'post' || form.querySelector('textarea, input[type=password], input[type=file], input[name=_method]') ? 'post' : here && (method === 'get' || form.getAttribute('role') === 'search' || (form.hasAttribute('action') && !method) || form.querySelector('input[type=search]')) ? 'get' : 'unknown';
  };
  const ON = /^(is-|btn-|tab-|nav-)?(active|selected|current|checked|on|chosen|picked)$|(--|__|-|_)(active|selected|current)$/i;
  const marked = (el) => ['aria-selected', 'aria-pressed', 'aria-checked', 'aria-current'].some((a) => !['', 'false', null].includes(el.getAttribute(a))) || [el, el.parentElement].some((n, i) => (i === 0 || (n?.localName === 'li' && n.children.length === 1)) && classOf(n).split(/\s+/).some((c) => ON.test(c)));
  const NUMBER = /^\(?\s*(\d{1,3}(,\d{3})+|\d+)\s*\)?$/;
  const said = (el, text = tidy(el.innerText || el.textContent)) => {
    let words = tidy(text.replace(/[▲▼△▽↑↓⇅⬆⬇↕✓✔×]/g, ' ')), number = null, how;
    const badge = [...el.querySelectorAll('*')].find((n) => !n.children.length && NUMBER.test(tidy(n.textContent)));
    const paren = /^(.*\S)\s*\((\d[\d,]*)\)$/.exec(words) ?? null, end = /^(.*[^\d\s.,:/-])\s+(\d{1,3}(?:,\d{3})+|\d+)$/.exec(words), start = /^(\d{1,3}(?:,\d{3})+|\d+)\s+(\D+)$/.exec(words);
    const value = (t) => Number(t.replace(/[^\d]/g, ''));
    if (paren) [words, number, how] = [paren[1], value(paren[2]), 'paren'];
    else if (badge && tidy(words.replace(tidy(badge.textContent), ' '))) [number, words, how] = [value(badge.textContent), tidy(words.replace(tidy(badge.textContent), ' ')), 'badge'];
    else if (end) [words, number, how] = [end[1], value(end[2]), 'plain'];
    else if (start) [words, number, how] = [start[2], value(start[1]), 'plain'];
    return { words: cut(words || el.getAttribute('aria-label') || el.title || '', 60), ...(number === null ? {} : { count: number, countHow: how }), full: cut(text, 60) };
  };
  const labelFor = (el) => {
    const by = el.getAttribute('aria-labelledby');
    let text = tidy([...el.labels ?? []].map((l) => [...l.childNodes].filter((n) => n !== el && !n.contains?.(el)).map((n) => n.textContent).join(' ')).join(' ')) || tidy(el.getAttribute('aria-label')) || (by && tidy(by.split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? '').join(' ')));
    const before = el.previousElementSibling;
    if (!text && before && !before.matches('input, select, textarea, button, a') && tidy(before.textContent).length < 40) text = tidy(before.textContent);
    return cut((text || el.getAttribute('name') || el.title || '').replace(/[:：]$/, ''), 40);
  };
  const choices = [], left = [];
  const take = (el, choice) => { els.push(el); choices.push({ i: els.length - 1, ...choice }); };
  const barred = (el) => inRow(el) || (el.closest('footer') && !el.closest('main')) || (el.closest('[role=dialog], dialog') && !holdsList(el.closest('[role=dialog], dialog')));
  /* the nearest box around it that holds another one of its like, and not the list */
  const groupOf = (el, like) => upTo(el.parentElement, (at) => like.filter((x) => at.contains(x)).length > 1) ?? el;
  const nameOf = (group) => {
    const menu = group.closest('details'), summary = menu && !holdsList(menu) ? menu.querySelector('summary') : null, owner = group.id ? document.querySelector(`[aria-controls="${CSS.escape(group.id)}"]`) : null, before = group.previousElementSibling;
    let box = group;
    while (box && !shown(box)) box = box.parentElement;
    const opener = summary ?? owner ?? (!shown(group) && before?.matches('button, [role=button], summary') ? before : null);
    return { label: cut(opener?.textContent || group.getAttribute('aria-label') || (before?.matches('h2, h3, h4, h5, h6, legend, label, strong, p, span') && tidy(before.textContent).length < 40 ? before.textContent : ''), 40), ...(opener ? { menu: cut(opener.textContent, 40) } : box && box !== group && !holdsList(box) && tidy(box.innerText).length < 60 && tidy(box.innerText) ? { menu: cut(box.innerText, 40) } : {}) };
  };
  const folded = (el) => (shown(el) ? {} : { folded: true });

  const path = (p) => p.replace(/\/+$/, '') || '/';
  const links = [];
  for (const a of document.querySelectorAll('a[href]')) {
    if (barred(a) || a.hasAttribute('download') || (a.target && a.target !== '_self')) continue;
    let u;
    try { u = new URL(a.href); } catch { continue; }
    const tab = a.getAttribute('role') === 'tab', heading = a.closest('th, [role=columnheader]');
    if (u.origin !== location.origin || (path(u.pathname) !== path(location.pathname) && !tab)) continue;
    const [route, q = ''] = u.hash.slice(1).split('?'), [hereRoute] = location.hash.slice(1).split('?'), routed = /^[/!]/.test(route) || /^[/!]/.test(hereRoute);
    if (routed && route !== hereRoute && !tab) continue;
    if (!routed && u.hash && u.search === location.search && !tab && (!route || (!route.includes('=') && document.getElementById(route) && !upTo(a, (at) => FILTERS.test(says(at)))))) continue;
    if (a.getAttribute('href').startsWith('#') && !route) continue;
    const names = [...u.searchParams, ...new URLSearchParams(routed ? q : route.includes('=') ? route : '')], word = said(a);
    if (names.some(([k, v]) => BAD_NAME.test(k) || BAD_VALUE.test(v)) || (HARD_VERB.test(word.words) && !tab) || (!word.words && !heading)) continue;
    links.push({ a, heading, to: path(u.pathname) + u.search + u.hash, word });
  }
  const clean = (to) => { const u = new URL(to, location.href); for (const k of [...u.searchParams.keys()]) if (/^(p|page|pg|offset|start|cursor)$/i.test(k) || !u.searchParams.get(k)) u.searchParams.delete(k); u.searchParams.sort(); return `${path(u.pathname)}?${u.searchParams}${u.hash}`; };
  const now = clean(location.href), columnOf = (th) => { let at = 0; for (let k = th.previousElementSibling; k; k = k.previousElementSibling) at += k.colSpan || 1; return at; };
  for (const { a, heading, to, word } of links) {
    if (heading && table?.contains(heading) && word.words) { take(a, { how: 'sort', group: 'heads', ...word, count: undefined, column: columnOf(heading), to, on: marked(heading) }); continue; }
    const group = groupOf(a, links.map((l) => l.a)), like = links.filter((l) => group.contains(l.a)), byMark = like.filter((l) => marked(l.a));
    if (rows.length && group === a && VERB.test(word.words)) continue;
    take(a, { how: 'link', group: `${trailOf(group)} ${nameOf(group).label}`, ...nameOf(group), ...word, to, on: byMark.length && byMark.length < like.length ? marked(a) : clean(to) === now, ...folded(a) });
  }
  for (const th of table?.querySelectorAll('thead th, thead td, th[aria-sort]') ?? []) {
    if (th.querySelector('a[href], input') || !shown(th) || !tidy(th.innerText) || choices.some((c) => c.how === 'sort' && c.column === columnOf(th))) continue;
    const inner = th.querySelector('button, [role=button]');
    if (inner ? /menu|dialog|listbox/.test(inner.getAttribute('aria-haspopup') ?? '') : !(th.hasAttribute('aria-sort') || th.tabIndex >= 0 || getComputedStyle(th).cursor === 'pointer')) continue;
    take(inner ?? th, { how: 'sort', group: 'heads', ...said(th), count: undefined, column: columnOf(th), on: /ascending|descending/.test(th.getAttribute('aria-sort') ?? '') || marked(th) });
  }
  for (const select of document.querySelectorAll('select')) {
    if (barred(select) || select.disabled || select.multiple || select.options.length < 2) continue;
    const options = [...select.options].filter((o) => !o.disabled).map((o) => ({ value: o.value, ...said(o, tidy(o.textContent)), on: o.selected })).filter((o) => o.words), form = formOf(select), label = labelFor(select);
    const about = `${label} ${select.name} ${select.id}`, plainly = options.some((o) => ALL.test(o.words) || o.value === '') && forFilters(select);
    const knows = ORDERS.test(about) || /^(sort|order)/i.test(select.name) || options.some((o) => ALL.test(o.words)) || (options.every((o) => /^\D*\d+\D*$/.test(o.full ?? o.words)) && /limit|per.?page|size|show|בעמוד|שורות/i.test(about)) || forFilters(select);
    if (/^(action|bulk)|bulk|language|locale|שפה|פעול/i.test(about) || options.some((o) => HARD_VERB.test(o.words)) || form === 'post') continue;
    /* a field of a form that keeps something looks the same: where nothing says that it narrows, it is left alone, and told */
    if (form !== 'get' && !(form === null ? knows || plainly : plainly)) { if (shown(select)) left.push(label || cut(options[0].words, 30)); continue; }
    const group = `select ${select.name || select.id || trailOf(select)} ${label}`;
    for (const o of options.slice(0, 60)) take(select, { how: 'select', group, label, name: select.name || select.id, ...o, ...(form === 'get' ? { form } : {}), ...folded(select) });
  }
  const isTab = (b) => ['tab', 'radio'].includes(b.getAttribute('role'));
  const pressed = [...document.querySelectorAll('button, [role=tab], [role=radio], [role=button]')].filter((b) => !barred(b) && !b.matches('a[href], summary') && !b.closest('th, thead') && shown(b) && !b.disabled && !(b.type === 'submit' && b.form) && !b.hasAttribute('aria-haspopup') && !b.hasAttribute('aria-expanded') && tidy(b.innerText || b.getAttribute('aria-label')));
  const looks = (el) => { const s = getComputedStyle(el); return [s.backgroundColor, s.color, s.fontWeight, s.borderBottomColor, s.borderBottomWidth, s.textDecorationLine].join('|'); };
  for (const group of new Set(pressed.map((b) => groupOf(b, pressed)))) {
    const own = pressed.filter((b) => groupOf(b, pressed) === group), words = own.map((b) => said(b));
    if (own.length < 2) continue;
    const marks = own.map(marked), styles = own.map(looks), aria = own.some((b) => ['aria-pressed', 'aria-selected', 'aria-checked', 'aria-current'].some((a) => b.hasAttribute(a)));
    /* one of them that looks another way than all the others, which look the same, is the one that is chosen */
    const odd = own.length > 2 ? styles.map((s, i) => styles.filter((x) => x === s).length === 1 && new Set(styles.filter((_, j) => j !== i)).size === 1) : styles.map(() => false);
    const numbers = words.filter((w) => w.count !== undefined).length > 1, hasAll = words.some((w) => ALL.test(w.words)), tabs = own.every(isTab), one = marks.filter(Boolean).length === 1;
    const verbs = words.some((w) => HARD_VERB.test(w.words)) || (!hasAll && !numbers && !tabs && words.some((w) => VERB.test(w.words)));
    if (verbs || !(tabs || hasAll || numbers || forFilters(own[0]) || one) || !(tabs || aria || one || hasAll || numbers) || formOf(own[0]) === 'post' || !words.some((w) => /\p{L}/u.test(w.words))) continue;
    own.forEach((b, i) => take(b, { how: 'press', group: `${trailOf(group)} ${nameOf(group).label}`, label: nameOf(group).label, ...words[i], on: marks.some(Boolean) ? marks[i] : odd[i], ...(own.some((x) => x.hasAttribute('aria-pressed')) ? { pressed: true } : {}) }));
  }
  for (const box of document.querySelectorAll('input[type=checkbox], input[type=radio]')) {
    const form = formOf(box), label = labelFor(box);
    if (barred(box) || box.disabled || !label || /(select|check|tick|mark|toggle)\b.{0,12}\ball\b|בחר הכל|סמן הכל|בחירת הכל/i.test(label) || (form !== 'get' && !(form === null && upTo(box, (at) => /filter|facet|refine|סינון|מסננ/i.test(says(at)))))) continue;
    const radio = box.type === 'radio', field = box.closest('fieldset')?.querySelector('legend');
    take(box, { how: 'check', group: radio ? `radio ${box.name}` : `box ${label}`, label: radio ? cut(field?.textContent, 40) || box.name : label, words: label, value: radio ? box.value : undefined, on: box.checked, ...(radio ? {} : { toggle: true }), ...(form === 'get' ? { form } : {}), ...(shown(box) ? {} : { folded: true }) });
  }

  /* menus beside the list with nothing in them yet: what they hold is built when they are opened. Opening one changes nothing, and what is in it is looked at first */
  const menus = [], nth = new Map();
  for (const el of document.querySelectorAll('button, summary, [role=button], [role=combobox], [aria-haspopup], [class*=dropdown], [class*=Dropdown]')) {
    if (menus.length >= 12) break;
    const opens = el.hasAttribute('aria-haspopup') ? !/^(false|dialog)$/.test(el.getAttribute('aria-haspopup')) : el.hasAttribute('aria-expanded') || el.getAttribute('role') === 'combobox' || (/(^|[\s_-])dropdown([\s_-]|$)/i.test(classOf(el)) && !/(menu|item|content|divider)s?(\s|$)/i.test(classOf(el).split(/\s+/).slice(0, 2).join(' ')));
    if (!opens || el.matches('a[href], input, select, textarea') || barred(el) || holdsList(el) || !shown(el) || el.disabled || el.closest('header, nav, footer, thead, th, [aria-expanded=true]') || menus.some((m) => els[m.i].contains(el)) || choices.some((c) => el.contains(els[c.i]))) continue;
    const words = cut(tidy(el.innerText) || el.getAttribute('aria-label') || el.title || '', 40);
    if (!words || VERB.test(words) || HARD_VERB.test(words) || (listEl && !(el.compareDocumentPosition(listEl) & 4) && !forFilters(el))) continue;
    const where = `${trailOf(el)}.${classOf(el).split(/\s+/)[0]}`, n = (nth.get(where) ?? 0) + 1;
    nth.set(where, n);
    els.push(el);
    menus.push({ i: els.length - 1, at: `${where}:${n}`, words });
  }
  out.menus = menus;

  /* "10 per page" and "25 per page", "Table 1" and "Table 2", "January 2026" and "May 2026": a number that belongs to the name, and counts nothing */
  for (const group of new Set(choices.map((c) => c.group))) {
    const own = choices.filter((c) => c.group === group && c.countHow === 'plain');
    if (new Set(own.map((c) => c.words)).size < own.length || (own.length > 1 && new Set(own.map((c) => c.count)).size === 1 && own[0].count > 1900) || (own.length && own.every((c) => /^(last|past|next|under|over|top|up to|first|עד|מעל|מתחת|אחרונים|ימים|days?|weeks?|months?)(?![\p{L}])/iu.test(c.words)))) for (const c of own) { c.words = c.full; delete c.count; delete c.countHow; }
  }

  /* the field that searches this list: the last one before it, or the only one */
  if (ask.search) {
    const fields = [...document.querySelectorAll('input')].filter((f) => !barred(f) && shown(f) && !f.disabled && /^(search|text|)$/.test(f.type) && formOf(f) !== 'post' && (f.type === 'search' || f.closest('[role=search], search') || /^(q|query|search|s|keyword|term)$/i.test(f.name) || /search|filter|find|חיפוש|חפש|סינון|suche|buscar|recherche|поиск/i.test(`${f.placeholder} ${f.id} ${f.getAttribute('aria-label') ?? ''} ${classOf(f)} ${labelFor(f)}`)));
    const field = fields.filter((f) => listEl && f.compareDocumentPosition(listEl) & 4).at(-1) ?? fields[0];
    if (field) { els.push(field); out.search = els.length - 1; }
  }

  /* the next page */
  const NEXT = /^(next( page)?|older|הבא|הבאה|לעמוד הבא|לדף הבא|עמוד הבא|weiter|nächste( seite)?|suivante?|siguiente|próxim[ao]|successiv[ao]|avanti|следующая|далее|下一页|次へ)\s*[›»→>←‹«<]*$/i, ARROW = /^(›|»|→|>|>>|chevron_right|←|‹|«|<|<<)$/, MORE = /^((load|show|view|see) more.*|more( results)?|(טען|הצג|טעינת|הצגת) עוד.*|עוד( תוצאות| פריטים)?)$/i;
  const paging = (el) => upTo(el, (at) => /pag(e|er|es|ing|ination)|עמודים|דפים/i.test(says(at)));
  const below = (el) => !listEl || !!(listEl.compareDocumentPosition(el) & 4);
  const dead = (el) => el.disabled || el.getAttribute('aria-disabled') === 'true' || /(^|[-_\s])disabled([-_\s]|$)/i.test(`${classOf(el)} ${el.parentElement?.localName === 'li' ? classOf(el.parentElement) : ''}`) || el.getAttribute('aria-current') === 'page';
  const pressable = [...document.querySelectorAll('a[href], button, [role=button]')].filter((el) => !inRow(el) && shown(el) && !(el.type === 'submit' && formOf(el) === 'post'));
  const wordOf = (el) => tidy(el.innerText) || tidy(el.getAttribute('aria-label')) || tidy(el.title);
  const nextOnes = pressable.filter((el) => el.rel === 'next' || ((NEXT.test(wordOf(el)) || NEXT.test(tidy(el.getAttribute('aria-label')))) && (paging(el) || below(el))) || (/^(›|»|→|>|chevron_right)$/.test(wordOf(el)) && getComputedStyle(el).direction === 'ltr' && paging(el)) || (/^(←|‹|«|<)$/.test(wordOf(el)) && getComputedStyle(el).direction === 'rtl' && paging(el)));
  const more = pressable.filter((el) => el.localName === 'button' && MORE.test(wordOf(el)) && below(el));
  const numbered = pressable.filter((el) => /^\d+$/.test(wordOf(el)) && (paging(el) || below(el)) && !ARROW.test(wordOf(el)));
  const current = [...document.querySelectorAll('[aria-current=page], [aria-current=true], .active, .current, .selected')].filter((el) => !inRow(el) && /^\d+$/.test(tidy(el.innerText)) && numbered.some((n) => groupOf(n, numbered).contains(el) || n.parentElement?.parentElement?.contains(el))).map((el) => +tidy(el.innerText))[0] ?? (Number(new URLSearchParams(location.search).get('page')) || 1);
  const turn = nextOnes.length ? nextOnes.filter((el) => !dead(el))[0] : more.filter((el) => !dead(el))[0] ?? numbered.find((el) => +wordOf(el) === current + 1 && (numbered.length > 1 || paging(el)));
  if (turn) { els.push(turn); out.next = { i: els.length - 1, how: more.includes(turn) ? 'more' : 'page' }; }

  /* Numbers that stand beside the list, and what the page says. */
  const blockOf = (node) => { let el = node.parentElement; while (el?.parentElement && getComputedStyle(el).display.startsWith('inline')) el = el.parentElement; return el; };
  const region = listEl?.closest('main, [role=main]') ?? document.querySelector('main, [role=main]') ?? document.body;
  const around = [], texts = [], seen = new Set(), taken = new Set(choices.map((c) => els[c.i])), walk = document.createTreeWalker(region, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(), n = 0; node && n < 4000; node = walk.nextNode(), n += 1) {
    if (!node.data.trim() || !node.parentElement || node.parentElement.closest('script, style, noscript, template, option, select, textarea')) continue;
    const block = blockOf(node);
    if (!block || seen.has(block) || inRow(block) || rows.some((r) => block.contains(r))) continue;
    seen.add(block);
    if (!shown(block) || [...taken].some((el) => el.contains(block) || block.contains(el)) || block.closest('thead, th, button, label')) continue;
    const text = cut(block.innerText, 140);
    if (texts.length < 60) texts.push(text);
    if (/\d/.test(text) && text.length <= 100 && around.length < 20 && !block.closest('nav, footer')) around.push({ where: `${trailOf(block)}.${classOf(block).split(/\s+/)[0]}`, text, numbers: (text.match(/\d{1,3}(?:,\d{3})+|\d+/g) ?? []).map((t) => Number(t.replace(/,/g, ''))) });
  }
  const times = new Map();
  for (const a of around) { const nth = (times.get(a.where) ?? 0) + 1; times.set(a.where, nth); a.where += `:${nth}`; }
  window.__uxSift = { els, rows };
  return { ...out, choices: choices.map(({ full, ...c }) => c), around, texts, ...(left.length ? { left: [...new Set(left)] } : {}) };
}

/** What a menu shows once it is open. `mark`: before it is pressed, what can be seen is remembered; then: [{ i, words, on }], each a choice that was not seen before. */
export function itemsHere(mark) {
  const seen = (el) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && el.getClientRects().length > 0, tidy = (t) => String(t ?? '').replace(/[\s\u00a0\u202f]+/g, ' ').trim();
  const all = () => [...document.querySelectorAll('[role=option], [role=menuitem], [role=menuitemradio], [role=menuitemcheckbox], [role=radio], [role=checkbox], li, a[href], label, [class*=item], [class*=option], [cmdk-item]')].filter(seen);
  if (mark) { window.__uxWas = new WeakSet(all()); return []; }
  const fresh = all().filter((el) => !window.__uxWas?.has(el) && !el.matches('input') && !el.querySelector('input[type=text], input[type=search], input:not([type]), textarea'));
  /* the innermost box that says one thing, and not the box around several */
  const own = fresh.filter((el) => { const text = tidy(el.innerText); return text && text.length <= 80 && !fresh.some((x) => x !== el && el.contains(x) && tidy(x.innerText) !== text) && !fresh.some((x) => x !== el && x.contains(el) && tidy(x.innerText) === text); });
  const other = own.some((el) => { const a = el.matches('a[href]') ? el : el.closest('a[href]') ?? el.querySelector('a[href]'); return a && /^https?:$/.test(a.protocol) && !/^#|^$/.test(a.getAttribute('href')) && (a.origin !== location.origin || a.pathname !== location.pathname); });
  window.__uxMenu = own;
  const on = (el) => ['aria-selected', 'aria-checked', 'aria-current', 'aria-pressed'].some((a) => !['', 'false', null].includes(el.getAttribute(a))) || /(^|[\s_-])(selected|active|checked)([\s_-]|$)/i.test(typeof el.className === 'string' ? el.className : '');
  return other ? [] : own.slice(0, 60).map((el, i) => ({ i, words: tidy(el.innerText).slice(0, 60), on: on(el) }));
}

/**
 * The browser goes through some steps of a round by itself: for each it comes back to where the list stood, chooses, waits until the page rests and reads all pages.
 * `order`: { base, visits: [{id, steps: [choice], anew, turned, picture: words of a row or ''}], ask, time, ceiling, quiet, first }. What a window of the system cut off stays in the
 * browser and comes with the next call. Returns { seen: [...], opened: whether a tab that opens the address by itself shows the list }.
 */
export async function walkList(page, order, { readList, itemsHere }) {
  const context = page.context(), ux = context.__ux, mine = ux.turn = (ux.turn ?? 0) + 1, cut = ux.sifting;
  const own = context.pages().at(-1);
  ux.asking ??= new WeakSet();
  if (!ux.asking.has(own)) { ux.asking.add(own); own.on('dialog', () => { if (ux.at === own) ux.asked = ux.turn; }); }
  ux.at = own;
  const unheard = () => ux.asked === mine || ux.turn !== mine;
  const quiet = (promise, other) => promise.catch(() => other), until = Date.now() + order.time;
  const seen = ux.sifted ??= [], keyOf = (r) => `${r.method()} ${r.url().split('?')[0]}`;
  ux.sifts ??= new Set();
  const pageOf = (request) => { try { return request.frame().page(); } catch { return null; } };
  /** All that is done in one tab. A few tabs may go side by side, each from the beginning of the list to the end of its own step. */
  const walker = (tab) => {
  let sent = [];
  /* what went out after a press and was no question: such a choice is not pressed again */
  const heard = (request) => {
    const from = pageOf(request);
    if (from && from !== tab) return;
    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method()) || request.resourceType() === 'ping' || /search|graphql|query|filter|list|livewire|trpc|analytics|telemetry|collect|beacon|track|metrics/i.test(request.url())) return;
    if (!/^\s*\{?\s*"?query"?/.test(request.postData() ?? '')) sent.push(`${request.method()} ${new URL(request.url()).pathname}`);
  };
  const rest = async (started, calm = order.quiet) => {
    let shape = '', since = Date.now();
    for (;;) {
      await quiet(tab.waitForTimeout(40));
      if (unheard()) return false;
      const now = await quiet(tab.evaluate(() => { const t = document.body?.innerText ?? ''; let h = 0; for (let i = 0; i < t.length; i += 1) h = (h * 31 + t.charCodeAt(i)) | 0; return `${document.readyState} ${h} ${document.getElementsByTagName('*').length} ${!!document.querySelector('[aria-busy="true"]')}`; }), String(Date.now()));
      if (now !== shape) { shape = now; since = Date.now(); }
      /* of a script or a sheet of a page that was left at that moment nobody hears the end: where the page stands still without it, it is not waited for */
      const still = now.startsWith('complete') && Date.now() - since >= 1000, busy = [...ux.pending].filter(([r, from]) => from >= started && [tab, null].includes(pageOf(r)) && !ux.sifts.has(keyOf(r)) && ['document', 'xhr', 'fetch', ...(still ? [] : ['script', 'stylesheet'])].includes(r.resourceType()));
      if (!busy.length && Date.now() - since >= calm && !now.startsWith('loading')) return true;
      /* what a page asks and never hears the end of is not waited for a second time */
      if (Date.now() - started >= 6000) { for (const [r] of busy) ux.sifts.add(keyOf(r)); return false; }
    }
  };
  const read = async (more = {}) => {
    for (let n = 0; n < 3; n += 1) { const r = await quiet(tab.evaluate(readList, { ...order.ask, ...more }), null); if (r) return r; await quiet(tab.waitForTimeout(200)); }
    return { found: false, rows: [], choices: [], around: [], texts: [], url: tab.url() };
  };
  const element = async (i) => (await quiet(tab.evaluateHandle((n) => window.__uxSift?.els[n] ?? null, i), null))?.asElement() ?? null;
  const press = async (el) => {
    if (!await quiet(el.evaluate((n) => n.checkVisibility({ visibilityProperty: true })), false) || !await quiet(el.click({ timeout: 1500 }).then(() => true), false)) await quiet(el.evaluate((n) => n.click()));
  };
  const rowsIn = (r) => r.rows.map((x) => x.words).join('\n');
  const matching = (c, list) => list.find((x) => x.how === c.how && x.words === c.words && x.group === c.group && (c.how !== 'select' || x.value === c.value)) ?? list.find((x) => x.how === c.how && x.words === c.words && (x.label ?? '') === (c.label ?? '')) ?? list.find((x, i, all) => x.how === c.how && x.words === c.words && all.filter((y) => y.how === c.how && y.words === c.words).length === 1);
  const docOf = (url) => url.split('#')[0];
  const home = async () => {
    const started = Date.now(), there = tab.url();
    if (docOf(there) === docOf(order.base) && (there.includes('#') || order.base.includes('#'))) {
      if (there !== order.base) await quiet(tab.goto(order.base, { waitUntil: 'commit', timeout: 6000 }));
      await quiet(tab.reload({ waitUntil: 'commit', timeout: 6000 }));
    } else await quiet(tab.goto(order.base, { waitUntil: 'commit', timeout: 6000 }));
    await rest(started);
    return read();
  };
  /** All pages of what stands there now. */
  const pagesOf = async (r, visit, more) => {
    const pages = [r.rows];
    let whole = r.rows.length < 500, count = r.rows.length;
    await shoot(visit, 1);
    while (r.next) {
      if (pages.length >= order.ceiling.pages || count >= order.ceiling.rows || Date.now() > until + 4000 || unheard()) { whole = false; break; }
      const el = await element(r.next.i), before = rowsIn(r), started = Date.now(), url = tab.url();
      if (!el) break;
      const how = r.next.how;
      await press(el);
      await rest(started);
      let next = await read(more);
      if (rowsIn(next) === before) { await rest(Date.now(), 400); next = await read(more); }
      /* the way on stands there and leads nowhere: this was the last page */
      if (rowsIn(next) === before) break;
      if (!next.found && !next.rows.length) { if (tab.url() !== url) pages.push([]); break; }
      const fresh = how === 'more' ? next.rows.slice(r.rows.length) : next.rows;
      pages.push(fresh);
      count += fresh.length;
      r = next;
      await shoot(visit, pages.length);
    }
    /* a list that grows when one comes to its end */
    if (pages.length === 1 && r.rows.length > 4 && order.grows !== false) {
      for (let n = 0; n < order.ceiling.pages && !r.next; n += 1) {
        const started = Date.now();
        await quiet(tab.evaluate(() => window.__uxSift.rows.at(-1)?.scrollIntoView({ block: 'end' })));
        await quiet(tab.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)));
        await rest(started);
        const next = await read(more);
        if (next.rows.length <= r.rows.length) { if (next.rows.length && next.rows[0].words !== r.rows[0].words) whole = false; break; }
        pages.push(next.rows.slice(r.rows.length));
        r = next;
        visit.grew = true;
        if (n === order.ceiling.pages - 1) whole = false;
      }
    }
    return { pages, whole };
  };
  /* the picture of a line that differs, taken while it stands on the screen: the row that is too many, or the head of the list */
  const shoot = async (visit, at) => {
    if (visit.picture === undefined || (visit.turned ?? 1) !== at || unheard()) return;
    await quiet(tab.evaluate((words) => { const { rows, els } = window.__uxSift, row = words && rows.find((r) => r.innerText.replace(/\s+/g, ' ').trim().startsWith(words)); if (row) row.scrollIntoView({ block: 'center' }); else { scrollTo(0, 0); const first = rows[0], el = els[0]; if (first && first.getBoundingClientRect().top > innerHeight * 0.7) (el?.checkVisibility() ? el : first).scrollIntoView({ block: 'start' }); } }, visit.picture));
    const png = await quiet(tab.screenshot({ scale: 'device', type: 'png', timeout: 6000, style: 'html,body{overflow-x:clip!important}', mask: tab.frames().map((f) => f.locator('[data-ux-secret]')) }), null);
    if (png) visit.png = png.toString('base64');
  };
  const markOf = (r) => ({ url: r.url, menus: r.menus?.map(({ at, words }) => ({ at, words })), choices: r.choices.map(({ i, how, group, words, on, count, value, label }) => ({ how, group, words, on, count, value, label })), around: r.around, texts: r.texts });

  /** A menu is opened, and what is in it then is given back. */
  const openMenu = async (m) => {
    const el = await element(m.i), started = Date.now();
    if (!el) return [];
    await quiet(tab.evaluate(itemsHere, true));
    await press(el);
    await rest(started, 260);
    let items = await quiet(tab.evaluate(itemsHere, false), []);
    if (!items.length) { await rest(Date.now(), 500); items = await quiet(tab.evaluate(itemsHere, false), []); }
    return items;
  };
  /** The menus beside the list, each opened from a page that is fresh: [{ at, words, items }]. */
  const menusHere = async () => {
    const out = [];
    let r = await home();
    for (const { at } of r.menus ?? []) {
      if (Date.now() + 3000 > until || unheard()) break;
      const m = r.menus?.find((x) => x.at === at), url = tab.url();
      if (!m) continue;
      sent = [];
      const items = await openMenu(m);
      if (items.length && !sent.length && tab.url() === url) out.push({ at, words: m.words, items: items.map(({ words, on }) => ({ words, on })) });
      if (unheard()) break;
      await quiet(tab.keyboard.press('Escape'));
      r = await home();
    }
    return out;
  };
  /** One step of the round: what stands there after it, or null where a window of the system cut it off. `like`: how the list begins, where another tab may have moved it. */
  const step = async (visit, like) => {
    const began = Date.now(), done = { id: visit.id };
    sent = [];
    let r = await home(), gone = r.found || r.rows.length || !order.ask.trail ? null : 'the list did not come back';
    if (gone) { await rest(Date.now(), 600); r = await read(); if (r.found) gone = null; }
    if (like !== undefined && rowsIn(r) !== like) return { moved: true };
    const column = visit.steps.findLast((c) => c.how === 'sort')?.column;
    for (const [n, c] of visit.steps.entries()) {
      if (gone || unheard()) break;
      const last = n === visit.steps.length - 1, more = column === undefined || !last ? {} : { column }, before = rowsIn(r), url = tab.url(), started = Date.now();
      if (c.how === 'search') {
        const el = await element((await read({ search: true })).search ?? -1);
        if (!el) { gone = 'no field for searching stands there'; break; }
        await quiet(el.fill(c.words, { timeout: 1500 }));
        await rest(started, 450);
        r = await read(more);
        if (rowsIn(r) === before && tab.url() === url) {
          const field = await element((await read({ search: true })).search ?? -1), again = Date.now();
          await quiet(field?.press('Enter', { timeout: 1500 }) ?? Promise.resolve());
          await rest(again);
        }
      } else if (c.how === 'menu') {
        const m = r.menus?.find((x) => x.at === c.at);
        if (!m) { gone = `the menu "${c.menu}" does not stand there`; break; }
        const item = (await openMenu(m)).find((x) => x.words === c.words), el = item && (await quiet(tab.evaluateHandle((i) => window.__uxMenu?.[i] ?? null, item.i), null))?.asElement(), pressed = Date.now();
        if (!el) { gone = `"${c.words}" is not in the menu "${c.menu}"`; break; }
        await press(el);
        await rest(pressed);
        /* a menu in which several can be chosen may wait until it is closed */
        if (tab.url() === url && rowsIn(await read(more)) === before) { const closed = Date.now(); await quiet(tab.keyboard.press('Escape')); await rest(closed, 300); }
      } else {
        const found = matching(c, r.choices), el = found && await element(found.i);
        if (!el) { gone = `"${c.words}" does not stand there`; break; }
        if (c.how === 'select') {
          if (!await quiet(el.selectOption({ value: c.value }, { timeout: 1500 }).then(() => true), false)) await quiet(el.evaluate((s, v) => { s.value = v; for (const t of ['input', 'change']) s.dispatchEvent(new Event(t, { bubbles: true })); }, c.value));
        } else await press(el);
        await rest(started);
        if (c.form === 'get') {
          r = await read(more);
          if (rowsIn(r) === before && tab.url() === url) { const again = Date.now(), form = await element(matching(c, r.choices)?.i ?? -1); await quiet(form?.evaluate((s) => s.form.requestSubmit()) ?? Promise.resolve()); await rest(again); }
        }
      }
      r = await read(more);
      /* nothing moved yet: an answer may be on its way that the page waits a little to ask for */
      if (rowsIn(r) === before && tab.url() === url) { await rest(Date.now(), 350); r = await read(more); }
      if (sent.length) { done.refused = { id: c.id, sent: [...new Set(sent)].slice(0, 3) }; gone = `it sent ${done.refused.sent.join(', ')}, and is not pressed again`; }
      if (order.pathOf && new URL(tab.url()).pathname !== order.pathOf && !r.found) gone = 'it leads to another page';
    }
    if (!gone && visit.anew) {
      const started = Date.now();
      await quiet(tab.reload({ waitUntil: 'commit', timeout: 6000 }));
      await rest(started);
      r = await read(column === undefined ? {} : { column });
    }
    if (unheard()) return null;
    const first = markOf(r), all = gone ? { pages: [r.rows], whole: false } : await pagesOf(r, visit, column === undefined ? {} : { column });
    if (unheard()) return null;
    if (gone) await shoot(visit, 1);
    return { ...done, ...first, ...all, ...(gone ? { gone } : {}), ...(visit.png ? { png: visit.png } : {}), ...(visit.grew ? { grew: true } : {}), took: Date.now() - began };
  };
  context.on('request', heard);
  return { tab, rest, read, home, step, menusHere, rowsIn, leave: () => context.off('request', heard) };
  };

  const main = walker(own), whatStays = await quiet(own.evaluate(() => ({ at: location.origin, kept: Object.entries(sessionStorage) })), null);
  /* what this tab alone remembers (a sign-in, often) goes along: it stays in the tab for the whole round */
  const beside = async () => { const tab = await quiet(context.newPage(), null); if (tab && whatStays?.kept.length) await quiet(tab.addInitScript(({ at, kept }) => { if (location.origin === at) for (const [k, v] of kept) sessionStorage.setItem(k, v); }, whatStays)); return tab; };
  if (order.first) {
    /* The list as it stands before anything is touched. Whether its address alone brings it is tried in a tab of its own, so that nothing is lost where it does not */
    const r = await main.read();
    let opened;
    const extra = r.found ? await beside() : null;
    if (extra) {
      const other = walker(extra), started = Date.now();
      await quiet(extra.goto(own.url(), { waitUntil: 'commit', timeout: 6000 }));
      await other.rest(started);
      const again = await other.read();
      opened = again.found && again.rows.length > 0 && again.rows.filter((x) => r.rows.some((y) => y.words === x.words)).length >= Math.min(again.rows.length, r.rows.length) * 0.5;
      other.leave();
      await quiet(extra.close());
      await quiet(own.bringToFront());
    }
    main.leave();
    return { seen: [], first: r, opened };
  }
  if (order.menus) { const menus = await main.menusHere(); main.leave(); return { seen: [], menus: unheard() ? [] : menus }; }
  const refused = new Set(order.refused ?? []), may = (visit) => !visit.steps.some((c) => refused.has(c.id));
  let waiting = [...order.visits], longest = 1200, alone;
  const take = (got) => { if (got.refused) refused.add(got.refused.id); seen.push(got); longest = Math.max(longest * 0.7, got.took); };
  /* Steps of which all stands in the address go side by side, each in a tab of its own. Where the list does not begin there as it does here, something is kept
     elsewhere (the server remembers what was chosen last, or the list changes by itself), and they go one after the other */
  const apart = order.lanes > 1 ? waiting.filter((v) => may(v) && v.steps.length && v.picture === undefined && v.steps.every((c) => c.how === 'link' || c.how === 'search' || c.form === 'get')) : [];
  if (apart.length > 2) {
    const like = main.rowsIn(await main.home()), left = [...apart], back = [];
    const lane = async () => {
      const tab = await beside();
      if (!tab) return;
      await quiet(tab.addInitScript(() => { window.__uxAsked = 0; window.alert = () => { window.__uxAsked += 1; }; window.confirm = () => { window.__uxAsked += 1; return false; }; window.prompt = () => { window.__uxAsked += 1; return null; }; window.print = () => {}; }));
      const w = walker(tab);
      try {
        while (left.length && !alone && Date.now() + longest * 1.3 < until && !unheard()) {
          const visit = left.shift(), got = await w.step(visit, like);
          if (got?.moved) { alone = true; back.push(visit); } else if (!got || got.refused || await quiet(tab.evaluate(() => window.__uxAsked), 0)) back.push(visit); else take(got);
        }
      } finally { w.leave(); await quiet(tab.close()); }
    };
    await Promise.all(Array.from({ length: Math.min(order.lanes, apart.length) }, lane));
    await quiet(own.bringToFront());
    const done = new Set(apart.filter((v) => !left.includes(v) && !back.includes(v)));
    waiting = waiting.filter((v) => !done.has(v));
  }
  for (const visit of waiting) {
    if (Date.now() + longest > until || unheard()) break;
    ux.sifting = visit.id;
    if (!may(visit)) continue;
    const got = await main.step(visit);
    if (!got) break;
    take(got);
  }
  main.leave();
  if (unheard()) return { seen: [] };
  if (order.home) await main.home();
  delete ux.sifting;
  /* `cut`: the step that a window of the system cut off in the call before this one */
  return { seen: seen.splice(0), url: own.url(), cut, ...(alone ? { alone } : {}) };
}
