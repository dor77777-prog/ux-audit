// The circles on the page: one line in the whole picture, and a part of its own with a row for each circle, the papers, and what was left.
import { circleWith } from './circles-after.mjs';
import { rowsOf } from './circles.mjs';
import { NOT_DONE, UNREACHABLE, carried } from './circles-check.mjs';
import { hasPapers, mapPapers } from './paperwork.mjs';
import { isObject } from './base.mjs';

const TONE_OF = { whole: 'pass', held: 'partial', stopped: 'blocked', not: 'untested' };

/**
 * Nothing where the run has no circles.json and the map has no papers. Only a full check is held against the whole product: a smaller one shows the papers that somebody opened, and counts nothing that it was not sent to.
 * `page` holds the page's own ways to say things.
 * Returns {line, body, n}: the line for the whole picture, the part, and how many circles.
 */
export function circlesPart(data, map, rounds, page) {
  if (!rounds || (!rounds.table && !hasPapers(map))) return null;
  const isFull = data.mode === 'full', opened = new Set(rowsOf(data.circles).flatMap((c) => rowsOf(c.papers)).filter((x) => x.looked !== undefined).map((x) => x.paper));
  if (!isFull && !rounds.table && !opened.size) return null;
  const { r, esc, text, mark, tag, numbers, called, tableOf, cell, head } = page;
  const vary = isObject(rounds.table?.vary) ? rounds.table.vary : {}, circles = rowsOf(rounds.table?.circles);
  const rows = rowsOf(data.circles), not = isObject(data.not_done) ? data.not_done : {}, all = carried(data, map), papers = mapPapers(map).filter((p) => isFull || opened.has(p.id));
  const differ = Object.keys(vary).filter((k) => new Set(circles.map((c) => c.with?.[k])).size > 1);
  /* the first thing in which it differs is its name, and each other one stands on a line under it */
  const namesOf = (c, i) => { const [one, ...others] = nameOf(c, i).split(' · '); return `<strong>${text(one)}</strong>${others.map((o) => `<small>${text(o)}</small>`).join('')}`; };
  const nameOf = (c, i) => circleWith({ vary }, { with: Object.fromEntries(differ.map((k) => [k, c.with?.[k]])) }) || r('circles.one', { n: i + 1 });
  const paperSays = (id) => mapPapers(map).find((p) => p.id === id)?.says ?? id;
  const none = '<span class="none">–</span>';
  /** What came of a paper that somebody opened: nothing, findings; or nobody opened it. */
  const openedTag = (looked) => (looked === undefined ? tag('untested', r('circles.not_opened')) : looked === 'ok' || !looked.length ? tag('pass', r('circles.as_typed')) : `${tag('friction', r('circles.with_findings'))} ${numbers([looked].flat())}`);

  const line = (inside) => `<p><small>${inside}</small></p>`;
  const row = (c, i) => {
    const played = rows.find((x) => x.id === c.id), how = played ? played.ended : 'not';
    const stations = rowsOf(played?.stations).map((s) => line(`${called(String(s.who))}: ${text(s.did)}`)).join('');
    const far = `<div>${tag(TONE_OF[how] ?? 'untested', r(`circles.ended.${how}`))}${stations}${played?.stopped ? line(text(played.stopped)) : ''}${!played && not[c.id] ? line(esc(r(`circles.reason.${not[c.id]}`))) : ''}</div>`;
    // what stands already beside "not as expected" is not named again
    const more = played ? (played.findings ?? []).filter((id) => ![played.as_expected].flat().includes(id)) : [];
    const late = c.late ? line(esc(r('circles.late'))) : '';
    // the words as they were written, closed under one press: a path or a word in another script keeps its own direction
    const expected = c.expected?.trim() ? `<details class="expected"><summary>${esc(r('circles.expected'))}${mark('more')}</summary><p class="long" dir="auto">${text(c.expected)}</p></details>` : '';
    const under = expected + late;
    const came = played ? `<div>${played.as_expected === 'ok' ? tag('pass', r('circles.as_expected')) : `${tag('friction', r('circles.otherwise'))} ${numbers([played.as_expected ?? []].flat())}`}${played.after ? line(`${esc(r('circles.after'))}: ${text(played.after)}`) : ''}${more.length ? line(numbers(more)) : ''}${under}</div>` : under ? `<div>${under}</div>` : none;
    const carriedBy = rowsOf(data.scenarios).filter((s) => s.circle === c.id).flatMap((s) => Object.keys(isObject(s.papers) ? s.papers : {}));
    const mine = [...new Set([...rowsOf(played?.papers).map((p) => p.paper), ...carriedBy])];
    const its = mine.length ? `<div>${mine.map((id) => `<p>${openedTag(rowsOf(played?.papers).find((p) => p.paper === id && p.looked !== undefined)?.looked)} ${text(paperSays(id))}</p>`).join('')}</div>` : none;
    return [head(`<span class="differs">${namesOf(c, i)}</span>`), cell(r('circles.far'), far), cell(r('circles.came'), came, ' class="stacked"'), cell(r('circles.papers'), its, ' class="stacked"')].join('\n');
  };

  const paperRow = (p) => {
    const looks = rows.flatMap((c) => rowsOf(c.papers)).filter((x) => x.paper === p.id && x.looked !== undefined);
    const found = [...new Set(looks.flatMap((x) => (Array.isArray(x.looked) ? x.looked : [])))];
    return [
      head(text(p.says)), cell(r('circles.made'), `<span>${text(p.part)} <small>${p.is.map((w) => esc(r(`circles.is.${w}`))).join(' · ')}</small></span>`),
      cell(r('circles.opened'), `<span>${looks.length ? tag('pass', r('circles.yes')) : tag('untested', r('circles.no'))}</span>`),
      cell(r('circles.found'), found.length ? `<span>${numbers(found)}</span>` : none),
    ].join('\n');
  };

  const left = NOT_DONE.map((why) => {
    const here = Object.entries(not).filter(([, v]) => v === why).map(([id]) => id), byPart = new Map();
    for (const x of all) if (!x.done && here.includes(x.id)) byPart.set(x.part, [...(byPart.get(x.part) ?? []), x.says]);
    const items = [
      ...here.flatMap((id) => { const at = circles.findIndex((c) => c.id === id); return at >= 0 ? [text(nameOf(circles[at], at))] : []; }),
      ...[...byPart].map(([part, says]) => `${text(part)}: ${says.map((v) => text(v)).join(' · ')}`),
    ];
    return items.length ? `<div class="missed"><h4>${esc(r(`circles.reason.${why}`))} <small>${here.length}</small></h4><ul>${items.map((x) => `<li>${x}</li>`).join('')}</ul></div>` : '';
  }).filter(Boolean);

  const beyond = all.filter((x) => !x.done && UNREACHABLE.includes(not[x.id])).length, done = all.filter((x) => x.done).length, within = all.length - beyond;
  const said = !isFull ? '' : [within ? r('circles.line', { n: done, all: within }) : '', beyond ? r('circles.beyond', { n: beyond }) : ''].filter(Boolean).join(' ');
  return {
    line: said ? `<p class="reach"><a href="#circles">${esc(said)}</a></p>` : '',
    n: circles.length,
    body: [
      said ? `<p class="reach">${esc(said)}</p>` : '',
      circles.length ? tableOf('rounds', ['circle', 'far', 'came', 'papers'].map((k) => esc(r(`circles.${k}`))), circles.map(row)) : '',
      papers.length ? `<h3 class="sub">${esc(r('circles.title'))}</h3>\n${tableOf('sheets', ['paper', 'made', 'opened', 'found'].map((k) => esc(r(`circles.${k}`))), papers.map(paperRow))}` : '',
      left.length ? `<h3 class="sub">${esc(r('circles.undone'))}</h3>\n${left.join('\n')}` : '',
    ].filter(Boolean).join('\n'),
  };
}
