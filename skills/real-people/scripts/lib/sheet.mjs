// The page for three people who exist: one file that opens by itself. Nothing of what was found goes into it, not into its source either.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MINUTES } from './jobs.mjs';
import { wordsFor } from './words.mjs';

const OURS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), REPORT = path.join(OURS, '..', 'ux-audit', 'report.html');
const THREE = ['first', 'second', 'third'];
/** How a job ended, as it is written in the file that comes back, and its colour and mark, which are those of the report. "not" is said on the page alone. */
const ENDS = [['reached', 'green', 'pass'], ['trouble', 'amber', 'friction'], ['gave_up', 'red', 'blocked'], ['not', 'grey', 'refused']];

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const mark = (name) => `<svg class="mark" viewBox="0 0 16 16" aria-hidden="true"><use href="#m-${name}"/></svg>`;
const text = (v) => (typeof v === 'string' ? v.trim() : '');

/** The name of a page: other jobs, or other findings behind them, are another page. */
export const printOf = (asked) => createHash('sha256').update(JSON.stringify([asked.language, asked.jobs.map((j) => [j.id, j.who, j.say, j.findings])])).digest('hex').slice(0, 10);
export const FILE = (run) => `real-people-${run}.json`;

/** The colours and the marks as the report has them today: one place holds them, and this page takes them from there. */
function fromReport() {
  const html = readFileSync(REPORT, 'utf8'), light = /:root\s*\{[^}]*\}/.exec(html)?.[0], dark = /@media screen and \(prefers-color-scheme: dark\)\s*\{\s*:root\s*\{[^}]*\}\s*\}/.exec(html)?.[0];
  const symbol = (name) => new RegExp(`<symbol id="m-${name}"[^]*?</symbol>`).exec(html)?.[0];
  const symbols = [...ENDS.map(([,, name]) => name), 'c-read', 'c-seen'].map(symbol);
  if (!light || !dark || symbols.includes(undefined)) throw new Error('report.html: its colours or its marks do not stand where they stood');
  return { tokens: `${light}\n${dark}`, symbols: symbols.join('') };
}

export function makeSheet(asked, run) {
  const { say, language, direction } = wordsFor(asked.language), w = (key, values) => esc(say(`sheet.${key}`, values)), project = asked.project;
  const kinds = [...new Set(asked.jobs.map((j) => text(j.who)))], jobsOf = (who) => asked.jobs.filter((j) => text(j.who) === who);
  const minutes = Math.min(5, Math.floor(MINUTES / Math.max(...kinds.map((k) => jobsOf(k).length))));
  const ready = asked.jobs.map((j) => text(j.ready)).filter((r, i, every) => r && every.indexOf(r) === i);

  /** One of several, pressed. Each has two marks: an empty one, and the one it gets when it is chosen. */
  const pick = (name, value, words, { tone = 'blue', sign = 'c-seen', more = '', on = false } = {}) => `<label class="pick t-${tone}"><input class="choice" type="radio" name="${name}" value="${esc(value)}" data-tone="t-${tone}"${more}${on ? ' checked' : ''}>${mark('c-read')}${mark(sign)}<span>${esc(words)}</span></label>`;
  const picks = (legend, all, kind = 'picks') => `<fieldset><legend>${legend}</legend><div class="${kind}">${all.join('')}</div></fieldset>`;
  const line = (id, of) => `<label class="field"><span>${w(of)}</span><small>${w(`${of}_more`)}</small><textarea name="${id}-${of}" data-of="${of}" rows="3" dir="auto"></textarea></label>`;

  const job = (at, j, i, of) => `<article class="job" data-job="${esc(j.id)}">
<header><h3>${w('job', { n: i + 1, all: of.length })}</h3><button class="show" type="button" hidden>${w('show')}</button></header>
<p class="say" dir="auto">${esc(text(j.say))}</p>
${picks(w('ended'), ENDS.map(([end, tone, sign]) => pick(`${at}-${esc(j.id)}-ended`, end, say(`sheet.${end}`), { tone, sign })), 'ends')}
<div class="words">${line(`${at}-${esc(j.id)}`, 'stopped')}${line(`${at}-${esc(j.id)}`, 'said')}</div>
</article>`;
  const person = (which, i) => {
    const at = `person-${i + 1}`, own = kinds[i % kinds.length];
    return `<section class="person" id="${at}" data-who="${esc(own)}" aria-labelledby="${at}-name">
<h2 id="${at}-name">${w('person', { which: say(`sheet.${which}`) })}</h2>
<div class="about">${kinds.length > 1 ? picks(w('who'), kinds.map((k, n) => pick(`${at}-who`, k, k, { more: ` data-kind="${n}"`, on: k === own }))) : ''}${picks(w('device'), ['computer', 'phone'].map((d) => pick(`${at}-device`, d, say(`sheet.${d}`))))}${picks(w('knows', { project }), ['yes', 'first'].map((k) => pick(`${at}-knows`, k, say(`sheet.knows_${k}`))))}</div>
${kinds.map((k, n) => `<div class="jobs k-${n}">${jobsOf(k).map((j, m, of) => job(at, j, m, of)).join('\n')}</div>`).join('\n')}
</section>`;
  };

  const body = `<div class="cover"><header><p>${esc(project)}</p><h1>${w('title')}</h1><p class="lede"><span>${w('lede')}</span></p></header></div>
<noscript><p class="told">${w('no_script')}</p></noscript><p class="told" role="status" hidden>${w('keeps_nothing')}</p>
<main>
<aside class="guide" aria-label="${w('before')}">
<h2>${w('before')}</h2>
<dl><div><dt>${w('place')}</dt><dd dir="auto">${esc(text(asked.place))}</dd></div>${ready.length ? `<div><dt>${w('ready')}</dt><dd><ul>${ready.map((r) => `<li dir="auto">${esc(r)}</li>`).join('')}</ul></dd></div>` : ''}</dl>
<div><h3>${w('tell')}</h3><blockquote>${w('opening', { project })}</blockquote></div>
<div class="rules"><h3>${w('rules')}</h3><ul>${['read', 'quiet', 'ask', 'done'].map((r) => `<li>${w(r)}</li>`).join('')}<li>${w('stop', { n: minutes })}</li></ul></div>
</aside>
<div class="work">
<fieldset class="people"><legend class="unseen">${w('people')}</legend><ul>${THREE.map((which, i) => `<li><label data-progress="${w('progress', { n: '{n}', all: '{all}' })}"><input class="choice" type="radio" name="now" id="pick-${i + 1}" value="${i + 1}"${i ? '' : ' checked'}><span>${w(which)}</span><span class="dots" aria-hidden="true"></span><span class="unseen"></span></label></li>`).join('')}</ul></fieldset>
${THREE.map(person).join('\n')}
<section class="end" aria-labelledby="end" data-saved="${w('saved', { file: '{file}' })}" data-nothing="${w('nothing_yet')}" data-mark-one="${w('no_mark', { n: 1 })}" data-mark-more="${esc(say('sheet.no_mark', { n: 3 }).replace('3', '{n}'))}" data-copied="${w('copied')}" data-sure="${w('anew_sure')}">
<h2 id="end">${w('end')}</h2>
<p>${w('end_lede')}</p>
<button class="main save" type="button">${w('save')}</button>
<output></output>
<p><small>${w('no_names')}</small><small class="kept" hidden>${w('kept')}</small></p>
<details><summary>${w('other_way')}</summary><p>${w('other_way_more')}</p><textarea readonly rows="6" aria-label="${w('other_way')}"></textarea><p><button class="copy" type="button">${w('copy')}</button> <span class="copied" role="status"></span></p></details>
<button class="anew" type="button">${w('anew')}</button>
</section>
</div>
</main>
<dialog aria-label="${w('show')}"><button type="button">${w('close')}</button><p dir="auto"></p></dialog>`;

  const template = readFileSync(path.join(OURS, 'people.html'), 'utf8'), script = createHash('sha256').update(/<script>([^]*?)<\/script>/.exec(template)[1]).digest('base64');
  const holes = { lang: language, dir: direction, script: `'sha256-${script}'`, title: `${w('title')} · ${esc(project)}`, ...fromReport(), run: esc(run), print: printOf(asked), file: esc(FILE(run)), minutes, body };
  return template.replace(/\{\{(\w+)\}\}/g, (_, name) => holes[name]);
}
