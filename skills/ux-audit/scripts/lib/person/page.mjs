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
  navigator.sendBeacon = () => true;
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
      said = goesOn ? was.said : { ...await settled({ method, url, headers, body, beacon: e.resourceType === 'Ping', from: was?.said }), tick, asked: Date.now() };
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
export async function setup(page, { origins, script, places, book, eyes, closing, shut, shutAt, inside: known = [], signed, unread }, { judge, frame, lastLook, insideOf, readHeads, notePressed }) {
  const context = page.context();
  const ux = { said: [], held: [], told: [], secrets: [], pending: new Map(), seen: new Map(), places, sent: [], made: [], reading: new Set(), reads: new Map(), making: new Set(), waiting: [], known: new Map(), fresh: [], pages: new Map(), slow: new Map(), tick: 0, workers: new Map(), heldAt: 0, stamps: [], hops: [], lines: 0, madeAt: {}, acts: [], open: new Map(), refused: new Set() };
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

  await context.exposeBinding('__uxTell', (_, what) => (what.startsWith('worker ') ? ux.workers.set(what.split(' ').slice(2).join(' '), what.split(' ')[1]) : ux.told.push(what)));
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
  const whatOf = ({ method, url, headers, body, beacon }) => ({ method, url, type: headers['content-type'], body, override: headers['x-http-method-override'] ?? headers['x-http-method'] ?? headers['x-method-override'], action: !!headers['next-action'], beacon, scope: scopeOf(headers) });
  const verdictOf = (ask, place) => judge(whatOf(ask), place);
  /* what is told of a request that was judged. What was held is told also after a page that asks on and on */
  const goesOut = (url, said, tick, method) => {
    if (said.go && said.kind === 'read' && method === 'GET') return;
    const place = realOf(url);
    if (ux.sent.length < (said.go ? 500 : 2500)) ux.sent.push({ kind: said.kind, go: said.go, what: said.what, ...(said.fields ? { fields: said.fields } : {}), ...(place.level === 'space' ? { space: place.space.name } : {}) });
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
  await context.route((url) => inside(url.href) && !!realOf(url.href), async (route) => {
    const request = route.request(), tick = ux.tick += 1;
    let said = { go: false, kind: 'unread', what: `${request.method()} (unknown)` };
    try {
      const headers = request.headers();
      const reads = ['GET', 'HEAD', 'OPTIONS'].includes(request.method());
      /* what came back until now is read first: it says what is ours */
      if (!reads && ux.reading.size) await Promise.race([Promise.all(ux.reading), new Promise((done) => { setTimeout(done, 3000); })]);
      said = await settled({ request, method: request.method(), url: request.url(), headers, body: reads ? '' : await bodyOf(request).catch(() => null), beacon: request.resourceType() === 'ping' });
    } catch { /* what cannot be judged does not go */ }
    said = { ...said, tick, asked: Date.now() };
    /* what comes back is read where the run has records of the check, at whichever of its addresses. Of a business of the check inside.mjs reads it */
    if (said.go && ofTheCheck() && realOf(request.url()).level !== 'space') { verdicts.set(request, said); if (said.kind === 'read') ux.open.set(said, { url: request.url(), from: Date.now() }); }
    if (said.go && said.kind === 'read' && request.method() === 'GET') { stamp(request, said); return route.continue(); }
    /* a page that sends by itself when it opens: nobody pressed anything in it yet */
    if (!said.go && said.kind !== 'counts' && !request.isNavigationRequest()) {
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
      if (ux.sent.length < 2500) ux.sent.push({ kind: 'write', go: false, what: `LINE ${new URL(line.url()).pathname}`, ...(realOf(line.url())?.level === 'space' ? { space: realOf(line.url()).space.name } : {}) });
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
  const ended = (request, failed) => {
    const from = ux.pending.get(request), said = verdicts.get(request);
    ux.pending.delete(request);
    if (failed) { ux.open.delete(said); if (said?.erases && said.went && !said.answered) hearNothing(said, request.url()); }
    if (!inside(request.url())) return;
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
  /* what is allowed is read anew for each act: what others of this check made meanwhile, and what the lead opened or closed */
  if (order.places) { ux.places = order.places; ux.space?.take(order.places, order.inside, {}, order.insideTo); }
  await ux.write().catch(() => undefined);
  /* the lines of the book are taken along only where they could not be written beside the door */
  const drained = async () => {
    const lost = await ux.write().then(() => false, () => true);
    return { sent: ux.sent.splice(0), made: lost ? ux.made.splice(0) : [], read: lost ? ux.fresh.splice(0, 5000) : [], pages: [...ux.pages].splice(0), slow: [...ux.slow].splice(0), ...ux.space?.drain(), ...(ux.pages.clear(), ux.slow.clear(), {}) };
  };
  if (order.kind === 'drain') {
    await Promise.race([Promise.all(ux.reading), new Promise((done) => { setTimeout(done, 3000); })]);
    return await drained();
  }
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
  if (ux.reading.size) await Promise.race([Promise.all(ux.reading), new Promise((done) => { setTimeout(done, 3000); })]);
  await ux.space?.look(tab.mainFrame());
  return Object.assign(result, await drained());
}
