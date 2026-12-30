// Where else a mend reaches: what it may cost there, and where the same fault stands a second time. Most mends reach nowhere, and a general warning is worse than none: so it names the place, or it is not there.
import { isObject } from './base.mjs';
import { ordered, placesOf, stepsOf } from './order.mjs';

export const SAYS = ['touches', 'worse', 'so'];
const text = (v) => (typeof v === 'string' ? v.trim() : '');
const rows = (v) => (Array.isArray(v) ? v.filter(isObject) : []);
const names = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);

/** A word that stands on the screen, a file of the code, or another finding. */
export const POINTS = /"[^"]{2,}"|«[^»]{2,}»|“[^”]{2,}”|(?<!\p{L})'[^']{2,}'(?!\p{L})|[\w-]+\.(?:m?[jt]sx?|py|rb|php|go|java|kt|swift|dart|cs|ex|erb|vue|svelte|liquid|css|html|sql)(?![\w])|(?<!\w)U\d+(?!\w)/u;
/** "All roles" is nobody. */
const NOBODY = /^(?:כל|all|every(?:body|one)?)(?=\s|$)/i;

/** The places that this report knows by a name: its roles, its screens and the parts of its map. */
function known(data, map) {
  const parts = Object.entries(isObject(map?.parts) ? map.parts : {}).flatMap(([name, p]) => [name, text(p?.title)]);
  const said = [...rows(data.scenarios).map((s) => s.role), ...rows(data.coverage).flatMap((c) => [c.role, ...Object.keys(isObject(c.areas) ? c.areas : {})]), ...rows(data.round).flatMap((r) => [r.screen, r.role]), ...rows(data.findings).flatMap((f) => [f.who, f.area, ...text(f.where).split(',')])];
  return [...new Set([...parts, ...names(map?.roles), ...said].map((n) => text(n).toLowerCase()))].filter((n) => n.length > 2 && !NOBODY.test(n));
}

/** @param kept what the runs before remember: a mend whose place nobody has looked at since */
export function problemsOfRisk(data, map, kept = {}) {
  const out = [], here = known(data, map), findings = new Map(rows(data.findings).map((f) => [f.id, f])), steps = stepsOf(data), places = placesOf(data);
  for (const f of findings.values()) {
    const risk = f.risk, at = `${f.id}.risk`, vague = (place) => !POINTS.test(place) && !here.some((n) => place.toLowerCase().includes(n));
    if (f.stays !== undefined && !text(f.stays)) out.push(`${f.id}.stays: is not written. What has to stay as it is when this is mended, or nothing at all`);
    if (f.twins !== undefined && !(Array.isArray(f.twins) && f.twins.length && f.twins.every(text))) out.push(`${f.id}.twins: a list of the other places in which the same thing shows, or nothing at all`);
    else for (const place of names(f.twins).filter(vague)) out.push(`${f.id}.twins: "${place}" names no place that is known here. Which screen, part or file?`);
    if (risk !== undefined && !isObject(risk)) { out.push(`${at}: {"touches", "worse", "so"}, or nothing at all`); continue; }
    if (f.state === 'fixed') {
      const there = thereOf({ risk: text(risk?.touches) || kept[f.id]?.risk, twins: f.twins ?? kept[f.id]?.twins });
      if (there && !text(f.elsewhere)) out.push(`${f.id}.elsewhere: is not written. Try there too, and say what was seen: ${there}`);
      continue;
    }
    if (!risk) continue;
    for (const field of SAYS) if (!text(risk[field])) out.push(`${at}.${field}: is not written`);
    const place = text(risk.touches);
    if (place && vague(place)) out.push(`${at}.touches: names no place that is known here. Which role, screen, part or number, by its name in this report, in quotation marks as the screen has it, or by its file? Nothing can be named: take "risk" out`);
    for (const id of names(risk.against)) {
      const other = findings.get(id), pair = [f.id, id];
      if (!other || other.state === 'fixed' || id === f.id) { out.push(`${at}.against: ${id} is ${other ? 'mended, or the finding itself' : 'not among the findings'}`); continue; }
      if (!ordered(data) || places.get(f.id) === places.get(id)) continue;
      const why = pair.map((one, i) => text(steps[places.get(one) - 1]?.why).split(/[^\w]+/).includes(pair[1 - i]));
      if (!why.some(Boolean)) out.push(`next: ${f.id} and ${id} pull against each other, and neither step says why the one goes first. The "why" of one of them names the other finding`);
    }
  }
  return out;
}

/** The other places of a mend, as the memory keeps them, for whoever tries it again. */
export const thereOf = ({ risk, twins }) => [text(risk) ? `${text(risk)} (its mend may have spoiled it)` : '', ...names(twins).map((place) => `${place} (the same was there)`)].filter(Boolean).join('; ');

/** The risks of a step, by the findings that it settles. */
export const risksOf = (step, byId) => step.findings.map((id) => byId.get(id)?.risk).filter((r) => text(r?.touches));
