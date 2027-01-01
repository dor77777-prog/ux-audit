// What `roam` sends into the browser and the browser tool, as text: each function stands alone and uses only what it is given.

/** In the page: what there is to see of it now, and where it leads. */
export function lookPage(phone) {
  const all = [];
  const walk = (root) => { for (const el of root.querySelectorAll('*')) { all.push(el); if (el.shadowRoot) walk(el.shadowRoot); } };
  walk(document);
  const seen = (el) => {
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const box = el.getBoundingClientRect();
    return box.width > 2 && box.height > 2 && box.right > 0 && box.left < Math.max(innerWidth, document.documentElement.scrollWidth) && box.bottom + scrollY > 0;
  };
  const said = (el) => (el.innerText ?? el.textContent ?? '').replace(/\s+/g, ' ').trim();
  const nameOf = (el) => said(el) || el.getAttribute('aria-label') || (el.getAttribute('aria-labelledby') ?? '').split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? '').join('').trim() || el.getAttribute('title')
    || el.querySelector('img[alt]:not([alt=""])')?.getAttribute('alt') || el.querySelector('svg title')?.textContent || [...el.labels ?? []].map(said).join(' ').trim() || el.getAttribute('placeholder')
    || (/^(button|submit|reset)$/.test(el.type) && el.tagName === 'INPUT' ? el.value || el.type : '') || (el.type === 'image' ? el.alt : '') || '';
  const what = (el) => `<${el.tagName.toLowerCase()}${el.id ? ` #${el.id}` : ''}${el.getAttribute('name') ? ` name=${el.getAttribute('name')}` : ''}${el.getAttribute('href') ? ` href=${el.getAttribute('href').slice(0, 30)}` : ''}${el.type && el.tagName === 'INPUT' ? ` ${el.type}` : ''}>`;
  const label = (el) => (nameOf(el) || what(el)).slice(0, 40);

  const links = [];
  const dead = [];
  for (const el of all) {
    if (!(el.tagName === 'A' || el.tagName === 'AREA') || !el.hasAttribute('href')) continue;
    const raw = el.getAttribute('href').trim();
    const nowhere = raw === '' || raw === '#' || /^javascript:\s*(void\s*\(?\s*0?\s*\)?)?;?$/i.test(raw);
    if (nowhere) { if (seen(el) && !el.onclick && !el.getAttribute('role') && !el.hasAttribute('aria-expanded') && !el.hasAttribute('aria-haspopup')) dead.push(label(el)); continue; }
    if (raw.startsWith('#') && !/^#!?\//.test(raw) && document.getElementById(raw.slice(1))) continue;
    const method = el.getAttribute('data-method') ?? el.getAttribute('data-turbo-method');
    links.push({ url: typeof el.href === 'string' ? el.href : el.href.baseVal, words: (nameOf(el) || '').slice(0, 80),
      does: el.hasAttribute('download') ? 'a file' : (method && !/^get$/i.test(method)) || el.hasAttribute('data-confirm') || el.hasAttribute('data-turbo-confirm') ? 'it acts' : null });
  }

  /* words by the block that holds them, without samples of code and what a person writes */
  const blocks = new Map();
  const texts = [];
  const roots = [document.body, ...all.filter((el) => el.shadowRoot).map((el) => el.shadowRoot)].filter(Boolean);
  for (const root of roots) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement;
      /* the space between two elements is a text of its own, and without it their words would be read as one */
      if (el && !node.textContent.trim()) { let at = el; while (at.parentElement && getComputedStyle(at).display === 'inline') at = at.parentElement; if (blocks.has(at)) blocks.get(at).push({ node, el, space: true }); continue; }
      if (!el || el.closest('code,pre,kbd,samp,var,script,style,textarea,noscript,[contenteditable]:not([contenteditable="false"])') || !seen(el)) continue;
      let block = el;
      while (block.parentElement && getComputedStyle(block).display === 'inline') block = block.parentElement;
      blocks.set(block, [...blocks.get(block) ?? [], { node, el }]);
    }
  }
  for (const parts of blocks.values()) {
    texts.push(parts.map((p) => p.node.textContent).join('').slice(0, 500));
    /* an element that holds such a word and nothing else holds a value of its own */
    for (const { node, el } of parts) if (parts.length > 1 && /^\s*(undefined|NaN)\s*$/.test(node.textContent) && el.childNodes.length === 1) texts.push(node.textContent);
  }
  for (const el of all) {
    if (el.tagName === 'INPUT' && /^(text|number|search|tel|email|)$/.test(el.getAttribute('type') ?? '') && el.value && seen(el)) texts.push(el.value);
    if (el.getAttribute('placeholder') && seen(el)) texts.push(el.getAttribute('placeholder'));
  }

  /* pale: only where both colours are known for certain */
  const canvas = document.createElement('canvas');
  canvas.width = 1; canvas.height = 1;
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  const rgba = (colour) => {
    pen.clearRect(0, 0, 1, 1); pen.fillStyle = 'rgba(0,0,0,0)'; pen.fillStyle = colour; pen.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data;
    return { r, g, b, a: a / 255 };
  };
  const over = (top, under) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 });
  const light = (c) => { const [r, g, b] = [c.r, c.g, c.b].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : (((v / 255) + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const behind = (el) => {
    const layers = [];
    let floats = false;
    for (let at = el; at; at = at.parentElement ?? at.getRootNode().host) {
      const style = getComputedStyle(at);
      if (style.backgroundImage !== 'none' || +style.opacity < 1 || style.filter !== 'none' || style.mixBlendMode !== 'normal') return null;
      const colour = rgba(style.backgroundColor);
      if (colour.a > 0) layers.push(colour);
      if (colour.a >= 1) return layers.reduceRight((under, top) => over(top, under), colour);
      /* what floats may lie over a picture that is not above it in the page */
      if (floats) return null;
      if (/absolute|fixed|sticky/.test(style.position)) floats = true;
    }
    if (floats || /dark/.test(getComputedStyle(document.documentElement).colorScheme)) return null;
    return layers.reduceRight((under, top) => over(top, under), { r: 255, g: 255, b: 255, a: 1 });
  };
  const pale = [];
  for (const parts of blocks.values()) {
    for (const { node, el, space } of parts) {
      if (space || pale.length >= 5 || el.closest(':disabled,[aria-disabled="true"],[aria-hidden="true"],[inert],svg')) continue;
      const style = getComputedStyle(el);
      if (style.textShadow !== 'none' || style.webkitTextFillColor !== style.color || !/[\p{L}\p{N}]/u.test(node.textContent)) continue;
      const back = behind(el);
      if (!back) continue;
      const front = over(rgba(style.color), back);
      const [hi, lo] = [light(front), light(back)].sort((a, b) => b - a);
      const ratio = (hi + 0.05) / (lo + 0.05);
      const large = parseFloat(style.fontSize) >= 24 || (parseFloat(style.fontSize) >= 18.66 && +style.fontWeight >= 700);
      if (ratio < (large ? 3 : 4.5) - 0.05) pale.push(`"${node.textContent.trim().slice(0, 30)}" (${ratio.toFixed(1)} to 1)`);
    }
  }

  const cut = [];
  for (const el of all) {
    if (cut.length >= 5 || el.scrollWidth <= el.clientWidth + 1 || el.clientWidth <= 2) continue;
    const style = getComputedStyle(el);
    if (/hidden|clip/.test(style.overflowX) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && seen(el)) cut.push(`"${said(el).slice(0, 30)}"`);
  }

  const controls = all.filter((el) => el.matches('a[href],button,input:not([type="hidden"]),select,textarea,[role="button"]') && seen(el) && !el.closest('[aria-hidden="true"],[inert]'));
  const nameless = controls.filter((el) => !nameOf(el).trim()).map(what);
  const stuck = (el) => { for (let at = el; at; at = at.parentElement) if (/fixed|sticky/.test(getComputedStyle(at).position)) return true; return false; };
  /* what of it is seen: a box that scrolls cuts off what is further in it */
  const shown = (el) => {
    let { left, top, right, bottom } = el.getBoundingClientRect();
    for (let at = el.parentElement; at && at !== document.body && at !== document.documentElement; at = at.parentElement) {
      if (getComputedStyle(at).overflow === 'visible') continue;
      const box = at.getBoundingClientRect();
      left = Math.max(left, box.left); top = Math.max(top, box.top); right = Math.min(right, box.right); bottom = Math.min(bottom, box.bottom);
    }
    return { left, top, right, bottom, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
  };
  const boxes = controls.slice(0, 200).map((el) => ({ el, box: shown(el) }));
  const covered = [];
  for (let i = 0; i < boxes.length && covered.length < 5; i += 1) {
    for (let j = i + 1; j < boxes.length; j += 1) {
      const a = boxes[i], b = boxes[j];
      const w = Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left), h = Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top);
      if (w <= 4 || h <= 4 || a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const small = a.box.width * a.box.height < b.box.width * b.box.height ? a : b;
      if (w * h < small.box.width * small.box.height * 0.4 || stuck(a.el) || stuck(b.el)) continue;
      covered.push(`"${label(a.el)}" and "${label(b.el)}"`);
      break;
    }
  }
  const tiny = !phone ? [] : controls.filter((el) => {
    const box = el.getBoundingClientRect();
    if (box.width >= 24 && box.height >= 24) return false;
    if (el.tagName === 'A' && getComputedStyle(el).display === 'inline') return false;
    return ![...el.labels ?? []].some((l) => l.getBoundingClientRect().height >= 24);
  }).map(label);

  const busy = all.some((el) => seen(el) && (el.matches('[aria-busy="true"],progress:not([value]),[role="progressbar"]:not([aria-valuenow])')
    || (!el.children.length && /^(loading|please wait|טוען|טוענים|טעינה|רק רגע)[\s.…!]*$/i.test(el.textContent.trim()))));
  const empty = !(document.body?.innerText ?? '').trim() && !all.some((el) => el.matches('img,svg,canvas,video,iframe,input,button,select,textarea,object,embed') && seen(el));

  /* sideways: the page is really moved, both ways for right to left, and put back */
  let sideways = false;
  const root = document.documentElement;
  if (phone && root.scrollWidth > phone + 2 && ![root, document.body].some((el) => el && /hidden|clip/.test(getComputedStyle(el).overflowX))) {
    const x = scrollX, y = scrollY;
    for (const way of [200, -200]) { window.scrollTo({ left: x + way, top: y, behavior: 'instant' }); if (Math.abs(scrollX - x) > 2) sideways = true; }
    window.scrollTo({ left: x, top: y, behavior: 'instant' });
  }

  const pictures = all.filter((el) => el.tagName === 'IMG' && el.getAttribute('src') && el.complete && !el.naturalWidth).map((el) => el.currentSrc || el.src);
  return { title: document.title, dir: getComputedStyle(document.body ?? root).direction, lang: root.lang, links, texts: texts.slice(0, 3000), pale, cut, over: covered, nameless: nameless.slice(0, 5), small: tiny.slice(0, 5), dead: dead.slice(0, 5), waiting: busy, empty, sideways, pictures, password: all.some((el) => el.matches('input[type="password"]') && seen(el)) };
}

/** In the tool: a few pages in one go, so that the tool is not started for each. It stops in time, and says what it did. */
export async function visits(page, order, { visit, ...fns }) {
  const done = [];
  const until = Date.now() + order.lasts;
  for (const [i, url] of order.urls.entries()) {
    if (i && Date.now() + 2000 > until) break;
    const most = Math.max(1000, Math.min(10000, until - Date.now()));
    const got = await visit(page, { url, sizes: order.sizes, most, shot: `${order.shot}-${i}` }, fns);
    /* a page that had less than its ten seconds is not called stuck: it waits for the next go */
    if (most < 10000 && (got.failed || got.looks?.[0].waiting || got.looks?.[0].empty)) break;
    done.push(got);
  }
  return done;
}

/** One page, opened in a tab of its own beside the member's, which is not touched. */
export async function visit(page, order, { lookPage, controlsHere, hideSecret }) {
  const context = page.context();
  let walk = context.__uxRoam;
  if (!walk || walk.tab.isClosed()) {
    const ux = context.__ux;
    const mine = context.pages().at(-1);
    const session = await mine.evaluate(() => [location.origin, Object.entries(sessionStorage)]).catch(() => null);
    const tab = await context.newPage();
    walk = context.__uxRoam = { tab, heard: ux ? { said: ux.said.length, told: ux.told.length, held: ux.held.length, fell: ux.fell.length, files: ux.files.length, papers: ux.papers.length, sent: ux.sent.length } : null };
    /* a window of the system would stop everything, and a page that opens may ask for one by itself */
    await tab.addInitScript((kept) => {
      window.alert = () => {}; window.confirm = () => false; window.prompt = () => null; window.print = () => {};
      if (kept && location.origin === kept[0]) try { for (const [k, v] of kept[1]) if (sessionStorage.getItem(k) === null) sessionStorage.setItem(k, v); } catch { /* closed to the page */ }
    }, session);
    tab.on('response', (r) => { if (r.status() >= 400 && !r.request().isNavigationRequest()) walk.bad.push({ status: r.status(), url: r.url(), type: r.request().resourceType() }); });
    tab.on('requestfailed', (r) => { walk.pending.delete(r); if (!/ERR_ABORTED/.test(r.failure()?.errorText ?? '') && !r.isNavigationRequest()) walk.bad.push({ status: 0, url: r.url(), type: r.resourceType() }); });
    tab.on('request', (r) => walk.pending.add(r));
    tab.on('requestfinished', (r) => walk.pending.delete(r));
    tab.on('pageerror', (e) => walk.errors.push({ text: String(e.message).slice(0, 160), stack: String(e.stack ?? '').slice(0, 2000) }));
  }
  const tab = walk.tab;
  await tab.setViewportSize(order.sizes[0]);
  await tab.goto('about:blank');
  Object.assign(walk, { bad: [], errors: [], pending: new Set() });
  const started = Date.now();
  let response = null;
  try { response = await tab.goto(order.url, { waitUntil: 'commit', timeout: order.most }); } catch (error) {
    if (/Download is starting/.test(error.message)) return { file: true };
    /* nothing came at all: the tab still stands on the empty page */
    if (!/Timeout/.test(error.message) || tab.url() === 'about:blank') return { failed: /Timeout/.test(error.message) ? 'no answer in ten seconds' : error.message.split('\n')[0].slice(0, 200) };
  }
  /* until it rests: loaded, nothing on its way, and the same for a moment. What never stops asking is not waited for once it stands still */
  const settle = async () => {
    let shape = '', since = Date.now();
    for (;;) {
      await tab.waitForTimeout(80);
      const now = await tab.evaluate(() => `${document.readyState} ${document.body?.innerText.length} ${document.getElementsByTagName('*').length}`).catch(() => String(Date.now()));
      if (now !== shape) { shape = now; since = Date.now(); }
      const still = Date.now() - since;
      if (now.startsWith('complete') && still >= (walk.pending.size ? 1500 : 250)) return;
      if (Date.now() - started >= order.most) return;
    }
  };
  await settle();
  const took = Math.max(0, Date.now() - started - 250);
  await tab.evaluate(() => { for (const img of document.querySelectorAll('img[loading="lazy"]')) img.loading = 'eager'; }).catch(() => {});
  const looks = [];
  /* what can be used on it, for the list of what nobody did. One that shows a secret back is left out */
  let controls = null;
  const secrets = context.__ux?.secrets ?? [], open = (v) => typeof v !== 'string' || secrets.every((s) => hideSecret(v, s) === v);
  /* a picture of it while it stands here: of the first size, and of the phone where the page moves sideways there. It is kept only for a sign that is new */
  const shots = {};
  const shoot = (name) => tab.screenshot({ path: `${order.shot}-${name}.png`, type: 'png', scale: 'css', timeout: 4000, style: 'html,body{overflow-x:clip!important}' }).then(() => { shots[name] = `${order.shot}-${name}.png`; }, () => {});
  for (const [i, size] of order.sizes.entries()) {
    if (i) { await tab.setViewportSize(size); await tab.waitForTimeout(80); }
    const phone = size.width < 600 ? size.width : 0;
    let look = await tab.evaluate(lookPage, phone);
    /* a page that waits is asked again before it is called stuck */
    while (!i && (look.waiting || look.empty) && Date.now() - started < order.most) { await tab.waitForTimeout(700); look = await tab.evaluate(lookPage, phone); }
    looks.push(look);
    if (!i) {
      await shoot('first');
      if (controlsHere && (response?.status() ?? 200) < 400) controls = await tab.evaluate(controlsHere).then((all) => ({ ...all, controls: all.controls.filter((c) => Object.values(c).flat().every(open)) }), () => null);
    }
    if (look.sideways) await shoot('wide');
  }
  const broken = [];
  for (const src of new Set(looks[0].pictures)) {
    const fine = await tab.evaluate((s) => { const img = [...document.images].find((i) => (i.currentSrc || i.src) === s); return img ? img.decode().then(() => true, () => false) : true; }, src).catch(() => true);
    if (!fine) broken.push(src);
  }
  return { url: tab.url(), controls, shots, status: response?.status() ?? 200, took, looks, bad: walk.bad.slice(0, 50), errors: walk.errors.slice(0, 10), broken };
}

/** The tab goes, and what was heard of it goes with it: the member's next look tells of the member's page alone. */
export async function leave(page) {
  const context = page.context();
  const walk = context.__uxRoam;
  if (!walk) return true;
  await walk.tab.close().catch(() => {});
  const ux = context.__ux;
  if (ux && walk.heard) for (const [name, length] of Object.entries(walk.heard)) if (ux[name].length > length) ux[name].length = length;
  delete context.__uxRoam;
  return true;
}
