import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const pack = path.resolve(here, '..')
const installer = path.join(pack, 'install.mjs')

function home(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ux install בית '))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  return dir
}
const start = (dir, env, ...args) => spawnSync(process.execPath, [installer, '--lang', 'en', ...args], {
  encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: dir, ...env },
})
// A copy that no network is needed for: the way for whoever is not connected.
const run = (dir, ...args) => start(dir, {}, ...(args[0]?.startsWith('--') ? args : ['--copy', ...args]))
const skill = (dir) => path.join(dir, 'skills', 'ux-audit')

test('installs the skill and the three agents, and says how to begin', (t) => {
  const dir = home(t)
  const out = run(dir)
  assert.equal(out.status, 0, out.stderr)
  assert.ok(fs.existsSync(path.join(skill(dir), 'SKILL.md')))
  assert.ok(fs.existsSync(path.join(skill(dir), 'references', 'connect.md')))
  for (const a of ['ux-tester', 'ux-checker', 'ux-examiner', 'ux-sweeper', 'ux-reader']) assert.ok(fs.existsSync(path.join(dir, 'agents', `${a}.md`)), a)
  assert.match(out.stdout, /\/ux-audit/)
})

test('nothing of the package that is not for use goes along', (t) => {
  const dir = home(t)
  run(dir)
  assert.deepEqual(fs.readdirSync(path.join(dir, 'skills')).sort(), fs.readdirSync(path.join(pack, 'skills')).filter((n) => !n.startsWith('.')).sort())
  assert.ok(!fs.existsSync(path.join(skill(dir), 'tests')))
})

test('what stood there before is kept aside, where Claude does not load it', (t) => {
  const dir = home(t)
  fs.mkdirSync(skill(dir), { recursive: true })
  fs.writeFileSync(path.join(skill(dir), 'SKILL.md'), 'mine, from before')
  fs.writeFileSync(path.join(skill(dir), 'extra.md'), 'an old file')
  fs.mkdirSync(path.join(dir, 'agents'), { recursive: true })
  fs.writeFileSync(path.join(dir, 'agents', 'ux-tester.md'), 'my own tester')
  fs.writeFileSync(path.join(dir, 'agents', 'other.md'), 'not ours')
  const out = run(dir)
  assert.equal(out.status, 0, out.stderr)
  const kept = path.join(dir, 'ux-audit-before')
  const [stamp] = fs.readdirSync(kept)
  assert.equal(fs.readFileSync(path.join(kept, stamp, 'skill', 'SKILL.md'), 'utf8'), 'mine, from before')
  assert.equal(fs.readFileSync(path.join(kept, stamp, 'agents', 'ux-tester.md'), 'utf8'), 'my own tester')
  assert.ok(!fs.existsSync(path.join(skill(dir), 'extra.md')), 'an old file does not stay among the new')
  assert.equal(fs.readFileSync(path.join(dir, 'agents', 'other.md'), 'utf8'), 'not ours')
  assert.ok(out.stdout.includes(path.join(kept, stamp)))
})

test('the same version twice changes nothing and keeps nothing aside', (t) => {
  const dir = home(t)
  run(dir)
  const out = run(dir)
  assert.equal(out.status, 0)
  assert.match(out.stdout, /already/i)
  assert.ok(!fs.existsSync(path.join(dir, 'ux-audit-before')))
})

test('a file that was changed by hand after the installation is kept aside', (t) => {
  const dir = home(t)
  run(dir)
  fs.appendFileSync(path.join(skill(dir), 'SKILL.md'), '\nmy line')
  assert.match(run(dir, '--check').stdout, /SKILL\.md/)
  run(dir)
  const kept = path.join(dir, 'ux-audit-before')
  const [stamp] = fs.readdirSync(kept)
  assert.match(fs.readFileSync(path.join(kept, stamp, 'skill', 'SKILL.md'), 'utf8'), /my line/)
})

test('remove takes away what was installed and nothing else', (t) => {
  const dir = home(t)
  run(dir)
  fs.writeFileSync(path.join(dir, 'agents', 'other.md'), 'not ours')
  const out = run(dir, '--remove')
  assert.equal(out.status, 0, out.stderr)
  assert.ok(!fs.existsSync(skill(dir)))
  assert.deepEqual(fs.readdirSync(path.join(dir, 'agents')), ['other.md'])
  assert.equal(run(dir, '--check').status, 1)
})

test('into one project, for everybody who works on it', (t) => {
  const dir = home(t), project = home(t)
  const out = run(dir, '--project', project)
  assert.equal(out.status, 0, out.stderr)
  assert.ok(fs.existsSync(path.join(project, '.claude', 'skills', 'ux-audit', 'SKILL.md')))
  assert.ok(!fs.existsSync(skill(dir)))
  assert.notEqual(run(dir, '--project', path.join(project, 'not there')).status, 0)
})

test('says so when it is there as a plugin too', (t) => {
  const dir = home(t)
  fs.mkdirSync(path.join(dir, 'plugins'), { recursive: true })
  fs.writeFileSync(path.join(dir, 'plugins', 'installed_plugins.json'), JSON.stringify({ plugins: { 'ux-audit@ux-audit': [{}] } }))
  assert.match(run(dir).stdout, /plugin/i)
})

test('an unknown word is refused and nothing is written', (t) => {
  const dir = home(t)
  const out = run(dir, '--al')
  assert.equal(out.status, 2)
  assert.deepEqual(fs.readdirSync(dir), [])
})

test('an installation that breaks in the middle leaves what was there', (t) => {
  const dir = home(t)
  fs.mkdirSync(skill(dir), { recursive: true })
  fs.writeFileSync(path.join(skill(dir), 'SKILL.md'), 'mine, from before')
  fs.writeFileSync(path.join(dir, 'agents'), 'a file where a folder should be')
  const out = run(dir)
  assert.notEqual(out.status, 0)
  assert.equal(fs.readFileSync(path.join(skill(dir), 'SKILL.md'), 'utf8'), 'mine, from before')
})

test('speaks Hebrew when asked', (t) => {
  const dir = home(t)
  const out = execFileSync(process.execPath, [installer, '--lang', 'he', '--copy'], { encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: dir } })
  assert.match(out, /הותקן/)
})

// A stand-in for Claude Code's own command: it writes down what it was asked, and leaves the files that the real one leaves.
// As the real one: a second "install" leaves the version that is there, and "update" brings only what the marketplace was told of.
function claude(t, { fails = false, newest = '9.0.0' } = {}) {
  const bin = home(t), said = path.join(bin, 'said.txt')
  const code = `
import fs from 'node:fs'; import path from 'node:path'
const dir = process.env.CLAUDE_CONFIG_DIR, a = process.argv.slice(2).join(' ')
fs.appendFileSync(${JSON.stringify(said)}, a + '\\n')
if (${fails}) { console.error('could not reach it'); process.exit(1) }
const plugins = path.join(dir, 'plugins', 'installed_plugins.json'), ID = 'ux-audit@ux-audit'
const put = (version) => { fs.mkdirSync(path.dirname(plugins), { recursive: true }); fs.writeFileSync(plugins, JSON.stringify({ version: 2, plugins: { [ID]: [{ scope: 'user', version }] } })) }
const has = fs.existsSync(plugins) && fs.readFileSync(plugins, 'utf8').includes(ID), told = path.join(dir, 'told')
if (a.startsWith('plugin install') && !has) put('${newest}')
if (a === 'plugin marketplace update ux-audit') fs.writeFileSync(told, '')
if (a === 'plugin update ' + ID && has && fs.existsSync(told)) put('${newest}')
const file = path.join(dir, 'settings.json'), known = path.join(dir, 'plugins', 'known_marketplaces.json')
const read = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {})
if (a.startsWith('plugin install')) try {
  const s = read(file); (s.extraKnownMarketplaces ??= {})['ux-audit'] = { source: { source: 'github', repo: 'x/y' } }; fs.writeFileSync(file, JSON.stringify(s))
  fs.mkdirSync(path.dirname(known), { recursive: true }); fs.writeFileSync(known, JSON.stringify({ ...read(known), 'ux-audit': { source: {} } }))
} catch { /* a file that nobody can read stays as it is */ }
`
  fs.writeFileSync(path.join(bin, 'claude.mjs'), code)
  fs.writeFileSync(path.join(bin, 'claude'), `#!/bin/sh\nexec "${process.execPath}" "${path.join(bin, 'claude.mjs')}" "$@"\n`, { mode: 0o755 })
  fs.writeFileSync(path.join(bin, 'claude.cmd'), `@"${process.execPath}" "%~dp0claude.mjs" %*\r\n`)
  return { env: { PATH: `${bin}${path.delimiter}${process.env.PATH}` }, said: () => (fs.existsSync(said) ? fs.readFileSync(said, 'utf8') : '') }
}
const json = (...f) => JSON.parse(fs.readFileSync(path.join(...f), 'utf8'))

test('connected: Claude Code itself installs it, and new versions come by themselves', (t) => {
  const dir = home(t), c = claude(t)
  fs.writeFileSync(path.join(dir, 'settings.json'), JSON.stringify({ theme: 'mine', extraKnownMarketplaces: { other: { source: {} } } }))
  const out = start(dir, c.env)
  assert.equal(out.status, 0, out.stderr)
  assert.match(c.said(), /plugin install ux-audit --marketplace [\w-]+\/ux-audit/)
  const s = json(dir, 'settings.json')
  assert.equal(s.extraKnownMarketplaces['ux-audit'].autoUpdate, true)
  assert.equal(s.theme, 'mine')
  assert.equal(s.extraKnownMarketplaces.other.autoUpdate, undefined, 'nobody else is touched')
  assert.equal(json(dir, 'plugins', 'known_marketplaces.json')['ux-audit'].autoUpdate, true)
  assert.ok(!fs.existsSync(skill(dir)), 'no second copy beside it')
  assert.match(out.stdout, /by themselves/)
})

test('connected: an older copy goes aside, so that it does not show twice', (t) => {
  const dir = home(t), c = claude(t)
  run(dir)
  fs.appendFileSync(path.join(skill(dir), 'SKILL.md'), '\nmy line')
  const out = start(dir, c.env)
  assert.equal(out.status, 0, out.stderr)
  assert.ok(!fs.existsSync(skill(dir)))
  assert.deepEqual(fs.readdirSync(path.join(dir, 'agents')), [])
  const [stamp] = fs.readdirSync(path.join(dir, 'ux-audit-before'))
  assert.match(fs.readFileSync(path.join(dir, 'ux-audit-before', stamp, 'skill', 'SKILL.md'), 'utf8'), /my line/)
})

test('connected: the same line again brings the version that is there now, and says which it is', (t) => {
  const dir = home(t), first = claude(t, { newest: '9.0.0' }), later = claude(t, { newest: '9.0.1' })
  assert.match(start(dir, first.env).stdout, /ux-audit 9\.0\.0 is installed/)
  const again = start(dir, later.env)
  assert.equal(json(dir, 'plugins', 'installed_plugins.json').plugins['ux-audit@ux-audit'][0].version, '9.0.1')
  assert.match(again.stdout, /ux-audit 9\.0\.1 is installed/)
  assert.match(start(dir, later.env, '--check').stdout, /9\.0\.1/)
})

test('connected, with no wish for updates', (t) => {
  const dir = home(t), c = claude(t)
  assert.match(start(dir, c.env, '--no-updates').stdout, /the same line again/)
  assert.equal(json(dir, 'settings.json').extraKnownMarketplaces['ux-audit'].autoUpdate, undefined)
})

test('a settings file that cannot be read is left as it is, and the way by hand is told', (t) => {
  const dir = home(t), c = claude(t)
  const env = { ...c.env }
  start(dir, env)
  fs.writeFileSync(path.join(dir, 'settings.json'), '{ // mine\n "theme": "x" }')
  const bin = claude(t)
  fs.writeFileSync(path.join(dir, 'plugins', 'known_marketplaces.json'), '{ broken')
  const out = start(dir, bin.env)
  assert.equal(fs.readFileSync(path.join(dir, 'settings.json'), 'utf8'), '{ // mine\n "theme": "x" }')
  assert.match(out.stdout, /Marketplaces/)
})

test('not reached: a copy is put instead, and it says that this one does not update', (t) => {
  const dir = home(t), c = claude(t, { fails: true })
  const out = start(dir, c.env)
  assert.equal(out.status, 0, out.stderr)
  assert.ok(fs.existsSync(path.join(skill(dir), 'SKILL.md')))
  assert.match(out.stdout, /not update/)
})

test('remove takes the connected one away too', (t) => {
  const dir = home(t), c = claude(t)
  start(dir, c.env)
  fs.mkdirSync(path.join(dir, 'plugins'), { recursive: true })
  fs.writeFileSync(path.join(dir, 'plugins', 'installed_plugins.json'), JSON.stringify({ plugins: { 'ux-audit@ux-audit': [{}] } }))
  assert.equal(start(dir, c.env, '--remove').status, 0)
  assert.match(c.said(), /plugin uninstall ux-audit@ux-audit/)
})

test('the plugin files and the package say one version', () => {
  const npm = JSON.parse(fs.readFileSync(path.join(pack, 'package.json'), 'utf8'))
  const plugin = JSON.parse(fs.readFileSync(path.join(pack, '.claude-plugin', 'plugin.json'), 'utf8'))
  const market = JSON.parse(fs.readFileSync(path.join(pack, '.claude-plugin', 'marketplace.json'), 'utf8'))
  assert.equal(plugin.name, 'ux-audit')
  assert.equal(npm.version, plugin.version)
  assert.ok(fs.existsSync(path.join(pack, npm.bin['ux-audit'])))
  assert.equal(npm.dependencies, undefined)
  assert.match(plugin.repository, /^https:\/\/github\.com\/[\w-]+\/ux-audit$/)
  assert.equal(market.plugins[0].name, 'ux-audit')
  assert.equal(market.plugins[0].version ?? plugin.version, plugin.version)
})

test('every link in the instructions leads to a file of the package', () => {
  const root = path.join(pack, 'skills', 'ux-audit')
  const pages = ['SKILL.md', ...fs.readdirSync(path.join(root, 'references')).map((f) => path.join('references', f))]
  const missing = []
  for (const page of pages) {
    const text = fs.readFileSync(path.join(root, page), 'utf8')
    for (const [, to] of text.matchAll(/\]\((?!https?:)([^)#]+)(?:#[^)]*)?\)/g)) {
      if (!fs.existsSync(path.resolve(root, path.dirname(page), to))) missing.push(`${page} -> ${to}`)
    }
  }
  assert.deepEqual(missing, [])
})

test('the other skills of the package go along, work from there, and are taken away with it', (t) => {
  const dir = home(t), quick = path.join(dir, 'skills', 'quick-look')
  assert.equal(run(dir).status, 0)
  assert.ok(fs.existsSync(path.join(quick, 'SKILL.md')))
  const asked = spawnSync(process.execPath, [path.join(quick, 'scripts', 'quick.mjs'), 'help'], { encoding: 'utf8' })
  assert.equal(asked.status, 0, asked.stderr)
  fs.appendFileSync(path.join(quick, 'SKILL.md'), 'by hand')
  assert.match(run(dir, '--check').stdout, /quick-look\/SKILL\.md/)
  const gone = run(dir, '--remove')
  assert.equal(gone.status, 0, gone.stderr)
  assert.ok(!fs.existsSync(quick))
  const [stamp] = fs.readdirSync(path.join(dir, 'ux-audit-before'))
  assert.match(fs.readFileSync(path.join(dir, 'ux-audit-before', stamp, 'skills', 'quick-look', 'SKILL.md'), 'utf8'), /by hand$/)
})

test("somebody's own skill of the same name is kept aside whole", (t) => {
  const dir = home(t), quick = path.join(dir, 'skills', 'quick-look')
  fs.mkdirSync(quick, { recursive: true })
  fs.writeFileSync(path.join(quick, 'mine.md'), 'my own')
  assert.equal(run(dir).status, 0)
  assert.ok(!fs.existsSync(path.join(quick, 'mine.md')))
  const [stamp] = fs.readdirSync(path.join(dir, 'ux-audit-before'))
  assert.equal(fs.readFileSync(path.join(dir, 'ux-audit-before', stamp, 'skills', 'quick-look', 'mine.md'), 'utf8'), 'my own')
  assert.equal(run(dir).status, 0)
  assert.deepEqual(fs.readdirSync(path.join(dir, 'ux-audit-before')), [stamp], 'and a second time keeps nothing more')
})
