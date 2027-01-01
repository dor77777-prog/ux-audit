// What can be used on a page: every field, button, choice and link that stands there, also inside a closed menu. Each once, by words that hold for the next record and for the
// next visit, so that what was used can be told from what nobody ever touched. `controlsHere` is sent into the page as text and uses nothing from outside itself.

const clear = (path) => { try { return decodeURI(path); } catch { return path; } };
const bare = (path) => clear(path).split('/').map((p) => (/\d/.test(p) && (/^\d+$/.test(p) || /^[0-9a-f-]{8,}$/i.test(p) || /\d{3,}/.test(p)) ? '#' : p)).join('/');
/** An address without what is different from record to record: `/orders/#?tab`. The names of what it asks for stay, but for the page of a list. */
export function shapeOf(url) {
  const u = new URL(url, 'http://x');
  const names = (query) => [...new Set([...new URLSearchParams(query).keys()])].filter((k) => !/^(p|page|pg|offset|start|cursor)$/i.test(k)).sort().join('&');
  const [route, asks = ''] = u.hash.slice(1).split('?'), routed = /^[/!]/.test(route), query = names(routed && asks ? asks : u.search);
  return `${bare(u.pathname).replace(/(.)\/$/, '$1')}${routed ? `#${bare(route)}` : ''}${query ? `?${query}` : ''}`;
}
/** Words as they are known again: a number in them is any number, and one that only counts, before or after them, is no part of them. */
export const plain = (words) => words.replace(/https?:\/\/[^\s"'<>]+/g, (url) => { try { return shapeOf(url); } catch { return url; } }).toLowerCase().replace(/\d[\d.,:/-]*/g, '#').replace(/^\(?#\)?\s+(?=.*\p{L})/u, '').replace(/(?<=\p{L}.*)\s*\(?#\)?$/u, '').trim();
/** What a control is known by on its page. A link is known by where it leads, and one with no name by its picture, or by how it stands in the page. */
export const keyOf = ({ kind, place, words, menu, nameless, spot, to }) => (kind === 'link' && to ? [kind, place ?? '', '', `> ${shapeOf(to)}`]
  : [kind, place ?? '', menu ?? '', nameless ? `(${nameless === true ? spot ?? '' : nameless})` : plain(words)]).join('|');
/** The same as text, with what it needs beside it, for the browser tool's own process. */
export const KEY_OF = `(() => { const clear = ${clear}, bare = ${bare}, shapeOf = ${shapeOf}, plain = ${plain}; return ${keyOf}; })()`;

/**
 * { url, controls: [{ kind, words, place, menu, folded, opens, off, many, x, y, … }], windows: ["window Edit"], hit }. Kinds: `field`, `tick`, `choice`, `file`; `send` (the
 * button of a form), `act` (any other button), `view` (a link that shows this page in another way), `link` (one that leads elsewhere). `menu`: the words of what opens it;
 * `folded`: it is closed now. `many`: so many of it stand there, one in each row; where the words of each are its own they are `*`, and what all of them say stays ("Edit *").
 * `nameless`: it has no words, and what its picture is called. x and y are the middle of the first that is seen. `spot`: how it stands in the page, the same for all of its make.
 * `to`: where a link leads. `asks`: what it changes in the address. `name`, `type` of a field, `filter`: it narrows the list of this page. `options`: how many can be chosen.
 * `ask`: { x, y }, { focus: true } or { file: true }, the field that asked for a file: `hit` is then the control there, or null; of one that sends, `empty` are the fields of its
 * form with nothing in them, and of a field `sends` is the button of its form.
 * What stands in a field is never read into any word.
 * `true`: the elements stay in the page (`__uxControls`), in the same order, for the hands that go on to use them. Only when it is asked: a look leaves nothing in the page.
 */
export function controlsHere(ask) {
  const hold = ask === true;
  if (hold) ask = undefined;
  const tidy = (t) => String(t ?? '').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/[\s\u00a0\u202f]+/g, ' ').trim(), cut = (t, n = 60) => tidy(t).slice(0, n);
  const shown = (el) => { if (!el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const classOf = (el) => (typeof el.className === 'string' ? el.className : el.getAttribute('class') ?? ''), role = (el) => el.getAttribute('role') ?? '', letters = (t) => /\p{L}/u.test(t);
  const styles = new Map(), styleOf = (el) => { if (!styles.has(el)) { const s = getComputedStyle(el); styles.set(el, { none: s.display === 'none', fixed: s.position === 'fixed', points: s.cursor === 'pointer' }); } return styles.get(el); };
  const once = (fn) => { const known = new Map(); return (el) => { if (!known.has(el)) known.set(el, fn(el)); return known.get(el); }; };
  const digits = (t) => t.replace(/\d[\d.,:/-]*/g, '#'), all = (list) => new Set(list).size === 1;

  /* Every element that can be used, by how it stands in the page: the same tags and classes from the top down to it. So one in each of a thousand rows is one of its make. */
  const ROLES = /^(button|link|checkbox|radio|switch|tab|menuitem|menuitemcheckbox|menuitemradio|option|combobox|textbox|slider|spinbutton)$/, STATE = /^(is-|has-)?(active|selected|current|open|show|on|off|disabled|checked|hover|focus|focused|new|unread|read|odd|even|first|last)$/i;
  const isUsed = (el) => {
    const tag = el.localName;
    if (tag === 'a') return el.hasAttribute('href') || el.hasAttribute('onclick') || ROLES.test(role(el));
    if (tag === 'input') return el.type !== 'hidden';
    if (/^(button|select|textarea|summary)$/.test(tag) || el.hasAttribute('onclick')) return true;
    return (el.hasAttribute('role') && ROLES.test(role(el))) || (el.hasAttribute('contenteditable') && el.getAttribute('contenteditable') !== 'false');
  };
  const makes = new Map(), boxes = new Map(), pathOf = new Map(), kids = new Map();
  const put = (map, id, el) => { const list = map.get(id); if (list) list.push(el); else map.set(id, [el]); };
  const under = (root, path, inside) => {
    for (let el = root.firstElementChild; el; el = el.nextElementSibling) {
      const tag = el.localName;
      if (/^(script|style|noscript|template|head|option|optgroup)$/.test(tag) || el.inert) continue;
      const own = `${tag}.${classOf(el).split(/\s+/).find((c) => c && !STATE.test(c))?.replace(/\d+/g, '') ?? ''}${tag === 'input' ? `:${el.type}` : ''}${el.hasAttribute('role') ? `[${role(el)}]` : ''}`;
      let known = kids.get(path);
      if (!known) kids.set(path, known = new Map());
      let id = known.get(own);
      if (id === undefined) { id = pathOf.size; known.set(own, id); pathOf.set(id, `${pathOf.get(path) ?? ''}>${own}`); }
      const used = isUsed(el);
      if (used) put(makes, id, el);
      else if (!inside && /^(div|span|li|td|tr|img|svg)$/.test(tag)) put(boxes, id, el);
      if (el.shadowRoot) under(el.shadowRoot, id, inside || used);
      if (tag !== 'svg') under(el, id, inside || used);
    }
  };
  pathOf.set(0, '');
  under(document, 0, false);
  const USED = 'a[href], button, input, select, textarea, summary, [role=button], [role=link], [role=tab], [onclick]';
  /* a box that listens and has no name of its own kind: the pointer says that it can be pressed */
  for (const [id, list] of boxes) if (list.slice(0, 3).some((el) => shown(el) && styleOf(el).points && !(el.parentElement && styleOf(el.parentElement).points) && !el.querySelector(USED))) makes.set(id, list);

  const kindOf = (el) => {
    const type = (el.getAttribute('type') ?? '').toLowerCase(), r = role(el);
    if (el.localName === 'select' || ['option', 'menuitemradio', 'listbox'].includes(r)) return 'choice';
    if (['checkbox', 'radio'].includes(type) && el.localName === 'input' || ['checkbox', 'radio', 'switch', 'menuitemcheckbox'].includes(r)) return 'tick';
    if (el.localName === 'input' && type === 'file') return 'file';
    if (el.localName === 'textarea' || (el.localName === 'input' && !['button', 'submit', 'reset', 'image'].includes(type)) || el.isContentEditable || ['textbox', 'combobox', 'slider', 'spinbutton'].includes(r)) return 'field';
    if ((el.localName === 'button' && el.form && !['button', 'reset'].includes(type)) || (el.localName === 'input' && ['submit', 'image'].includes(type))) return 'send';
    if (el.localName === 'a' && r !== 'button') {
      const href = el.getAttribute('href') ?? '';
      if (/^(#|javascript:|\s*$)/i.test(href) && !/^#[/!]/.test(href)) { const part = href.length > 1 && href.startsWith('#') && document.getElementById(href.slice(1)); return !part ? 'act' : shown(part) && r !== 'tab' ? 'link' : 'view'; }
      /* what leaves a form without sending it leaves something behind, and is no way to another page alone */
      if (el.closest('form') && /^(cancel|discard|never ?mind|ביטול|בטל|חזרה בלי שמירה)$/i.test(tidy(el.textContent))) return 'act';
      try { const u = new URL(el.href); return u.origin === location.origin && u.pathname === location.pathname && !el.closest('nav, [role=navigation]')?.matches('body > *') && (!/^#[/!]/.test(u.hash) || u.hash.split('?')[0] === location.hash.split('?')[0]) ? 'view' : 'link'; } catch { return 'act'; }
    }
    return r === 'tab' ? 'view' : 'act';
  };
  const labelOf = (el) => {
    const by = el.getAttribute('aria-labelledby');
    return tidy([...el.labels ?? []].map((l) => [...l.childNodes].filter((n) => n !== el && !n.contains?.(el)).map((n) => n.textContent).join(' ')).join(' ')) || tidy(el.getAttribute('aria-label')) || (by && tidy(by.split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? '').join(' '))) || '';
  };
  const wordsOf = (el, kind) => {
    if (el.closest('[data-ux-secret]') && !el.matches('input, select, textarea')) return cut(el.getAttribute('aria-label'));
    if (['field', 'tick', 'choice', 'file'].includes(kind) && (kind === 'field' || el.matches('input, select, textarea'))) {
      const before = el.previousElementSibling;
      return cut(labelOf(el) || el.getAttribute('placeholder') || (before && !before.matches('input, select, textarea, button, a, [contenteditable], [role=textbox], [role=combobox]') && tidy(before.textContent).length < 40 && before.textContent) || el.name || el.title || el.id).replace(/^[*✱]\s*(?=\S)|(?<=\S)\s*[*✱]$/gu, '');
    }
    /* the number on a tab counts what is behind it, and is no part of its name */
    const own = tidy(shown(el) ? el.innerText : el.textContent), badge = [...el.querySelectorAll('*')].find((n) => !n.children.length && /^\(?\d[\d.,]*\)?$/.test(tidy(n.textContent)));
    /* a cross or an arrow is no word, where it has a name beside it */
    return cut((badge && tidy(own.replace(tidy(badge.textContent), ' '))) || ([...own].length < 2 && labelOf(el)) || own || labelOf(el) || (el.localName === 'input' ? el.value : '') || el.title || el.getAttribute('data-tooltip-content') || el.querySelector('[aria-label]')?.getAttribute('aria-label') || el.querySelector('img[alt]')?.alt || el.querySelector('svg title')?.textContent);
  };
  /* what the picture of a control with no words is called */
  const pictureOf = (el) => {
    const COMMON = /^(icons?|svg|img|fa|fas|far|fab|bi|btn|button|glyphicon|lucide|feather|link|small|large|primary|secondary|default|\w{1,2}|.*\d.*)$/i, clear = (t) => t.replace(/^(icon|i|fa|bi|octicon|glyphicon|lucide|ti|mdi)-/i, '');
    const use = el.querySelector('use'), from = use && (use.getAttribute('href') ?? use.getAttribute('xlink:href') ?? '').split('#').pop(), img = el.querySelector('img') ?? (el.localName === 'img' ? el : null);
    const tokens = (x) => classOf(x).split(/\s+/).filter((c) => c && !COMMON.test(c) && !STATE.test(c)), inside = [...el.querySelectorAll('svg, i, span')].flatMap((x) => [x.getAttribute('data-icon'), ...tokens(x)]).find(Boolean);
    return cut(clear(from || inside || (img?.getAttribute('src') ?? '').split(/[/?]/).filter((p) => /\.\w+$/.test(p)).pop()?.replace(/\.\w+$/, '') || el.getAttribute('data-action') || tokens(el).pop() || classOf(el).split(/\s+/)[0] || ''), 30) || true;
  };

  /* The names of records: what the page of one is called, and what is written in the link of each row. They are of this record alone, so they are taken out of the names of parts and windows. */
  const names = new Set();
  /* a number that only writes a sign, or that was looked for, makes no record of a page */
  const spelled = (path) => { try { return decodeURI(path); } catch { return path; } };
  if (/\d/.test(spelled(location.pathname + (/^#[/!]/.test(location.hash) ? location.hash.split('?')[0] : '')))) { const h = tidy(document.querySelector('main h1, h1')?.textContent); if (h) names.add(h); }
  for (const list of makes.values()) if (list.length > 2 && list[0].localName === 'a' && oneKind(list.slice(0, 40))) for (const a of list.slice(0, 400)) names.add(tidy(a.textContent));
  /* rows lead to one address with another number in each; the ways of a menu and the tabs of a list have none */
  function oneKind(links) { const ways = links.map((a) => bareOf(a.pathname + (/^#[/!]/.test(a.hash) ? `!${a.hash.slice(1)}` : '')) + a.search.replace(/=[^&]*\d[^&]*/g, '=#')); return ways[0].includes('#') && all(ways); }
  function bareOf(path) { return String(path).replace(/[^/]*\d[^/]*/g, '#'); }
  const known = [...names].filter((n) => n.length > 2 && n.length < 60 && letters(n)).sort((a, b) => b.length - a.length);
  const starred = (text) => { for (const n of known) if (text.includes(n)) text = tidy(text.replaceAll(n, ' * ')); return text; };

  /* the heading of the box itself: one that stands in a part inside it names that part, and so does the legend of a group of fields */
  const titleIn = (box) => [...box.querySelectorAll('h1, h2, h3, h4, legend, [role=heading]')].slice(0, 9).find((h) => { const own = h.parentElement.closest('form, section, article, li, tr'); return h.localName === 'legend' ? h.parentElement === box : !own || own.contains(box) || isWindow(box); });
  const headingIn = (box) => cut(starred(tidy(titleIn(box)?.textContent)), 40).replace(/\d[\d.,:/-]*/g, '#');
  const everything = document.getElementsByTagName('*').length;
  /* a window over the page: it says so itself, or it is a box that stays while the page moves, and is not the frame of the whole */
  const isWindow = once((el) => el.localName === 'dialog' || /^(dialog|alertdialog)$/.test(role(el)) || el.getAttribute('aria-modal') === 'true'
    || (styleOf(el).fixed && !/^(nav|header|footer|aside)$/.test(el.localName) && !el.querySelector('nav, main, header nav') && el.getElementsByTagName('*').length < everything * 0.7 && (() => { const r = el.getBoundingClientRect(); return r.width * r.height > innerWidth * innerHeight * 0.08 && r.height > 90; })()));
  const PARTS = /^(section|form|fieldset)$/;
  const boxOf = once((el) => {
    let part = null, form = null;
    for (let at = el.parentElement ?? el.getRootNode().host; at && at !== document.body; at = at.parentElement ?? at.getRootNode().host) {
      if (isWindow(at)) return { name: 'window', box: at };
      const tag = { navigation: 'nav', banner: 'header', contentinfo: 'footer', main: 'main', complementary: 'aside' }[role(at)] ?? at.localName;
      if (part) { if (tag === 'main') return part; continue; }
      if (PARTS.test(tag)) part = { name: tag, box: at };
      /* a card with a heading of its own is a part of the page; a row of a list is none, whatever stands in it */
      else if (tag === 'div' && [...at.children].slice(0, 3).some((k) => /^h[2-5]$/.test(k.localName) || (/^(header|div)$/.test(k.localName) && k.firstElementChild && /^h[2-5]$/.test(k.firstElementChild.localName)))) part = { name: 'section', box: at };
      else if (tag === 'main') return { name: 'main' };
      else if (tag === 'aside') part = { name: 'aside', box: at };
      /* only what stands around the whole is of every page: the head of a part belongs to the part */
      else if (/^(nav|header|footer)$/.test(tag)) form ??= !at.closest('main, article, section, aside, [role=main]') ? { name: tag } : null;
      if (part?.name === 'form') form = null;
    }
    return form ?? part;
  });
  /* one form in each row, or for each of many people, is one form: it is called by where it sends to */
  const sends = (form) => { try { return bareOf(new URL(form.getAttribute('action') || '', location.href).pathname); } catch { return ''; } }, formsTo = new Map();
  for (const form of document.forms) formsTo.set(sends(form), (formsTo.get(sends(form)) ?? 0) + 1);
  const placeOf = (el) => {
    const { name, box } = boxOf(el) ?? {};
    if (!box) return name ?? '';
    if (name === 'form' && box.hasAttribute('action') && formsTo.get(sends(box)) > 2) return `form ${sends(box)}`;
    let said = cut(starred(tidy(box.getAttribute('aria-label'))), 40) || headingIn(box);
    /* the heading may stand beside the form and not in it */
    for (let up = box.parentElement, n = 0; !said && name !== 'aside' && up && up !== document.body && up.localName !== 'main' && n < 3; up = up.parentElement, n += 1) if (up.querySelectorAll('form').length <= 1) said = headingIn(up);
    if (!said) said = box.id && !/^:|[0-9a-f]{8}/.test(box.id) ? digits(box.id) : name === 'form' && box.getAttribute('action') ? sends(box) : '';
    return `${name} ${said}`.trim();
  };
  const opens = (el) => el.localName === 'summary' || /^(true|menu|listbox|dialog|tree|grid)$/.test(el.getAttribute('aria-haspopup') ?? '') || el.hasAttribute('aria-expanded') || !!el.getAttribute('popovertarget');
  /* the closed box around it, and what stands there to open it */
  const menuOf = (el) => {
    const details = el.closest('details');
    if (details && el.localName !== 'summary') return { menu: cut(details.querySelector('summary')?.textContent, 40), folded: !details.open };
    let box = null;
    for (let at = details ? details.parentElement : el; at && at !== document.body; at = at.parentElement) if (/^(menu|listbox)$/.test(role(at)) || /(^|[-_\s])(menu|dropdown-menu|popover|popup|dropdown-content)([-_\s]|$)/i.test(classOf(at)) || styleOf(at).none) box = at;
      else if (box) break;
    const seen = shown(el);
    if (!box || box.closest('nav') === box) return seen ? {} : { folded: true };
    const owner = box.id ? document.querySelector(`[aria-controls="${CSS.escape(box.id)}"], [popovertarget="${CSS.escape(box.id)}"]`) : null, before = box.previousElementSibling;
    const own = [...box.parentElement.childNodes].filter((n) => n !== box && !(n.contains?.(box))).map((n) => n.textContent).join(' ');
    const words = owner ? wordsOf(owner, 'act') : before?.matches('button, [role=button], summary, a') ? wordsOf(before, 'act') : letters(own) && tidy(own).length < 40 ? own : box.getAttribute('aria-label') ?? '';
    return { ...(tidy(words) ? { menu: cut(words, 40) } : {}), ...(seen ? {} : { folded: true }) };
  };
  /* what a link changes in the address, and what of the page narrows its list */
  const ORDER = /^(sort|order|order_?by|sort_?by|dir|direction|asc|desc|p|page|pg|offset|start|cursor|limit|per_?page|size)$/i;
  const asksOf = (el) => {
    try {
      const to = new URL(el.href), now = new URL(location.href), of = (u) => new URLSearchParams(/^#[/!]/.test(u.hash) ? u.hash.split('?')[1] ?? '' : u.search), a = of(to), b = of(now);
      return [...new Set([...a.keys(), ...b.keys()])].filter((k) => a.getAll(k).join() !== b.getAll(k).join()).sort();
    } catch { return []; }
  };
  const listed = [...makes.values()].some((l) => l.length > 3) || document.querySelectorAll('tbody tr').length > 1;
  const more = (el, kind) => {
    const out = {};
    if (kind === 'link' || kind === 'view') { if (el.href && /^https?:/.test(el.href)) out.to = el.href; }
    if (kind === 'view') { const asks = asksOf(el), narrow = asks.filter((k) => !ORDER.test(k)); if (asks.length) out.asks = asks; if (narrow.length === 1) out.filter = narrow[0]; }
    if (!['field', 'tick', 'choice', 'file'].includes(kind)) return out;
    const name = digits(el.getAttribute('name') ?? ''), form = el.form, 
      /* one that says nothing of how it sends is handled by the page itself, and may well keep something */
      away = form?.hasAttribute('action') && sends(form) !== bareOf(location.pathname), gets = form && !away && (form.getAttribute('method') ?? 'get').toLowerCase() === 'get' && (form.hasAttribute('action') || form.hasAttribute('method') || form.getAttribute('role') === 'search');
    if (name) out.name = name;
    if (el.localName === 'input' && el.type !== 'text') out.type = el.type;
    if (el.localName === 'select') { out.options = el.options.length; if (el.options.length < 13) { out.choices = [...el.options].map((o) => cut(o.text, 30)); out.now = out.choices[el.selectedIndex]; } }
    if (gets || (el.type === 'search' && !away) || (listed && !form && kind === 'choice' && el.localName === 'select' && !el.closest('tr, li'))) out.filter = name || cut(labelOf(el), 30) || 'search';
    return out;
  };

  /* Which element the point or the cursor is on: the nearest one around it that can be used */
  const every = new Set([...makes.values()].flat());
  let target = null;
  if (ask) {
    let at = ask.file ? window.__uxFile : ask.focus ? document.activeElement : document.elementFromPoint(ask.x, ask.y);
    while (at?.shadowRoot) { const deeper = ask.focus ? at.shadowRoot.activeElement : at.shadowRoot.elementFromPoint(ask.x, ask.y); if (!deeper || deeper === at) break; at = deeper; }
    for (; at && !target; at = at.parentElement ?? at.getRootNode().host) target = every.has(at) ? at : at.localName === 'label' && at.control && every.has(at.control) ? at.control : null;
  }

  /* One in every row is one control, a bar of buttons is each of them. Of a long list a few rows are read, and the others are only counted. */
  const MOST = 40, out = [], windows = new Set();
  const read = (el) => {
    const kind = kindOf(el), inner = el.parentElement?.closest('a[href], button, summary, [role=button]');
    if (inner && every.has(inner) && !['field', 'tick', 'choice'].includes(kind)) return null;
    const seen = shown(el), place = menuOf(el), label = !seen && el.labels?.[0] && shown(el.labels[0]) ? el.labels[0] : null;
    /* what is hidden and stands in no menu is no control of this moment */
    if (!seen && !label && !place.menu) return null;
    const r = (label ?? el).getBoundingClientRect(), words = wordsOf(el, kind);
    return { el, kind, words, raw: words, place: placeOf(el), ...place, ...(label ? { folded: undefined } : {}), ...(opens(el) ? { opens: true } : {}), ...(el.disabled || el.getAttribute('aria-disabled') === 'true' || el.closest('fieldset[disabled]') ? { off: true } : {}), ...more(el, kind), x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
  };
  const count = (text) => tidy(text.replace(/^\(?\d[\d.,]*\)?\s+(?=\p{L})/u, '').replace(/\s*\(\d[\d.,]*\)$/, '')) || text;
  /* the words that all of them say, and a star for what is of each row alone */
  const common = (list) => {
    const parts = list.map((w) => w.split(' ')), least = Math.min(...parts.map((p) => p.length));
    let a = 0, b = 0;
    while (a < least && all(parts.map((p) => p[a]))) a += 1;
    while (b < least - a && all(parts.map((p) => p.at(-1 - b)))) b += 1;
    const said = [...parts[0].slice(0, a), '*', ...(b ? parts[0].slice(-b) : [])].join(' ');
    return letters(said) ? said : '*';
  };
  /* The keys of a pad, where a code is pressed: five digits and more that each are a button. They are one control with no words, so that no sign of it is told as pressed or as left */
  const keys = new Map(), turns = /^[‹›«»<>←→↑↓⌫×✕]$/;
  for (const list of makes.values()) for (const el of list) {
    if (el.textContent.length > 40 || /^(input|select|textarea|a)$/.test(el.localName)) continue;
    const text = tidy(el.textContent) || tidy(el.getAttribute('aria-label')), [, digit, under] = /^(\d) ?(\+|\p{L}{2,5})$/u.exec(text) ?? [];
    if (([...text].length === 1 && !turns.test(text)) || digit) keys.set(el, { sign: digit ?? text, under });
  }
  const unders = [...keys.values()].filter((k) => k.under).map((k) => k.under), phone = new Set(unders).size > 3 && new Set(unders).size === unders.length;
  for (const [el, k] of keys) if (k.under && !phone) keys.delete(el);
  if (new Set([...keys.values()].map((k) => k.sign).filter((s) => /\d/.test(s))).size < 5) keys.clear();
  for (const [id, list] of makes) {
    const some = list.length > MOST + 20 ? [...list.slice(0, MOST), ...list.slice(-5), ...(target && list.includes(target) ? [target] : [])] : list, here = [...new Set(some)].map(read).filter(Boolean);
    if (!here.length) continue;
    const short = here.map((c) => (['field', 'file'].includes(c.kind) ? c.raw : count(c.raw))), spot = [...pathOf.get(id)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7).toString(36);
    /* "7 days", "30 days": where the number is all that tells them apart, it is the name */
    here.forEach((c, i) => { c.spot = spot; c.words = here.some((o, j) => short[j] === short[i] && o.raw !== c.raw && digits(o.raw) === digits(c.raw) && o.el.parentElement === c.el.parentElement) ? c.raw : short[i]; });
    for (const c of here) { if (c.words && !['link', 'field', 'tick', 'choice', 'file'].includes(c.kind)) c.words = starred(c.words); if (keys.has(c.el) && ['send', 'act'].includes(c.kind)) c.words = '*'; if (!c.words) c.nameless = pictureOf(c.el); }
    /* more places than a page has parts are the names of records */
    if (new Set(here.map((c) => c.place)).size > 6) for (const c of here) c.place = c.place.split(' ')[0];
    const parts = new Map();
    for (const c of here) put(parts, [c.kind, c.place, c.menu ?? '', c.opens ?? ''].join('|'), c);
    for (const own of parts.values()) {
      const { kind, place, menu } = own[0], many = parts.size === 1 && here.length === some.length ? list.length : own.length, first = own.find((c) => !c.folded && !c.off) ?? own.find((c) => !c.folded) ?? own[0];
      const as = (of, words, n = of.length) => { const c = of.includes(first) ? first : of[0]; out.push({ ...c, words, ...(n > 1 ? { many: n } : {}), of: new Set(of.map((x) => x.el)), ...(of.some((x) => !x.off) ? { off: undefined } : {}), ...(n > 1 && words.includes('*') ? { like: of.slice(0, 3).map((x) => x.words) } : {}) }); };
      const by = new Map(), siblings = all(own.map((c) => c.el.parentElement));
      for (const c of own) put(by, digits(c.nameless ? `(${c.nameless})` : c.words).toLowerCase(), c);
      const each = () => { for (const of of by.values()) as(of, of.length > 1 && !all(of.map((c) => c.words)) && !siblings ? common(of.map((c) => c.words)) : of[0].words, of.length > 1 && by.size === 1 ? many : of.length); };
      const words = own.map((c) => c.words), apart = () => { for (const c of own) as([c], c.words); };
      if (own.length === 1) as(own, words[0], 1);
      else if (kind === 'link') {
        const to = new Map();
        for (const c of own) put(to, c.to ? bareOf(new URL(c.to).pathname + new URL(c.to).hash) : c.words, c);
        if (to.size === 1) as(own, all(words) ? words[0] : '*', many);
        else if (/^(nav|header|footer)/.test(place) || to.size <= 12) for (const of of to.values()) as(of, all(of.map((c) => c.words)) ? of[0].words : '*');
        else as(own, '*', many);
      } else if (kind === 'choice' && !own[0].el.matches('select')) as(own, all(words) ? words[0] : '*', many);
      else if (kind === 'view') { if (menu && by.size > 1) as(own, '*', many); else if (by.size > 8) as(own, common(words), many); else if (siblings && by.size < own.length && !all(words)) apart(); else each(); } else if (['field', 'tick', 'choice', 'file'].includes(kind)) {
        /* fields that each have a name or a label of their own are each one, also in a table of settings; the same field in each row is one */
        const each1 = own.every((c) => c.el.labels?.length) || new Set(own.map((c) => c.name ?? '')).size === own.length || !own[0].el.closest('tr, li, article, [role=row], [role=listitem]');
        if (by.size === 1 || (each1 && by.size <= 40)) each(); else as(own, common(words), many);
      /* cards that are pressed, each with the words of what it holds */
      } else if (own.length > 2 && by.size === own.length && own.filter((c) => c.words.split(' ').length > 3 && (/\d/.test(c.words) || c.words.length > 40)).length > own.length / 2) as(own, common(words), many);
      else if (by.size <= 6 || (by.size <= 30 && siblings)) { if (siblings && by.size < own.length && !all(words)) apart(); else each(); } else if (own.length <= 12 && own.every((c) => tidy(c.el.parentElement.textContent) === tidy(c.el.textContent))) each();
      else as(own, common(words), many);
    }
  }
  const order = (a, b) => (a.el.compareDocumentPosition(b.el) & 4 ? -1 : 1);
  out.sort(order);
  /* two makes of rows (every second one is grey) are still one list */
  const rows = new Map(), controls = [];
  for (const c of out) {
    const id = c.many > 1 && [c.kind, c.place, c.menu ?? '', c.words, c.nameless ?? '', c.kind === 'link' && c.to ? bareOf(new URL(c.to).pathname) : ''].join('|'), twin = id && rows.get(id);
    if (twin) { twin.many += c.many; for (const el of c.of) twin.of.add(el); } else { if (id) rows.set(id, c); controls.push(c); }
  }
  /* the first button that sends a form is the one that Enter in a field of it presses */
  const button = target?.form && [...target.form.elements].find((x) => /^(submit|image)$/.test(x.type) && !x.disabled), sending = button && controls.find((c) => c.of.has(button));
  if (hold) window.__uxControls = controls.slice(0, 400).map((c) => c.el);
  const told = ({ el, of, raw, ...c }) => JSON.parse(JSON.stringify(c));
  for (const el of document.querySelectorAll('dialog[open], [role=dialog], [role=alertdialog], [aria-modal=true]')) if (shown(el)) windows.add(placeOf(el.firstElementChild ?? el));
  for (const c of controls) if (/^window/.test(c.place) && !c.folded) windows.add(c.place);
  const at = target && controls.find((c) => c.of.has(target));
  const isEmpty = (el) => (el.localName === 'select' ? el.value === '' : /^(checkbox|radio|file|submit|button|reset|image|hidden|range|color)$/.test(el.type) ? false : 'value' in el && !el.value);
  /* what stands empty in the form when it is sent */
  const empty = () => (target.form ? { empty: controls.filter((c) => [...c.of].some((el) => el.form === target.form && isEmpty(el))).map(told) } : {});
  return {
    url: location.href, controls: controls.slice(0, 400).map(told), windows: [...windows],
    ...(ask ? { hit: at ? { ...told(at), ...(['send', 'act'].includes(at.kind) ? empty() : {}), ...(sending && sending !== at ? { sends: { ...told(sending), ...empty() } } : {}) } : null } : {}),
  };
}
