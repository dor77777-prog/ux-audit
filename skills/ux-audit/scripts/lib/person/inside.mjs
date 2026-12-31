// The business of the check inside a living system, as one browser knows it: whether it is in now, and what of it was shown there.
// It is sent into the browser tool as text, like `setup`, so it uses nothing from outside itself but what it is given.

/** In the page: what stands at its head, by which a product says whose business it is, as a small page of its own. */
export function readHeads() {
  const safe = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;').slice(0, 400), out = [`<title>${safe(document.title)}</title>`];
  const isSeen = (el) => !el.checkVisibility || el.checkVisibility({ visibilityProperty: true }) || getComputedStyle(el).display === 'contents', HEADS = 'header, nav, aside, h1, [role=banner], [role=navigation]';
  /* a menu that is closed says nothing. In one that is open the lists stay lists, with the row that is chosen: our name may be one of those to which somebody may go */
  let left = 3000;
  const shell = (el, inner) => { const tag = /^(header|nav|aside|h1|a|button|summary|ul|ol|menu|li|select|option)$/.test(el.localName) ? el.localName : 'span'; return `<${tag}${['role', 'class', 'href', 'name', 'value', 'aria-current', 'aria-selected', 'aria-checked', 'aria-haspopup', 'aria-expanded', 'data-state'].filter((k) => el.hasAttribute(k)).map((k) => ` ${k}="${safe(el.getAttribute(k))}"`).join('')}${el.localName === 'option' && el.selected ? ' selected=""' : ''}${el.localName !== 'option' && (el.hasAttribute('onclick') || getComputedStyle(el).cursor === 'pointer') && !el.closest('a, button') ? ' data-ux-press=""' : ''}>${inner}</${tag}>`; };
  const drawn = (el) => ((left -= 1) < 0 || /^(script|style|noscript|template)$/.test(el.localName) || (el.localName !== 'option' && !isSeen(el)) ? '' : shell(el, [...el.childNodes].map((n) => (n.nodeType === 3 ? safe(n.textContent) : n.nodeType === 1 ? drawn(n) : '')).join(' ')));
  for (const el of document.querySelectorAll(HEADS)) if (!el.parentElement?.closest(HEADS)) out.push(/^(header|nav|aside|h1)$/.test(el.localName) ? drawn(el) : `<header>${drawn(el)}</header>`);
  /* a bar on the top that is made of plain boxes: its own words, and none of a table, a list or a card */
  const walk = document.createTreeWalker(document.body ?? document.documentElement, NodeFilter.SHOW_TEXT), boxes = new Map();
  for (let node = walk.nextNode(), n = 0; node && n < 4000; node = walk.nextNode(), n += 1) {
    const el = node.parentElement;
    if (!el || !node.textContent.trim() || el.closest('script, style, noscript, table, ul, ol, li, select, article, main, form, input, option, header, nav, aside, h1, [role=row], [role=list], [role=main]') || !isSeen(el)) continue;
    const box = el.getBoundingClientRect(), pressed = el.closest('a, button, [role=button]'), beside = (pressed ?? el).parentElement;
    if (box.height && box.top >= 0 && box.bottom <= 90) boxes.set(beside, (boxes.get(beside) ?? new Map()).set(pressed ?? node, pressed ? drawn(pressed) : `<span>${safe(node.textContent)}</span>`));
  }
  for (const all of boxes.values()) out.push(`<header>${[...all.values()].join(' ')}</header>`);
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
  const all = new Map(), asked = new Map(), rows = []; let gone = 0, acts = 0;
  const originOf = (url) => /^(https?|wss?):\/\/[^/?#]+/i.exec(url)?.[0].toLowerCase().replace(/^ws/, 'http') ?? null;
  const placeOf = (url) => { const place = ux.places[originOf(url)]; return place?.level === 'space' ? place : null; };
  const homeOf = (url) => placeOf(url)?.space.home ?? originOf(url);
  const wordsIn = (text) => String(text).toLowerCase().match(/[\p{L}\d]+/gu) ?? [];
  const stateOf = (home) => {
    if (!all.has(home)) all.set(home, { home, in: false, proved: false, marked: false, later: [], entered: false, turn: 0, old: new Map(), last: new Map(), good: new Map(), not: new Set(), tenants: new Set(), places: new Map(), spot: null, waits: null, went: [], who: null, trod: new Set(), addressed: new Map(), firsts: new Set(), numbers: new Map(), seen: new Map(), used: [], own: [], kinds: [], numbered: [], others: [], taken: [], ways: [], leaks: [], looked: [], shown: {}, was: {}, shared: {}, unsure: {}, locked: {}, heard: {}, texts: {}, words: {}, days: {}, people: {}, sent: {}, blind: false, stopped: false });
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
  /* numbers are compared with numbers: what says nothing of ours is not foreign yet */
  const formOf = (v) => (/^\d+$/.test(v) ? 'number' : v.length >= 16 ? 'long' : 'word'), isOurs = (s, v) => s.own.some(([, o]) => o === v), isForeign = (s, v) => !isOurs(s, v) && s.own.some(([, o]) => formOf(o) === formOf(v));
  /* what goes beside a request names another one, and our name on the page takes nothing from that: many products write by the one and take the name from the other */
  const isNot = (s, key, { v, speaks }) => v !== '' && !isOurs(s, v) && !s.good.get(key)?.has(v) && ((speaks === 'whole' && !(s.tenants.has(v) && /tenant/i.test(key)) && (isForeign(s, v) || s.others.some(([, o]) => o === v))) || (!!speaks && isForeign(s, v) && wasOurs(s, key)) || s.not.has(`${key} ${v}`)), wasOurs = (s, key) => !!s.good.get(key)?.size && [...s.good.get(key)].every((x) => isOurs(s, x));
  /* THE ADDRESS. A page that shows our name teaches what its address is made of. One with a part that was never met in ours may have moved whoever opened it to another business: a product may keep that in the
     session by the visit alone, and the page need not say it. After a word for a place the next part is the name or the number of a business; a single letter is such a word only where more follows */
  const MANY = /^(w|ws|b|t|o|g|org|orgs|organi[sz]ations?|tenants?|workspaces?|businesses|companies|garages|clinics|studios|gyms|salons|schools|agencies|merchants|franchises)$/, SINGLE = /^(business|company|garage|clinic|studio|gym|salon|school|agency|merchant|franchise|עסק|מוסך|מרפאה|סטודיו)$/;
  const PLAIN_PART = /^(api|rest|rpc|trpc|graphql|ajax|apps?|admin|dashboard|panel|portal|v\d+|auth|livewire|update|web|main|home|index|start|[a-z]{2}|[a-z]{2}-[a-z]{2}|new|create|add|edit|view|show|open|details?|list|all|search|filter|print|preview|pdf|csv|xlsx?|html?|export|download|files?|sign|signature|history|settings?|preferences|profile|account|me|user|login|logout|signin|signup|register|verify|code|otp|password|forgot|reset|callback|calendar|reports?|help|support|terms|privacy|notifications?|messages?|today|week|month|day|year|pos|till|kiosk|wizard|step|done|success|thanks?)$/;
  const isRow = (p) => /^\d+$/.test(p) || (p.length >= 12 && /\d/.test(p)), addressOf = (url) => { try { return new URL(url); } catch { return null; } };
  const partsOf = (url) => { const u = addressOf(url); return u ? [...u.pathname.split('/'), ...(/^#!?\//.test(u.hash) ? u.hash.replace(/^#!?/, '').split('?')[0].split('/') : [])].filter(Boolean).map((p) => { try { return decodeURIComponent(p).toLowerCase(); } catch { return p.toLowerCase(); } }) : []; };
  const isPlaceWord = (s, p) => MANY.test(p) || SINGLE.test(p) || s.kinds.includes(p) || s.kinds.includes(p.replace(/s$/, ''));
  /* [the word, the business that stands after it, whether what stands there can only be a business] */
  const ACT = /^(new|create|add|edit|list|all|search|switch|select|choose|current|me|mine|my)$/;
  const placesAt = (s, url) => { const parts = partsOf(url); return parts.flatMap((p, i) => (i > 0 && isPlaceWord(s, parts[i - 1]) && !ACT.test(p) && (!PLAIN_PART.test(p) || (MANY.test(parts[i - 1]) && i + 1 < parts.length)) && (parts[i - 1].length > 1 || i + 1 < parts.length) ? [{ word: parts[i - 1], is: p, i, sure: MANY.test(parts[i - 1]) || isRow(p), tail: parts[i + 1] ?? '' }] : [])); };
  const asksAt = (s, url) => [...(addressOf(url)?.searchParams ?? [])].filter(([k, v]) => v && v.length < 80 && speaksIn(s, k)).map(([k, v]) => ({ key: `?${k}=${v.toLowerCase()}`, v }));
  const isMet = (s, { word, is }) => isOurs(s, is) || !!s.addressed.get(word)?.has(is), firstOf = (s, url) => { const [p] = partsOf(url); return p && !PLAIN_PART.test(p) && !isPlaceWord(s, p) && !isRow(p) ? p : null; };
  /* `/ours/dashboard`: what follows a business that stands first. `/calls/new` is another thing */
  const SECTION = /^(apps?|dashboard|panel|portal|admin|web|main|home|index|start|settings?|calendar|reports?|history|today|pos|till|kiosk|help)$/, isUnder = (s, p) => !!p && (SECTION.test(p) || (!PLAIN_PART.test(p) && !isRow(p)));
  /* ours stood first in the address of every page that showed our name, and here another word stands before a part that we know */
  const isOtherFirst = (s, url) => { const [, next] = partsOf(url), first = firstOf(s, url); return !!first && s.firsts.size === 1 && !s.firsts.has('') && !s.firsts.has(first) && !isOurs(s, first) && !s.trod.has(first) && !!next && (SECTION.test(next) || s.trod.has(next)); };
  /* the place where ours is known says another one: no head of a page overrules that. A word for a part of ours (a chain has clinics) is not such a place, where the product calls the whole by another word */
  const isOtherPlace = (s, url) => placesAt(s, url).some((at) => !isMet(s, at) && (at.word.length > 1 || at.word === 'w') && s.addressed.get(at.word)?.size > 0 && (at.sure || s.trod.has(at.tail)) && (/^(ws?|orgs?|organi[sz]ations?|tenants?|workspaces?|business(es)?|compan(y|ies))$/.test(at.word) || !s.kinds.length || s.kinds.includes(at.word) || s.kinds.includes(at.word.replace(/s$/, ''))));
  /* A NUMBER THAT WAS THE SAME ON EVERY PAGE OF OURS may be the one of a business, whatever word stands before it (`/stores/5/app`, `/garage.php?id=5`). Another one there is suspected until the product shows our name.
     A record is like that too as long as only one was opened: there the name on its page gives the proof back at once, and an app of one page is asked for two such pages before it is suspected */
  const numbersAt = (url) => { const parts = partsOf(url); return [...parts.flatMap((p, i) => (isRow(p) ? [[parts[i - 1] ?? '', p]] : [])), ...[...(addressOf(url)?.searchParams ?? [])].filter(([k, v]) => isRow(v) && !/^(_|t|ts|v|page|p|offset|limit|size|per_?page|from|to|date|day|week|month|year)$/i.test(k)).map(([k, v]) => [`${parts.at(-1) ?? ''}?${k}`, v.toLowerCase()])]; };
  const isOtherNumber = (s, url, whole) => numbersAt(url).some(([word, v]) => { const known = s.numbers.get(word); return known?.size === 1 && !known.has(v) && !isOurs(s, v) && (whole || [...known.values()][0].size > 1); });
  /* surely another one: ours is known in that very place, and this is not it */
  const isAnother = (s, url) => {
    const parts = partsOf(url), first = firstOf(s, url);
    return placesAt(s, url).some((at) => !isMet(s, at) && (at.sure || s.trod.has(at.tail)) && (s.addressed.get(at.word)?.size > 0 || isForeign(s, at.is)))
      || (!!first && s.firsts.size === 1 && !s.firsts.has(first) && !s.trod.has(first) && s.sections > 1 && !!parts[1] && !PLAIN_PART.test(parts[1]) && s.trod.has(parts[1]));
  };
  /* `whole`: a document of its own came from there. A page that only changed its address is suspected by the place of a business alone: an app opens its screens so all day */
  /* `SCREEN /counter`: whoever leads read in the code that this one screen is ours and shows no name. Its exact address, and nothing more: no request is opened by it (`judge` knows no such method) */
  const isSaid = (s, url) => !addressOf(url)?.search && (s.allow ?? []).map((a) => (typeof a === 'string' ? a : a?.what ?? '')).some((entry) => entry.startsWith('SCREEN ') && partsOf(`https://x${entry.slice(7)}`).join('/') === partsOf(url).join('/'));
  const isStrange = (s, url, whole) => (!isSaid(s, url) || isAnother(s, url) || isOtherPlace(s, url) || isOtherNumber(s, url, true) || asksAt(s, url).length > 0) && isNewTo(s, url, whole);
  const isNewTo = (s, url, whole) => isAnother(s, url) || isOtherFirst(s, url) || isOtherNumber(s, url, whole) || placesAt(s, url).some((at) => at.sure && !isMet(s, at)) || asksAt(s, url).some(({ key, v }) => !isOurs(s, v) && !s.trod.has(key))
    || (whole && partsOf(url).some((p, i, all1) => !PLAIN_PART.test(p) && !isPlaceWord(s, p) && !(i > 0 && (isRow(p) || isPlaceWord(s, all1[i - 1]))) && !isOurs(s, p) && !s.trod.has(p)));
  /* a page that showed our name, or that said it in an answer */
  const treads = (s, url) => {
    const parts = partsOf(url), first = firstOf(s, url);
    for (const at of placesAt(s, url)) { if (!s.addressed.has(at.word)) s.addressed.set(at.word, new Set()); s.addressed.get(at.word).add(at.is); }
    for (const { key } of asksAt(s, url)) s.trod.add(key);
    for (const [word, v] of numbersAt(url)) { if (!s.numbers.has(word)) s.numbers.set(word, new Map()); const known = s.numbers.get(word); known.set(v, (known.get(v) ?? new Set()).add(parts.join('/'))); }
    if (first && isUnder(s, parts[1])) { s.firsts.add(first); if (!s.trod.has(parts[1])) s.sections = (s.sections ?? 0) + 1; } else if (parts.length) s.firsts.add('');
    parts.forEach((p, i) => { if (!isRow(p) && !(i > 0 && isPlaceWord(s, parts[i - 1]))) s.trod.add(p); });
  };
  /* what a page of ours asked for and got: the thing that it speaks of, and never a name that stands before it */
  const treadsBy = (s, url) => { const parts = partsOf(url), i = parts.findIndex((p) => !PLAIN_PART.test(p)); if (i >= 0 && (isRow(parts[i + 1] ?? '') || parts.slice(0, i).some((p) => /^(api|rest|rpc|trpc|graphql|ajax|v\d+)$/.test(p))) && !isPlaceWord(s, parts[i]) && !isRow(parts[i]) && (i + 1 === parts.length || isRow(parts[i + 1]) || PLAIN_PART.test(parts[i + 1]))) s.trod.add(parts[i]); };

  const goodOf = (s, key) => { if (!s.good.has(key)) s.good.set(key, new Set()); return s.good.get(key); };
  /* a browser that opens with the state of somebody who was in is taken for one that is in. That is no proof: nothing is written there, and what it is shown waits, until the product showed our name in it */
  const comeIn = (s, isProof = true) => {
    s.in = true;
    if (!isProof) s.marked = true;
    if (!isProof || s.proved || [...s.last].some(([key, l]) => s.seen.has(key) && isNot(s, key, l))) return;
    s.proved = true;
    s.waits = null;
    s.since0 = acts;
    /* what went beside its requests when it was shown that it is in ours goes with ours. */
    for (const [key, l] of s.last) if (!isNot(s, key, l)) goodOf(s, key).add(l.v);
    rows.push([s.home, 'in', String(Date.now())], { home: s.home, kind: 'in', name: s.name });
    for (const [got, what] of s.later.splice(0)) takeIn(s, got, what);
  };
  /* a page that was asked for since shows that it is ours: what was read since then is ours as well, and what came before it is nobody's */
  const comesBack = (s, from) => { s.waits = null; for (const [got, what, at] of s.later.splice(0)) if (at >= from) takeIn(s, got, what); };
  const goOut = (s, kind) => { if (s.in) rows.push([s.home, 'out', String(Date.now())]); if (kind && (s.in || (s.entered && kind !== 'left'))) rows.push({ home: s.home, kind, name: s.name, ...(s.given || s.unwatched ? { given: true } : {}), ...(kind === 'other' && s.went.length ? { went: [...new Set(s.went)].slice(0, 5) } : {}) }); Object.assign(s, { in: false, proved: false, marked: false, later: [], waits: null }); };

  /** What an answer or the head of a page taught: whose business it is, and then the numbers. Only what was asked for since the last coming in or going out counts */
  const teach = (s, got, turn, { what = '', by = false, page = '', at = Date.now(), fresh = !s.waits || at >= s.waits.at } = {}) => {
    const lists = ['shown', 'shared', 'unsure', 'locked'];
    /* while the proof waits, only what was asked for since then can give it back, and not a page whose address is surely the one of another business */
    if (got.session === 'ours' && page && isOtherPlace(s, page)) got = { ...got, session: null };
    if (got.session === 'ours' && s.waits) { if (!fresh || (page && isAnother(s, page) && !got.byHead)) got = { ...got, session: null }; else if (turn === s.turn && s.proved) comesBack(s, at); }
    /* whoever is in or not, and whatever it is of: it came, so no page made it up */
    for (const v of got.heard ?? []) learn(s, 'heard', v);
    if (got.deaf) s.blind = true;
    if (turn === s.turn) {
      for (const [k, v] of got.numbered) if (!s.numbered.some(([k1, v1]) => k1 === k && v1 === v)) s.numbered.push([k, v]);
      for (const [k, v] of got.own) { learn(s, 'own', v, k); learn(s, 'kind', k); }
      for (const v of got.tenants ?? []) s.tenants.add(v);
      /* in a round nobody watches, and what is known of the business may be weeks old: there its name alone is the proof */
      /* `word`: what an answer said last of whose business it is. A list of both that comes once more takes nothing from whoever came in with that same list, by what the head shows */
      const again = got.session === 'two' && !got.byHead && s.proved && s.word === 'two';
      if (got.session && !got.byHead) s.word = got.session;
      if (again) { /* nothing new */ } else if (got.session === 'ours' && s.entered) comeIn(s, !s.unwatched || got.named);
      else if (got.session === 'two' || got.session === 'other') { if (got.session === 'other' && s.in) rows.push([s.home, 'moved', String(Date.now()), s.who ?? '', 'other']); goOut(s, got.session); if (got.session === 'other') s.entered = false; }
      /* the way in is not forgotten: as soon as the product shows our name again, it is in again */
      else if (got.session === 'none') goOut(s, 'left');
      else if (by && s.entered && !s.unwatched) comeIn(s);
    }
    for (const [k, v] of got.others) if (!s.own.some(([, o]) => o === String(v))) learn(s, 'other', v, k);
    /* who is not in sees the pages of everybody: of these only the long numbers are kept, so that none of them is taken for one that a page made up */
    if (!s.in || turn !== s.turn) { for (const [v] of lists.flatMap((l) => got[l])) if (String(v).length >= 16) learn(s, 'heard', v); return; }
    if (s.proved && got.session === 'ours') s.went = [];
    if (s.proved && page && got.session === 'ours') treads(s, page);
    if (s.proved && !s.waits) takeIn(s, got, what); else if (s.later.length < 200) s.later.push([got, what, at]);
  };

  /* what goes beside a request by which a product may know the business: headers of its own, and cookies */
  const PLAIN = /^(accept|accept-.*|user-agent|referer|origin|host|connection|content-.*|sec-.*|cookie|authorization|cache-control|pragma|upgrade-insecure-requests|dnt|if-.*|range|te|priority|purpose|x-requested-with|x-csrf.*|x-xsrf.*|next-.*|rsc|x-inertia.*|x-http-method.*|x-method-override)$/i;
  const cookiesOf = async (url) => {
    const all1 = await Promise.race([(url ? context.cookies(url) : context.cookies()).catch(() => null), new Promise((done) => { setTimeout(() => done(null), 1500); })]);
    return all1?.map((c) => { try { return [c.name, decodeURIComponent(c.value)]; } catch { return [c.name, c.value]; } }) ?? null;
  };
  const besideOf = (cookies, headers) => [...Object.entries(headers).filter(([k]) => !PLAIN.test(k)), ...(cookies ?? [])].filter(([, v]) => v && String(v).length < 200);

  /* WHAT OF IT SAYS IN WHICH BUSINESS SOMEBODY STANDS: a cookie, a header, or what stands in a token that anybody can read. By its name, or by its value where that was the number of ours. The token itself is not kept */
  const FIRM = /^(current|active|selected|my)?(tenant|org|organi[sz]ation|workspace|ws|business|company|garage|clinic|school|studio|salon|gym|agency|merchant|franchise)(id|slug|name|code|key|uuid)?$/, PART = /^(current|active|selected|my)?(shop|store|branch|team|account|site)(id|slug|name|code|key|uuid)?$/, QUIET = /^(sess|session|sid|csrf|xsrf|nonce|token|jwt|auth|signature|hash|ga|gid|analytics|trace|span|request|req|correlation|idempotency|time|timestamp|date|expires|exp|iat|seen|visited|visits|version|lang|language|locale|currency|count|counter|total|page|tab|theme|mode|consent|banner|notice|hydrated|state)$/;
  const speaksIn = (s, name) => { const all1 = String(name).replace(/([a-z\d])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z\d\u0590-\u05ff]+/).filter(Boolean); return all1.some((w) => QUIET.test(w)) ? null : all1.some((w) => FIRM.test(w) || s.kinds.includes(w)) ? 'whole' : all1.some((w) => PART.test(w)) || /^(current|active|selected)( id)?$/.test(all1.join(' ')) ? 'part' : ''; };
  const unpacked = (text) => { const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', bytes = []; let bits = 0, n = 0; for (const c of text.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')) { bits = ((bits << 6) | ABC.indexOf(c)) & 0xffffff; n += 6; if (n >= 8) { n -= 8; bytes.push((bits >> n) & 255); } } return decodeURIComponent(bytes.map((b) => `%${b.toString(16).padStart(2, '0')}`).join('')); };
  const saysOf = (s, cookies, headers) => {
    const found = [], put = (key, name, v) => { const speaks = /^(|true|false|on|off|yes|no|null|undefined|none|open|closed|done|grid|list|asc|desc|dark|light)$/i.test(v) ? null : speaksIn(s, name); if (speaks !== null && (speaks || /^\d+$/.test(v) || v.length >= 16)) found.push([key, String(v).slice(0, 200), speaks]); };
    for (const [from, name, value] of [...Object.entries(headers).filter(([k]) => k === 'authorization' || !PLAIN.test(k)).map(([k, v]) => ['h', k, String(v)]), ...(cookies ?? []).map(([k, v]) => ['c', k, String(v)])]) {
      const token = /^(?:bearer\s+)?[\w-]+\.([\w-]{8,})\.[\w-]*$/i.exec(value)?.[1], key = `${from}:${name}`; let box = null;
      if (token || /^(j:)?\{/.test(value)) { try { box = JSON.parse(token ? unpacked(token.slice(0, 20000)) : value.replace(/^j:/, '')); } catch { /* nobody can read it */ } }
      if (box && typeof box === 'object') { for (const [k, v] of Object.entries(box)) for (const [name1, v1] of v && typeof v === 'object' && !Array.isArray(v) ? Object.entries(v).map(([k1, x]) => [`${k}.${k1}`, x]) : [[k, v]]) if (['string', 'number'].includes(typeof v1)) put(`${key}/${name1}`, name1, String(v1)); } else if (name !== 'authorization') put(key, name, value);
    }
    return found;
  };
  const frameOf = (request) => { try { return request?.frame() ?? null; } catch { return null; } };
  const bare = (url) => String(url).split('#')[0], screen = (url) => String(url).replace(/#(?!!?\/).*$/, ''), hops = [];
  const within = (promise, ms, other) => Promise.race([Promise.resolve(promise).catch(() => other), new Promise((done) => { setTimeout(() => done(other), ms); })]);

  /** In the page: the place at its head where the name stands, and what stands now in the place where it stood. Not in a list, where somebody may only go to it, and not in the large words, which say what the page is */
  const whereIs = ([name, spot]) => {
    const flat = (t) => String(t ?? '').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim(), HEADS = 'header, nav, aside, [role=banner], [role=navigation]', NOT = 'li, select, option, datalist, dialog, h1, h2, h3, h4, h5, h6, main, article, table, form, script, style, noscript, template, [role=menu], [role=menuitem], [role=listbox], [role=option], [role=dialog], [role=heading], [class*=breadcrumb], [class*=page-title]';
    const isSeen = (el) => !el.checkVisibility || el.checkVisibility({ visibilityProperty: true }), isTop = (el) => { const box = el.getBoundingClientRect(); return box.height > 0 && box.top >= 0 && box.bottom <= 90; }, isHead = (el) => !el.closest(NOT) && (!!el.closest(HEADS) || isTop(el)) && isSeen(el);
    const wordsOf = (el) => flat([...el.childNodes].map((n) => (n.nodeType === 3 ? n.textContent : n.nodeType === 1 && !el.matches(HEADS) && !n.matches(NOT) && !n.matches('a, button, ul, ol') ? n.textContent : '')).join(' '));
    const markOf = (el) => [el.localName, el.id, el.getAttribute('class') ?? '', el.parentElement?.localName ?? '', el.parentElement?.getAttribute('class') ?? ''], alike = (mark) => [...document.getElementsByTagName(mark[0])].slice(0, 3000).filter((el) => markOf(el).every((x, i) => x === mark[i]) && isHead(el)), bears = (t) => { for (let i = t.indexOf(name); i >= 0; i = t.indexOf(name, i + 1)) if (!/[\p{L}\d]/u.test(t[i + name.length] ?? ' ')) return true; return false; };
    const all1 = new Set([...document.querySelectorAll(HEADS)].flatMap((h) => [h, ...h.querySelectorAll('*')])), walk = document.createTreeWalker(document.body ?? document.documentElement, NodeFilter.SHOW_TEXT);
    for (let node = walk.nextNode(), n = 0; node && n < 4000; node = walk.nextNode(), n += 1) if (node.parentElement && node.textContent.includes(name.slice(0, 3))) all1.add(node.parentElement);
    const [found] = [...all1].filter((el) => bears(wordsOf(el)) && isHead(el)).sort((a, b) => wordsOf(a).length - wordsOf(b).length || (a.contains(b) ? 1 : b.contains(a) ? -1 : 0));
    if (found) { const like = alike(markOf(found)); return { spot: JSON.stringify([markOf(found), like.indexOf(found), like.length]), text: null }; }
    if (!spot) return { spot: null, text: null };
    const [mark, i, n] = JSON.parse(spot), like = alike(mark);
    return { spot: null, text: like.length === n && like[i] ? wordsOf(like[i]).slice(0, 200) : null };
  };
  /* what a page shows at its head of whose business it is, and which page it is: a mark on the document, that goes with it */
  const readOf = async (s, frame, asksPlace = false) => {
    const url = frame?.url?.() ?? '', place = placeOf(url);
    if (!place || homeOf(url) !== s.home) return null;
    const { doc = null, born = 0, from = url } = (await within(frame.evaluate(() => { window.__uxDoc ??= `${Math.random()}`; const nav = performance.getEntriesByType('navigation')[0]; return { doc: window.__uxDoc, born: performance.timeOrigin + (nav?.responseStart ?? 0), from: nav?.name || undefined }; }), 1000, null)) ?? {}, html = await within(frame.evaluate(heads), 1500, null), here = asksPlace && s.name ? await within(frame.evaluate(whereIs, [s.name, s.spot ?? null]), 1000, null) : null;
    if (!html) return { doc, born, from };
    try { return { doc, born, from, html, here, got: judge({ method: 'GET', url: frame.url(), body: '' }, { ...place, space: { ...s, entered: true } }).spaceOf?.({ html, led: s.led === frame.url() || (s.marked && !s.proved) || (s.proved && !!s.waits), ...(here?.text ? { stood: here.text } : {}) }) }; } catch { return { doc, born, from }; }
  };
  /* WHOEVER CHANGES THE BUSINESS IN WHICH THEY STAND: the pages that are open were drawn before it, and go on showing what they showed. Each of them proves nothing until it is opened anew, or until its head says another thing than now */
  const turns = (s, frame = null) => { s.turn += 1; s.word = null; s.old = new Map(); return (s.turning = marks(s, frame, s.turn)); };
  const marks = async (s, frame, turn) => {
    const open = [...new Set([frame, ...(context.pages?.() ?? []).flatMap((p) => p.frames())])].filter((f) => f && homeOf(f.url()) === s.home).slice(0, 12);
    const was = await Promise.all(open.map((f) => readOf(s, f)));
    if (turn === s.turn) for (const w of was) if (w?.doc) s.old.set(w.doc, w);
  };

  /** WHAT GOES BESIDE THIS REQUEST IS NOT WHAT WENT BESIDE THEM WHEN IT WAS SHOWN THAT THIS BROWSER IS IN OURS: nothing says any more where it stands. It reads on, and writes when the product showed our name anew */
  const besides = async (s, cookies, headers, frame) => {
    const found = saysOf(s, cookies, headers), here = new Set(found.map(([key]) => key)), nameIn = (key) => key.slice(2).split('/')[0], isHere = new Set((cookies ?? []).map(([k]) => k));
    let lost = [...s.last].filter(([key, l]) => l.v !== '' && !here.has(key) && (key[0] === 'c' ? cookies : key.includes('/') && headers[nameIn(key)])).map(([key, l]) => [key, '', l.speaks]);
    if (lost.some(([key]) => key[0] === 'c' && !isHere.has(nameIn(key)))) { const jar = await cookiesOf(), all1 = new Set((jar ?? []).map(([k]) => k)); lost = lost.filter(([key]) => key[0] !== 'c' || isHere.has(nameIn(key)) || (jar && !all1.has(nameIn(key)))); }
    let fell = false, turned = false;
    for (const [key, v, speaks] of [...found, ...lost]) {
      const good = s.good.get(key), was = s.last.get(key), was1 = wasOurs(s, key), other = s.others.some(([, o]) => o === v) && !isOurs(s, v);
      if (s.proved && !isOurs(s, v) && !good?.has(v)) {
        if (speaks ? good || acts > s.since0 + 1 || other || isNot(s, key, { v, speaks }) : (was1 && (v === '' || isForeign(s, v))) || (other && (good?.size ?? 0) < 3)) { fell = true; if (speaks === 'whole' && good && v !== '' && acts > s.since0 + 1) s.not.add(`${key} ${v}`); } else if (speaks || !good || good.size < 3) goodOf(s, key).add(v);
      } else if (s.proved) goodOf(s, key).add(v);
      else if (was && was.v !== v && (speaks || was1) && !s.seen.get(key)?.has(v)) turned = true;
      if (was?.v !== v) s.last.set(key, { v, speaks, act: acts });
      s.seen.set(key, (s.seen.get(key) ?? new Set()).add(v));
    }
    if (fell) await falls(s, frame); else if (turned) { s.later = []; await turns(s, frame); }
  };
  const falls = (s, frame) => { rows.push([s.home, 'out', String(Date.now())], { home: s.home, kind: 'fell', name: s.name, ...(s.waits?.url && !isAnother(s, s.waits.url) && !isOtherPlace(s, s.waits.url) && !isOtherNumber(s, s.waits.url, true) && !addressOf(s.waits.url)?.search && partsOf(s.waits.url).length ? { page: addressOf(s.waits.url).pathname } : {}) }); Object.assign(s, { proved: false, later: [], waits: null }); return turns(s, frame); };

  /** THE PROOF WAITS. Whoever opens a page may have been moved to another business by that alone. From the moment at which it is asked for nothing is written, until a page that came after it shows our name.
   *  `doc`: the page that changed its own address. Whoever goes by the same name in another browser may have been moved with them, where the product keeps it by the person */
  const suspends = (s, url, at, doc = null) => {
    if (!s.in && !s.entered) return;
    s.waits = { at, url, doc, before: s.waits };
    s.later = [];
    if (s.proved) rows.push([s.home, 'moved', String(at), s.who ?? '', 'address']);
  };
  /* the page that opened may still be on its way */
  const settles = async (s, frame) => {
    for (const until = Date.now() + 2200; s.waits && s.proved && Date.now() < until;) {
      for (const f of new Set([frame, ...(context.pages?.() ?? []).map((p) => p.mainFrame())])) if (s.waits && f && homeOf(f.url()) === s.home) await look(f);
      if (s.waits && s.proved) await new Promise((done) => { setTimeout(done, 150); });
    }
    if (s.waits && s.proved) await falls(s, frame);
  };
  const WHO = /(^|[/._-])(me|whoami|who|session|sessions|user|users|current|current[-_]?user|viewer|self|account|profile|context|bootstrap|init|initial|state|graphql|trpc|auth|tenant|org|organi[sz]ation|workspace|business|company|garage|clinic|studio)s?($|[/._?-])/i;
  const asksWho = (s) => [...asked].some(([request, m]) => m.s === s && request.method() === 'GET' && !request.isNavigationRequest?.() && ['xhr', 'fetch'].includes(request.resourceType()) && Date.now() - m.at < 30000 && !request.failure?.() && WHO.test(addressOf(request.url())?.pathname ?? ''));
  const isPageItself = (request) => { if (!request?.isNavigationRequest?.()) return false; try { return !request.frame().parentFrame(); } catch { return true; } };

  /** The head of the page that is seen now, where no answer said whose business it is. */
  const look = async (frame) => {
    const url = frame?.url?.() ?? '';
    if (!placeOf(url)) return;
    const s = stateOf(homeOf(url));
    if (!s.entered && !s.in) return;
    /* a cookie that the page set, and nothing was asked for since */
    await besides(s, await cookiesOf(url), {}, frame);
    await s.turning;
    const { turn } = s;
    const { doc, born, from, html, here, got } = (await readOf(s, frame, true)) ?? {}, was = s.old.get(doc);
    if (!got || turn !== s.turn) return;
    /* WHERE OUR NAME IS NOT SEEN NOW, or an address that is new, in a page that changed it by itself: the head may still be the one from before, so it has a second to change */
    const isShown = got.session === 'ours', now = frame.url(), isMoved = screen(now) !== screen(from) && !!frame.parentFrame && !frame.parentFrame();
    if (s.proved && !s.waits && isMoved && isStrange(s, now, false)) suspends(s, now, Date.now(), doc);
    /* a page may draw the name that it kept from before, and ask at once who is signed in: until that is answered its head proves nothing, and then the answer decides */
    if (isShown && (s.waits || !s.proved) && asksWho(s)) return;
    const w = s.waits, fresh = !w || (w.doc && w.doc === doc ? isShown && Date.now() - w.at >= 1000 : born >= w.at - 5);
    if (was && (!was.got || was.html === html || was.got.session === got.session)) return;
    /* a page whose head shows ours comes before the mark that it is an old one: what it showed is as old as the page */
    teach(s, { ...got, shown: [], shared: [], unsure: [], locked: [], leaks: [], taken: [] }, turn, { fresh, at: w ? Math.max(born, w.at) : Date.now(), page: fresh && isShown ? now : '' });
    if (!s.proved || turn !== s.turn) return;
    /* THE PLACE WHERE THE NAME STANDS is kept, and another name there ends the proof, also one that nobody here knows. A place that says a third thing was never the place of the business */
    if (here?.spot && got.session === 'ours') { if (!s.places.has(here.spot)) s.places.set(here.spot, new Set()); if (s.places.get(here.spot).size < 3) s.spot = here.spot; } else if (got.strange && s.spot) { const texts = s.places.get(s.spot).add(here.text); if (texts.size > 2) s.spot = null; await falls(s, frame); }
  };
  /* a page of the product may stand in a frame of another one of it: what is seen around it says whose it is */
  const outer = (frame) => { try { const main = frame.page().mainFrame(); return homeOf(main.url()) === homeOf(frame.url()) ? main : frame; } catch { return frame; } };

  return {
    look,
    /** Before each act: what the lead opened meanwhile, and what the others know. */
    take(places, more = [], signed = null, upTo = gone, unread = []) {
      if (signed) { acts += 1; for (const s of all.values()) s.seen = new Map(); }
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
        if (signed?.[s.home] && !s.turn) { s.entered = true; if (signed[s.home] === 'in') comeIn(s, false); }
        stops(s);
      }
      for (const [home, what, ...row] of more) {
        const s = all.get(home);
        if (!s) continue;
        /* somebody of the check was moved to another business. A product may keep that by the person, and then whoever is signed in as the same one was moved too */
        if (what === 'moved') { const [at, who, why] = row; if (s.in && (!who || !s.who || who === s.who)) s.waits = { at: Math.max(Number(at), s.waits?.at ?? 0), url: '', doc: null, before: null }; } else know(s, what, ...row);
      }
    },
    /** What `judge` says of one request here, and what follows from it at once. `request` is there when a page asks; a step of an address that leads on comes without it. */
    async judged(what, { request = null, headers, from = null, page = false }, place) {
      const s = stateOf(place.space.home ?? originOf(what.url)), frame = frameOf(request), reads = ['GET', 'HEAD', 'OPTIONS'].includes(what.method);
      /* "the same thing, over there": the act by which the business opens was not done here, and what it leads to is asked anew */
      if (from?.opens && !reads) { learn(s, 'unused', from.opens); rows.push([s.home, 'refused', from.opens]); }
      if (what.body === null && /json|^$/.test(what.type ?? '')) {
        const isNone = (of) => { const i = (window.__uxNone ?? []).indexOf(of); if (i < 0) return false; window.__uxNone.splice(i, 1); return true; };
        if (await within(frame?.evaluate(isNone, `${what.method} ${bare(what.url)}`), 1000, false)) what = { ...what, body: '' };
      }
      const cookies = await cookiesOf(what.url);
      await besides(s, cookies, headers, frame);
      let { turn } = s;
      const whole = { ...what, beside: besideOf(cookies, headers), ...(what.action ? { pressed: await within(frame?.evaluate(() => window.__uxWords ?? ''), 1000, '') } : {}) };
      const of = () => judge(whole, { ...place, space: s });
      let said = of();
      if (!said.go && said.kind === 'outside' && s.entered && !reads) { await look(frame); if (s.in) said = of(); }
      if (said.go && said.kind === 'space' && !reads && s.in) { await look(outer(frame)); if (s.waits) await settles(s, outer(frame)); if (s.proved && isAnother(s, what.url)) return { ...said, go: false, kind: 'another' }; said = s.in && !s.proved ? { ...said, go: false, kind: 'unproved' } : of(); }
      if (!said.go) return said;
      if (!reads && !s.in && said.logins?.length) s.who = String(said.logins[0]);
      if (said.door === 'out') { s.turn += 1; goOut(s); s.entered = false; s.numbered = []; s.word = null; s.stepped = false; }
      if (said.door === 'in') { goOut(s); s.entered = false; s.numbered = []; s.not = new Set(); s.led = null; s.stepped = true; await turns(s, frame); }
      if (said.opens) { s.turn += 1; s.led = null; learn(s, 'used', said.opens); if (!s.since) s.sinceNow = Date.now(); }
      if (said.kind === 'space' || said.opens) { for (const t of said.texts) learn(s, 'text', t); for (const d of said.days) learn(s, 'day', d); }
      for (const v of said.heard ?? []) if (said.kind === 'read') learn(s, 'heard', v);
      if (said.moves && !said.opens && s.proved) await falls(s, frame); else if (said.moves && !said.opens) { s.later = []; await turns(s, frame); }
      if (['in', 'out'].includes(said.door) || said.opens || said.moves) turn = s.turn;
      const mine = { said, s, turn, at: Date.now(), place };
      /* until our name is seen once more nobody knows for sure where this arrived */
      if (said.kind === 'space' && !reads && s.went.length < 50) s.went.push(said.what);
      if (page && reads && isStrange(s, what.url, true)) suspends(s, what.url, mine.at);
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
        const began = request.timing?.()?.startTime, at1 = began > 0 ? Math.floor(began) : Date.now() - 300;
        if (isPageItself(request) && isStrange(s, url, true)) suspends(s, url, at1);
        try { mine = { said: judge({ method: 'GET', url, body: '' }, { ...place, space: s }), s, turn: s.turn, at: at1 }; } catch { return; }
        if (!mine.said.spaceOf) return;
      }
      const { said, s, turn, at } = mine, status = response.status(), headers = response.headers();
      /* nothing was done here, and the act goes on: at the same address with a slash more it was not judged anew */
      if ([307, 308].includes(status) && request.method() !== 'GET') {
        try { const there = `${request.method()} ${bare(new URL(headers.location ?? '', url).href)}`; if (!hops.some((h) => h.key === there)) hops.push({ key: there, mine }); } catch { /* it leads nowhere */ }
        return;
      }
      const type = headers['content-type'] ?? '';
      /* a file that came is no page: nobody was moved by it */
      if (s.waits?.url === url && isPageItself(request) && (!/html/.test(type) || /attachment/i.test(headers['content-disposition'] ?? '')) && !headers.location) s.waits = s.waits.before;
      const to = headers.location ?? /^([^;]+)/.exec(headers['x-action-redirect'] ?? '')?.[1] ?? '', led = s.led === url || (s.proved && !!s.waits && isPageItself(request)), server = Date.parse(headers.date ?? '') || Date.now();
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
        teach(s, got, turn, { what: said.what, by, at, page: isPageItself(request) ? url : frameOf(request)?.url() ?? '' });
        if (s.proved && !s.waits && !isPageItself(request)) treadsBy(s, url);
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
