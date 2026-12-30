// What runs inside the browser tool: a context for one role on one device in one language, how it comes in, and one visit of a screen.
// Each function is sent there as text, so it uses nothing but what it is given. What may go out is held by `setup` of the check itself.

/** Until the page rests: nothing was asked and nothing moved for a while. What it asks again and again by itself is not waited for. */
export async function rest(q, most = 8000) {
  const from = Date.now(), again = (r) => (q.asked.get(`${r.method()} ${r.url().split('?')[0]}`) ?? 0) >= 4;
  let shape = '', since = Date.now();
  for (;;) {
    await q.tab.waitForTimeout(120).catch(() => undefined);
    const now = await q.tab.evaluate(() => `${document.readyState} ${document.body?.innerText.length} ${document.body?.getElementsByTagName('*').length} ${!!document.querySelector('[aria-busy="true"]')} ${document.fonts.status} ${document.getAnimations().some((a) => a.playState === 'running' && a.effect?.getComputedTiming().endTime !== Infinity)}`).catch(() => String(Date.now()));
    if (now !== shape) { shape = now; since = Date.now(); }
    if (![...q.pending].some((r) => !again(r)) && Date.now() - since >= 400 && !now.startsWith('loading')) return true;
    if (Date.now() - from >= most) return false;
  }
}

/** The way in, as the lead wrote it. The first that is seen of that name; what is not there is said by its words. */
export async function doSteps(q, steps, address, fns) {
  const { tab } = q;
  const quoted = (text) => (text.includes('"') ? `'${text}'` : `"${text}"`);
  const seen = async (tries, what) => {
    for (let turn = 0; turn < 12; turn += 1) {
      for (const all of tries) for (let i = 0, n = Math.min(await all.count().catch(() => 0), 8); i < n; i += 1) if (await all.nth(i).isVisible().catch(() => false)) return all.nth(i);
      await tab.waitForTimeout(250);
    }
    throw new Error(`there is no ${what} on the screen`);
  };
  const field = (name) => seen([true, false].flatMap((exact) => [tab.getByLabel(name, { exact }), tab.getByPlaceholder(name, { exact })]).concat([tab.locator(`[name=${quoted(name)}], [id=${quoted(name)}]`), tab.locator(`xpath=//label[normalize-space()=${quoted(name)}]/following::*[self::input or self::select or self::textarea][1]`)]), `field "${name}"`);
  for (const step of steps) {
    if (step.open !== undefined) await tab.goto(new URL(step.open, address).href, { timeout: 15000, waitUntil: 'commit' });
    else if (step.press !== undefined) {
      const named = [true, false].flatMap((exact) => ['button', 'link', 'tab', 'menuitem'].map((role) => tab.getByRole(role, { name: step.press, exact })));
      await (await seen([...named, tab.getByText(step.press, { exact: true }), tab.getByText(step.press)], `"${step.press}" to press`)).click({ timeout: 5000 });
    } else if (step.type !== undefined || step.secret !== undefined) await (await field(step.into)).fill(step.type ?? step.value);
    else if (step.choose !== undefined) await (await field(step.into)).selectOption({ label: step.choose });
    else if (step.wait !== undefined) await tab.waitForTimeout(Math.min(step.wait, 20) * 1000);
    await fns.rest(q);
  }
}

/** Opens the context of one role, with the hold on it before its first page. */
export async function enter(page, order, fns) {
  const all = page.context().__quick ??= new Map();
  await all.get(order.name)?.context.close().catch(() => undefined);
  const context = await page.context().browser().newContext({
    viewport: order.viewport, deviceScaleFactor: order.scale, isMobile: order.touch, hasTouch: order.touch, ignoreHTTPSErrors: !order.real,
    ...(order.real ? { serviceWorkers: 'block' } : {}), ...(order.locale ? { locale: order.locale } : {}), ...(order.agent ? { userAgent: order.agent } : {}), ...(order.state ? { storageState: order.state } : {}),
  });
  const tab = await context.newPage();
  const q = { context, tab, asked: new Map(), pending: new Set(), reading: new Set(), auth: {}, hold: null, touch: order.touch, order: { address: order.address, origins: order.origins } };
  const fresh = () => Object.assign(q, { calls: [], errors: [], console: [], outside: [], dialogs: [], answers: [], held: [], counts: [], download: false });
  q.fresh = fresh;
  fresh();
  await fns.setup(tab, { origins: order.origins, script: fns.script, places: order.places, ...(order.real ? fns.inReal : {}) }, { judge: fns.judge, frame: fns.frame, lastLook: fns.lastLook });
  const ux = context.__ux, inside = (url) => { try { return order.origins.includes(new URL(url).origin); } catch { return false; } };

  /* a browser without a door: where the server sends on is read before the browser goes there, and outside it does not go */
  if (order.straight) await context.route((url) => inside(url.href), async (route) => {
    const request = route.request(), reads = ['GET', 'HEAD'].includes(request.method());
    if (/event-stream/.test(request.headers().accept ?? '')) return route.continue();
    try {
      const answer = await route.fetch({ maxRedirects: 0, timeout: 12000 });
      let at = request.url(), said = answer;
      for (let i = 0; i < 10 && [301, 302, 303, 307, 308].includes(said.status()) && said.headers().location; i += 1) {
        at = new URL(said.headers().location, at).href;
        if (!inside(at)) { q.outside.push({ type: request.resourceType(), origin: new URL(at).origin }); return await route.abort('aborted'); }
        said = await context.request.get(at, { maxRedirects: 0, timeout: 12000 });
      }
      if (said === answer) return await route.fulfill({ response: answer });
      if (reads) return await route.continue();
      /* what was sent is not sent again: the page is only told where to go */
      return await route.fulfill(request.resourceType() === 'document' ? { status: 200, contentType: 'text/html', body: `<meta http-equiv="refresh" content="0;url=${at.replace(/"/g, '%22')}">` } : { response: said });
    } catch { return route.abort('aborted').catch(() => undefined); }
  });

  /* while a screen is only looked at after something was opened in it, nothing is saved, also in a place for trying */
  await context.route((url) => !!q.hold && inside(url.href), async (route) => {
    const request = route.request();
    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method())) return route.fallback();
    const headers = request.headers();
    let said = { go: false, what: `${request.method()} ${new URL(request.url()).pathname}` };
    try { said = fns.judge({ method: request.method(), url: request.url(), type: headers['content-type'], body: request.postData(), action: !!headers['next-action'] }, { level: 'look' }); } catch { /* what cannot be judged does not go */ }
    if (said.go && said.kind === 'read') return route.fallback();
    q.held.push(said.what);
    return route.abort('blockedbyclient');
  });

  const cut = (text) => String(text).split('\n')[0].slice(0, 300);
  context.on('request', (request) => {
    const key = `${request.method()} ${request.url().split('?')[0]}`;
    q.asked.set(key, (q.asked.get(key) ?? 0) + 1);
    q.pending.add(request);
    const body = request.method() === 'POST' ? request.postData() ?? '' : '';
    if (/view|event/i.test(body) && inside(request.url()) && /track|collect|analytics|beacon|pixel|page-?_?view|\bhits?\b|counter/i.test(new URL(request.url()).pathname)) q.counts.push(JSON.stringify([`POST ${new URL(request.url()).pathname}`, body.slice(0, 2000)]));
    if (!inside(request.url()) || !['xhr', 'fetch'].includes(request.resourceType())) return;
    for (const [name, value] of Object.entries(request.headers())) if (/^(authorization|apikey|api-key)$|^x-|token|csrf|xsrf|tenant/i.test(name)) q.auth[name] = value;
  });
  context.on('requestfinished', (request) => q.pending.delete(request));
  context.on('requestfailed', (request) => {
    q.pending.delete(request);
    const type = request.resourceType(), url = request.url();
    if (/^(data|blob|about|chrome)/.test(url)) return;
    if (!inside(url)) { q.outside.push({ type, origin: new URL(url).origin }); return; }
    const why = request.failure()?.errorText ?? '';
    if (/ABORTED|BLOCKED_BY_CLIENT|blockedbyclient/i.test(why)) return;
    q.calls.push({ method: request.method(), url, status: 0, type, failed: why });
  });
  const reads = (request) => {
    if (request.method() === 'GET') return true;
    try { return request.method() === 'POST' && fns.judge({ method: 'POST', url: request.url(), type: request.headers()['content-type'], body: request.postData() }, { level: 'look' }).kind === 'read'; } catch { return false; }
  };
  context.on('response', (response) => {
    const request = response.request(), url = response.url(), status = response.status(), type = request.resourceType();
    if (!inside(url)) return;
    q.calls.push({ method: request.method(), url, status, type });
    const form = response.headers()['content-type'] ?? '';
    if (status < 200 || status > 299 || !['xhr', 'fetch', 'document'].includes(type) || !/json|text\/html/.test(form) || q.answers.length >= 60 || !reads(request)) return;
    const answers = q.answers, read = Promise.race([response.text(), new Promise((done) => { setTimeout(() => done(null), 3000); })]).then((body) => { if (body && body.length <= 400_000) answers.push({ method: request.method(), url, post: request.postData() ?? undefined, type: /json/.test(form) ? 'json' : 'html', body }); }).catch(() => undefined).finally(() => q.reading.delete(read));
    q.reading.add(read);
  });
  context.on('weberror', (error) => { const at = error.error(); q.errors.push(cut(at?.message ?? at)); });
  context.on('console', (message) => { if (message.type() === 'error' && q.console.length < 5 && !message.text().startsWith('Failed to load resource')) q.console.push(cut(message.text())); });
  tab.on('dialog', (dialog) => {
    if (dialog.type() === 'beforeunload') return dialog.accept().catch(() => undefined);
    q.dialogs.push(`${dialog.type()}: ${cut(dialog.message())}`);
    return dialog.dismiss().catch(() => undefined);
  });
  tab.on('download', (file) => { q.download = true; file.cancel().catch(() => undefined); });
  context.on('page', (other) => { if (other !== tab) other.close().catch(() => undefined); });
  q.sent = () => [...new Set([...q.held, ...ux.sent.splice(0).filter((s) => !s.go && s.kind !== 'counts').map((s) => s.what)])];
  all.set(order.name, q);
  try {
    if (order.steps?.length) {
      if (order.steps[0].open === undefined) { await tab.goto(order.address, { timeout: 15000, waitUntil: 'commit' }); await fns.rest(q); }
      await fns.doSteps(q, order.steps, order.address, fns);
    }
  } catch (error) {
    all.delete(order.name);
    await context.close().catch(() => undefined);
    return { fell: cut(error.message) };
  }
  return { at: tab.url() };
}

/** One screen: opened anew by its address, waited for, read. With `press` something in it is opened first, and then nothing is saved. */
export async function visit(page, order, fns) {
  const q = page.context().__quick?.get(order.name);
  if (!q) return { gone: true };
  const { tab } = q;
  await tab.goto('about:blank', { timeout: 5000 }).catch(() => undefined);
  await Promise.race([Promise.all(q.reading), new Promise((done) => { setTimeout(done, 1500); })]);
  q.fresh();
  q.sent();
  q.asked.clear();
  q.pending.clear();
  q.hold = order.press || order.link ? 'look' : null;
  let fell = null;
  const answer = await tab.goto(order.url, { timeout: 15000, waitUntil: 'commit' }).catch((error) => { fell = String(error.message).split('\n')[0].replace(/https?:\/\/\S+/g, 'an address').slice(0, 200); return null; });
  const seen = { status: answer?.status() ?? 0, ...(q.download ? { download: true } : fell ? { fell } : {}) };
  if (!fell) {
    seen.rested = await fns.rest(q);
    if (order.press) {
      const at = tab.locator(order.press.path).first();
      seen.pressed = await at.click({ timeout: 2500 }).then(() => true, () => false);
      if (seen.pressed) await fns.rest(q, 5000);
    }
    /* a link is pressed where it stands, because the page may do something else with it than its address says */
    if (order.link) {
      const before = q.calls.length, page = (url) => url.split('#')[0];
      const there = await tab.evaluate(({ path, href }) => {
        const fits = (el) => !!el && el.matches('a[href], area[href]') && el.href === href;
        let link = null;
        try { link = document.querySelector(path); } catch { /* it is looked for by its address */ }
        if (!fits(link)) link = [...document.querySelectorAll('a[href], area[href]')].find(fits);
        if (!link) return false;
        link.removeAttribute('target');
        setTimeout(() => link.click(), 0);
        return true;
      }, order.link).catch(() => false);
      if (there) {
        await tab.waitForTimeout(150);
        seen.rested = await fns.rest(q, 5000);
        const came = q.calls.slice(before).filter((c) => c.type === 'document' && c.status && page(c.url) === page(tab.url())).at(-1);
        if (came) seen.status = came.status;
      } else Object.assign(seen, { status: 0, unled: true });
    }
    const read = await tab.evaluate(fns.readScreen, { width: tab.viewportSize().width, mark: order.mark ?? null }).catch((error) => ({ fell: `the page could not be read: ${String(error.message).split('\n')[0].slice(0, 200)}` }));
    Object.assign(seen, read);
    if (read.odd) {
      for (const more of [fns.readSums, fns.readCounts]) seen.odd.push(...await tab.evaluate(more).catch(() => []));
      const twice = new Map();
      for (const c of q.counts) twice.set(c, (twice.get(c) ?? 0) + 1);
      for (const [c, n] of twice) if (n > 1) { const [name, body] = JSON.parse(c); seen.odd.push({ kind: 'counted', what: `counted: ${name}`, words: String(body).slice(0, 90) }); }
      /* what lies open over the page, on a phone that is low: can its last button be reached? */
      const view = tab.viewportSize(), high = q.touch && view.width < 500 ? await tab.evaluate(fns.readLow).catch(() => []) : [];
      if (high.length) {
        await tab.setViewportSize({ width: view.width, height: 560 });
        await tab.waitForTimeout(250);
        for (const low of await tab.evaluate(fns.readLow).catch(() => [])) {
          const { path, what, words, by, window: asks } = low;
          if (by > 4 && (asks || (high.find((h) => h.path === path)?.by ?? 99) <= 4)) seen.odd.push({ kind: 'low', what, words, by, path });
        }
        await tab.setViewportSize(view);
      }
    }
    /* a picture for each thing that was asked for, with a ring where it stands on the screen */
    for (const what of order.shots ?? []) {
      const at = seen.odd?.find((o) => o.what === what);
      if (at?.kind === 'low') await tab.setViewportSize({ width: tab.viewportSize().width, height: 560 });
      /* a page that is too wide is drawn smaller, as a phone does it for two fingers, so that the picture holds the whole of it */
      if (at?.kind === 'wide') await tab.evaluate(() => { window.__uxWhole = true; for (const m of document.querySelectorAll('meta[name="viewport" i]')) m.content = m.content.replace(/,minimum-scale=1$/, ''); return new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(done)); }); }).catch(() => undefined);
      if (at?.path || at?.box) await tab.evaluate(fns.showPlace, { path: at.path, box: at.box, whole: at.kind === 'wide' }).catch(() => null);
      const png = await tab.screenshot({ type: 'png', timeout: 8000 }).catch(() => null);
      if (png) (seen.pictures ??= {})[what] = png.toString('base64');
      await tab.evaluate(() => { document.querySelectorAll('[data-quick-ring]').forEach((el) => el.remove()); if (window.__uxWhole) { window.__uxWhole = false; for (const m of document.querySelectorAll('meta[name="viewport" i]')) m.setAttribute('content', m.content); } }).catch(() => undefined);
    }
  }
  await Promise.race([Promise.all(q.reading), new Promise((done) => { setTimeout(done, 3000); })]);
  seen.at = tab.url();
  q.hold = null;
  /* a refusal for haste is about whoever asks so fast, and not about the product */
  const heads = answer?.headers() ?? {}, wait = Number(heads['retry-after']);
  const human = !fell && (seen.status >= 400 || /\/challenge\b/.test(seen.at)) && await tab.evaluate(() => /verify (that )?you('re| are) (a )?human|are you (a )?(human|robot)|not a (robot|bot)|just a moment|checking your browser|unusual (traffic|activity)|אינך רובוט|לא רובוט|שאתה אנושי|שאתם אנושיים/i.test(`${document.title} ${document.body?.innerText.slice(0, 3000)}`) || !!document.querySelector('iframe[src*="challenges.cloudflare.com"], iframe[src*="captcha"]')).catch(() => false);
  if (seen.status === 429 || heads['cf-mitigated'] || human || q.calls.some((c) => c.status === 429)) seen.haste = { wait: wait > 0 ? wait : 0 };
  return { ...seen, held: q.sent(), calls: q.calls, errors: [...new Set(q.errors)], console: q.console, outside: q.outside, dialogs: q.dialogs, answers: q.answers, auth: q.auth };
}

/** Several screens by one call, because each call has its price. It stops at one that did not answer, and for a stranger at one that moved them on: they are no stranger any more. */
export async function visits(page, { name, list, stranger }, fns) {
  const all = [], form = (url) => url.replace(/\/+$/, '');
  for (const order of list) {
    const seen = await Promise.race([fns.visit(page, { name, ...order }, fns), new Promise((done) => { setTimeout(() => done({ stuck: true }), 35000); })]);
    all.push(seen);
    if (seen.stuck || seen.gone || (stranger && seen.at && form(seen.at) !== form(order.url))) break;
  }
  return all;
}

/** What lets this role in, for another copy or for asking again in its name. It stays in memory. */
export const stateOf = async (page, { name }) => page.context().__quick.get(name).context.storageState();

export async function leave(page, { name }) {
  const all = page.context().__quick, q = all?.get(name);
  all?.delete(name);
  await q?.context.close().catch(() => undefined);
  return true;
}
