// The business of the check inside a living system, as one browser knows it: whether it is in now, and what of it was shown there.
// It is sent into the browser tool as text, like `setup`, so it uses nothing from outside itself but what it is given.

/** In the page: what stands at its head, by which a product says whose business it is, as a small page of its own. */
export function readHeads() {
  const safe = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').slice(0, 400), out = [`<title>${safe(document.title)}</title>`];
  const isSeen = (el) => (el.checkVisibility ? el.checkVisibility({ visibilityProperty: true }) : true);
  for (const el of document.querySelectorAll('header, nav, aside, h1, [role=banner], [role=navigation]')) {
    if (!isSeen(el)) continue;
    const tag = el.tagName === 'H1' ? 'h1' : 'header', lists = [...el.querySelectorAll('select')].map((s) => `<select name="${safe(s.name || s.id || 'garage_id')}">${[...s.options].map((o) => `<option value="${safe(o.value)}">${safe(o.text)}</option>`).join('')}</select>`);
    const copy = el.cloneNode(true);
    for (const inner of copy.querySelectorAll('select, script, style')) inner.remove();
    out.push(`<${tag}>${safe(copy.textContent)}${lists.join('')}</${tag}>`);
  }
  /* a bar on the top that is made of plain boxes: its own words, and none of a table, a list or a card */
  const walk = document.createTreeWalker(document.body ?? document.documentElement, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(), n = 0; node && n < 4000; node = walk.nextNode(), n += 1) {
    const el = node.parentElement;
    if (!el || !node.textContent.trim() || el.closest('script, style, noscript, table, ul, ol, li, article, main, form, input, option, header, nav, aside, h1, [role=row], [role=list], [role=main]') || !isSeen(el)) continue;
    const box = el.getBoundingClientRect();
    if (box.height && box.top >= 0 && box.bottom <= 90) out.push(`<header>${safe(node.textContent)}</header>`);
  }
  if (document.querySelector('input[type=password]')) out.push('<input type="password">');
  return `<html><body>${out.join('')}</body></html>`;
}

/** In every document of such a place: the words of what was pressed last, for an act of the server that has no name of its own, and which requests carry nothing. */
export function notePressed() {
  const keep = (event) => { const at = event.composedPath?.()[0], el = at?.closest?.('button, a, label, summary, [role=button], [role=menuitem], input[type=submit]') ?? event.submitter; if (el) window.__uxWords = String(el.innerText || el.value || el.getAttribute('aria-label') || '').trim().slice(0, 80); };
  addEventListener('click', keep, true);
  addEventListener('submit', keep, true);
  /* many products say of every request that it carries data. Whether one carries none is known here alone: from outside it looks like data that cannot be read */
  const none = (window.__uxNone = []), noted = (method, url) => { try { none.push(`${String(method).toUpperCase()} ${new URL(url, document.baseURI).href.split('#')[0]}`); if (none.length > 100) none.shift(); } catch { /* no address */ } };
  const sent = window.fetch, open = XMLHttpRequest.prototype.open, send = XMLHttpRequest.prototype.send, asked = new WeakMap();
  window.fetch = function (input, how) {
    const isWhole = input instanceof Request, body = how && 'body' in how ? how.body : isWhole ? input.body : null;
    if (body === null || body === undefined) noted(how?.method ?? (isWhole ? input.method : 'GET'), isWhole ? input.url : input);
    return sent.apply(this, arguments);
  };
  XMLHttpRequest.prototype.open = function (method, url) { asked.set(this, [method, url]); return open.apply(this, arguments); };
  XMLHttpRequest.prototype.send = function (body) { if ((body === null || body === undefined) && asked.has(this)) noted(...asked.get(this)); return send.apply(this, arguments); };
}

/** What one browser keeps of the businesses of the check. `rows` are what the hands write down for the others, [home, what, value, kind, why], and what the person is told, { home, kind, … }. They stay here until the hands say that they have them: an answer of the tool may be lost. */
export function insideOf(context, ux, { judge, readHeads: heads }) {
  const all = new Map(), asked = new Map(), rows = []; let gone = 0;
  const originOf = (url) => /^(https?|wss?):\/\/[^/?#]+/i.exec(url)?.[0].toLowerCase().replace(/^ws/, 'http') ?? null;
  const placeOf = (url) => { const place = ux.places[originOf(url)]; return place?.level === 'space' ? place : null; };
  const homeOf = (url) => placeOf(url)?.space.home ?? originOf(url);
  const wordsIn = (text) => String(text).toLowerCase().match(/[\p{L}\d]+/gu) ?? [];
  const stateOf = (home) => {
    if (!all.has(home)) all.set(home, { home, in: false, proved: false, marked: false, later: [], entered: false, turn: 0, used: [], own: [], kinds: [], numbered: [], others: [], taken: [], ways: [], leaks: [], looked: [], shown: {}, was: {}, shared: {}, unsure: {}, locked: {}, heard: {}, texts: {}, words: {}, days: {}, people: {}, sent: {}, blind: false, stopped: false });
    return all.get(home);
  };
  const stops = (s) => { s.stopped = s.leaks.some((l) => !s.looked.includes(l)); };

  /** One thing that is known, of this browser or of another. Whether it is new here. */
  const know = (s, what, value, kind = '', why = '') => {
    const v = String(value), pair = (list) => { if (list.some(([k, x]) => k === kind && x === v)) return false; list.push([kind, v]); return true; }, one = (list) => { if (list.includes(v)) return false; list.push(v); return true; };
    if (['shown', 'was', 'shared', 'unsure', 'locked'].includes(what)) {
      if (what === 'unsure' && Object.prototype.hasOwnProperty.call(s.shown, v) && s.shown[v].includes(kind)) return false;
      if (!Object.prototype.hasOwnProperty.call(s[what], v)) s[what][v] = [];
      if (s[what][v].includes(kind)) return false;
      s[what][v].push(kind);
      return true;
    }
    if (what === 'own' || what === 'other') return pair(what === 'own' ? s.own : s.others);
    if (['used', 'taken', 'way', 'kind', 'leak'].includes(what)) { const fresh = one({ used: s.used, taken: s.taken, way: s.ways, kind: s.kinds, leak: s.leaks }[what]); if (what === 'leak') stops(s); return fresh; }
    if (what === 'unused') { s.used = s.used.filter((x) => x !== v); return true; }
    if (what === 'tries') { const fresh = !s.tries; s.tries = true; return fresh; }
    if (what === 'since') { if (s.since) return false; s.since = Number(v); return true; }
    if (what === 'text') { if (s.texts[v]) return false; s.texts[v] = 1; if (/@|^\d{7,}$/.test(v)) s.words[v] = 1; else for (const w of wordsIn(v)) s.words[w] = 1; return true; }
    if (['heard', 'day', 'person'].includes(what)) { const at = { heard: s.heard, day: s.days, person: s.people }[what]; if (at[v]) return false; at[v] = 1; return true; }
    return false;
  };
  const learn = (s, what, value, kind, why) => { if (know(s, what, value, kind, why) && rows.length < 100000) rows.push([s.home, what, String(value), ...(kind || why ? [kind ?? ''] : []), ...(why ? [why] : [])]); };

  /* what an answer that came inside taught of each number */
  const takeIn = (s, got, what) => {
    for (const list of ['shown', 'shared', 'unsure', 'locked']) for (const [v, kind, why] of got[list]) learn(s, list, v, kind, why);
    for (const v of got.taken) learn(s, 'taken', v);
    for (const [kind, why, id] of got.leaks) {
      const leak = `${kind} ${why}`;
      if (s.leaks.includes(leak)) continue;
      learn(s, 'leak', leak);
      rows.push({ home: s.home, kind: 'leak', name: s.name, of: kind, why, id, what });
    }
  };
  /* a browser that opens with the state of somebody who was in is taken for one that is in. That is no proof: nothing is written there, and what it is shown waits, until the product showed our name in it */
  const comeIn = (s, isProof = true) => {
    s.in = true;
    if (!isProof) s.marked = true;
    if (!isProof || s.proved) return;
    s.proved = true;
    rows.push([s.home, 'in', String(Date.now())], { home: s.home, kind: 'in', name: s.name });
    for (const [got, what] of s.later.splice(0)) takeIn(s, got, what);
  };
  const goOut = (s, kind) => { if (s.in) rows.push([s.home, 'out', String(Date.now())]); if (kind && (s.in || (s.entered && kind !== 'left'))) rows.push({ home: s.home, kind, name: s.name, ...(s.given || s.unwatched ? { given: true } : {}) }); Object.assign(s, { in: false, proved: false, marked: false, later: [] }); };

  /** What an answer or the head of a page taught: whose business it is, and then the numbers. Only what was asked for since the last coming in or going out counts */
  const teach = (s, got, turn, { what = '', by = false } = {}) => {
    const lists = ['shown', 'shared', 'unsure', 'locked'];
    /* whoever is in or not, and whatever it is of: it came, so no page made it up */
    for (const v of got.heard ?? []) learn(s, 'heard', v);
    if (got.deaf) s.blind = true;
    if (turn === s.turn) {
      /* in a round nobody watches, and what is known of the business may be weeks old: there its name alone is the proof */
      if (got.session === 'ours' && s.entered) comeIn(s, !s.unwatched || got.named);
      else if (got.session === 'two' || got.session === 'other') { goOut(s, got.session); if (got.session === 'other') s.entered = false; }
      /* the way in is not forgotten: as soon as the product shows our name again, it is in again */
      else if (got.session === 'none') goOut(s, 'left');
      else if (by && s.entered && !s.unwatched) comeIn(s);
      for (const [k, v] of got.numbered) if (!s.numbered.some(([k1, v1]) => k1 === k && v1 === v)) s.numbered.push([k, v]);
      for (const [k, v] of got.own) { learn(s, 'own', v, k); learn(s, 'kind', k); }
    }
    for (const [k, v] of got.others) if (!s.own.some(([, o]) => o === String(v))) learn(s, 'other', v, k);
    /* who is not in sees the pages of everybody: of these only the long numbers are kept, so that none of them is taken for one that a page made up */
    if (!s.in || turn !== s.turn) { for (const [v] of lists.flatMap((l) => got[l])) if (String(v).length >= 16) learn(s, 'heard', v); return; }
    if (s.proved) takeIn(s, got, what); else if (s.later.length < 200) s.later.push([got, what]);
  };

  /* what goes beside a request by which a product may know the business: headers of its own, and cookies */
  const PLAIN = /^(accept|accept-.*|user-agent|referer|origin|host|connection|content-.*|sec-.*|cookie|authorization|cache-control|pragma|upgrade-insecure-requests|dnt|if-.*|range|te|priority|purpose|x-requested-with|x-csrf.*|x-xsrf.*|next-.*|rsc|x-inertia.*|x-http-method.*|x-method-override)$/i;
  const besideOf = async (url, headers) => {
    const cookies = await Promise.race([context.cookies(url).catch(() => []), new Promise((done) => { setTimeout(() => done([]), 1500); })]);
    const plain = (v) => { try { return decodeURIComponent(v); } catch { return v; } };
    return [...Object.entries(headers).filter(([k]) => !PLAIN.test(k)), ...cookies.map((c) => [c.name, plain(c.value)])].filter(([, v]) => v && String(v).length < 200);
  };
  const frameOf = (request) => { try { return request?.frame() ?? null; } catch { return null; } };
  const bare = (url) => String(url).split('#')[0], hops = [];
  const within = (promise, ms, other) => Promise.race([Promise.resolve(promise).catch(() => other), new Promise((done) => { setTimeout(() => done(other), ms); })]);

  /** The head of the page that is seen now, where no answer said whose business it is. */
  const look = async (frame) => {
    const url = frame?.url?.() ?? '', place = placeOf(url);
    if (!place) return;
    const s = stateOf(homeOf(url)), turn = s.turn;
    if (!s.entered && !s.in) return;
    const html = await within(frame.evaluate(heads), 1500, null);
    if (!html || turn !== s.turn) return;
    let said;
    try { said = judge({ method: 'GET', url: frame.url(), body: '' }, { ...place, space: s }); } catch { return; }
    if (!said.spaceOf) return;
    const got = said.spaceOf({ html, led: s.led === frame.url() || (s.marked && !s.proved) });
    teach(s, { ...got, shown: [], shared: [], unsure: [], locked: [], leaks: [], taken: [] }, turn);
  };

  return {
    look,
    /** Before each act: what the lead opened meanwhile, and what the others know. */
    take(places, more = [], signed = {}, upTo = gone, unread = []) {
      rows.splice(0, Math.max(0, upTo - gone));
      gone = Math.max(gone, upTo);
      for (const [origin, place] of Object.entries(places)) if (place.level === 'space') {
        const s = stateOf(place.space.home ?? origin), { name, by, allow, looked = [], leaks = [], since, given, unwatched } = place.space;
        Object.assign(s, { name, by, allow, looked, ...(given ? { given } : {}), ...(unwatched ? { unwatched } : {}) });
        for (const n of given?.names ?? []) know(s, 'text', n.toLowerCase());
        for (const l of leaks) know(s, 'leak', l);
        if (since) know(s, 'since', since);
        /* the state with which it opens was saved where something could not be read: what its pages kept from there may be anybody's */
        if (unread.includes(s.home)) s.blind = true;
        if (signed[s.home] && !s.turn) { s.entered = true; if (signed[s.home] === 'in') comeIn(s, false); }
        stops(s);
      }
      for (const [home, ...row] of more) if (all.has(home)) know(all.get(home), ...row);
    },
    /** What `judge` says of one request here, and what follows from it at once. `request` is there when a page asks; a step of an address that leads on comes without it. */
    async judged(what, { request = null, headers, from = null }, place) {
      const s = stateOf(place.space.home ?? originOf(what.url)), frame = frameOf(request), reads = ['GET', 'HEAD', 'OPTIONS'].includes(what.method);
      /* "the same thing, over there": the act by which the business opens was not done here, and what it leads to is asked anew */
      if (from?.opens && !reads) { learn(s, 'unused', from.opens); rows.push([s.home, 'refused', from.opens]); }
      if (what.body === null && /json|^$/.test(what.type ?? '')) {
        const isNone = (of) => { const i = (window.__uxNone ?? []).indexOf(of); if (i < 0) return false; window.__uxNone.splice(i, 1); return true; };
        if (await within(frame?.evaluate(isNone, `${what.method} ${bare(what.url)}`), 1000, false)) what = { ...what, body: '' };
      }
      const whole = { ...what, beside: await besideOf(what.url, headers), ...(what.action ? { pressed: await within(frame?.evaluate(() => window.__uxWords ?? ''), 1000, '') } : {}) };
      const of = () => judge(whole, { ...place, space: s });
      let said = of();
      if (!said.go && said.kind === 'outside' && s.entered && !reads) { await look(frame); if (s.in) said = of(); }
      if (said.go && said.kind === 'space' && !reads && s.in && !s.proved) { await look(frame); said = s.in && !s.proved ? { ...said, go: false, kind: 'unproved' } : of(); }
      if (!said.go) return said;
      if (said.door === 'out') { s.turn += 1; goOut(s); s.entered = false; s.numbered = []; s.stepped = false; }
      if (said.door === 'in') { s.turn += 1; goOut(s); s.entered = false; s.numbered = []; s.led = null; s.stepped = true; }
      if (said.opens) { s.turn += 1; s.led = null; learn(s, 'used', said.opens); if (!s.since) s.sinceNow = Date.now(); }
      if (said.kind === 'space' || said.opens) { for (const t of said.texts) learn(s, 'text', t); for (const d of said.days) learn(s, 'day', d); }
      for (const v of said.heard ?? []) if (said.kind === 'read') learn(s, 'heard', v);
      const mine = { said, s, turn: s.turn, at: Date.now(), place };
      if (request) asked.set(request, mine); else if (!reads) { hops.push({ key: `${what.method} ${bare(what.url)}`, mine }); if (hops.length > 100) hops.shift(); }
      return said;
    },
    /** What came back. */
    answered(response) {
      const request = response.request(), url = request.url(), place = placeOf(url);
      let mine = asked.get(request);
      asked.delete(request);
      /* a step of an address that leads on, which carries the act with it */
      if (!mine && request.redirectedFrom()) { const at = hops.findIndex((h) => h.key === `${request.method()} ${bare(url)}`); if (at >= 0) [{ mine }] = hops.splice(at, 1); }
      if (!place && !mine) return;
      if (!mine) {
        /* where an answer leads may be fetched past the route: what it shows counts as well */
        if (request.method() !== 'GET' || !request.redirectedFrom()) return;
        const s = stateOf(homeOf(url));
        try { mine = { said: judge({ method: 'GET', url, body: '' }, { ...place, space: s }), s, turn: s.turn, at: Date.now() }; } catch { return; }
        if (!mine.said.spaceOf) return;
      }
      const { said, s, turn, at } = mine, status = response.status(), headers = response.headers();
      /* nothing was done here, and the act goes on: at the same address with a slash more it was not judged anew */
      if ([307, 308].includes(status) && request.method() !== 'GET') {
        try { const there = `${request.method()} ${bare(new URL(headers.location ?? '', url).href)}`; if (!hops.some((h) => h.key === there)) hops.push({ key: there, mine }); } catch { /* it leads nowhere */ }
        return;
      }
      const type = headers['content-type'] ?? '';
      const to = headers.location ?? /^([^;]+)/.exec(headers['x-action-redirect'] ?? '')?.[1] ?? '', led = s.led === url, server = Date.parse(headers.date ?? '') || Date.now();
      const quick = said.spaceOf({ status, to }), isDoor = said.door === 'in' || !!said.opens;
      if (to && (isDoor || led) && turn === s.turn) { try { s.led = new URL(to, url).href; } catch { /* it leads nowhere */ } }
      /* the page asks at once who is in: what is sure already is said at once */
      if (isDoor && !quick.failed && turn === s.turn) s.entered = true;
      const stopped = (got) => { if (isDoor && (s.given || s.unwatched) && got.tries) { learn(s, 'tries', '1'); rows.push({ home: s.home, kind: 'tries', name: s.name }); } };
      const release = () => { if (said.opens) { learn(s, 'unused', said.opens); rows.push([s.home, 'refused', said.opens]); } if (isDoor && turn === s.turn) s.entered = false; };
      if (quick.tries) stopped(quick);
      else if (quick.failed && isDoor && (s.given || s.unwatched)) { const why = within(response.text(), 2000, '').then((raw) => stopped(said.spaceOf({ status, text: raw }))).catch(() => undefined).finally(() => ux.reading.delete(why)); ux.reading.add(why); }
      if (quick.session === 'none' && turn === s.turn) goOut(s, 'left');
      if (quick.failed) { if (isDoor && status < 500) release(); else if (isDoor && turn === s.turn) s.entered = false; return; }
      if (said.opens && !s.since) learn(s, 'since', server - (Date.now() - at) - 1000);
      const isData = ['xhr', 'fetch', 'eventsource'].includes(request.resourceType()), kind = /json/.test(type) ? 'json' : /text\/html/.test(type) ? 'html' : /text\/(x-component|plain|event-stream)/.test(type) ? 'text' : /javascript|ecmascript/.test(type) ? 'script' : null;
      const body = kind && !to ? within(response.text(), 3000, null) : Promise.resolve(null);
      const work = body.then((raw) => {
        const came = { status, to, led, asked: server - (Date.now() - at), ...(raw ? { raw } : {}) };
        if (kind === 'script') { /* only the numbers in it count */ } else if (raw && kind !== 'html') { try { came.answer = JSON.parse(raw.replace(/^[)\]}',\s]*\n/, '')); } catch { came.text = raw; } } else if (raw) came.html = raw;
        if (raw === null && kind && !to && status !== 204 && status !== 304) s.blind = s.blind || isData || kind === 'html';
        if (!kind && isData && status === 200 && !/^(image|font|audio|video)\/|javascript|css/.test(type) && Number(headers['content-length'] ?? 1) > 0) s.blind = true;
        const got = said.spaceOf(came);
        if (got.failed) { stopped(got); if (isDoor) release(); return; }
        if (said.opens) for (const l of said.logins) learn(s, 'person', l);
        /* somebody who was made inside, and signs in with what was given to them there */
        const by = said.door === 'in' && said.logins.some((l) => s.people[l]);
        teach(s, got, turn, { what: said.what, by });
        if (said.opens && said.opens === s.by.at(-1)) rows.push([s.home, 'opened', new Date(at).toISOString()]);
        if (s.in && said.kind === 'space') { for (const [v, k] of said.brought) learn(s, 'shown', v, k); if (said.makes) for (const l of said.logins) learn(s, 'person', l); }
      }).catch(() => { s.blind = true; }).finally(() => ux.reading.delete(work));
      ux.reading.add(work);
    },
    /** An open line: what the product says there is read, and goes on to the page. */
    line(route, server) {
      const place = placeOf(route.url());
      if (!place) return;
      server.onMessage((message) => {
        const s = stateOf(homeOf(route.url()));
        try {
          if (typeof message !== 'string') s.blind = true;
          else {
            /* some put a number or a letter of their own before what they say */
            let answer; try { answer = JSON.parse(message.replace(/^[a-z]?\d*(?=[[{])/, '')); } catch { /* words of its own */ }
            const said = judge({ method: 'GET', url: originOf(route.url()), body: '' }, { ...place, space: s });
            if (said.spaceOf) teach(s, { ...said.spaceOf({ raw: message, ...(answer && typeof answer === 'object' ? { answer } : {}) }), session: null, numbered: [], own: [] }, s.turn, { what: 'an open line' });
          }
        } catch { s.blind = true; }
        route.send(message);
      });
    },
    /** What the hands write down, and what the person is told. `isIn`: the homes in whose business this browser is now. `unread`: those of which it could not read everything that came. */
    drain: () => ({ inside: { rows: rows.slice(), upTo: gone + rows.length }, isIn: [...all.values()].filter((s) => s.in && s.proved).map((s) => s.home), unread: [...all.values()].filter((s) => s.blind).map((s) => s.home) }),
  };
}
