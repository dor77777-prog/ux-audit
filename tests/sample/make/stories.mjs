// Three stories over days for a large product, played by the commands as an examiner would: one that goes wrong for days, an ordinary one with much in it, and one that nobody finished looking at.
const LONG = 'הדייר עבר לבית אחר באמצע החודש, והמשפחה כבר שילמה מראש על החודש כולו לפי הסכום של חוזה contract-2026-000184-renewed';

/** @param story (...words) => what `audit.mjs story …` said. Returns what the report says of them. */
export function playStories(story) {
  const open = (id, record, turn, says) => story('open', id, '--record', record, '--turn', turn, '--says', says);
  const owes = (id, name, day, after, what, more = []) => story('owes', id, name, '--who', 'הנהלת חשבונות', '--to', 'בת משפחה', '--what', what, '--day', day, '--after', after, ...more);
  const look = (id, at, as, more = []) => story('places', id, at, '--as', as, ...more);

  open('ST1', 'חוזה של דירה 12', 'changed', LONG);
  owes('ST1', 'month', 1, 'נחתם חוזה, והמשפחה שילמה חודש מראש', 'לקבל את התשלום של החודש', ['--amount', '1234567.5']);
  story('done', 'ST1', 'month', '--day', '1', '--after', 'נחתם חוזה, והמשפחה שילמה חודש מראש');
  owes('ST1', 'rest', 14, LONG, 'להחזיר את מה ששולם על הימים שאחרי המעבר', ['--amount', '617283.75', '--knows', 'מנהלת הבית']);
  look('ST1', 'מסך התשלומים, רשימת הזיכויים', 'הנהלת חשבונות'); look('ST1', 'מסך הבית', 'מנהלת הבית');
  story('ask', 'ST1'); story('saw', 'ST1', '1-7', 'no');
  story('did', 'ST1', 'סוף החודש: החשבון של החודש הבא יצא', '--day', '31');
  story('ask', 'ST1');

  open('ST2', 'ביקור רופא', 'ordinary', 'נקבע, נדחה פעם אחת, והתקיים');
  ['נקבע ביקור ליום שלישי', 'הרופא ביקש לדחות', 'נקבע יום חדש, והמשפחה קיבלה הודעה', 'הביקור התקיים', 'נרשם סיכום', 'התרופה החדשה הוזמנה', 'התרופה הגיעה'].forEach((did, i) => {
    if (i === 0) { owes('ST2', 'visit', 1, did, 'לבקר את הדייר'); look('ST2', 'היומן', 'הנהלת חשבונות'); } else if (i === 3) story('done', 'ST2', 'visit', '--day', '9', '--after', did);
    else story('did', 'ST2', did, '--day', String(1 + i * 2 + (i > 3 ? 2 : 0)));
    const asked = [...story('ask', 'ST2').matchAll(/^ +(\d+) /gm)].map((m) => m[1]);
    if (asked.length) story('saw', 'ST2', asked.join(','), i < 3 ? 'yes' : 'no', ...(i < 3 ? ['ביקור רופא, דירה 12'] : []));
  });
  open('ST3', 'תלונה על רעש', 'silent', 'נכתבה תלונה, ואיש לא ענה');
  owes('ST3', 'answer', 1, 'בת הזוג של הדייר כתבה תלונה', 'לענות לתלונה');
  return [
    { id: 'ST1', came: 'הזיכוי לא עמד בשום רשימה שבוע שלם אחרי המעבר, והמשפחה מחכה לכסף שלה.' },
    { id: 'ST2', came: 'הביקור נרשם ונמחק מהיומן בזמן, בכל מקום שבו הסתכלנו.' },
    { id: 'ST3', came: 'התלונה נרשמה, ולא בדקנו איפה רואים אותה.' },
  ];
}
