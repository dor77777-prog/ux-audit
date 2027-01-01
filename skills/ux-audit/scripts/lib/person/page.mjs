// What runs inside the browser and inside the browser tool. Each function is sent there as text, so it uses nothing from outside itself but
// what it is given. `setup` and `act` run in the tool's own process (no `process`, no `require`); the others run in the page.

/** In every document: a field that asks for a file, and a link to another program, are told and not opened. */
export function inEveryDocument() {
  const tell = (what) => { try { window.__uxTell(what); } catch { /* the page is going */ } };
  const ask = (input) => { window.__uxFile = input; tell('file'); };
  const clicked = (event) => {
    const at = event.composedPath()[0];
    if (at instanceof HTMLInputElement && at.type === 'file') { event.preventDefault(); ask(at); return; }
    const link = event.composedPath().find((n) => n instanceof HTMLAnchorElement);
    if (link && /^(mailto|tel|sms|whatsapp):/i.test(link.getAttribute('href') ?? '')) { event.preventDefault(); tell(`program ${link.protocol}`); }
  };
  addEventListener('click', clicked, true);
  /* out of a closed shadow tree the window hears only of its holder: there it is listened inside */
  const attach = Element.prototype.attachShadow;
  Element.prototype.attachShadow = function (how, ...rest) {
    const root = attach.call(this, how, ...rest);
    if (how?.mode === 'closed') root.addEventListener('click', clicked, true);
    return root;
  };
  /* a field that is made by the page and never put in it */
  const click = HTMLInputElement.prototype.click;
  HTMLInputElement.prototype.click = function () { return this.type === 'file' && !this.isConnected ? ask(this) : click.call(this); };
  /* What would come out of the printer is taken at the very moment, as it is then: a page often takes it away right after. It is drawn into a file later */
  /* an address in a file of rules counts from that file, and here they stand in the paper: it is written out whole */
  const whole = (text, from) => (from ? text.replace(/url\("(?!#|[a-z][\w+.-]*:)((?:[^"\\]|\\.)*)"\)/gi, (as, at) => { try { return `url("${new URL(at, from).href}")`; } catch { return as; } }) : text);
  const rulesOf = (sheets) => sheets.map((sheet) => {
    try { const text = whole([...sheet.cssRules].map((r) => r.cssText).join('\n'), sheet.href), media = sheet.media?.mediaText; return media ? `@media ${media} {${text}}` : text; } catch { return sheet.href ? `@import url("${sheet.href}");` : ''; }
  });
  /* The copy is made in a document that nobody shows: there a picture, a film or a frame is not asked for, and what the page listens to at its `body` stays the page's
     own. It is given what the page holds and its markup does not: what was typed, what was drawn, the pictures and the frames as they stand (nothing is asked of the
     product a second time), and the parts in shadow trees. `missing`: something of another site, which nobody here can read */
  const inert = document.implementation.createHTMLDocument('');
  const fill = (from, to, missing) => {
    const originals = [...from.querySelectorAll('*')], copies = [...to.querySelectorAll('*')];
    originals.forEach((el, i) => {
      const twin = copies[i];
      if (!twin) return;
      /* what leads on, fetches ahead or runs has no place on paper */
      if (el.matches('script, noscript, track, meta[http-equiv], link:not([rel~="stylesheet" i]), :is(video, audio) > source')) { twin.remove(); return; }
      for (const { name } of [...twin.attributes]) if (name.startsWith('on')) twin.removeAttribute(name);
      if (el.localName === 'canvas' || (el.localName === 'img' && el.complete && el.naturalWidth)) {
        const picture = el.localName === 'img' ? twin : inert.createElement('img');
        try {
          let drawn = el;
          if (el.localName === 'img') {
            drawn = document.createElement('canvas');
            drawn.width = el.naturalWidth;
            drawn.height = el.naturalHeight;
            drawn.getContext('2d').drawImage(el, 0, 0);
          }
          const data = drawn.toDataURL();
          if (el.localName === 'canvas') {
            for (const { name, value } of el.attributes) picture.setAttribute(name, value);
            picture.style.width = `${el.clientWidth}px`;
            picture.style.height = `${el.clientHeight}px`;
            twin.replaceWith(picture);
          } else {
            picture.removeAttribute('srcset');
            picture.parentElement?.localName === 'picture' && picture.parentElement.querySelectorAll('source').forEach((source) => source.remove());
          }
          picture.setAttribute('src', data);
        } catch { /* a picture of another site stays as it is, and is asked for */ }
      } else if (el.localName === 'img' && el.complete) for (const name of ['src', 'srcset']) twin.removeAttribute(name);
      else if (el.localName === 'video' || el.localName === 'audio') twin.removeAttribute('src');
      else if (el.localName === 'object' || el.localName === 'embed') {
        const drawing = (el.contentDocument ?? el.getSVGDocument?.())?.documentElement;
        if (drawing?.localName === 'svg') {
          const picture = inert.createElement('img');
          picture.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(drawing))}`;
          picture.style.width = `${el.clientWidth}px`;
          picture.style.height = `${el.clientHeight}px`;
          twin.replaceWith(picture);
        } else { for (const name of ['src', 'data']) twin.removeAttribute(name); missing.push('part'); }
      } else if (el.localName === 'iframe' || el.localName === 'frame') {
        const inner = el.contentDocument;
        for (const name of ['src', 'srcdoc']) twin.removeAttribute(name);
        if (inner?.documentElement && el.localName === 'iframe') twin.setAttribute('srcdoc', paperOf(inner, missing).html);
        else missing.push('frame');
      } else if (el.localName === 'textarea') twin.textContent = el.value;
      else if (el.localName === 'select') [...twin.options].forEach((o, n) => o.toggleAttribute('selected', el.options[n].selected));
      else if (el.localName === 'input') {
        if (el.type === 'checkbox' || el.type === 'radio') twin.toggleAttribute('checked', el.checked);
        else if (el.type !== 'password' && el.type !== 'file') twin.setAttribute('value', el.value);
      }
      if (el.shadowRoot) {
        const holder = inert.createElement('template');
        holder.setAttribute('shadowrootmode', 'open');
        for (const node of el.shadowRoot.childNodes) holder.content.append(holder.content.ownerDocument.importNode(node, true));
        fill(el.shadowRoot, holder.content, missing);
        const style = inert.createElement('style');
        style.textContent = rulesOf([...el.shadowRoot.adoptedStyleSheets ?? []]).join('\n');
        holder.content.append(style);
        twin.prepend(holder);
      }
      if (el.hasAttribute('data-ux-secret')) { twin.textContent = '[hidden]'; twin.removeAttribute('value'); }
    });
  };
  const paperOf = (doc = document, missing = []) => {
    const copy = inert.importNode(doc.documentElement, true);
    fill(doc.documentElement, copy, missing);
    /* the rules that a page wrote by a program stand in no element: all that can be read are written out, in their order */
    const rules = rulesOf([...doc.styleSheets, ...(doc.adoptedStyleSheets ?? [])]);
    for (const el of copy.querySelectorAll('style, link[rel~="stylesheet" i]')) el.remove();
    const head = copy.querySelector('head') ?? copy.insertBefore(inert.createElement('head'), copy.firstChild);
    const style = inert.createElement('style'), base = inert.createElement('base'), imports = rules.filter((r) => r.startsWith('@import'));
    style.textContent = [...imports, ...rules.filter((r) => !r.startsWith('@import'))].join('\n');
    base.href = doc.baseURI;
    head.prepend(base);
    head.append(style);
    return { title: doc.title, html: `<!doctype html>${copy.outerHTML}`, ...(missing.length ? { partial: true } : {}) };
  };
  window.print = () => {
    dispatchEvent(new Event('beforeprint'));
    let paper = null;
    try { paper = JSON.stringify(paperOf()); } catch { /* said all the same */ }
    /* a window or a frame that was opened for the printing may be gone before it is heard: the page that opened it says it */
    let host = window;
    try { const above = (window.opener ?? window).top; if (above.__uxTell) host = above; } catch { /* another site */ }
    try { host.__uxTell(`print ${paper ?? ''}`); } catch { /* the page is going */ }
    dispatchEvent(new Event('afterprint'));
  };
  /* what somebody can draw in is often a box that only listens: it is noted when it begins to */
  window.__uxDraws = new WeakSet();
  const listen = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (type, ...rest) {
    if (this instanceof Element && /^(pointerdown|mousedown|touchstart)$/.test(type)) window.__uxDraws.add(this);
    return listen.call(this, type, ...rest);
  };
  const picker = HTMLInputElement.prototype.showPicker;
  if (picker) HTMLInputElement.prototype.showPicker = function () { return this.type === 'file' ? ask(this) : picker.call(this); };
  /* the system's own windows of files cannot be played: to the page they were closed again */
  for (const name of ['showOpenFilePicker', 'showSaveFilePicker', 'showDirectoryPicker']) {
    if (window[name]) window[name] = () => { tell('picker'); return Promise.reject(new DOMException('The user aborted a request.', 'AbortError')); };
  }
  /* A page wider than the phone: this browser would take the whole width for its window, and then the picture, a press and a scroll each count from another place.
     It is told not to make the page smaller than it asks to be, which changes nothing that is seen. `__uxWhole`: for a picture of the whole page it may. */
  if (window === top && navigator.maxTouchPoints) {
    const keep = () => { if (!window.__uxWhole) for (const m of document.querySelectorAll('meta[name="viewport" i]')) if (/initial-scale\s*=\s*1(\.0*)?\s*([,;]|$)/i.test(m.content) && !/minimum-scale/i.test(m.content)) m.content += ',minimum-scale=1'; };
    new MutationObserver(keep).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['content'] });
  }
}

/* A line that is opened inside a worker is seen by nobody, and a worker inside a worker is out of reach: the script of each begins without them */
export const SHUT = "for (const name of ['WebSocket', 'WebSocketStream', 'WebTransport', 'Worker']) { try { delete self[name]; } catch {} }";
/* where a module finds that: a module reads what it brings along before its own first line. The last look answers for this address, the product never hears of it */
export const SHUT_AT = '/ux-audit-shut.mjs';

/** In every document of a real place: the ways out of a page that nobody could hold are closed. */
export function inARealPlace(shut, shutAt) {
  for (const name of ['SharedWorker', 'WebTransport', 'WebSocketStream']) try { delete window[name]; } catch { /* it is not there */ }
  const Plain = window.Worker;
  if (Plain) {
    window.Worker = class Worker extends Plain {
      constructor(address, how) {
        let at = new URL(address, document.baseURI).href;
        const module = how?.type === 'module';
        if (/^(blob|data):/.test(at)) {
          const read = new XMLHttpRequest();
          read.open('GET', at, false);
          read.send();
          at = URL.createObjectURL(new Blob([module ? `import "${location.origin}${shutAt}";` : `${shut}\n`, read.responseText], { type: 'text/javascript' }));
        } else window.__uxTell(`worker ${module ? 'module' : 'plain'} ${at.split('#')[0]}`);
        super(at, how);
      }
    };
  }
  /* rules by which the browser itself fetches or opens an address before anybody pressed it: taken out before they are read */
  const isRules = (text) => /speculationrules/i.test(text ?? '');
  const watch = (root) => new MutationObserver((changes) => {
    for (const { type, target, oldValue, addedNodes } of changes) {
      if (type === 'attributes') { if (isRules(oldValue)) target.remove(); continue; }
      for (const node of addedNodes) if (node.nodeType === 1) for (const el of [node, ...node.querySelectorAll('*')]) {
        if (/script$/i.test(el.localName) && isRules(el.getAttribute('type'))) el.remove();
        if (el.shadowRoot) { for (const inner of el.shadowRoot.querySelectorAll('script')) if (isRules(inner.getAttribute('type'))) inner.remove(); watch(el.shadowRoot); }
      }
    }
  }).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['type'], attributeOldValue: true });
  watch(document);
  const plainly = Element.prototype.attachShadow;
  Element.prototype.attachShadow = function attachShadow(how) { const root = plainly.call(this, how); watch(root); return root; };
  /* A page may save by a beacon as well. It goes the way of any request that outlives its page, so that it is judged and told like one; here no answer of it was ever heard either */
  const sends = window.fetch;
  navigator.sendBeacon = (address, body) => {
    if ((typeof body === 'string' ? new Blob([body]).size : body?.size ?? body?.byteLength ?? 0) > 65536) return false;
    sends.call(window, new URL(address, document.baseURI).href, { method: 'POST', body, keepalive: true, credentials: 'include' }).catch(() => undefined);
    return true;
  };
  /* whether somebody did something in this page yet: the browser's own word for it goes along to the next page */
  for (const kind of ['pointerdown', 'keydown', 'input']) addEventListener(kind, () => { window.__uxPressed = true; }, true);
}

/** What `setup` is given beside the places when one of them is real. Whoever opens a browser there takes it from here, whole. */
export const IN_REAL = { closing: `(${inARealPlace})(${JSON.stringify(SHUT)}, ${JSON.stringify(SHUT_AT)})`, shut: SHUT, shutAt: SHUT_AT };

/**
 * The last look before anything leaves the browser. The route of `setup` sees only what a page asks for at first; an address that leads on, a file that is
 * taken down and what is sent after its page was left pass it by. Here everything passes, of every tab, frame and worker, from its first moment on.
 * What the route let go carries its stamp and goes. Whatever has none is judged here as a request of its own, so nothing leaves unjudged.
 */
export async function lastLook(context, { ux, originOf, realOf, settled, goesOut, shut, shutAt }) {
  const line = await context.browser().newBrowserCDPSession(), steps = new Map();
  const bare = (url) => url.replace(/#.*$/, '').replace(/^http:/i, 'https:').replace(/\/(?=\?|$)/, '');
  const look = async (e) => {
    const { method, url, hasPostData, postDataEntries = [] } = e.request, place = realOf(url), was = steps.get(e.redirectedRequestId);
    steps.delete(e.redirectedRequestId);
    if (!place) return true;
    const bytes = Buffer.concat(postDataEntries.filter((x) => x.bytes).map((x) => Buffer.from(x.bytes, 'base64')));
    const at = e.redirectedRequestId ? -1 : ux.stamps.findIndex((s) => s.key === ux.keyOf(method, url, bytes));
    let said = at >= 0 ? ux.stamps.splice(at, 1)[0].said : null;
    const goesOn = !!was?.said.go && was.method === method && bare(was.url) === bare(url);
    /* "the same thing, over there", and it was another thing: what was asked for at first was not done */
    if (was?.said.went && !goesOn && [307, 308].includes(was.status)) { ux.say(was.said.erases ? { over: was.said.went, status: was.status } : { answers: was.said.went, status: was.status, refused: was.status }, originOf(was.url)); await ux.write().catch(() => undefined); }
    if (!said) {
      const headers = Object.fromEntries(Object.entries(e.request.headers).map(([k, v]) => [k.toLowerCase(), v])), text = bytes.toString('utf8'), tick = ux.tick += 1;
      const body = ['GET', 'HEAD', 'OPTIONS'].includes(method) ? '' : (hasPostData && !bytes.length) || (text.includes('\ufffd') && !/^multipart\//i.test(headers['content-type'] ?? '')) ? null : text;
      /* the same act at the same address, with a slash more or over https: it is still the one that was let go */
      said = goesOn ? was.said : { ...await settled({ method, url, headers, body, beacon: e.resourceType === 'Ping', page: !!was?.said.page && e.resourceType === 'Document', from: was?.said }), page: !!was?.said.page && e.resourceType === 'Document', tick, asked: Date.now() };
      if (!goesOn) goesOut(url, said, tick, method);
      if (e.redirectedRequestId && said.go) { ux.hops.push({ key: `${method} ${url}`, said }); if (said.kind === 'read' && place.level !== 'space') ux.open.set(said, { url, from: Date.now() }); }
      if (ux.hops.length > 500) ux.hops.shift();
      if (!said.go && said.kind !== 'counts') ux.heldAt = Date.now();
    }
    /* the script of a worker is given to it with its ways out closed */
    const worker = was?.worker ?? (method === 'GET' && e.resourceType !== 'Script' ? ux.workers.get(url) : undefined);
    if (said.go) steps.set(e.requestId, { said, method, url, worker, referer: e.request.headers.Referer ?? e.request.headers.referer });
    if (steps.size > 5000) steps.delete(steps.keys().next().value);
    return said.go && { answer: !!worker || !!said.went || e.resourceType === 'Document' };
  };
  const asText = (text) => Buffer.from(text).toString('base64');
  /* What an act of the check brought back stands in the book before the page has it: a page that goes on at once takes its answers with it */
  const heard = async (e, step) => {
    const headers = Object.fromEntries((e.responseHeaders ?? []).map((h) => [h.name.toLowerCase(), h.value])), type = headers['content-type'] ?? '', { requestId, responseStatusCode: status } = e;
    step.status = status;
    /* what comes bit by bit is shown by the page as it comes, and is not kept from it: it is heard beside the page, like a reading */
    if (/event-stream|ndjson|jsonl|json-seq|stream/.test(type) || (/text\/plain/.test(type) && !headers['content-length'])) { step.said.beside = true; return; }
    const body = async () => { const { body: text, base64Encoded } = await line.send('Fetch.getResponseBody', { requestId }); return base64Encoded ? Buffer.from(text, 'base64').toString('utf8') : text; };
    const coming = status >= 200 && status < 300 && status !== 204 ? ux.opened(type, () => body().then(JSON.parse), body) : Promise.resolve({});
    /* the browser gives the answer on only when the whole of it is there. What is written of it is waited for a while */
    await Promise.race([ux.hear(step.said, { url: step.url, status, headers, referer: step.referer }, coming), new Promise((done) => { setTimeout(done, 6000); })]);
  };
  /* what came back, before the page has it */
  const answered = async (e) => {
    const step = steps.get(e.requestId), { worker } = step ?? {};
    if (step?.said.went) await heard(e, step).catch(() => undefined);
    const headers = e.responseHeaders ?? [], { requestId, responseStatusCode: responseCode } = e;
    if (worker && responseCode === 200) {
      const { body, base64Encoded } = await line.send('Fetch.getResponseBody', { requestId }), script = base64Encoded ? Buffer.from(body, 'base64').toString('utf8') : body;
      return line.send('Fetch.fulfillRequest', { requestId, responseCode, responseHeaders: headers.filter((h) => !/^content-(length|encoding)$/i.test(h.name)), body: asText(`${worker === 'module' ? `import "${shutAt}";` : `${shut}\n`}${script}`) });
    }
    /* rules for fetching before anybody pressed may stand beside a page too */
    const kept = headers.filter((h) => !/^speculation-rules$/i.test(h.name));
    return line.send('Fetch.continueResponse', { requestId, ...(kept.length < headers.length ? { responseCode, responseHeaders: kept } : {}) });
  };
  line.on('Fetch.requestPaused', async (e) => {
    const { requestId } = e, stop = () => line.send('Fetch.failRequest', { requestId, errorReason: 'Aborted' });
    try {
      if (e.responseStatusCode !== undefined || e.responseErrorReason) {
        const step = steps.get(requestId);
        if (e.responseErrorReason && step?.said.went) ux.hearNothing(step.said, step.url);
        return await (e.responseErrorReason ? line.send('Fetch.continueRequest', { requestId }) : answered(e)).catch(stop);
      }
      if (new URL(e.request.url).pathname === shutAt) return await line.send('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: 'text/javascript' }, { name: 'access-control-allow-origin', value: '*' }], body: asText(shut) });
      const go = await look(e);
      return await (go ? line.send('Fetch.continueRequest', { requestId, ...(go.answer ? { interceptResponse: true } : {}) }) : stop());
    } catch { /* what cannot be judged does not go */ return stop().catch(() => undefined); }
  });
  /* a browser may hold another context after this one: what is asked for there is not judged by a page that is gone */
  context.on('close', () => { line.detach().catch(() => undefined); });
  await line.send('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
}

/** Once for a browser: what may be reached, what may go out to a real place, and everything the page says behind the scenes. */
export async function setup(page, { origins, script, places, book, eyes, closing, shut, shutAt, stash, inside: known = [], signed, unread }, { judge, frame, lastLook, insideOf, readHeads, notePressed }) {
  const context = page.context();
  const ux = { said: [], held: [], told: [], secrets: [], pending: new Map(), seen: new Map(), places, sent: [], made: [], reading: new Set(), reads: new Map(), making: new Set(), waiting: [], known: new Map(), fresh: [], pages: new Map(), slow: new Map(), tick: 0, workers: new Map(), heldAt: 0, stamps: [], hops: [], lines: 0, madeAt: {}, acts: [], open: new Map(), refused: new Set(), fell: [] };
  context.__ux = ux;
  /* a business of the check inside a living system: person/inside.mjs */
  ux.space = insideOf?.(context, ux, { judge, readHeads });
  ux.space?.take(places, known, signed, undefined, unread);
  /* the branch or the shop that the browser says beside what it sends, in a header or in a cookie */
  const scopeOf = (headers) => {
    const ofPlace = /^(x-)?([a-z]+[-_]?)?(branch|tenant|org|organization|workspace|store|shop|project|site|company|location|clinic|school|team)([-_]?(id|code|key))?$/i;
    const cookies = (headers.cookie ?? '').split(/;\s*/).map((c) => { const at = c.indexOf('='); return [c.slice(0, at), c.slice(at + 1)]; });
    return [...Object.entries(headers), ...cookies].filter(([k, v]) => ofPlace.test(k) && v).map(([k, v]) => `${k}=${v}`).sort().join('&');
  };
  const originOf = (url) => /^(https?|wss?):\/\/[^/?#]+/i.exec(url)?.[0].toLowerCase().replace(/^ws/, 'http') ?? null;
  const inside = (url) => { const from = originOf(url); return !from || origins.includes(from); };
  /* the place that an address belongs to, when it is a real one */
  const realOf = (url) => { const place = ux.places[originOf(url)]; return place && place.level !== 'trial' ? place : null; };
  const say = (text) => { if (ux.said.length < 200) ux.said.push(`${Date.now() - ux.heldAt < 3000 ? 'after something was held by the check: ' : ''}${text}`.slice(0, 400)); };
  const key = (request) => `${request.method()} ${request.url().split('?')[0]}`;

  /* What the product makes as a file is saved aside as it comes: a download of the page or of a tab, a file that a viewer shows, and what was sent to the printer */
  ux.files = []; ux.saving = new Map(); ux.late = new WeakSet(); ux.papers = [];
  let saved = 0;
  ux.keep = (name, how, save, partial) => {
    const item = { name, how, at: `${stash}/${how}-${Date.now()}-${saved += 1}`, ...(partial ? { partial } : {}) };
    const work = save(item.at).then(() => ux.files.push(item), () => ux.files.push({ name, how, failed: true })).finally(() => ux.saving.delete(work));
    ux.saving.set(work, name);
    return work;
  };
  const downloads = (tab) => tab.on('download', (d) => ux.keep(d.suggestedFilename(), 'download', (path) => d.saveAs(path)));
  await context.exposeBinding('__uxTell', (_, what) => {
    if (what.startsWith('worker ')) ux.workers.set(what.split(' ').slice(2).join(' '), what.split(' ')[1]);
    else if (what.startsWith('print ')) {
      let paper = null;
      try { paper = JSON.parse(what.slice(6)); } catch { /* it could not be taken */ }
      ux.papers.push(paper ?? { title: '' });
    /* what the hands say of themselves goes the same way, and no page can say it */
    } else if (!/^(signed|padded|coming) /.test(what)) ux.told.push(what);
  });
  await context.addInitScript(`(${script})()`);
  await context.route((url) => !inside(url.href), (route) => {
    const request = route.request();
    const navigation = request.isNavigationRequest();
    let inner = false;
    try { inner = !!request.frame().parentFrame(); } catch { /* the first page of a new tab has no frame yet */ }
    ux.held.push({ url: request.url(), navigation: navigation && !inner, frame: navigation && inner });
    return route.abort(navigation ? 'aborted' : 'blockedbyclient');
  });

  /* what is sent, as text, or null where it cannot be read. A pressed body is opened by the page itself: here there is nothing to open it with */
  const bodyOf = async (request) => {
    const headers = request.headers(), type = headers['content-type'] ?? '';
    let bytes = request.postDataBuffer();
    if (!bytes) return type || Number(headers['content-length'] ?? 0) > 0 ? null : '';
    if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
      const opened = await Promise.race([request.frame().evaluate(async (text) => {
        const stream = new Blob([Uint8Array.from(atob(text), (c) => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'));
        return new Response(stream).text();
      }, bytes.toString('base64')), new Promise((done) => { setTimeout(() => done(null), 2000); })]);
      return opened;
    }
    const text = bytes.toString('utf8');
    return text.includes('\ufffd') && !/^multipart\//i.test(type) ? null : text;
  };
  const verdicts = new Map();
  const whatOf = ({ method, url, headers, body, beacon, page }) => ({ method, url, type: headers['content-type'], body, override: headers['x-http-method-override'] ?? headers['x-http-method'] ?? headers['x-method-override'], action: !!headers['next-action'], beacon, page, scope: scopeOf(headers) });
  const verdictOf = (ask, place) => judge(whatOf(ask), place);
  /* what is told of a request that was judged. What was held is told also after a page that asks on and on */
  const goesOut = (url, said, tick, method) => {
    if (said.go && said.kind === 'read' && method === 'GET') return;
    const place = realOf(url);
    if (ux.sent.length < (said.go ? 500 : 2500)) ux.sent.push({ kind: said.kind, go: said.go, what: said.what, ...(said.fields ? { fields: said.fields } : {}), ...(place.level === 'space' ? { space: place.space.name } : {}), at: said.asked });
    if (said.go && said.went) ux.acts = [...ux.acts.slice(-200), tick];
    if (said.go && said.kind === 'made') ux.madeAt[originOf(url)] ??= tick;
  };
  /* The book is kept beside the door (keeper.mjs): lines are written there as they come, and how things stand comes back, with what the others did. A line stays here until it is written there */
  let turn = Promise.resolve(), waits = null;
  ux.write = () => {
    if (!book) return Promise.resolve();
    waits ??= turn = turn.catch(() => undefined).then(async () => {
      waits = null;
      const rows = ux.made.slice(), read = ux.fresh.slice(0, 5000);
      const answer = await fetch(book, { method: 'POST', body: JSON.stringify({ rows, read }), signal: AbortSignal.timeout(12000) });
      if (!answer.ok) throw new Error('the book of the check does not answer');
      const { places: stand, no = [] } = await answer.json();
      for (const went of no) ux.refused.add(went);
      ux.made = ux.made.filter((row) => !rows.includes(row));
      ux.fresh.splice(0, read.length);
      ux.places = stand;
      ux.space?.take(stand);
    });
    return waits;
  };
  ux.say = (row, origin) => ux.made.push({ ...row, origin, eyes, k: `${eyes}.${ux.lines += 1}` });
  const pause = (ms) => new Promise((done) => { setTimeout(done, ms); });
  /* A reading that shows a record of ours and is not finished: its own card from the moment it is asked for, and once it begins to come also a list, and
     what stands under the record. Not one that only waits for news of it: that one never ends */
  const comes = (m, origin) => [...ux.open].some(([said, { url, from }]) => {
    const at = new URL(url), long = Date.now() - from, id = String(m.id), parts = decodeURIComponent(at.pathname).split('/').filter(Boolean), asked = [...at.searchParams.values()].includes(id);
    if (!said.came) return long < 30000 && (parts.at(-1) === id || asked);
    return long < 120000 && (parts.includes(id) || asked || (at.origin === origin && at.pathname === m.path));
  });
  /* One request before it goes. What changes something is judged by what the book says now. A line of it stands in the book before it goes out: a record from
     then on, whether an answer comes or not, and an erasing, after which the number is nobody's */
  const settled = async (ask) => {
    const looks = ['GET', 'HEAD', 'OPTIONS'].includes(ask.method);
    /* inside a business of the check the rule is another one, and what the lead opened or stopped meanwhile holds from now on */
    if (ux.space && realOf(ask.url).level === 'space') { if (!looks) await ux.write(); return ux.space.judged(whatOf(ask), ask, realOf(ask.url)); }
    const origin = originOf(ask.url), said = verdictOf(ask, realOf(ask.url));
    if (looks && (!said.go || said.kind === 'read')) return said;
    await ux.write();
    let now = verdictOf(ask, realOf(ask.url));
    const typedOf = () => (now.go && ['own', 'made'].includes(now.kind) ? now.readOf?.({}, []) : null) ?? {};
    /* what the product knows of this very record is on its way: it may say that somebody was there before */
    for (const until = Date.now() + 4000; [...typedOf().on ?? [], ...(now.go && now.erases ? [now.record] : [])].some((m) => comes(m, origin));) {
      if (Date.now() > until) return { go: false, kind: 'late', what: now.what };
      await pause(100);
      now = verdictOf(ask, realOf(ask.url));
    }
    if (!now.go) return now;
    const { days = [], names = [], on = [] } = typedOf(), lines = ux.made.length, typed = { ...(days.length ? { days } : {}), ...(names.length ? { names } : {}) }, went = `${eyes}.${ux.lines + 1}`;
    if (now.erases) ux.say({ leaves: now.record.id, path: now.record.path, key: now.record.key, went }, origin);
    else if (now.newIn) {
      now.typed = { ...typed, names: [...new Set([...now.names ?? [], ...names])] };
      const path = decodeURIComponent(new URL(ask.url).pathname).replace(/(.)\/$/, '$1'), within = now.within ?? [];
      ux.say({ went, made: now.kind === 'made' ? now.what : null, act: now.what, path, id: null, also: [], ...(within.length || now.kind === 'own' ? { in: within } : {}), ...now.typed, ...(now.around?.length ? { around: now.around } : {}), ...(now.scope ? { scope: now.scope } : {}), since: Date.now(), sentAt: Date.now(), loose: true }, origin);
    }
    /* the days and the names that a change of our record types into it, before anybody reads them there: they are no word of the product */
    if (now.kind === 'own' && !now.erases) for (const m of on) if (Object.entries(typed).some(([k, list]) => list.some((v) => !m[k]?.includes(v)))) ux.say({ about: m.id, ...(m.key ? { key: m.key } : {}), path: m.path, ...typed }, origin);
    if (ux.made.length === lines) return now;
    if (now.erases || now.newIn) now.went = went;
    /* what could not be written does not go, and then nothing is to be written of it either */
    try { await ux.write(); } catch (error) { ux.made = ux.made.filter((row) => row.went !== went); throw error; }
    return ux.refused.has(went) ? { go: false, kind: 'first', what: now.what } : now;
  };
  const ofTheCheck = () => Object.values(ux.places).some((place) => place.level !== 'trial' && (place.level !== 'look' || place.mine?.length));
  /* what the route let go, as the last look will meet it again */
  ux.keyOf = (method, url, bytes) => `${method} ${url.replace(/#.*$/, '')} ${bytes?.length ? bytes.toString('base64') : ''}`;
  const stamp = (request, said) => { ux.stamps = ux.stamps.filter((s) => Date.now() - s.at < 20000); ux.stamps.push({ key: ux.keyOf(request.method(), request.url(), request.postDataBuffer()), said, at: Date.now() }); };
  /* the page of a tab itself, and not a frame in it: a tab that was only just opened has no frame to ask yet, and it is one too */
  const isPage = (request) => { if (!request.isNavigationRequest()) return false; try { return !request.frame().parentFrame(); } catch { return true; } };
  await context.route((url) => inside(url.href) && !!realOf(url.href), async (route) => {
    const request = route.request(), tick = ux.tick += 1;
    let said = { go: false, kind: 'unread', what: `${request.method()} (unknown)` };
    try {
      const headers = request.headers();
      const reads = ['GET', 'HEAD', 'OPTIONS'].includes(request.method());
      /* what came back until now is read first: it says what is ours */
      if (!reads && ux.reading.size) await Promise.race([Promise.all(ux.reading), new Promise((done) => { setTimeout(done, 3000); })]);
      said = await settled({ request, method: request.method(), url: request.url(), headers, body: reads ? '' : await bodyOf(request).catch(() => null), beacon: request.resourceType() === 'ping', page: isPage(request) });
    } catch { /* what cannot be judged does not go */ }
    said = { ...said, page: isPage(request), tick, asked: Date.now() };
    /* what comes back is read where the run has records of the check, at whichever of its addresses. Of a business of the check inside.mjs reads it */
    if (said.go && ofTheCheck() && realOf(request.url()).level !== 'space') { verdicts.set(request, said); if (said.kind === 'read') ux.open.set(said, { url: request.url(), from: Date.now() }); }
    if (said.go && said.kind === 'read' && request.method() === 'GET') { stamp(request, said); return route.continue(); }
    /* a page that sends by itself when it opens by its address: nobody pressed anything in it yet, and no press led to it */
    if (!said.go && said.kind !== 'counts' && !request.isNavigationRequest() && !ux.byPress) {
      const pressed = await Promise.race([Promise.resolve().then(() => request.frame().evaluate(() => window.__uxPressed === true)).catch(() => true), new Promise((done) => { setTimeout(() => done(true), 1500); })]);
      if (!pressed) said = { ...said, kind: 'itself' };
    }
    goesOut(request.url(), said, tick, request.method());
    if (said.go) { stamp(request, said); return route.continue(); }
    verdicts.set(request, said);
    if (said.kind !== 'counts') ux.heldAt = Date.now();
    return route.abort(request.isNavigationRequest() ? 'aborted' : 'blockedbyclient');
  });
  await context.routeWebSocket((url) => inside(url.href) && !!realOf(url.href), (line) => {
    const server = line.connectToServer();
    ux.space?.line(line, server);
    line.onMessage((message) => {
      if (frame(message)) return server.send(message);
      ux.heldAt = Date.now();
      if (ux.sent.length < 2500) ux.sent.push({ kind: 'write', go: false, what: `LINE ${new URL(line.url()).pathname}`, at: Date.now(), ...(realOf(line.url())?.level === 'space' ? { space: realOf(line.url()).space.name } : {}) });
      return undefined;
    });
  });
  if (closing) {
    await context.addInitScript(closing);
    if (Object.values(places).some((p) => p.level === 'space')) await context.addInitScript(notePressed);
    await lastLook(context, { ux, originOf, realOf, settled, goesOut, shut, shutAt });
  }
  if (ux.space) context.on('response', (response) => ux.space.answered(response));

  /* what was read here so far: each number with its kind, when it was asked for and when it was heard. What was heard of only after an act went out keeps the answer that it stood in */
  const learn = (ids, said, came) => {
    const late = ux.acts.some((tick) => tick > said.tick) ? { said, came } : null;
    for (const [id, kind] of ids) { if (ux.known.size > 50000) { ux.full = true; return; } const at = `${kind}\n${id}`; if (!ux.known.has(at)) { ux.known.set(at, { asked: said.tick, late }); ux.fresh.push([id, kind, Date.now()]); } }
  };
  const knownBefore = (tick, but = () => true) => [...ux.known].filter(([, k]) => k.asked < tick && but(k)).map(([at]) => at.split('\n').reverse());
  /* A page that was sent for reading alone. A run of letters without a break is a drawing or a picture: it says nothing, and looking through it takes for ever */
  const calm = (text) => text.replace(/[^\s<>"']{400,}/g, (run) => run.slice(0, 400)).replace(/\s{60,}/g, ' ');
  const calmed = (at) => (typeof at === 'string' ? (at.length > 400 ? calm(at) : at) : Array.isArray(at) ? at.map(calmed) : at && typeof at === 'object' ? Object.fromEntries(Object.entries(at).map(([k, v]) => [k, calmed(v)])) : at);
  const opened = (type, answer, text) => (/json/.test(type) ? answer().then((a) => ({ answer: calmed(a) })) : /text\/(html|plain)/.test(type) ? text().then((html) => ({ html: calm(html) })) : Promise.resolve({})).catch(() => ({}));
  /* Which number the product gave to a record that the check made: `judge` says how it is found. What was asked for before the act was there before it. A question that
     waits for news was asked before too, and hears of the new record first: then that very answer has to show it with the mark */
  const numberOf = (said, { url, headers, referer }, came) => {
    const from = decodeURIComponent(new URL(url).pathname).replace(/(.)\/$/, '$1'), to = headers.location ?? /^([^;]+)/.exec(headers['x-action-redirect'] ?? '')?.[1];
    const find = (before) => { if (ux.full) return null; try { return said.newIn({ answer: came.answer ?? came.html, to: to && new URL(to, url).href, referer, before }) ?? null; } catch { /* nobody knows its number */ return null; } };
    let found = find(knownBefore(said.tick));
    if (!found && [...ux.known.values()].some((k) => k.late && k.asked < said.tick)) {
      const maybe = find(knownBefore(said.tick, (k) => !k.late)), heard = maybe && [...ux.known].find(([at, k]) => k.late && at.endsWith(`\n${maybe.id}`))?.[1].late;
      if (heard?.said.readOf?.(heard.came, [{ path: maybe.path, id: maybe.id, key: maybe.key, unseen: true, since: said.asked }]).seen.length) found = maybe;
    }
    /* the server's own clock, less the time that it took. Without it, or where the page sends a day of its own, nothing is proven by a day */
    const now = Date.parse(headers.date ?? ''), loose = !now || said.dated;
    return { path: found?.path ?? from, id: found?.id ?? null, also: found ? [{ key: found.key, id: found.id, ...(found.as ? { as: found.as } : {}) }] : [], since: now ? now - (said.answered - said.asked) - 1000 : said.asked, sentAt: said.asked, ...(loose ? { loose } : {}) };
  };
  /* An erasing is believed where the product says so: not where it says "no" in an answer that came well, and not where it leads to the sign-in or shows it */
  const isDone = (status, headers, came) => {
    const no = (at, deep) => !!at && typeof at === 'object' && !Array.isArray(at) && deep < 4 && Object.entries(at).some(([k, v]) => (/^(ok|success|succeeded|deleted|removed|done)$/i.test(k) && v === false) || (/^(error|errors|user_?errors)$/i.test(k) && v && (typeof v !== 'object' || Object.keys(v).length > 0)) || (/^(status|result)$/i.test(k) && /^(error|fail|failed|failure|denied|forbidden)$/i.test(String(v))) || no(v, deep + 1));
    if (status >= 300) return !/(^|[^a-z])((log|sign)[-_]?(in|on)|auth|sso|sessions?|password)([^a-z]|$)|התחבר/i.test(decodeURIComponent((headers.location ?? '').replace(/^\w+:\/\/[^/]+/, '')));
    return !no(came.answer, 0) && !/<input\b[^>]*\btype\s*=\s*["']?password/i.test(came.html ?? '');
  };
  /* What came back: which numbers it shows, which of ours are seen in it with their mark, and what an act of the check has made or erased. `coming`: what stands in it, as soon as it is there */
  const hear = (said, got, coming) => {
    const { url, status } = got, origin = originOf(url), keep = (row, at = origin) => ux.say(row, at);
    said.answered = Date.now();
    /* "the same thing, over there": nothing was done here yet, and what it leads to is judged by itself */
    if ([307, 308].includes(status)) return Promise.resolve();
    if (!status || status >= 400) {
      /* what the product did not take was not made. Where it fell, or was too slow for itself, nobody knows */
      if (said.went) keep(said.erases ? { over: said.went, status } : { answers: said.went, status, ...(status >= 400 && status < 500 && status !== 408 ? { refused: status } : {}) });
      return said.went ? ux.write() : Promise.resolve();
    }
    const earlier = [...ux.making], reads = [...ux.reads].filter(([, tick]) => tick < said.tick).map(([read]) => read);
    /* an act has its line as soon as it can: an answer to it that does not end says nothing of a number */
    const read = (said.went ? Promise.race([coming, pause(20000).then(() => ({}))]) : coming).then((came) => {
      const { ids = [], taken = [] } = said.readOf?.(came, []) ?? {};
      learn(ids, said, came);
      /* a phone of the check that stands on somebody before anything was made: a real customer has it */
      if (said.tick < (ux.madeAt[origin] ?? ux.places[origin].madeAt ?? Infinity)) for (const v of taken) keep({ taken: v });
      return came;
    });
    ux.reads.set(read, said.tick);
    const making = !said.went ? Promise.resolve() : Promise.all([read, Promise.race([Promise.all(reads), pause(3000)])]).then(([came]) => {
      if (said.erases) keep(isDone(status, got.headers, came) ? { erased: said.record.id, path: said.record.path, key: said.record.key } : { over: said.went, status });
      else {
        const row = { answers: said.went, status, ...(said.kind === 'made' ? { made: said.what } : {}), ...numberOf(said, got, came) };
        keep(row);
        /* nobody told its number: the next list may */
        if (row.made && !row.also.length && said.thing) ux.waiting.push({ origin, made: row.made, path: row.path, kind: said.thing, tick: said.tick, went: said.went, row: { ...row, ...said.typed } });
      }
      return ux.write();
    });
    if (said.went) ux.making.add(making);
    const work = Promise.all([read, making, ...earlier]).then(([came]) => {
      const wanted = ux.full || said.newIn ? [] : ux.waiting.filter((w) => w.origin === origin && w.tick < said.tick).map((w) => ({ kind: w.kind, path: w.path, since: w.row.since, loose: w.row.loose, names: w.row.names, days: w.row.days, before: knownBefore(w.tick), of: w }));
      const { seen = [], denied = [], proven = [], facts = [], found = [] } = said.erases ? {} : said.readOf?.({ ...came, made: !!said.newIn, wanted }, [...ux.places[origin].mine ?? [], ...ux.places[origin].left ?? []]) ?? {};
      for (const { id, key, path, of } of found) {
        if (!ux.waiting.includes(of.of)) continue;
        ux.waiting.splice(ux.waiting.indexOf(of.of), 1);
        keep({ numbers: of.of.made, from: of.of.path, act: of.of.went, path, id, also: [{ key, id }] });
      }
      for (const m of denied) if (!m.gone) keep({ denied: m.id, key: m.key, path: m.path, why: m.why });
      for (const m of facts) keep({ about: m.id, key: m.key, path: m.path, customer: m.customer, around: m.around, ...(m.at ? { stood: m.at } : {}) });
      for (const m of proven) keep({ proven: m.id, key: m.key, path: m.path });
      for (const m of seen) keep({ seen: m.id, key: m.key, path: m.path, asked: said.asked });
      /* the page stands at one address and its records at another: what one of them shows to be somebody else's is nobody's to touch at the other either */
      if (!said.newIn && !said.erases) for (const [other, place] of Object.entries(ux.places)) {
        if (other === origin || !place.mine?.length) continue;
        for (const m of verdictOf({ method: 'GET', url, headers: {}, body: '' }, place).readOf?.(came, place.mine).denied ?? []) keep({ denied: m.id, key: m.key, path: m.path, why: m.why }, other);
      }
      return ux.write();
    }).catch(() => undefined).finally(() => { ux.reads.delete(read); ux.making.delete(making); ux.open.delete(said); });
    /* what takes long is not waited for by those who only want to go on, and is heard all the same */
    const soon = Promise.race([work, pause(3000)]).finally(() => ux.reading.delete(soon));
    ux.reading.add(soon);
    return work;
  };
  /* no answer came: an erasing may have come through all the same, and of a record nobody knows whether it was made, which is how it stands in the book already */
  const hearNothing = (said, url) => { said.answered = Date.now(); if (said.erases) ux.say({ over: said.went, status: 0 }, originOf(url)); ux.write().catch(() => undefined); };
  Object.assign(ux, { hear, hearNothing, opened });
  context.on('response', (response) => {
    const request = response.request(), origin = originOf(request.url());
    /* where an answer leads goes past the route above, and the last look judged it: what it shows counts as well */
    const led = () => { const at = request.redirectedFrom() && ux.places[origin]?.level !== 'trial' ? ux.hops.findIndex((h) => h.key === `${request.method()} ${request.url().replace(/#.*$/, '')}`) : -1; return at < 0 ? null : ux.hops.splice(at, 1)[0].said; };
    const said = verdicts.get(request) ?? led();
    verdicts.delete(request);
    /* what makes or erases was heard at the last look already, before the page had it, but for what comes bit by bit */
    if (!said?.go || (said.went && !said.beside) || !ux.places[origin] || ux.places[origin].level === 'space') return;
    const type = response.headers()['content-type'] ?? '';
    if (response.status() >= 300 || !/json|text\/(html|plain)/.test(type)) ux.open.delete(said); else said.came = true;
    hear(said, { url: request.url(), status: response.status(), headers: response.headers(), referer: request.headers().referer }, opened(type, () => response.json(), () => response.text()));
  });

  context.on('request', (request) => {
    const now = Date.now();
    const times = (ux.seen.get(key(request)) ?? []).filter((t) => now - t < 15000);
    times.push(now);
    ux.seen.set(key(request), times);
    ux.pending.set(request, now);
  });
  /* An address that did not give what was asked of it, or was held: the paper does not ask there again. And what goes wrong on a sheet of paper, which has no address of its
     own and so gets no letters from most places, is no word of the page */
  ux.failed = new Set(); ux.sheets = new WeakSet();
  const onPaper = (request) => { try { return ux.sheets.has(request.frame().page()); } catch { return false; } };
  const gave = (url, well) => { if (well) ux.failed.delete(url); else if (ux.failed.size < 5000) ux.failed.add(url); };
  const ended = (request, failed) => {
    if (failed) gave(request.url(), false);
    const from = ux.pending.get(request), said = verdicts.get(request);
    ux.pending.delete(request);
    if (failed) { ux.open.delete(said); if (said?.erases && said.went && !said.answered) hearNothing(said, request.url()); }
    if (!inside(request.url()) || onPaper(request)) return;
    if (failed && verdicts.has(request) && !verdicts.get(request).go) return;
    if (failed && !/ERR_ABORTED/.test(request.failure()?.errorText ?? '')) say(`failed: ${key(request)} ${request.failure()?.errorText ?? ''}`);
    if (from && Date.now() - from > 2000) say(`slow ${((Date.now() - from) / 1000).toFixed(1)}s: ${key(request)}`);
  };
  context.on('requestfinished', (request) => ended(request, false));
  context.on('requestfailed', (request) => ended(request, true));
  /* whole pages of a real place, and a place that asks to slow down, or to prove that somebody is human */
  context.on('response', (response) => {
    const request = response.request(), origin = originOf(request.url()), headers = response.headers(), at = ux.places[origin]?.level;
    if (!at || at === 'trial') return;
    if (request.isNavigationRequest() && !request.redirectedFrom()) ux.pages.set(origin, (ux.pages.get(origin) ?? 0) + 1);
    if (response.status() === 429 || headers['cf-mitigated'] === 'challenge') ux.slow.set(origin, Number(headers['retry-after']) || 0);
  });
  context.on('response', (response) => gave(response.url(), response.status() < 400));
  context.on('response', (response) => { if (response.status() >= 400 && inside(response.url()) && !onPaper(response.request())) say(`${response.status()} ${key(response.request())}`); });
  /* A saving that the server refused (500 and above), with the moment at which it was asked for: a program that walks counts it to its step. Counting of visitors is no saving */
  context.on('response', (response) => {
    const request = response.request();
    if (response.status() < 500 || ['GET', 'HEAD', 'OPTIONS'].includes(request.method()) || request.resourceType() === 'ping' || !inside(response.url()) || onPaper(request) || ux.fell.length >= 200) return;
    if (/\/(analytics|telemetry|metrics|beacons?|tracking|track|sentry|otlp|rum|monorail|pixel|csp-reports?|_log|[gj]\/collect)(\/|$)/i.test(new URL(response.url()).pathname)) return;
    ux.fell.push({ at: ux.pending.get(request) ?? Date.now(), status: response.status() });
  });
  context.on('console', (message) => { if (message.type() === 'error' && !message.text().startsWith('Failed to load resource') && !ux.sheets.has(message.page())) say(`console: ${message.text()}`); });
  context.on('weberror', (error) => say(`page error: ${error.error().message}`));
  /* who gives no place to keep them in (the quick look) takes its downloads by itself */
  if (stash) {
    context.on('page', downloads);
    downloads(page);
  }
  /* with a window a file that is only shown is no download: the browser's own viewer fetches it, and what it was given is kept */
  let shown = 'file.pdf';
  if (stash) context.on('response', async (response) => {
    if (!/^application\/pdf/i.test(response.headers()['content-type'] ?? '')) return;
    const url = response.url();
    if (!url.startsWith('chrome-extension:')) { shown = `${url.split(/[?#]/)[0].split('/').pop() || 'file'}`.replace(/(\.pdf)?$/i, '.pdf'); return; }
    const bytes = await response.body().catch(() => null);
    if (!bytes?.subarray(0, 5).toString().startsWith('%PDF-')) return;
    ux.files.push({ name: shown, how: 'tab', data: bytes.toString('base64') });
  });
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

/**
 * What in this document somebody could draw a signature in: a canvas, a drawing that listens to a finger or a mouse, or an empty box that does. What is slid, moved or pressed
 * listens too, and is none. With `pen`, { pad, box, points }: at which of these points of the window a pen that is put down meets that pad, and nothing that lies over it.
 */
export function padsHere(pen) {
  const CONTROL = 'a[href], button, input, select, textarea, label, summary, [role=button], [role=link], [role=slider], [role=textbox], [contenteditable=""], [contenteditable=true], [draggable=true]';
  const up = (el) => el.parentElement ?? el.getRootNode().host ?? null;
  const holds = (a, b) => { for (let at = b; at; at = at.parentNode ?? at.host) if (at === a) return true; return false; };
  /* a listener that a page or a library put there: as a property, or under a name of the library's own */
  const hears = (el, ...kinds) => {
    const props = Object.entries(el).find(([key]) => key.startsWith('__reactProps'))?.[1] ?? {};
    return kinds.some((kind) => el[`on${kind}`] || el[`$$${kind}`] || el[`__${kind}`] || Object.keys(props).some((name) => name.toLowerCase() === `on${kind}` && props[name]));
  };
  const listens = (el) => !!window.__uxDraws?.has(el) || hears(el, 'pointerdown', 'mousedown', 'touchstart');
  /* two that lie one on the other are one thing to the eye: the layers of a drawing, and what holds them */
  const same = (a, b) => { const [r, q] = [a.getBoundingClientRect(), b.getBoundingClientRect()]; return ['left', 'top', 'right', 'bottom'].every((side) => Math.abs(r[side] - q[side]) <= 12); };
  const edge = (el) => !el || el.matches('html, body');

  if (pen) {
    const { pad, box, points } = pen, r = pad.getBoundingClientRect();
    if (!pad.isConnected || !pad.checkVisibility({ visibilityProperty: true })) return points.map(() => false);
    let whole = pad;
    while (!edge(up(whole)) && same(up(whole), pad)) whole = up(whole);
    const hand = (el) => getComputedStyle(el).cursor === 'pointer', pressed = (el) => el.matches(CONTROL) || hears(el, 'click') || (hand(el) && !hand(whole)) || (listens(el) && !same(el, pad));
    return points.map((point) => {
      const x = point.x - box.x + r.left, y = point.y - box.y + r.top;
      let hit = document.elementFromPoint(x, y);
      while (hit?.shadowRoot) {
        const inner = hit.shadowRoot.elementFromPoint(x, y);
        if (!inner || inner === hit) break;
        hit = inner;
      }
      if (!hit || x < r.left - 1 || x > r.right + 1 || y < r.top - 1 || y > r.bottom + 1) return false;
      /* the pad lets the pen through to what it stands in */
      if (holds(hit, pad)) return true;
      const layer = hit.closest('canvas, svg');
      if (layer && same(layer, pad) && !layer.closest(CONTROL)) return true;
      if (!holds(whole, hit)) return false;
      for (let at = hit; at !== whole && at !== pad; at = up(at)) if (pressed(at)) return false;
      return true;
    });
  }

  const roots = [document];
  for (let i = 0; i < roots.length; i += 1) for (const el of roots[i].querySelectorAll('*')) if (el.shadowRoot) roots.push(el.shadowRoot);
  const areaOf = (el) => { const r = el.getBoundingClientRect(); return r.width * r.height; };
  /* a drawing that nobody listens to is a picture */
  const isHeard = (svg) => { for (let at = svg; !edge(at) && areaOf(at) <= 2 * areaOf(svg); at = up(at)) if (listens(at)) return true; return false; };
  const isBox = (el, r) => listens(el) && r.height >= 80 && !el.matches('html, body') && !el.querySelector(`${CONTROL}, img, video, iframe`) && !/[\p{L}\p{N}]/u.test(el.innerText ?? '') && !/grab|pointer|move|resize/.test(getComputedStyle(el).cursor);
  return roots.flatMap((root) => [...root.querySelectorAll('*')]).filter((el) => {
    const r = el.getBoundingClientRect(), svg = el.localName === 'svg' && !el.ownerSVGElement;
    /* a drawing of the size of an icon is none */
    if (r.width < 100 || r.height < 40 || el.closest(CONTROL) || !el.checkVisibility({ visibilityProperty: true })) return false;
    return el.localName === 'canvas' || (svg ? isHeard(el) : isBox(el, r));
  });
}

/**
 * The text without the secret. A value of under four signs stands in half the numbers of a page, so it is hidden only where it stands as a word of its own. One sign is not
 * hidden at all: the place where it was hidden would say which it is.
 */
export function hideSecret(text, secret) {
  if ([...secret].length < 2) return text;
  const forms = [secret, encodeURIComponent(secret)];
  if ([...secret].length >= 4) return forms.reduce((out, form) => out.split(form).join('[hidden]'), text);
  return forms.reduce((out, form) => out.replace(new RegExp(`(?<![\\p{L}\\p{N}])${form.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'gu'), '[hidden]'), text);
}

/**
 * The keys of a pad in this document that bear this sign: none, one, or several that cannot be told apart. A key is something that is pressed, is seen now, and whose own words,
 * or name for a machine, are exactly the sign. It is of a pad where keys of at least five other digits stand in the document: a lone "5" of a later page is no key. Of several,
 * the one is taken whose smallest box with those digits lies inside the box of every other. With no sign: every sign that the keys here bear.
 */
export function padKeys(sign) {
  const CONTROL = 'a[href], button, input[type=button], input[type=submit], input[type=reset], summary, label, [role=button], [role=menuitem], [role=option], [role=gridcell]';
  const up = (el) => el.parentElement ?? el.getRootNode().host ?? null;
  const holds = (a, b) => { for (let at = b; at; at = at.parentNode ?? at.host) if (at === a) return true; return false; };
  const bare = (text) => {
    const all = String(text ?? '').replace(/[\s\u00ad\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ''), [, digit, under] = /^(\d)(\+|\p{L}{2,5})$/u.exec(all) ?? [];
    if (!digit) return all;
    /* "2 ABC", the key of a telephone: the letters under a digit follow one another in the ABC, and those of "2 days" do not */
    const codes = [...under.toUpperCase()].map((c) => c.codePointAt(0));
    return new Set(codes).size === codes.length && Math.max(...codes) - Math.min(...codes) <= codes.length ? digit : all;
  };
  const hand = (el) => !!el && getComputedStyle(el).cursor === 'pointer';
  const pressed = (el) => {
    const props = Object.entries(el).find(([key]) => key.startsWith('__reactProps'))?.[1] ?? {};
    return el.matches(CONTROL) || ['click', 'pointerdown', 'mousedown', 'touchstart'].some((kind) => el[`on${kind}`] || el[`$$${kind}`] || el[`__${kind}`])
      || Object.keys(props).some((name) => /^on(click|pointerdown|mousedown|touchstart)$/i.test(name) && props[name]) || !!window.__uxDraws?.has(el) || (hand(el) && !hand(up(el)));
  };
  const hitAt = (x, y) => {
    let hit = document.elementFromPoint(x, y);
    while (hit?.shadowRoot) {
      const inner = hit.shadowRoot.elementFromPoint(x, y);
      if (!inner || inner === hit) break;
      hit = inner;
    }
    return hit;
  };
  const roots = [document];
  for (let i = 0; i < roots.length; i += 1) for (const el of roots[i].querySelectorAll('*')) if (el.shadowRoot) roots.push(el.shadowRoot);
  const keys = [];
  for (const el of roots.flatMap((root) => [...root.querySelectorAll('*')])) {
    const names = [el.getAttribute('aria-label'), el.matches('input') ? el.value : el.innerText].map(bare).filter((name) => [...name].length === 1);
    if (names.length && pressed(el) && el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) keys.push({ el, names });
  }
  /* a key and what stands inside it are one */
  const outer = keys.filter((key) => !keys.some((other) => other !== key && holds(other.el, key.el) && key.names.every((name) => other.names.includes(name))));
  if (sign === null) return outer.flatMap((key) => key.names);
  const digits = [...new Set(outer.flatMap((key) => key.names))].filter((name) => /^\d$/.test(name) && name !== sign);
  if (digits.length < 5) return [];
  const seen = outer.filter(({ el, names }) => {
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (!names.includes(sign) || r.width < 2 || r.height < 2 || x < 0 || y < 0 || x >= innerWidth || y >= innerHeight || el.matches(':disabled, [aria-disabled=true]')) return false;
    const hit = hitAt(x, y);
    return !!hit && holds(el, hit);
  });
  if (seen.length < 2) return seen.map((key) => key.el);
  const boxOf = (el) => { let at = up(el); while (up(at) && !digits.every((d) => outer.some((key) => key.names.includes(d) && holds(at, key.el)))) at = up(at); return at; };
  const boxes = seen.map(({ el }) => ({ el, box: boxOf(el) }));
  const inner = boxes.find((one) => boxes.every((other) => other === one || (other.box !== one.box && holds(other.box, one.box))));
  return inner ? [inner.el] : boxes.map((one) => one.el);
}

/**
 * Marks whatever shows a secret, so that the picture covers it. A secret of one sign is not looked for, and one of under four only as a word of its own: a cover on every "4"
 * blacks out the page, and on the keys of a pad it says which. With `echo`, a pad was pressed just now: what shows the beginning of the code is covered too, also sign by sign.
 */
export function markSecrets({ secrets, focused, echo }) {
  const roots = [document];
  for (let i = 0; i < roots.length; i += 1) for (const el of roots[i].querySelectorAll('*')) if (el.shadowRoot) roots.push(el.shadowRoot);
  if (focused) {
    let at = document.activeElement;
    while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement;
    at?.setAttribute('data-ux-secret', '');
  }
  if (!secrets.length) return;
  const has = (text) => secrets.some((s) => {
    if ([...s].length >= 4) return String(text).includes(s);
    return [...s].length > 1 && new RegExp(`(?<![\\p{L}\\p{N}])${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'u').test(String(text));
  });
  /* one box to a sign: none of them holds the code, and what stands around them does */
  const boxed = (el) => {
    if (!el.children.length || el.matches('html, body') || el.querySelector('button, a[href], input, select, textarea, [role=button]')) return false;
    const shown = String(el.textContent).replace(/[\s•●*_·-]/g, '');
    return secrets.some((s) => [...s].length >= 4 && shown === s) || (!!echo && [...shown].length > 1 && echo.startsWith(shown));
  };
  for (const root of roots) {
    for (const el of root.querySelectorAll('*')) {
      const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join('');
      if (has(own) || (typeof el.value === 'string' && has(el.value)) || boxed(el) || (!!echo && [...own.trim()].length > 1 && echo.startsWith(own.trim()))) el.setAttribute('data-ux-secret', '');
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
  /* A window of the system that opens in the middle leaves the answer of an act empty, and the act goes on when the window was answered. Nobody hears it any more then, nor
     one after which another began: it does nothing more on the page and empties nothing, and what it heard of waits for the next one */
  const mine = ux.turn = (ux.turn ?? 0) + 1;
  ux.asking ??= new WeakSet();
  if (!ux.asking.has(page)) { ux.asking.add(page); page.on('dialog', () => { if (ux.at === page) ux.asked = ux.turn; }); }
  ux.at = page;
  /* what a page that a press led to sends as it loads belongs to that press. One that is opened by its address (coming in, anew, back) sends by itself */
  if (['tap', 'click', 'key', 'sign', 'pad', 'choose'].includes(order.kind)) ux.byPress = true;
  else if (['reload', 'back', 'record'].includes(order.kind)) ux.byPress = false;
  const unheard = () => ux.asked === mine || ux.turn !== mine;
  /* what is allowed is read anew for each act: what others of this check made meanwhile, and what the lead opened or closed */
  if (order.places) { ux.places = order.places; ux.space?.take(order.places, order.inside, {}, order.insideTo); }
  await ux.write().catch(() => undefined);
  const hidden = (text) => ux.secrets.reduce((out, s) => fns.hideSecret(out, s), String(text));
  /* What a pad sends at each press holds one sign. In what was heard until the next telling, every sign that the pad offers is starred where it stands alone: were the signs
     of the code starred and no others, the stars would say which they are */
  const clean = (text) => (ux.padSigns ?? []).reduce((out, sign) => [sign, encodeURIComponent(sign)].reduce((t, form) => t.replace(new RegExp(`(?<![\\p{L}\\p{N}])${form.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'gu'), '*'), out), hidden(text));
  const sentOut = () => ux.sent.splice(0).map((s) => ({ ...s, what: clean(s.what), ...(s.fields ? { fields: s.fields.map(clean) } : {}) }));
  /* the lines of the book are taken along only where they could not be written beside the door */
  const drained = async (more = () => ({})) => {
    /* a file that is still coming is waited for once and told once: one that never ends would hold up whatever comes after it */
    const coming = [...ux.saving.keys()].filter((work) => !ux.late.has(work));
    if (coming.length) await Promise.race([Promise.all(coming), new Promise((done) => { setTimeout(done, 8000); })]);
    const lost = await ux.write().then(() => false, () => true);
    for (const work of coming) if (ux.saving.has(work) && !ux.late.has(work)) { ux.late.add(work); ux.told.push(`coming ${ux.saving.get(work)}`); }
    if (unheard()) return {};
    return { ...more(), files: order.kind === 'drain' ? [] : ux.files.splice(0), sent: sentOut(), made: lost ? ux.made.splice(0) : [], read: lost ? ux.fresh.splice(0, 5000) : [], pages: [...ux.pages].splice(0), slow: [...ux.slow].splice(0), ...ux.space?.drain(), ...(ux.pages.clear(), ux.slow.clear(), {}) };
  };
  if (order.kind === 'drain') {
    /* before an end: what is on its way is waited for a little, so that what was held of it is told */
    for (const until = Date.now() + (order.rest ?? 0); Date.now() < until && [...ux.pending.keys()].some((request) => request.method() !== 'GET');) await context.pages().at(-1).waitForTimeout(100);
    await Promise.race([Promise.all(ux.reading), new Promise((done) => { setTimeout(done, 3000); })]);
    return await drained();
  }
  let tab = context.pages().at(-1);
  /* as many as the last act that was heard told of: one that opened after a window of the system was answered is new to the person all the same */
  const tabsBefore = ux.tabs ?? context.pages().length;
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
    await fileFields(groups, size);
    return { groups };
  }

  /* The words that the browser itself writes on a field for a file (its button, and "no file" or the name) are in no node that the page can read, and
     differ with the language of the browser: they are asked of the browser, with where each is drawn. A field that is not seen gives none. */
  async function fileFields(groups, size) {
    /* a frame of another site is drawn by a process of its own, and is asked by itself */
    const asked = [{ target: tab, at: { x: 0, y: 0 } }];
    for (const frame of tab.frames().slice(1, 30)) asked.push({ target: frame, at: null });
    for (const { target, at: given } of asked) {
      const session = await quiet(context.newCDPSession(target), null);
      if (!session) continue;
      let at = given;
      if (!at) {
        const element = await quiet(target.frameElement(), null), box = element && await quiet(element.boundingBox(), null);
        if (box) {
          const inset = await element.evaluate((el) => ({ x: el.clientLeft, y: el.clientTop }));
          at = { x: box.x + inset.x, y: box.y + inset.y };
        }
      }
      const tree = at && await quiet(session.send('DOM.getDocument', { depth: -1, pierce: true }), null);
      const fields = [], nodes = tree ? [tree.root] : [];
      while (nodes.length) {
        const node = nodes.pop();
        const type = node.nodeName === 'INPUT' && node.attributes?.findIndex((a, i) => i % 2 === 0 && a === 'type');
        if (node.nodeName === 'INPUT' && type >= 0 && node.attributes[type + 1].toLowerCase() === 'file') fields.push(node);
        else nodes.push(...[...node.children ?? [], ...node.shadowRoots ?? [], ...(node.contentDocument ? [node.contentDocument] : [])].reverse());
      }
      for (const field of fields.slice(0, 30)) {
        const quad = async (nodeId) => (await quiet(session.send('DOM.getContentQuads', { nodeId }), null))?.quads[0];
        const outer = (await quiet(session.send('DOM.getBoxModel', { nodeId: field.nodeId }), null))?.model.border;
        if (!outer) continue;
        const parts = [];
        for (const part of field.shadowRoots?.[0]?.children ?? []) {
          const value = part.attributes?.indexOf('value') ?? -1;
          const text = value >= 0 ? part.attributes[value + 1] : (part.children ?? []).map((c) => c.nodeValue).join('');
          const q = text.trim() && await quad(part.nodeId);
          if (!q) continue;
          const xs = [q[0], q[2], q[4], q[6]], ys = [q[1], q[3], q[5], q[7]];
          const x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
          parts.push({ text, box: [x, y, w, h], middle: [x + w / 2 - outer[0], y + h / 2 - outer[1]] });
        }
        const object = parts.length && (await quiet(session.send('DOM.resolveNode', { nodeId: field.nodeId }), null))?.object;
        if (!object) continue;
        const said = (await quiet(session.send('Runtime.callFunctionOn', { objectId: object.objectId, returnByValue: true, arguments: [{ value: parts.map((p) => p.middle) }], functionDeclaration: String(fileFieldSeen) }), null))?.result.value;
        if (!said) continue;
        parts.forEach(({ text, box: [x, y, w, h] }, i) => {
          const left = x + at.x, top = y + at.y;
          if (!said.seen[i] || left < 0 || top < 0 || left >= size.width || top >= size.height) return;
          groups.push({ text, boxes: Array.from({ length: text.length }, () => [left, top, w, h]), beside: said.beside });
        });
      }
      await quiet(session.detach());
    }
  }

  /* in the page, on the field: which of those places shows it (nothing lies over it, and it is not cut away), and the words that stand beside it */
  function fileFieldSeen(middles) {
    if (!this.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || this.closest('[data-ux-secret]')) return null;
    const own = this.getBoundingClientRect();
    const seen = middles.map(([dx, dy]) => {
      let el = this, x = own.left + dx, y = own.top + dy;
      for (;;) {
        if (el.getRootNode().elementFromPoint(x, y) !== el) return false;
        /* out of a shadow tree, and out of a frame whose page may be read */
        const root = el.getRootNode(), frame = root.host ? null : el.ownerDocument.defaultView.frameElement;
        if (root.host) el = root.host;
        else if (frame) {
          const r = frame.getBoundingClientRect();
          x += r.left + frame.clientLeft;
          y += r.top + frame.clientTop;
          el = frame;
        } else return true;
      }
    });
    const tidy = (text) => String(text ?? '').replace(/\s+/g, ' ').trim();
    const holds = (node) => node === this || node.contains(this);
    const by = this.getAttribute('aria-labelledby');
    let beside = tidy([...this.labels ?? []].map((l) => [...l.childNodes].filter((n) => !holds(n)).map((n) => n.textContent).join(' ')).join(' ')) || tidy(this.getAttribute('aria-label'))
      || tidy(by?.split(/\s+/).map((id) => this.getRootNode().getElementById?.(id)?.textContent ?? '').join(' '));
    for (let node = this.previousSibling, n = 0; !beside && node && n < 4; node = node.previousSibling, n += 1) {
      if (node.nodeType === 1 && node.matches('input, select, textarea, button')) break;
      beside = tidy(node.textContent);
    }
    return { seen, beside: (beside || tidy(this.title)).slice(-80) };
  }

  /* The signature: the box by the words or at the point, brought into the window, and the line drawn in it as a finger or a mouse would */
  async function sign() {
    const view = tab.viewportSize(), found = [];
    for (const frame of tab.frames().slice(0, 30)) {
      const list = await quiet(frame.evaluateHandle(fns.padsHere, null), null);
      if (!list) continue;
      for (const item of (await quiet(list.getProperties(), new Map())).values()) {
        const el = item.asElement(), box = el && await quiet(el.boundingBox(), null);
        if (box && box.x < view.width && box.x + box.width > 0) found.push({ el, box, frame, drawing: await quiet(el.evaluate((node) => /^(canvas|svg)$/.test(node.localName)), false) });
      }
    }
    const away = ({ x, y }, box) => Math.hypot(Math.max(box.x - x, 0, x - box.x - box.width), Math.max(box.y - y, 0, y - box.y - box.height));
    /* A canvas or a drawing first, and a box that only listens where there is none. One that is as large as the window is a background more often than a box to sign in: it is
       taken when there is nothing else */
    const rank = (point, { box, drawing }) => (box.width >= view.width * 0.95 && box.height >= view.height * 0.9 ? 10_000 : 0) + (drawing ? 0 : 1000) + away(point, box);
    const chosen = new Set();
    for (const point of order.near) {
      const near = found.filter((pad) => away(point, pad.box) <= (order.exact ? 0 : 320)).sort((a, b) => rank(point, a) - rank(point, b) || a.box.width * a.box.height - b.box.width * b.box.height);
      if (near.length) chosen.add(near[0]);
    }
    if (chosen.size === 0) { result.pad = false; return; }
    if (chosen.size > 1) { result.pads = [...chosen].map(({ box }) => ({ x: box.x + box.width / 2, y: box.y + Math.min(box.height, view.height) / 2 })); return; }
    let [{ el, box, frame: home }] = [...chosen];
    if (box.y < 0 || box.y + box.height > view.height || box.x < 0 || box.x + box.width > view.width) {
      await quiet(el.evaluate((node) => node.scrollIntoView({ block: 'center', inline: 'nearest' })));
      await tab.waitForTimeout(300);
      box = await quiet(el.boundingBox(), box);
    }
    const left = Math.max(box.x, 0), top = Math.max(box.y, 0), width = Math.min(box.x + box.width, view.width) - left, height = Math.min(box.y + box.height, view.height) - top;
    const edge = { x: Math.max(4, width * 0.06), y: Math.max(4, height * 0.08) };
    const strokes = order.strokes.map((stroke) => stroke.map(([x, y]) => ({ x: left + edge.x + x * (width - 2 * edge.x), y: top + edge.y + y * (height - 2 * edge.y) })));
    /* at which of these points the pen would meet the pad now, in its own document and through every frame around it */
    const meets = async (points) => {
      const now = await quiet(el.boundingBox(), null);
      let on = now ? await quiet(home.evaluate(fns.padsHere, { pad: el, box: now, points }), []) : [];
      for (let frame = home; frame.parentFrame(); frame = frame.parentFrame()) {
        const holder = await quiet(frame.frameElement(), null), around = holder && await quiet(holder.boundingBox(), null);
        const free = around ? await quiet(holder.evaluate((node, { box: at, points: list }) => { const r = node.getBoundingClientRect(); return list.map((p) => node.getRootNode().elementFromPoint(p.x - at.x + r.left, p.y - at.y + r.top) === node); }, { box: around, points }), []) : [];
        on = on.map((is, i) => is && !!free[i]);
      }
      return on;
    };
    const finger = order.touch ? await context.newCDPSession(tab) : null;
    const touch = (type, point) => finger.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] });
    let drawn = 0, why = null;
    for (const stroke of strokes) {
      if (unheard()) { why = 'window'; break; }
      /* what stands under the pen is looked at anew each time: the page may have gone on with the stroke before. The pen begins on the pad and is lifted on it */
      const on = await meets(stroke), [first, ...rest] = stroke.slice(0, on.lastIndexOf(true) + 1);
      if (!on[0]) { why = 'over'; break; }
      drawn += 1;
      if (finger) await touch('touchStart', first);
      else { await tab.mouse.move(first.x, first.y); await tab.mouse.down(); }
      /* a pad takes its points at its own pace: they are not given all at once */
      for (const point of rest) {
        if (unheard()) break;
        await (finger ? touch('touchMove', point) : tab.mouse.move(point.x, point.y));
        await tab.waitForTimeout(12);
      }
      await (finger ? touch('touchEnd') : tab.mouse.up());
      await tab.waitForTimeout(80);
    }
    if (finger) await quiet(finger.detach());
    /* it is told like a word of the page, so that it is not lost where a window of the system took the answer of this act */
    if (drawn) ux.told.push(`signed ${JSON.stringify({ x: left + width / 2, y: top + height / 2, width: box.width, height: box.height, drawn, of: strokes.length, why })}`);
    result.pad = drawn ? true : 'covered';
  }

  /* Where in the window a press would meet the key with this sign, through every frame around it: a point for each that there is */
  async function keysAt(sign) {
    const view = tab.viewportSize(), points = [];
    for (const home of tab.frames().slice(0, 30)) {
      const list = await quiet(home.evaluateHandle(fns.padKeys, sign), null);
      if (!list) continue;
      for (const item of (await quiet(list.getProperties(), new Map())).values()) {
        const el = item.asElement(), box = el && await quiet(el.boundingBox(), null);
        if (!box) continue;
        const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
        let free = point.x >= 0 && point.y >= 0 && point.x < view.width && point.y < view.height;
        for (let frame = home; free && frame.parentFrame(); frame = frame.parentFrame()) {
          const holder = await quiet(frame.frameElement(), null), around = holder && await quiet(holder.boundingBox(), null);
          free = !!around && await quiet(holder.evaluate((node, { at, p }) => { const r = node.getBoundingClientRect(); return node.getRootNode().elementFromPoint(p.x - at.x + r.left, p.y - at.y + r.top) === node; }, { at: around, p: point }), false);
        }
        if (free) points.push(point);
      }
    }
    return points;
  }

  /* The code on a pad of buttons, one press after the other. The page is looked at anew before each: it may be drawn again, and in another order. Nothing that is told says which sign */
  async function pressPad() {
    const { signs } = order;
    ux.secrets.push(signs.join(''));
    const offered = await Promise.all(tab.frames().slice(0, 30).map((frame) => quiet(frame.evaluate(fns.padKeys, null), [])));
    ux.padSigns = [...new Set([...'0123456789', ...offered.flat()])];
    let pressed = 0, why = '';
    for (const sign of new Set(signs)) if ((await keysAt(sign)).length > 1) why = 'twice';
    /* that the pad was used, for the list of what nobody did: by the key that stands first on it, whatever the code is */
    const [first] = why ? [] : await keysAt(offered.flat()[0]), pad = first && fns.controlsHere && await controlsIn(first);
    for (const sign of why ? [] : signs) {
      if (unheard()) { why = 'window'; break; }
      const points = await keysAt(sign);
      if (points.length !== 1) { why = points.length ? 'twice' : 'missing'; break; }
      started = Date.now();
      await quiet(order.touch ? tab.touchscreen.tap(points[0].x, points[0].y) : tab.mouse.click(points[0].x, points[0].y));
      pressed += 1;
      /* as long as a person takes to find the next key, and as long as the page is busy with this one */
      for (let shape = '', since = Date.now(); !unheard() && Date.now() - started < 3000;) {
        await tab.waitForTimeout(100).catch(() => undefined);
        tab = context.pages().at(-1);
        const now = await quiet(tab.evaluate(() => `${document.readyState} ${document.body?.innerText.length} ${document.body?.getElementsByTagName('*').length}`), String(Date.now()));
        if (now !== shape) { shape = now; since = Date.now(); }
        if (![...ux.pending].some(([request, from]) => from >= started && own(request)) && Date.now() - since >= 250 && !now.startsWith('loading')) break;
      }
    }
    /* the key that was pressed last stays lit under the pointer and the cursor, and the picture would show which it was */
    if (pressed && !unheard()) {
      await quiet(tab.mouse.move(0, 0));
      await each(() => { let at = document.activeElement; while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement; if ([...(at?.innerText ?? at?.value ?? '').trim()].length === 1 || at?.getAttribute('aria-label')?.length === 1) at.blur(); });
    }
    if (pressed && pad?.hit) (ux.acted ??= []).push({ how: 'tap', url: pad.url, hit: pad.hit, windows: pad.windows });
    /* told like a word of the page, so that it is not lost where a window of the system took the answer of this act */
    ux.told.push(`padded ${JSON.stringify({ pressed, of: signs.length, why })}`);
  }

  /* What can be used here, and which of it an act is on, for the list of what nobody did (acts.mjs). It is only read, and a page that cannot be asked is let be. What was
     acted on waits in the memory of this browser like a word of the page: where a window of the system takes the answer of this act, the next one tells it */
  const controlsIn = async (ask) => {
    const all = { url: tab.url(), controls: [], windows: [], hit: null };
    for (const frame of tab.frames().slice(0, 8)) {
      let own = ask;
      if (frame.parentFrame()) {
        const holder = await quiet(frame.frameElement(), null), box = holder && await quiet(holder.boundingBox(), null);
        if (!box) continue;
        if (ask?.x !== undefined) own = { x: ask.x - box.x, y: ask.y - box.y };
      }
      const got = await quiet(frame.evaluate(fns.controlsHere, own), null);
      if (!got) continue;
      all.controls.push(...got.controls);
      all.windows.push(...got.windows);
      all.hit ??= got.hit ?? null;
    }
    /* a secret may be shown back by the product, also on a button */
    const safe = (v) => (typeof v === 'string' ? hidden(v) : Array.isArray(v) ? v.map(safe) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, safe(x)])) : v);
    return ux.secrets.length ? safe(all) : all;
  };
  const actOn = async (how, ask, more) => { if (!fns.controlsHere) return; const { hit, windows, url } = await controlsIn(ask); (ux.acted ??= []).push({ how, url, hit, windows, ...more?.(hit) }); };
  const sized = async () => {
    const { width, height } = tab.viewportSize();
    if (width !== order.viewport.width || height !== order.viewport.height) await tab.setViewportSize(order.viewport);
  };
  await sized();
  const heard = (...more) => ({ said: [...ux.said.splice(0).map(clean), ...more], held: ux.held.splice(0).map((h) => ({ ...h, url: clean(h.url) })), told: ux.told.splice(0), fell: ux.fell.splice(0) });
  /* many acts in one: a step of `probe`, of `drive`, of `meet` or of `walk`, or a page of `trace`. They rest, look and take their pictures by themselves */
  if (['form', 'record', 'drive', 'meet', 'walk'].includes(order.kind)) {
    const seen = await fns[order.kind](tab, order, { ux, quiet, clean, unheard, ...fns });
    if (unheard()) return {};
    const controls = order.kind === 'record' && !order.quiet ? await controlsIn() : undefined;
    if (ux.reading.size) await Promise.race([Promise.all(ux.reading), new Promise((done) => { setTimeout(done, 3000); })]);
    tab = context.pages().at(-1);
    await ux.space?.look(tab.mainFrame());
    return { [order.kind]: seen, ...(controls ? { controls } : {}), ...await drained(() => { ux.tabs = context.pages().length; return heard(); }) };
  }
  /* A page that listens all day long for news never ends asking, and it rests all the same: a stream is not waited for, nor the script of a worker (the browser never says that
     it has come), nor an answer that began and goes on while the page has not moved for a while. Everything else is: a late picture, a late piece of the page */
  const listens = (request, still) => /^(eventsource|websocket|ping|media)$/.test(request.resourceType()) || (request.resourceType() === 'script' && /worker/i.test(request.url().split('?')[0].split('/').pop()))
    || (still >= 2500 && /^(xhr|fetch)$/.test(request.resourceType()) && (request.timing()?.responseStart ?? -1) > 0);
  const own = (request, still = 0) => (ux.seen.get(`${request.method()} ${request.url().split('?')[0]}`)?.length ?? 0) < 3 && !listens(request, still);
  let started = Date.now();
  let slow = null;
  if (order.kind === 'tap' || order.kind === 'click') {
    const once = () => (order.kind === 'tap' ? tab.touchscreen.tap(order.x, order.y) : tab.mouse.click(order.x, order.y));
    /* the second press of an impatient person comes before the answer. A server on this computer answers at once, so the answer is held for as long as a phone waits for it; the request itself goes out */
    if (order.twice && await quiet(tab.evaluate(() => navigator.onLine), true)) {
      slow = await quiet(context.newCDPSession(tab), null);
      if (slow) await quiet(slow.send('Network.emulateNetworkConditions', { offline: false, latency: 500, downloadThroughput: -1, uploadThroughput: -1 }));
    }
    await actOn(order.twice ? 'twice' : 'mouse', { x: order.x, y: order.y });
    await once();
    if (order.twice && !unheard()) { await tab.waitForTimeout(150); await quiet(once()); }
  }
  else if (order.kind === 'sign') await sign();
  else if (order.kind === 'pad') await pressPad();
  else if (order.kind === 'key') {
    if (/^(Enter|Space|Escape|Backspace|Arrow\w+)$/.test(order.key)) await actOn('key', { focus: true }, () => ({ key: order.key }));
    for (let i = 0; i < (order.times ?? 1) && !unheard(); i += 1) await tab.keyboard.press(order.key);
  }
  else if (order.kind === 'type' || order.kind === 'secret') {
    const open = (await each(fns.readFocus)).some((f) => f.value?.editable || f.value?.date);
    if (!open) result.noField = true;
    else if (order.over) await tab.keyboard.press('ControlOrMeta+a');
    /* of what is typed the kind alone is kept */
    if (open) await actOn('type', { focus: true }, (hit) => ({ holds: order.kind === 'secret' ? 'ordinary' : fns.kindOfValue(order.text, hit?.type) }));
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
  else if (order.kind === 'wait') {
    if (order.answered) (ux.acted ??= []).push({ how: order.answered });
    await tab.waitForTimeout(order.seconds * 1000);
  }
  else if (order.kind === 'net') await context.setOffline(order.way === 'off');
  else if (order.kind === 'choose') {
    result.chosen = false;
    for (const frame of tab.frames()) {
      if (order.file) {
        const handle = await quiet(frame.evaluateHandle(() => window.__uxFile ?? null), null);
        const field = handle?.asElement();
        if (!field) continue;
        await actOn('choose', { file: true });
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
        await actOn('choose', { focus: true }, () => ({ chosen: order.text }));
        await list.selectOption(value);
        result.chosen = true;
      }
      break;
    }
  }

  /* the wait until the page rests */
  /* what the answer to a window of the system set loose belongs to that answer: `order.from` is when it was given */
  const asking = (still) => [...ux.pending].some(([request, from]) => from >= (order.from ?? started) && own(request, still));
  /* how long it stood still already while something was only listened to: that is no slowness of the page */
  let stood = 0;
  if (order.kind !== 'look') {
    let shape = '';
    let since = Date.now();
    for (;;) {
      await tab.waitForTimeout(150).catch(() => undefined);
      if (unheard()) break;
      tab = context.pages().at(-1);
      const now = await quiet(tab.evaluate(() => `${document.readyState} ${document.body?.innerText.length} ${document.body?.getElementsByTagName('*').length} ${!!document.querySelector('[aria-busy="true"]')} ${document.getAnimations().some((a) => a.playState === 'running' && a.effect?.getComputedTiming().endTime !== Infinity)}`), String(Date.now()));
      if (now !== shape) { shape = now; since = Date.now(); }
      if (!asking(Date.now() - since) && Date.now() - since >= 450 && !now.startsWith('loading')) { if (asking(0)) stood = Date.now() - since - 450; break; }
      if (Date.now() - started >= 6000) { result.loading = true; break; }
    }
  }

  if (slow) await quiet(slow.detach());
  if (unheard()) return {};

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

  await each(fns.markSecrets, { secrets: ux.secrets, ...(order.kind === 'pad' ? { echo: order.signs.join('') } : {}) });
  /* a page that sticks out sideways, right to left, is drawn white by a browser with no window: the picture is cut at the window, as the eye is */
  const png = await tab.screenshot({ scale: 'device', type: 'png', timeout: 8000, style: 'html,body{overflow-x:clip!important}', mask: tab.frames().map((f) => f.locator('[data-ux-secret]')) });
  result.png = png.toString('base64');
  if (fns.controlsHere) result.controls = await controlsIn();
  /* What was sent to the printer is drawn into a PDF on a sheet of its own, which is closed again: the person never sees it. The sheet asks the product for nothing but the
     pictures, the rules and the letters that stand in no copy, and never where nothing was given before. Whether such a one may go is judged where it always is */
  const drawnWith = (route) => {
    const request = route.request(), draws = request.method() === 'GET' && ['image', 'stylesheet', 'font'].includes(request.resourceType());
    return draws && !ux.failed.has(request.url()) ? route.fallback() : route.abort('aborted');
  };
  while (ux.papers.length && !unheard()) {
    const paper = ux.papers.shift();
    const name = `${hidden(paper.title ?? '').trim() || 'print'}.pdf`;
    if (!paper.html) { ux.files.push({ name, how: 'print', failed: true }); continue; }
    const sheet = await quiet(context.newPage(), null);
    if (!sheet || !await quiet(sheet.route(() => true, drawnWith).then(() => true), false)) { ux.files.push({ name, how: 'print', failed: true }); await quiet(sheet?.close() ?? Promise.resolve()); continue; }
    ux.sheets.add(sheet);
    await quiet(sheet.setContent(hidden(paper.html), { waitUntil: 'load', timeout: 6000 }));
    await ux.keep(name, 'print', (path) => sheet.pdf({ path, format: 'A4' }), paper.partial);
    await quiet(sheet.close());
    await quiet(tab.bringToFront());
  }
  const rested = Date.now() - started - stood;
  if (ux.reading.size) await Promise.race([Promise.all(ux.reading), new Promise((done) => { setTimeout(done, 3000); })]);
  await ux.space?.look(tab.mainFrame());
  const told = await drained(() => (ux.tabs = result.tabs, result.acted = ux.acted?.splice(0) ?? [], heard(...(rested > 2000 && order.kind !== 'wait' && !order.twice ? [`the page took ${(rested / 1000).toFixed(1)}s to rest`] : []))));
  /* all of it was told: a later "4" of the page is a number like any other */
  if (told.told) delete ux.padSigns;
  return Object.assign(result, told);
}
