// The very large product with whole circles: twelve circles and forty papers, invented. To see that the report holds them.
import { large } from './large.mjs';

const PAPERS = ['חוזה שהות חתום עם כל הנספחים והתעריפים של השנה', 'טופס הסכמה לטיפול', 'סיכום ביקור', 'חשבונית חודשית', 'אישור תשלום', 'רשימת תרופות לאחות', 'אישור מקופת החולים', 'דוח אירוע חריג'];
const WAYS = [['in'], ['out'], ['sign', 'out']];

/** The map and the audit of `large()`, with the papers, and the table that twelve circles are chosen from. */
export function circled() {
  const { data, map } = large();
  const parts = Object.keys(map.parts);
  // the two sums of the month are written beside it, as in large()
  data.findings[0].from = ['WORK1-END:sum-2'];
  for (let i = 0; i < 40; i++) {
    const part = map.parts[parts[i % 20]];
    part.papers = { ...part.papers, [`paper${i + 1}`]: { says: `${PAPERS[i % 8]} (${part.title})`, is: WAYS[i % 3] } };
  }
  const ids = Array.from({ length: 40 }, (_, i) => `${parts[i % 20]}.paper${i + 1}`);
  const table = {
    vary: {
      payer: { says: 'מי משלם', values: { self: 'הדייר עצמו', family: 'בן משפחה', fund: 'קופת חולים', office: 'משרד הרווחה, בהשתתפות חלקית של המשפחה' }, from: 'docs/PAYING.md' },
      stay: { says: 'איזו שהות', values: { month: 'חודש ניסיון', long: 'קבע', rest: 'החלמה' }, from: 'docs/PAYING.md' },
    },
    together: [['payer', 'stay']],
  };
  const chosen = Array.from({ length: 12 }, (_, i) => `C${i + 1}`);
  const ended = (i) => ['whole', 'whole', 'held', 'stopped'][i % 4];
  // the last two were not played at all
  const rows = chosen.slice(0, 10).map((id, i) => {
    const who = data.scenarios.filter((s) => s.id.startsWith('FLOW1-'))[i];
    const mine = ids.slice(i * 3, i * 3 + 3);
    who.circle = id;
    who.papers = Object.fromEntries(mine.map((p, j) => [p, j === 2 ? 'seen' : 'whole']));
    return {
      id, ended: ended(i), stations: [{ who: who.id, did: 'רשמה את הדייר, צירפה את ההפניה והחתימה את בן המשפחה' }],
      stopped: ended(i) === 'whole' ? '' : 'אצל הנהלת החשבונות אין איפה לרשום שהקופה משלמת חלק', after: i % 3 ? '' : 'ביטלו, והחיוב נשאר',
      papers: mine.slice(0, 2).map((paper, j) => ({ paper, file: `files/s${i + 1}-${j + 1}.pdf`, looked: (i + j) % 3 ? 'ok' : [`U${i + 1}`] })),
      as_expected: i % 2 ? 'ok' : [`U${i + 1}`], findings: i % 2 ? [] : [`U${i + 1}`],
    };
  });
  const not_done = { C11: 'no_time', C12: 'held' };
  const reasons = ['not_built', 'no_screen', 'held', 'outside', 'no_time'];
  const done = new Set(data.scenarios.flatMap((s) => [...(s.did ?? []), ...Object.entries(s.papers ?? {}).filter(([, how]) => how === 'whole').map(([p]) => p)]));
  [...parts.flatMap((p) => Object.keys(map.parts[p].can).map((c) => `${p}.${c}`)), ...ids].filter((id) => !done.has(id)).forEach((id, i) => { not_done[id] = reasons[i % 5]; });
  Object.assign(data, { circles: rows, not_done });
  const files = Object.fromEntries(rows.flatMap((r) => r.papers.map((p) => [p.file, '%PDF-1.4 x'])));
  return { data, map, table, files };
}
