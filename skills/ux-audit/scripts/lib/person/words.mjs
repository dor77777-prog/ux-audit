// Finding words among those that are seen. Each letter came with its box, or null where the eye does not see it.

/** A letter as the eye takes it: a geresh and an apostrophe are one, so are the dashes; a mark of direction or a vowel point is nothing. */
const plain = (ch) => {
  if (/[\u00ad\u200b-\u200f\u202a-\u202e\u2066-\u2069\u0591-\u05bd\u064b-\u065f]/.test(ch)) return '';
  if (/\s/.test(ch)) return ' ';
  if ('׳’‘`´'.includes(ch)) return "'";
  if ('״”“„'.includes(ch)) return '"';
  if ('־–—‐‑'.includes(ch)) return '-';
  if (ch === '…') return '...';
  return ch.toLowerCase();
};

function normalise(text) {
  let out = '';
  const from = [];
  for (let i = 0; i < text.length; i += 1) {
    for (const ch of plain(text[i])) {
      if (ch === ' ' && (out === '' || out.endsWith(' '))) continue;
      out += ch;
      from.push(i);
    }
  }
  return { out: out.trimEnd(), from };
}

const WORD = /[\p{L}\p{N}]/u;

/** The middle of the words, on their first line, in every place where all of them are seen. */
export function findWords(groups, words) {
  const wanted = normalise(words).out;
  const found = [];
  if (!wanted) return found;
  for (const group of groups) {
    const { out, from } = normalise(group.text);
    for (let at = out.indexOf(wanted); at !== -1; at = out.indexOf(wanted, at + 1)) {
      const end = at + wanted.length;
      /* a whole word: "save" is not found inside "saved" */
      if ((WORD.test(wanted[0]) && WORD.test(out[at - 1] ?? '')) || (WORD.test(wanted.at(-1)) && WORD.test(out[end] ?? ''))) continue;
      const boxes = from.slice(at, end).filter((_, i) => wanted[i] !== ' ').map((i) => group.boxes[i]);
      if (boxes.length === 0 || boxes.some((b) => !b)) continue;
      const [, top, , height] = boxes[0];
      const first = boxes.filter((b) => Math.abs(b[1] - top) < height / 2);
      const x = (Math.min(...first.map((b) => b[0])) + Math.max(...first.map((b) => b[0] + b[2]))) / 2;
      const y = top + height / 2;
      if (!found.some((p) => Math.abs(p.x - x) < 4 && Math.abs(p.y - y) < 4)) found.push({ x, y, ...(group.beside === undefined ? {} : { beside: group.beside }) });
    }
  }
  return found;
}
