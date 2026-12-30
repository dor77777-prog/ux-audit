// The report: one audit as one page that asks nothing of a network and is whole without a script.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { outstanding } from './compare.mjs';
import { flowsOf } from './flows.mjs';
import { AGAIN, panelsOf } from './group.mjs';
import { numberOf } from './ledger.mjs';
import { ACTS, CAME, PRIORITIES, PROOFS, STATUSES, COVERED, EFFORTS, VALUES, coverageOf } from './rules.mjs';
import { doneIn, useOf } from './use.mjs';
import { wayOf, wordsOf } from './words.mjs';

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
const unparted = (escaped) => escaped.replace(/(?<![\w&#-])[A-Za-z][A-Za-z0-9]*(?:-[A-Za-z0-9]+)+(?![\w-])/g, (name) => (name.length > 20 ? name : `<span class="whole">${name}</span>`));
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
 * @param map     the parts of the product, or null where no map was made
 */
export function makePage(data, { picture, runs = { runs: [], findings: [], scenarios: [], stands_out: [] }, voices = new Map(), map = null }) {
  const words = wordsOf(data.language), { direction } = words;
  const say = (key, values) => words.say(key, values), r = (key, values) => say(`report.${key}`, values);
  const findings = [...data.findings].sort((a, b) => (a.state === 'fixed') - (b.state === 'fixed') || a.priority.localeCompare(b.priority) || numberOf(a.id) - numberOf(b.id));
  const byId = new Map(findings.map((f) => [f.id, f])), tasks = new Set(data.scenarios.map((s) => s.id));
  const live = findings.filter((f) => f.state !== 'fixed');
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
      if (tasks.has(part)) return `<a href="#try-${part}"><bdi>${part}</bdi></a>`;
      return direction === 'rtl' && own === 'rtl' && !/^[A-Z]/.test(part) ? `<bdi dir="ltr">${unparted(esc(part))}</bdi>` : unparted(esc(part));
    }).join('');
    return own === direction ? inside : `<bdi dir="${own}">${inside}</bdi>`;
  }
  const link = (id) => `<a href="#${id}"><bdi>${id}</bdi></a>`;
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
  for (const [row, what] of [...data.scenarios.map((s) => [s, `${s.role}: ${s.goal}`]), ...findings.map((f) => [f, `${f.who}: ${f.title}`])]) {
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

  const parts = [];
  function part(id, body, lede = '') {
    if (!body) return;
    const title = r(`part.${id}`);
    parts.push({ id, title, html: `<section id="${id}" aria-labelledby="${id}-title">\n<header><h2 id="${id}-title">${esc(title)}</h2>${lede ? `<p class="lede">${esc(lede)}</p>` : ''}</header>\n${body}\n</section>` });
  }

  /** How many of each kind, as one bar and as numbers with words. */
  function strip(title, rows) {
    const some = rows.filter((x) => x.n);
    return `<figure class="strip"><figcaption>${esc(title)}</figcaption>
<div class="bar" aria-hidden="true">${some.map((x) => `<i class="b-${x.name} ${tone(x.name)}" style="flex-grow:${x.n}"></i>`).join('')}</div>
<ul>${lines(some.map((x) => `<li class="${tone(x.name)}">${mark(x.name)}<b>${x.n}</b> <span>${esc(x.said)}</span></li>`))}</ul></figure>`;
  }

  // in short
  const [first, ...others] = String(data.summary).split(/\n+/).filter((l) => l.trim());
  const before = runs.runs.slice(0, -1).pop(), now = runs.runs[runs.runs.length - 1];
  const since = before && ['back', 'new', 'part', 'open', 'known', 'fixed', 'unseen'].map((state) => [state, state === 'unseen' ? runs.findings.filter((f) => f.cells[now.run] === 'unseen' && f.cells[before.run] !== 'fixed').map((f) => f.id) : findings.filter((f) => stateOf(f) === state).map((f) => f.id)]).filter(([, ids]) => ids.length);
  part('short', lines([
    `<p class="lead">${text(first)}</p>`,
    ...others.map((l) => `<p class="more">${text(l)}</p>`),
    `<div class="counts">${strip(r('tasks', { n: data.scenarios.length }), STATUSES.map((s) => ({ name: s, n: data.scenarios.filter((x) => x.status === s).length, said: say(`status_of.${s}`) })))}
${live.length ? strip(r('open', { n: live.length }), PRIORITIES.map((p) => ({ name: p, n: live.filter((f) => f.priority === p).length, said: say(`priority.${p}`) }))) : `<p class="strip">${esc(r('none_open'))}</p>`}</div>`,
    reach ? `<p class="reach"><a href="#covered">${esc(reach)}</a></p>` : '',
    since?.length ? `<div class="since"><h3>${esc(r('since'))} <small>${esc(r('before', { mode: say(`mode.${before.mode}`), date: when(before.date, whole) }))}</small></h3>
<dl>${lines(since.map(([state, ids]) => `<div class="${tone(state)}"><dt>${esc(big(say(`state.${state}`)))}</dt><dd>${CHANGED.includes(state) && (state !== 'new' || ids.length <= FEW) ? named(ids) : ids.map((id) => (byId.has(id) ? numbers([id]) : `<bdi>${esc(id)}</bdi>`)).join(' ')}</dd></div>`))}</dl></div>` : '',
  ]));

  // conclusions
  part('conclusions', data.conclusions.length ? `<ol class="pairs">${lines(data.conclusions.map((c) => {
    const proofs = c.findings.map((id) => byId.get(id)?.proof).filter(Boolean);
    return `<li><h3>${text(c.title)}</h3><div><p>${text(c.says)}</p>
${c.findings.length ? `<div class="leans"><p>${esc(r('stands_on'))}: ${stands(...proofs)}</p>${named(c.findings)}</div>` : `<p>${stands('judgement')}</p>`}</div></li>`;
  }))}</ol>` : '', r('about.conclusions'));

  // what to do
  const proposals = data.proposals.map((p) => ({ ...p, work: EFFORTS.indexOf(p.effort) + 1 })).sort((a, b) => b.value / b.work - a.value / a.work || b.value - a.value || a.work - b.work);
  const next = [['now', 'now'], ['decide', 'to_decide'], ['later', 'later']].filter(([k]) => data.next[k].length);
  part('plan', lines([
    next.length ? `<div class="next n-${next.length}">${lines(next.map(([k, title]) => `<div class="${k}"><h3>${esc(r(title))}</h3><${k === 'now' ? 'ol' : 'ul'}>${lines(data.next[k].map((l) => `<li>${text(l)}</li>`))}</${k === 'now' ? 'ol' : 'ul'}></div>`))}</div>` : '',
    proposals.length ? `<h3 class="sub">${esc(r('proposals'))} ${stands('judgement')}</h3>
<table class="map"><caption>${esc(r('map'))}</caption>
<thead><tr><td></td>${EFFORTS.map((e) => `<th scope="col">${esc(say(`effort.${e}`))}</th>`).join('')}</tr></thead>
<tbody>${lines(VALUES.map((v) => `<tr><th scope="row">${esc(say(`value.${v}`))}</th>${EFFORTS.map((e, i) => `<td class="z-${Math.max(0, v - i)}">${lines(proposals.map((p, n) => (p.value === v && p.effort === e ? `<a href="#proposal-${n + 1}"><b>${n + 1}</b><span>${text(p.title)}</span></a>` : '')))}</td>`).join('')}</tr>`))}</tbody></table>
<ol class="proposals">${lines(proposals.map((p, n) => `<li id="proposal-${n + 1}"><b class="n" aria-hidden="true">${n + 1}</b><div><p class="title"><strong>${text(p.title)}</strong></p>
<p>${text(p.gives)}</p>
<dl>${fact('how', p.how)}
${fact('first_step', p.first_step)}</dl>
<p class="about">${esc(say(`value.${p.value}`))} · ${esc(say(`effort.${p.effort}`))}${p.findings.length ? ` · ${esc(r('stands_on'))} ${numbers(p.findings)}` : ''}</p></div></li>`))}</ol>` : '',
    data.real?.length ? `<h3 class="sub">${esc(r('real'))}</h3>
<p class="lede">${esc(r('real_says'))}</p>
<ol class="real">${lines(data.real.map((x) => `<li><p class="title"><strong>${text(x.try)}</strong></p>
<p><span>${esc(r('watch'))}</span> ${text(x.watch)}</p>
<p class="about">${esc(r('settles'))} ${numbers(x.findings)}</p></li>`))}</ol>` : '',
  ]), r('about.plan'));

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

  /** Somebody by the name that opens their description ("Zina, 68, …"). */
  const called = (id) => { const s = data.scenarios.find((x) => x.id.toUpperCase() === id.toUpperCase()); return s ? `<a href="#try-${s.id}">${text(s.persona.split(/[,;(]/)[0])}</a>` : ''; };
  // findings
  const choice = (name, title, rows) => `<label><span>${esc(title)}</span><select name="${name}"><option value="">${esc(r('all'))}</option>${rows.map(([v, said]) => `<option value="${esc(v)}">${esc(big(said))}</option>`).join('')}</select></label>`;
  const kinds = (field) => [...new Set(findings.map((f) => f[field]))];
  /** Whoever met it in a job of their own, out of what each of them wrote: one name for each person, whatever the sentences say. */
  const metBy = (f) => {
    const ids = [...new Set((f.from ?? []).map((noted) => String(noted).split(':')[0].toUpperCase()))].filter((id) => called(id));
    const people = new Map(ids.map((id) => [data.scenarios.find((s) => s.id.toUpperCase() === id).persona, id]).reverse());
    return people.size ? `<div><dt>${esc(r('met'))}</dt><dd>${people.size}: ${[...people.values()].reverse().map(called).join(', ')}</dd></div>` : '';
  };
  const detail = (f) => `<details id="${f.id}" class="${tone(f.priority)}" data-weight="${f.priority}" data-who="${esc(f.who)}" data-kind="${f.kind}"${f.area ? ` data-area="${esc(f.area)}"` : ''}${f.priority === 'P0' && f.state !== 'fixed' ? ' open' : ''}>
<summary><span class="weight">${mark(f.priority)}${esc(big(say(`priority.${f.priority}`)))}</span>
<span class="name"><strong>${text(f.title)}</strong>
<small><bdi>${f.id}</bdi> · ${text(f.who)} · ${esc(say(`kind.${f.kind}`))}</small></span>
<span class="state ${tone(stateOf(f))}">${esc(big(say(`state.${stateOf(f)}`)))}</span>${mark('more')}</summary>
<div class="body"><div class="told">
<dl class="main">${lines(['happened', 'impact', 'fix', 'check'].map((k) => fact(k, f[k], ` class="${k}"`)))}</dl>
<dl class="side">${lines([metBy(f), ...['mended', 'where', 'repeated', 'cost', 'known_ref', 'no_picture', 'cause'].map((k) => fact(k, f[k]))])}</dl>
<p>${stands(f.proof)}</p></div>
${f.evidence?.length ? `<div class="pictures">${lines(f.evidence.map((e) => shot(e, 300, 420, f.look?.[e])))}</div>` : ''}</div></details>`;
  part('found', findings.length ? `${findings.length > 3 ? `<form class="filter" hidden data-shown="${esc(r('shown', { n: '{n}', all: findings.length }))}" data-none="${esc(r('nothing_shown'))}" data-open="${esc(r('open_all'))}" data-close="${esc(r('close_all'))}">
${choice('weight', r('weight'), PRIORITIES.filter((p) => kinds('priority').includes(p)).map((p) => [p, say(`priority.${p}`)]))}
${choice('who', r('who'), kinds('who').map((w) => [w, w]))}
${kinds('area').filter(Boolean).length > 1 ? `${choice('area', r('area'), kinds('area').filter(Boolean).map((a) => [a, a]))}
` : ''}${choice('kind', r('kind'), kinds('kind').map((k) => [k, say(`kind.${k}`)]))}
<button type="button">${esc(r('open_all'))}</button><output></output></form>` : ''}
<div class="rows">${lines(findings.map(detail))}</div>` : `<p>${esc(r('none_found'))}</p>`, findings.length ? r('about.found') : '');

  // tables: on a phone every row is a block, and its cells carry the name of their column
  const cell = (label, inside, more = '') => `<td role="cell" data-label="${esc(label)}"${more}>${inside}</td>`;
  const table = (name, heads, rows) => `<table class="${name}" role="table"><thead role="rowgroup"><tr role="row">${heads.map((h) => `<th role="columnheader" scope="col">${h}</th>`).join('')}</tr></thead><tbody role="rowgroup">${lines(rows.map((row) => `<tr role="row">${row}</tr>`))}</tbody></table>`;
  const head = (inside) => `<th role="rowheader" scope="row">${inside}</th>`;

  /** What a job took: its moves, and how many of them were wrong turns. */
  const most = Math.max(1, ...data.scenarios.map((s) => s.moves ?? 0));
  const taken = (s) => `${say('moves', { n: s.moves })}${s.wrong === null ? '' : `, ${s.wrong ? r('wrong', { n: s.wrong }) : r('no_wrong')}`}`;
  const effort = (s) => {
    if (s.status === 'untested') return '';
    if (!Number.isInteger(s.moves)) return `<span class="moves">${esc(r('not_counted'))}</span>`;
    const wrong = s.wrong ?? 0;
    return `<span class="moves"><span class="bar" aria-hidden="true"><i class="right" style="flex-grow:${s.moves - wrong}"></i><i class="wrong" style="flex-grow:${wrong}"></i><i class="rest" style="flex-grow:${most - s.moves}"></i></span>
<span>${esc(taken(s))}${s.minutes ? ` · <span class="day">${esc(r('minutes', { n: s.minutes }))}</span>` : ''}</span></span>`;
  };

  // the group: the same job by people who are not alike, where they agree and where they part, and what each of them said
  const g = (key, values) => r(`group.${key}`, values), voice = (s) => voices.get(s.id.toUpperCase()), nothing = '<span class="none">–</span>';
  const changes = (v) => (v?.change ? `<small>${esc(g('would_change'))}: ${text(v.change)}</small>` : '');
  const quote = (v) => (v?.tell ? `<q>${text(v.tell)}</q>` : ''), ease = (v) => (v?.ease ? `<span class="day">${esc(g('ease_of', { n: v.ease }))}</span>` : nothing);
  const seat = (s) => lines([
    head(`<a href="#try-${s.id}">${text(s.persona)}</a>`), cell(g('ended'), tag(s.status, say(`status_of.${s.status}`))),
    cell(g('effort'), Number.isInteger(s.moves) ? `<span>${esc(taken(s))}</span>` : nothing), cell(g('ease'), ease(voice(s))), cell(g('said'), quote(voice(s)) || changes(voice(s)) ? `<div>${quote(voice(s))}${changes(voice(s))}</div>` : nothing),
  ]);
  const panels = panelsOf(data.scenarios).filter((p) => p.seats.length > 1), heard = data.scenarios.filter(voice), sides = ['agree', 'split'].filter((k) => data.group?.[k]?.length);
  const seated = new Set(panels.flatMap((p) => p.seats)), alone = heard.filter((s) => !seated.has(s) && (voice(s).tell || voice(s).change));
  const AGAIN_TONE = { yes: 'pass', forced: 'friction', no: 'blocked' };
  const CAME_TONE = { caught: 'pass', mended: 'friction', stopped: 'partial', through: 'blocked', unused: 'untested' }, given = data.scenarios.filter((s) => s.brought);
  part('group', heard.length || panels.length || given.length ? lines([
    sides.length ? `<div class="next n-${sides.length}">${lines(sides.map((k) => `<div><h3>${esc(g(k))}</h3><ul>${lines(data.group[k].map((x) => `<li>${text(x.says)} <small>${x.who.map(called).filter(Boolean).join(', ')}</small></li>`))}</ul></div>`))}</div>` : '',
    ...panels.map((p) => `<h3 class="sub">${text(p.seats[0].goal)}</h3>
${table('seats', ['person', 'ended', 'effort', 'ease', 'said'].map((k) => esc(g(k))), p.seats.map(seat))}`),
    heard.length ? `<div class="again">${strip(g('again'), AGAIN.map((a) => ({ name: AGAIN_TONE[a], n: heard.filter((s) => voice(s).again === a).length, said: g(`again_of.${a}`) })))}</div>` : '',
    given.length ? `<div class="again">${strip(r('brought_strip', { n: given.length }), CAME.map((came) => ({ name: CAME_TONE[came], n: given.filter((s) => s.brought.came === came).length, said: say(`came.${came}`) })))}</div>` : '',
    alone.length ? `<h3 class="sub">${esc(g('others'))}</h3>
<ul class="said">${lines(alone.map((s) => `<li>${quote(voice(s))}
<small><a href="#try-${s.id}">${text(s.persona)}</a>${voice(s).ease ? ` · ${esc(g('ease'))}: ${ease(voice(s))}` : ''}</small>${changes(voice(s))}</li>`))}</ul>` : '',
  ]) : '', r('about.group'));

  // decisions
  part('decide', data.decisions.length ? `<ol class="pairs">${lines(data.decisions.map((d) => `<li><h3>${text(d.question)}</h3><div><p class="recommend"><span>${esc(r('recommend'))}</span> ${text(d.recommend)}</p>
<dl>${fact('why', d.why)}
${fact('otherwise', d.otherwise)}</dl><p>${stands('judgement')}</p></div></li>`))}</ol>` : '', r('about.decide'));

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
  ]))) : '', r('about.hands'));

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
  part('covered', !covered.parts.length || !covered.roles.length ? '' : !map ? `${noWay}${legend}
${table('covered', [esc(r('role')), ...covered.parts.map((p) => text(p.title))], covered.roles.map((c) => lines([head(text(c.role)), ...covered.parts.map((p) => cell(p.title, how(c.areas[p.title]), look(c.areas[p.title])))])))}` : lines([
    `<p class="lead">${esc(reach)}</p>`,
    missed.length ? `<div class="missed"><h3>${esc(r('missed'))}</h3><ul>${lines(reasons.map((said) => `<li>${missed.filter((p) => why(p) === said).map((p) => text(p.title)).join(' · ')}${said ? `<small>${text(said)}</small>` : ''}</li>`))}</ul></div>` : '',
    noWay,
    undone(r('sent_lost'), use.lost), undone(r('undone'), use.nobody), undone(r('only_round'), use.round),
    legend,
    table(`covered parts${covered.roles.length > 5 ? ' tight' : ''}`, [esc(r('area')), ...covered.roles.map((c) => `<span>${text(c.role)}</span>`), esc(r('found_here'))], covered.parts.map((p) => lines([
      head(`${text(p.title)}${deedsIn(p)}${p.for ? ` <small>${text(p.for)}</small>` : ''}`),
      ...covered.roles.map((c) => cell(c.role, how(c.areas[p.title]), `${look(c.areas[p.title])} title="${esc(`${c.role}: ${say(`covered.${c.areas[p.title]}`)}`)}"`)),
      cell(r('found_here'), inPart(p) ? `<span>${inPart(p)}</span>` : '<span class="none">–</span>', ' class="here"'),
    ]))),
  ]));

  // who tried what
  const tried = (s) => `<details id="try-${s.id}" class="${tone(s.status)}"><summary><span class="weight">${mark(s.status)}${esc(big(say(`status_of.${s.status}`)))}</span>
<span class="name"><strong>${text(s.goal)}</strong>
<small><bdi>${s.id}</bdi> · ${text(s.role)}</small></span>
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
  part('tried', lines([`<div class="rows">${lines(data.scenarios.map(tried))}</div>`, acts.length ? `<h3 class="sub">${esc(r('round'))}</h3>${gone.length ? `<p class="lede">${esc(r('round_screens'))}: ${gone.map(text).join(', ')}.</p>` : ''}<ul class="acts">${lines(acts)}</ul>` : '']), r('about.tried'));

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
  part('keep', data.keep.length ? `<ul class="keep">${lines(data.keep.map((k) => `<li><p>${text(k.says ?? k)}</p>${k.proof ? stands(k.proof) : ''}</li>`))}</ul>` : '', r('about.keep'));
  const limits = [...data.boundaries, ...['panel_not', 'cast_not'].filter((k) => data[k]).map((k) => r(k, { why: data[k] }))];
  part('method', lines([
    `<div class="columns">${limits.length ? `<div><h3>${esc(r('not_checked'))}</h3><ul>${lines(limits.map((l) => `<li>${text(l)}</li>`))}</ul></div>` : ''}
${data.left_out?.length ? `<div><h3>${esc(r('left_out', { n: data.left_out.flatMap((l) => l.claims).length }))}</h3><ul>${lines(data.left_out.map((l) => `<li>${text(l.why)}${l.claims.length > 1 ? ` <bdi>(${l.claims.length})</bdi>` : ''}</li>`))}</ul></div>` : ''}
${data.lessons.length ? `<div><h3>${esc(r('lessons'))}</h3><ul>${lines(data.lessons.map((l) => `<li>${text(l)}</li>`))}</ul></div>` : ''}
<div><h3>${esc(r('grounds'))}</h3><dl class="grounds">${lines(PROOFS.map((p) => `<div><dt>${stands(p)}</dt><dd>${esc(say(`proof_says.${p}`))}</dd></div>`))}</dl></div></div>`,
    `<h3 class="sub">${esc(r('checkers'))}</h3>`,
    table('models', ['who', 'did', 'model'].map((k) => esc(k === 'who' ? r('checkers').split(',')[0] : r(k))), data.models.map((m) => lines([head(text(m.who)), cell(r('did'), text(m.did)), cell(r('model'), text(m.model))]))),
    `<p class="simulated">${esc(r('simulated'))}</p>`,
  ]));
  part('pictures', pictures.size ? `<div class="gallery">${lines([...pictures.values()].map((p) => `<figure id="view-${p.n}"><svg role="img" aria-label="${esc(p.what)}" width="${p.width}" height="${p.height}" viewBox="0 0 ${p.width} ${p.height}"><use href="#pic-${p.n}"/>${p.looks.map(ring).join('')}</svg>
<figcaption>${text(p.what)} <span>${[...new Set(p.used)].map((id) => text(id)).join(' ')}</span></figcaption></figure>`))}</div>` : '');

  // ---- the head

  const mode = big(say(`mode.${data.mode}`)), passed = main?.passages.map(worst) ?? [];
  const cover = lines([
    `<p class="kicker"><strong>${esc(mode)}</strong> <span>${esc(when(data.date, whole))}</span></p>`,
    `<h1>${text(data.project)}</h1>`,
    main ? `<figure class="way"><ol class="n-${Math.min(main.stations.length, 9)}">${lines(main.stations.map((s, i) => `<li class="${passed[i] ?? 'last'} ${tone(passed[i])}"><span class="${tone(s.status)}">${mark(s.status)}</span>${text(s.role)}</li>`))}</ol>
<figcaption><a href="#flow">${esc(arrived(main).said)}</a></figcaption></figure>` : '',
    `<dl class="facts">${lines([fact('facts.area', data.area), fact('facts.scope', data.scope), fact('facts.environment', data.environment), fact('facts.build', data.build)])}</dl>`,
  ]);

  const holes = {
    lang: esc(words.language), dir: direction, title: esc(r('title', { project: data.project, mode: say(`mode.${data.mode}`), date: when(data.date, whole) })),
    skip: esc(r('skip')), contents: esc(r('contents')), close: esc(r('close')), cover,
    nav: lines(parts.map((p) => `<li><a href="#${p.id}">${esc(p.title)}</a></li>`)), body: lines(parts.map((p) => p.html), '\n\n'),
    pictures: lines([...pictures.values()].map((p) => `<symbol id="pic-${p.n}" viewBox="0 0 ${p.width} ${p.height}"><image width="${p.width}" height="${p.height}" href="${p.data}"/></symbol>`)),
  };
  const template = readFileSync(TEMPLATE, 'utf8').replace(/\r\n/g, '\n');
  holes.script = `'sha256-${createHash('sha256').update(/<script>([^]*?)<\/script>/.exec(template)[1]).digest('base64')}'`;
  return template.replace(/\{\{(\w+)\}\}/g, (hole, name) => holes[name] ?? hole);
}
