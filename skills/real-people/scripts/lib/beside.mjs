// Real people on the page of the report. The page calls this once, and all the words are of this skill: where nobody real was there it gives one line, and nothing else.
import { isObject } from '../../../ux-audit/scripts/lib/base.mjs';
import { FEW, PARTS, STAGES } from './shop.mjs';
import { wordsFor } from './words.mjs';

const MARKS = ['seen', 'not_seen', 'not_tried'];
/** How a job ended, by the mark and the colour that the report has for it. */
const AS = { reached: 'pass', trouble: 'friction', gave_up: 'blocked' };
const big = (words) => words.charAt(0).toUpperCase() + words.slice(1);
const rows = (v) => (Array.isArray(v) ? v.filter(isObject) : []);

/** {said(finding), parts(hands), offer}. The hands are those of the page: esc, text, tag, named, table, cell, head. */
export function besideReal(data) {
  const { say, language } = wordsFor(data.language), w = (key, values) => say(`beside.${key}`, values);
  const told = isObject(data.real_people) ? data.real_people : {}, shop = isObject(told.shop) && isObject(told.shop.stages) ? told.shop : null, findings = rows(data.findings), were = Number.isInteger(told.people) && told.people > 0;
  const number = (n) => new Intl.NumberFormat([language, 'en']).format(n), of = (is) => findings.filter((f) => f.real_people?.is === is);
  const plain = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  const said = (f) => {
    const mark = were ? f.real_people : null;
    return MARKS.includes(mark?.is) ? ` · <span>${plain(`${w(mark.is, { n: mark.saw })}${mark.is === 'seen' && mark.tried > mark.saw ? w('out_of', { all: mark.tried }) : ''}`)}</span>` : '';
  };

  const section = (id, title, lede, body, esc) => ({ id, title, html: `<section id="${id}" aria-labelledby="${id}-title">\n<header><h2 id="${id}-title">${esc(title)}</h2><p class="lede">${esc(lede)}</p></header>\n${body.filter(Boolean).join('\n')}\n</section>` });

  function people({ esc, text, tag, named, table, cell, head }) {
    const sub = (key) => `<h3 class="sub">${esc(w(key))}</h3>`, list = (key, is) => (of(is).length ? `${sub(key)}\n${named(of(is).map((f) => f.id))}` : ''), news = rows(told.only_they), untried = of('not_tried').length;
    const one = (p) => w('one_of', { n: p.n }), alone = told.people === 1;
    const words = (all) => all.filter((p) => p.stopped || p.said).map((p) => `<p>${alone ? '' : `<b>${esc(one(p))}</b> `}${[p.stopped ? text(p.stopped) : '', p.said ? `${esc('"')}${text(p.said)}${esc('"')}` : ''].filter(Boolean).join('<br>')}</p>`).join('') || `<p>${esc(w('nothing_said'))}</p>`;
    return section('people', w('title'), w('lede', { n: told.people, project: data.project }), [
      list('they_too', 'seen'),
      news.length ? `${sub('only_they')}\n<ul>${news.map((x) => `<li><p class="more">${text(x.what)}${alone ? '' : ` <small>${esc(w('of_people', { n: x.saw, all: told.people }))}</small>`}</p></li>`).join('')}</ul>` : '',
      list('not_they', 'not_seen'),
      untried ? `<p class="lede">${esc(w('untried', { n: untried }))}</p>` : '',
      sub('each'),
      table('models people', ['job', 'how', 'where'].map((k) => esc(w(k))), rows(told.jobs).map((j) => [
        head(`${text(j.say)} <small>${text(j.who)}</small>`),
        cell(w('how'), `<span>${rows(j.people).map((p) => tag(AS[p.ended] ?? 'untested', `${alone ? '' : `${one(p)}: `}${w(AS[p.ended] ? p.ended : 'unmarked')}`)).join(' ')}</span>`),
        cell(w('where'), `<div>${words(rows(j.people))}</div>`),
      ].join('\n'))),
    ], esc);
  }

  function numbers({ esc, text, table, cell, head }) {
    const { stages, simulated } = shop, there = STAGES.filter((s) => Number.isInteger(stages[s])), count = (n) => `<span class="whole">${esc(number(n))}</span>`, away = PARTS.filter((p) => (shop.no_split ?? []).includes(p));
    return section('shop', w('shop'), [w(simulated ? 'shop_lede' : 'shop_alone', { n: number(stages.came), period: shop.period ? `, ${shop.period}` : '' }), stages.came < FEW ? w('few') : ''].filter(Boolean).join(' '), [
      table('models shop', ['stage', 'real', ...(simulated ? ['simulated'] : [])].map((k) => esc(w(k))), there.map((s) => [head(esc(w(s))), cell(w('real'), count(stages[s])), ...(simulated ? [cell(w('simulated'), `<span class="whole">${esc(w('of', { n: simulated[s], all: simulated.of }))}</span>`)] : [])].join('\n'))),
      ...rows(shop.splits).map((split) => `<h3 class="sub">${esc(w(`by_${split.by}`))}</h3>\n${table('models shop', [split.by, ...there].map((k) => esc(big(w(k)))), rows(split.rows).map((r) => [head(`<bdi>${text(r.name)}</bdi>${r.came < FEW ? ` <small>${esc(w('too_few'))}</small>` : ''}`), ...there.map((s) => cell(w(s), count(r[s])))].join('\n')))}`),
      away.length ? `<p class="lede">${esc(w('no_split', { parts: away.map((p) => w(p)).join(', ') }))}</p>` : '',
    ], esc);
  }

  return {
    said,
    parts: (hands) => [...(were ? [people(hands)] : []), ...(shop ? [numbers(hands)] : [])],
    offer: !were && findings.some((f) => f.state !== 'fixed') ? `<p class="lede">${plain(w('offer'))}</p>` : '',
  };
}
