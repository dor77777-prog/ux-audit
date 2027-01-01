// What `meet` does inside the browser tool. As in page.mjs, `meetStep` is sent there as text and uses nothing from outside itself but what it is given. All of it happens in tabs beside
// the member's own, which stays as it is: several old pages of one record, one that only stands and waits, and those that are loaded anew. The tabs live from call to call until `close`.

/**
 * One call. `order.do`: `look` (what the pages of a record offer, and its row in a list), `opens` (what stands there only after a button was pressed), `first` (an act on a page of today, and what it changed), `open` (the old pages, one for each act
 * that will be tried), `tries` (one act after another, each on an old page of its own, and what is stored after each), `read`, `moment` (a press at a time that was agreed), `close`.
 */
export async function meetStep(home, order, { ux, quiet, clean, unheard, controlsHere, standsHere, rowHere, wordsHere, keyOf, differ, undone, livingOf, markSecrets }) {
  const context = home.context(), wait = (ms) => new Promise((done) => { setTimeout(done, ms); }), heard = ['said', 'told', 'fell', 'files', 'papers'].map((k) => [k, ux[k]?.length]);
  const side = context.__uxMeet ??= { home, had: new Set(context.pages()), tabs: new Map(), session: await quiet(home.evaluate(() => [location.origin, Object.entries(sessionStorage)]), null) };
  const wayOf = (url) => { try { const u = new URL(url); return clean(`${u.pathname}${u.hash.length > 2 ? u.hash : ''}`); } catch { return String(url); } };

  /** A tab of ours. A window of the system would stop it: what it says is kept, a question is answered with yes, and what is asked for gets a word. */
  const tabOf = async (name) => {
    const there = side.tabs.get(name);
    if (there && !there.page.isClosed()) return there;
    const page = await context.newPage(), t = { name, page, answers: [], errors: [], pending: new Set(), often: new Map() };
    await quiet(page.setViewportSize(order.viewport));
    await page.addInitScript(({ kept, mark }) => {
      const note = (kind, text) => { try { sessionStorage.setItem('__uxAsked', JSON.stringify([...JSON.parse(sessionStorage.getItem('__uxAsked') ?? '[]'), { kind, text: String(text ?? '') }])); } catch { /* closed to the page */ } };
      window.alert = (text) => { note('alert', text); }; window.confirm = (text) => { note('confirm', text); return true; }; window.prompt = (text, usual) => { note('prompt', text); return usual || mark; }; window.print = () => {};
      if (kept && location.origin === kept[0]) try { for (const [k, v] of kept[1]) if (sessionStorage.getItem(k) === null) sessionStorage.setItem(k, v); } catch { /* closed to the page */ }
    }, { kept: side.session, mark: order.mark ?? 'Zmark' });
    page.on('request', (r) => { t.pending.add(r); const at = r.url().split('?')[0]; t.often.set(at, (t.often.get(at) ?? 0) + 1); });
    for (const kind of ['requestfinished', 'requestfailed']) page.on(kind, (r) => t.pending.delete(r));
    page.on('pageerror', (e) => t.errors.push(clean(String(e.message).split('\n')[0].slice(0, 160))));
    page.on('response', (answer) => {
      const request = answer.request();
      let main = false;
      try { main = request.isNavigationRequest() && request.frame() === page.mainFrame(); } catch { /* it is going */ }
      if (new URL(answer.url()).hostname !== new URL(order.record).hostname && !main) return;
      if (main) t.main = { status: answer.status(), type: answer.headers()['content-type'] ?? '' };
      if (request.method() !== 'GET' || main || (answer.status() >= 500 && /^(xhr|fetch|document)$/.test(request.resourceType()))) t.answers.push({ method: request.method(), path: clean(new URL(answer.url()).pathname), status: answer.status(), at: Date.now() });
    });
    side.tabs.set(name, t);
    return t;
  };
  /* until it rests: loaded, nothing of its own on the way, and the same for a moment. What is asked for again and again is a page that keeps itself up to date */
  const rest = async (t, from, still = 180, most = 6000, moved = async () => undefined) => {
    for (let shape = '', since = Date.now(); Date.now() - from < most && !unheard();) {
      await wait(45);
      const now = await quiet(t.page.evaluate(() => `${location.href} ${document.readyState} ${document.body?.innerText.length} ${document.getElementsByTagName('*').length} ${!!document.querySelector('[aria-busy="true"]')}`), String(Math.random()));
      if (now !== shape) { shape = now; since = Date.now(); await moved(); }
      const stood = Date.now() - since, busy = [...t.pending].some((r) => !/^(eventsource|websocket|ping|media)$/.test(r.resourceType()) && !(r.method() === 'GET' && !r.isNavigationRequest() && (t.often.get(r.url().split('?')[0]) ?? 0) > 3) && !(stood > 1200 && !/^(document|xhr|fetch)$/.test(r.resourceType())));
      if (stood >= still && !busy && !now.includes(' loading ')) return;
    }
  };
  const load = async (t, url) => {
    /* whoever listens for the leaving of a half filled page goes with the page */
    await quiet(t.page.evaluate(() => { document.open(); document.close(); }));
    if (t.page.url() !== 'about:blank') await quiet(t.page.goto('about:blank'));
    Object.assign(t, { answers: [], errors: [], main: null });
    const from = Date.now();
    await quiet(t.page.goto(url, { timeout: 9000, waitUntil: 'load' }), null);
    await rest(t, from, 130);
    return stand(t);
  };
  const linesOf = async (t) => (await quiet(t.page.evaluate(wordsHere), [])).map((l) => ({ ...l, text: clean(l.text) }));
  /** What stands in a tab now: every control with what is in it, and every line that is not of the shell. */
  const stand = async (t) => {
    const { controls = [] } = await quiet(t.page.evaluate(controlsHere, true), {}), here = await quiet(t.page.evaluate(standsHere, { kinds: controls.map((c) => c.kind), words: controls.map((c) => c.words) }), { more: [], type: '' });
    const count = new Map(), lines = await linesOf(t);
    const all = controls.map((c, i) => { const key = keyOf(c), n = count.get(key) ?? 0, more = here.more[i] ?? {}; count.set(key, n + 1); return { ...c, i, key, ...(n ? { n } : {}), ...more, ...(more.field ? { field: { ...more.field, value: clean(more.field.value) } } : {}) }; });
    return { controls: all, lines: lines.filter((l) => !l.bar && !l.button).map(({ text, calls }) => ({ text, ...(calls ? { calls } : {}) })), status: t.main?.status ?? 200, landed: wayOf(t.page.url()), naked: (!/html/.test(here.type) && !!here.type) || ((t.main?.status ?? 200) >= 400 && !all.length && lines.length <= 3 && !here.dressed) };
  };
  /** The pages of one record as one state (see meet-state.mjs). It is there where something of what it was still stands under its address. */
  const stateOf = (stands, pages, base) => {
    const fold = (t) => t.replace(/\d[\d.,:/-]*/g, '#'), first = stands[0], own = base ? new Set(base.lines.filter((l) => !l.page).map((l) => fold(l.text))) : null, kept = own ? new Set(first.lines.map((l) => fold(l.text)).filter((l) => own.has(l))).size : 1;
    const there = first.status < 400 && kept >= Math.max(1, (own?.size ?? 0) * (first.landed === wayOf(order.record) ? 0.2 : 0.5));
    const tagged = (list) => stands.flatMap((s, i) => list(s).map((x) => ({ ...x, page: pages[i] })));
    const controls = tagged((s) => s.controls.filter((c) => !c.shell)), fields = {};
    for (const c of controls) if (c.field && c.field.type !== 'password') fields[`${c.page}|${c.key}${c.n ? `~${c.n + 1}` : ''}`] = c.field.value;
    return { there, status: first.status, landed: first.landed, lines: tagged((s) => s.lines.map(({ text }) => ({ text }))), controls, fields };
  };
  const slim = (state) => ({ ...state, controls: state.controls.map(({ key, page, off, words, kind, folded, menu }) => ({ key, page, words, kind, ...(off ? { off } : {}), ...(menu ? { menu, folded } : {}) })) });
  const readAll = async (base) => stateOf(await Promise.all(order.pages.map(async (page, i) => load(await tabOf(`fresh${i}`), order.record + page))), order.pages, base);
  const snap = async (t, path) => {
    if (!path) return;
    await quiet(t.page.evaluate(markSecrets, { secrets: ux.secrets }));
    await quiet(t.page.screenshot({ path, type: 'png', scale: 'css', timeout: 4000, style: 'html,body{overflow-x:clip!important}', mask: [t.page.locator('[data-ux-secret]')] }));
  };

  const elementAt = async (t, i) => (await quiet(t.page.evaluateHandle((n) => window.__uxControls?.[n] ?? null, i), null))?.asElement() ?? null;
  const rowAt = async (t, what, n) => (await quiet(t.page.evaluateHandle(([w, i]) => (w === 'acts' ? window.__uxRow?.acts[i] : window.__uxRow?.[w]) ?? null, [what, n]), null))?.asElement() ?? null;
  const press = async (t, el) => { const from = Date.now(); if (!await quiet(el.click({ timeout: 2500, noWaitAfter: true }).then(() => true), false)) await quiet(el.evaluate((x) => x.click())); return from; };
  /* where a control stands may be called by what the record holds, and is called otherwise on another record: then the one of its kind and words is meant */
  const alike = (controls, key) => { const parts = (k) => k.split('|'), all = controls.filter((x) => !x.shell && parts(x.key)[0] === parts(key)[0] && parts(x.key).at(-1) === parts(key).at(-1) && parts(key).at(-1) !== '*'); return all.length === 1 ? all[0] : undefined; };
  /** The same control on this page, in its menu where it has one. */
  const find = async (t, { key, n = 0, menu }) => {
    for (let once = 0; once < 2; once += 1) {
      const { controls } = await stand(t), c = controls.find((x) => x.key === key && (x.n ?? 0) === n) ?? alike(controls, key);
      if (!c) return null;
      if (!c.folded || once) return { el: await elementAt(t, c.i), c };
      const opener = controls.find((x) => x.words === (menu ?? c.menu) && x.i !== c.i && !x.folded);
      if (!opener) return { el: await elementAt(t, c.i), c };
      await rest(t, await press(t, await elementAt(t, opener.i)), 120, 1500);
    }
    return null;
  };
  /** Presses what shows a form or a menu, and waits until something came. */
  const openIt = async (t, by) => {
    const got = await find(t, by);
    if (!got?.el || got.c.off) return false;
    const had = got.c, count = () => quiet(t.page.evaluate(() => document.querySelectorAll('input, textarea, select, button, [role]').length), 0), was = await count(), from = await press(t, got.el);
    /* what is asked of the server first comes a moment later */
    await rest(t, from, 150, 2500);
    if (await count() === was && had.opens) { await wait(250); await rest(t, from, 100, 2500); }
    return true;
  };
  /** The nth of the choices of the open menu that is not chosen yet. */
  const choiceOf = async (t, el, pick) => (await quiet(el.evaluateHandle((first, n) => {
    const box = first.closest('[role=menu], [role=listbox], ul, ol') ?? first.parentElement, role = first.getAttribute('role');
    const all = [...box.querySelectorAll(role ? `[role="${role}"]` : first.localName)].filter((x) => x.checkVisibility({ visibilityProperty: true }) && x.getAttribute('aria-disabled') !== 'true'), open = all.filter((x) => !['aria-checked', 'aria-selected', 'aria-pressed'].some((a) => x.getAttribute(a) === 'true'));
    return (open.length ? open : all)[n] ?? null;
  }, pick), null))?.asElement() ?? null;
  const put = async (el, { type, tag }, value) => {
    if (type === 'checkbox' || type === 'radio') { if (await quiet(el.evaluate((x) => x.checked), false) !== (value === 'yes')) await quiet(el.evaluate((x) => x.click())); } else if (tag === 'select') await quiet(el.selectOption({ value }, { timeout: 1500 }));
    else await quiet(el.fill(value, { timeout: 2000, force: true }));
  };
  /* what a window asks for before it goes on: whatever the field takes */
  const guess = ({ type, tag, value, options, min }) => {
    if (value && type !== 'checkbox') return null;
    if (tag === 'select') return options?.find((o) => !o.off && o.value)?.value ?? null;
    /* the day of the copy, given from outside: this runs in the tool's own process, where the clock is the real one */
    const day = order.tomorrow;
    return { checkbox: null, radio: null, password: null, file: null, number: String(Number(min ?? 0) + 1), date: day, 'datetime-local': `${day}T10:00`, time: '10:00', month: day.slice(0, 7), email: 'meet@example.com', tel: '050-0000111', url: 'https://example.com' }[type] ?? (/^(checkbox|radio|password|file)$/.test(type) ? null : order.mark ?? 'Zmark');
  };
  const NO = /^(no|cancel|close|back|dismiss|not now|keep( it)?|×|✕|x|ביטול|לא|חזרה|סגירה|להשאיר|סגור)$/i, SURE = /yes|ok|confirm|sure|save|send|delete|close|כן|אישור|לאשר|שמיר|שליח|מחיק|למחוק|סגיר/i;

  /**
   * One act in one tab, as a person does it: the menu is opened first, a window that comes is filled and gone on with. `at`: the time of the last press, where two press at one moment.
   * What came of it: the answers of the server, the words that the page said since, and whether what was typed still stands there.
   */
  const doAct = async (t, act, { at, depth = 1 } = {}) => {
    Object.assign(t, { answers: [], errors: [], held: undefined });
    const from = wayOf(t.page.url()), calls = new Map(), begun = Date.now(), before = await linesOf(t), through = [], texts = (list) => new Set(list.map((l) => l.text));
    await quiet(t.page.evaluate(() => sessionStorage.removeItem('__uxAsked')));
    const hearing = async () => { for (const l of await linesOf(t)) if (l.calls) calls.set(l.text, true); };
    let el = null, standing = before;
    if (act.row) {
      const row = await quiet(t.page.evaluate(rowHere, act.row), null);
      if (!row) return { missing: true };
      if (act.how === 'follow') el = await rowAt(t, 'follow');
      else if (act.how === 'tick') { await press(t, await rowAt(t, 'tick')); await wait(150); el = (await find(t, act))?.el; } else {
        const n = row.acts.findIndex((a) => a.words === (act.menu ?? act.words));
        if (n < 0) return { missing: true };
        el = await rowAt(t, 'acts', n);
        if (act.menu) { await rest(t, await press(t, el), 120, 1500); el = (await find(t, { ...act, menu: undefined }))?.el; }
      }
      if (!el) return { missing: true };
    } else {
      const stoodThere = act.item ? new Set((await stand(t)).controls.filter((c) => !c.folded).map((c) => `${c.key}~${c.n ?? 0}`)) : null;
      if (act.open && !(act.fill?.length && (await find(t, act.fill[0]))?.el) && !await openIt(t, act.open)) return { missing: true };
      /* a button may be called otherwise once something is written ("Close with a note"), or wake up only then: the element is held on to */
      const early = act.how === 'set' || act.item ? null : await find(t, act.send ?? act);
      for (const f of act.fill ?? []) { const got = await find(t, f); if (!got?.el || got.c.off) return { missing: true }; t.held = got.c.field?.value; await put(got.el, got.c.field ?? {}, f.value); el = got.el; }
      if (act.how === 'set') await quiet(el.evaluate((x) => x.blur()));
      else if (act.item) {
        /* of the menu that was opened: which one it is is asked of the menu, because each record offers others */
        const first = (await stand(t)).controls.find((c) => ['choice', 'tick'].includes(c.kind) && !c.field && !c.off && !c.folded && !stoodThere.has(`${c.key}~${c.n ?? 0}`));
        el = first ? await choiceOf(t, await elementAt(t, first.i), act.pick ?? 0) : null;
        if (!el) return { missing: true };
      } else {
        const canUse = (x) => quiet(x.evaluate((b) => b.isConnected && b.checkVisibility({ visibilityProperty: true }) && !b.disabled && b.getAttribute('aria-disabled') !== 'true'), false), last = act.fill?.at(-1);
        let send = null;
        for (let n = 0; n < 8 && !send; n += 1) {
          if (n) await wait(120);
          if (early?.el && await canUse(early.el)) { send = early.el; break; }
          const got = await find(t, act.send ?? act);
          if (got?.el && !got.c.off) { send = got.el; break; }
          if (!act.fill?.length) break;
          /* drawn anew under another name: the button of the form in which the field stands now */
          const { controls } = await stand(t), field = controls.find((c) => c.key === last.key && (c.n ?? 0) === (last.n ?? 0)), other = field?.sentBy === undefined ? null : controls[field.sentBy];
          if (other && !other.off && n > 1 && !controls.some((c) => c.key === (act.send ?? act).key)) send = await elementAt(t, other.i);
        }
        if (!send) return { missing: true };
        el = send;
        /* another field of the form that has to be filled, and was left empty by whoever made the record */
        await quiet(el.evaluate((b, mark) => { for (const x of b.form && !b.form.noValidate ? b.form.querySelectorAll('input:invalid, textarea:invalid') : []) if (!x.value && /^(text|textarea|search)$/.test(x.type)) { x.value = mark; x.dispatchEvent(new Event('input', { bubbles: true })); } }, order.mark ?? 'Zmark'));
      }
    }
    /* a button may say what it did on itself */
    const labelOf = async () => clean(await quiet(el.evaluate((x) => (x.isConnected && x.matches('button, input, [role=button]') ? (x.innerText || x.value || '').replace(/\s+/g, ' ').trim() : '')), '')), was = act.how === 'press' ? await labelOf() : '';
    const picked = act.item ? clean(await quiet(el.evaluate((x) => (x.innerText || x.getAttribute('aria-label') || '').split('\n').map((l) => l.trim()).find(Boolean) ?? ''), '')).slice(0, 60) : undefined, stood = new Set((await stand(t)).controls.filter((c) => !c.folded).map((c) => `${c.key}~${c.n ?? 0}`));
    let pressed = Date.now();
    if (act.how !== 'set') {
      for (let level = 1; level <= 3; level += 1) {
        const had = new Set((await stand(t)).controls.filter((c) => !c.folded).map((c) => `${c.key}~${c.n ?? 0}`));
        standing = [...before, ...await linesOf(t)];
        if (at && level === depth) while (Date.now() < at) await wait(Math.min(20, at - Date.now()));
        pressed = Date.now();
        await press(t, el);
        await rest(t, pressed, 180, 6000, hearing);
        if (level === 3 || t.answers.length) break;
        const now = await stand(t), fresh = now.controls.filter((c) => c.over && !c.folded && !c.off && !had.has(`${c.key}~${c.n ?? 0}`)), yes = fresh.filter((c) => ['send', 'act'].includes(c.kind) && !NO.test(c.words));
        if (!yes.length) break;
        for (const c of fresh.filter((x) => x.field)) { const value = guess(c.field); if (value !== null) { const got = await find(t, c); if (got?.el) await put(got.el, c.field, value); } }
        const next = yes.find((c) => c.kind === 'send') ?? yes.find((c) => c.words.toLowerCase() === act.words.toLowerCase()) ?? yes.find((c) => SURE.test(c.words)) ?? yes[0];
        el = (await find(t, next))?.el;
        if (!el) break;
        through.push(next.words);
      }
      /* some menus keep what was chosen only when they are closed */
      if (act.item && !t.answers.length) { await quiet(t.page.keyboard.press('Escape')); await rest(t, Date.now(), 200, 4000, hearing); }
    } else await rest(t, pressed, 250, 6000, hearing);
    await hearing();
    const after = await linesOf(t), had = texts(standing), asked = await quiet(t.page.evaluate(() => JSON.parse(sessionStorage.getItem('__uxAsked') ?? '[]')), []), long = (list) => (list ?? []).map(String).filter((x) => x.length > 2), typed = long(act.typed), marks = long(act.marks);
    const now = was ? await labelOf() : '';
    const bubble = t.answers.length ? '' : await quiet(el.evaluate((x) => { const bad = [...x.form?.elements ?? []].find((f) => f.matches?.(':invalid')); return x.form && !x.form.noValidate && bad ? bad.validationMessage : ''; }), '');
    const said = [...new Set([...[...calls.keys()].filter((l) => !texts(before).has(l)), bubble, ...asked.map((a) => clean(a.text)), ...(now && now !== was ? [now] : []), ...after.filter((l) => !l.button && !(!l.calls && marks.some((x) => l.text.includes(x)))).map((l) => l.text).filter((l) => !had.has(l))])].filter((l) => l.length > 1 && !typed.some((x) => l === x));
    const end = await stand(t);
    /* led to another page: what stands on it whenever it is opened is that page, and only the rest was said to her */
    let words = said;
    if (end.landed !== from && end.landed !== wayOf(order.record) && end.status < 400) { const plain = await tabOf('anew'); await load(plain, t.page.url()); const always = new Set([...await linesOf(plain)].map((l) => l.text)); if ((plain.main?.status ?? 200) < 400) words = said.filter((l) => !always.has(l)); }
    return { answers: t.answers.map(({ method, path, status }) => ({ method, path, status })).slice(0, 8), said: words.slice(0, 60), errors: t.errors.slice(0, 3), landed: end.landed, pressed, took: Date.now() - begun, ...(picked ? { picked } : {}), ...(act.fill?.length === 1 && t.held !== undefined ? { held: t.held } : {}), ...(act.how === 'press' && !act.open && !act.row && !t.answers.length && end.landed === from ? { opened: end.controls.filter((c) => !c.shell && !c.folded && !stood.has(`${c.key}~${c.n ?? 0}`)) } : {}), ...(end.naked ? { naked: true } : {}), ...(through.length ? { through } : {}), ...(typed.length ? { keeps: end.controls.some((c) => typed.some((x) => c.field?.value?.includes(x))) } : {}) };
  };
  /* what the page says of the record as it is now is no word to whoever pressed; of a record that is gone, all of it is */
  const wordsOf = (did, now) => { const there = new Set(now.there ? now.lines.map((l) => l.text) : []); return { ...did, said: did.said?.filter((l) => !there.has(l)).slice(0, 12) ?? [] }; };
  const rowNow = async () => { const t = await tabOf('list'); await load(t, order.list.url); return quiet(t.page.evaluate(rowHere, order.tries.find((s) => s.act.row).act.row), null); };

  const out = {};
  if (order.do === 'look') {
    const main = await load(await tabOf('fresh0'), order.record), root = wayOf(order.record).replace(/\/$/, ''), base = stateOf([main], ['']);
    const inner = [...new Set(main.controls.filter((c) => c.to && !c.deed && !c.shell).map((c) => c.to).filter((to) => new URL(to).origin === new URL(order.record).origin && wayOf(to).startsWith(`${root}/`) && !/\d{3,}/.test(wayOf(to).slice(root.length))))].slice(0, 3), stands = [main], pages = [''];
    for (const [i, to] of (order.inner === false ? [] : inner).entries()) { const s = await load(await tabOf(`fresh${i + 1}`), to); if (pages.length < 3 && s.status < 400 && s.controls.some((c) => c.kind === 'send' && !c.shell)) { stands.push(s); pages.push(wayOf(to).slice(root.length)); } }
    const again = await load(await tabOf('fresh0'), order.record), heading = await quiet((await tabOf('fresh0')).page.evaluate(() => (document.querySelector('main h1, h1, main h2, h2')?.textContent ?? '').replace(/\s+/g, ' ').trim()), '');
    const state = stateOf(stands, pages);
    Object.assign(out, { home: side.home.url(), pages, state, status: main.status, landed: main.landed, door: main.landed !== wayOf(order.record) && await quiet((await tabOf('fresh0')).page.evaluate(() => [...document.querySelectorAll('input[type=password]')].some((el) => el.getClientRects().length)), false), heading: clean(heading).slice(0, 80), living: livingOf([base, stateOf([again], [''])]) });
    /* what stands around the record too: on the page of the list, where the member stands, and at the address above it. But what stands in the row of a record is of that record */
    const above = order.record.replace(/\/[^/]*\d[^/]*\/?$/, ''), outside = [...new Set([order.list?.url, /^http/.test(side.home.url()) ? side.home.url() : '', above])].filter((url) => url && new URL(url).origin === new URL(order.record).origin && wayOf(url) !== wayOf(order.record));
    out.around = (await Promise.all(outside.map(async (url, i) => {
      const t = await tabOf(`old${i}`), s = await load(t, url), rows = await quiet(t.page.evaluate((way) => (window.__uxControls ?? []).map((el) => { const row = el.closest('tr, li, [role=row], [role=listitem], article'); return !!row && [...row.querySelectorAll('a[href]')].some((a) => a.href.startsWith(way) && /\d/.test(a.href.slice(way.length))); }), above), []);
      return s.status < 400 ? s.controls.filter((c) => ['act', 'send'].includes(c.kind) && !c.many && !c.shell && !rows[c.i]).map((c) => c.key) : [];
    }))).flat();
    if (order.list) {
      const t = await tabOf('list'), row = { to: order.record, id: order.id, title: out.heading };
      const seen = await load(t, order.list.url), found = await quiet(t.page.evaluate(rowHere, row), null);
      if (found) {
        out.list = { row, text: clean(found.text), acts: [], bulk: [], keys: seen.controls.map((c) => c.key) };
        for (const [n, a] of found.acts.slice(0, 6).entries()) {
          const like = seen.controls.find((c) => c.many && c.words === a.words)?.key ?? keyOf({ kind: 'act', place: '', words: a.words });
          if (!a.opens) { out.list.acts.push({ key: like, words: a.words }); continue; }
          const had = new Set(seen.controls.filter((c) => !c.folded).map((c) => c.key));
          await quiet(t.page.evaluate(rowHere, row)); await rest(t, await press(t, await rowAt(t, 'acts', n)), 120, 1500);
          for (const c of (await stand(t)).controls) if (['act', 'send'].includes(c.kind) && !c.folded && !had.has(c.key)) out.list.acts.push({ key: c.key, words: c.words, menu: a.words });
          await load(t, order.list.url);
        }
        if (found.tick) {
          await quiet(t.page.evaluate(rowHere, row)); const usable = new Set((await stand(t)).controls.filter((c) => !c.off && !c.folded).map((c) => c.key));
          await press(t, await rowAt(t, 'tick')); await wait(200);
          const bulk = (await stand(t)).controls.filter((c) => ['act', 'send'].includes(c.kind) && !c.off && !c.folded && !c.many && !c.shell);
          out.list.bulk = (bulk.some((c) => !usable.has(c.key)) ? bulk.filter((c) => !usable.has(c.key)) : bulk.filter((c) => c.kind === 'send')).slice(0, 3).map((c) => ({ key: c.key, words: c.words }));
        }
      }
    }
  } else if (order.do === 'opens') {
    /* what stands there only after a button was pressed: a form in the place of a title, a menu that is asked of the server. Each on a page of its own */
    out.opened = (await Promise.all(order.ways.map(async (by, i) => {
      const t = await tabOf(`old${i}`), before = await load(t, order.record + by.page), had = new Set(before.controls.filter((x) => !x.folded).map((x) => `${x.key}~${x.n ?? 0}`));
      if (!await openIt(t, by) || t.answers.some((a) => a.method !== 'GET')) return null;
      const now = await stand(t), fresh = now.controls.filter((x) => !x.shell && !x.folded && !had.has(`${x.key}~${x.n ?? 0}`) && x.key !== by.key);
      return now.landed === before.landed && fresh.length ? { by, controls: fresh.map((x) => ({ ...x, page: by.page })) } : null;
    }))).filter(Boolean);
  } else if (order.do === 'first') {
    const t = await tabOf('act'), stood = await load(t, order.act.row ? order.list.url : order.record + order.act.page), before = order.act.page || order.act.row || order.pages.length > 1 ? await readAll(order.base) : stateOf([stood], [''], order.base);
    out.before = slim(before);
    out.did = await doAct(t, order.act, order.moment ?? {});
    if (!out.did.missing && !order.moment) { const after = await readAll(before); out.did = wordsOf(out.did, after); Object.assign(out, { after: slim(after), f: differ(before, after, order.living) }); } else if (out.did.said) out.did.said = out.did.said.slice(0, 12);
    if (order.shot) await snap(t, order.shot);
  } else if (order.do === 'open') {
    const stands = await Promise.all([{ name: 'watch', page: '' }, ...order.olds].map(async (old) => { const t = await tabOf(old.name), s = await load(t, old.list ? order.list.url : order.record + old.page); return { t, old, s }; }));
    for (const { t, s } of stands) t.first = s;
    /* a form that is open already when the record changes: it holds what stood there before */
    await Promise.all(stands.filter((x) => x.old.early).map(async ({ t, old }) => { if (await openIt(t, old.early)) t.first = await stand(t); }));
    const of = (page) => stands.filter((x) => !x.old.list && x.old.page === page), missing = order.pages.filter((p) => !of(p).length), more = await Promise.all(missing.map(async (page, i) => ({ page, s: await load(await tabOf(`fresh${i}`), order.record + page) })));
    out.state = stateOf(order.pages.map((p) => of(p)[0]?.s ?? more.find((m) => m.page === p).s), order.pages, order.base);
    out.living = livingOf(of('').map((x) => stateOf([x.s], [''])));
  } else if (order.do === 'tries') {
    let base = await readAll(order.before), own = false, longest = 0;
    const f = differ(order.before, base, order.living), watch = side.tabs.get('watch'), offers = order.tries.some((s) => s.act.row) ? await rowNow() : null;
    const changed = async (t) => differ(stateOf([t.first], ['']), stateOf([await stand(t)], ['']), order.living).any;
    Object.assign(out, { now: slim(base), f, tries: [], row: offers });
    const words = (t) => t.toLowerCase().replace(/\d+/g, '#').trim(), lead = (t) => words(t).split(/[\s"'’]+/)[0];
    for (const s of f.any || order.anyway ? order.tries : []) {
      const from = Date.now(), t = side.tabs.get(s.name), { act } = s;
      if (out.tries.length && from + longest * 1.3 > order.until) break;
      /* whoever comes back to a page looks at it first: some ask the server then, some every few seconds */
      if (order.patient) {
        await quiet(t.page.bringToFront()); await quiet(t.page.evaluate(() => { for (const [on, what] of [[document, 'visibilitychange'], [window, 'focus']]) on.dispatchEvent(new Event(what)); }));
        while (Date.now() - order.since < order.patient && !await changed(t)) await wait(250);
      }
      if (await changed(t)) { out.tries.push(own ? { i: s.i, later: true } : { i: s.i, itself: true, after: Date.now() - order.since }); continue; }
      const mine = base.controls.filter((c) => !c.off), has = (x) => mine.some((c) => (c.key === x.key && c.page === act.page) || (words(c.words) === words(x.words) && ['act', 'send'].includes(c.kind)));
      const offered = act.how === 'follow' ? !!offers : act.row ? !!offers && (act.how === 'tick' ? offers.tick : offers.acts.some((a) => a.words === (act.menu ?? act.words))) : base.there && (act.open ? has(act.open) : (has(act.send ?? act) || ((act.send ?? act).off && base.controls.some((c) => c.key === (act.send ?? act).key && c.page === act.page))) && (act.fill ?? []).every((x) => mine.some((c) => c.key === x.key) || !!alike(mine, x.key)));
      const akin = offered ? undefined : base.controls.find((c) => f.offered.includes(c.page + c.key) && [[c.words, act.words], [act.words, c.words]].some(([a, b]) => lead(a).length > 3 && lead(b).includes(lead(a))))?.words;
      const after = Date.now() - order.since, raw = await doAct(t, act);
      if (raw.missing) { out.tries.push({ i: s.i, missing: true }); continue; }
      const now = await readAll(order.before), diff = differ(base, now, order.living), back = undone(f, now), did = wordsOf(raw, now), one = { i: s.i, after, offered, ...(akin ? { akin } : {}), did, s: diff, undone: back, there: now.there, value: act.fill?.length === 1 ? now.fields[`${act.page}|${act.fill[0].key}${act.fill[0].n ? `~${act.fill[0].n + 1}` : ''}`] : undefined };
      if (back || !diff.any || !offered || did.errors.length || did.naked || did.answers.some((a) => a.status >= 400)) { await snap(t, s.shot); one.shot = s.shot; }
      out.tries.push(one);
      own ||= diff.any; base = now; longest = Math.max(longest, Date.now() - from);
      /* where her act opened again what his had closed, the next one would meet something else */
      const opened = f.closed.some((k) => now.controls.some((c) => !c.off && c.page + c.key === k));
      if (back || opened || (now.there !== out.now.there) || (s.ends && diff.any) || unheard()) break;
    }
    out.last = slim(base);
    if (watch && !watch.page.isClosed() && !own && await changed(watch)) out.itself = Date.now() - order.since;
  } else if (order.do === 'read') { out.state = slim(await readAll(order.base)); if (order.f) out.undone = undone(order.f, out.state); if (order.from) out.s = differ(order.from, out.state, order.living); if (order.shot) await snap(await tabOf('fresh0'), order.shot); }
  else if (order.do === 'close') {
    for (const { page } of side.tabs.values()) { await quiet(page.evaluate(() => { document.open(); document.close(); })); await quiet(page.close()); }
    for (const extra of context.pages()) if (!side.had.has(extra)) await quiet(extra.close());
    delete context.__uxMeet;
    await quiet(side.home.bringToFront());
  }
  /* what these tabs said behind the scenes is not said by the member's own page */
  for (const [k, n] of heard) if (n !== undefined && ux[k].length > n) ux[k].length = n;
  return out;
}
