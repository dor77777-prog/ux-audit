// The report: one audit as one page that asks nothing of a network and is whole without a script.
import { casesOf } from './cases.mjs';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { outstanding } from './compare.mjs';
import { calendarOf } from './calendar.mjs';
import { circlesPart } from './circles-page.mjs';
import { fits, isWork } from './work.mjs';
import { flowsOf } from './flows.mjs';
import { REST, partOfLine } from './given.mjs';
import { AGAIN, panelsOf } from './group.mjs';
import { severalModels } from './models.mjs';
import { numberOf } from './ledger.mjs';
import { NOW, ordered, placesOf, smallOf, stepsOf } from './order.mjs';
import { againIn } from './reading.mjs';
import { risksOf } from './risk.mjs';
import { ACTS, CAME, PRIORITIES, PROOFS, STATUSES, COVERED, EFFORTS, VALUES, coverageOf } from './rules.mjs';
import { failedTitle, whyNot } from './space-words.mjs';
import { storiesPart } from './story-page.mjs';
import { isAsked } from './suggested.mjs';
import { doneIn, useOf } from './use.mjs';
import { wayOf, wordsOf } from './words.mjs';

// real people are a skill beside this one: where this one alone was copied, the page is whole without them
const { besideReal } = await import('../../../real-people/scripts/lib/beside.mjs').catch((error) => { if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error; return { besideReal: () => ({ said: () => '', parts: () => [], offer: '' }) }; });

const TEMPLATE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'report.html');

/** The colour of a word that says how something stands. The word itself is always beside it. */
const TONE = {
  pass: 'green', friction: 'amber', partial: 'amber', blocked: 'red', untested: 'grey', ok: 'green', gap: 'amber', silent: 'red',
  P0: 'red', P1: 'red', P2: 'amber', P3: 'grey', new: 'blue', open: 'amber', known: 'grey', part: 'amber', fixed: 'green', back: 'red', refused: 'grey', unseen: 'grey',
  played: 'blue', seen: 'blue', read: 'blue', not: 'grey',
};
/** More runs than this do not fit beside each other. */
const MOST_RUNS = 5;
/** What changed since the last run is told by name, and what did not by number. */
const CHANGED = ['back', 'new', 'part', 'fixed'];
/** More new ones than this are told by number: they all stand by name right below. */
const FEW = 6;
/** With more parts than this a list by parts stands closed. */
const MANY_PARTS = 12;
const stateOf = (f) => (f.state === 'open' && f.mended ? 'part' : f.state);
const WORST = ['silent', 'gap', 'untested', 'ok'];

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/** A short name with a dash in it (KI-3) stays on one line: parted, and read from the right, it says something else. */
const undashed = (escaped) => escaped.replace(/(?<![\w&#-])[A-Za-z][A-Za-z0-9]*(?:-[A-Za-z0-9]+)+(?![\w-])/g, (name) => (name.length > 20 ? name : `<span class="whole">${name}</span>`));
/** A word that is longer than any ordinary one, such as an address, may break anywhere: a table makes itself as wide as its longest word, and wider than the page. */
const unparted = (escaped) => escaped.replace(/\S+|\s+/g, (word) => (!/\s/.test(word) && word.replace(/&[#\w]+;/g, '.').length > 30 ? `<span class="long">${undashed(word)}</span>` : undashed(word)));
/** The pieces of code in a line of another writing, in their order: a bracket that has no other side is no part of a piece, and a comma between two of them parts them. */
function piecesOf(run) {
  const signs = [...run], cuts = new Set(), open = [];
  for (const [i, sign] of signs.entries()) {
    if (sign === '(') open.push(i); else if (sign === ')' && open.pop() === undefined) cuts.add(i);
    if (sign === ';' || (sign === ',' && !open.length && /\s/.test(signs[i + 1] ?? ' '))) cuts.add(i);
  }
  open.forEach((i) => cuts.add(i));
  return signs.reduce((all, sign, i) => { if (cuts.has(i)) all.push(sign, ''); else all[all.length - 1] += sign; return all; }, ['']);
}
/** A ring around a place on a picture, light outside and dark inside, so that it is seen on any screen. */
const ring = ([x, y, w, h]) => ['ring around', 'ring'].map((name) => `<rect class="${name}" x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/>`).join('');
/** The part of a picture that shows a place from near, with something of what is around it: [x, y, width, height]. */
function near({ width, height }, [x, y, w, h]) {
  const wide = Math.min(width, Math.max(w + 48, 420)), high = Math.min(height, Math.max(h + 48, wide * 0.62));
  const from = (middle, size, all) => Math.round(Math.max(0, Math.min(all - size, middle - size / 2)));
  return [from(x + w / 2, wide, width), from(y + h / 2, high, height), Math.round(wide), Math.round(high)];
}
const mark = (name) => `<svg class="mark" viewBox="0 0 16 16" aria-hidden="true"><use href="#m-${name}"/></svg>`;
const big = (words) => words.charAt(0).toUpperCase() + words.slice(1);
const lines = (items, sep = '\n') => items.filter(Boolean).join(sep);

/**
 * @param data    a whole audit.json
 * @param picture (file) => {width, height, data}
 * @param runs    what compare() says of this run and of those before it
 * @param voices  what each person said at the end, by the name of the scenario
 * @param works   the work of a period by one person, job after job (work.mjs)
 * @param retried who tried what again, by the files of those who did (reading.mjs)
 * @param read what somebody who did not write the report held against it: {held, stayed}, or null when nobody read it
 * @param map     the parts of the product, or null where no map was made
 * @param rounds  {table: what stands in circles.json or null}, or null for a run that was opened before there were circles
 */
export function makePage(data, { picture, runs = { runs: [], findings: [], scenarios: [], stands_out: [] }, voices = new Map(), works = [], models = new Map(), retried = new Map(), read = null, map = null, rounds = null, given: asGiven = null }) {
  /** What the project said beforehand, by the name of each line. */
  const beforehand = new Map((asGiven?.lines ?? []).map((l) => [l.line, l.says]));
  const words = wordsOf(data.language), { direction } = words;
  const say = (key, values) => words.say(key, values), r = (key, values) => say(`report.${key}`, values);
  // one order for the whole page: the findings stand as the steps do, then the small ones, and what was mended last. A report from before goes by weight
  const steps = stepsOf(data), places = placesOf(data), place = (f) => places.get(f.id) ?? steps.length + 1;
  const findings = [...data.findings].sort((a, b) => (a.state === 'fixed') - (b.state === 'fixed') || place(a) - place(b) || a.priority.localeCompare(b.priority) || numberOf(a.id) - numberOf(b.id));
  const byId = new Map(findings.map((f) => [f.id, f])), tasks = new Set(data.scenarios.map((s) => s.id));
  const live = findings.filter((f) => f.state !== 'fixed'), small = smallOf(data).filter((id) => byId.has(id));
  /** The parts of the product, and those in which nobody did a job this time. */
  const covered = coverageOf(data, map), missed = map ? covered.parts.filter((p) => !covered.roles.some((c) => c.areas[p.title] === 'played')) : [];
  const use = useOf(map, doneIn(data)), did = use.all.length ? r('reached_deeds', { n: use.people.length, all: use.all.length }) : '';
  const reach = map && covered.roles.length ? [r('reached', { n: covered.parts.length - missed.length, all: covered.parts.length }), did].filter(Boolean).join('. ') : '';

  // ---- words

  /** A sentence of the audit: safe, its numbers of findings lead to them, and a size, a path or a commit keeps its own order. */
  function text(value) {
    const raw = String(value ?? '').trim(), own = wayOf(raw, direction);
    const inside = raw.split(/((?<![\w./])[a-z][\w.-]*(?:\/[\w.-]+)*\/(?!\w)|[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)?\b|\d[\d.,]*(?:\s?[×–−]\s?\d[\d.,]*)+|(?<!\w)(?:\d|--|[.#~/])[\w./:#@+~-]*[A-Za-z](?:[\w./:#@+~-]*\w)?)/).map((part, i) => {
      if (i % 2 === 0) return unparted(esc(part)).replace(/\n/g, '<br>\n');
      if (byId.has(part)) return link(part);
      if (tasks.has(part)) return called(part);
      return direction === 'rtl' && own === 'rtl' && !/^[A-Z]/.test(part) ? `<bdi dir="ltr">${unparted(esc(part))}</bdi>` : unparted(esc(part));
    }).join('');
    return own === direction ? inside : `<bdi dir="${own}">${inside}</bdi>`;
  }
  const link = (id) => `<a href="#${id}"><bdi>${id}</bdi></a>`;
  /** Those who met any of these findings in a job of their own, out of what each of them wrote: one scenario for each person. */
  function metIn(list) {
    const ids = new Set(list.flatMap((f) => f.from ?? []).map((noted) => String(noted).split(':')[0].toUpperCase())), people = new Map();
    for (const s of data.scenarios) if (ids.has(s.id.toUpperCase()) && !people.has(s.persona)) people.set(s.persona, s.id);
    return [...people.values()];
  }
  const everybody = new Set(data.scenarios.filter((s) => s.status !== 'untested').map((s) => s.persona)).size;
  /** Somebody by the name that opens their description ("Zina, 68, …"): the codes of a check are its own, and nobody reads them here. */
  const nameOf = (s) => String(s.persona).split(/[,;(]/)[0].trim();
  const called = (id) => { const s = data.scenarios.find((x) => x.id.toUpperCase() === id.toUpperCase()); return s ? `<a href="#try-${s.id}">${esc(nameOf(s))}</a>` : ''; };
  /** A place in the code: inside a line that runs from right to left every piece of code stays whole, from its beginning to its end. */
  function code(value) {
    const raw = String(value ?? '').trim();
    if (direction !== 'rtl' || wayOf(raw, direction) !== 'rtl') return text(raw);
    return raw.split(/([\u0590-\u08ff]+)/).map((run, i) => (i % 2 ? esc(run) : piecesOf(run).map((piece) => {
      const [, before, core, after] = /^([\s־"'·:]*)(.*?)([\s"':]*)$/s.exec(piece);
      return /[A-Za-z]/.test(core) ? `${esc(before)}<bdi dir="ltr">${unparted(esc(core))}</bdi>${esc(after)}` : esc(piece);
    }).join(''))).join('').replace(/\n/g, '<br>\n');
  }
  const tone = (name) => `t-${TONE[name] ?? 'grey'}`;
  /** A word that says how something stands, with its own mark and its colour. */
  const tag = (name, said, more = '') => `<span class="tag ${tone(name)}${more}">${mark(name)}${esc(big(said))}</span>`;
  const stands = (...proofs) => `<span class="stands">${PROOFS.filter((p) => proofs.includes(p)).map((p) => `${mark(p)}<span>${esc(say(`proof.${p}`))}</span>`).join(' ')}</span>`;
  const fact = (key, value, more = '') => (value ? `<div${more}><dt>${esc(r(key))}</dt><dd>${key === 'cause' ? code(value) : text(value)}</dd></div>` : '');
  /** Findings by name, for somebody who does not know their numbers. */
  const named = (ids) => `<ul class="named">${lines(ids.filter((id) => byId.has(id)).map((id) => `<li class="${tone(byId.get(id).priority)}"><a href="#${id}">${mark(byId.get(id).priority)}<span><bdi>${id}</bdi> ${text(byId.get(id).title)}</span></a></li>`))}</ul>`;
  const numbers = (ids) => ids.filter((id) => byId.has(id)).map((id) => `<a class="ref" href="#${id}" title="${esc(byId.get(id).title)}"><bdi>${id}</bdi></a>`).join(' ');
  const when = (date, style) => {
    const at = /^(\d{4})-(\d\d)-(\d\d)(?:[ T](\d\d):(\d\d))?/.exec(date ?? ''), time = at && Date.UTC(at[1], at[2] - 1, at[3], at[4] ?? 0, at[5] ?? 0);
    return at && Number.isFinite(time) ? new Intl.DateTimeFormat([data.language, words.spoken], { timeZone: 'UTC', ...style }).format(time) : String(date ?? '');
  };
  const whole = { day: 'numeric', month: 'long', year: 'numeric' }, brief = { day: 'numeric', month: 'short' };

  // ---- pictures: each is in the file once, and is drawn wherever it is needed

  const pictures = new Map();
  // what it shows is the finding that it proves; without one, whose screen it is
  for (const [row, what] of [...findings.map((f) => [f, f.title]), ...data.scenarios.map((s) => [s, `${nameOf(s)}, ${s.role}`])]) {
    for (const file of row.evidence ?? []) {
      const known = pictures.get(file) ?? { n: pictures.size + 1, what, ...picture(file), used: [], looks: [] };
      known.used.push(row.id);
      if (row.look?.[file]) known.looks.push(row.look[file]);
      pictures.set(file, known);
    }
  }
  /** One picture inside a box, and pressed it opens large. With a place to look at: that place from near, and a ring around it. */
  function shot(file, width, height, look) {
    const p = pictures.get(file), at = look ? near(p, look) : [0, 0, p.width, p.height], scale = Math.min(width / at[2], height / at[3], 1);
    return `<a class="shot" href="#view-${p.n}" aria-label="${esc(r('large', { what: p.what }))}"><svg width="${Math.round(at[2] * scale)}" height="${Math.round(at[3] * scale)}" viewBox="${at.join(' ')}" aria-hidden="true"><use href="#pic-${p.n}" width="${p.width}" height="${p.height}"/>${look ? ring(look) : ''}</svg></a>`;
  }

  // ---- the parts

  const parts = [], real = besideReal(data);
  /** `n` is how much is in it, for a part that stands closed. */
  const part = (id, body, lede = '', n = 0, title = r(`part.${id}`)) => { if (body) parts.push({ id, title, lede: esc(lede), body, n }); };
  /** Open: its title, a line, and what it says. Closed: one row with its title and how much is in it. */
  const drawn = ({ id, title, lede, body, n }, open) => {
    const name = `<h2 id="${id}-title">${esc(title)}</h2>`, says = lede ? `<p class="lede">${lede}</p>` : '';
    return open ? `<section id="${id}" aria-labelledby="${id}-title">\n<header>${name}${says}</header>\n${body}\n</section>`
      : `<section id="${id}" aria-labelledby="${id}-title" class="fold">\n<details class="part"><summary>${name}${n ? `<small>${n}</small>` : ''}${mark('more')}</summary><div class="inside">${says}\n${body}</div></details>\n</section>`;
  };

  /** How many of each kind, as one bar and as numbers with words. */
  function strip(title, rows) {
    const some = rows.filter((x) => x.n);
    return `<figure class="strip"><figcaption>${esc(title)}</figcaption>
<div class="bar" aria-hidden="true">${some.map((x) => `<i class="b-${x.name} ${tone(x.name)}" style="flex-grow:${x.n}"></i>`).join('')}</div>
<ul>${lines(some.map((x) => `<li class="${tone(x.name)}">${mark(x.name)}<b>${x.n}</b> <span>${esc(x.said)}</span></li>`))}</ul></figure>`;
  }

  const [lead, ...others] = String(data.summary).split(/\n+/).filter((l) => l.trim());

  // conclusions
  part('conclusions', data.conclusions.length ? `<ol class="pairs">${lines(data.conclusions.map((c) => {
    const proofs = c.findings.map((id) => byId.get(id)?.proof).filter(Boolean), met = metIn(c.findings.map((id) => byId.get(id)).filter(Boolean));
    return `<li><h3>${text(c.title)}</h3><div><p>${text(c.says)}</p>
${c.findings.length ? `<div class="leans"><p>${esc(r('stands_on'))}: ${stands(...proofs)}</p>${named(c.findings)}${met.length ? `<p>${esc(r('met'))}: ${esc(r('of_people', { n: met.length, all: everybody }))}</p>` : ''}</div>` : `<p>${stands('judgement')}</p>`}</div></li>`;
  }))}</ol>` : '', r('about.conclusions'), data.conclusions.length);

  // what to do
  const proposals = data.proposals.map((p) => ({ ...p, work: EFFORTS.indexOf(p.effort) + 1 })).sort((a, b) => b.value / b.work - a.value / a.work || b.value - a.value || a.work - b.work);
  const next = ordered(data) ? [] : [['now', 'now'], ['decide', 'to_decide'], ['later', 'later']].filter(([k]) => data.next?.[k]?.length);
  /** One step: its number, what to do and why it stands here. Pressed, it shows what goes away with it. */
  const stepRow = (s) => {
    const heaviest = PRIORITIES.find((p) => s.findings.some((id) => byId.get(id)?.priority === p));
    return `<details class="step ${tone(heaviest)}"><summary><span class="weight"><b class="n">${s.n}</b>${esc(big(say(`priority.${heaviest}`)))}</span>
<span class="name"><strong>${text(s.title)}</strong><small>${text(s.why)}</small>${isAsked(s, byId) ? `<small class="asked t-blue">${esc(r('asked'))}</small>` : ''}${risksOf(s, byId).map((k) => `<small class="risk t-amber">${esc(r('may'))} ${text(k.touches)}, ${text(k.worse)}</small>`).join('')}</span>
<span class="state">${esc(say(`effort.${s.effort}`))}</span>${mark('more')}</summary>
<div class="body">${named(s.findings)}</div></details>`;
  };
  // the first of them, and a line under them that says that this is enough for now
  const waiting = steps.slice(NOW), stops = waiting.filter((s) => s.findings.some((id) => ['P0', 'P1'].includes(byId.get(id)?.priority))).length;
  const until = waiting.length ? `
<div class="until"><p class="stop"><strong>${esc(r('until'))}</strong></p>
${data.next.until ? `<p>${text(data.next.until)}</p>\n` : ''}<p>${esc([r('until_says'), r('waiting', { n: waiting.length }), r(!stops ? 'waiting_none' : stops === waiting.length ? 'waiting_all' : 'waiting_stop', { n: stops || waiting.length })].join(' '))}</p>
${data.decisions.length ? `<p class="reach"><a href="#decide">${esc(r('until_decide', { n: data.decisions.length }))}</a></p>
` : ''}<p class="reach"><a href="#plan">${esc(r('to_waiting'))}</a></p></div>` : '';
  part('first', steps.length ? `<div class="rows steps">${lines(steps.slice(0, NOW).map(stepRow))}</div>${until}` : '', r('about.first'), 0, r('part.first', { n: steps.length - waiting.length }));
  // two lists of numbers in one part, and "2" would be two things: beside steps the proposals go by letters
  const letters = steps.length ? r('letters') : '', nth = (n) => letters[n] ?? n + 1;
  part('plan', lines([
    waiting.length ? `<div class="rows steps">${lines(waiting.map(stepRow))}</div>` : '',
    small.length ? `<details class="missed small"><summary><h3>${esc(r('small'))} <small>${small.length}</small></h3>${mark('more')}</summary>${named(small)}</details>` : '',
    next.length ? `<div class="next n-${next.length}">${lines(next.map(([k, title]) => `<div class="${k}"><h3>${esc(r(title))}</h3><${k === 'now' ? 'ol' : 'ul'}>${lines(data.next[k].map((l) => `<li>${text(l)}</li>`))}</${k === 'now' ? 'ol' : 'ul'}></div>`))}</div>` : '',
    proposals.length ? `<h3 class="sub">${esc(r('proposals'))} ${stands('judgement')}</h3>
<table class="map"><caption>${esc(r('map'))}</caption>
<thead><tr><td></td>${EFFORTS.map((e) => `<th scope="col">${esc(say(`effort.${e}`))}</th>`).join('')}</tr></thead>
<tbody>${lines(VALUES.map((v) => `<tr><th scope="row">${esc(say(`value.${v}`))}</th>${EFFORTS.map((e, i) => `<td class="z-${Math.max(0, v - i)}">${lines(proposals.map((p, n) => (p.value === v && p.effort === e ? `<a href="#proposal-${n + 1}"><b>${nth(n)}</b><span>${text(p.title)}</span></a>` : '')))}</td>`).join('')}</tr>`))}</tbody></table>
<ol class="proposals">${lines(proposals.map((p, n) => `<li id="proposal-${n + 1}"><b class="n" aria-hidden="true">${nth(n)}</b><div><p class="title"><strong>${text(p.title)}</strong></p>
<p>${text(p.gives)}</p>
<dl>${fact('how', p.how)}
${fact('first_step', p.first_step)}</dl>
<p class="about">${esc(say(`value.${p.value}`))} · ${esc(say(`effort.${p.effort}`))}${p.findings.length ? ` · ${esc(r('stands_on'))} ${numbers(p.findings)}` : ''}</p></div></li>`))}</ol>` : '',
    data.real?.length ? `<h3 class="sub">${esc(r('real'))}</h3>
<p class="lede">${esc(r('real_says'))}</p>
<ol class="real">${lines(data.real.map((x) => `<li><p class="title"><strong>${text(x.try)}</strong></p>
<p><span>${esc(r('watch'))}</span> ${text(x.watch)}</p>
<p class="about">${esc(r('settles'))} ${numbers(x.findings)}</p></li>`))}</ol>` : '',
  ]), r(waiting.length ? 'about.steps' : 'about.plan'), waiting.length, r(steps.length ? 'part.more' : 'part.plan'));

  // the way of one record
  const flows = flowsOf(data).filter((f) => f.stations.length > 1);
  const worst = (passage) => WORST.find((w) => passage.some((h) => h.result === w)) ?? 'untested';
  const roles = (flow) => flow.stations.map((s) => text(s.role)).join(', ');
  const station = (s, last) => `<li class="station ${s.status} ${tone(s.status)}${last ? ' last' : ''}">
<div class="node">${mark(s.status)}</div>
<div class="who"><h4>${text(s.role)}</h4><p>${text(s.persona)}</p></div>
${s.evidence?.length ? `<div class="picture">${shot(s.evidence[0], 240, 208)}</div>` : ''}
<div class="did"><p class="goal">${text(s.goal)}</p>
<p>${tag(s.status, say(`status_of.${s.status}`))}</p>
<p>${text(s.observed)}</p>${s.findings?.length ? named(s.findings) : ''}</div></li>`;
  const passage = (handed) => `<li class="passage ${worst(handed)} ${tone(worst(handed))}"><div class="passed">${handed.length ? lines(handed.map((h) => `<div><p class="what"><strong>${text(h.what)}</strong> ${tag(h.result, say(`result.${h.result}`))}</p>
<dl>${fact('sees', h.sees)}
${fact('back', h.back)}</dl>${h.proof ? `<p>${stands(h.proof)}</p>` : ''}</div>`)) : `<p class="what">${esc(r('not_passed'))}</p>`}</div></li>`;
  const line = (flow) => `<ol class="line n-${flow.stations.length}">${lines(flow.stations.flatMap((s, i) => [station(s, i === flow.stations.length - 1), i < flow.passages.length ? passage(flow.passages[i]) : '']))}</ol>`;
  /** How many of its hand-overs arrived whole, and what became of the worst of them. */
  const arrived = (flow) => { const all = flow.passages.map(worst); return { said: r('way', { n: all.length, ok: all.filter((p) => p === 'ok').length }), worst: WORST.find((w) => all.includes(w)) ?? 'untested' }; };
  const [main, ...ways] = flows;
  /* one sentence over all of them: two that say other numbers of the same thing are read as a contradiction */
  const passed = flows.flatMap((f) => f.passages.map(worst)), followed = !main ? '' : ways.length ? r('ways', { jobs: flows.length, n: passed.length, ok: passed.filter((p) => p === 'ok').length }) : arrived(main).said;

  // the whole picture
  const before = runs.runs.slice(0, -1).pop(), now = runs.runs[runs.runs.length - 1];
  const since = before && ['back', 'new', 'part', 'open', 'known', 'fixed', 'unseen'].map((state) => [state, state === 'unseen' ? runs.findings.filter((f) => f.cells[now.run] === 'unseen' && f.cells[before.run] !== 'fixed').map((f) => f.id) : findings.filter((f) => stateOf(f) === state).map((f) => f.id)]).filter(([, ids]) => ids.length);
  part('short', lines([
    ...others.map((l) => `<p class="more">${text(l)}</p>`),
    data.pretended?.length ? `<div class="pretended"><p><b>${esc(r('pretended'))}</b> ${esc(r('pretended_so'))}</p><ul>${lines(data.pretended.map((l) => `<li>${text(l)}</li>`))}</ul></div>` : '',
    `<div class="counts">${strip(r('tasks', { n: data.scenarios.length }), STATUSES.map((s) => ({ name: s, n: data.scenarios.filter((x) => x.status === s).length, said: say(`status_of.${s}`) })))}
${live.length ? strip(r('open', { n: live.length }), PRIORITIES.map((p) => ({ name: p, n: live.filter((f) => f.priority === p).length, said: say(`priority.${p}`) }))) : `<p class="strip">${esc(r('none_open'))}</p>`}</div>`,
    main ? `<p class="reach"><a href="#flow">${esc(followed)}</a></p>` : '',
    reach ? `<p class="reach"><a href="#covered">${esc(reach)}</a></p>` : '',
    since?.length ? `<div class="since"><h3>${esc(r('since'))} <small>${esc(r('before', { mode: say(`mode.${before.mode}`), date: when(before.date, whole) }))}</small></h3>
<dl>${lines(since.map(([state, ids]) => `<div class="${tone(state)}"><dt>${esc(big(say(`state.${state}`)))}</dt><dd>${CHANGED.includes(state) && (state !== 'new' || ids.length <= FEW) ? named(ids) : ids.map((id) => (byId.has(id) ? numbers([id]) : `<bdi>${esc(id)}</bdi>`)).join(' ')}</dd></div>`))}</dl></div>` : '',
  ]));

  // findings
  const choice = (name, title, rows) => `<label><span>${esc(title)}</span><select name="${name}"><option value="">${esc(r('all'))}</option>${rows.map(([v, said]) => `<option value="${esc(v)}">${esc(big(said))}</option>`).join('')}</select></label>`;
  const kinds = (field) => [...new Set(findings.map((f) => f[field]))];
  /** Whoever met it in a job of their own, out of what each of them wrote: one name for each person, whatever the sentences say. */
  const metBy = (f) => {
    const people = metIn([f]);
    return people.length ? `<div><dt>${esc(r('met'))}</dt><dd>${people.length}: ${people.map(called).join(', ')}</dd></div>` : '';
  };
  /** How often it came back, by the files of those who tried it again. Where they do not say, the sentence of the report. */
  const again = (f) => {
    return fact('repeated', againIn(f, retried, say) || f.repeated);
  };
  /** What its mend may spoil elsewhere, and how not to. */
  const risk = ({ risk: k }) => (k ? `<div class="risk"><dt>${esc(r('risk'))}</dt><dd>${lines([
    k.touches ? `<p>${text(k.touches)}: ${text(k.worse)}</p>` : '', k.so ? `<p>${esc(r('risk_so'))} ${text(k.so)}</p>` : '',
    k.against?.length ? `<p>${esc(r('risk_against'))} ${numbers(k.against)}</p>` : '',
  ])}</dd></div>` : '');
  /** Each case that somebody saw, by its place and its act. One alone is what `happened` tells already. */
  const cases = (f) => { const seen = casesOf(f); return seen.length > 1 ? `<div class="cases"><dt>${esc(r('cases'))}</dt><dd><ol>${lines(seen.map((c) => `<li>${text(c.says)}</li>`))}</ol></dd></div>` : ''; };
  /** What whoever mends needs beside what happened, in a table that stays two columns on a phone. */
  const mending = (f) => {
    const rows = [['was_before', f.before], ['expected', f.expected], ['rule', f.expected && f.rule], ['kept', f.kept && say(`report.kept_of.${f.kept}`)], ['harm', f.harm]].filter(([, v]) => v);
    return f.expected || f.before ? `<div class="mend"><dt>${esc(r('facts_table'))}</dt><dd><table class="mending"><tbody>${rows.map(([k, v]) => `<tr><th scope="row">${esc(r(k))}</th><td>${text(v)}</td></tr>`).join('')}</tbody></table></dd></div>` : '';
  };
  const partly = (f) => (f.not_so ? `<div class="partly"><dt>${esc(r('right_in_part'))}</dt><dd>${esc(r('not_so_is'))}: ${text(f.not_so)}</dd></div>` : '');
  const differs = (f) => (beforehand.get(f.against) ? fact('against', beforehand.get(f.against)) : '');
  const detail = (f) => `<details id="${f.id}" class="${tone(f.priority)}" data-weight="${f.priority}" data-who="${esc(f.who)}" data-kind="${f.kind}"${f.area ? ` data-area="${esc(f.area)}"` : ''}${f.priority === 'P0' && f.state !== 'fixed' ? ' open' : ''}>
<summary><span class="weight">${mark(f.priority)}${esc(big(say(`priority.${f.priority}`)))}</span>
<span class="name"><strong>${text(f.title)}</strong>
<small><bdi>${f.id}</bdi> · ${text(f.who)} · ${esc(say(`kind.${f.kind}`))}${f.suggestion ? ` · ${esc(r('suggestion'))}` : ''}${places.has(f.id) ? ` · ${esc(r('step', { n: places.get(f.id) }))}` : ''}${f.not_so ? ` · ${esc(r('right_in_part'))}` : ''}${real.said(f)}</small></span>
${before || stateOf(f) !== 'new' ? `<span class="state ${tone(stateOf(f))}">${esc(big(say(`state.${stateOf(f)}`)))}</span>` : '<span></span>'}${mark('more')}</summary>
<div class="body"><div class="told">
<dl class="main">${lines(['happened', 'partly', 'mend', 'cases', 'impact', 'fix', 'twins', 'stays', 'risk', 'check', 'elsewhere'].map((k) => (k === 'risk' ? risk(f) : k === 'cases' ? cases(f) : k === 'mend' ? mending(f) : k === 'partly' ? partly(f) : fact(k, k === 'twins' ? f.twins?.join(' · ') : f[k], ` class="${k}"`))))}</dl>
<dl class="side">${lines([metBy(f), differs(f), ...['mended', 'where', 'repeated', ...(f.expected ? [] : ['rule']), 'cost', 'known_ref', 'no_picture', 'cause'].map((k) => (k === 'repeated' ? again(f) : fact(k, f[k])))])}</dl>
<p>${stands(f.proof)}</p></div>
${f.evidence?.length ? `<div class="pictures">${lines(f.evidence.map((e) => shot(e, 300, 420, f.look?.[e])))}</div>` : ''}</div></details>`;
  // what does not work, and what is not there and would have helped: read as one list, a hundred findings look like a hundred faults. What stops somebody is no wish
  const isWish = (f) => f.kind === 'missing' && ['P2', 'P3'].includes(f.priority), unsettled = findings.filter((f) => f.undecided), absent = findings.filter((f) => !f.undecided && isWish(f)), broken = findings.filter((f) => !f.undecided && !isWish(f));
  const sort = (title, list, says) => (list.length ? `<div class="sort"><h3 class="sub">${esc(r(title))} <small>${list.length}</small></h3>${says ? `<p class="lede">${esc(r(says))}</p>` : ''}
<div class="rows">${lines(list.map(detail))}</div></div>` : '');
  part('found', findings.length ? `${findings.length > 3 ? `<form class="filter" hidden data-shown="${esc(r('shown', { n: '{n}', all: findings.length }))}" data-none="${esc(r('nothing_shown'))}" data-open="${esc(r('open_all'))}" data-close="${esc(r('close_all'))}">
${choice('weight', r('weight'), PRIORITIES.filter((p) => kinds('priority').includes(p)).map((p) => [p, say(`priority.${p}`)]))}
${choice('who', r('who'), kinds('who').map((w) => [w, w]))}
${kinds('area').filter(Boolean).length > 1 ? `${choice('area', r('area'), kinds('area').filter(Boolean).map((a) => [a, a]))}
` : ''}${choice('kind', r('kind'), kinds('kind').map((k) => [k, say(`kind.${k}`)]))}
<button type="button">${esc(r('open_all'))}</button><output></output></form>` : ''}
${absent.length || unsettled.length ? lines([sort('broken', broken), sort('absent', absent, 'absent_says'), sort('undecided', unsettled, 'undecided_says')]) : `<div class="rows">${lines(findings.map(detail))}</div>`}` : `<p>${esc(r('none_found'))}</p>`, findings.length ? r(steps.length ? 'about.found_steps' : 'about.found') : '', findings.length);

  // tables: on a phone every row is a block, and its cells carry the name of their column
  const cell = (label, inside, more = '') => `<td role="cell" data-label="${esc(label)}"${more}>${inside}</td>`;
  const table = (name, heads, rows) => `<table class="${name}" role="table"><thead role="rowgroup"><tr role="row">${heads.map((h) => `<th role="columnheader" scope="col">${h}</th>`).join('')}</tr></thead><tbody role="rowgroup">${lines(rows.map((row) => `<tr role="row">${row}</tr>`))}</tbody></table>`;
  const head = (inside) => `<th role="rowheader" scope="row">${inside}</th>`;

  /** What a job took: its moves, and how many of them were wrong turns. */
  const most = Math.max(1, ...data.scenarios.filter((s) => !isWork(s.id)).map((s) => s.moves ?? 0)); // the work of a month beside them, and every short job is a dot
  const taken = (s) => `${say('moves', { n: s.moves })}${s.wrong === null ? '' : `, ${s.wrong ? r('wrong', { n: s.wrong }) : r('no_wrong')}`}`;
  const effort = (s) => {
    if (s.status === 'untested') return '';
    if (!Number.isInteger(s.moves)) return `<span class="moves">${esc(r('not_counted'))}</span>`;
    const wrong = s.wrong ?? 0;
    return `<span class="moves"><span class="bar" aria-hidden="true"><i class="right" style="flex-grow:${s.moves - wrong}"></i><i class="wrong" style="flex-grow:${wrong}"></i><i class="rest" style="flex-grow:${Math.max(0, most - s.moves)}"></i></span>
<span>${esc(taken(s))}${s.minutes ? ` · <span class="day">${esc(r('minutes', { n: s.minutes }))}</span>` : ''}</span></span>`;
  };

  // the group: the same job by people who are not alike, where they agree and where they part, and what each of them said
  const g = (key, values) => r(`group.${key}`, values), voice = (s) => voices.get(s.id.toUpperCase()), nothing = '<span class="none">–</span>';
  const changes = (v) => (v?.change ? `<small>${esc(g('would_change'))}: ${text(v.change)}</small>` : '');
  const quote = (v) => (v?.tell ? `<q>${text(v.tell)}</q>` : ''), ease = (v) => (v?.ease ? `<span class="day">${esc(g('ease_of', { n: v.ease }))}</span>` : nothing);
  // which model a person ran on, when they did not all run on one
  const several = severalModels(models, data.scenarios.map((s) => s.id));
  const onModel = (s) => {
    const model = several && models.get(s.id.toUpperCase());
    return model ? `<small>${esc(r('model'))}: ${model === 'same' ? esc(g('model_same')) : text(model[0].toUpperCase() + model.slice(1))}</small>` : '';
  };
  const seat = (s) => lines([
    head(`<a href="#try-${s.id}">${text(s.persona)}</a>${onModel(s)}`), cell(g('ended'), tag(s.status, say(`status_of.${s.status}`))),
    cell(g('effort'), Number.isInteger(s.moves) ? `<span>${esc(taken(s))}</span>` : nothing), cell(g('ease'), ease(voice(s))), cell(g('said'), quote(voice(s)) || changes(voice(s)) ? `<div>${quote(voice(s))}${changes(voice(s))}</div>` : nothing),
  ]);
  const panels = panelsOf(data.scenarios).filter((p) => p.seats.length > 1), heard = data.scenarios.filter(voice), sides = ['agree', 'split'].filter((k) => data.group?.[k]?.length);
  const seated = new Set(panels.flatMap((p) => p.seats)), alone = heard.filter((s) => !seated.has(s) && (voice(s).tell || voice(s).change));
  const AGAIN_TONE = { yes: 'pass', forced: 'friction', no: 'blocked' };
  const CAME_TONE = { caught: 'pass', mended: 'friction', stopped: 'partial', through: 'blocked', unused: 'untested' }, given = data.scenarios.filter((s) => s.brought);
  const ENDS = { done: 'pass', hard: 'friction', gaveup: 'blocked', cut: 'untested' }, d = (key, values) => r(`work.${key}`, values);
  /** Every job in its order with what it took, below it what came again, the first time beside the last, and every total beside what was put in. */
  const longWork = ({ id, jobs, end, kinds, sums }) => {
    const who = data.scenarios.find((s) => s.id === id), period = who?.period ?? 'day', called = (kind) => text(who?.kinds?.[kind] ?? kind), took = (j) => `<span>${esc(taken(j))}</span>`;
    const chip = (j) => `<li class="job ${tone(ENDS[j.end])}">${mark(ENDS[j.end] ?? 'untested')}<span>${called(j.kind)}</span>${j.end === 'cut' ? `<small>${esc(d('cut'))}</small>` : j.moves === null ? '' : `<b>${j.moves}</b>`}</li>`;
    return `<div class="work"><h3 class="sub">${esc(d(`title.${period}`))}${who ? `: ${text(nameOf(who))}` : ''}</h3>
<p class="lede">${esc(d('about', { n: jobs.length, end: end.length }))}</p>
<ol>${lines(jobs.map(chip))}${end.length ? `<li class="turn">${esc(d(`end.${period}`))}</li>${lines(end.map(chip))}` : ''}</ol>
${kinds.length ? table('kinds', ['kind', 'times', 'first', 'last'].map((k) => esc(d(k))), kinds.map((k) => lines([head(called(k.kind)), cell(d('times'), `<span>${k.n}</span>`), cell(d('first'), took(k.first)), cell(d('last'), took(k.last))]))) : ''}
${sums.length ? table('sums', ['sum', 'shown', 'mine', 'fit'].map((k) => esc(d(k))), sums.map((s) => lines([head(text(s.where)), cell(d('shown'), `<span>${text(s.shown)}</span>`), cell(d('mine'), `<span>${text(s.mine)}</span>`), cell(d('fit'), tag(fits(s) ? 'ok' : 'gap', d(fits(s) ? 'fits' : 'parts')))]))) : ''}</div>`;
  };
  part('group', heard.length || panels.length || given.length || works.length ? lines([
    sides.length ? `<div class="next n-${sides.length}">${lines(sides.map((k) => `<div><h3>${esc(g(k))}</h3><ul>${lines(data.group[k].map((x) => `<li>${text(x.says)} <small>${x.who.map(called).filter(Boolean).join(', ')}</small></li>`))}</ul></div>`))}</div>` : '',
    ...panels.map((p) => `<h3 class="sub">${text(p.seats[0].goal)}</h3>
${table('seats', ['person', 'ended', 'effort', 'ease', 'said'].map((k) => esc(g(k))), p.seats.map(seat))}`),
    ...works.filter((x) => x.jobs.length).map(longWork),
    heard.length ? `<div class="again">${strip(g('again'), AGAIN.map((a) => ({ name: AGAIN_TONE[a], n: heard.filter((s) => voice(s).again === a).length, said: g(`again_of.${a}`) })))}</div>` : '',
    given.length ? `<div class="again">${strip(r('brought_strip', { n: given.length }), CAME.map((came) => ({ name: CAME_TONE[came], n: given.filter((s) => s.brought.came === came).length, said: say(`came.${came}`) })))}</div>` : '',
    alone.length ? `<h3 class="sub">${esc(g('others'))}</h3>
<ul class="said">${lines(alone.map((s) => `<li>${quote(voice(s))}
<small><a href="#try-${s.id}">${text(s.persona)}</a>${voice(s).ease ? ` · ${esc(g('ease'))}: ${ease(voice(s))}` : ''}</small>${onModel(s)}${changes(voice(s))}</li>`))}</ul>` : '',
  ]) : '', r('about.group'));

  // decisions
  const questions = findings.filter((f) => f.undecided && f.state !== 'fixed').map((f) => f.id);
  part('decide', lines([data.decisions.length ? `<ol class="pairs">${lines(data.decisions.map((d) => `<li><h3>${text(d.question)}</h3><div><p class="recommend"><span>${esc(r('recommend'))}</span> ${text(d.recommend)}</p>
<dl>${fact('why', d.why)}
${fact('otherwise', d.otherwise)}</dl></div></li>`))}</ol>` : '', questions.length ? `<h3 class="sub">${esc(r('undecided'))}</h3>\n${named(questions)}` : '']), r('about.decide'));

  // from hand to hand: the story, and right after it the table
  part('flow', main ? lines([`<div class="flow"><h3>${roles(main)}</h3>
${line(main)}</div>`, ways.length ? `<div class="rows ways">${lines(ways.map((flow) => {
    const { said, worst: end } = arrived(flow);
    return `<details><summary><span class="weight ${tone(end)}">${mark(end)}${esc(big(say(`result.${end}`)))}</span>
<span class="name"><strong>${roles(flow)}</strong><small>${esc(said)}</small></span>${mark('more')}</summary>
<div class="body">${line(flow)}</div></details>`;
  }))}</div>` : '']) : '', r('about.flow'));

  part('hands', data.handoffs.length ? table('hands', ['between', 'from', 'to', 'sees', 'back', 'arrived'].map((k) => esc(r(k))), data.handoffs.map((h) => lines([
    head(text(h.what)), cell(r('from'), text(h.from)), cell(r('to'), text(h.to)), cell(r('sees'), text(h.sees)), cell(r('back'), text(h.back)),
    cell(r('arrived'), `<span>${tag(h.result, say(`result.${h.result}`))}${h.proof ? ` ${stands(h.proof)}` : ''}${h.findings?.length ? ` ${numbers(h.findings)}` : ''}${h.why ? ` <span class="why">${text(h.why)}</span>` : ''}</span>`),
  ]))) : '', r('about.hands'), data.handoffs.length);
  part('stories', storiesPart(data.stories, { r, esc, text, mark, numbers }), r('about.stories'), data.stories?.length);

  // what the project said beforehand, and what came of each line of it
  const CAME_TAG = { holds: 'pass', broken: 'blocked', 'not tried': 'untested' }, answers = (data.given ?? []).filter((x) => beforehand.has(x.line) || x.line === REST);
  part('given', answers.length ? table('given', ['given_line', 'given_came_head', 'given_where', 'given_findings'].map((k) => esc(r(k))), answers.map((x) => lines([
    head(x.line === REST ? esc(r('given_rest')) : `${text(beforehand.get(x.line))} <small>${esc(say(`about.titles.${partOfLine(x.line)}`))}</small>`), cell(r('given_came_head'), `<span>${tag(CAME_TAG[x.came], say(`report.given_came.${x.came}`))}</span>`),
    cell(r('given_where'), `<span>${text(x.where)}</span>`), cell(r('given_findings'), `<span>${numbers(x.findings ?? []) || '–'}</span>`),
  ]))) : '', r('about.given'), answers.length);

  // with few parts a row for each role; with a map a row for each part, and what was found in it
  const how = (c) => `<span>${mark(`c-${c}`)}<span class="word">${esc(say(`covered.${c}`))}</span></span>`, look = (c) => ` class="c-${c} ${tone(c)}"`;
  const legend = `<ul class="legend">${lines(COVERED.map((c) => `<li class="${tone(c)}">${mark(`c-${c}`)}<b>${esc(big(say(`covered.${c}`)))}</b> <span>${esc(say(`covered_says.${c}`))}</span></li>`))}</ul>`;
  const deedsIn = (p) => { const of = use.all.filter((c) => c.part === p.title); return of.length ? ` <small class="deeds">${esc(r('deeds_here', { n: use.people.filter((c) => c.part === p.title).length, all: of.length }))}</small>` : ''; };
  const why = (p) => data.not_played?.[p.title] ?? data.not_played?.[p.name] ?? '', reasons = [...new Set(missed.map(why))]; // parts with one reason stand together
  const ofKind = (kind, title, of = live.filter((f) => f.kind === kind)) => (of.length ? `<div class="missed"><h3>${esc(r(title))} <small>${of.length}</small></h3>${named(of.map((f) => f.id))}</div>` : '');
  const noWay = ofKind('dead', 'dead_places') + ofKind('hollow', 'hollow_places'); // a menu does lead to the second kind
  const inPart = (p) => numbers(live.filter((f) => f.area === p.title || f.area === p.name).map((f) => f.id));
  /** What can be done and was not, by the parts of the product. In a large one it is long, and stands closed with its number. */
  const undone = (title, list) => {
    if (!list.length) return '';
    const by = covered.parts.map((p) => [p, list.filter((c) => c.part === p.title)]).filter(([, of]) => of.length), head3 = `<h3>${esc(title)} <small>${list.length}</small></h3>`;
    const rows = `<dl>${lines(by.map(([p, of]) => `<div><dt>${text(p.title)}</dt><dd>${of.map((c) => text(c.says)).join(' · ')}</dd></div>`))}</dl>`;
    return by.length > MANY_PARTS ? `<details class="missed"><summary>${head3}${mark('more')}</summary>${rows}</details>` : `<div class="missed">${head3}${rows}</div>`;
  };
  const folded = (inside) => (covered.parts.length > MANY_PARTS ? `<details class="missed all"><summary><h3>${esc(r('every_part'))} <small>${covered.parts.length}</small></h3>${mark('more')}</summary>${inside}</details>` : inside);
  /** What the work has over time: who played each thing, or why nobody did. */
  const over = calendarOf(data), overTime = over.length ? `<h3 class="sub">${esc(r('over.title'))}</h3>
${table('over', ['what', 'by'].map((k) => esc(r(`over.${k}`))), over.map((l) => lines([
    head(`${text(l.what)} <small>${esc(big(say(`every.${l.every}`)))} · ${l.who.map(text).join(', ')}</small>`),
    cell(r('over.by'), l.not ? `<span>${tag('untested', r('over.not'))} ${text(l.not)}</span>` : `<span>${l.played.map(called).filter(Boolean).join(' · ')}${l.moved ? ` <small>${text(l.moved)}</small>` : ''}</span>`),
  ])))}` : '';
  part('covered', lines([!covered.parts.length || !covered.roles.length ? '' : !map ? `${noWay}${legend}
${table('covered', [esc(r('role')), ...covered.parts.map((p) => text(p.title))], covered.roles.map((c) => lines([head(text(c.role)), ...covered.parts.map((p) => cell(p.title, how(c.areas[p.title]), look(c.areas[p.title])))])))}` : lines([
    `<p class="lead">${esc(reach)}</p>`,
    missed.length ? `<div class="missed"><h3>${esc(r('missed'))}</h3><ul>${lines(reasons.map((said) => `<li>${missed.filter((p) => why(p) === said).map((p) => text(p.title)).join(' · ')}${said ? `<small>${text(said)}</small>` : ''}</li>`))}</ul></div>` : '',
    noWay,
    undone(r('sent_lost'), use.lost), undone(r('undone'), use.nobody), undone(r('only_round'), use.round),
    folded(legend + table(`covered parts${covered.roles.length > 5 ? ' tight' : ''}`, [esc(r('area')), ...covered.roles.map((c) => `<span>${text(c.role)}</span>`), esc(r('found_here'))], covered.parts.map((p) => lines([
      head(`${text(p.title)}${deedsIn(p)}${p.for ? ` <small>${text(p.for)}</small>` : ''}`),
      ...covered.roles.map((c) => cell(c.role, how(c.areas[p.title]), `${look(c.areas[p.title])} title="${esc(`${c.role}: ${say(`covered.${c.areas[p.title]}`)}`)}"`)),
      cell(r('found_here'), inPart(p) ? `<span>${inPart(p)}</span>` : '<span class="none">–</span>', ' class="here"'),
    ])))),
  ]), overTime]));

  // the circles and their papers: nothing where the run has no circles.json and the map has no papers
  const circled = circlesPart(data, map, rounds, { r, esc, text, mark, tag, numbers, called, tableOf: table, cell, head });
  if (circled) {
    parts.find((p) => p.id === 'short').body += circled.line ? `\n${circled.line}` : '';
    part('circles', circled.body, r('about.circles'), circled.n);
  }

  // who tried what
  const tried = (s) => `<details id="try-${s.id}" class="${tone(s.status)}"><summary><span class="weight">${mark(s.status)}${esc(big(say(`status_of.${s.status}`)))}</span>
<span class="name"><strong>${text(s.goal)}</strong>
<small>${esc(nameOf(s))} · ${text(s.role)}</small></span>
${effort(s)}${mark('more')}</summary>
<div class="body"><div class="told"><dl class="main">${fact('who', s.persona)}
${fact('checkpoint', s.checkpoint)}
${s.brought ? fact('brought', `${s.brought.what} (${say(`came.${s.brought.came}`)})`) : ''}
${fact('observed', s.observed)}
${s.steps.length ? `<div><dt>${esc(r('steps'))}</dt><dd><ol>${lines(s.steps.map((x) => `<li>${text(x)}</li>`))}</ol></dd></div>` : ''}</dl>
<dl class="side">${fact('device', s.device)}</dl>
<p>${s.status === 'untested' ? '' : stands('seen')}</p>${s.findings?.length ? named(s.findings) : ''}</div>
${s.evidence?.length ? `<div class="pictures">${lines(s.evidence.map((e) => shot(e, 300, 420)))}</div>` : ''}</div></details>`;
  /** One thing of the list that is tried on every screen: on how many, and the heaviest that came of it. */
  const act = (name) => {
    const rows = (data.round ?? []).filter((x) => x.tried?.[name]), ids = [...new Set(rows.flatMap((x) => [x.tried[name]].flat()).filter((id) => byId.has(id)))];
    if (!rows.length && !data.round_not?.[name]) return '';
    const heaviest = PRIORITIES.find((p) => ids.some((id) => byId.get(id).priority === p)), how = rows.length ? heaviest ?? 'pass' : 'untested';
    const where = [...new Set(rows.map((x) => x.screen))];
    return `<li class="act ${tone(how)}" data-act="${name}">${mark(how)}<div><strong>${esc(say(`act.${name}`))}</strong>
<small>${rows.length ? `${esc(r('screens', { n: where.length }))}${ids.length ? '' : `, ${esc(r('round_ok'))}`}` : `${esc(r('round_not'))}: ${text(data.round_not[name])}`}</small>${ids.length ? ` ${numbers(ids)}` : ''}</div></li>`;
  };
  const acts = ACTS.map(act).filter(Boolean), gone = [...new Set((data.round ?? []).map((x) => `${x.screen} (${x.role})`))];
  part('tried', lines([`<div class="rows">${lines(data.scenarios.map(tried))}</div>`, acts.length ? `<h3 class="sub">${esc(r('round'))}</h3>${gone.length ? `<p class="lede">${esc(r('round_screens'))}: ${gone.map(text).join(', ')}.</p>` : ''}<ul class="acts">${lines(acts)}</ul>` : '']), r('about.tried'), data.scenarios.length);

  // runs beside each other
  if (runs.runs.length > 1) {
    const last = runs.runs.slice(-MOST_RUNS), met = (row) => last.some((x) => row.cells[x.run]);
    const title = (x) => `${say(`mode.${x.mode}`)}, ${when(x.date, brief)}`;
    const heads = (what) => [esc(r(what)), ...last.map((x) => `${esc(big(say(`mode.${x.mode}`)))}, <span class="day">${esc(when(x.date, brief))}</span>`)];
    const none = '<span class="none">–</span>';
    part('runs', lines([
      runs.stands_out.length ? `<ul class="out">${lines(runs.stands_out.map((o) => `<li class="${o.kind === 'better' ? 't-green' : 't-red'}">${mark(o.kind === 'better' ? 'better' : 'worse')}<span>${text(outstanding(o, words))}</span></li>`))}</ul>` : '',
      last.length < runs.runs.length ? `<p class="lede">${esc(r('last_runs', { n: last.length, all: runs.runs.length }))}</p>` : '',
      runs.findings.some(met) ? table('beside', heads('finding'), runs.findings.filter(met).map((f) => lines([head(`${byId.has(f.id) ? link(f.id) : `<bdi>${esc(f.id)}</bdi>`} ${text(f.title)}`), ...last.map((x) => cell(big(title(x)), f.cells[x.run] ? tag(f.cells[x.run], say(`state.${f.cells[x.run]}`)) : none))]))) : '',
      runs.scenarios.some(met) ? table('beside', heads('task'), runs.scenarios.filter(met).map((s) => lines([head(`${text(s.goal)} <small>${text(s.role)}</small>`), ...last.map((x) => {
        const c = s.cells[x.run];
        return cell(big(title(x)), c ? `<span>${tag(c.status, say(`status_of.${c.status}`))}${c.moves === null ? '' : ` <small>${esc(say('moves', { n: c.moves }))}</small>`}</span>` : none);
      })]))) : '',
    ]), r('about.runs'));
  }

  // what works, what was not looked at, and by whom
  part('keep', data.keep.length ? `<ul class="keep">${lines(data.keep.map((k) => `<li><p>${text(k.says ?? k)}</p>${k.proof ? stands(k.proof) : ''}</li>`))}</ul>` : '', r('about.keep'), data.keep.length);
  const limits = [...data.boundaries, ...(data.not_tried ?? []).map((l) => `${l.what}: ${l.why}`), ...calendarOf(data).filter((l) => l.clock && l.not).map((l) => `${l.what}: ${l.not}`), ...['panel_not', 'work_not', 'cast_not', 'reading_not', 'story_not'].filter((k) => data[k]).map((k) => r(k, { why: data[k] }))];
  // a real place: what was stopped there, what the check made and what of it stayed, and whose pictures these may be
  const at = data.place;
  /** What was made beside is told by what it is; a request by its method and address says nothing to whoever reads. */
  const beside = (s) => (/^((GET|POST|PUT|PATCH) \/|[a-z]+[A-Z]\w*( |$))/.test(s.what) ? text(s.why) : `${text(s.what)}: ${text(s.why)}`);
  const times = at ? Object.values(at.held).reduce((all, n) => all + n, 0) : 0;
  /* a business that the check opened there for itself: in it saving is not stopped, and what was stopped is named */
  const own = (at?.spaces ?? []).filter((s) => !s.failed), told = own.length
    ? [...own.map((s) => `${r(s.given ? 'place.given' : 'place.own', { name: s.name })}${s.gone ? ` ${r('place.closed')}` : s.kept ? ` ${r('place.kept')}` : ''}`), times ? '' : r('place.held_nothing'), own.every((s) => s.given) ? '' : r('place.sets'), r('place.sends')]
    : at ? [r('place.checked'), times ? r('place.held', { n: times }) : r('place.held_none')] : [];
  const stopped = own.length && times ? `<div><h3>${esc(r('place.held_what'))}</h3><ul>${lines(Object.entries(at.held).filter(([, n]) => n).map(([kind, n]) => `<li>${esc(`${r(`place.kind.${kind}`)}: ${r('place.times', { n })}`)}</li>`))}</ul></div>` : '';
  const unopened = (at?.spaces ?? []).filter((s) => s.failed).map((s) => `<div><h3>${esc(failedTitle(s, { say }))}</h3><ul>${lines(whyNot(s.failed, data.language).map((l) => `<li>${esc(l.label)}: ${text(l.says)}</li>`))}</ul></div>`).join('');
  const onReal = at ? lines([
    `<p class="lede">${esc([...told, at.made ? r('place.made', { n: at.made, gone: at.gone }) : ''].filter(Boolean).join(' '))}</p>`,
    at.signedIn ? `<p class="lede">${esc(r('place.pictures'))}</p>` : '',
  ]) : '';
  // the product was updated in the middle: whoever reads knows then why a thing looks otherwise by now
  const updates = (data.updated ?? []).map(({ from, to }) => { const [[day, hour], [until, end]] = [from, to].map((at) => at.split(' ')); return `<p class="lede">${esc(day === until ? r('updated', { day: when(day, whole), from: hour, to: end }) : r('updated_days', { from: `${when(day, whole)}, ${hour}`, to: `${when(until, whole)}, ${end}` }))}</p>`; });
  const staying = [...own.filter((s) => s.stays || s.returned || s.kept).map((s) => `${esc(r(s.number ? 'place.numbered' : 'place.named', s))}: ${s.kept ? esc(r('place.kept_says')) : text(s.stays ?? s.returned)}`), ...(at?.stays ?? []).map(beside)];
  const stays = staying.length ? `<div><h3>${esc(r('place.stays'))}</h3><ul>${lines(staying.map((s) => `<li>${s}</li>`))}</ul></div>` : '';
  parts.push(...real.parts({ esc, text, tag, named, table, cell, head }));
  part('method', lines([
    `<dl class="facts">${lines([fact('facts.area', data.area), fact('facts.scope', data.scope), fact('facts.environment', data.environment), fact('facts.build', data.build)])}</dl>`,
    onReal,
    ...updates,
    `<div class="columns">${unopened}${stopped}${stays}${limits.length ? `<div><h3>${esc(r('not_checked'))}</h3><ul>${lines(limits.map((l) => `<li>${text(l)}</li>`))}</ul></div>` : ''}
<div><h3>${esc(r('grounds'))}</h3><dl class="grounds">${lines(PROOFS.map((p) => `<div><dt>${stands(p)}</dt><dd>${esc(say(`proof_says.${p}`))}</dd></div>`))}</dl></div></div>`,
    data.left_out?.length ? `<details class="missed"><summary><h3>${esc(r('left_out', { n: data.left_out.flatMap((l) => l.claims).length }))}</h3>${mark('more')}</summary><ul>${lines(data.left_out.map((l) => `<li>${text(l.why)}${l.claims.length > 1 ? ` <bdi>(${l.claims.length})</bdi>` : ''}</li>`))}</ul></details>` : '',
    `<h3 class="sub">${esc(r('checkers'))}</h3>`,
    table('models', ['who', 'did', 'model'].map((k) => esc(k === 'who' ? r('checkers').split(',')[0] : r(k))), data.models.map((m) => lines([head(text(m.who)), cell(r('did'), text(m.did)), cell(r('model'), text(m.model))]))),
    read ? `<p class="lede">${esc(r(read.held ? 'read' : 'read_whole', { n: read.held, stayed: read.stayed }))}</p>` : '',
    `<p class="simulated">${esc(r('simulated'))}</p>`,
    real.offer,
  ]));
  part('pictures', pictures.size ? `<div class="gallery">${lines([...pictures.values()].map((p) => `<figure id="view-${p.n}"><svg role="img" aria-label="${esc(p.what)}" width="${p.width}" height="${p.height}" viewBox="0 0 ${p.width} ${p.height}"><use href="#pic-${p.n}"/>${p.looks.map(ring).join('')}</svg>
<figcaption>${text(p.what)} <span>${byId.has(p.used[0]) ? [...new Set(p.used)].map((id) => text(id)).join(' ') : ''}</span></figcaption></figure>`))}</div>` : '');

  // ---- what stands open, and what is one press away

  // the large pictures come last: they are there for a page without a script, which cannot open one over the page
  const open = [...(steps.length ? ['first'] : next.length ? ['plan'] : []), 'decide', 'short'], turnOf = (p) => (open.includes(p.id) ? open.indexOf(p.id) : p.id === 'pictures' ? 99 : p.id === 'plan' ? 10 : 11);
  parts.sort((a, b) => turnOf(a) - turnOf(b));
  const folds = (p) => turnOf(p) > 9 && turnOf(p) < 99, below = parts.find(folds);
  const body = lines(parts.map((p) => `${p === below ? `<p class="rest">${esc(r('rest'))}</p>\n` : ''}${drawn(p, !folds(p))}`), '\n\n');

  // ---- the head

  const mode = big(say(`mode.${data.mode}`));
  const cover = lines([
    `<p class="kicker"><strong>${esc(mode)}</strong> <span>${esc(when(data.date, whole))}</span>${data.place ? ` <span>${esc(r(own.length ? 'on_own' : 'on_real'))}</span>` : ''}</p>`,
    `<h1>${text(data.project)}</h1>`,
    lead ? `<p class="lead">${text(lead)}</p>` : '',
    data.scenarios.some((s) => s.status !== 'untested') ? `<p class="by">${esc(r('by'))}</p>` : '',
  ]);

  const holes = {
    lang: esc(words.language), dir: direction, title: esc(r('title', { project: data.project, mode: say(`mode.${data.mode}`), date: when(data.date, whole) })),
    skip: esc(r('skip')), contents: esc(r('contents')), close: esc(r('close')), cover,
    start: parts[0].id, nav: lines(parts.map((p) => `<li><a href="#${p.id}">${esc(p.title)}</a></li>`)), body,
    pictures: lines([...pictures.values()].map((p) => `<symbol id="pic-${p.n}" viewBox="0 0 ${p.width} ${p.height}"><image width="${p.width}" height="${p.height}" href="${p.data}"/></symbol>`)),
  };
  const template = readFileSync(TEMPLATE, 'utf8').replace(/\r\n/g, '\n');
  holes.script = `'sha256-${createHash('sha256').update(/<script>([^]*?)<\/script>/.exec(template)[1]).digest('base64')}'`;
  return template.replace(/\{\{(\w+)\}\}/g, (hole, name) => holes[name] ?? hole);
}
