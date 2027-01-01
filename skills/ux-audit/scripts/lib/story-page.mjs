// The stories on the page: a row for each, its days as steps one after another, what was found on each day, what stayed open at its end and what came of it.
// Everything but `came` is written into the report by the tool, out of the account (story-run.mjs).

/** How a day stands, and the mark and the colour that say it beside the words. */
const DAY = { found: ['friction', 't-amber'], yes: ['pass', 't-green'], part: ['partial', 't-grey'], quiet: ['c-read', 't-grey'], no: ['untested', 't-grey'] };

/** `page` holds the page's own ways to say things. */
export function storiesPart(stories, { r, esc, text, mark, numbers }) {
  if (!stories?.length) return '';
  const step = (d) => {
    const found = numbers(d.findings ?? []), how = found ? 'found' : d.looked in DAY ? d.looked : 'no', [sign, tone] = DAY[how];
    return `<li class="${tone}">${mark(sign)}<div><b class="day">${esc(r('story.day', { n: d.day }))}</b>${(d.did ?? []).map((did) => `<p>${text(did)}</p>`).join('')}<small>${esc(r(`story.${how}`))}${found ? ` ${found}` : ''}</small></div></li>`;
  };
  return `<ul class="stories">${stories.map((s) => {
    const open = s.open ?? [];
    return `<li><h3>${text(s.record)} <small>${esc(r(`story.turn.${s.turn}`))}</small></h3>${s.says ? `<p class="lede">${text(s.says)}</p>` : ''}
<ol class="days">${(s.days ?? []).map(step).join('\n')}</ol>
<dl><div><dt>${esc(r('story.open'))}</dt>${open.length ? open.map((o) => `<dd>${text(o)}</dd>`).join('') : `<dd>${esc(r('story.nothing'))}</dd>`}</div><div><dt>${esc(r('story.came'))}</dt><dd>${text(s.came)}</dd></div></dl></li>`;
  }).join('\n')}</ul>`;
}
