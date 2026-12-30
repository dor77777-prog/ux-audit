// What goes against something that the project itself says is mended; what goes against nothing is a suggestion, and whoever decides is asked first.
import { isObject } from './base.mjs';
import { POINTS } from './risk.mjs';

const text = (v) => (typeof v === 'string' ? v.trim() : '');
/** A document: by its name with an ending, or in capitals as README and DECISIONS are. */
const DOCUMENT = /[\w-]+\.(?:md|mdx|txt|rst|pdf|docx?)(?!\w)|(?<![\w-])[A-Z][A-Z_]{3,}(?!\w)/;
/** What is broken by its nature, and needs no rule: an answer that is not so, and a thing with nothing behind it. */
const BROKEN = ['fault', 'hollow'];

/** Light, broken by no rule that anybody named, and not known to the project as a trouble already. What stops people or loses something is never a matter of taste. */
export const isSuggestion = (f) => isObject(f) && ['P2', 'P3'].includes(f.priority) && !BROKEN.includes(f.kind) && !['fixed', 'known'].includes(f.state) && !text(f.rule);

export function problemsOfRule(findings) {
  return findings.filter((f) => f.rule !== undefined && !POINTS.test(text(f.rule)) && !DOCUMENT.test(text(f.rule)))
    .map((f) => `${f.id}.rule: where does it stand? The document by its name, or the words of the product in quotation marks. Nobody says it: take "rule" out, and it goes out as a suggestion`);
}

/** Marks them for whoever mends by audit.json. Returns whether anything changed. */
export function markSuggestions(data) {
  const was = JSON.stringify(data.findings.map((f) => f.suggestion));
  for (const f of data.findings) if (isSuggestion(f)) f.suggestion = true; else delete f.suggestion;
  return was !== JSON.stringify(data.findings.map((f) => f.suggestion));
}

/** A step is asked first when everything that it settles is a suggestion. */
export const isAsked = (step, byId) => step.findings.length > 0 && step.findings.every((id) => byId.get(id)?.suggestion === true);

export function suggestionsInWords(data) {
  const ids = data.findings.filter(isSuggestion).map((f) => f.id);
  return ids.length ? [`suggestions, because no rule of the project is named: ${ids.join(', ')}. The page says that they are asked first. A document, a decision or the words of the product say otherwise: that goes into "rule"`] : [];
}
