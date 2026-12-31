// The page for real people in a real browser, opened from a file as its owner opens it. Needs playwright-cli
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { findTool, installedBrowser, runTool } from '../skills/ux-audit/scripts/lib/person/tool.mjs';
import { makeSheet } from '../skills/real-people/scripts/lib/sheet.mjs';

const SAMPLE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'sample');
const base = mkdtempSync(path.join(tmpdir(), 'ux people דף-')), work = path.join(base, 'work'), session = `ux-people-${process.pid}`;
const skip = !findTool() && 'no playwright-cli on this computer';

const job = (id, who, say, ready = '') => ({ id, who, say, ready, findings: ['U1'] });
const JOBS = {
  he: { language: 'he', project: 'מוקד', place: 'העותק לניסיון, במחשב של המשרד', jobs: [
    job('J1', 'מוקדנית', 'דיירת על הקו, אין לה מים חמים. לרשום ולשלוח מישהו', 'דיירת שעוד לא רשומה'), job('J2', 'מוקדנית', 'אחרי עשר דקות היא מתקשרת שוב: מי בא אליי, ומתי?'),
    job('J3', 'טכנאי', 'אתה אצל הדיירת, ואף אחד לא פותח. שבמשרד ידעו'), job('J4', 'מנהלת', 'יש משהו שמחכה לי? מי תקוע בגללי?')] },
  en: { language: 'en', project: 'Desk', place: 'The copy for trying', jobs: [job('J1', 'office', 'A tenant is on the line and has no hot water. Write it down and send somebody'), job('J2', 'office', 'She calls again after ten minutes: who comes, and when?')] },
};

before(async () => {
  if (skip) return;
  mkdirSync(work);
  for (const [language, asked] of Object.entries(JOBS)) writeFileSync(path.join(base, `${language}.html`), makeSheet(asked, '2026-12-30-0900-full'));
  const own = installedBrowser();
  writeFileSync(path.join(work, 'config.json'), JSON.stringify({ allowUnrestrictedFileAccess: true, browser: { browserName: 'chromium', isolated: true, launchOptions: { headless: true, ...(own ? { executablePath: own } : {}) } } }));
  const opened = await runTool([`-s=${session}`, '--config=config.json', 'open', 'about:blank'], { cwd: work, timeout: 40_000 });
  assert.ok(!opened.failed, opened.out);
});
after(async () => {
  if (!skip) await runTool([`-s=${session}`, 'close'], { cwd: work, timeout: 20_000 });
  rmSync(base, { recursive: true, force: true, maxRetries: 3 });
});

let count = 0;
/** Runs a function in the browser: it gets the page and where the files are, and returns something that is written as JSON. */
async function inBrowser(act, given = {}) {
  const name = `act-${count += 1}.js`, address = (language) => pathToFileURL(path.join(base, `${language}.html`)).href;
  writeFileSync(path.join(work, name), `async (page) => { const given = ${JSON.stringify({ he: address('he'), en: address('en'), ...given })}; const act = ${act.toString()}; return JSON.stringify(await act(page, given)); }`);
  const r = await runTool([`-s=${session}`, '--raw', 'run-code', `--filename=${name}`], { cwd: work, timeout: 60_000 });
  assert.ok(!r.failed, r.out);
  const said = JSON.parse(r.out.trim());
  return typeof said === 'string' ? JSON.parse(said) : said;
}

/** What is wrong with what the page shows now: too wide, too pale, too small, or too narrow for a finger. */
const look = `(${(() => {
  const out = [], wide = document.documentElement.clientWidth, box = document.querySelector('dialog[open]');
  if (document.documentElement.scrollWidth > wide) out.push(`the page is ${document.documentElement.scrollWidth} wide`);
  const cutAway = (e) => { for (let at = e; at; at = at.parentElement) if (getComputedStyle(at).clipPath === 'inset(50%)') return true; return false; };
  const seen = (e) => e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && !cutAway(e) && (!box || box.contains(e));
  const rgb = (c) => (/rgba?\(([^)]+)\)/.exec(c)?.[1] ?? '0,0,0,0').split(/[ ,/]+/).map(Number);
  const light = (c) => c.slice(0, 3).map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const behind = (e) => { for (let at = e; at; at = at.parentElement) { const c = rgb(getComputedStyle(at).backgroundColor); if (c[3] === undefined || c[3] === 1) return c; } return [255, 255, 255]; };
  const between = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    const e = node.parentElement;
    if (!node.data.trim() || ['SCRIPT', 'STYLE', 'TEXTAREA', 'NOSCRIPT'].includes(e.tagName) || !seen(e)) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const at = range.getBoundingClientRect(), style = getComputedStyle(e), words = `"${node.data.trim().slice(0, 40)}" in ${e.tagName.toLowerCase()}.${e.className}`;
    if (at.width <= 1 || at.height <= 1) continue;
    if (at.left < -1 || at.right > wide + 1) out.push(`sticks out: ${words}`);
    const contrast = between(light(rgb(style.color)), light(behind(e))), size = parseFloat(style.fontSize);
    if (contrast < (size >= 24 ? 3 : 4.5)) out.push(`contrast ${contrast.toFixed(2)}: ${words}`);
    if (size < 12.5) out.push(`${size}px is too small: ${words}`);
  }
  for (const e of document.querySelectorAll('button, summary, textarea, label:has(input)')) {
    if (!seen(e)) continue;
    const at = e.getBoundingClientRect(), style = getComputedStyle(e), words = `${e.tagName}.${e.className} ${e.textContent.trim().slice(0, 30)}`;
    if (at.height < 43.5 || at.width < 43.5) out.push(`${at.width}x${at.height}, and a finger needs 44: ${words}`);
    if (e.tagName !== 'SUMMARY' && between(light(rgb(style.borderTopColor)), light(behind(e.parentElement))) < 3) out.push(`its edge is not seen: ${words}`);
  }
  return [...new Set(out)].slice(0, 12);
}).toString()})()`;

test('nothing sticks out, every text is read on what is behind it, a finger finds every button, and the browser complains of nothing', { skip }, async () => {
  const wrong = await inBrowser(async (page, given) => {
    const wrong = [];
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) wrong.push(`console: ${m.text()}`); });
    page.on('pageerror', (e) => wrong.push(`script: ${e.message}`));
    for (const language of ['he', 'en']) for (const colorScheme of ['light', 'dark']) for (const width of [320, 390, 820, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await page.goto(given[language]);
      const look = () => page.evaluate(given.look);
      const note = async (where) => wrong.push(...(await look()).map((f) => `${language} ${colorScheme} ${width} ${where}: ${f}`));
      await note('as it opens');
      for (const [i, end] of ['reached', 'trouble', 'gave_up', 'not'].entries()) await page.locator(`.job:visible label:has(input[value=${end}])`).nth(i === 3 ? 1 : 0).click();
      await page.locator('summary').click();
      await note('with marks');
      await page.locator('.show:visible').first().click();
      await note('shown to the person');
      await page.keyboard.press('Escape');
    }
    return wrong;
  }, { look });
  assert.deepEqual(wrong, []);
});

test('what is marked is there again after the page was closed, and is saved as one small file without a mail or a phone number', { skip }, async () => {
  const back = path.join(base, 'back.json');
  const said = await inBrowser(async (page, { he, back }) => {
    const said = {};
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(he);
    await page.evaluate(() => { localStorage.clear(); });
    await page.reload();
    await page.locator('.save').click();
    said.nothing = await page.locator('.end output').innerText();
    await page.locator('.job:visible label:has(input[value=trouble])').first().click();
    await page.locator('.job:visible textarea[data-of=stopped]').first().fill('חיפשה איפה כותבים קומה, call 050-0000123 or a@example.com, ב-30.12.2026');
    await page.locator('.job:visible textarea[data-of=said]').nth(1).fill('זה נגמר?');
    await page.locator('label:has(#pick-2)').click();
    said.second = await page.locator('.job:visible .say').allInnerTexts();
    await page.locator('#person-2 label:has(input[value="מנהלת"])').click();
    said.changed = await page.locator('.job:visible .say').allInnerTexts();
    await page.locator('#person-2 label:has(input[value=phone])').click();
    await page.locator('.job:visible label:has(input[value=reached])').click();
    await page.locator('label:has(#pick-3)').click();
    await page.locator('#person-3 .job:visible label:has(input[value=not])').click();
    await page.goto('about:blank');
    await page.goto(he);
    said.first = await page.locator('label:has(#pick-1) .unseen').innerText();
    said.dots = await page.locator('label:has(#pick-1) .dots i').evaluateAll((all) => all.map((d) => d.className));
    said.told = await page.locator('.told:visible').count();
    const down = page.waitForEvent('download');
    await page.locator('.save').click();
    const file = await down;
    said.name = file.suggestedFilename();
    await file.saveAs(back);
    said.saved = await page.locator('.end output').innerText();
    return said;
  }, { back });
  assert.match(said.nothing, /עוד לא סומנה/);
  assert.deepEqual(said.second, ['אתה אצל הדיירת, ואף אחד לא פותח. שבמשרד ידעו']);
  assert.deepEqual(said.changed, ['יש משהו שמחכה לי? מי תקוע בגללי?']);
  assert.deepEqual([said.first, said.dots, said.told], ['1 מתוך 2 משימות', ['t-amber', ''], 0]);
  assert.equal(said.name, 'real-people-2026-12-30-0900-full.json');
  assert.match(said.saved, /real-people-2026-12-30-0900-full\.json נשמר.*במשימה אחת כתבתם משהו ולא סימנתם/s);
  const file = JSON.parse(readFileSync(back, 'utf8'));
  assert.deepEqual([file.kind, file.version, file.run], ['ux-audit real people', 1, '2026-12-30-0900-full']);
  assert.match(file.sheet, /^[0-9a-f]{16}$/);
  assert.deepEqual(file.people, [
    { n: 1, who: 'מוקדנית', device: '', knows: '', jobs: [{ id: 'J1', ended: 'trouble', stopped: 'חיפשה איפה כותבים קומה, call ••• or •••, ב-30.12.2026', said: '' }, { id: 'J2', ended: '', stopped: '', said: 'זה נגמר?' }] },
    { n: 2, who: 'מנהלת', device: 'phone', knows: '', jobs: [{ id: 'J4', ended: 'reached', stopped: '', said: '' }] },
  ], 'a job that nobody got to is not in it, nor is a person with none');
});

test('where a browser keeps nothing it is said at once, and the file can be saved all the same; what was marked can be taken as text', { skip }, async () => {
  const said = await inBrowser(async (page, { en }) => {
    const said = {}, one = await page.context().newPage();
    await one.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('no', 'SecurityError'); } }); });
    await one.goto(en);
    said.told = await one.locator('.told:visible').innerText();
    said.kept = await one.locator('.kept:visible').count();
    await one.locator('.job:visible label:has(input[value=gave_up])').first().click();
    await one.locator('summary').click();
    said.text = JSON.parse(await one.locator('.end textarea').inputValue()).people;
    await one.locator('.copy').click();
    said.copied = await one.locator('.copied').innerText();
    await one.close();
    return said;
  });
  assert.match(said.told, /does not keep/);
  assert.equal(said.kept, 0);
  assert.deepEqual(said.text, [{ n: 1, who: 'office', device: '', knows: '', jobs: [{ id: 'J1', ended: 'gave_up', stopped: '', said: '' }] }]);
  assert.equal(said.copied, 'Copied');
});

test('with the keyboard alone: another person, a mark, the job shown large and closed again', { skip }, async () => {
  const said = await inBrowser(async (page, { en }) => {
    const said = {}, at = () => page.evaluate(() => document.activeElement.value ?? document.activeElement.className);
    const tab = async (until) => { for (let i = 0; i < 40; i += 1) { await page.keyboard.press('Tab'); if (await page.evaluate((s) => document.activeElement.matches(s), until)) return true; } return false; };
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(en);
    await page.evaluate(() => { localStorage.clear(); });
    await page.reload();
    said.people = await tab('[name=now]');
    await page.keyboard.press('ArrowRight');
    said.second = await page.locator('.person:visible').getAttribute('id');
    said.show = await tab('.show');
    await page.keyboard.press('Enter');
    said.large = await page.locator('dialog p').innerText();
    await page.keyboard.press('Escape');
    said.back = await page.evaluate(() => document.activeElement.className);
    said.ends = await tab('[name$=ended]');
    await page.keyboard.press('Space');
    said.marked = await at();
    said.seen = await page.evaluate(() => { const r = document.activeElement.closest('label').getBoundingClientRect(), bar = document.querySelector('.people').getBoundingClientRect(); return r.top >= bar.bottom && r.bottom <= innerHeight && getComputedStyle(document.activeElement.closest('label')).outlineStyle; });
    said.save = await tab('.save');
    return said;
  });
  assert.deepEqual(said, { people: true, second: 'person-2', show: true, large: 'A tenant is on the line and has no hot water. Write it down and send somebody', back: 'show', ends: true, marked: 'reached', seen: 'solid', save: true });
});

test('without its script the page is whole and says that it keeps nothing, and on paper each person has a page', { skip }, async () => {
  const said = await inBrowser(async (page, { he }) => {
    const said = {}, browser = page.context().browser(), context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } }), one = await context.newPage();
    await one.goto(he);
    said.told = await one.locator('noscript').innerText();
    said.jobs = await one.locator('.job:visible').count();
    await one.locator('label:has(#pick-2)').click();
    said.second = await one.locator('.person:visible').getAttribute('id');
    said.dead = await one.locator('.show:visible').count();
    await one.emulateMedia({ media: 'print' });
    said.paper = await one.locator('.person:visible').count();
    await context.close();
    return said;
  });
  assert.match(said.told, /לא יישמר/);
  assert.deepEqual([said.jobs, said.second, said.dead, said.paper], [2, 'person-2', 0, 3]);
});

test('the parts on the page of the report: people and a shop beside each other, whole on a phone and on a computer, light and dark', { skip }, async () => {
  const { makePage } = await import('../skills/ux-audit/scripts/lib/page.mjs'), long = 'x'.repeat(120); // with 70 it fits by the letters of a Mac, and not by those of Linux
  for (const language of ['he', 'en']) {
    const run = path.join(SAMPLE, language, 'runs', readdirSync(path.join(SAMPLE, language, 'runs')).filter((n) => n.endsWith('full')).pop()), data = JSON.parse(readFileSync(path.join(run, 'audit.json'), 'utf8'));
    data.findings.forEach((f, i) => { f.real_people = [{ is: 'seen', saw: 1, tried: 3 }, { is: 'not_seen', saw: 0, tried: 2 }, { is: 'not_tried', saw: 0, tried: 0 }][i % 3]; });
    const people = ['gave_up', 'trouble', 'reached'].map((ended, i) => ({ n: i + 1, ended, ...(i < 2 ? { stopped: `${long} /orders/${long}`, said: long } : {}), findings: [] }));
    const stages = { came: 12345678, basket: 1234567, checkout: 123456, paid: 12345 }, small = { came: 12, basket: 2, checkout: 1, paid: 0 };
    data.real_people = { people: 3, only_they: [{ what: long, saw: 1, job: 'J1' }], jobs: [{ id: 'J1', who: data.scenarios[0].role, say: data.scenarios[0].goal, people }],
      shop: { period: '2026-12', stages, simulated: { of: 4, came: 4, basket: 3, checkout: 1, paid: 1 }, splits: ['page', 'source'].map((by) => ({ by, rows: [{ name: `/products/${long}`, ...stages }, { name: 'b', ...small }], more: 0 })), no_split: ['device', 'country'] } };
    writeFileSync(path.join(base, `report-${language}.html`), makePage(data, { picture: () => ({ width: 10, height: 10, data: 'data:,' }) }));
  }
  const wrong = await inBrowser(async (page, given) => {
    const wrong = [];
    for (const language of ['he', 'en']) for (const colorScheme of ['light', 'dark']) for (const width of [320, 390, 820, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await page.goto(given[language].replace(/[^/]*$/, `report-${language}.html`));
      // of the report, only what stands in the two parts and beside the findings is of this test
      const parts = await page.evaluate(() => { document.querySelectorAll('nav, .cover, .skip, .rest, main > section:not(#people, #shop)').forEach((e) => { e.hidden = true; }); document.querySelectorAll('.part').forEach((d) => { d.open = true; }); return document.querySelectorAll('#people, #shop').length; });
      if (parts !== 2) wrong.push(`${language}: ${parts} parts`);
      wrong.push(...(await page.evaluate(given.look)).map((f) => `${language} ${colorScheme} ${width}: ${f}`));
    }
    return wrong;
  }, { look });
  assert.deepEqual(wrong, []);
});
