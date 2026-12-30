// What runs in the page: what a screen is, where it leads, and what on it no product should do.
// Sent as text, so it uses nothing but what it is given. Where a thing may also be meant, it is not told: a miss is better than a wolf.

export async function readScreen({ width }) {
  const doc = document.documentElement, odd = [], most = 12;
  /* what loads only when it is scrolled to is loaded first */
  for (let y = 0, i = 0; y < doc.scrollHeight && i < 8; y += innerHeight, i += 1) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((done) => { setTimeout(done, 30); }); }
  scrollTo({ top: 0, left: 0, behavior: 'instant' });

  const shown = (el) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true });
  const plain = (text) => String(text ?? '').replace(/\s+/g, ' ').trim();
  const up = (el) => el.parentElement ?? el.getRootNode().host ?? null;
  const chain = (el, levels = 60) => { const all = []; for (let at = el; at && at !== doc && all.length < levels; at = up(at)) all.push(at); return all; };
  const silent = (el) => !!el.closest('[aria-hidden="true"], [inert]');
  /* a thing is known by its tag and its classes, and by those of the two around it: never by what it holds */
  const nameOf = (el) => el.tagName.toLowerCase() + [...el.classList].filter((c) => /^[a-z][a-z_-]{1,24}$/i.test(c)).slice(0, 2).map((c) => `.${c}`).join('');
  const sig = (el) => chain(el).filter((at, i) => at !== document.body && (i === 0 || at.classList.length || /^(TABLE|FORM|NAV|HEADER|FOOTER|MAIN|SECTION|DIALOG|UL|OL)$/.test(at.tagName))).slice(0, 3).reverse().map(nameOf).join(' ');
  const pathOf = (el) => {
    const steps = [];
    for (let at = el; at && at !== doc; at = at.parentElement) {
      if (at.id && /^[A-Za-z][\w-]*$/.test(at.id) && document.querySelectorAll(`#${at.id}`).length === 1) { steps.unshift(`#${at.id}`); break; }
      const alike = at.parentElement ? [...at.parentElement.children].filter((c) => c.tagName === at.tagName) : [at];
      steps.unshift(at.tagName.toLowerCase() + (alike.length > 1 ? `:nth-of-type(${alike.indexOf(at) + 1})` : ''));
    }
    return steps.join(' > ');
  };
  const boxOf = (el) => { const r = el.getBoundingClientRect(); return [r.left + scrollX, r.top + scrollY, r.width, r.height].map(Math.round); };
  const tell = (kind, what, words, el, more = {}) => {
    const same = odd.find((o) => o.what === `${kind}: ${what}`), short = plain(words).slice(0, 90);
    if (same) { if (short && short !== same.words && !same.more?.includes(short) && (same.more?.length ?? 0) < 4) (same.more ??= []).push(short); return; }
    if (odd.filter((o) => o.kind === kind).length >= most) return;
    odd.push({ kind, what: `${kind}: ${what}`, words: short, ...(el ? { box: boxOf(el), path: pathOf(el) } : {}), ...more });
  };

  const texts = [], walk = document.createTreeWalker(document.body ?? doc, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node && texts.length < 4000; node = walk.nextNode()) {
    const el = node.parentElement;
    if (el && node.data.trim() && !el.closest('script, style, noscript, template, option, textarea, svg') && shown(el)) texts.push({ node, el });
  }

  /* A value that never came. In code, and in a sentence about code, these are words like others */
  const NEVER = /\bundefined\b|\bNaN\b|\[object \w+\]|\bInvalid Date\b|\{\{[^{}]{1,60}\}\}|\$\{[^{}]{1,60}\}/, EMPTY = /^(null[\s,]*)+$|[:=,(]\s*null\s*($|[,)])/;
  const prose = (text) => (text.replace(new RegExp(NEVER, 'g'), ' ').match(/[A-Za-z]{2,}/g) ?? []).length > 8;
  const blocks = new Set();
  for (const { el } of texts) {
    let block = el;
    while (block.parentElement && getComputedStyle(block).display.startsWith('inline')) block = block.parentElement;
    if (blocks.has(block) || el.closest('code, pre, kbd, samp, [contenteditable]')) continue;
    const own = plain([...block.childNodes].filter((n) => n.nodeType === 3 || (n.nodeType === 1 && getComputedStyle(n).display.startsWith('inline') && !n.matches('code, pre, kbd, samp, script, style, textarea, select'))).map((n) => n.textContent).join(' '));
    const found = NEVER.exec(own)?.[0] ?? (EMPTY.test(own) ? 'null' : null);
    if (!found || prose(own)) continue;
    blocks.add(block);
    tell('value', `${found} in ${sig(block)}`, own, block);
  }
  for (const el of document.querySelectorAll('[placeholder], [aria-label], [title], input:not([type=hidden]):not([type=password]):not([type=checkbox]):not([type=radio])')) {
    if (!shown(el) || el.closest('code, pre')) continue;
    for (const text of [el.getAttribute('placeholder'), el.getAttribute('aria-label'), el.getAttribute('title'), el.tagName === 'INPUT' ? el.value : null]) {
      const found = text && !prose(text) && (NEVER.exec(text)?.[0] ?? (/^null$/.test(text.trim()) ? 'null' : null));
      if (found) tell('value', `${found} in ${sig(el)}`, text, el);
    }
  }

  /* Letters that are cut. What ends with dots was meant to, but a sum that does is another sum */
  const canGo = (el) => /auto|scroll/.test(`${getComputedStyle(el).overflowX} ${getComputedStyle(el).overflowY}`);
  const cuts = (style) => /hidden|clip/.test(`${style.overflowX} ${style.overflowY}`);
  const htmlStyle = getComputedStyle(doc), bodyStyle = getComputedStyle(document.body ?? doc);
  const fixedWidth = /hidden|clip/.test(`${htmlStyle.overflowX} ${bodyStyle.overflowX}`), viewWidth = doc.clientWidth;
  const range = document.createRange();
  for (const { node, el } of texts) {
    if (silent(el)) continue;
    const around = chain(el), at = around.slice(0, 3).findIndex((a) => a !== document.body && (cuts(getComputedStyle(a)) || canGo(a)));
    range.selectNodeContents(node);
    const lines = [...range.getClientRects()].filter((r) => r.width > 2);
    if (at < 0) {
      /* no box cuts it, but the page itself does not go sideways, and the line runs past the edge of the window */
      if (fixedWidth && !around.some((a) => a !== document.body && (cuts(getComputedStyle(a)) || canGo(a) || getComputedStyle(a).transform !== 'none')) && lines.some((r) => (r.left < viewWidth - 4 && r.right > viewWidth + 4) || (r.right > 4 && r.left < -4))) tell('cut', `the edge of the window, ${sig(el)}`, node.data, el);
      continue;
    }
    const box = around[at], style = getComputedStyle(box), inner = around.slice(0, at + 1);
    if (canGo(box) || inner.some((a) => { const s = getComputedStyle(a); return s.transform !== 'none' || (s.clip !== 'auto' && s.position === 'absolute') || s.clipPath !== 'none' || !['none', ''].includes(s.webkitLineClamp ?? ''); })) continue;
    const clip = box.getBoundingClientRect();
    if (clip.width < 12 || clip.height < 8) continue;
    const dots = inner.some((a) => getComputedStyle(a).textOverflow !== 'clip'), number = /\d/.test(node.data) && /^[\s\d.,:%()+\-−–₪$€£¥₽]{3,}$/.test(node.data);
    const sideways = /hidden|clip/.test(style.overflowX) && lines.some((r) => r.bottom > clip.top && r.top < clip.bottom && ((r.left < clip.right - 2 && r.right > clip.right + 3) || (r.right > clip.left + 2 && r.left < clip.left - 3)));
    const below = /hidden|clip/.test(style.overflowY) && lines.some((r) => clip.height <= 2.5 * r.height && r.top < clip.bottom - 3 && r.bottom > clip.bottom + 0.3 * r.height);
    if ((sideways && (!dots || number)) || below) tell('cut', sig(el), node.data, el, number ? { number: true } : {});
  }

  /* The line that is chosen in a closed list has no box of its own on the page: its letters are measured in the font of the field, against the field without its arrow. The other lines of the list are seen when it opens, and a sign or two are no loss */
  const letters = document.createElement('canvas').getContext('2d');
  for (const el of document.querySelectorAll('select:not([multiple])')) {
    const chosen = el.selectedOptions[0], style = getComputedStyle(el);
    if (!chosen || el.size > 1 || !shown(el) || silent(el) || style.textOverflow !== 'clip' || !/^(pre|nowrap)$/.test(style.whiteSpace) || style.appearance === 'base-select' || parseFloat(style.textIndent) || /^rgba\(.*, 0\)$/.test(style.color)) continue;
    const words = style.textTransform === 'uppercase' ? plain(chosen.label).toUpperCase() : plain(chosen.label), px = (value) => parseFloat(value) || 0;
    letters.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const long = letters.measureText(words).width + px(style.letterSpacing) * words.length, room = el.clientWidth - px(style.paddingLeft) - px(style.paddingRight) - (style.appearance === 'none' ? 0 : 16);
    if (words.length > 3 && room >= 24 && long - room > 2.5 * (long / words.length)) tell('cut', sig(el), words, el);
  }

  /* What a person can press or fill, and what lies over it when it was brought to the middle of the window as well as it can be */
  const PRESS = 'button, a[href], input:not([type=hidden]), select, textarea, summary, [role=button], [role=link], [role=tab], [role=menuitem], [role=checkbox], [role=switch], [onclick]';
  const big = (el) => { const r = el.getBoundingClientRect(); return r.width > 7 && r.height > 7; };
  const pressable = [...document.querySelectorAll(PRESS)].filter((el) => shown(el) && !silent(el) && big(el));
  const dialogs = [...document.querySelectorAll('dialog[open], [aria-modal="true"], [role=dialog], [role=alertdialog]')].filter((d) => shown(d) && big(d));
  const reach = pressable.filter((el) => !el.disabled && (!dialogs.length || dialogs.some((d) => d.contains(el))));
  const kinds = new Map();
  for (const el of reach) { const key = sig(el); if (!kinds.has(key)) kinds.set(key, []); kinds.get(key).push(el); }
  const some = [...kinds.values()].flatMap((all) => (all.length > 3 ? [all[0], all[1], all.at(-1)] : all)).slice(0, 120);
  const hitAt = (x, y) => { let hit = document.elementFromPoint(x, y); while (hit?.shadowRoot) { const inner = hit.shadowRoot.elementFromPoint(x, y); if (!inner || inner === hit) break; hit = inner; } return hit; };
  const belongs = (el, hit) => {
    if (!hit || el.contains(hit) || hit.contains(el)) return true;
    const label = hit.closest('label');
    if (label && (label.control === el || label.contains(el))) return true;
    const other = hit.closest('a[href]');
    if (other && el.closest('a[href]')?.href === other.href) return true;
    for (const at of chain(hit)) {
      const style = getComputedStyle(at), r = at.getBoundingClientRect();
      if (at.contains(el)) return false;
      if (r.width * r.height >= 0.6 * innerWidth * innerHeight && /fixed|absolute/.test(style.position)) return true;
      if (style.position === 'fixed' && /cookie|consent|gdpr|עוגיות/i.test(`${at.className} ${at.id} ${at.textContent.slice(0, 400)}`)) return true;
    }
    return false;
  };
  for (const el of some) {
    el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    const r = el.getClientRects()[0];
    if (!r || r.left < 0 || r.right > innerWidth + 1 || r.top < 0 || r.bottom > innerHeight + 1) continue;
    const y = r.top + r.height / 2, hits = [0.5, 0.2, 0.8].map((part) => hitAt(r.left + r.width * part, y)), over = hits.map((hit) => !belongs(el, hit));
    if (over[0] && (over[1] || over[2])) tell('covered', `${sig(el)} under ${sig(hits[0])}`, el.innerText || el.value || el.getAttribute('aria-label') || el.getAttribute('placeholder') || nameOf(el), el, { by: plain(hits[0].innerText).slice(0, 60) || nameOf(hits[0]) });
  }
  scrollTo({ top: 0, left: 0, behavior: 'instant' });

  /* The name by which whoever does not see the screen is told of a button or a field */
  const byId = (ids) => plain((ids ?? '').split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? '').join(' '));
  const said = (el) => byId(el.getAttribute('aria-labelledby')) || plain(el.getAttribute('aria-label')) || plain(el.getAttribute('title'));
  const named = (el) => said(el) || plain(el.textContent) || plain([...el.querySelectorAll('img, [aria-label], [title]')].map((i) => i.getAttribute('alt') || i.getAttribute('aria-label') || i.getAttribute('title') || '').join(' ')) || (/^(submit|reset)$/.test(el.type) && el.tagName === 'INPUT' ? 'by the browser' : '') || (el.tagName === 'INPUT' ? plain(el.value || el.alt) : '');
  for (const el of pressable) {
    if (!el.matches('button, a[href], summary, [role=button], [role=link], [role=tab], [role=menuitem], input[type=button], input[type=image]') || named(el) || el.tabIndex < 0) continue;
    /* a picture beside a title that leads to the same place */
    if (el.href && pressable.some((other) => other !== el && other.href === el.href && named(other))) continue;
    tell('nameless', `${sig(el)}${el.querySelector('img') ? ` ${(el.querySelector('img').getAttribute('src') ?? '').split(/[/?]/).filter(Boolean).at(-1)?.slice(0, 40)}` : ''}`, '', el, { near: plain(up(el)?.innerText).slice(0, 60) });
  }
  const untied = pressable.filter((el) => el.matches('input, select, textarea') && !/^(submit|reset|button|image)$/.test(el.type) && !el.labels?.length && !said(el) && !plain(el.placeholder));
  if (untied.length) {
    const before = (el) => { let at = el.previousElementSibling; while (at && !plain(at.textContent)) at = at.previousElementSibling; return plain(at?.textContent).slice(0, 30) || el.name || el.id || nameOf(el); };
    tell('untied', sig(untied[0].form ?? up(untied[0]) ?? untied[0]), [...new Set(untied.map(before))].slice(0, 6).join(', '), untied[0], { many: untied.length });
  }

  /* The page wider than the window. A box in it that scrolls by itself is fine, and so is what sticks out where the page does not go */
  if (viewWidth > width * 1.5) tell('wide', 'no phone', '', null, { by: viewWidth - width });
  else if (!fixedWidth && doc.scrollWidth - viewWidth > 8) {
    /* from right to left the window that has grown begins to the left of the page: what counts is the page's own box, and the one side to which it can be moved */
    const page = doc.getBoundingClientRect(), rtl = htmlStyle.direction === 'rtl';
    const out = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (rtl ? page.right - viewWidth - r.left : r.right - page.left - viewWidth); };
    const sticking = [...document.body.querySelectorAll('*')].filter((el) => shown(el) && out(el) > 8 && !chain(up(el)).some((a) => a !== document.body && (cuts(getComputedStyle(a)) || canGo(a))));
    const outer = sticking.filter((el) => !sticking.includes(up(el))).sort((a, b) => out(b) - out(a))[0];
    tell('wide', outer ? sig(outer) : 'the page', outer ? plain(outer.innerText).slice(0, 60) : '', outer ?? null, { by: doc.scrollWidth - viewWidth });
  }

  /* Colours. Told only where every layer behind is a plain colour that can be known */
  const pen = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }), colours = new Map();
  const rgba = (text) => {
    if (!colours.has(text)) { pen.clearRect(0, 0, 1, 1); pen.fillStyle = '#000'; pen.fillStyle = text; pen.fillRect(0, 0, 1, 1); const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data; colours.set(text, [r, g, b, a / 255]); }
    return colours.get(text);
  };
  const over = (top, under, alpha = top[3]) => [0, 1, 2].map((i) => top[i] * alpha + under[i] * (1 - alpha)).concat(1);
  const light = ([r, g, b]) => { const [x, y, z] = [r, g, b].map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * x + 0.7152 * y + 0.0722 * z; };
  const ratio = (a, b) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  /* the colour behind, of a list of layers from the nearest down; null where it cannot be known */
  const behind = (layers) => {
    const stack = [];
    for (const el of layers) {
      const s = getComputedStyle(el);
      if (/^(IMG|VIDEO|CANVAS|PICTURE|IFRAME|OBJECT|EMBED)$/.test(el.tagName) || el.closest('svg') || s.backgroundImage !== 'none' || s.filter !== 'none' || s.mixBlendMode !== 'normal' || (s.backdropFilter ?? 'none') !== 'none') return null;
      for (const pseudo of ['::before', '::after']) { const p = getComputedStyle(el, pseudo); if (!['none', 'normal'].includes(p.content) && /absolute|fixed/.test(p.position) && (p.backgroundImage !== 'none' || rgba(p.backgroundColor)[3] > 0)) return null; }
      const colour = rgba(s.backgroundColor);
      if (colour[3] > 0) stack.push(Number(s.opacity) < 1 ? null : colour);
      if (stack.at(-1) === null) return null;
      if (colour[3] >= 0.99) break;
    }
    return stack.reduceRight((under, top) => over(top, under), [255, 255, 255, 1]);
  };
  const free = Object.assign(document.createElement('style'), { textContent: '*{pointer-events:auto!important}' });
  const pairs = new Set();
  for (const { node, el } of texts) {
    const style = getComputedStyle(el), size = parseFloat(style.fontSize);
    if (!/[\p{L}\d]/u.test(node.data) || size >= 32 || silent(el) || style.textShadow !== 'none' || style.webkitBackgroundClip === 'text' || style.backgroundClip === 'text') continue;
    if (el.closest('[disabled], [aria-disabled="true"], fieldset[disabled]') || el.closest('label')?.control?.disabled) continue;
    const ink = rgba(style.webkitTextFillColor || style.color), opacity = chain(el).reduce((n, a) => n * Number(getComputedStyle(a).opacity), 1);
    const key = `${ink} ${opacity} ${sig(el)}`;
    if (ink[3] * opacity < 0.05 || pairs.has(key)) continue;
    pairs.add(key);
    const first = behind(chain(el));
    if (!first || ratio(over(ink, first, ink[3] * opacity), first) >= 3) continue;
    /* it looks faint: now by what really lies there, a brother that lies behind too */
    el.scrollIntoView({ block: 'center', behavior: 'instant' });
    range.selectNodeContents(node);
    const r = [...range.getClientRects()].find((x) => x.width > 2);
    if (!r) continue;
    document.head.append(free);
    const layers = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    free.remove();
    const own = layers.findIndex((l) => l === el || el.contains(l));
    if (own < 0 || layers.slice(0, own).some((l) => !el.contains(l))) continue;
    const real = behind(layers.slice(own));
    if (!real) continue;
    const seen = over(ink, real, ink[3] * opacity), found = ratio(seen, real);
    if (found < 3) tell('faint', `${seen.slice(0, 3).map(Math.round)} on ${real.slice(0, 3).map(Math.round)}`, node.data, el, { ratio: Math.round(found * 10) / 10 });
  }
  scrollTo({ top: 0, left: 0, behavior: 'instant' });

  /* Nothing at all */
  const something = plain(document.body?.innerText) || [...document.querySelectorAll('img, canvas, svg, video, iframe, input, button, select, textarea, object, embed')].some((el) => shown(el) && big(el)) || [...document.querySelectorAll('*')].some((el) => el.shadowRoot);
  if (!something) tell('blank', 'nothing on the page', '', null);

  /* The form of the screen: tags and kinds of fields, brothers alike once */
  const formOf = (el, deep) => {
    if (deep > 14 || el.matches('script, style, template, noscript, link, meta, br') || !shown(el)) return '';
    const own = el.tagName.toLowerCase() + (el.getAttribute('role') ? `[${el.getAttribute('role')}]` : '') + (el.tagName === 'INPUT' ? `:${el.type}` : '');
    if (el.tagName === 'svg' || el.tagName === 'SELECT') return own;
    return `${own}(${[...new Set([...el.children].map((c) => formOf(c, deep + 1)).filter(Boolean))].join()})`;
  };
  const numberOf = (text) => { let hash = 2166136261; for (const letter of text) hash = Math.imul(hash ^ letter.codePointAt(0), 16777619) >>> 0; return hash.toString(36); };
  const shape = numberOf(document.body ? formOf(document.body, 0) : '');
  /* and all that is written on it, as one number: once as it stands, and once without its own address, which "not found" often says */
  const written = document.body?.innerText ?? '', known = (text) => numberOf(plain(text).replace(/\d+/g, 'N'));
  const own = [location.href, location.pathname + location.search + location.hash, location.pathname, location.hash, location.hash.slice(1)].flatMap((a) => { try { return [a, decodeURI(a)]; } catch { return [a]; } }).filter((a) => a.length >= 3 && a.includes('/'));
  const bare = known([...new Set(own)].sort((a, b) => b.length - a.length).reduce((text, a) => text.split(a).join(' '), written));
  const asks = [...document.querySelectorAll('input[type=password], input[type=email], input[type=tel], input[autocomplete~=username], input[autocomplete~="one-time-code"]')].some(shown);

  const heading = [...document.querySelectorAll('h1, h2, [role=heading]')].find(shown);
  const links = [...document.querySelectorAll('a[href], area[href]')].slice(0, 1500).map((a) => {
    const raw = a.getAttribute('href').trim(), name = /^#[^/]/.test(raw) ? decodeURIComponent(raw.slice(1)) : null;
    return { href: a.href, words: plain(a.innerText || a.getAttribute('aria-label') || a.title).slice(0, 60), ...(a.hasAttribute('download') ? { file: true } : {}), ...(raw === '#' || raw === '' || /^javascript:/i.test(raw) ? { no: true } : {}), ...(name && (document.getElementById(name) || document.getElementsByName(name).length) ? { part: true } : {}), path: pathOf(a) };
  }).filter((l) => /^https?:/.test(l.href));
  /* what says by its markup that something opens when it is pressed */
  const opens = pressable.filter((el) => !el.disabled && !(el.type === 'submit' && el.form) && !el.matches('a[href]:not([href^="#"]), input, select') && el.matches('[aria-expanded="false"], [aria-haspopup]:not([aria-haspopup="false"]), [role=tab]:not([aria-selected="true"]), details:not([open]) > summary, [popovertarget], [data-bs-toggle], [data-toggle]'))
    .slice(0, 12).map((el) => ({ path: pathOf(el), words: named(el).slice(0, 60), of: sig(el) }));
  /* what reads on after this uses the same tools */
  Object.defineProperty(window, Symbol.for('quick'), { value: { shown, plain, sig, pathOf, boxOf, chain, texts }, configurable: true, enumerable: false });
  return { title: plain(heading?.innerText || document.title).slice(0, 80), language: doc.lang, direction: getComputedStyle(doc).direction, shape, said: known(written), bare, ...(asks ? { asks } : {}), links, opens, odd };
}

/** Puts a ring around one place, for the picture, and returns where it is in the window. A page that is too wide is shown whole; any other as wide as the window. */
export function showPlace({ path, box, whole }) {
  const put = (tag, more) => { const el = Object.assign(document.createElement(tag), more); el.setAttribute('data-quick-ring', ''); document.documentElement.append(el); return el; };
  if (!whole) put('style', { textContent: 'html,body{overflow-x:clip!important}' });
  let el = null;
  try { el = path ? document.querySelector(path) : null; } catch { /* it is gone */ }
  el?.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
  const r = el?.getBoundingClientRect();
  if (!r && !box) return null;
  const [x, y, w, h] = (r ? [r.left, r.top, r.width, r.height] : [box[0] - scrollX, box[1] - scrollY, box[2], box[3]]).map(Math.round), ring = put('div');
  /* on a page that is shown whole the window may still change its size: there the ring belongs to the page, and not to the window */
  const place = (left, top) => { ring.style.cssText = `all:initial;position:${whole ? 'absolute' : 'fixed'};z-index:2147483647;pointer-events:none;left:${left}px;top:${top}px;width:${w + 4}px;height:${h + 4}px;border:3px solid #e5006d;border-radius:6px;box-shadow:0 0 0 2px #fff`; };
  place(x - 5, y - 5);
  /* where it came to, and not where it was sent: on a phone the two may differ */
  const at = ring.getBoundingClientRect();
  place(x - 5 - (at.left - (x - 5)), y - 5 - (at.top - (y - 5)));
  /* a phone that has drawn the page smaller, to show it whole, looks at a part of it: the picture begins where that part does, and so it is brought to the left end of the page */
  const { clientWidth, scrollWidth } = document.documentElement;
  if (whole && innerWidth > clientWidth + 8) {
    const end = put('i'), left = getComputedStyle(document.documentElement).direction === 'rtl' ? clientWidth - scrollWidth : 0;
    end.style.cssText = `all:initial;position:absolute;width:1px;height:1px;left:${left}px;top:${Math.max(0, scrollY + y)}px`;
    end.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
  }
  return [x, y, w, h];
}
