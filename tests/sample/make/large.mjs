// A very large product, invented: thirty-six parts, twelve roles, forty findings. To see that the report holds it.
import { ACTS } from '../../../skills/ux-audit/scripts/lib/rules.mjs';

const PARTS = ['פניות', 'ביקורי היכרות', 'קבלה', 'חוזים', 'חדרים', 'דיירים', 'תוכנית טיפול', 'הוראות תרופה', 'סבב תרופות', 'אירועים חריגים', 'ביקורי משפחה', 'תפריט', 'דיאטות', 'תקלות', 'ספקים', 'רכש', 'מלאי', 'חוגים', 'הסעות', 'משמרות', 'נוכחות', 'חיוב חודשי', 'תשלומים', 'תלונות', 'מסמכים', 'הודעות', 'משימות', 'אישורים', 'דוחות', 'הגדרות', 'משתמשים והרשאות', 'יומן שינויים', 'לוח מנהל', 'עזרה', 'חתימות מרחוק', 'גיבוי וייצוא של כל הנתונים'];
const ROLES = ['מנהלת הרשת', 'מנהל בית', 'קבלה', 'מכירות', 'אחות ראשית', 'אחות', 'רופא', 'מטבח', 'אחזקה', 'רכזת חוגים', 'הנהלת חשבונות', 'בת משפחה'];
const WEIGHTS = ['P0', 'P1', 'P1', 'P2', 'P2', 'P2', 'P3', 'P3'], KINDS = ['handoff', 'fault', 'missing', 'duplicate', 'load', 'words', 'permission', 'growth'];

export function large() {
  const parts = Object.fromEntries(PARTS.map((title, i) => [`part-${i + 1}`, { title, for: `מה שעושים ב${title}`, who: [ROLES[i % 12]], records: [], from: [], to: [], state: i > 33 ? 'half' : 'built', can: { open: `לפתוח ${title}`, change: `לשנות ב${title}`, cancel: `לבטל ב${title}`, send: `לשלוח מ${title}` }, pages: [`/part-${i + 1}`] }]));
  const findings = Array.from({ length: 40 }, (_, i) => ({
    id: `U${i + 1}`, title: `מה שנכתב ב${PARTS[i % 30]} לא מגיע ל${ROLES[(i + 5) % 12]}`, kind: KINDS[i % 8], priority: WEIGHTS[i % 8], state: 'new', area: PARTS[i < 30 ? i : 0], // eleven of them in the first part, as it happens in life
   
    who: ROLES[i % 12], where: `${PARTS[i % 30]}, כרטיס`, happened: 'נשמר, ומי שמחכה לזה לא ידע.', impact: 'מתקשרים לשאול.', proof: 'seen', repeated: '2 מתוך 2, בודק אחר', no_picture: 'הכיתוב "נשמר" ותו לא', fix: 'להראות את זה במסך הבית שלו.', check: 'רושמים, והאחר רואה בלי לחפש.',
  }));
  return {
    map: { roles: ROLES, records: [], parts },
    data: {
      version: 3, language: 'he', project: 'בתי הדיור', mode: 'full', date: '2026-12-29 16:00', build: '2.0', environment: 'שרת מקומי, נתונים מומצאים', scope: 'כל המערכת',
      summary: 'העבודה בתוך כל חלק נעשית, ומה שעובר בין החלקים הולך לאיבוד.', models: [{ who: 'הבודקים', did: 'שיחקו את האנשים', model: 'Opus 5.6' }],
      conclusions: [{ title: 'אין מקום אחד שאומר מה מחכה לי', says: 'שלושים מסכים, ובכל אחד רשימה משלו.', findings: ['U1', 'U9', 'U17'] }],
      proposals: [{ title: 'שורה אחת של "מחכה לך"', gives: 'לא מחפשים', how: 'מקום אחד לכל סוגי ההמתנה', value: 3, effort: 'M', findings: ['U1', 'U9'], first_step: 'במסך של האחות' }],
      scenarios: ROLES.map((role, i) => ({ id: `FLOW1-${String.fromCharCode(65 + i)}`, persona: `${role}, באמצע משמרת`, role, device: i % 3 ? 'מחשב 1440x900' : 'טלפון 390x844', goal: `להמשיך את מה שהגיע אל ${role}`, checkpoint: 'הרשומה עברה הלאה', status: ['pass', 'friction', 'partial', 'blocked'][i % 4], moves: 10 + i, wrong: i % 4, minutes: 4, observed: 'הגיע עד הסוף, אחרי חיפוש.', steps: ['פתיחה', 'חיפוש', 'שמירה'], evidence: [], findings: i % 4 ? [`U${i + 1}`] : [], did: [`part-${i + 1}.open`, `part-${i + 1}.change`] })),
      findings,
      handoffs: ROLES.slice(1).map((to, i) => ({ from: ROLES[i], to, between: [`FLOW1-${String.fromCharCode(65 + i)}`, `FLOW1-${String.fromCharCode(66 + i)}`], what: 'כרטיס הדייר', sees: 'שורה ברשימה', back: 'לא יודע אם נראה', result: ['ok', 'gap', 'silent'][i % 3], proof: 'seen', findings: i % 3 ? ['U1'] : [] })),
      not_played: Object.fromEntries(PARTS.slice(29).map((p, i) => [p, ['צריך חשבון של חברת הסליקה', 'נשאר לסבב הבא: קודם הכסף והאנשים', 'נפתח רק בסוף החודש'][i % 3]])),
      coverage: ROLES.map((role, r) => ({ role, areas: Object.fromEntries(PARTS.slice(0, 29).map((p, i) => [p, (i + r) % 5 === 0 ? 'played' : (i + r) % 5 === 1 ? 'seen' : (i + r) % 7 === 2 ? 'read' : null]).filter(([, how]) => how)) })),
      round: PARTS.slice(0, 20).map((screen, i) => ({ screen, part: screen, role: ROLES[i % ROLES.length], did: [`part-${i + 1}.change`, `part-${i + 1}.cancel`], tried: Object.fromEntries(ACTS.filter((_, a) => !a || (a + i) % 3).map((act, a) => [act, (a + i) % 7 ? 'ok' : ['U3']])) })),
      panel_not: 'דוגמה שנכתבה ביד',
      decisions: [], keep: [{ says: 'השמירה מהירה', proof: 'seen' }], boundaries: ['קורא מסך: לא נבדק'], lessons: [], next: { now: ['U1'], decide: [], later: [] }, real: [{ try: 'לתת לאחות חדשה להוסיף רגישות', watch: 'אם היא יודעת מי יראה את זה', findings: ['U1'] }],
    },
  };
}
