// The report in a real browser: what no reading of its text can tell. Needs playwright-cli
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';
import { TOOL } from './audit-bench.mjs';
import { circled } from './sample/make/circles.mjs';
import { WORK_FILES, large } from './sample/make/large.mjs';
import { playStories } from './sample/make/stories.mjs';
import { spawnSync } from 'node:child_process';
import { makePage } from '../skills/ux-audit/scripts/lib/page.mjs';
import { findTool, installedBrowser, runTool } from '../skills/ux-audit/scripts/lib/person/tool.mjs';

const SAMPLE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'sample');
const base = mkdtempSync(path.join(tmpdir(), 'ux-page-')), session = `ux-page-${process.pid}`;
const skip = !findTool() && 'no playwright-cli on this computer';
let server, address;

before(async () => {
  if (skip) return;
  const pages = {};
  for (const language of ['he', 'en']) {
    const home = path.join(base, language);
    cpSync(path.join(SAMPLE, language), home, { recursive: true });
    const run = path.join(home, 'runs', readdirSync(path.join(home, 'runs')).filter((n) => n.endsWith('full')).pop());
    const made = spawnSync(process.execPath, [TOOL, 'report', run], { encoding: 'utf8' });
    assert.equal(made.status, 0, made.stderr);
    pages[`/${language}`] = readFileSync(path.join(run, 'report.html'));
  }
  // a very large product: thirty-six parts, twelve roles, forty findings, from its map
  const env = { ...process.env, UX_AUDITS: path.join(base, 'large') }, project = path.join(base, 'homes');
  mkdirSync(project);
  const tool = (...args) => { const r = spawnSync(process.execPath, [TOOL, ...args], { cwd: project, encoding: 'utf8', env }); assert.equal(r.status, 0, r.stderr); return r.stdout; };
  const { data, map } = large(), home = tool('home').trim().split('\n')[0];
  tool('start', '--mode', 'full', '--language', 'he');
  const run = path.join(home, 'runs', readdirSync(path.join(home, 'runs'))[0]);
  writeFileSync(path.join(home, 'map.json'), JSON.stringify(map));
  data.stories = playStories((...words) => tool('story', ...words, '--run', run));
  delete data.story_not;
  const noted = [...tool('claims', run, '--all').matchAll(/^(story-\S+)/gm)].map((m) => m[1]).filter((id) => !id.endsWith(':unanswered'));
  data.findings[0].from = ['WORK1-END:sum-2', ...noted];
  data.findings[0].cases = data.findings[0].from.map((of) => ({ of: [of], says: `מה שקרה שם, במקרה ${of.split(':')[1]}` }));
  data.left_out = [...(data.left_out ?? []), { claims: ['ST1:unanswered', 'ST3:unanswered'].map((id) => `story-${id}`), why: 'לא הספקנו להסתכל שם ביום האחרון' }];
  writeFileSync(path.join(run, 'audit.json'), JSON.stringify({ ...JSON.parse(readFileSync(path.join(run, 'audit.json'), 'utf8')), ...data }));
  mkdirSync(path.join(run, 'results'), { recursive: true });
  for (const [id, told] of Object.entries(WORK_FILES)) writeFileSync(path.join(run, 'results', `${id}.json`), JSON.stringify(told));
  tool('report', run);
  pages['/large'] = readFileSync(path.join(run, 'report.html'));
  // the same product with twelve circles and forty papers, as a run that was opened since there were circles makes them
  {
    const env = { ...process.env, UX_AUDITS: path.join(base, 'circles') }, project = path.join(base, 'homes-circles');
    mkdirSync(project);
    const tool = (...args) => { const r = spawnSync(process.execPath, [TOOL, ...args], { cwd: project, encoding: 'utf8', env }); assert.equal(r.status, 0, r.stderr + r.stdout); return r.stdout; };
    const { data, map, table, files } = circled(), home = tool('home').trim().split('\n')[0];
    tool('start', '--mode', 'full', '--language', 'he');
    const run = path.join(home, 'runs', readdirSync(path.join(home, 'runs'))[0]);
    const put = (file, what) => { mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, typeof what === 'string' ? what : JSON.stringify(what)); };
    const got = (name) => JSON.parse(readFileSync(path.join(run, name), 'utf8'));
    put(path.join(project, 'docs/PAYING.md'), 'x');
    put(path.join(home, 'map.json'), map);
    put(path.join(run, 'circles.json'), table);
    tool('circles', run);
    // long, with a file and Latin words among the Hebrew, as such a thing is written; and one that says that it came late
    for (let i = 1; i <= 12; i++) tool('circles', run, '--expect', `C${i}`, `נוצר חוזה חתום, בן המשפחה מקבל אותו והחשבון עובר ל-closed_waiting_for_the_fund_to_answer (docs/PAYING.md, line ${i}). `.repeat(3));
    put(path.join(run, 'circles.json'), { ...got('circles.json'), circles: got('circles.json').circles.map((c, i) => (i ? c : { ...c, late: true })) });
    for (const [name, what] of Object.entries(files)) put(path.join(run, name), what);
    for (const [id, told] of Object.entries(WORK_FILES)) put(path.join(run, 'results', `${id}.json`), told);
    put(path.join(run, 'audit.json'), { ...got('audit.json'), ...data });
    tool('report', run);
    pages['/circles-he'] = readFileSync(path.join(run, 'report.html'));
    // left to right: the same, with the page's own words in English (the check would refuse Hebrew text under them)
    pages['/circles-en'] = Buffer.from(makePage({ ...got('audit.json'), language: 'en' }, { picture: () => null, map, rounds: { table: got('circles.json') } }));
  }
  server = http.createServer((q, r) => (pages[q.url] ? r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(pages[q.url]) : r.writeHead(204).end()));
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  address = `http://127.0.0.1:${server.address().port}`;
  mkdirSync(path.join(base, 'work'));
  const own = installedBrowser();
  writeFileSync(path.join(base, 'work', 'config.json'), JSON.stringify({ browser: { browserName: 'chromium', isolated: true, launchOptions: { headless: true, ...(own ? { executablePath: own } : {}) } } }));
  const opened = await runTool([`-s=${session}`, '--config=config.json', 'open', 'about:blank'], { cwd: path.join(base, 'work'), timeout: 40_000 });
  assert.ok(!opened.failed, opened.out);
});
after(async () => {
  if (!skip) await runTool([`-s=${session}`, 'close'], { cwd: path.join(base, 'work'), timeout: 20_000 });
  server?.closeAllConnections?.();
  server?.close();
  rmSync(base, { recursive: true, force: true, maxRetries: 3 });
});

let count = 0;
/** Goes to a page and opens every part that stands closed under the first steps, for a test that looks inside one of them. */
const opened = async (page, url) => { await page.goto(url); await page.evaluate(() => document.querySelectorAll('.part').forEach((d) => { d.open = true; })); };
/** Runs a function in the browser: it gets the page, the address and `opened`, and returns something that is written as JSON.
 * Four minutes: when the command is stopped, what it began goes on in the same page, and the next test then fails for what is not its own (a full computer, 30 December). */
async function inBrowser(act, given = {}) {
  const name = `act-${count += 1}.js`;
  writeFileSync(path.join(base, 'work', name), `async (page) => { const given = ${JSON.stringify({ address, ...given })}; const act = ${act.toString()}; const opened = ${opened.toString()}; return JSON.stringify(await act(page, given, opened)); }`);
  const r = await runTool([`-s=${session}`, '--raw', 'run-code', `--filename=${name}`], { cwd: path.join(base, 'work'), timeout: 240_000 });
  assert.ok(!r.failed, r.out || 'the browser did not answer in four minutes');
  const said = JSON.parse(r.out.trim());
  return typeof said === 'string' ? JSON.parse(said) : said;
}

test('a report opens short: the first steps, what to decide and the whole picture; a link to anything else opens it and whatever it stands in', { skip }, async () => {
  const said = await inBrowser(async (page, { address }) => {
    const said = {}, words = () => page.evaluate(() => document.body.innerText.split(/\s+/).length);
    const seen = (s) => page.evaluate((x) => { const e = document.querySelector(x), box = e.getBoundingClientRect(); return e.checkVisibility() && box.top >= 0 && box.top < innerHeight; }, s);
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('about:blank');
      await page.goto(`${address}/large`);
      const short = await words(), closed = await page.locator('.part:not([open])').count(), all = await page.locator('.part').count();
      const found = page.locator('nav a[href="#found"]');
      await found.click();
      const at = { short: short < 900, closed: closed === all && all > 5, byTheWay: await seen('#found .rows'), one: await page.locator('.part[open]').count() };
      // a finding inside a closed part, from a step that stands open
      await page.evaluate(() => document.querySelectorAll('.part').forEach((d) => { d.open = false; }));
      await page.locator('#first summary').first().click();
      await page.locator('#first .named a').first().click();
      at.finding = await page.evaluate(() => { const e = document.querySelector(location.hash), box = e.getBoundingClientRect(); return e.open && e.checkVisibility() && box.top >= 0 && box.top < innerHeight; });
      // and from outside, by its address alone
      const hash = await page.evaluate(() => location.hash);
      await page.goto('about:blank');
      await page.goto(`${address}/large${hash}`);
      at.outside = await page.evaluate(() => { const e = document.querySelector(location.hash), box = e.getBoundingClientRect(); return e.open && e.checkVisibility() && box.top >= 0 && box.top < innerHeight; });
      await page.goto('about:blank');
      await page.goto(`${address}/large#method`);
      at.part = await seen('#method .inside');
      said[width] = at;
    }
    return said;
  });
  const right = { short: true, closed: true, byTheWay: true, one: 1, finding: true, outside: true, part: true };
  assert.deepEqual(said, { 390: right, 1440: right });
});

test('nothing sticks out of the page, every text is read on what is really behind it, and the browser complains of nothing', { skip }, async () => {
  const wrong = await inBrowser(async (page, { address }) => {
    const wrong = [];
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) wrong.push(`console: ${m.text()}`); });
    page.on('pageerror', (e) => wrong.push(`script: ${e.message}`));
    for (const language of ['he', 'en', 'large', 'circles-he', 'circles-en']) for (const colorScheme of ['light', 'dark']) for (const width of [320, 390, 820, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await page.goto(`${address}/${language}`);
      const found = await page.evaluate(() => {
        for (const d of document.querySelectorAll('details')) d.open = true;
        const out = [], wide = document.documentElement.clientWidth;
        if (document.documentElement.scrollWidth > wide) out.push(`the page is ${document.documentElement.scrollWidth} wide`);
        // what is kept for a reader of the screen alone is cut away by clip-path, and nobody sees it stick out
        const cutAway = (e) => { for (let at = e; at; at = at.parentElement) if (getComputedStyle(at).clipPath === 'inset(50%)') return true; return false; };
        const seen = (e) => e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && !e.closest('.skip') && !cutAway(e);
        const rgb = (c) => (/rgba?\(([^)]+)\)/.exec(c)?.[1] ?? '0,0,0,0').split(/[ ,/]+/).map(Number);
        const light = (c) => c.slice(0, 3).map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
        const behind = (e) => { for (let at = e; at; at = at.parentElement) { const c = rgb(getComputedStyle(at).backgroundColor); if (c[3] === undefined || c[3] === 1) return c; } return [255, 255, 255]; };
        const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let node = walk.nextNode(); node; node = walk.nextNode()) {
          const e = node.parentElement;
          if (!node.data.trim() || ['SCRIPT', 'STYLE'].includes(e.tagName) || !seen(e)) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          const box = range.getBoundingClientRect(), style = getComputedStyle(e);
          if (box.width <= 1 || box.height <= 1) continue;
          const words = `"${node.data.trim().slice(0, 40)}" in ${e.tagName.toLowerCase()}.${e.className} of #${e.closest('[id]')?.id}`;
          if ((box.left < -1 || box.right > wide + 1) && !e.closest('nav')) out.push(`sticks out: ${words}`);
          const a = light(rgb(style.color)), b = light(behind(e)), contrast = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), size = parseFloat(style.fontSize);
          const least = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700) ? 3 : 4.5;
          if (contrast < least) out.push(`contrast ${contrast.toFixed(2)}: ${words}`);
          if (size < 12.5) out.push(`${size}px is too small: ${words}`);
        }
        if (wide < 600) for (const e of document.querySelectorAll('summary, button, select, nav a, .shot, .named a')) if (seen(e) && e.getBoundingClientRect().height < 43.5) out.push(`${e.getBoundingClientRect().height} high, and a finger needs 44: ${e.tagName}.${e.className} ${e.textContent.trim().slice(0, 30)}`);
        return [...new Set(out)].slice(0, 12);
      });
      wrong.push(...found.map((f) => `${language} ${colorScheme} ${width}: ${f}`));
    }
    return wrong;
  });
  assert.deepEqual(wrong, []);
});

test('twelve circles and forty papers: a row for each, closed until asked for, and blocks on a phone', { skip }, async () => {
  const said = await inBrowser(async (page, { address }) => {
    const said = {};
    for (const [language, width] of [['he', 320], ['he', 390], ['he', 1440], ['en', 390]]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('about:blank');
      await page.goto(`${address}/circles-${language}`);
      const at = await page.evaluate(() => ({ closed: !document.querySelector('#circles .part').open, circles: document.querySelectorAll('#circles .rounds tbody tr').length, papers: document.querySelectorAll('#circles .sheets tbody tr').length }));
      await page.locator('a[href="#circles"]').last().click();
      Object.assign(at, await page.evaluate(() => {
        const row = document.querySelector('#circles .rounds tbody tr'), cells = [...row.children].map((c) => c.getBoundingClientRect()), wide = document.documentElement.clientWidth;
        const out = [...document.querySelectorAll('#circles *')].filter((e) => { const b = e.getBoundingClientRect(); return e.checkVisibility() && b.width > 1 && !e.closest('[class*=sr]') && getComputedStyle(e).clipPath !== 'inset(50%)' && !e.closest('thead') && (b.left < -1 || b.right > wide + 1); }).length;
        return { open: document.querySelector('#circles .part').open, blocks: cells[1].top >= cells[0].bottom - 1, out };
      }));
      // on a phone of 390: what came of a paper, and the numbers of its findings, stand on the line on which its name begins
      if (width === 390) at.apart = await page.evaluate(() => [...document.querySelectorAll('#circles .rounds td p')].filter((p) => p.querySelector('.tag')).filter((p) => {
        const tag = p.querySelector('.tag').getBoundingClientRect(), range = document.createRange(), name = [...p.childNodes].filter((n) => n.textContent.trim()).pop();
        range.selectNodeContents(name);
        return [range.getClientRects()[0], ...[...p.querySelectorAll('.ref')].map((a) => a.getBoundingClientRect())].some((b) => Math.abs((b.top + b.bottom) / 2 - (tag.top + tag.bottom) / 2) > tag.height / 2);
      }).length);
      said[`${language} ${width}`] = at;
    }
    return said;
  });
  const all = { closed: true, circles: 12, papers: 40, open: true, out: 0 };
  assert.deepEqual(said, { 'he 320': { ...all, blocks: true }, 'he 390': { ...all, blocks: true, apart: 0 }, 'he 1440': { ...all, blocks: false }, 'en 390': { ...all, blocks: true, apart: 0 } });
});

test('the filter shows what was chosen, says how many, and opens and closes them all', { skip }, async () => {
  const said = await inBrowser(async (page, { address }, opened) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await opened(page, `${address}/en`);
    const shown = () => page.locator('#found .rows details:visible').count();
    const said = { all: await shown() };
    await page.locator('select[name=weight]').selectOption('P1');
    said.p1 = await shown();
    said.words = await page.locator('.filter output').innerText();
    await page.locator('select[name=kind]').selectOption('growth');
    said.none = await shown();
    said.noneWords = await page.locator('.filter output').innerText();
    await page.locator('select[name=kind]').selectOption('');
    await page.locator('select[name=weight]').selectOption('');
    await page.locator('.filter button').click();
    said.opened = await page.locator('#found .rows details[open]').count();
    said.button = await page.locator('.filter button').innerText();
    await page.locator('.filter button').click();
    said.closed = await page.locator('#found .rows details[open]').count();
    return said;
  });
  assert.deepEqual(said, { all: 12, p1: 4, words: '4 of 12 shown', none: 0, noneWords: 'No finding fits this choice.', opened: 12, button: 'Close all', closed: 0 });
});

test('the work of a month is there to see: twenty jobs, also on a small phone', { skip }, async () => {
  const seen = await inBrowser(async (page, { address }, opened) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await opened(page, `${address}/large`);
    return page.locator('.work .job:visible').count();
  });
  assert.equal(seen, 20);
});

test('the days of a story stand one under another on a phone, and one after another, from right to left, on a wide page', { skip }, async () => {
  const said = await inBrowser(async (page, { address }, opened) => {
    const said = {};
    for (const width of [320, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await opened(page, `${address}/large`);
      said[width] = await page.evaluate(() => {
        const [first, second, third] = [...document.querySelectorAll('.days > li')].map((li) => li.getBoundingClientRect());
        return { under: second.top >= first.bottom && third.top >= second.bottom, after: second.top === first.top && second.right <= first.left + 1 && third.right <= second.left + 1, wide: document.documentElement.scrollWidth <= innerWidth, days: document.querySelectorAll('.days > li').length };
      });
    }
    return said;
  });
  assert.deepEqual(said, { 320: { under: true, after: false, wide: true, days: 11 }, 1440: { under: false, after: true, wide: true, days: 11 } });
});

test('in a very large report the findings of one part are one choice away', { skip }, async () => {
  const said = await inBrowser(async (page, { address }, opened) => {
    await opened(page, `${address}/large`);
    const shown = () => page.locator('#found .rows details:visible').count();
    const said = { all: await shown() };
    await page.locator('select[name=area]').selectOption({ label: 'חיוב חודשי' });
    said.part = await shown();
    said.whose = await page.locator('#found .rows details:visible summary').first().innerText();
    return said;
  });
  assert.equal(said.all, 40);
  assert.equal(said.part, 1);
  assert.match(said.whose, /חיוב חודשי/);
});

test('the table of thirty-six parts is short on a phone, and says the roles all the way down on a wide page', { skip }, async () => {
  const said = await inBrowser(async (page, { address }, opened) => {
    const said = {};
    await page.setViewportSize({ width: 390, height: 844 });
    await opened(page, `${address}/large`);
    // it stands closed: whoever wants it opens it
    const high = () => page.evaluate(() => Math.ceil(document.getElementById('covered').getBoundingClientRect().height / innerHeight));
    said.short = await high() <= 4;
    said.closed = await page.evaluate(() => { const table = document.querySelector('.parts'), was = table.checkVisibility(); table.closest('details').open = true; return !was; });
    said.windows = await high(); // one of them is the work over time
    Object.assign(said, await page.evaluate(() => ({
      nobody: [...document.querySelectorAll('.parts .c-not')].filter((e) => e.checkVisibility()).length,
      somebody: [...document.querySelectorAll('.parts .c-played')].filter((e) => e.checkVisibility()).length > 20,
    })));
    for (const width of [1000, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      said[width] = await page.evaluate(() => {
        const rows = document.querySelectorAll('.parts tbody tr');
        rows[24].scrollIntoView({ block: 'center' });
        const head = document.querySelector('.parts thead th:nth-child(4)'), box = head.getBoundingClientRect();
        const bar = document.querySelector('nav').getBoundingClientRect(), under = bar.width > innerWidth / 2 ? bar.bottom : 0;
        return box.top >= under - 1 && box.bottom < 400 && head.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2));
      });
    }
    return said;
  });
  assert.ok(said.windows <= 10, `${said.windows} windows of a phone`);
  delete said.windows;
  assert.deepEqual(said, { short: true, closed: true, nobody: 0, somebody: true, 1000: true, 1440: true });
});

test('a link to a finding opens its row, also when the filter hides it', { skip }, async () => {
  const said = await inBrowser(async (page, { address }, opened) => {
    await page.goto('about:blank');
    await page.goto(`${address}/en#U7`);
    const open = (id) => page.evaluate((x) => document.getElementById(x).open && document.getElementById(x).checkVisibility(), id);
    const said = { fromOutside: await open('U7') };
    await page.evaluate(() => { document.querySelector('#conclusions .part').open = true; });
    await page.locator('select[name=weight]').selectOption('P3');
    await page.locator('#conclusions a[href="#U8"]').click();
    said.fromInside = await open('U8');
    await page.evaluate(() => { document.getElementById('U8').open = false; });
    await page.locator('#conclusions a[href="#U8"]').click();
    said.again = await open('U8');
    await page.locator('#hands, #runs').first().waitFor();
    return said;
  });
  assert.deepEqual(said, { fromOutside: true, fromInside: true, again: true });
});

test('a picture opens large over the page, goes away with Escape, and gives the focus back', { skip }, async () => {
  const said = await inBrowser(async (page, { address }, opened) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await opened(page, `${address}/he`);
    const shot = page.locator('#flow .shot').first();
    const small = await shot.boundingBox();
    await shot.click();
    const large = await page.locator('dialog[open] svg.large').boundingBox();
    const said = { larger: large.width > small.width * 2, inside: large.width <= 390, words: (await page.locator('dialog[open]').innerText()).includes('לסגור') };
    await page.keyboard.press('Escape');
    said.gone = await page.locator('dialog[open]').count() === 0;
    said.back = await page.evaluate(() => document.activeElement.className);
    await shot.click();
    await page.locator('dialog[open] button').click();
    said.closed = await page.locator('dialog[open]').count() === 0;
    return said;
  });
  assert.deepEqual(said, { larger: true, inside: true, words: true, gone: true, back: 'shot', closed: true });
});

test('from near, the ring stands on the same place of the picture as on the whole screen', { skip }, async () => {
  const said = await inBrowser(async (page, { address }) => {
    const out = [];
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${address}/he`);
      out.push(...await page.evaluate(() => ['U9', 'U10', 'U4'].map((id) => {
        const row = document.getElementById(id);
        row.open = true;
        const svg = row.querySelector('.shot svg'), box = svg.getBoundingClientRect(), [x, y, w] = svg.getAttribute('viewBox').split(' ').map(Number), scale = box.width / w;
        const image = svg.querySelector('use').getBoundingClientRect(), ring = svg.querySelector('.ring:not(.around)').getBoundingClientRect(), whole = document.querySelector(row.querySelector('.shot').hash).querySelector('svg');
        const near = (a, b) => Math.abs(a - b) < 1.5;
        return near(image.left, box.left - x * scale) && near(image.top, box.top - y * scale) && near(image.width, Number(whole.getAttribute('width')) * scale) && ring.left >= box.left && ring.right <= box.right && ring.top >= box.top && ring.bottom <= box.bottom && scale > 0.6 ? 'right' : `${id}: ${JSON.stringify({ image, box, ring, scale })}`;
      })));
    }
    return out;
  });
  assert.deepEqual(said, Array(6).fill('right'));
});

test('on paper every row is open, in ink on white, and without a script as well', { skip }, async () => {
  const said = await inBrowser(async (page, { address }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ media: 'print', colorScheme: 'dark' });
    await page.goto(`${address}/en`);
    return page.evaluate(() => {
      const row = document.getElementById('U4');
      return { closed: !row.open, read: row.querySelector('.body').getBoundingClientRect().height > 50, paper: getComputedStyle(document.body).backgroundColor, filter: document.querySelector('.filter').checkVisibility() };
    });
  });
  assert.deepEqual(said, { closed: true, read: true, paper: 'rgb(255, 255, 255)', filter: false });
});
