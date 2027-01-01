// What `meet` asks of a page. Each function is sent into it as text and uses nothing from outside itself. `controlsHere` ran before, and left the elements of its controls in the page.

/** Of every control of `controlsHere`: what stands in it, which button sends it, whether it is of the shell of the product, and where it leads. */
export function standsHere({ kinds, words }) {
  const els = window.__uxControls ?? [], tidy = (t) => String(t ?? '').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim();
  const SAVES = /save|update|\b(add|send|post|set|apply|submit|confirm|ok|create|change|assign|comment|reply|note|submit)\b|תגובה|להגיב|שמיר|לשמור|עדכ|לעדכן|הוספ|להוסיף|שליח|לשלוח|אישור|לאשר|החל|יצירה|ליצור|שיוך|לשייך/i, NO = /^(no|cancel|close|back|dismiss|not now|keep( it)?|×|✕|x|ביטול|לא|חזרה|סגירה|להשאיר|סגור)$/i;
  /* a bar over the whole page is of the product, one inside the record may hold its name */
  const barOf = (el) => { const nav = el.closest('nav, [role=navigation], [role=search]'); if (nav) return nav; const b = el.closest('header, footer, [role=banner], [role=contentinfo]'); return b && !b.closest('main, [role=main], article, section, dialog, [role=dialog]') && (b.localName === 'footer' || b.querySelector('nav, [role=navigation]') || b.querySelectorAll('a[href]').length > 2) ? b : null; };
  const presses = els.map((el, i) => ({ el, i })).filter(({ i }) => ['send', 'act'].includes(kinds[i]) && !NO.test(words[i]));
  /* a button that sleeps while its form is empty is the one that the form is there for, and one that ends the record is not, where there is another */
  const ENDS = /\b(close|cancel|delete|finish|lock|reject|reopen)\b|סגיר|לסגור|מחיק|ביטול|לבטל|סיום|לסיים/i, sleeps = (b) => b.el.disabled || b.el.getAttribute('aria-disabled') === 'true';
  const pick = (list, written) => list.find((b) => SAVES.test(words[b.i])) ?? (list.length === 1 && written ? list[0] : undefined);
  const senderOf = (el, i) => {
    const form = el.form ?? el.closest('form'), written = kinds[i] === 'field';
    if (form) {
      const within = presses.filter((b) => b.el.form === form || form.contains(b.el)), sends = within.filter((b) => kinds[b.i] === 'send');
      return (sends.length === 1 ? sends[0] : (sends.filter(sleeps).length === 1 ? sends.find(sleeps) : pick(sends.filter((b) => !ENDS.test(words[b.i])), true) ?? pick(sends, true)) ?? sends[0] ?? pick(within, written))?.i;
    }
    for (let up = el.parentElement, n = 0; up && up !== document.body && n < 7; up = up.parentElement, n += 1) { const within = presses.filter((b) => up.contains(b.el)); if (within.length) return pick(within, written)?.i; }
    return undefined;
  };
  /* buttons in one row: `group`. Where the row stands over a text of its form, or calls itself a bar of tools, it only writes into it */
  const rows = new Map(), acts = els.filter((_, i) => kinds[i] === 'act');
  const groupOf = (el) => {
    const y = (b) => { const r = b.getBoundingClientRect(); return r.y + r.height / 2; };
    let row = el.closest('[role=toolbar]');
    for (let up = el.parentElement, n = 0; !row && up && up !== document.body && n < 3; up = up.parentElement, n += 1) { const near = acts.filter((b) => up.contains(b)); if (near.length > 2) { if (near.every((b) => Math.abs(y(b) - y(el)) < 9)) row = up; break; } }
    if (!row) return {};
    if (!rows.has(row)) rows.set(row, rows.size + 1);
    return { group: rows.get(row), ...(row.closest('[role=toolbar]') || [...(row.closest('form')?.querySelectorAll('textarea, [contenteditable]') ?? [])].some((x) => !row.contains(x)) ? { writes: true } : {}) };
  };
  const more = els.map((el, i) => {
    const bar = barOf(el), out = kinds[i] === 'act' ? groupOf(el) : {}, form = el.form ?? el.closest('form');
    if (bar || form?.getAttribute('method')?.toLowerCase() === 'get' || form?.getAttribute('role') === 'search') out.shell = true;
    /* a window over the page, also one that says so by its class alone; asked of what stands around it, because a button that opens one is called by the same word */
    if (el.parentElement?.closest('dialog, [role=dialog], [role=alertdialog], [aria-modal=true], [class*=modal i], [class*=dialog i], [class*=popup i], [class*=drawer i]')) out.over = true;
    if (['link', 'view'].includes(kinds[i]) && el.href) {
      out.to = el.href;
      const method = el.getAttribute('data-method') ?? el.getAttribute('data-turbo-method');
      if ((method && !/^get$/i.test(method)) || el.hasAttribute('data-confirm') || el.hasAttribute('data-turbo-confirm') || /[/=](delete|remove|close|cancel|approve|reject|archive|finish|toggle)([/?&#]|$)/i.test(el.href)) out.deed = true;
    }
    if (['field', 'choice', 'tick'].includes(kinds[i]) && (el.matches('input, select, textarea') || el.isContentEditable)) {
      const secret = el.type === 'password' || el.hasAttribute('data-ux-secret') || /one-time-code|cc-/.test(el.autocomplete ?? '') || /password|passcode|card.?number|cvv|סיסמ/i.test(`${el.name} ${words[i]}`), at = (name) => el.getAttribute(name);
      out.field = {
        tag: el.localName, type: secret ? 'password' : el.type ?? 'text', name: el.name || el.id || '', value: secret ? '' : ['checkbox', 'radio'].includes(el.type) ? (el.checked ? 'yes' : 'no') : tidy(el.value ?? el.innerText), rtl: getComputedStyle(el).direction === 'rtl',
        ...(at('min') ? { min: at('min') } : {}), ...(at('max') ? { max: at('max') } : {}), ...(at('maxlength') ? { maxlength: at('maxlength') } : {}), ...(el.step && el.step !== 'any' ? { step: el.step } : {}),
        ...(el.localName === 'select' ? { options: [...el.options].slice(0, 60).map((o) => ({ value: o.value, text: tidy(o.text).slice(0, 60), off: o.disabled })) } : {}),
      };
      if (el.required || el.getAttribute('aria-required') === 'true') out.field.required = true;
      if (el.readOnly) out.off = true;
      const by = senderOf(el, i);
      if (by !== undefined) out.sentBy = by;
    }
    return out;
  });
  return { more, type: document.contentType, dressed: document.styleSheets.length > 0 || !!document.querySelector('[style], script[src]') };
}

/** Every line of words that is seen. `calls`: it is said to whoever is there; `bar`: it is of the shell of the product; `button`: it is written on something that is pressed. */
export function wordsHere() {
  const roots = [document.body ?? document.documentElement], out = [], blocks = new Map(), bars = new Map();
  for (let i = 0; i < roots.length; i += 1) for (const el of roots[i].querySelectorAll('*')) if (el.shadowRoot) roots.push(el.shadowRoot);
  const isBar = (el) => {
    const b = el.closest('nav, [role=navigation], [role=search], header, footer, [role=banner], [role=contentinfo]');
    if (!b) return false;
    if (!bars.has(b)) bars.set(b, b.matches('nav, [role=navigation], [role=search]') || (!b.closest('main, [role=main], article, section, dialog, [role=dialog]') && (b.localName === 'footer' || !!b.querySelector('nav, [role=navigation]') || b.querySelectorAll('a[href]').length > 2)));
    return bars.get(b);
  };
  const CALLS = '[role=alert], [role=status], [aria-live]:not([aria-live=off]), [class*=error i], [class*=alert i], [class*=toast i], [class*=flash i], [class*=notice i], [class*=warning i], [class*=snack i], [class*=message i]:not([class*=messages i])';
  for (const root of roots) {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walk.nextNode(); node && out.length < 3000; node = walk.nextNode()) {
      const el = node.parentElement;
      if (!el || !node.data.trim() || el.closest('script, style, noscript, option, select, textarea') || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
      const button = el.closest('button, [role=button], summary, a');
      let block = button ?? el;
      while (!button && block.parentElement && getComputedStyle(block).display.startsWith('inline')) block = block.parentElement;
      const line = blocks.get(block);
      if (line) { line.text += `${line.last === el ? '' : ' '}${node.data}`; line.last = el; continue; }
      const made = { text: node.data, last: el, ...(el.closest(CALLS) ? { calls: true } : {}), ...(isBar(el) ? { bar: true } : {}), ...(button && !button.matches('a[href]') ? { button: true } : {}) };
      blocks.set(block, made);
      out.push(made);
    }
  }
  return out.map(({ last, ...line }) => ({ ...line, text: line.text.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim().slice(0, 300) })).filter((line) => line.text);
}

/** The row of one record in a list: by the address that leads into it, else by its number or its name. What can be pressed in it is kept in the page (`__uxRow`). */
export function rowHere({ to, id, title }) {
  const tidy = (t) => String(t ?? '').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim(), shown = (el) => el.checkVisibility({ visibilityProperty: true }) && el.getBoundingClientRect().height > 0;
  const way = (href) => { try { const u = new URL(href, location.href); return u.origin === location.origin ? `${u.pathname.replace(/(.)\/$/, '$1')}${u.hash.length > 2 ? u.hash.split('?')[0] : ''}` : ''; } catch { return ''; } };
  const ROW = 'tr, li, [role=row], [role=listitem], article', USED = 'a[href], button, input[type=submit], input[type=button], input[type=checkbox], summary, [role=button], [role=checkbox], [role=menuitem]', out = (el) => el.closest('nav, header, footer');
  const rowOf = (el) => { const row = el.closest(ROW); if (row) return row; for (let up = el, n = 0; up.parentElement && up !== document.body && n < 6; up = up.parentElement, n += 1) if ([...up.parentElement.children].filter((x) => x.localName === up.localName && x.className === up.className).length > 1) return up; return null; };
  const link = [...document.querySelectorAll('a[href]')].find((a) => way(a.href) === way(to) && shown(a) && !out(a));
  let row = link ? rowOf(link) ?? link : null;
  if (!row) {
    const rows = [...document.querySelectorAll(ROW)].filter((r) => shown(r) && !out(r) && !r.querySelector(ROW)), holds = (r, text) => tidy(r.innerText).split(/[\s#,:;()|]+/).includes(text), by = (test) => { const got = rows.filter(test); return got.length === 1 ? got[0] : null; };
    row = (id && by((r) => holds(r, id))) || (title && title.length > 3 && by((r) => tidy(r.innerText).includes(title))) || null;
  }
  delete window.__uxRow;
  if (!row) return null;
  const all = [...row.querySelectorAll(USED)].filter(shown), tick = all.find((el) => el.matches('input[type=checkbox], [role=checkbox]')) ?? null, wordsOf = (el) => tidy(el.innerText || el.value || el.getAttribute('aria-label') || el.title).slice(0, 60);
  const acts = all.filter((el) => el !== tick && !(el.localName === 'a' && !/^#?$/.test(el.getAttribute('href'))) && !el.disabled && wordsOf(el));
  window.__uxRow = { acts, tick, follow: link ?? row };
  return { text: tidy(row.innerText).slice(0, 200), tick: !!tick, acts: acts.map((el) => ({ words: wordsOf(el), ...(el.localName === 'summary' || el.hasAttribute('aria-haspopup') || el.hasAttribute('aria-expanded') ? { opens: true } : {}) })) };
}
