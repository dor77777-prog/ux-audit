// What a mend may cost elsewhere: named by the place that it touches, only where it really may, and looked at when the mend is tried again.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { audit, bench, finding } from './audit-bench.mjs';
import { wordsOf } from '../skills/ux-audit/scripts/lib/words.mjs';

const RISK = { touches: 'מוקדנית שפותחת קריאה למי שעומד מולה', worse: 'אין לה טלפון להקליד, והיא תמציא אחד', so: 'לחייב טלפון רק כשהקריאה הגיעה בטלפון' };
const he = wordsOf('he'), step = (title, why, ...findings) => ({ title, why, effort: 'S', findings });
const two = (more = {}, other = {}) => [finding({ title: 'קריאה בלי טלפון', ...more }), finding({ id: 'U2', title: 'ארוך מדי לפתוח קריאה', priority: 'P2', ...other })];
const textOf = (html) => html.replace(/<style[^]*?<\/style>|<script[^]*?<\/script>/g, '').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"');

test('a mend that touches another place says which, what may get worse there, and how not to', (t) => {
  const b = bench(t), run = b.start();
  b.fill(run, audit({ findings: [finding({ risk: RISK })] }));
  assert.match(b.tool('check', run), /^ok/);
  b.fill(run, audit({ findings: [finding({ risk: { touches: RISK.touches, worse: ' ' } })] }));
  const said = b.refused('check', run);
  assert.match(said, /U1\.risk\.worse: is not written/);
  assert.match(said, /U1\.risk\.so: is not written/);
  b.fill(run, audit({ findings: [finding({ risk: 'עלול להשפיע' })] }));
  assert.match(b.refused('check', run), /U1\.risk: \{"touches", "worse", "so"\}/);
  b.fill(run, audit());
  assert.doesNotMatch(b.tool('check', run), /risk/, 'most have none, and nobody asks for it');
});

test('a general warning is refused: the place has a name, of a role, a screen, a part, a word on the screen or a line of the code', (t) => {
  const b = bench(t), run = b.start(), fill = (touches) => b.fill(run, audit({ findings: [finding({ risk: { ...RISK, touches } })] }));
  for (const touches of ['חלקים אחרים במערכת', 'may affect other parts', 'תהליכים נוספים', 'the rest of the system']) {
    fill(touches);
    assert.match(b.refused('check', run), /U1\.risk\.touches: names no place that is known here/, touches);
  }
  for (const touches of ['המוקדנית בדלפק', 'המסך חשבוניות', 'המספר "סך הכול" בסוף החודש', 'server/calls.js:81', 'reports.ts, הסיכום של החודש']) {
    fill(touches);
    assert.match(b.tool('check', run), /^ok/, touches);
  }
});

test('the page says it on the finding and in the line of its step, and nothing where there is none', (t) => {
  const b = bench(t), run = b.whole(audit({ findings: two({ risk: RISK }) })), html = b.page(run);
  const row = (at) => html.slice(html.indexOf(at)).split('</details>')[0], label = he.say('report.risk');
  const own = textOf(row('<details id="U1"'));
  for (const words of [label, RISK.touches, RISK.worse, RISK.so]) assert.ok(own.includes(words), words);
  const [first, second] = [...html.matchAll(/<details class="step [^]*?<\/summary>/g)].map((m) => textOf(m[0]));
  for (const words of [he.say('report.may'), RISK.touches, RISK.worse]) assert.ok(first.includes(words), words);
  assert.ok(!second.includes(he.say('report.may')));
  assert.ok(!textOf(row('<details id="U2"')).includes(label));
});

test('of two mends that pull against each other the order says which goes first and why', (t) => {
  const b = bench(t), run = b.start(), findings = two({ risk: { ...RISK, against: ['U2'] } }), next = (why) => ({ order: [step('לחייב טלפון', why, 'U1'), step('לקצר את הטופס', 'כל קריאה', 'U2')], small: [] });
  b.fill(run, audit({ findings, next: next('אבד לקוח') }));
  assert.match(b.refused('check', run), /next: U1 and U2 pull against each other, and neither step says why the one goes first/);
  b.fill(run, audit({ findings, next: next('לפני U2: אחרת מקצרים את השדה שחסר') }));
  assert.match(b.tool('check', run), /^ok/);
  b.fill(run, audit({ findings: two({ risk: { ...RISK, against: ['U9'] } }) }));
  assert.match(b.refused('check', run), /U1\.risk\.against: U9 is not among the findings/);
});

test('the message at the end names it when it is of the first steps, and only then', (t) => {
  const b = bench(t), five = Array.from({ length: 5 }, (_, i) => finding({ id: `U${i + 1}`, title: `דבר ${i + 1}`, ...(i === 1 || i === 4 ? { risk: { ...RISK, worse: `נזק ${i + 1}` } } : {}) }));
  const said = b.tool('report', (() => { const run = b.start(); b.fill(run, audit({ findings: five })); return run; })());
  assert.match(said, /\n2\. .*\(.*נזק 2\)/);
  assert.doesNotMatch(said, /נזק 5/);
});

test('a finding names where else the same thing shows, and what has to stay as it is when it is mended', (t) => {
  const b = bench(t), run = b.start(), more = { twins: ['המסך חשבוניות', 'reports.ts'], stays: 'הסכום שהלקוח כבר אישר' };
  b.fill(run, audit({ findings: [finding(more)] }));
  assert.match(b.tool('check', run), /^ok/);
  b.fill(run, audit({ findings: [finding({ twins: ['במקומות נוספים'], stays: ' ' })] }));
  const said = b.refused('check', run);
  assert.match(said, /U1\.twins: "במקומות נוספים" names no place that is known here/);
  assert.match(said, /U1\.stays: is not written/);
  b.fill(run, audit({ findings: [finding({ twins: 'חשבוניות' })] }));
  assert.match(b.refused('check', run), /U1\.twins: a list/);
  b.fill(run, audit({ findings: [finding(more)] }));
  b.tool('report', run);
  const page = textOf(b.page(run));
  for (const words of [he.say('report.twins'), ...more.twins, he.say('report.stays'), more.stays]) assert.ok(page.includes(words), words);
});

test('whoever comes to try the mend again is told of these places, and says what became of them', (t) => {
  const b = bench(t);
  b.whole(audit({ findings: [finding({ risk: RISK, twins: ['המסך חשבוניות'] })] }));
  b.tool('settle', 'U1', 'fixed', 'תוקן');
  const said = b.tool('start', '--mode', 'retest'), run = /^run: (.+)$/m.exec(said)[1];
  assert.match(said, /U1 .*\n\s+try there too: מוקדנית שפותחת קריאה למי שעומד מולה \(its mend may have spoiled it\); המסך חשבוניות \(the same was there\)/);
  const mended = (more) => audit({ mode: 'retest', findings: [finding({ state: 'fixed', ...more })] });
  b.fill(run, mended({}));
  assert.match(b.refused('check', run), /U1\.elsewhere: is not written.*מוקדנית שפותחת קריאה למי שעומד מולה.*המסך חשבוניות/);
  b.fill(run, mended({ risk: RISK, elsewhere: 'פתחה קריאה בלי טלפון ולא נעצרה, ובחשבוניות זה מתוקן גם' }));
  b.tool('report', run);
  assert.match(textOf(b.page(run)), /פתחה קריאה בלי טלפון ולא נעצרה/);
  assert.doesNotMatch(b.tool('status'), /try there too/, 'it was looked at');
});

test('whoever holds the report against its sources reads it too, and words of a programmer in it are pointed at', (t) => {
  const b = bench(t), run = b.start();
  b.fill(run, audit({ findings: [finding({ risk: { ...RISK, so: 'לשנות את ה-API' } })] }));
  assert.match(b.tool('check', run), /U1\.risk\.so: API/);
  b.tool('sheet', run);
  assert.match(readFileSync(path.join(run, 'reading.md'), 'utf8'), /- U1\.risk\.touches: מוקדנית שפותחת/);
});
