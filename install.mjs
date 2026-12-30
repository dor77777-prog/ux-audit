#!/usr/bin/env node
// Has Claude Code install the plugin from its public repository, and turns on the updating of it alone.
// With --copy, or where the repository is not reached: a plain copy of this folder, with no network and no updates.
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { run, where } from './skills/ux-audit/scripts/lib/programs.mjs'

const pack = path.dirname(fileURLToPath(import.meta.url))
const words = {
  en: {
    help: `node install.mjs [--no-updates] [--copy | --project <folder>] [--check | --remove] [--lang en|he]
  no words            for every project of this user, and new versions come by themselves
  --no-updates        the same, and a new version comes only when you ask
  --copy              a copy of this folder, with no network; it does not update
  --project <folder>  a copy inside one project, for everybody who works on it
  --check             what is installed, and what was changed by hand since
  --remove            takes it away (the audits themselves stay)`,
    node: (v) => `Node ${v} is too old. Version 20 or newer is needed: https://nodejs.org`,
    unknown: (a) => `I do not know "${a}".`,
    noProject: (p) => `There is no such folder: ${p}`,
    connected: (v) => `ux-audit ${v} is installed, from its own place on GitHub.`,
    updates: 'New versions come by themselves, a few minutes after you begin to work in Claude Code.',
    noUpdates: 'It will not change by itself. To bring a new version: the same line again.',
    byHand: 'I did not manage to turn on the updating. By hand, inside Claude Code: /plugin, then Marketplaces, then ux-audit, then turn on auto-update.',
    notReached: 'I could not have Claude Code install it from GitHub, so I put a copy of this folder instead. It works the same, and it does not update by itself. The reason:',
    noClaude: 'the command "claude" was not found on this computer',
    installed: (v, p) => `ux-audit ${v} is installed: ${p}`,
    same: (v) => `ux-audit ${v} is already installed, and nothing changed.`,
    kept: (p) => `What was there before is kept here: ${p}`,
    begin: (name) => `Open a new session of Claude Code in your project and write: ${name} full\nOr in your own words: "check this system the way its people would use it".\nThe first time, let it see that this computer has what it needs: ${name} doctor`,
    plugin: 'It is also installed as a plugin, so it will show twice. Keep one: claude plugin uninstall ux-audit@ux-audit',
    none: 'ux-audit is not installed here.',
    asPlugin: (v) => `ux-audit ${v} is installed, through Claude Code.`,
    whole: 'No file was changed since it was installed.',
    changed: (l) => `Changed by hand since it was installed: ${l}`,
    removed: 'ux-audit was taken away. The audits you made are still where they were.',
    failed: (m) => `Not installed, and what was there before was put back: ${m}`,
  },
  he: {
    help: `node install.mjs [--no-updates] [--copy | --project <תיקייה>] [--check | --remove] [--lang en|he]
  בלי מילים            לכל הפרויקטים של המשתמש הזה, וגרסה חדשה מגיעה לבד
  --no-updates         אותו דבר, וגרסה חדשה מגיעה רק כשמבקשים
  --copy               עותק של התיקייה הזאת, בלי רשת. הוא לא מתעדכן
  --project <תיקייה>   עותק בתוך פרויקט אחד, לכל מי שעובד עליו
  --check              מה מותקן, ומה שונה בו ביד מאז
  --remove             מסיר (הבדיקות שנעשו נשארות)`,
    node: (v) => `גרסה ${v} של Node ישנה מדי. צריך 20 ומעלה: https://nodejs.org`,
    unknown: (a) => `לא מוכר: "${a}".`,
    noProject: (p) => `אין תיקייה כזאת: ${p}`,
    connected: (v) => `ux-audit ${v} הותקן, מהמקום שלו ב-GitHub.`,
    updates: 'גרסה חדשה תגיע לבד, כמה דקות אחרי שמתחילים לעבוד ב-Claude Code.',
    noUpdates: 'הוא לא ישתנה לבד. כדי להביא גרסה חדשה: אותה שורה שוב.',
    byHand: 'לא הצלחתי להדליק את העדכון. ביד, בתוך Claude Code: כותבים /plugin, נכנסים ל-Marketplaces, בוחרים ux-audit ומדליקים auto-update.',
    notReached: 'לא הצלחתי להתקין מ-GitHub, ולכן שמתי עותק של התיקייה הזאת. הוא עובד אותו דבר, ולא מתעדכן לבד. הסיבה:',
    noClaude: 'הפקודה "claude" לא נמצאה במחשב הזה',
    installed: (v, p) => `ux-audit ${v} הותקן: ${p}`,
    same: (v) => `ux-audit ${v} כבר מותקן, ושום דבר לא השתנה.`,
    kept: (p) => `מה שהיה קודם נשמר כאן: ${p}`,
    begin: (name) => `פותחים שיחה חדשה של Claude Code בתוך הפרויקט וכותבים: ${name} full\nאו במילים שלך: "תבדוק את המערכת כמו משתמש".\nבפעם הראשונה כדאי לבדוק שיש במחשב מה שצריך: ${name} doctor`,
    plugin: 'הוא מותקן גם כתוסף, ולכן יופיע פעמיים. משאירים אחד: claude plugin uninstall ux-audit@ux-audit',
    none: 'ux-audit לא מותקן כאן.',
    asPlugin: (v) => `ux-audit ${v} מותקן, דרך Claude Code.`,
    whole: 'שום קובץ לא שונה מאז ההתקנה.',
    changed: (l) => `שונה ביד מאז ההתקנה: ${l}`,
    removed: 'ux-audit הוסר. הבדיקות שעשית נשארו במקומן.',
    failed: (m) => `לא הותקן, ומה שהיה קודם הוחזר למקומו: ${m}`,
  },
}

const options = { lang: (Intl.DateTimeFormat().resolvedOptions().locale || 'en').startsWith('he') ? 'he' : 'en' }
const given = process.argv.slice(2)
let unknown = null
while (given.length) {
  const a = given.shift()
  if (a === '--lang' && words[given[0]]) options.lang = given.shift()
  else if (a === '--project' && given[0]) options.project = path.resolve(given.shift())
  else if (a === '--copy') options.copy = true
  else if (a === '--no-updates') options.noUpdates = true
  else if (a === '--check') options.check = true
  else if (a === '--remove') options.remove = true
  else if (a === '--help' || a === '-h') options.help = true
  else unknown ??= a
}
const say = words[options.lang]
const stop = (code, text) => { (code ? console.error : console.log)(text); process.exit(code) }

if (Number(process.versions.node.split('.')[0]) < 20) stop(1, say.node(process.versions.node))
if (unknown !== null) stop(2, `${say.unknown(unknown)}\n${say.help}`)
if (options.help) stop(0, say.help)
if (options.project && !fs.existsSync(options.project)) stop(1, say.noProject(options.project))

const base = options.project ? path.join(options.project, '.claude') : process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude')
const target = path.join(base, 'skills', 'ux-audit')
const agentsDir = path.join(base, 'agents')
const record = path.join(target, 'installed.json')
const { version, repository } = JSON.parse(fs.readFileSync(path.join(pack, '.claude-plugin', 'plugin.json'), 'utf8'))
const home = new URL(repository).pathname.slice(1)
const ID = 'ux-audit@ux-audit'
const installedPlugins = path.join(base, 'plugins', 'installed_plugins.json')
const isPlugin = () => fs.existsSync(installedPlugins) && fs.readFileSync(installedPlugins, 'utf8').includes(`"${ID}"`)
/** The version that Claude Code holds, by its own list. The one of this folder is another matter: an older one may have stayed there. */
const pluginVersion = () => { try { return JSON.parse(fs.readFileSync(installedPlugins, 'utf8')).plugins[ID][0].version ?? '' } catch { return '' } }

/** Claude Code's own command. Every word it gets is written here, so nothing of a person reaches a shell. */
function claude(...words) {
  // by its whole path: by the bare name Windows would look first in the folder where this is run
  const file = where('claude')
  if (!file) return { ok: false, why: say.noClaude }
  const ran = run(file, words, { timeout: 180_000 })
  return { ok: ran.ok, why: `${ran.err}${ran.out}`.trim().split('\n').slice(-3).join('\n') || (ran.late ? 'timeout' : '?') }
}

/** What the switch of the plugin window writes, for this one place of plugins and for no other. False: a file was not readable, and it stays as it is. */
function turnOnUpdates() {
  const known = path.join(base, 'plugins', 'known_marketplaces.json'), settings = path.join(base, 'settings.json')
  const turn = (file, at) => {
    if (!fs.existsSync(file)) return false
    let all
    try { all = JSON.parse(fs.readFileSync(file, 'utf8')) } catch { return false }
    const ours = at(all)?.['ux-audit']
    if (!ours) return false
    if (ours.autoUpdate === true) return true
    ours.autoUpdate = true
    fs.writeFileSync(file, `${JSON.stringify(all, null, 2)}\n`)
    return true
  }
  const [a, b] = [turn(settings, (s) => s.extraKnownMarketplaces), turn(known, (k) => k)]
  return a || b
}

const filesOf = (dir, under = '') => fs.readdirSync(path.join(dir, under), { withFileTypes: true }).flatMap((e) => {
  if (e.name === '.DS_Store' || e.name === 'Thumbs.db') return []
  const name = under ? `${under}/${e.name}` : e.name
  return e.isDirectory() ? filesOf(dir, name) : [name]
})
const hash = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 24)

// Every file of ours: the name it is written down by, where it comes from, where it goes.
const source = path.join(pack, 'skills', 'ux-audit')
const others = fs.readdirSync(path.join(pack, 'skills')).filter((n) => n !== 'ux-audit' && fs.existsSync(path.join(pack, 'skills', n, 'SKILL.md')))
const skillDir = (n) => path.join(base, 'skills', n)
const ours = [
  ...filesOf(source).map((f) => ({ name: f, from: path.join(source, f), to: path.join(target, f) })),
  ...filesOf(path.join(pack, 'agents')).map((f) => ({ name: `agents/${f}`, from: path.join(pack, 'agents', f), to: path.join(agentsDir, f), agent: f })),
  ...others.flatMap((n) => filesOf(path.join(pack, 'skills', n)).map((f) => ({ name: `skills/${n}/${f}`, from: path.join(pack, 'skills', n, f), to: path.join(skillDir(n), f) }))),
]
const before = fs.existsSync(record) ? JSON.parse(fs.readFileSync(record, 'utf8')) : null
const placeOf = (name) => (name.startsWith('agents/') ? path.join(agentsDir, name.slice(7)) : name.startsWith('skills/') ? path.join(base, name) : path.join(target, name))
const beside = (name) => /^(agents|skills)\//.test(name)
/** The other skills that a record of ours holds. */
const besideSkills = () => [...new Set(Object.keys(before?.files ?? {}).filter((n) => n.startsWith('skills/')).map((n) => n.split('/')[1]))]
const changedSince = () => Object.entries(before.files).filter(([name, h]) => !fs.existsSync(placeOf(name)) || hash(placeOf(name)) !== h).map(([name]) => name)

if (options.check) {
  if (!before) stop(isPlugin() ? 0 : 1, isPlugin() ? say.asPlugin(pluginVersion()) : say.none)
  const changed = changedSince()
  stop(0, `${say.installed(before.version, target)}\n${changed.length ? say.changed(changed.join(', ')) : say.whole}`)
}

const stamp = new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-')
const aside = path.join(base, 'ux-audit-before', stamp)
const move = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.renameSync(from, to) }

/** A plain copy of ours goes: what nobody changed is deleted, what was changed is kept aside. */
function takeCopyAway() {
  const changed = changedSince().filter((name) => fs.existsSync(placeOf(name)))
  for (const name of Object.keys(before.files).filter((n) => n.startsWith('agents/'))) {
    if (!fs.existsSync(placeOf(name))) continue
    if (changed.includes(name)) move(placeOf(name), path.join(aside, name))
    else fs.rmSync(placeOf(name))
  }
  for (const n of besideSkills()) {
    if (changed.some((name) => name.startsWith(`skills/${n}/`))) move(skillDir(n), path.join(aside, 'skills', n))
    else fs.rmSync(skillDir(n), { recursive: true, force: true })
  }
  if (changed.some((n) => !beside(n))) move(target, path.join(aside, 'skill'))
  else fs.rmSync(target, { recursive: true })
  return changed.length > 0
}

if (options.remove) {
  if (!before && !isPlugin()) stop(1, say.none)
  if (isPlugin() && !options.project) {
    const gone = claude('plugin', 'uninstall', ID)
    if (!gone.ok) stop(1, gone.why)
    claude('plugin', 'marketplace', 'remove', 'ux-audit')
  }
  stop(0, before && takeCopyAway() ? `${say.removed}\n${say.kept(aside)}` : say.removed)
}

const lines = []
if (!options.copy && !options.project) {
  const there = isPlugin()
  const put = claude('plugin', 'install', 'ux-audit', '--marketplace', home)
  if (put.ok) {
    // Where it is installed already, "install" leaves the old one, and "update" knows only what the marketplace was last told of.
    if (there && claude('plugin', 'marketplace', 'update', 'ux-audit').ok) claude('plugin', 'update', ID)
    lines.push(say.connected(pluginVersion()))
    lines.push(options.noUpdates ? say.noUpdates : turnOnUpdates() ? say.updates : say.byHand)
    // A copy from before would show beside it: ours by its record, somebody's older one by its name.
    if (before) { if (takeCopyAway()) lines.push(say.kept(aside)) }
    else if (fs.existsSync(path.join(target, 'SKILL.md'))) { move(target, path.join(aside, 'skill')); lines.push(say.kept(aside)) }
    stop(0, [...lines, say.begin('/ux-audit')].join('\n'))
  }
  lines.push(say.notReached, put.why)
}

const manifest = Object.fromEntries(ours.map((f) => [f.name, hash(f.from)]))
const untouched = before && changedSince().length === 0
if (untouched && before.version === version && JSON.stringify(before.files) === JSON.stringify(manifest)) stop(0, [...lines, say.same(version), say.begin('/ux-audit')].join('\n'))

// Aside first, then the new. Whatever breaks: the new goes, and what was there comes back.
const moved = []
const put = (from, to) => { move(from, to); moved.push([from, to]) }
const written = []
try {
  fs.mkdirSync(agentsDir, { recursive: true })
  if (fs.existsSync(target)) put(target, path.join(aside, 'skill'))
  for (const n of new Set([...others, ...besideSkills()])) if (fs.existsSync(skillDir(n))) put(skillDir(n), path.join(aside, 'skills', n))
  for (const f of ours.filter((f) => f.agent && fs.existsSync(f.to))) put(f.to, path.join(aside, 'agents', f.agent))
  for (const f of ours) {
    fs.mkdirSync(path.dirname(f.to), { recursive: true })
    fs.copyFileSync(f.from, f.to)
    written.push(f.to)
  }
  fs.writeFileSync(record, `${JSON.stringify({ version, installed: new Date().toISOString(), files: manifest }, null, 2)}\n`)
} catch (error) {
  for (const f of written) fs.rmSync(f, { force: true })
  if (moved.some(([from]) => from === target) || written.length) fs.rmSync(target, { recursive: true, force: true })
  for (const n of others) if (moved.some(([from]) => from === skillDir(n)) || written.some((f) => f.startsWith(skillDir(n) + path.sep))) fs.rmSync(skillDir(n), { recursive: true, force: true })
  for (const [from, to] of moved.reverse()) move(to, from)
  fs.rmSync(aside, { recursive: true, force: true })
  stop(1, say.failed(error.message))
}
// An earlier version of ours that nobody touched is not worth keeping: the package itself holds it.
if (untouched) fs.rmSync(aside, { recursive: true, force: true })
try { fs.rmdirSync(path.join(base, 'ux-audit-before')) } catch { /* not empty, or not there */ }

lines.push(say.installed(version, target))
if (moved.length && !untouched) lines.push(say.kept(aside))
if (isPlugin()) lines.push(say.plugin)
console.log([...lines, say.begin('/ux-audit')].join('\n'))
