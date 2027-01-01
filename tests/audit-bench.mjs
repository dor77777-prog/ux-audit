// What the tests of audit.mjs share: a computer of their own in a folder that goes when the test ends.
import { execFile, execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ACTS } from '../skills/ux-audit/scripts/lib/rules.mjs';
import { clock } from '../skills/ux-audit/scripts/lib/base.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
/** The Node that runs the tool. UX_TEST_NODE names another one, to see that the oldest that is promised is enough. */
const NODE = process.env.UX_TEST_NODE ?? process.execPath;
export const SKILL = path.join(here, '..', 'skills', 'ux-audit');
export const TOOL = path.join(SKILL, 'scripts', 'audit.mjs');
export const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

/** The head of a picture of 1440 by 900: what the check reads of it. */
export const WIDE = Buffer.from(PNG);
WIDE.writeUInt32BE(1440, 16);
WIDE.writeUInt32BE(900, 20);

/** On Windows no name of a folder ends with a space. */
export const nameHere = (name) => (process.platform === 'win32' ? name.trimEnd() : name);

/** A folder with a project in it, whose name ends with a space, and a home for its audits. */
export function bench(t, { name = 'my app ' } = {}) {
  // as the tool itself spells it: on Windows the folder for what is temporary may be told by its short name (RUNNER~1)
  const root = realpathSync.native(mkdtempSync(path.join(tmpdir(), 'ux-audit-test-')));
  t.after(() => rmSync(root, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 }));
  const project = path.join(root, nameHere(name)), home = path.join(root, 'audits');
  mkdirSync(project);
  const env = { ...process.env, UX_AUDITS: home, GIT_CONFIG_GLOBAL: path.join(root, 'none'), GIT_CONFIG_SYSTEM: path.join(root, 'none'), LANG: 'en_US.UTF-8' };
  const b = {
    root, project, home, env,
    /** Runs the tool and returns what it said. Fails the test when it ends otherwise than was expected. */
    tool(...args) {
      const r = b.raw(...args);
      if (r.status !== 0) throw new Error(`audit.mjs ${args.join(' ')} ended with ${r.status}:\n${r.stdout}${r.stderr}`);
      return r.stdout + r.stderr;
    },
    refused(...args) {
      const r = b.raw(...args);
      if (r.status === 0) throw new Error(`audit.mjs ${args.join(' ')} was expected to refuse:\n${r.stdout}`);
      if (/\n\s+at .+:\d+:\d+/.test(r.stderr)) throw new Error(`it fell instead of refusing:\n${r.stderr}`);
      return r.stdout + r.stderr;
    },
    raw(...args) {
      const last = args[args.length - 1];
      const more = last && typeof last === 'object' && !Array.isArray(last) ? args.pop() : {};
      return spawnSync(NODE, [TOOL, ...args.map(String)], { encoding: 'utf8', cwd: more.cwd ?? project, env: { ...env, ...more.env } });
    },
    /** The same, beside others: for what happens when two sessions work at once. */
    beside(...args) {
      return new Promise((done) => {
        execFile(NODE, [TOOL, ...args.map(String)], { encoding: 'utf8', cwd: project, env }, (error, stdout, stderr) => done({ status: error ? error.code : 0, stdout, stderr }));
      });
    },
    files(tree, at = project) {
      for (const [file, text] of Object.entries(tree)) {
        mkdirSync(path.dirname(path.join(at, file)), { recursive: true });
        writeFileSync(path.join(at, file), typeof text === 'string' || Buffer.isBuffer(text) ? text : JSON.stringify(text, null, 2));
      }
    },
    git(...args) {
      const more = typeof args[args.length - 1] === 'object' ? args.pop() : {};
      return execFileSync('git', ['-c', 'user.name=a', '-c', 'user.email=a@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd: project, env: { ...env, ...more }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    },
    commit(words = 'x', date) {
      b.git('add', '-A');
      b.git('commit', '-q', '--allow-empty', '-m', words, date ? { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date } : {});
      return b.git('rev-parse', 'HEAD').trim();
    },
    start(mode = 'full', ...more) {
      // the first run of a project has to say in which language its person reads
      if (!b.spoke && !more.includes('--language')) more = [...more, '--language', 'en'];
      b.spoke = true;
      return /^run: (.+)$/m.exec(b.tool('start', '--mode', mode, ...more))[1];
    },
    fill(run, data, shots = ['S1-01.png']) {
      for (const shot of shots) writeFileSync(path.join(run, 'shots', shot), PNG);
      writeFileSync(path.join(run, 'audit.json'), JSON.stringify(data));
      // somebody read it and had nothing to say: what happens when they had is the matter of audit-reading alone
      const reading = path.join(run, 'results', 'reading.json'), joined = (Array.isArray(data.findings) ? data.findings : []).flatMap((f) => (Array.isArray(f?.from) ? f.from : []));
      if (existsSync(reading) && !b.read(reading).made) return;
      b.files({ 'results/reading.json': { made: 'by the bench', lines: [], passes_by: [], thin: [], notes: Object.fromEntries(joined.map((id) => [id, 'gone'])) } }, run);
    },
    /** A run from its start to its report. */
    whole(data, mode = data.mode) {
      const run = b.start(mode, ...(mode === 'area' ? ['--area', data.area] : []));
      b.fill(run, data);
      b.tool('report', run);
      return run;
    },
    read: (file) => JSON.parse(readFileSync(file, 'utf8')),
    page: (run) => readFileSync(path.join(run, 'report.html'), 'utf8'),
    projectHome: () => b.tool('home').trim(),
  };
  return b;
}

/** Every file of a folder with what it holds, as one short word: to see that nothing in it was touched. */
export function printOf(folder) {
  const hash = createHash('sha256');
  const walk = (at) => {
    for (const name of readdirSync(at).sort()) {
      const file = path.join(at, name), is = statSync(file);
      hash.update(path.relative(folder, file) + (is.isDirectory() ? '/' : `:${is.size}:${is.mtimeMs}:`));
      if (is.isDirectory()) walk(file); else hash.update(readFileSync(file));
    }
  };
  walk(folder);
  return hash.digest('hex');
}

export const finding = (more = {}) => ({
  id: 'U1', title: 'כתוב נשמר ולא נשמר', kind: 'fault', priority: 'P1', who: 'מוקדנית', where: 'כרטיס קריאה, טלפון',
  happened: 'הקלידה מספר חסר, כתוב "נשמר", ואחרי רענון המספר הישן.', impact: 'מתקשרים למספר לא נכון.', state: 'new', proof: 'seen',
  repeated: '2 מתוך 2', evidence: ['shots/S1-01.png'], fix: 'להראות שהשמירה נכשלה.', check: 'מספר חסר, ורואים הודעה.', cause: '',
  // whoever joins several notes says of each what happened there (`cases: undefined` is one that does not)
  ...(Array.isArray(more.from) && more.from.length > 1 ? { cases: more.from.map((of) => ({ of: [of], says: `כך זה היה במקרה ${of}` })) } : {}),
  // what a finding says for whoever mends it (mending.mjs): a rule only where its lack does not make it a suggestion; and these samples are each a thing of its own
  before: 'מוקדנית, קריאה פתוחה', expected: 'המספר החדש נשאר', kept: 'stored', harm: 'המוקד, כל יום', apart: 'דוגמה: תקלה אחרת',
  ...((more.priority ?? 'P1') <= 'P1' || (more.priority === 'P2' && [undefined, 'fault', 'hollow'].includes(more.kind)) ? { rule: 'README.md' } : {}), ...more,
});

export const scenario = (more = {}) => ({
  id: 'S1', persona: 'מוקדנית, יום ראשון', role: 'מוקדנית', device: 'מחשב', goal: 'לתקן טלפון', checkpoint: 'המספר החדש נשאר אחרי רענון',
  status: 'blocked', observed: 'המספר לא נשמר.', steps: ['פתיחת קריאה', 'שינוי טלפון', 'רענון'], evidence: ['shots/S1-01.png'], findings: ['U1'],
  moves: 9, wrong: 2, minutes: 4, ...more,
});

/** The order of what comes next as a whole report has it: a step for each finding, the heavy ones first, and what is small apart. */
export const placed = (findings) => {
  const live = (Array.isArray(findings) ? findings : []).filter((f) => f?.id && f.state !== 'fixed'), heavy = live.filter((f) => f.priority !== 'P3').sort((a, b) => String(a.priority).localeCompare(String(b.priority)));
  return { order: heavy.map((f) => ({ title: `לתקן את ${f.id}`, why: `${f.id}: בגלל מה שקרה שם`, effort: 'S', findings: [f.id] })), small: live.filter((f) => f.priority === 'P3').map((f) => f.id) };
};

/** What the work of the product has over time, every line played or said why not. */
export const calendar = (more = []) => [
  { every: 'day', what: 'לפתוח קריאות ולסגור אותן', who: ['מוקדנית'], played: ['WORK1'] },
  { every: 'month', what: 'לסכם את החודש: כמה קריאות וכמה הוצאות', who: ['מוקדנית'], played: ['WORK1-END'] },
  { every: 'year', what: 'שום דבר לא נסגר לפי שנה', who: ['מוקדנית'], not: 'אין דוח שנתי במוצר' }, ...more,
];

export const audit = (more = {}) => ({
  version: 3, language: 'he', project: 'מוקד', mode: 'full', date: `${clock().day} 16:00`, build: '0.4', environment: 'שרת מקומי', scope: 'הכול',
  summary: 'שמירה אחת מטעה.', models: [{ who: 'הבודקים', did: 'שיחקו את האנשים', model: 'Opus 5.6' }],
  boundaries: ['חשבוניות: בגרסה הבאה'], pretended: [], scenarios: [scenario()], findings: [finding()], handoffs: [],
  coverage: [{ role: 'מוקדנית', areas: { קריאות: 'played', חשבוניות: 'not' } }],
  panel_not: 'בדיקה קטנה של הכלי, בלי סוכנים', second_not: 'בדיקה קטנה של הכלי', story_not: 'בדיקה קטנה של הכלי',
  round: [{ screen: 'כרטיס קריאה', role: 'מוקדנית', tried: Object.fromEntries(ACTS.map((a) => [a, 'ok'])) }],
  conclusions: [{ title: 'המערכת אומרת "נשמר" לפני שנשמר', says: 'כל שמירה מאשרת את עצמה.', findings: ['U1'] }],
  proposals: [{ title: 'אישור רק אחרי שמירה', gives: 'סומכים על מה שכתוב', how: 'המסך מחכה לתשובה', value: 3, effort: 'S', findings: ['U1'], first_step: 'שדה הטלפון' }],
  decisions: [], keep: [], lessons: [], next: placed(more.findings ?? [finding()]),
  real: more.findings?.length === 0 ? undefined : [{ try: 'לבקש ממישהי לשנות מספר טלפון', watch: 'אם היא בודקת שוב שנשמר', findings: [more.findings?.[0]?.id ?? 'U1'] }], ...more,
});

/** The same audit as the version before wrote it. */
export const auditOfVersion2 = (more = {}) => {
  const { language, models, coverage, round, conclusions, proposals, lessons, ...rest } = audit(more);
  return { ...rest, version: 2, scenarios: rest.scenarios.map(({ moves, wrong, minutes, ...s }) => s) };
};
