// The short file that a project keeps about itself: what `about` prints, what it says of one that is there, and what it never says.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { bench, printOf } from './audit-bench.mjs';

const project = (t) => {
  const b = bench(t);
  b.git('init', '-q', '.');
  b.files({
    'package.json': { scripts: { start: 'node server.js' } },
    'server.js': "require('http').createServer((q, r) => r.end('<!doctype html><script>fetch(\"/x\", {method: \"POST\"})</script>')).listen(4310);\n",
    'roles.js': "export const ROLES = ['owner', 'kitchen'];\n",
  });
  return b;
};

const TITLES = {
  en: ['Where to run', 'A business for trying', 'Roles', 'Never touched', 'What is pretended', 'Limits that look like faults', 'Known, or not built yet', 'Decided, and not proposed again', 'Who hands to whom', 'Stored, cleaning up, stopping'],
  he: ['איפה מריצים', 'עסק לניסיון', 'התפקידים', 'במה לא נוגעים', 'מה מדומה', 'מגבלות שנראות כמו תקלות', 'ידוע, או עוד לא נבנה', 'הוחלט, ולא מציעים שוב', 'מי מעביר למי', 'מה שמור, ניקוי ועצירה'],
};
const linesOf = (said, state) => said.split('\n').filter((l) => l.startsWith(`  ${state}`));

test('with no file, about prints a whole one, filled with what look knows, and writes nothing', (t) => {
  const b = project(t), before = printOf(b.project);
  const said = b.tool('about');
  for (const title of TITLES.en) assert.match(said, new RegExp(`^## ${title}`, 'm'), title);
  assert.match(said, /^# /);
  assert.match(said, /npm run start/);
  assert.match(said, /kitchen/);
  assert.match(said, /^\? /m);
  assert.match(said, /never a password/);
  assert.equal(printOf(b.project), before);
});

test('the printed file, put in place, is read back heading by heading: nothing missing, nothing that looks secret', (t) => {
  for (const language of ['en', 'he']) {
    const b = project(t), text = b.tool('about', '--language', language);
    for (const title of TITLES[language]) assert.ok(text.includes(`\n## ${title}`), `${language}: ${title}`);
    b.files({ 'UX-AUDIT.md': text });
    const said = b.tool('about');
    assert.doesNotMatch(said, /password, a key|סיסמה, מפתח/, `${language}: ${said}`);
    assert.equal(said.split('\n').filter((l) => /^ {2}(missing|חסר)/.test(l)).length, 0, said);
  }
});

test('about says which headings are filled, which hold only the question, and which are missing, in either language', (t) => {
  const b = project(t);
  b.files({ 'docs/UX-AUDIT.md': '# x\n\n## איפה מריצים\nעל המחשב הזה בלבד.\n\n## Roles\n? Which roles are there?\n\n### a sub heading\n? and another\n\n## Never touched:\nqa@example.com\n? Which acts?\n\n## **מי מעביר למי**\n\nהמשרד למטבח.\n' });
  const said = b.tool('about', '--language', 'en');
  assert.match(said, /docs\/UX-AUDIT\.md/);
  assert.deepEqual(linesOf(said, 'there'), ['  there: Where to run', '  there: Never touched (a question still stands in it)', '  there: Who hands to whom']);
  assert.deepEqual(linesOf(said, 'only the question'), ['  only the question: Roles']);
  assert.equal(linesOf(said, 'missing').length, 11);
  assert.match(said, /no order/);
});

test('the file has a place for a business for trying: how it is opened and closed there, what signing up sets going, and what all of them share', (t) => {
  const b = project(t);
  const asked = (language) => b.tool('about', '--language', language).split('\n').find((l, i, all) => l.startsWith('? ') && /A business for trying|עסק לניסיון/.test(all.slice(0, i).findLast((x) => x.startsWith('## '))));
  assert.match(asked('en'), /signing up set going.*prepared for the check.*opened and closed.*share/);
  assert.match(asked('he'), /ההרשמה מפעילה.*הכינו לבדיקה.*פותחים.*סוגרים.*משותף/);
  for (const [language, file] of ['en', 'he'].map((l) => [l, b.tool('about', '--language', l)])) {
    const sample = file.split('\n').find((l) => /050-0000\d{3}/.test(l));
    assert.match(sample, language === 'en' ? /^\? For example, a business that was prepared for the check:.*@example\.com.*open until.*Closed by/ : /^\? לדוגמה, עסק שהכינו לבדיקה:.*@example\.com.*פתוח עד.*סוגר אותו/, 'a sample is still a question, and nobody takes it for the business itself');
    assert.doesNotMatch(sample.replace(/050-0000\d{3}|[\w.+-]+@example\.com/g, ''), /\d{4,}|@/, 'no code, and no number of anybody');
    b.files({ 'UX-AUDIT.md': file });
    assert.doesNotMatch(b.tool('about', '--language', 'en'), /looks like a password/, 'what the tool offers is not refused by the tool');
  }
  b.files({ 'UX-AUDIT.md': '## עסק לניסיון: במערכת החיה\nנרשמים במסך הפתיחה. ההרשמה שולחת מייל אחד. סוגרים בהגדרות.\n' });
  assert.deepEqual(linesOf(b.tool('about', '--language', 'en'), 'there'), ['  there: A business for trying']);
});

test('a line that looks like a password, a key or a token is named by its number, and nothing of it is said', (t) => {
  const b = project(t), secrets = ['Hunter2!x9', 'sk_live_' + 'a1B2c3D4e5F6g7H8', 'Zx9qLm27Pq', '4821'];
  b.files({ 'UX-AUDIT.md': `# x\n\n## Roles\nowner, password: ${secrets[0]}\nthe key ${secrets[1]}\n\n## Never touched\nqa@example.com / ${secrets[2]}\nקוד הכניסה: ${secrets[3]}\nhttp://localhost:4310 and 050-0000417\n` });
  const said = b.refused('about');
  for (const line of [4, 5, 8, 9]) assert.match(said, new RegExp(`line ${line}\\b`), said);
  assert.doesNotMatch(said, /line 10\b/);
  assert.match(said, /take .* out/);
  for (const secret of secrets) assert.ok(!said.includes(secret), secret);
  assert.match(said, /there: Roles/);
});

test('look says in one line whether the file is there, and that it comes first', (t) => {
  const b = project(t);
  assert.match(b.tool('look'), /^No UX-AUDIT\.md.*audit\.mjs about/m);
  b.files({ 'UX-AUDIT.md': '## Roles\nowner\n' });
  const said = b.tool('look');
  assert.match(said, /^UX-AUDIT\.md is there.*comes before.*no order/m);
  assert.equal(JSON.parse(b.tool('look', '--json')).about, 'UX-AUDIT.md');
});

test('a file that was closed to the check is neither read nor named as there', (t) => {
  const b = project(t);
  b.files({ 'UX-AUDIT.md': '## Roles\nowner\n' });
  assert.doesNotMatch(b.tool('look', '--avoid', 'UX-AUDIT.md'), /UX-AUDIT\.md is there/);
});

test('an empty file is as none: "about > UX-AUDIT.md" makes the file before the tool runs, and gets the whole text', (t) => {
  const b = project(t);
  b.files({ 'UX-AUDIT.md': '' });
  assert.match(b.tool('about'), /^## Where to run/m);
  assert.match(b.tool('look'), /^No UX-AUDIT\.md/m);
});

test('the names of files and folders that the template itself prints are not taken for secrets', (t) => {
  const b = project(t);
  b.files({
    'package.json': { scripts: { start: 'node server.js' }, dependencies: { next: '15', 'next-auth': '5' } },
    'src/i18n/Step2Form2024.tsx': '1',
    'src/i18n/roles.ts': "export const ROLES = ['owner', 'kitchen'];\n",
    'docs/Sprint2Notes2026/known-issues.md': '# Known\n',
    'app/(office)/orders/[id]/page.tsx': '1',
  });
  b.git('add', '-A');
  const text = b.tool('about');
  assert.match(text, /Sprint2Notes2026/);
  b.files({ 'UX-AUDIT.md': `${text}\nsee src/i18n/Step2Form2024.tsx:12 and \`src/i18n\`\n` });
  assert.doesNotMatch(b.tool('about'), /line \d/);
});

test('a name of a file after a Hebrew letter, a link of the page and a pattern of a phone are no secrets, and what stands in their place still is', (t) => {
  const b = project(t), told = (lines) => { b.files({ 'UX-AUDIT.md': `# x\n\n## Roles\n${lines.join('\n')}\n` }); return b.raw('about', '--language', 'en').stdout.match(/line \d+/g) ?? []; };
  b.files({ 'docs/plan-2026/long-name-2.md': '1', 'plans/2026-12-plan.md': '1' });
  assert.deepEqual(told(['ראו ב-`docs/plan-2026/long-name-2.md`', 'ראו ב־`docs/plan-2026/long-name-2.md`', 'ראו [התכנית](plans/2026-12-plan.md) ו-[החלק השני](./plans/2026-12-plan.md#part-2)', 'טלפון 050-0000xxx', 'phone: 050-0000XXX']), []);
  assert.deepEqual(told(['ב-`Zx9qLm27Pq`', 'ב־Zx9qLm27Pq', '[x](Zx9qLm27Pq)', '[Zx9qLm27Pq](plans/2026-12-plan.md)', 'the key 0500000xxA9b']), ['line 4', 'line 5', 'line 6', 'line 7', 'line 8']);
});

test('what was closed to the check is not opened or named by about either', (t) => {
  const b = project(t);
  assert.match(b.tool('about'), /roles\.js/);
  assert.doesNotMatch(b.tool('about', '--avoid', 'roles.js'), /roles\.js|kitchen/);
  b.files({ 'UX-AUDIT.md': '## Roles\nowner\n' });
  assert.match(b.refused('about', '--avoid', 'UX-AUDIT.md'), /closed/);
});
