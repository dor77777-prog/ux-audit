// What runs inside the browser and inside the browser tool. Each function is sent there as text, so it uses nothing from outside itself but
// what it is given. `setup` and `act` run in the tool's own process (no `process`, no `require`); the others run in the page.

/** In every document: a field that asks for a file, and a link to another program, are told and not opened. */
export function inEveryDocument() {
  const tell = (what) => { try { window.__uxTell(what); } catch { /* the page is going */ } };
  const ask = (input) => { window.__uxFile = input; tell('file'); };
  addEventListener('click', (event) => {
    const at = event.composedPath()[0];
    if (at instanceof HTMLInputElement && at.type === 'file') { event.preventDefault(); ask(at); return; }
    const link = event.composedPath().find((n) => n instanceof HTMLAnchorElement);
    if (link && /^(mailto|tel|sms|whatsapp):/i.test(link.getAttribute('href') ?? '')) { event.preventDefault(); tell(`program ${link.protocol}`); }
  }, true);
  /* a field that is made by the page and never put in it */
  const click = HTMLInputElement.prototype.click;
  HTMLInputElement.prototype.click = function () { return this.type === 'file' && !this.isConnected ? ask(this) : click.call(this); };
  window.print = () => tell('print');
  const picker = HTMLInputElement.prototype.showPicker;
  if (picker) HTMLInputElement.prototype.showPicker = function () { return this.type === 'file' ? ask(this) : picker.call(this); };
  /* the system's own windows of files cannot be played: to the page they were closed again */
  for (const name of ['showOpenFilePicker', 'showSaveFilePicker', 'showDirectoryPicker']) {
    if (window[name]) window[name] = () => { tell('picker'); return Promise.reject(new DOMException('The user aborted a request.', 'AbortError')); };
  }
}

/** Once for a browser: what may be reached, and everything the page says behind the scenes. */
export async function setup(page, { origins, script }) {
  const context = page.context();
  const ux = { said: [], held: [], told: [], secrets: [], pending: new Map(), seen: new Map() };
  context.__ux = ux;
  const inside = (url) => { const m = /^(https?|wss?):\/\/[^/?#]+/i.exec(url); return !m || origins.includes(m[0].toLowerCase().replace(/^ws/, 'http')); };
  const say = (text) => { if (ux.said.length < 200) ux.said.push(String(text).slice(0, 400)); };
  const key = (request) => `${request.method()} ${request.url().split('?')[0]}`;

  await context.exposeBinding('__uxTell', (_, what) => ux.told.push(what));
  await context.addInitScript(`(${script})()`);
  await context.route((url) => !inside(url.href), (route) => {
    const request = route.request();
    const navigation = request.isNavigationRequest();
    let inner = false;
    try { inner = !!request.frame().parentFrame(); } catch { /* the first page of a new tab has no frame yet */ }
    ux.held.push({ url: request.url(), navigation: navigation && !inner, frame: navigation && inner });
    return route.abort(navigation ? 'aborted' : 'blockedbyclient');
  });

  context.on('request', (request) => {
    const now = Date.now();
    const times = (ux.seen.get(key(request)) ?? []).filter((t) => now - t < 15000);
    times.push(now);
    ux.seen.set(key(request), times);
    ux.pending.set(request, now);
  });
  const ended = (request, failed) => {
    const from = ux.pending.get(request);
    ux.pending.delete(request);
    if (!inside(request.url())) return;
    if (failed && !/ERR_ABORTED/.test(request.failure()?.errorText ?? '')) say(`failed: ${key(request)} ${request.failure()?.errorText ?? ''}`);
    if (from && Date.now() - from > 2000) say(`slow ${((Date.now() - from) / 1000).toFixed(1)}s: ${key(request)}`);
  };
  context.on('requestfinished', (request) => ended(request, false));
  context.on('requestfailed', (request) => ended(request, true));
  context.on('response', (response) => { if (response.status() >= 400 && inside(response.url())) say(`${response.status()} ${key(response.request())}`); });
  context.on('console', (message) => { if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) say(`console: ${message.text()}`); });
  context.on('weberror', (error) => say(`page error: ${error.error().message}`));
  context.on('page', (tab) => tab.on('download', (d) => ux.told.push(`download ${d.suggestedFilename()}`)));
  page.on('download', (d) => ux.told.push(`download ${d.suggestedFilename()}`));
  return true;
}

/** The words that are seen now in one document, each letter with its box, or null where the eye does not see it. Open shadow trees too. */
export function readWords() {
  const view = { width: innerWidth, height: innerHeight };
  const shown = (el) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true });
  const up = (el) => el.parentElement ?? el.getRootNode().host ?? null;
  const holds = (a, b) => { for (let at = b; at; at = at.parentNode ?? at.host) if (at === a) return true; return false; };
  const hitAt = (x, y) => {
    let hit = document.elementFromPoint(x, y);
    while (hit?.shadowRoot) {
      const inner = hit.shadowRoot.elementFromPoint(x, y);
      if (!inner || inner === hit) break;
      hit = inner;
    }
    return hit;
  };
  /* the part of the window in which this element can show: the window, and every box around it that cuts what goes past it */
  const clipOf = (el) => {
    let box = { left: 0, top: 0, right: view.width, bottom: view.height };
    for (let at = el; at && at !== document.documentElement; at = up(at)) {
      const style = getComputedStyle(at);
      if (at !== document.body && `${style.overflowX} ${style.overflowY}` !== 'visible visible') {
        const r = at.getBoundingClientRect();
        box = { left: Math.max(box.left, r.left), top: Math.max(box.top, r.top), right: Math.min(box.right, r.right), bottom: Math.min(box.bottom, r.bottom) };
      }
      if (style.position === 'fixed') break;
    }
    return box;
  };
  const paints = (el) => {
    const style = getComputedStyle(el);
    const alpha = style.backgroundColor.match(/^rgba\([^)]*,\s*([\d.]+)\)$|\/\s*([\d.]+)\)$/);
    const solid = style.backgroundColor !== 'transparent' && (alpha ? Number(alpha[1] ?? alpha[2]) : 1) >= 0.85;
    return Number(style.opacity) >= 0.85 && (solid || style.backgroundImage !== 'none' || (style.backdropFilter ?? 'none') !== 'none' || el.matches('img, video, canvas'));
  };
  const covered = (el, x, y) => {
    const hit = hitAt(x, y);
    if (!hit || holds(el, hit) || holds(hit, el)) return false;
    for (let at = hit; at && !holds(at, el); at = up(at)) if (paints(at)) return true;
    return false;
  };
  const boxOf = (el, clip, r) => {
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const inside = r.width > 0.5 && r.height > 1 && x > clip.left && x < clip.right && y > clip.top && y < clip.bottom;
    return inside && !covered(el, x, y) ? [r.left, r.top, r.width, r.height] : null;
  };

  const roots = [document.body ?? document.documentElement];
  for (let i = 0; i < roots.length; i += 1) for (const el of roots[i].querySelectorAll('*')) if (el.shadowRoot) roots.push(el.shadowRoot);

  /* words of one thing that is pressed, or of one paragraph, are read together, also when a part of them is bold or stands in a box of its own */
  const PRESS = 'a[href], button, label, summary, [role=button], [role=link], [role=tab], [role=menuitem], [role=option]';
  const groupOf = (el) => {
    const press = el.closest(PRESS);
    if (press) return press;
    let at = el;
    while (at.parentElement && getComputedStyle(at).display.startsWith('inline')) at = at.parentElement;
    return at;
  };
  const groups = new Map();
  const range = document.createRange();
  let letters = 0;
  for (const root of roots) {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      const el = node.parentElement;
      if (!el || !node.textContent.trim() || el.closest('script, style, noscript, option, select, textarea') || !shown(el)) continue;
      const color = getComputedStyle(el).color;
      if (/^rgba\([^)]*,\s*0\)$/.test(color) && getComputedStyle(el).backgroundClip !== 'text') continue;
      const clip = clipOf(el);
      range.selectNodeContents(node);
      const whole = range.getBoundingClientRect();
      if (whole.right <= clip.left || whole.left >= clip.right || whole.bottom <= clip.top || whole.top >= clip.bottom) continue;
      if ((letters += node.length) > 20000) break;
      const key = groupOf(el);
      const group = groups.get(key) ?? { text: '', boxes: [], last: null };
      groups.set(key, group);
      for (let i = 0; i < node.length; i += 1) {
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const r = range.getClientRects()[0] ?? range.getBoundingClientRect();
        /* two pieces that stand apart on the screen are two words, whatever the page wrote between them */
        if (i === 0 && group.last && (Math.abs(group.last.top - r.top) > r.height / 2 || Math.max(r.left - group.last.right, group.last.left - r.right) > 2)) {
          group.text += ' ';
          group.boxes.push(null);
        }
        group.text += node.data[i];
        group.boxes.push(boxOf(el, clip, r));
        if (r.width > 0) group.last = r;
      }
    }
  }
  const out = [...groups.values()].map(({ text, boxes }) => ({ text, boxes }));
  for (const root of roots) {
    for (const field of root.querySelectorAll('input, textarea, select')) {
      if (!shown(field) || /^(hidden|checkbox|radio|date|time|datetime-local|month|week|file|range|color|image)$/.test(field.type)) continue;
      const text = field.tagName === 'SELECT' ? field.selectedOptions[0]?.text ?? '' : field.type === 'password' ? (field.value ? '' : field.placeholder) : field.value || field.placeholder || '';
      if (!text.trim()) continue;
      const box = boxOf(field, clipOf(up(field) ?? field), field.getBoundingClientRect());
      out.push({ text, boxes: Array.from({ length: text.length }, () => box) });
    }
  }
  return out;
}

/** Where the cursor is in this document: whether something can be written there, and the choices of a list that is open. */
export function readFocus() {
  let at = document.activeElement;
  while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement;
  if (!at || !document.hasFocus()) return {};
  if (at.tagName === 'SELECT') return { choices: [...at.options].filter((o) => !o.disabled).map((o) => o.text.trim()) };
  if (at.type === 'file') return {};
  const editable = at.isContentEditable || (at.matches('input, textarea') && !at.readOnly && !at.disabled && !/^(button|submit|reset|checkbox|radio|file|image|range|color|hidden)$/.test(at.type));
  return { editable, date: /^(date|time|datetime-local|month|week)$/.test(at.type) };
}

/** Marks whatever shows a secret, so that the picture covers it. */
export function markSecrets({ secrets, focused }) {
  const roots = [document];
  for (let i = 0; i < roots.length; i += 1) for (const el of roots[i].querySelectorAll('*')) if (el.shadowRoot) roots.push(el.shadowRoot);
  if (focused) {
    let at = document.activeElement;
    while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement;
    at?.setAttribute('data-ux-secret', '');
  }
  if (!secrets.length) return;
  const has = (text) => secrets.some((s) => String(text).includes(s));
  for (const root of roots) {
    for (const el of root.querySelectorAll('*')) {
      const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join('');
      if (has(own) || (typeof el.value === 'string' && has(el.value))) el.setAttribute('data-ux-secret', '');
    }
  }
}

/**
 * One act of a person, in one run of the browser tool: what is done, the wait until the page rests (at most six seconds; what the page asks
 * again and again by itself is not waited for) and the picture. It returns also what the page said meanwhile.
 */
export async function act(page, order, fns) {
  const context = page.context();
  const ux = context.__ux;
  let tab = context.pages().at(-1);
  const tabsBefore = context.pages().length;
  const result = {};
  const quiet = (promise, other) => promise.catch(() => other);
  const each = async (fn, arg) => Promise.all(tab.frames().map((frame) => quiet(frame.evaluate(fn, arg), undefined).then((value) => ({ frame, value }))));

  if (order.kind === 'words') {
    const groups = [];
    const size = tab.viewportSize();
    const read = async (frame, at) => {
      let found = await quiet(frame.evaluate(fns.readWords), null);
      if (found === null) { await tab.waitForTimeout(200); found = await quiet(frame.evaluate(fns.readWords), []); }
      const parent = frame.parentFrame();
      if (parent) {
        /* what of a frame is seen: inside the window, and nothing of the page around it lies over */
        const element = await quiet(frame.frameElement(), null);
        const box = element && await quiet(element.boundingBox(), null);
        if (!box) return;
        const inset = await element.evaluate((el) => ({ x: el.clientLeft, y: el.clientTop }));
        at = { x: box.x + inset.x, y: box.y + inset.y };
        const outer = parent === tab.mainFrame() ? { x: 0, y: 0 } : await quiet((await parent.frameElement()).boundingBox(), { x: 0, y: 0 });
        const points = found.flatMap((g) => g.boxes.map((b) => b && [b[0] + at.x - outer.x + b[2] / 2, b[1] + at.y - outer.y + b[3] / 2]));
        const seen = await element.evaluate((el, list) => list.map((p) => !!p && el.getRootNode().elementFromPoint(p[0], p[1]) === el), points);
        let i = 0;
        found = found.map((g) => ({ text: g.text, boxes: g.boxes.map((b) => (seen[i++] ? b : null)) }));
      }
      for (const g of found) groups.push({ text: g.text, boxes: g.boxes.map((b) => (b && b[0] + at.x < size.width && b[1] + at.y < size.height ? [b[0] + at.x, b[1] + at.y, b[2], b[3]] : null)) });
    };
    for (const frame of tab.frames().slice(0, 30)) await read(frame, { x: 0, y: 0 });
    return { groups };
  }

  const sized = async () => {
    const { width, height } = tab.viewportSize();
    if (width !== order.viewport.width || height !== order.viewport.height) await tab.setViewportSize(order.viewport);
  };
  await sized();
  const started = Date.now();
  let slow = null;
  if (order.kind === 'tap' || order.kind === 'click') {
    const once = () => (order.kind === 'tap' ? tab.touchscreen.tap(order.x, order.y) : tab.mouse.click(order.x, order.y));
    /* the second press of an impatient person comes before the answer. A server on this computer answers at once, so the answer is held for as long as a phone waits for it; the request itself goes out */
    if (order.twice && await quiet(tab.evaluate(() => navigator.onLine), true)) {
      slow = await quiet(context.newCDPSession(tab), null);
      if (slow) await quiet(slow.send('Network.emulateNetworkConditions', { offline: false, latency: 500, downloadThroughput: -1, uploadThroughput: -1 }));
    }
    await once();
    if (order.twice) { await tab.waitForTimeout(150); await quiet(once()); }
  }
  else if (order.kind === 'key') {
    for (let i = 0; i < (order.times ?? 1); i += 1) await tab.keyboard.press(order.key);
  }
  else if (order.kind === 'type' || order.kind === 'secret') {
    const open = (await each(fns.readFocus)).some((f) => f.value?.editable || f.value?.date);
    if (!open) result.noField = true;
    else if (order.over) await tab.keyboard.press('ControlOrMeta+a');
    if (open && order.kind === 'secret') {
      ux.secrets.push(order.text);
      await each(fns.markSecrets, { secrets: [], focused: true });
      await tab.keyboard.type(order.text);
    } else if (open) await tab.keyboard.type(order.text, { delay: 10 });
  } else if (order.kind === 'scroll') {
    const { width, height } = tab.viewportSize();
    await tab.mouse.move(width / 2, height / 2);
    await tab.mouse.wheel(0, (order.way === 'up' ? -1 : 1) * height * 0.8);
    await tab.waitForTimeout(300);
  } else if (order.kind === 'back') {
    const went = await quiet(tab.goBack({ timeout: 6000, waitUntil: 'commit' }), null);
    if (tab.url() === 'about:blank') await quiet(tab.goForward({ timeout: 6000 }), null);
    if (!went && context.pages().length > 1) { await tab.close(); tab = context.pages().at(-1); }
  } else if (order.kind === 'reload') await quiet(tab.reload({ timeout: 8000, waitUntil: 'commit' }), null);
  else if (order.kind === 'wait') await tab.waitForTimeout(order.seconds * 1000);
  else if (order.kind === 'net') await context.setOffline(order.way === 'off');
  else if (order.kind === 'choose') {
    result.chosen = false;
    for (const frame of tab.frames()) {
      if (order.file) {
        const handle = await quiet(frame.evaluateHandle(() => window.__uxFile ?? null), null);
        const field = handle?.asElement();
        if (!field) continue;
        await field.setInputFiles(order.file);
        await quiet(frame.evaluate(() => { window.__uxFile = null; }));
        result.chosen = true;
      } else {
        const handle = await quiet(frame.evaluateHandle(() => {
          let at = document.activeElement;
          while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement;
          return at?.tagName === 'SELECT' && document.hasFocus() ? at : null;
        }), null);
        const list = handle?.asElement();
        if (!list) continue;
        const value = await list.evaluate((el, label) => [...el.options].find((o) => o.text.trim() === label && !o.disabled)?.value ?? null, order.text);
        if (value === null) continue;
        await list.selectOption(value);
        result.chosen = true;
      }
      break;
    }
  }

  /* the wait until the page rests */
  const own = (request) => (ux.seen.get(`${request.method()} ${request.url().split('?')[0]}`)?.length ?? 0) < 3;
  const asking = () => [...ux.pending].some(([request, from]) => from >= started && own(request));
  if (order.kind !== 'look') {
    let shape = '';
    let since = Date.now();
    for (;;) {
      await tab.waitForTimeout(150).catch(() => undefined);
      tab = context.pages().at(-1);
      const now = await quiet(tab.evaluate(() => `${document.readyState} ${document.body?.innerText.length} ${document.body?.getElementsByTagName('*').length} ${!!document.querySelector('[aria-busy="true"]')} ${document.getAnimations().some((a) => a.playState === 'running' && a.effect?.getComputedTiming().endTime !== Infinity)}`), String(Date.now()));
      if (now !== shape) { shape = now; since = Date.now(); }
      if (!asking() && Date.now() - since >= 450 && !now.startsWith('loading')) break;
      if (Date.now() - started >= 6000) { result.loading = true; break; }
    }
  }

  if (slow) await quiet(slow.detach());

  /* a tab that was opened to the outside holds nothing: it goes */
  for (const extra of context.pages().slice(1)) if (['', 'about:blank'].includes(extra.url()) || extra.url().startsWith('chrome-error:')) await quiet(extra.close());
  tab = context.pages().at(-1);
  if (context.pages().length > tabsBefore) result.newTab = true;
  result.tabs = context.pages().length;
  result.tabChanged = result.tabs !== tabsBefore;
  await quiet(tab.bringToFront());
  await quiet(sized());
  if (tab.url().startsWith('chrome-error:')) {
    result.browserError = true;
    if (ux.held.length) { await quiet(tab.goBack({ timeout: 4000 })); result.wentBack = true; }
  }

  const focus = (await each(fns.readFocus)).map((f) => f.value).find((v) => v?.choices);
  if (focus && ['tap', 'click', 'key'].includes(order.kind)) result.choices = focus.choices;

  await each(fns.markSecrets, { secrets: ux.secrets });
  /* a page that sticks out sideways, right to left, is drawn white by a browser with no window: the picture is cut at the window, as the eye is */
  const png = await tab.screenshot({ scale: 'device', type: 'png', timeout: 8000, style: 'html,body{overflow-x:clip!important}', mask: tab.frames().map((f) => f.locator('[data-ux-secret]')) });
  result.png = png.toString('base64');
  const clean = (text) => ux.secrets.reduce((out, s) => out.split(s).join('[hidden]').split(encodeURIComponent(s)).join('[hidden]'), text);
  result.said = ux.said.splice(0).map(clean);
  if (Date.now() - started > 2000 && order.kind !== 'wait' && !order.twice) result.said.push(`the page took ${((Date.now() - started) / 1000).toFixed(1)}s to rest`);
  result.held = ux.held.splice(0).map((h) => ({ ...h, url: clean(h.url) }));
  result.told = ux.told.splice(0);
  return result;
}
