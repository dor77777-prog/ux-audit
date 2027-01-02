// What may go out from a product that real people use. Closed is the default: a short list of what reads, fills a basket or comes in goes,
// each by its exact form; whatever is not on it is held. A name that sounds harmless is not enough.
// `judge` and `frame` are sent into the browser tool as text, so each uses nothing from outside itself.

/**
 * One request: { method, url, type, body (null where it cannot be read), override, action (a function of the server is called by it), beacon, page (the page of a tab itself is asked for) }.
 * The place: { level: 'trial'|'look'|'own', may, mark, reads, mine: [{ path, id, key }], window }. Returns { go, kind, what }, and for a record
 * of the check itself which one it is, and whether it goes: { record, erases }; for an act that makes, how its number is found in the answer: { newIn, within }.
 * `waits` names the acts whose first record was not seen gone yet: a second one is held as 'first'.
 * `mine` with `unseen` was made here and not seen with its mark yet: what would touch it is held as 'unseen'. `readOf` tells what an answer shows.
 * `mine` with `denied`: the product showed that it was there before the check. What would touch it is held as 'theirs', for good.
 * `mine` with `fresh`: the product showed that it came into being after the act. A person without it is not erased, and that is held as 'unsure'.
 * Of each record it is also known: `as`, what else its kind is called; `around`, the branch and the project that it stands in; `scope`, what the browser
 * said of them outside of what was sent; `customer`, that the product showed its customer to be ours. Without that a word on "the customer" is held as 'guest'.
 * `ours`: the phones, mails and numbers that the check may give to its records. Another one is held as 'whose', and `fields` names where it stood.
 */
export function judge(asked, place) {
  /* made here, and not seen with its mark yet, or seen to be somebody else's: it is as if it were not ours, and that is said */
  if (place.mine?.some((m) => m.unseen || m.denied)) {
    const notSeen = place.mine.filter((m) => m.unseen || m.denied), said = judge(asked, { ...place, mine: place.mine.filter((m) => !m.unseen && !m.denied), notSeen });
    if (said.go) return said;
    const goes = (list) => { const but = judge(asked, { ...place, mine: list.map(({ unseen, denied, ...m }) => m) }); return but.go || ['unsure', 'field'].includes(but.kind); };
    return !goes(place.mine) ? said : { ...said, kind: goes(place.mine.filter((m) => !m.denied)) ? 'unseen' : 'theirs' };
  }
  const plain = (text) => { try { return decodeURIComponent(text); } catch { return text; } };
  const url = new URL(asked.url);
  const straight = plain(url.pathname), parts = straight.split('/').filter(Boolean);
  const isNumber = (part) => /^\d+$/.test(part) || /^[0-9a-f]{8}-[0-9a-f-]{20,}$/i.test(part) || (/^[\w=-]{16,}$/.test(part) && /\d/.test(part)) || part.includes('@');
  const shown = `/${parts.map((p) => (isNumber(p) ? '*' : p)).join('/')}`;
  /* the words of a name: signInWithPassword, guest-carts and sign_in are taken apart, and a plural counts as its one */
  const wordsOf = (text) => String(text).replace(/([a-z\d])([A-Z])/g, '$1 $2').toLowerCase().split(/[^\p{L}\d]+/u).filter(Boolean);
  const one = (word) => word.replace(/(?<=[a-z]{2}[^s])s$/, '').replace(/ie$/, 'y');
  const line = (words) => ` ${words.map(one).join(' ')} `;
  const has = (list, text) => new RegExp(` (${list}) `).test(text);
  const only = (list, words) => words.every((w) => new RegExp(`^(${list}|v?\\d+)$`).test(one(w)));

  const body = asked.body === null || asked.body === undefined ? null : String(asked.body);
  let json;
  try { json = body && JSON.parse(body); } catch { json = undefined; }
  /* what is sent, field by field, whatever its dress: a form, a form with files, JSON */
  const fields = [];
  if (json && typeof json === 'object') {
    const walk = (at, key) => { if (fields.length > 5000) return; if (at && typeof at === 'object') for (const [k, v] of Object.entries(at)) walk(v, Array.isArray(at) ? key : k); else fields.push([key, String(at ?? '')]); };
    walk(json, '');
  } else if (body && /form-data; name=/i.test(body)) {
    for (const part of body.split(/\r?\n?--[^\r\n]+\r?\n?/)) { const m = /^[\s\S]*?form-data; name="?([^"\r\n;]*)"?[\s\S]*?\r?\n\r?\n([\s\S]*)$/i.exec(part); if (m) fields.push([m[1], m[2].slice(0, 2000)]); }
  } else if (body && json === undefined && /^(?!\[)[^\s{<=]*=/.test(body)) fields.push(...new URL(`http://x/?${body.replaceAll('#', '%23')}`).searchParams);
  /* the words by which a page says which of its acts is meant, in the address and in what is sent */
  const TELLS = /^(_?action|act|do|op|operation|cmd|command|task|intent|_?method|handler|event|function|func|wc-ajax|operationName|__EVENTTARGET)$/i;
  const query = [...url.searchParams];
  /* { op: 'replace', path: '/status' }: what is done to a field, and no act of the product */
  const isPatch = Array.isArray(json) && json.length > 0 && json.every((o) => typeof o?.op === 'string' && typeof o?.path === 'string');
  const told = [...query.filter(([k]) => TELLS.test(k)).map(([, v]) => v), ...query.filter(([k, v]) => k.startsWith('/') && !v).map(([k]) => k), ...(isPatch ? [] : fields.filter(([k]) => TELLS.test(k)).map(([, v]) => v))].filter((v) => v && !/^(get|post|put|patch)$/i.test(v));

  const dress = asked.override ?? fields.find(([k]) => k === '_method')?.[1] ?? url.searchParams.get('_method');
  const reading = ['GET', 'HEAD', 'OPTIONS'].includes(asked.method.toUpperCase());
  /* a dress makes a request heavier and never lighter */
  const method = !reading && /^(put|patch|delete)$/i.test(dress ?? '') ? dress.toUpperCase() : asked.method.toUpperCase();

  /* GraphQL: the operations by their names, the fields of what is written by their true names, and whether anything is written at all */
  const asksGraph = json && !Array.isArray(json) && typeof json.query === 'string' && /[{]/.test(json.query) && /^\s*(query|mutation|subscription|fragment|\{)/.test(json.query) && Object.keys(json).every((k) => ['query', 'variables', 'operationName', 'extensions', 'id'].includes(k));
  const isGraph = /graphql|\/gql$/i.test(straight) || !!asksGraph;
  const WRITES = 'create|add|new|update|edit|change|set|save|put|insert|upsert|delete|remove|destroy|erase|clear|archive|restore|close|open|reopen|cancel|approve|reject|accept|decline|assign|unassign|send|resend|submit|complete|finish|start|stop|mark|toggle|enable|disable|activate|deactivate|merge|move|copy|clone|duplicate|import|upload|generate|issue|void|reset|revoke|confirm|book|reserve|order|pay|charge|refund|invite|publish|sync|run|execute|register|make|or|and|then';
  const names = [], written = [];
  let writes = false, unnamed = false;
  const reads = (name) => { const words = wordsOf(name); return (has('get|list|fetch|find|search|query|count', ` ${words[0]} `) || words.at(-1) === 'query') && !has(WRITES, line(words)); };
  /* named as a question, and does something: takes the next one, gives out a number, locks, or says how a thing becomes */
  const takes = (name) => {
    const l = ` ${wordsOf(name).join(' ')} `, JOB1 = 'ticket|job|task|number|turn|order|call|item|case|invoice|receipt|visit|appointment|shift|lead|document';
    return new RegExp(` next (\\w+ )?(${JOB1}) $`).test(l) || new RegExp(` (${JOB1}|serial|reference) (number|no) $`).test(l) || new RegExp(` (${JOB1}) for (worker|user|me|agent|staff|driver|technician|operator|employee|courier) $`).test(l)
      || /^ get (paid|out|off|up|done|started|closed|rid|ready|ready to .*) $/.test(l) || new RegExp(` (${JOB1}) (closed|done|paid|ready|started|finished|approved|cancell?ed|locked|sent|shipped|signed|taken) $`).test(l) || / (lock|exec|execute|reindex|rebuild|refresh|up|down) $/.test(l);
  };
  const readGraph = (text) => {
    const bare = text.replace(/"""[\s\S]*?"""|"(\\.|[^"\\])*"|#.*/g, ' ');
    let depth = 0, kind = 'query', alias = null;
    for (const [word] of bare.matchAll(/[{}:]|\([^()]*\)|@\w+|[A-Za-z_]\w*|\.{3}/g)) {
      if (word === '{') depth += 1;
      else if (word === '}') { depth -= 1; if (!depth) kind = 'query'; } else if (word[0] === '(' || word[0] === '@') continue;
      else if (depth === 0) { if (['query', 'mutation', 'subscription', 'fragment'].includes(word)) { kind = word; if (word === 'mutation') writes = true; } else if (word !== 'on' && kind !== 'fragment') names.push(word); }
      else if (depth === 1 && kind === 'mutation') { if (word === '...') unnamed = true; else if (word === ':') { written.pop(); alias = null; } else { alias = word; written.push(word); } }
    }
    return alias;
  };
  if (isGraph && json && typeof json === 'object') {
    for (const op of Array.isArray(json) ? json : [json]) {
      if (typeof op?.query === 'string') { readGraph(op.query); continue; }
      const name = op?.operationName ?? url.searchParams.get('operationName');
      if (!name) unnamed = true;
      else { names.push(String(name)); if ((!reads(name) || takes(name)) && !place.reads?.includes(name)) { writes = true; written.push(String(name)); } }
    }
  } else if (isGraph && reading && url.searchParams.get('query')) readGraph(url.searchParams.get('query'));
  const operations = [...new Set([...names, ...written])];
  const what = `${method} ${shown}${operations.length && (writes || unnamed) ? ` ${operations.slice(0, 4).join(' ')}` : ''}`;
  const say = (go, kind, more) => ({ go, kind, what, ...(go && place.level !== 'trial' ? { readOf } : {}), ...more });
  if (place.level === 'trial') return say(true, 'free');
  if (!reading && (/[\\]|%2f/i.test(straight) || parts.includes('..') || /%2f|%5c/i.test(url.pathname))) return say(false, 'unread');

  /* DRAWN BY HAND. A name that somebody signs on a screen is sent as a picture, as a paper, as the lines of an SVG or as the points of the pen, and each of them also in base64 or in hex. It is
     known by what stands at its head and not by what its field is called */
  const undressed = (v) => {
    const text = String(v ?? '').trim().slice(0, 6000), bare1 = text.replace(/^0x/i, ''), inside = [text];
    if (/^[\w+/ -]{8,}={0,2}$/.test(text)) inside.push(Buffer.from(text.replaceAll(' ', '+'), 'base64').toString('latin1'));
    if (/^([0-9a-f]{2}){8,}$/i.test(bare1)) inside.push(Buffer.from(bare1, 'hex').toString('latin1'));
    if (/^\w+%3a/i.test(text)) inside.push(plain(text));
    return inside.map((t) => t.trimStart());
  };
  const isPicture1 = (v) => undressed(v).some((t) => /^data:[^,]{0,100},|^image\/[\w.+-]+[;,]/i.test(t) || /^(<\?xml[^>]*>\s*|<!--[^>]*>\s*|<!doctype svg[^>]*>\s*)*<svg[\s>]|^[[{][\s\S]*?"(data:(image|application\/pdf)|iVBORw0KGgo|<svg[\s>])/i.test(t) || /^(\x89PNG|\xff\xd8\xff|GIF8[79]a|RIFF[\s\S]{4}WEBP|%PDF-|[\s\S]{4}ftyp(heic|heix|mif1|avif))/.test(t));
  const PLACE = '\\[\\s*-?[\\d.]+(\\s*,\\s*-?[\\d.]+){1,4}\\s*\\]';
  const isStrokes = (v) => undressed(v).some((t) => /^m\s*-?[\d.]+[\s,]+-?[\d.]+[\s,]*[a-z]?[\s,]*-?[\d.]+[\s,]*-?[\d.]/i.test(t)
    || (/^[[{]/.test(t) && (/"(\w{0,5}?)x(\d?)"\s*:\s*\[?\s*-?[\d.][\s\S]*?"\1y\2"\s*:\s*\[?\s*-?[\d.]/i.test(t) || new RegExp(`${PLACE}\\s*,\\s*${PLACE}`).test(t))));
  /* What a key makes when it signs: long, in one piece, as mixed as chance makes it, and of a length that a key gives. A name that was typed, the address of a picture and its number are not so */
  const isKeyed = (v) => {
    const text = String(v ?? '').trim(), isHex = /^([0-9a-f]{2})+$/i.test(text), many = (kind) => (text.match(kind) ?? []).length / text.length;
    if (isPicture1(text) || isStrokes(text)) return false;
    if (/^0x([0-9a-f]{2}){64,8000}$/i.test(text)) return true;
    if (!isHex && (!/^[\w+/-]{27,}={0,2}$/.test(text) || many(/\d/g) > 0.35 || many(/[a-z]/g) < 0.1 || many(/[A-Z]/g) < 0.1)) return false;
    const size = isHex ? text.length / 2 : Math.floor(text.replace(/=+$/, '').length * 0.75);
    return size >= 16 && (size <= 150 || [256, 384, 512].includes(size));
  };

  const last = line(wordsOf(parts.at(-1) ?? '')), path = line(parts.flatMap(wordsOf)), asks = line([...told, ...operations].flatMap(wordsOf));
  const all = `${path}${asks}`;
  const ERASE = 'delete|destroy|remove|erase|trash|purge|wipe|truncate|מחק|מחיקה|למחוק|הסר|הסרה', PAY = 'pay|payment|paid|prepay|charge|capture|refund|purchase|buy|invoice|receipt|payout|bill|billing|withdraw|withdrawal|transfer|deposit|subscription', SEND = 'send|resend|message|sms|whatsapp|mail|email|invite|invitation|notify|notification|publish|broadcast|subscribe|unsubscribe|newsletter|remind|reminder|otp|forgot|recover|magic|reply|share|forward|שלח|שליחה';
  /* a word that is glued to another, as "trashcomment" and "deleteall" are */
  const glued = (list, words) => words.some((w) => new RegExp(`^(${list})`).test(w) && w.length > 6);

  /* a path that the lead opened: with "*" for one whole part, or the name of an operation */
  const matches = (list) => (list ?? []).some((m) => {
    const [verb, where] = m.split(' ');
    if (!where) return false;
    const want = where.split('/').filter(Boolean);
    return verb === method && want.length === parts.length && want.every((w, i) => w === '*' || w === parts[i]);
  });

  /* A record of the check itself is known by its number together with its kind: customer 17 is not call 17. When it is not sure that a number is
     ours, it is not. What an address and a field say of a kind is what is left of their words without those that only do something */
  const mine = place.mine ?? [], ofTheCheck = [...mine, ...(place.notSeen ?? [])];
  const MAKES = /^(create|add|open|new|insert|register|book|make)$/, LINKS = /^(assign|unassign|attach|detach|link|unlink|connect|disconnect|transfer|move|merge|join|swap|replace|to|into|onto|from|with|in)$/;
  const DOES = new RegExp(`^(create|add|open|new|insert|register|book|make|save|put|upsert|update|edit|change|modify|patch|set|rename|drop|clear|empty|archive|unarchive|restore|close|reopen|cancel|void|approve|reject|accept|decline|confirm|assign|unassign|attach|detach|link|unlink|connect|disconnect|transfer|move|merge|join|leave|swap|replace|copy|clone|duplicate|submit|complete|finish|end|start|begin|stop|pause|resume|skip|toggle|switch|enable|disable|activate|deactivate|lock|unlock|mark|done|read|unread|sync|import|export|upload|generate|run|execute|get|list|fetch|find|search|load|view|show|detail|details|query|count|do|act|action|handle|process|perform|api|rest|rpc|ajax|graphql|gql|app|admin|public|web|json|php|index|all|bulk|batch|many|multiple|mass|by|from|to|into|onto|in|of|on|for|with|and|or|then|the|my|status|state|v?\\d+|${ERASE})$`);
  const BOX = /^(input|data|where|variable|param|payload|body|record|rec|row|object|entity|value|attribute|field|model|form|arg|filter|target|selected|current|result|response|output)$/;
  const nameOf = (part) => part.replace(/\.(php\d?|aspx?|jsp|do|action|cgi|html?|cfm|json)$/i, '');
  const kindIn = (text) => wordsOf(nameOf(String(text))).filter((w) => !DOES.test(w)).map(one).join(' ');
  const lastKind = (list) => list.map(kindIn).findLast(Boolean) ?? '';
  /* "line" and "quote line" are one kind, "repair item" and "order item" are two */
  const same = (a, b) => !!a && !!b && (a === b || a.endsWith(` ${b}`) || b.endsWith(` ${a}`));
  const fieldOf = (name) => {
    const words = wordsOf(name).filter((w) => !/^(\d+|eq|in|equals?)$/.test(w)), at = words.at(-1) ?? '', whole = /^((uu|gu|o)?ids?|pk)$/.test(at), glued = whole ? null : /^(.{2,}?)(uuid|guid|ids?)$/.exec(at);
    const kind = (whole || glued ? [...words.slice(0, -1), ...(glued ? [glued[1]] : [])] : words).map(one).filter((w) => !BOX.test(w)).join(' ');
    return { isId: whole || !!glued, glued: !!glued, kind };
  };
  /* what the lead wrote down by hand (a customer who came with a record) has no address, and is no kind of anything */
  const kindOf = (m) => (m.key ? fieldOf(m.key).kind : !m.path ? '' : lastKind(m.path.split('/').filter((p) => !isNumber(p))));
  /* a short number is one of a kind: an order item is no item. A long random one is nobody else's */
  const isOf = (m, kind) => (String(m.id).length >= 16 ? same(kindOf(m), kind) : !!kind && (kindOf(m) === kind || !!m.as?.includes(kind)));
  const whose = (v, kind) => mine.find((m) => m.id && String(m.id) === String(v) && (String(v).length >= 16 || isOf(m, kind)));

  /* which parts of the address are numbers: also a short one with letters, where the lead wrote "*" */
  const starred = new Set((place.may ?? []).filter((m) => matches([m])).flatMap((m) => m.split(' ')[1].split('/').filter(Boolean).flatMap((w, i) => (w === '*' ? [i] : []))));
  const isNo = (i) => i >= 0 && (isNumber(parts[i]) || starred.has(i) || ofTheCheck.some((m) => String(m.id) === parts[i]));
  const here = `/${parts.join('/')}`, numbers = parts.filter(isNumber);
  const inPath = parts.flatMap((v, i) => (isNo(i) ? [{ v, i, kind: kindIn(parts[i - 1] ?? '') || (i > 1 && i === parts.length - 1 && !isNo(i - 2) ? kindIn(parts[i - 2]) : '') }] : [])), opens = (place.may ?? []).filter((m) => matches([m])).map((m) => m.split(' ')[1].split('/').filter(Boolean));
  const INSIDE = /^(branch|project|store|shop|tenant|team|location|org|organi[sz]ation|workspace|site|warehouse|business|season|clinic|school|franchise|company|account|board|space)$/;
  const inside = (e) => INSIDE.test(e.kind.split(' ').at(-1)) && opens.some((o) => o[e.i] === parts[e.i]) && e.i < parts.length - 1;
  const pathIsMine = inPath.every((e) => whose(e.v, e.kind) || inside(e));
  /* the act, and the kind of thing that it is on: the last one that is named */
  const toldActs = told.filter((v) => /^[\w.-]+$/.test(v) && wordsOf(v).some((w) => DOES.test(w)));
  const acts = isGraph ? written : [...parts.filter((_, i) => !isNo(i)), ...toldActs], act = wordsOf(nameOf(acts.at(-1) ?? '')), of = lastKind(acts), nouns = new Set(acts.flatMap((a) => kindIn(a).split(' ')).filter(Boolean));

  /* every number that is sent, with its kind: call[id], Input.Id, call-id, callid, { call: { id } }, { call: 18 }, and a list of them */
  const sentIds = [];
  let unclear = fields.length > 5000 || (!!body && !fields.length && !(json && typeof json === 'object')), sayNew = false;
  /* not one but whatever fits: a question, "all", "cascade" */
  let sweeps = wordsOf(acts.at(-1) ?? '').some((w) => /^(all|every|everything|cascade|bulk)$/.test(w));
  const sweeping = (k, v) => { if (/^_?(where|filters?|and|or|not)$/i.test(k) || (/^(all|every|everything|cascade|select_?all|overwrite|replace|force_?all)$/i.test(k) && !/^(false|0|no|)$/i.test(String(v ?? '')))) sweeps = true; };
  const PERSON = /^(customer|client|owner|contact|user|member|worker|employee|person|patient|student|tenant|guest|account|company|supplier|vendor|driver|agent|staff)$/;
  const VISITOR = /^(customer|client|patient|guest|tenant|student|pupil|subscriber|lead|contact|buyer|passenger|לקוח|לקוחות|מטופל|מטופלים|תלמיד|תלמידים|אורח|אורחים|דייר|דיירים)$/, isVisitor = (kind) => VISITOR.test(kind.split(' ').at(-1));
  const isPerson = (kind) => { const w = kind.split(' ').at(-1); return PERSON.test(w) || VISITOR.test(w) || /^(people|individual|personnel|family|donor|volunteer|resident|parent|child|children|candidate|applicant|participant|attendee|visitor|beneficiary|payer|recipient|trainee|learner|caller|citizen|voter)$/.test(w); };
  let person = false, staff = false;
  /* the code of a colour or of a maker says how a thing is, and not which one it is, unless the act is on colours or on makers */
  const describes = (words) => words.length > 1 && /^(code|no|number)$/.test(words.at(-1)) && /^(colou?r|maker|manufacturer|model|size|fuel|language|locale|currency|reason)$/.test(words.at(-2)) && !nouns.has(words.at(-2));
  /* by these a product knows somebody */
  const KNOWS = /^(phone|mobile|cell|cellular|cellphone|telephone|tel|fax|whatsapp|msisdn|mail|email|plate|licence|license|passport|vin|chassis|imei|serial|tax|vat|ssn|tz|national|identity|identification|personal|citizen|טלפון|נייד|פקס|מייל|דואל|דוא|רישוי|דרכון|זהות|שלדה|עוסק)$/;
  const knows = (name) => { const words = wordsOf(name).map(one); return words.some((w) => KNOWS.test(w)) || / id (number|no|num|nr|card) $/.test(line(words)); };
  /* everything that is sent, each value with the names that lead to it */
  const leaves = [];
  const put = (name, over, value, more) => {
    if (isGraph && (value === '{' || value === '[')) return;
    leaves.push({ name, value, way: more?.way ?? [name], box: more?.box ?? '', asked: !!more?.asked });
    /* a bare number in a list of answers, of points or of scores says how much, and not which one */
    if (more?.howMuch && typeof value === 'number') return;
    const exactly = typeof value !== 'number' || !Number.isInteger(value) || Number.isSafeInteger(value), v = String(value ?? '').trim().replace(/^eq\./, '');
    const { isId, glued, kind: said } = fieldOf(name), kind = said && of.endsWith(` ${said}`) ? of : said, looks = /^(?=.*\d)[\w-]+$/.test(v) && !(place.mark && v.includes(place.mark));
    if (!v || /^(null|undefined)$/.test(v)) { if (isId && (!kind || kind === of)) sayNew = true; return; }
    if (!(looks || (isId && !glued)) || /token|csrf|nonce|verif/i.test(name)) return;
    sentIds.push({ name, who: !isId && knows(name), v: exactly ? v : `${v}?`, isId, bare: isId && (!kind || same(kind, fieldOf(over).kind)), kind: kind || (isId ? fieldOf(over).kind || of : ''), unsure: /(no|num|number|nr|ref|code|key)$/.test(wordsOf(name).join('')) && !/(post|postal|zip|area|country|phone|mobile|house|street|coupon|promo)(no|num|number|nr|code)$/.test(wordsOf(name).join('')) && !describes(wordsOf(name)), ...more });
  };
  /* { field: 'status', value: 'paid' }, { op: 'replace', path: '/status', value: 'paid' } and { name: 'status', value: 'paid' } say { status: 'paid' } */
  const pairOf = (at) => {
    const keys = Object.keys(at), by = keys.find((k) => /^(field|field_?name|attribute|property|column|column_?name|path|name|key)$/i.test(k) && typeof at[k] === 'string'), to = keys.find((k) => /^(value|new_?value|to|val)$/i.test(k));
    if (!by || !to || !/^[\p{L}/][\p{L}\d_./ -]{0,80}$/u.test(at[by]) || (/^(name|key)$/i.test(by) && keys.some((k) => ![by, to, 'op', 'type'].includes(k)))) return null;
    const way = at[by].split(/[/.]/).filter((w) => w && w !== '-' && !/^\d+$/.test(w)), rest = Object.fromEntries(Object.entries(at).filter(([k]) => ![by, to].includes(k) && !/^(op|old|old_?value|from_?value)$/i.test(k)));
    return way.length ? { ...rest, ...way.reduceRight((inner, w) => ({ [w]: inner }), at[to]) } : null;
  };
  const PLAINTAG = /^(p|br|b|i|u|s|strong|em|ul|ol|li|div|span|h[1-6]|a|blockquote|code|pre|hr|sub|sup)$/i;
  const gather = (at, name, over, more, deep = 0) => {
    if (deep > 40) { unclear = true; return; }
    /* a form or an XML that travels inside one field */
    if (typeof at === 'string' && /^[\p{L}_][\p{L}\d_.[\]$:-]{0,60}=[^=]*(&[\p{L}_][\p{L}\d_.[\]$:-]{0,60}=[^&]*)*$/u.test(at) && !/token|csrf|nonce|signature|hash|viewstate|validation/i.test(name)) {
      for (const [k, v] of new URL(`http://x/?${at.replaceAll('#', '%23')}`).searchParams) gather(v, k, name, { ...more, way: [...(more?.way ?? []), k] }, deep + 1);
      return;
    }
    if (typeof at === 'string' && [...at.matchAll(/<\/?([a-z][\w:.-]*)[^<>]*>/gi)].some(([, tag]) => !PLAINTAG.test(tag))) unclear = true;
    const pair = at && typeof at === 'object' && !Array.isArray(at) ? pairOf(at) : null;
    if (pair) { gather(pair, name, over, more, deep + 1); return; }
    if (typeof at === 'string' && /^\s*[[{]/.test(at)) {
      let box;
      try { box = JSON.parse(at); } catch { if (/id["']?\s*[:=]/i.test(at)) unclear = true; }
      if (box) { gather(box, name, over, more, deep + 1); return; }
    }
    if (!at || typeof at !== 'object') { put(name, over, at, more); return; }
    for (const [k, v] of Object.entries(at)) {
      if (Array.isArray(at)) { gather(v, name, over, { ...more, listed: true, box: `${more?.box ?? ''}/${k}` }, deep + 1); continue; }
      const way = [...(more?.way ?? []), k], box = v && typeof v === 'object' && !Array.isArray(v) ? `${more?.box ?? ''}/${k}` : more?.box;
      sweeping(k, v);
      if (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length && k.split('_').every((w) => w === 'attributes' || PERSON.test(one(w.toLowerCase())))) { person = true; if (!isVisitor(fieldOf(k.replace(/_?attributes$/i, '')).kind)) staff = true; }
      /* { id: { _eq: 18 } } */
      const inId = !!name && fieldOf(name).isId;
      /* { field: 'id', values: [18] } says which ones */
      const howMuch = place.level === 'space' && !inId && Array.isArray(v) && /^(answers|strokes|points|signature|values|scores)$/.test(wordsOf(k).at(-1) ?? '') && !Object.keys(at).some((x) => /^(field|column|key|attribute|property|path|name|op|operator|filter|where)$/i.test(x));
      gather(v, inId ? name : k, inId ? over : name || over, { ...more, way, box, listed: false, howMuch }, deep + 1);
    }
  };
  const gatherField = ([k, v], more) => { const names = k.split(/[[\].$:]+/).filter((n) => n && !/^\d+$/.test(n)); gather(v, names.at(-1) ?? '', names.at(-2) ?? '', { ...more, way: names, box: names.slice(0, -1).join('/') }); };
  /* what a mutation calls $a: { updateCall(callId: $a) } */
  const called = {};
  if (json && typeof json === 'object') {
    for (const op of isGraph ? [json].flat() : []) {
      if (typeof op?.query !== 'string') continue;
      /* what is written into the mutation itself; what stands there as $id comes with the variables */
      for (const [, name, value] of op.query.matchAll(/(?<![$\w])(\w+)\s*:\s*("(?:\\.|[^"\\])*"|[^\s,(){}[\]]+|[{[])/g)) { sweeping(name, value); if (value[0] === '{' && PERSON.test(one(name.toLowerCase()))) { person = true; if (!isVisitor(one(name.toLowerCase()))) staff = true; } if (value[0] === '$') (called[value.slice(1)] ??= []).push(name); else put(name, '', value.replace(/^"|"$/g, '')); }
      for (const [, value] of op.query.matchAll(/(?<=[[,]\s*)"?([\w-]*\d[\w-]*)"?(?=\s*[\],])/g)) put('', '', value, { listed: true });
    }
    if (isGraph && [json].flat().some((op) => /=/.test(String(op?.query ?? '').replace(/"(\\.|[^"\\])*"/g, '')))) unclear = true;
    const byTheirNames = (variables) => Object.entries(variables && typeof variables === 'object' ? variables : {}).flatMap(([k, v]) => { const said = (called[k] ?? []).filter((n) => !/^_/.test(n)), ids = said.filter((n) => fieldOf(n).isId); return (ids.length ? ids : said.length ? said : [k]).map((n) => ({ [n]: v })); });
    gather(isGraph ? [json].flat().map((op) => ({ ...op, query: undefined, variables: byTheirNames(op?.variables) })) : json, '', '');
  } else {
    const pair = fields.length > 1 && fields.every(([k]) => !/[[\].]/.test(k)) ? pairOf(Object.fromEntries(fields)) : null;
    if (pair) gather(pair, '', ''); else for (const field of fields) gatherField(field);
  }
  const picked = query.filter(([k]) => !/^(select|columns|returning|apikey|lang|_method)$/i.test(k));
  for (const field of picked) { sweeping(...field); if (/^\d+$/.test(field[0])) put('id', '', field[0], { asked: true }); else gatherField(field, { asked: true }); }
  /* Numbers that begin again in each branch, project or shop: call 17 of another branch is another call. The branch of our record is known from when it was made, or from its card */
  const PARENT = /^(branch|project|store|shop|tenant|team|location|org|organi[sz]ation|workspace|site|warehouse|business|season|clinic|school|franchise|company|account|garage|agency|salon|gym|restaurant|hotel|practice|firm|dealership|studio|office|merchant)$/, parentOf = (kind) => { const w = kind.split(' ').at(-1); return PARENT.test(w) ? w : null; };
  const inOurs = [...sentIds, ...inPath].map((e) => whose(e.v, e.kind)).filter(Boolean), short = inOurs.filter((m) => String(m.id).length < 16);
  const ofParent = (e) => { const w = parentOf(e.kind); return !!w && inOurs.length > 0 && !inOurs.some((m) => isOf(m, e.kind)) && short.every((m) => (m.around ?? []).some(([k, v]) => k === w && String(v) === e.v)); };
  const foreign = sentIds.filter((e) => !whose(e.v, e.kind) && !ofParent(e)), ours = sentIds.filter((e) => whose(e.v, e.kind));
  const elsewhere = short.length > 0 && (foreign.some((e) => parentOf(e.kind)) || short.some((m) => (m.scope ?? '') !== (asked.scope ?? '')));
  const branches = [...new Map([...sentIds, ...inPath].flatMap((e) => (parentOf(e.kind) ? [[`${parentOf(e.kind)} ${e.v}`, [parentOf(e.kind), e.v]]] : []))).values()];

  /* Whom the product may know by what is sent: a phone, a mail, a plate, a number of identity. It finds a real customer by it, and writes our name over theirs.
     So only those go that are the check's own. What has seven digits and is no day, no sum and no place may be such a number too */
  const digits = (v) => String(v).replace(/\D/g, ''), bare = (v) => (String(v).includes('@') ? String(v).trim().toLowerCase() : /^[+\d][\d ()./-]*$/.test(String(v).trim()) ? digits(v).replace(/^(00)?972(?=\d{8})|^0(?=\d{8})/, '') : String(v).toLowerCase().replace(/[^\p{L}\d]/gu, ''));
  const saidAs = (o, v) => { const [a, b] = [bare(o), bare(v)].sort((x, y) => x.length - y.length); return a === b || (/^\d{7,}$/.test(a) && /^\d+$/.test(b) && b.length - a.length < 5 && b.endsWith(a)); };
  const isOurs = (v) => (place.ours ?? []).some((o) => saidAs(o, v));
  const ABOUT = /^(type|kind|state|statu|status|country|prefix|area|code|ext|extension|expiry|expires|expiration|date|day|at|until|valid|verified|confirmed|label|format|rate|percent|included|exempt|opt|consent)$/;
  const COUNTS = /^(sum|amount|price|total|cost|budget|salary|fee|balance|discount|km|kilometer|kilometre|mileage|odometer|zip|post|postal|postcode|zipcode|lat|lng|lon|latitude|longitude|size|byte|length|width|height|token|csrf|nonce|captcha|hash|signature|version|revision|viewstate|date|time|timestamp|day|at|from|to|start|end|until|due|created|updated|modified|מחיר|סכום|מיקוד|תאריך)$/;
  const DAY = /^(\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4})([ ,T].*)?$/;
  /* the mails in a text, from each @ outwards. Looked for from the left, a long run without a break (a drawing, a picture, a key) is read anew from each of its letters, and the browser stands still */
  const mailsIn = (v) => { const by = v.split('@'); return by.slice(1).flatMap((after, i) => { const who = /[\w.+-]+$/.exec(by[i].slice(-80))?.[0], where = /^[\w-]+(\.[\w-]+)+/.exec(after.slice(0, 260))?.[0]; return who && where ? [`${who}@${where}`] : []; }); };
  const strangerIn = ({ name, value }) => {
    const v = String(value ?? '').trim(), words = wordsOf(name).map(one);
    if (!v || typeof value === 'boolean' || /^(true|false|null|undefined)$/i.test(v)) return false;
    const inWords = [...mailsIn(v), ...(v.match(/(?<![\w.+-])(\+\d|0\d)[\d ()-]{6,14}\d(?![\w-])/g) ?? []).filter((n) => !DAY.test(n))];
    if (inWords.length) return !inWords.every(isOurs);
    if (words.some((w) => /^(tax|vat|serial)$/.test(w)) && digits(v).length < 5 && /^[\d.,% ]+$/.test(v)) return false;
    if (knows(name) && !ABOUT.test(words.at(-1)) && !/^[\w]+\/[\w/+-]+$/.test(v)) return !isOurs(v);
    /* a part of a number stands in a field of its own */
    if (!/^[+\d][\d ()./-]*$/.test(v) || digits(v).length < 7 || DAY.test(v) || /^\d+\.\d+$/.test(v) || words.some((w) => COUNTS.test(w)) || fieldOf(name).isId) return false;
    return !isOurs(v);
  };
  /* and by a name alone: the name of a customer carries the mark, in one of its parts. What has no such name says nothing */
  const NAMED = /^(name|first|last|fullname|firstname|lastname|surname|title|שם|משפחה|כותרת)$/, ofVisitor = (l) => {
    const words = wordsOf(l.name).map(one), rest = l.way.flatMap(wordsOf).map(one).filter((w) => !BOX.test(w) && !NAMED.test(w) && !DOES.test(w) && !/^(full|given|family|display|middle)$/.test(w));
    if (!NAMED.test(words.at(-1))) return VISITOR.test(words.at(-1)) && /\p{L}{2,}\s+\p{L}{2,}/u.test(String(l.value));
    return rest.length ? VISITOR.test(rest.at(-1)) : isVisitor(of);
  };
  const theirNames = leaves.filter((l) => typeof l.value === 'string' && l.value.trim() && ofVisitor(l));
  const unmarked = theirNames.filter((l) => !theirNames.some((m) => m.box === l.box && m.value.includes(place.mark)));
  const strangers = place.level === 'own' ? [...new Set([...leaves.filter(strangerIn), ...unmarked].map((l) => l.name))] : [];
  /* What a field of the record does beside keeping a value: it pays, or writes to somebody. By its name (sendSms, notify, createInvoice), by a yes on a thing
     that is sent or paid (smsReminder: true), by a box of payments, by what a status or a button says ("paid", "Save and send") */
  const isOn = (v) => v !== null && v !== undefined && !/^(0+([.,]0+)?|false|no|off|n|none|null|undefined|לא|)$/i.test(String(v).trim()), isYes = (v) => /^(true|1|yes|on|y|כן)$/i.test(String(v ?? '').trim());
  const PAYS = new RegExp(`^(${PAY}|paid|invoiced|charged|refunded|billed|settled)$`), SENDS = new RegExp(`^(${SEND}|sent|published|notified|alert|inform)$`);
  const isForm = !json && fields.length > 0;
  /* A FIELD WHOSE OWN NAME IS AN ACT, in what comes in and in what asks: a word that is nothing but an act does when anything stands in it ({ delete: [18] }, closeCall: 18), and one that is a thing
     as well (book, set, order) only when it is ticked, or when what is changed hangs on it. What says how, when or which (order_by, start_date, close_reason) is no act */
  const ACTS2 = /^(delete|remove|destroy|erase|purge|wipe|update|insert|upsert|create|cancel|reopen|approve|reject|decline|assign|unassign|archive|unarchive|restore|publish|unpublish|toggle|enable|disable|activate|deactivate|merge|rename|revoke|void|resend|notify|remind|subscribe|unsubscribe|unlock|unblock|generate|execute|dispatch|fulfill|fulfil|overwrite|modify|attach|detach|reset|renew|clone|התחל|התחלת|סיים|סיום|פתח|פתיחת|סגור|סגירת|שלח|שליחת|מחק|מחיקת|עדכן|עדכון|אשר|אישור|בטל|ביטול)$/;
  const BOTH2 = /^(accept|refund|append|clear|convert|duplicate|purchase|begin|finish|complete|set|save|send|confirm|submit|open|close|start|stop|end|book|reserve|order|buy|pay|charge|mark|move|copy|import|sync|run|issue|claim|take|hold|release|block|ban|lock|link|join|leave|switch|change|edit|add|put|make|register|transfer|ship|deliver|call|print|invite|share|forward|reply|post|pause|resume|apply|swap|patch|write)$/;
  const HOW2 = /^(by|at|on|from|to|after|before|since|until|date|time|day|month|year|type|kind|statu|status|state|name|id|number|no|code|token|url|uri|link|path|page|view|key|method|mode|count|total|price|amount|sum|size|limit|offset|dir|direction|column|field|sort|only|reason|hash|challenge|secret|index|text|label|title|format|language|locale|version|nonce|signature|address|phone|mail|email|level|range|min|max|percent|rate|button|currency|charset|encoding)$/;
  const WORK2 = 'call|ticket|case|order|task|job|appointment|booking|visit|invoice|receipt|quote|lead|deal|claim|reservation|shipment|delivery|shift|meeting|treatment|refund|payment|contract|repair|parcel|document|reminder|draft', DAY2 = '(shift|day|work ?day|work|break|register|till|drawer|clock|duty|attendance|משמרת|יום|עבודה|קופה|הפסקה|נוכחות)', isWork = (w) => new RegExp(`^(${WORK2})$`).test(w);
  const actIn = (name, value, isTicked) => {
    const all2 = wordsOf(name), from = all2.findIndex((w) => !/^(is|do|auto|also|and|then|should|please|want|btn|chk|cb|p)$/.test(w)), w = from < 0 ? [] : all2.slice(from), [first = '', second = ''] = w, last2 = one(w.at(-1) ?? ''), said = w.join(' '), v = String(value ?? '').trim();
    if (!first || !isOn(value)) return false;
    /* the clock of whoever works there: shift=start, clockIn, on_duty, open_day */
    if (new RegExp(`^(time ?)?${DAY2}$|^punch$|^presence$`).test(said)) return /^(in|out|start|end|begin|finish|stop|open|close|on|כניסה|יציאה|התחלה|סיום)$/i.test(v) && !(v === 'on' && /^(register|day)$/.test(said));
    if (/^(clock|punch|check) (in|out)$|^on (duty|shift)$/.test(said) || new RegExp(`^(start|begin|end|finish|open|close) ${DAY2}$`).test(said)) return isTicked(v);
    if (w.length === 1) return ACTS2.test(first) || (BOTH2.test(first) && isTicked(v));
    if ((/^(set|mark|change|move|update)$/.test(first) && /^(status|state|stage|as)$/.test(second)) || /^save as$|^send (sms|whatsapp|push|fax|message|notification)$/.test(said)) return true;
    if (ACTS2.test(first) || /^(accept|refund|duplicate|clear|convert|finish|complete|begin)$/.test(first)) return !HOW2.test(last2) || last2 === 'id';
    return BOTH2.test(first) && !HOW2.test(last2) && (isTicked(v) || (/^(open|close|start|stop|end|take|hold|release|mark|move|pay|confirm|submit|send)$/.test(first) && isWork(last2)));
  };
  /* { set: { status: 'closed' } }, { update: { ... } }, { deleteOrder: { id: 18 } }: the changes hang on the act. From a day to a day is none */
  const actOver = (l) => isOn(l.value) && l.way.slice(0, -1).some((n) => { const w = wordsOf(n.replace(/^p_/, '')), [first = ''] = w; return (w.length === 1 ? ACTS2.test(first) || /^(set|unset|change|changes|patch|edit|write|save|send)$/.test(first) || /^updates$/.test(first) : ACTS2.test(first) && !HOW2.test(one(w.at(-1)))) && !/^(from|to|gte?|lte?|min|max|after|before|start|end|since|until)$/.test(wordsOf(l.name).join(' ')); });
  /* WHAT STANDS BESIDE A PASSWORD. What remembers, proves and lets somebody in is of the sign-in; "sign in" and the words that join cut a name or a button in its parts, and each part is asked
     whether it does something: start_shift_on_login, "Sign in and clock in". Of a part with "to" nothing follows: it says what for, or where */
  const COMES = /^(device|browser|session|cookie|login|logon|log|logout|signin|signed|logged|password|pass|pwd|username|credential|remember|captcha|recaptcha|csrf|token|term|tos|eula|policy|privacy|condition|agreement|consent|otp|mfa|2fa|totp|passkey|biometric|webauthn|sso|js|fingerprint|human|robot)$/, isCompanion = (w) => w.some((x) => COMES.test(x) || COMES.test(one(x)) || COMES.test(x.replace(/s$/, '')));
  const plainOf1 = (text) => text.replace(/(^| )(clock|punch|check)(in|out)(?= |$)/g, '$1$2 $3').split(' ').filter((x) => x && !/^(my|your|our|the|a|an|new|next|now|today|this|auto|please|is|do|\d+)$/.test(x)), isShift = (said) => /^(clock|punch|stamp) (in|out)$/.test(said) || new RegExp(`^(start|begin|end|finish|stop|open|close|resume|take) (cash )?${DAY2}$|^(close|end|finish) (cash )?${DAY2} (id|no|number)$`).test(said);
  const isDeed = (text) => {
    const w = plainOf1(text), [first = ''] = w, last1 = one(w.at(-1) ?? ''), said = w.join(' ');
    if (isShift(said) || /^check in$|^on (duty|shift)$|^send .*(report|summary|sms|message|notification)$/.test(said)) return true;
    /* "approve 18": one word of an act, and the number says on what */
    if (w.length === 1 && /(^| )\d+( |$)/.test(text) && (ACTS2.test(first) || /^(close|open|accept|confirm|decline|finish|complete|start|ship|book|pay|release|mark)$/.test(first))) return true;
    return w.length > 1 && !isCompanion(w) && (ACTS2.test(first) ? !HOW2.test(last1) : (/^(sign|place)$/.test(first) || BOTH2.test(first)) && isWork(last1));
  };
  /* device_start_shift, tokenCloseOrder: without the words of signing in only the plainest acts are looked for, for "cancel other sessions" is of the sign-in */
  const doesBare = (w) => { const rest = w.filter((x) => !isCompanion([x])), last1 = one(rest.at(-1) ?? ''); return rest.length > 1 && rest.length < w.length && (/^(clock|punch) (in|out)$/.test(rest.join(' ')) || new RegExp(`^(start|begin|end|finish|stop|open|close|resume|take) ${DAY2}$`).test(rest.join(' ')) || ((ACTS2.test(rest[0]) || BOTH2.test(rest[0])) && isWork(last1))); };
  const doesIn = (w) => doesBare(w) || ` ${w.join(' ')} `.replace(/ (log ?(in|on|out)|sign ?(in|on|out)|(logg|sign)ing in)(?= )/g, ' |').replace(/^ (session|auth|user session|credentials?) (?=\S+ \S)/, ' | ').split('|').some((part) => isDeed(part.trim()) || part.split(/ (?:and|then|plus|also|with|after|before|at|on|when|upon|while)(?= )/).some((x) => isDeed(x.trim())));
  /* the same in the languages in which the order of the words is another one: something that is done, and a thing of the work. Some words say both */
  const ABROAD = [['התחל|התחלת|להתחיל|פתח|פתיחת|לפתוח|סגור|סגירת|לסגור|סיים|סיום|לסיים|קח|קבל|קבלת|אשר|אישור|בטל|ביטול|צא|יציאה|חתימה|חתום', 'משמרת|קופה|יום|עבודה|הפסקה|הזמנה|קריאה|תור|משלוח|הגעה|מסמך|חוזה|טופס'], ['beginn\\p{L}*|start\\p{L}*|(er)?öffn\\p{L}*|schließ\\p{L}*|beend\\p{L}*', 'schicht|kasse|pause|dienst|arbeit|arbeitstag'],
    ['commencer|démarrer|débuter|ouvrir|fermer|terminer|prendre', 'service|poste|caisse|journée|pause|commande|équipe'], ['iniciar|empezar|comenzar|abrir|cerrar|terminar|começar|fechar|encerrar|inizi\\p{L}*|apri\\p{L}*|chiud\\p{L}*', 'turno|caja|caixa|cassa|jornada|pausa|pedido'],
    ['начать|открыть|закрыть|завершить', 'смену|кассу|день|заказ'], ['بدء|ابدأ|فتح|إغلاق|إنهاء', 'الوردية|وردية|المناوبة|الدوام|الصندوق']].map((pair) => pair.map((list) => new RegExp(`(^|[^\\p{L}])[והלבو]?ה?(${list})(?![\\p{L}])`, 'iu')));
  const doesAbroad = (text) => { const t = String(text).replace(/_/g, ' ').replace(/(iniciar|inicie|iniciar la) ses(i[oó]n|s[aã]o)/gi, ' '); return /(^|[^\p{L}])ו?ל?(החתמ\p{L}*|החתם|להחתים|כניסה למשמרת|einstempeln|ausstempeln|pointer|fichar|timbrare?)(?![\p{L}])/iu.test(t) || /(^|[^\p{L}])[והלב]{0,2}(אישור|אשר|ביטול|בטל|מחיקה|מחיקת|מחק|סגירה|סגירת|סגור|דחייה|דחיית|דחה|קבלה|קבלת)( (?!ה?(קוד|שלב|תנאים))\p{L}+)? ?[#(]?\d+/u.test(t) || ABROAD.some((pair) => pair.every((x) => x.test(t))); };
  /* the words of a button, or of a field that says what comes next. An address and a token are none */
  const saysDeed = (value) => {
    const t = String(value ?? '').trim(), w = wordsOf(t.replace(/[&+,;]/g, ' and ').replace(/[/|]/g, ' or '));
    return t.length > 2 && t.length < 80 && !/^(https?:|\/)|^\S{30,}$/i.test(t) && (doesIn(w) || ` ${w.join(' ')} `.split(/ or(?= )/).some((part) => isShift(plainOf1(part.trim()).join(' ')) || (/\d/.test(part) && isDeed(part.trim()))) || / (and|then) (pay|buy|order|purchase|approve|subscribe|book|reserve)( now)? $/.test(` ${w.join(' ')} `) || doesAbroad(t));
  };
  const doesBeside = (l) => {
    const words = wordsOf(l.name).map(one), v = String(l.value ?? ''), of1 = (list) => (list.some((w) => PAYS.test(w)) ? 'pay' : list.some((w) => SENDS.test(w)) ? 'send' : null), kind = of1(words);
    if (isForm && !v.trim()) return kind && (words.length === 1 ? /^(send|notify|pay|publish|charge|refund|remind)$/.test(words[0]) : words.some((w) => /^(save|submit|create|add|update|btn|button)$/.test(w))) ? kind : null;
    if (!isOn(l.value)) return null;
    /* it erases, puts away or empties: a yes, or a day on which it did */
    if (words.some((w) => new RegExp(`^(${ERASE}|deleted|erased|removed|trashed|purged|anonymize|anonymise|wipe|clear)$`).test(w)) && !/^(date|reason|note)$/.test(words.at(-1)) && !/\p{L}{2,}\s\p{L}/u.test(v)) return 'erase';
    /* the same in Hebrew, whatever stands before the word */
    if (words.some((w) => /שולם|תשלו|חשבוני|קבלה|קבלות|חיוב|חייב|זיכוי|גבייה/.test(w))) return 'pay';
    if (isYes(v) && words.some((w) => /שלח|שלוח|הודע|סמס|מסרון|תזכור|דיוור|פרסם|פורסם/.test(w))) return 'send';
    if (/^(cvv|cvc|iban)$/.test(words.join(' ')) || / card (number|no|num) /.test(line(words))) return 'pay';
    const first = words.find((w) => !/^(is|do|should|auto|also|and|to|please|want|with|after|before)$/.test(w)) ?? '';
    if (/^(send|resend|notify|remind|charge|pay|refund|publish|invite|broadcast|alert|inform|withdraw|capture)$/.test(first)) return kind;
    if (kind && words.some((w) => /^(create|make|generate|issue|produce|print|trigger|queue|open)$/.test(w))) return kind;
    if (words.some((w) => /^(paid|sent|published|invoiced|charged|refunded|billed|notified|settled)$/.test(w))) return kind;
    if (kind && isYes(l.value) && !words.some((w) => /^(has|verified|confirmed|valid|opt|consent|accept|agree)$/.test(w))) return kind;
    const box = l.way.slice(0, -1).flatMap(wordsOf).map(one).filter((w) => /^(payment|invoice|receipt|charge|refund|transaction|message|notification|reminder|invitation|subscription|תשלום|תשלומים|חשבונית|חשבוניות|קבלה|קבלות|הודעה|הודעות|תזכורת|תזכורות)$/.test(w));
    if (box.length) return of1(box) ?? (/^(הודע|תזכור)/.test(box[0]) ? 'send' : 'pay');
    const said = wordsOf(v).map(one);
    if (words.some((w) => /^(statu|status|state|stage|phase|submit|button|btn|commit|action)$/.test(w)) && said.length < 7) return /שולם|חויב|חשבונית|תשלום|נגבה|זוכה|קבלה/.test(v) ? 'pay' : /נשלח|שלח|פורסם|לשלוח/.test(v) ? 'send' : /deleted|erased|removed|trash|archived|נמחק/i.test(v) && mayBeSomebody(of) ? 'erase' : of1(said);
    if (/^(value|val|new|to)$/.test(words.join(' ')) && said.length < 4 && of1(said)) return of1(said);
    return words.at(-1) === 'type' && said.length === 1 && /^(payment|invoice|receipt|refund|charge)$/.test(said[0]) ? 'pay' : null;
  };
  /* what moves others: the one that is chosen by itself, and a place in a row */
  const moves = (l, makes) => { const words = wordsOf(l.name).map(one); return (words.some((w) => /^(default|primary|main|preferred)$/.test(w)) && isYes(l.value)) || (!makes && String(l.value ?? '').trim() !== '' && l.value !== null && /^(position|rank|sequence|sort|index|ordinal|order|((sort|display|order|list) (order|index|position)))$/.test(words.join(' '))); };
  /* what joins our record to another one, or puts it in the place of it */
  const joins = (l) => isOn(l.value) && /\d/.test(String(l.value)) && wordsOf(l.name).map(one).some((w) => /^(merge|merged|duplicate|duplicated|into|replace|replaced|supersede|superseded|absorb)$/.test(w));
  /* what is written of the customer of a record: the product may write it over somebody who is there */
  const ofGuest = (l) => isOn(l.value) && l.way.flatMap(wordsOf).map(one).some((w) => VISITOR.test(w)) && !fieldOf(l.name).isId && !ABOUT.test(wordsOf(l.name).map(one).at(-1) ?? '');
  /* With an erasing go the number of the record, why, which version, that it is sure, and what a form carries by itself. Anything else may take more with it */
  const goesAlong = (name, value) => {
    const words = line(wordsOf(name)).trim(), v = String(value ?? '').trim();
    if (TELLS.test(name) || /^(reason|note|comment|remark|description|(row |lock )?version|revision|rev|etag|updated at|method|lang|locale|language|utf8|seen|(redirect|return|back)( to| url)?|next|callback( url)?|json|.*(token|csrf|nonce))$/.test(words)) return true;
    if (/^(is )?(confirm|confirmed|confirmation|sure|are you sure)$/.test(words)) return isYes(v) || !/\d/.test(v);
    /* it goes for good, or into the bin: ours either way. "force" may go around a guard, so it is opened by name */
    if (/^(permanent|permanently|soft|hard|post)$/.test(words)) return isYes(v);
    if (words === 'force') return isYes(v) && isNamed({ name, value, way: [name] });
    return /^(submit|commit|button|btn)$/.test(words) && !wordsOf(v).map(one).some((w) => PERSON.test(w) || VISITOR.test(w) || /^(all|and|with|item|everything|ו)$/.test(w));
  };
  /* CLOSED IS THE DEFAULT FOR FIELDS TOO. What a field of our record does is known only of those that keep a value and no more: a text, a sum, a day, a choice out of a small
     list, a mark of urgency. Every word of its name has to be known, and the value has to be of its kind. Whatever else stands there (another record, a customer by a bare number,
     a kind of thing in a value, a yes on something) is held and named, and whoever leads the check opens it by its name after a look at the form or at the code */
  const TEXT = /^(name|title|subject|description|desc|note|comment|text|content|body|summary|remark|detail|reason|memo|caption|headline|heading|instruction|problem|issue|complaint|fault|symptom|answer|question|explanation|observation|topic|agenda|address|street|road|city|town|village|zip|postal|post|postcode|zipcode|house|building|floor|apartment|apt|entrance|country|region|province|county|district|area|neighborhood|neighbourhood|first|last|middle|full|family|given|display|nick|nickname|short|long|surname|lastname|firstname|fullname|birthday|birth|dob|gender|age|occupation|profession|language|lang|locale|placeholder|notice|quote|message|שם|פרטי|משפחה|כותרת|נושא|תיאור|תאור|הערה|הערות|פירוט|סיבה|טקסט|תוכן|כתובת|רחוב|עיר|מיקוד|בית|קומה|דירה|בעיה|תקלה|שאלה|תשובה)$/;
  const AMOUNT = /^(price|cost|sum|total|subtotal|amount|net|gross|tax|vat|discount|rate|percent|percentage|fee|budget|quantity|qty|count|size|length|width|height|depth|weight|volume|area|km|kilometer|kilometre|mileage|odometer|hour|minute|duration|estimate|estimated|planned|actual|expected|capacity|room|year|month|week|priority|severity|urgency|importance|level|score|version|revision|latitude|longitude|lat|lng|lon|min|max|minimum|maximum|age|zip|postal|post|postcode|zipcode|house|building|floor|apartment|apt|entrance|rating|position|rank|order|sort|index|sequence|agorot|agora|cent|penny|pence|nis|ils|usd|eur|gbp|מחיר|סכום|כמות|קילומטר|קילומטראז|שנה|עדיפות|דחיפות|מעמ|הנחה|מיקוד|קומה|דירה)$/;
  const CHOICE = /^(type|kind|category|statu|status|state|stage|phase|color|colour|currency|source|format|theme|fuel|gear|transmission|make|maker|model|brand|manufacturer|style|shape|material|tag|label|icon|unit|priority|severity|urgency|importance|level|size|סוג|קטגוריה|סטטוס|מצב|שלב|צבע|דגם|יצרן|מקור|תגית|תגיות|עדיפות|דחיפות)$/;
  const OFLIST = /^(tag|label|category|color|colour|currency|country|city|region|area|language|unit|brand|make|maker|model|manufacturer|reason|source|severity|priority|urgency|fuel|gear|size|gender|topic|tax|vat|קטגוריה|תגית|תגיות|צבע|דגם|יצרן|עיר|סיבה|עדיפות|דחיפות)$/;
  const FLAG = /^(urgent|important|critical|private|internal|confidential|favorite|favourite|starred|flagged|included|exempt|taxable|optional|required|consent|opt|marketing|agree|agreed|accept|accepted|term|policy|allday|done|checked|warranty|דחוף|דחופה|חשוב|פרטי|פנימי)$/, FILLS = /^(is|has|the|a|of|for|in|per|and|or|all|day|extra|additional|general|home|work|office|own|p|txt|frm)$/;
  const WHEN = /^(date|time|datetime|timestamp|day|at|on|from|to|start|started|end|ended|begin|until|till|due|deadline|created|updated|modified|opened|closed|scheduled|finished|expected|planned|valid|expiry|expire|arrival|departure|when|birth|birthday|dob|תאריך|שעה|יום|מתאריך|עד)$/;
  const STEP = /^(open|opened|new|closed|close|done|finished|finish|completed|complete|progress|in|processing|working|started|doing|todo|to|do|waiting|wait|pending|hold|on|paused|draft|planned|cancelled|canceled|cancel|rejected|resolved|solved|ready|review|low|medium|high|normal|פתוח|פתוחה|חדש|חדשה|סגור|סגורה|בטיפול|בעבודה|ממתין|ממתינה|בהמתנה|הושלם|הושלמה|הסתיים|הסתיימה|בוטל|בוטלה|טיוטה|מוכן|מוכנה|טופל|טופלה)$/;
  const CHANNEL = /^(sms|mail|email|whatsapp|message|push|telegram|fax|letter|phone|broadcast|webhook|script|import|public|published|everyone)$/, GENERIC = /^(value|val|new|to|data|id|)$/;
  const WHICHKIND = /^(module|model|entity|table|class|object|resource|collection|doctype|sobject|typename|type name|object type|entity type|record type|resource type|view|form|page|option|controller|tab|dataset)$/;
  const CARRIED = /^((view ?state|view ?state ?(generator|encrypted)|event ?(validation|target|argument)|last ?focus|scroll ?position ?[xy]|form ?(key|id|build id|type)|client ?mutation ?id|request ?id|trace ?id|idempotency ?key|captcha|g recaptcha response|honeypot|(wp )?http referer|locale|lang|format|_|v|t|ts|api version|pretty|include|expand|embed|field|populate|per page|sort|depth|output|returning|prefer|x requested with)|)$/;
  const labelOf = (l) => (GENERIC.test(wordsOf(l.name).join(' ')) && l.way.length > 1 ? l.way.slice(-2).join('.') : l.name) || nameOf(parts.at(-1) ?? '');
  const plainName = (text) => wordsOf(text).join(' ');
  /* the number of a record, and the kind of a thing, are opened one by one: another number there is another record, of somebody who is there */
  const isSecret = (l) => wordsOf(l.name).some((w) => /^(pass|password|passwd|passcode|pwd|pin|secret|token|otp|credential)s?$/.test(w)) || /(api|secret|access|private|license) ?key$/.test(plainName(l.name));
  const withValue = (l) => !isSecret(l) && (WHICHKIND.test(plainName(l.name)) || (/\d/.test(String(l.value ?? '')) && !/\s/.test(String(l.value).trim()) && !DAY.test(String(l.value).trim())));
  const isNamed = (l) => (place.fields ?? []).some((f) => { const at = f.indexOf('='), name = plainName(at < 0 ? f : f.slice(0, at)); return [plainName(l.name), plainName(labelOf(l))].includes(name) && (at < 0 ? !withValue(l) : f.slice(at + 1).trim().toLowerCase() === String(l.value).trim().toLowerCase()); });
  /* What no name opens: the number of a record that is not ours, and a value that pays, sends, runs something, shows it to everybody or puts a person away. A name says where
     something is written and not what: "status" that was looked up for "waiting" says nothing of "inactive" */
  /* a worker who is a test person of the check, named with their number by whoever leads it: never a customer, and never a thing */
  const isOurPerson = (l) => { const kind = fieldOf(l.name).kind; return !isVisitor(kind) && !THING.test(kind.split(' ').at(-1)) && (place.people ?? []).some((f) => { const at = f.indexOf('='); return at > 0 && plainName(f.slice(0, at)) === plainName(l.name) && f.slice(at + 1).trim() === String(l.value ?? '').trim(); }); };
  const canOpen = (l) => {
    const v = String(l.value ?? '').trim(), name = wordsOf(labelOf(l)).map(one).filter((w) => !GENERIC.test(w)), end = name.at(-1) ?? '', said = wordsOf(v).map(one);
    if (isSecret(l)) return true;
    /* where a record stands: opened with its very number */
    if (INSIDE.test(fieldOf(l.name).kind.split(' ').at(-1)) && !/^(company|account)$/.test(fieldOf(l.name).kind.split(' ').at(-1)) && /^[\w-]{1,40}$/.test(v)) return true;
    /* one out of a list of choices, or a name that we gave: also with its very value alone */
    const chosen = fieldOf(l.name).kind.split(' ').at(-1), isChoice = (w) => CHOICE.test(w) || OFLIST.test(w) || /^(folder|section|column|calendar|term|group|station|bay|sku|barcode|slug|reference)$/.test(w);
    if (!(fieldOf(l.name).isId ? isChoice(chosen) : isChoice(end)) && (fieldOf(l.name).isId || (withValue(l) && !WHICHKIND.test(plainName(l.name)) && !AMOUNT.test(end)))) return false;
    if (said.some(BAD) || /שולם|חויב|חשבונית|תשלום|נגבה|זוכה|קבלה|נשלח|שלח|פורסם|לשלוח/.test(v)) return false;
    if (name.some((w) => /^(macro|script|workflow|automation|trigger|hook|webhook|callback|command|job)$/.test(w))) return false;
    if (end === 'method' && /^(card|credit|cash|transfer|check|cheque|bit|paypal|wallet|terminal)$/.test(said.at(-1) ?? '')) return false;
    if (SHOWN.test(of.split(' ').at(-1)) && (said.some((w) => /^(active|published|public|live|visible|online|future|scheduled|enabled)$/.test(w)) || (isYes(v) && name.some((w) => /^(active|published|public|live|visible|online|enabled)$/.test(w))))) return false;
    return !(mayBeSomebody(of) && (said.some((w) => /^(inactive|disabled|archived|deleted|blocked|suspended|former|removed|closed|terminated)$/.test(w))
      || (isYes(v) ? name.some((w) => /^(inactive|disabled|archived|deleted|blocked|suspended|removed|hidden)$/.test(w)) : !isOn(l.value) && name.some((w) => /^(active|enabled|current|valid|פעיל|פעילה)$/.test(w)))));
  };
  const SHOWN = /^(product|post|article|collection|listing|banner|announcement|news|page)$/;
  const BAD = (w) => PAYS.test(w) || SENDS.test(w) || CHANNEL.test(w);
  const keepsOnly = (l, makes) => {
    const v = String(l.value ?? '').trim(), own1 = wordsOf(l.name).map(one), generic = GENERIC.test(own1.join(' '));
    const over = generic ? [...l.way.slice(0, -1)].reverse().find((w) => !BOX.test(one(w.toLowerCase())) && !GENERIC.test(one(w.toLowerCase()))) ?? (inPath.length && !isNo(parts.length - 1) ? nameOf(parts.at(-1)) : '') : '';
    const words = generic && over ? wordsOf(over).map(one) : own1, end = words.at(-1) ?? '';
    const told1 = words.join(' ');
    if (!isOn(l.value)) {
      /* a no on what keeps quiet is a yes on what speaks; and a person who is made inactive is put away */
      if (v === '' || /^(null|undefined|none)$/i.test(v)) return true;
      if (words.some((w) => /^(silent|silently|mute|muted|skip|suppress|quiet|dont|without|dry|draft|hidden|private|internal|confidential)$/.test(w))) return false;
      return !(words.some((w) => /^(active|enabled|current|valid|פעיל|פעילה)$/.test(w)) && mayBeSomebody(of));
    }
    if ((TELLS.test(l.name) && (l.name.toLowerCase() !== 'method' || wordsOf(v).some((w) => DOES.test(w)))) || (l.asked && l.name === 'page' && /^\d+$/.test(v))) return true;
    /* the button that saves, by itself or with what comes next on the screen */
    if (isForm && /^(save|submit|create|add|update|btn|button|commit|ok)( |$)/.test(told1) && !own1.some((w) => BAD(w) || VISITOR.test(w) || PERSON.test(w)) && !wordsOf(v).map(one).some(BAD) && (/^(1|true)$/.test(v) || /^\p{L}[\p{L} ]{0,30}$/u.test(v))) return true;
    if (!/^\w+:\/\//.test(v) && (CARRIED.test(own1.join(' ')) && l.name !== '' && !(l.name === 'id') || (goesAlong(l.name, l.value) && own1.join(' ') !== 'method'))) return true;
    if (/^\w+:\/\//.test(v) || /^\/[\w-]+\//.test(v)) return false;
    const same1 = sentIds.filter((e) => e.name === l.name && e.v === v.replace(/^eq\./, ''));
    if (same1.length && !same1.some((e) => foreign.includes(e))) return true;
    if (isOurs(v)) return true;
    const isDay = DAY.test(v) || /^\d{1,2}:\d{2}(:\d{2})?( ?[ap]m)?$/i.test(v) || /^\d{4}-\d{2}(-\d{2}T.*)?$/.test(v) || (/^1[5-9]\d{8}(\d{3})?$/.test(v) && WHEN.test(end));
    const field = fieldOf(l.name), listed = field.isId && !generic ? field.kind.split(' ').at(-1) : generic && field.isId ? end : null;
    if (listed !== null && !place.mark?.includes(v)) return OFLIST.test(listed)
      /* where a new record stands, and what a quote is asked for: neither moves anything */
      || (makes && /^(branch|store|shop|warehouse|location|site|department|workspace|org|organization|organisation)$/.test(listed))
      || (makes && /(^| )(quote|quotation|estimate|offer|proposal|draft|template|wishlist)$/.test(of) && /^(product|item|service|variant|part)$/.test(listed));
    /* our own mark stands in it: a short text of ours, whatever the product calls the field */
    if (place.mark && v.includes(place.mark) && v.length <= 200 && !/[\n<>{}=;]/.test(v)) return !WHICHKIND.test(told1);
    const about = (w) => TEXT.test(w) || AMOUNT.test(w) || CHOICE.test(w) || FLAG.test(w) || FILLS.test(w) || VISITOR.test(w) || nouns.has(w) || BOX.test(w);
    /* yes to being written to is asked of the check's own customer; the code of a colour says how a thing is; the first digits of a phone */
    if (isYes(v) && (words.some((w) => /^(consent|opt|optin)$/.test(w)) || words[0] === 'has')) return true;
    if (/^(code|no|number)$/.test(end) && describes(words)) return true;
    if (/^(code|no|num|number)$/.test(end) && /^(zip|postal|post|area|country|dial|city|house|street|building|apartment|apt|floor)$/.test(words.at(-2) ?? '')) return /^[+\w -]{1,12}$/.test(v);
    if (knows(l.name) && ABOUT.test(end) && !isYes(v)) return true;
    if (/^pay(ment)? (method|term|type)$/.test(told1) && /^[\p{L}\d][\p{L}\d _+-]{0,30}$/u.test(v) && !/\d{4}/.test(v)) return true;
    /* a short word of code that says what is done: "SendSms" */
    if (/^\S+$/.test(v) && wordsOf(v).length > 1 && wordsOf(v).map(one).some((w) => PAYS.test(w) || SENDS.test(w))) return false;
    if (isDay) return words.length > 0 && words.every((w) => about(w) || WHEN.test(w));
    if (WHICHKIND.test(told1) || !words.length) return false;
    /* claimType, closedReason, workerName: a word that is read, whatever stands before it */
    if (!words.every(about)) return /^(name|title|note|description|reason|comment|remark|type|color|colour|size|category|source|language|format)$/.test(end) && /\p{L}/u.test(v) && !isYes(v) && !words.some((w) => BAD(w) || new RegExp(`^(${ERASE}|template|duplicate|file|event|class|table|model|entity)$`).test(w)) && !wordsOf(v).map(one).some(BAD);
    if (typeof l.value === 'boolean' || /^(true|yes|on|y|כן)$/i.test(v)) return words.some((w) => FLAG.test(w));
    if (words.some((w) => FLAG.test(w)) && v === '1') return true;
    if (/^(statu|status|state|stage|phase|סטטוס|מצב|שלב)$/.test(end)) return /\p{L}/u.test(v) && wordsOf(v).every((w) => STEP.test(w));
    if (/^-?[\d.,]+ ?(%|₪|\$|€)?$/.test(v)) return AMOUNT.test(end) || OFLIST.test(end);
    if (CHOICE.test(end)) return (/^(source|מקור)$/.test(end) || !wordsOf(v).map(one).some(BAD)) && wordsOf(v).length < 7;
    /* a number of a record in a field that is a text by its name: "18", "CALL-18" */
    if (/^[\w-]*\d[\w-]*$/.test(v) && !/\s/.test(v) && !TEXT.test(end)) return false;
    return TEXT.test(end) || AMOUNT.test(end);
  };
  const alsoGoes = leaves.some((l) => isOn(l.value) && !goesAlong(l.name, l.value) && !sentIds.some((e) => e.name === l.name && e.v === String(l.value).trim().replace(/^eq\./, '') && !foreign.includes(e)));
  const root = line([...wordsOf(parts.at(-1) ?? '').slice(-1)]).trim();
  /* what a record of ours is known by later: the names that it was given, and whether a day of its making was sent with it, which then proves nothing */
  const names1st = leaves.filter((l) => typeof l.value === 'string' && l.value.trim() && NAMED.test(wordsOf(l.name).map(one).at(-1) ?? '')).map((l) => l.value.trim());
  const CAME = /^(created|create|creation|opened|registered|registration|joined|since|added|inserted)$/, dated = leaves.some((l) => wordsOf(l.name).some((w) => CAME.test(w)));
  const isId = (k) => /^_?(uu)?id$|^pk$/i.test(k) || (root && new RegExp(`^${root}_?id$`, 'i').test(k));
  /* the number was written down under the list of its own kind: a shop that came with an item is no item */
  const itself = (m) => m.id && (!m.key || same(kindOf(m), lastKind(m.path.split('/').filter((p) => !isNumber(p)))));
  const exact = mine.find((m) => itself(m) && here === `${m.path}/${m.id}` && !query.some(([k]) => /(^|[_a-z])ids?$/i.test(k) && !sentIds.some((e) => e.name === k && ofParent(e))));
  const byQuery = picked.length === 1 && isId(picked[0][0]) ? mine.find((m) => itself(m) && here === m.path && [String(m.id), `eq.${m.id}`].includes(picked[0][1])) : null;
  const under = pathIsMine ? mine.find((m) => itself(m) && here.startsWith(`${m.path}/${m.id}/`)) : null;
  /* the act may stand before the number: /calls/delete/31 */
  const flipped = !under && inPath.length === 1 && isNo(parts.length - 1) && !kindIn(parts.at(-2) ?? '') && has(ERASE, line(wordsOf(nameOf(parts.at(-2) ?? '')))) && wordsOf(nameOf(parts.at(-2))).every((w) => has(ERASE, ` ${w} `) || DOES.test(w) && !/^(all|bulk|batch|many|multiple|mass)$/.test(w)) ? mine.find((m) => itself(m) && here === `${m.path}/${parts.at(-2)}/${m.id}`) : null;
  const verbOnly = under && here.slice(`${under.path}/${under.id}/`.length).split('/').length === 1 && has(ERASE, last) && wordsOf(nameOf(parts.at(-1))).every((w) => has(ERASE, ` ${w} `) || isOf(under, one(w)) || /^(it|this|now|force|hard|soft|permanently|forever|confirm)$/.test(w));
  /* to erase: no other number goes along, whatever it is called, and nothing else that is asked for */
  const alone = !unclear && !sweeps && !elsewhere && !alsoGoes && !foreign.some((e) => !goesAlong(e.name, e.v));
  /* where every act has an address of its own the number is in what is sent: { repairId: 17 }. What it is the number of is named by the act */
  const target = ours.find((e) => e.kind === of);
  const bodyIsMine = alone && (method === 'POST' || (method === 'DELETE' && mine.some((m) => here === m.path))) && ours.filter((e) => e.kind === of).length === 1 && !asked.action && !inPath.length && (!isGraph || (written.length === 1 && !unnamed)) && !told.length && !!target;
  /* when only the record around it is named, nobody knows what goes: the customer of the call is not the call */
  const byBody = bodyIsMine ? whose(target.v, target.kind) : null;
  const named = exact ?? byQuery ?? (verbOnly ? under : null) ?? flipped ?? null, goes = alone ? named : null;
  /* What was erased cannot be brought back. A person may have been there under a phone that nobody found: they are erased only when they surely came into being after the act */
  const THING = /^(call|ticket|order|task|subtask|note|comment|line|item|quote|quotation|estimate|offer|proposal|project|job|case|issue|request|appointment|meeting|event|booking|reservation|visit|product|variant|part|car|vehicle|bike|asset|equipment|tool|room|table|file|document|doc|attachment|image|photo|picture|draft|template|list|wishlist|tag|label|category|folder|board|card|column|step|repair|inspection|report|expense|shift|slot|deal|opportunity|page|post|article|address|checklist|service|package|delivery|shipment|route|entry|record|row|class|course|lesson|exam|incident|defect|bug|story|sprint|milestone|goal|todo|reading|measurement|sample|form|review|link|bookmark|menu|dish|recipe|meal|device|machine|treatment|session|log|plan|schedule|activity|material|supply|stock|location|site|area|zone|dress|garment|work|thing|קריאה|קריאות|הזמנה|הזמנות|משימה|משימות|פנייה|פניות|הערה|הערות|שורה|שורות|פריט|פריטים|מוצר|מוצרים|תיק|תיקים|תור|תורים|פגישה|פגישות|הצעה|הצעות|רכב|רכבים|מסמך|מסמכים)$/;
  const mayBeSomebody = (kind) => isPerson(kind) || !THING.test(kind.split(' ').at(-1));
  const gone = (record) => (mayBeSomebody(kindOf(record)) && !record.fresh ? say(false, 'unsure') : say(true, 'own', { record, erases: true }));

  /* what was made by /calls/new, /calls/create or /calls/add.php stands under /calls */
  const listOf = (at) => { const list = at.split('/').filter(Boolean), n = list.findLastIndex((p) => !isNumber(p) && kindIn(p)); return n >= 0 && n < list.length - 1 && !list.slice(n + 1).some(isNumber) ? `/${list.slice(0, n + 1).join('/')}` : at; };
  /* WHAT AN ANSWER SAYS OF A RECORD. Whatever its dress, it is brought into one plain form first: the number, and the texts and the days that are told of the thing itself, each with
     the words that name it. Three questions are asked of that form alone: which one is it, whose name does it carry, and when did it come into being */
  const ONEDAY = 86400000, isBox = (v) => !!v && typeof v === 'object' && !Array.isArray(v), isValue = (v) => ['string', 'number'].includes(typeof v) && v !== '';
  const HEBREW = Object.create(null);
  for (const [en, he] of Object.entries({ name: 'שם', customer: 'לקוח לקוחה לקוחות', patient: 'מטופל מטופלת', guest: 'אורח אורחת', tenant: 'דייר דיירת שוכר שוכרת', student: 'תלמיד תלמידה', subject: 'נושא', title: 'כותרת', description: 'תיאור תאור פירוט מהות', problem: 'תקלה בעיה', note: 'הערה הערות', first: 'פרטי', last: 'משפחה אחרון אחרונה',
    opened: 'נפתח נפתחה פתיחה', created: 'נוצר נוצרה יצירה', joined: 'הצטרף הצטרפה הצטרפות', registered: 'נרשם נרשמה הרשמה', received: 'התקבל התקבלה קליטה', since: 'מאז', date: 'תאריך בתאריך מתאריך מועד', time: 'שעה בשעה', updated: 'עודכן עודכנה עדכון', by: 'עי', call: 'קריאה קריאות', order: 'הזמנה הזמנות', appointment: 'תור תורים', visit: 'ביקור ביקורים', repair: 'תיקון תיקונים', job: 'עבודה', number: 'מספר מס', new: 'חדש חדשה', card: 'כרטיס', edit: 'עריכה עריכת', technician: 'טכנאי טכנאית', worker: 'עובד עובדת', phone: 'טלפון נייד', garage: 'מוסך', branch: 'סניף', business: 'עסק' })) for (const w of he.split(' ')) HEBREW[w] = en;
  const GLUED = /^(first|last|full|display|nick|middle|family|given|user|customer|client|patient|guest|contact|creation|created|create|updated|update|modified|inserted|insert|opened|opening|open|entry|registered|registration|reg|received|joined|added|changed|post|birth|due|start|end|visit|order|call|ticket|booking|date|time)(name|date|time|datetime|timestamp|at|on|day|title|created|updated|added|opened|modified|registered|visit|login|seen|order)$/;
  const NAMEWORD = /^(name|title|subject|label|caption|headline|heading)$/;
  /* the words of a field or of a label: createdAt, created-at, createdate and "תאריך פתיחה" are the same, and what is named stands last */
  const saidIn = (name) => {
    let turned = false;
    const words = wordsOf(name).flatMap((w) => { const he = HEBREW[w] ?? HEBREW[w.replace(/^ה/, '')]; if (he) turned = true; return he ?? GLUED.exec(w)?.slice(1, 3) ?? (w === 'surname' ? ['last', 'name'] : /^(\p{L}{3,})(name|title)$/u.exec(w)?.slice(1, 3)) ?? w; }).map(one);
    return turned ? [...words.filter((w) => !NAMEWORD.test(w)), ...words.filter((w) => NAMEWORD.test(w))] : words;
  };

  /* When it was, in any form in which a product writes it: the first and the last moment that it may mean, and whether it says its zone. Nobody filled in a day before 1971 */
  const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'], HEMONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
  const UNITS = [[1000, /^(s|sec|second|שניות|שנייה|שניה)$/], [60000, /^(m|min|minute|דקה|דקות)$/], [3600000, /^(h|hr|hour|שעה|שעות|שעתיים)$/], [ONEDAY, /^(d|day|יום|ימים|יומיים)$/], [7 * ONEDAY, /^(w|week|שבוע|שבועות|שבועיים)$/], [30 * ONEDAY, /^(mo|month|חודש|חודשים|חודשיים)$/], [365 * ONEDAY, /^(y|yr|year|שנה|שנים|שנתיים)$/]];
  const dayOf = (v, deep = 0) => {
    const FROM = Date.UTC(1971, 0, 2), span = (from, to) => ({ from, to, bases: [], whole: true });
    const whole = (list) => { const bases = list.filter((t) => t >= FROM); return bases.length ? { from: Math.min(...bases) - ONEDAY / 2, to: Math.max(...bases) + 1.5 * ONEDAY, bases, whole: true } : null; };
    const exact = (t) => { if (!(t >= FROM)) return null; const d = new Date(t); return t % ONEDAY === 0 || !(d.getHours() || d.getMinutes() || d.getSeconds() || d.getMilliseconds()) ? whole([t]) : { from: t, to: t, bases: [t], sure: true, wide: 0 }; };
    /* a clock of a zone that is not told */
    const clockOf = (days, at, wide) => { if (at === null || at === 0) return whole(days); const bases = days.map((t) => t + at).filter((t) => t >= FROM); return bases.length ? { from: Math.min(...bases) - ONEDAY / 2, to: Math.max(...bases) + wide + ONEDAY / 2, bases, wide } : null; };
    const day = (y, m, d) => (y > 1970 && y < 2200 && m > 0 && m < 13 && d > 0 && d < 32 ? Date.UTC(y, m - 1, d) : NaN), real = (list) => list.filter((t) => !Number.isNaN(t));
    if (Array.isArray(v)) return v.length > 2 && v.length < 8 && v.every(Number.isInteger) && real([day(v[0], v[1], v[2])]).length ? clockOf([day(v[0], v[1], v[2])], v.length > 3 ? ((v[3] * 60 + (v[4] ?? 0)) * 60 + (v[5] ?? 0)) * 1000 : null, v.length > 5 ? 1000 : 60000) : null;
    if (isBox(v)) {
      if (deep > 2 || Object.keys(v).length > 12) return null;
      const s = v._seconds ?? v.seconds ?? v.epochSecond;
      if (typeof s === 'number' && s > 1e6) return exact(s * 1000);
      if (typeof v.year === 'number') return dayOf([v.year, v.monthValue ?? v.month, v.dayOfMonth ?? v.day ?? 1, ...(typeof v.hour === 'number' ? [v.hour, v.minute ?? 0, v.second ?? 0] : [])]);
      const all = Object.entries(v).filter(([k]) => /^(\$date|\$numberLong|date|iso|raw|value|utc|timestamp|date_?time|at|time|epoch|human|formatted|display|text|local)_?(time|utc|local|iso|8601|value|string|str|text|ms|millis|seconds|formatted|diff)?$/i.test(k)).map(([, x]) => dayOf(x, deep + 1)).filter(Boolean);
      const best = all.find((d) => d.sure) ?? all.find((d) => !d.whole) ?? all.sort((a, b) => a.to - a.from - b.to + b.from)[0] ?? null;
      return best && !best.sure && !best.whole && /^(UTC|GMT|Z)$/i.test(String(v.timezone ?? v.tz ?? v.zone ?? '')) ? exact(best.bases[0]) : best;
    }
    if (!isValue(v)) return null;
    const s = String(v).trim();
    if (!s || s.length > 160) return null;
    if (/^\d+(\.\d+)?$/.test(s)) {
      const n = Number(s), cut = /^((?:19|20)\d\d)(\d\d)(\d\d)(?:(\d\d)(\d\d)(\d\d))?$/.exec(s);
      if (cut && real([day(Number(cut[1]), Number(cut[2]), Number(cut[3]))]).length) return clockOf([day(Number(cut[1]), Number(cut[2]), Number(cut[3]))], cut[4] ? ((Number(cut[4]) * 60 + Number(cut[5])) * 60 + Number(cut[6])) * 1000 : null, 1000);
      if (n > 1970 && n < 2200) return Number.isInteger(n) ? span(Date.UTC(n, 0, 1) - ONEDAY / 2, Date.UTC(n + 1, 0, 1) + ONEDAY / 2) : null;
      return n >= 1e18 ? exact(n / 1e6) : n >= 6e17 ? clockOf([0], (n - 621355968e9) / 1e4, 1000) : n >= 1e14 ? exact(n / 1e3) : n >= 1e11 ? exact(n) : n >= 1e8 ? exact(n * 1000) : null;
    }
    const net = /^\\?\/Date\((-?\d+)([+-]\d{4})?\)\\?\/$/.exec(s);
    if (net) return exact(Number(net[1]));
    const z = /(\d{4})-(\d\d)-(\d\d)[T ](\d\d):(\d\d)(?::(\d\d)(?:[.,](\d{1,3})\d*)?)? ?(Z|UTC|GMT|[+-]\d\d(?::?\d\d)?)(?![\d:])/i.exec(s);
    if (z) { const off = /^([+-])(\d\d):?(\d\d)?$/.exec(z[8]); return exact(day(Number(z[1]), Number(z[2]), Number(z[3])) + ((Number(z[4]) * 60 + Number(z[5])) * 60 + Number(z[6] ?? 0)) * 1000 + Number((z[7] ?? '0').padEnd(3, '0')) - (off ? (off[1] === '-' ? -1 : 1) * (Number(off[2]) * 60 + Number(off[3] ?? 0)) * 60000 : 0)); }
    if (/\d\d:\d\d(:\d\d)? (GMT|UTC|[+-]\d{4})/.test(s)) { const t = Date.parse(s.replace(/\(.*\)/, '')); if (t) return exact(t); }
    const words = s.toLowerCase().match(/\p{L}+|\d+/gu) ?? [], now = Date.now();
    const unitOf = (w) => UNITS.find(([, is]) => is.test(one(w)) || is.test(w))?.[0];
    const back = /\bago\b/i.test(s) ? words : words.includes('לפני') ? words.slice(words.indexOf('לפני') + 1) : null;
    if (back) {
      const at = back.findIndex((w) => unitOf(w)), n = Number(back[at - 1]) || (/(יים)$/.test(back[at] ?? '') || back[at - 1] === 'two' ? 2 : /^(few|several|כמה|מספר)$/.test(back[at - 1] ?? '') ? 3 : 1), unit = unitOf(back[at] ?? '');
      return unit ? span(now - (n + 1) * unit, now - (n > 1 ? n - 0.5 : 0.7) * unit) : null;
    }
    if (words.some((w) => /^(yesterday|אתמול)$/.test(w))) return span(now - 2 * ONEDAY, new Date(now).setHours(0, 0, 0, 0));
    const clock = /(?:^|[T ,\u00a0])(\d\d?):(\d\d)(?::(\d\d))?(?:[.,]\d+)?\s*(?:([ap])\.?m\b)?/i.exec(s), hour = clock ? (Number(clock[1]) % (clock[4] ? 12 : 24)) + (/p/i.test(clock[4] ?? '') ? 12 : 0) : 0, at = clock ? ((hour * 60 + Number(clock[2])) * 60 + Number(clock[3] ?? 0)) * 1000 : null, wide = clock?.[3] ? 1000 : 60000;
    const iso = /(?<!\d)(\d{4})[-/.](\d\d?)[-/.](\d\d?)(?!\d)/.exec(s), three = /(?<![\d.])(\d\d?)([-/.])(\d\d?)\2(\d{4}|\d\d)(?!\d)/.exec(s);
    if (iso) return clockOf(real([day(Number(iso[1]), Number(iso[2]), Number(iso[3]))]), at, wide);
    if (three) { const [a, b, y] = [three[1], three[3], three[4]].map(Number), full = y < 100 ? 2000 + y : y; return clockOf(real([day(full, b, a), day(full, a, b), ...(y < 100 ? [day(2000 + a, b, y)] : [])]), at, wide); }
    const monthOf = (w) => { const en = w.length > 2 ? MONTHS.findIndex((m) => m.startsWith(w)) : -1; return en >= 0 ? en : HEMONTHS.findIndex((m) => m === w || (/^[בלמה]/.test(w) && m === w.slice(1))); };
    const inWords = words.findIndex((w) => monthOf(w) >= 0), year = words.map(Number).find((n) => n > 1970 && n < 2200) ?? (inWords > 0 && /^\d\d$/.test(words[inWords + 1] ?? '') && /^\d\d?$/.test(words[inWords - 1]) ? 2000 + Number(words[inWords + 1]) : null);
    if (inWords >= 0 && year) {
      const m = monthOf(words[inWords]), d = [words[inWords - 1], (words[inWords + 1] ?? '')].map(Number).find((n) => n > 0 && n < 32);
      return d ? clockOf([day(year, m + 1, d)], at, wide) : span(Date.UTC(year, m, 1) - ONEDAY / 2, Date.UTC(year, m + 1, 1) + ONEDAY / 2);
    }
    return year && s.length <= 40 && words.filter((w) => /\d/.test(w)).length === 1 ? span(Date.UTC(year, 0, 1) - ONEDAY / 2, Date.UTC(year + 1, 0, 1) + ONEDAY / 2) : null;
  };
  /* The days that this request sent: whatever the product shows of them later was typed, and is no word of the product */
  const typedDays = [...new Set(leaves.map((l) => l.value).filter((v) => (typeof v === 'number' ? v > 1e11 : typeof v === 'string' && v.length <= 40 && (/\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}/.test(v) || /^\d{13}$/.test(v))) && dayOf(v)))].slice(0, 50);
  const wasTyped = (d, days) => (days ?? []).some((v) => {
    const t = dayOf(v);
    if (!t || (t.whole && !d.whole)) return false;
    if (!t.bases.length || !d.bases.length) return t.from === d.from && t.to === d.to;
    return t.bases.some((a) => d.bases.some((b) => (t.whole || d.whole ? Math.abs(a - b) <= 1.5 * ONEDAY : Math.abs(a - b) <= 14 * 3600000 && Math.min(Math.abs(a - b) % 1800000, 1800000 - (Math.abs(a - b) % 1800000)) <= 60000)));
  });
  /* Before the act: also a clock without a zone, when no zone in the world makes it the moment of the act. The moment of the act: a clock without a zone only
     where every zone that it may be of, that of the world and that of this place, says so or says that it is still to come */
  const isBefore = (d, m, stamped) => {
    const since = m.since ?? Date.now() - ONEDAY, slack = m.loose || !m.since ? ONEDAY : 120000;
    return d.to < since - slack || (!!stamped && slack < ONEDAY && !d.sure && !d.whole && d.bases.every((t) => (((t - since + 120000) % 1800000) + 1800000) % 1800000 > 420000 + d.wide));
  };
  const isAct = (d, m, world) => {
    if (!m.since || m.loose || d.whole) return false;
    const near = (t) => t >= m.since - 120000 && t <= m.since + 300000 + d.wide;
    if (d.sure || world) return d.bases.some(near);
    return d.bases.some((t) => { const local = t + new Date(t).getTimezoneOffset() * 60000; return local !== t && [t, local].some(near) && [t, local].every((x) => x >= m.since - 120000); });
  };
  /* What a day is of, by its name: of the making (a stamp of the product, or a word that is also typed), of a change, of what happened to it; of something else, which says nothing; or nobody knows */
  const STAMP = /^(created|create|creation|inserted|insert|registered|registration|register|reg|signup)$/, MADE = /^(created|create|creation|made|inserted|insert|registered|registration|register|reg|signup|joined|join|added|add|entered|entry|received|reception|intake|opened|open|opening|submitted|submission|booked|reserved|placed|logged|reported|posted|published|issued|enrolled|enrollment|imported|recorded|since)$/;
  const CHANGED = /^(updated|update|upd|modified|modification|modify|changed|change|edited|edit|touched|saved|write|written)$/, CLOCK = /^(date|at|on|time|day|datetime|timestamp|ts|dt|when)$/, FILLED = /^(date|at|on|time|day|datetime|timestamp|ts|dt|when|utc|gmt|iso|local|sys|system|db|row|record|post|unix|epoch|ms|sec|second|human|formatted|text|str|string|the|in|of|original|originally|initial|initially|member|customer|client|was|is)$/;
  const PLANNED = /^(due|birth|birthday|dob|born|start|started|begin|end|ended|finish|until|till|to|from|valid|validity|expiry|expire|expired|expiration|scheduled|schedule|planned|plan|target|deadline|next|warranty|guarantee|insurance|licen[sc]e|test|tested|manufactured|manufacture|production|produced|built|purchase|purchased|bought|road|contract|agreement|effective|anniversary|hire|hired|employment|policy|price|period|month|year|arrival|departure|check|checkin|checkout|event|delivery|expected|estimated|promised)$/;
  const WORLD = /^(car|vehicle|motorcycle|bike|truck|trailer|boat|pet|animal|device|equipment|machine|asset|property|apartment|building|flat|unit|book)$/, BUSINESS = /^(garage|salon|business|firm|agency|practice|clinic|school|restaurant|hotel|office|branch|department|tenant|team|store|shop|project|organi[sz]ation|org|workspace|site|location|warehouse|franchise|company|account|technician|mechanic|doctor|assignee|manager|category|product|room)$/;
  const kindWords = (kind) => [...kind.split(' '), ...saidIn(kind)];
  const dayName = (words, kind) => {
    const its = kindWords(kind), somebody = isPerson(kind);
    if (!words.length || words.includes('by') || words.some((w) => (BUSINESS.test(w) || (PERSON.test(w) && !/^(customer|client|member)$/.test(w))) && !its.includes(w) && !(somebody && /^(account|user)$/.test(w)))) return null;
    const left = words.filter((w) => !FILLED.test(w) && !its.includes(w) && !/^(user|account)$/.test(w));
    if (!left.length) return words.some((w) => CLOCK.test(w)) ? 'bare' : null;
    if (left.every((w) => MADE.test(w))) return (left.every((w) => w === 'since') && !somebody && !words.some((w) => /^(customer|client|member)$/.test(w))) || (WORLD.test(its.at(-1)) && left.every((w) => /^reg/.test(w))) ? null : left.some((w) => STAMP.test(w)) ? 'stamp' : 'made';
    if (left.some((w) => CHANGED.test(w)) && left.every((w) => CHANGED.test(w) || w === 'last')) return 'changed';
    if (left.some((w) => PLANNED.test(w))) return null;
    return words.some((w) => /^(first|last|latest|previous|recent)$/.test(w)) ? (somebody ? 'past' : WORLD.test(its.at(-1)) ? null : 'other') : 'other';
  };

  /* The number of a thing: id, Id, ID, _id, uuid, guid, pk, מזהה, also as { $oid } */
  const numberIn = (at) => { for (const k of ['id', '_id', 'Id', 'ID', 'uuid', 'UUID', 'guid', 'Guid', 'pk', 'מזהה']) { const v = isBox(at[k]) ? at[k].$oid : at[k]; if (isValue(v)) return v; } return undefined; };
  /* A name of the thing itself, a name of its customer, or words that say what it is about. Who does the work, where, and who wrote it are none of these */
  const ONBILL = /^(billing|shipping|payer|recipient)$/;
  const roleOf = (words, kind) => {
    const its = kindWords(kind), end = words.at(-1) ?? '', isPart = (w) => /^(first|last|full|display|given|family|middle|nick)$/.test(w);
    const plain1 = words.every((w) => isPart(w) || w === 'name' || its.includes(w) || VISITOR.test(w)), rest = words.filter((w) => !its.includes(w) && !NAMEWORD.test(w) && !/^(post|the|of)$/.test(w) && !(isPart(w) && (plain1 || !/^(first|last)$/.test(w))));
    if (NAMEWORD.test(end) || (plain1 && /^(first|last)$/.test(end))) return !rest.length ? 'own' : rest.length === 1 && (VISITOR.test(rest[0]) || ONBILL.test(rest[0])) ? 'visitor' : null;
    if (words.length === 1 && VISITOR.test(end)) return 'visitor';
    return /^(note|description|text|comment|remark|content|summary|detail|reason|message|body|task|what|value|issue|problem|fault|topic|memo|request|complaint|excerpt|code|sku|slug|handle|reference|ref)$/.test(end) && !words.some((w) => /^(by|first|last|latest|recent|previous|parent|next|related)$/.test(w) || (VISITOR.test(w) && end !== 'note')) ? 'words' : null;
  };
  /* The plain form: what stands in a box that only holds the thing stands in the thing; of what is told beside it (meta, audit, timestamps) only the days and the counts are its own.
     A box with a number of its own is another thing, and so is a customer */
  const HOLDS1 = /^(data|attribute|record|profile|detail|info|information|general|personal|basic|field|object|entity|value|prop|property|node|column|core)$/, BESIDE = /^(meta|metadata|audit|timestamp|date|time|system|sys|tracking|lifecycle|stat|statistic|count|counter|total)$/;
  const plainOf = (at, kind, deep = 0, aside = false, number = numberIn(at)) => {
    const out = { leaves: [], boxes: [], lists: [] }, add = (words, value, k = '') => out.leaves.push({ words, value, k, aside });
    for (const [k, v0] of Object.entries(at)) {
      /* { type: 'title', title: [...] }: a field that says its type */
      const v = isBox(v0) && typeof v0.type === 'string' && v0[v0.type] !== undefined ? v0[v0.type] : v0;
      if (v === null || v === undefined || v === '') continue;
      const own1 = saidIn(k), words = own1.join(' ') === 'display' && /\p{L}\s+\p{L}/u.test(v) ? ['display', 'name'] : own1;
      if (isBox(v0) && v !== v0 && dayName(saidIn(v0.type), kind) && dayOf(v)) { add(saidIn(v0.type), v, k); continue; }
      if (typeof v !== 'object') { add(words, v, k); continue; }
      if (dayName(words, kind) && !(isBox(v) && numberIn(v) !== undefined) && dayOf(v)) { add(words, v, k); continue; }
      if (Array.isArray(v)) {
        /* [{ name: 'title', value: '...' }] */
        const pair = (row) => { const name = isBox(row) && ['name', 'key', 'field', 'label', 'code', 'attribute', 'title'].map((x) => row[x]).find((x) => typeof x === 'string'), value = isBox(row) ? row.value ?? row.val ?? row.data : undefined; return name && isValue(value) ? [name, value] : null; }, pairs = /^(field|attribute|property|prop|data|value|column|answer|param|parameter|cell)$/.test(words.at(-1) ?? '') ? v.map(pair) : [];
        if (pairs.length && pairs.some(Boolean)) { for (const p of pairs) if (p) add(saidIn(p[0]), p[1], p[0]); } else if (roleOf(words, kind) === 'own') { for (const t of v.flatMap((x) => (typeof x === 'string' ? x : isBox(x) ? Object.values(x).filter((y) => typeof y === 'string') : []))) add(words, t, k); } else out.lists.push({ words, k, rows: v });
        continue;
      }
      const its = numberIn(v), same1 = its === undefined || String(its) === String(number), role = roleOf(words, kind);
      if (same1 && deep < 4 && words.length && words.every((w) => HOLDS1.test(w) || BESIDE.test(w))) {
        const inner = plainOf(v, kind, deep + 1, aside || words.some((w) => BESIDE.test(w) && !HOLDS1.test(w)), number);
        out.leaves.push(...inner.leaves); out.boxes.push(...inner.boxes); out.lists.push(...inner.lists);
      } else if (same1 && role && (NAMEWORD.test(words.at(-1)) || role === 'words')) {
        /* { rendered }, { he, en }, { first, last } */
        const texts = (box, n) => Object.entries(box).flatMap(([k1, x]) => (typeof x === 'string' ? [[saidIn(k1), x]] : isBox(x) && n < 3 ? texts(x, n + 1) : Array.isArray(x) && n < 3 ? x.filter(isBox).flatMap((y) => texts(y, n + 1)) : []));
        for (const [w, x] of texts(v, 0)) if (x.trim()) add(/^(first|last|given|family|full|middle)$/.test(w[0] ?? '') ? [w[0], ...words] : words, x, k);
      } else out.boxes.push({ words, k, value: v });
    }
    return out;
  };
  /* what stands in a list, also in the way of GraphQL: { edges: [{ node }] }, { nodes }, { items }, and how many it says that there are */
  const rowsIn = (v) => (Array.isArray(v) ? v : isBox(v) ? Object.entries(v).filter(([k, x]) => Array.isArray(x) && /^(edges|nodes|items|data|rows|results|list|records|value)$/i.test(k)).flatMap(([, x]) => x) : []).map((row) => (isBox(row) && isBox(row.node) ? row.node : row));
  const countIn = (v) => (isBox(v) ? Math.max(0, ...Object.entries(v).filter(([k]) => /^(total|count|total_?count|length|size|total_?(items|results|elements))$/i.test(k)).map(([, x]) => Number(x) || 0)) : 0);
  const businessOf = (p) => [...p.leaves.flatMap(({ k, value }) => { const f = fieldOf(k), w = parentOf(f.kind); return w && f.isId && isValue(value) ? [[w, String(value)]] : []; }), ...p.boxes.flatMap(({ k, value }) => { const w = parentOf(fieldOf(k).kind), id = numberIn(value); return w && id !== undefined ? [[w, String(id)]] : []; })];

  /* Which number the product gave to what was made: { id, key, path }, or null. One alone, of the kind that was made, that stood nowhere before;
     and nothing in the answer says that it was there already. Whatever is not sure has no number, and is cleaned by hand */
  const newIn = ({ answer, to, referer = '', before: read = [] }, within) => {
    const before = [plain(url.pathname + url.search), plain(referer).replace(/^\w+:\/\/[^/]+/, ''), body ?? '', plain((body ?? '').replaceAll('+', ' ')), ...fields.map(([, v]) => v)];
    const known = new Set([...before, ...before.flatMap((t) => t.match(/[\w-]+/g) ?? [])]), key = `${of.replaceAll(' ', '_')}_id`;
    if (!of || within.some((m) => same(kindOf(m), of))) return null;
    /* numbers are given in order: one that is lower than another of its kind, which somebody read before, is older than that one. Long ones are given by chance */
    const inOrder = (v) => /^\d{1,9}$/.test(String(v)), last = Math.max(0, ...read.filter(([v, kind]) => inOrder(v) && same(kind, of)).map(([v]) => Number(v)));
    /* somebody read it before: it was there */
    const wasThere = (id) => known.has(String(id)) || read.some(([v, kind]) => v === String(id) && (!kind || v.length >= 16 || same(kind, of))) || (inOrder(id) && Number(id) < last);
    const found = [];
    /* an old product may send its answer as text, and the number alone may be all of it. "1" is how many were written, and 200 says that it went well */
    if (typeof answer === 'string') try { answer = /^\s*<|^\s*$/.test(answer) ? undefined : JSON.parse(answer); } catch { answer = answer.trim(); }
    if (isValue(answer) && (/^\d+$/.test(answer) ? Number(answer) > 1 && Number.isSafeInteger(Number(answer)) && !/^20[0-4]$/.test(answer) : /^[\da-f]{8}-[\da-f-]{27}$/i.test(answer))) return wasThere(answer) ? null : { id: String(answer), key, ...(listOf(here) === here ? {} : { path: listOf(here) }) };
    let old = false;
    const look = (at, isIt, deep) => {
      if (!at || typeof at !== 'object' || deep > 8) return;
      if (Array.isArray(at)) { for (const row of at) look(row, isIt, deep + 1); return; }
      const id = numberIn(at);
      if (isIt && isValue(id)) found.push([id, at, typeof isIt === 'string' ? isIt : '']);
      for (const [k, v] of Object.entries(at)) {
        if (/exist|found|duplicate|already|reused|match|conflict|merged|error/i.test(k) && v && !/^(false|0|no)$/i.test(v) && !(Array.isArray(v) && !v.length)) old = true;
        if ((/^(is_?)?(new|created|inserted)$|^(ok|success|succeeded)$/i.test(k) && v === false) || (typeof v === 'string' && /^(exists?|existing|found|duplicate|conflict|matched|merged|updated|unchanged|error|failed)$/i.test(v))) old = true;
        if (v && typeof v === 'object') { look(v, isIt && (/^(d|value|entity|object|resource|row|data|record|result|item|output|payload|response|body|json)$/i.test(k) ? isIt : same(kindIn(k), of) && kindIn(k)), deep + 1); continue; }
        const field = fieldOf(k);
        if (field.isId && field.kind && (field.kind === of || of.endsWith(` ${field.kind}`)) && isValue(v)) found.push([v, at, field.kind]);
      }
    };
    look(answer, true, 0);
    if (!found.length && !old && to) {
      const led = plain(new URL(to, asked.url).pathname).split('/').filter(Boolean), at = led.findLastIndex((p) => /^\d+$/.test(p) || /^(?=.*\d)[\w-]{16,}$/.test(p));
      if (at < 0) {
        /* view.php?id=31 */
        const asks1 = [...new URL(to, asked.url).searchParams].filter(([k, v]) => v && fieldOf(k).isId), [[k, id] = ['', '']] = asks1;
        return asks1.length === 1 && [of, ''].includes(fieldOf(k).kind) && lastKind(led) === of && !wasThere(id) ? { id, key, path: `/${led.slice(0, /\.\w{2,5}$/.test(led.at(-1)) ? -1 : undefined).join('/')}` } : null;
      }
      return at > 0 && same(kindIn(led[at - 1]), of) && !wasThere(led[at]) ? { id: led[at], key, path: `/${led.slice(0, at).join('/')}` } : null;
    }
    const [id] = found[0] ?? [];
    if (old || !Number(String(id).replace(/\D/g, '') || 1) || new Set(found.map(([v]) => String(v))).size !== 1 || wasThere(id) || (typeof id === 'number' && !Number.isSafeInteger(id))) return null;
    /* it has a name, and not the one with the mark; a mail that nobody sent; a day that is over and that the check did not type; another branch than the one that was sent: it was there before */
    const words = (at) => Object.entries(at).filter(([k, v]) => typeof v === 'string' && v && /(name|title|text|note|subject|description|label|comment|content|summary|remark)s?$/.test(wordsOf(k).at(-1) ?? '')).map(([, v]) => v);
    for (const [, at, as1] of found) {
      const own = words(at), shown = own.length ? own : Object.values(at).filter((v) => v && typeof v === 'object' && !Array.isArray(v)).flatMap(words);
      if (shown.length && !shown.some((v) => v.toLowerCase().includes((place.mark ?? '').toLowerCase()))) return null;
      if (Object.values(at).some((v) => typeof v === 'string' && v.includes('@') && !known.has(v))) return null;
      const p = plainOf(at, as1 || of);
      if (p.leaves.some((l) => { const name = dayName(l.words, as1 || of), d = ['stamp', 'made', 'changed'].includes(name) && dayOf(l.value); return d && !wasTyped(d, typedDays) && isBefore(d, { since: Date.now(), loose: true }); })) return null;
      if (businessOf(p).some(([k, v]) => branches.some(([k1]) => k1 === k) && !branches.some(([k1, v1]) => k1 === k && String(v1) === v))) return null;
    }
    const at1 = listOf(here);
    const as = [...new Set(found.map(([, , kind]) => kind).filter((kind) => kind && kind !== of))];
    return { id: String(id), key, ...(at1 === here ? {} : { path: at1 }), ...(as.length ? { as } : {}) };
  };

  /* Which of the check's own phones, mails and numbers stand on somebody there: in a thing that has a number of its own, or on a page that was not asked for them */
  function takenIn(answer, html) {
    const taken = new Set(), asked1 = plain(url.pathname + url.search.replaceAll('+', ' ')) + `\n${body ?? ''}`;
    const isIt = (o, v) => bare(o).length > 5 && bare(o) === bare(v);
    const walk = (at, inThing, deep) => {
      if (deep > 14 || !at || typeof at !== 'object') return;
      const thing = inThing || (!Array.isArray(at) && Object.keys(at).some((k) => fieldOf(k).isId || /^_id$/.test(k)));
      for (const v of Object.values(at)) if (v && typeof v === 'object') walk(v, thing, deep + 1); else if (thing && v) for (const o of place.ours ?? []) if (isIt(o, v)) taken.add(o);
    };
    walk(answer, false, 0);
    if (html) for (const o of place.ours ?? []) {
      const own1 = bare(o), text = html.replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, ' ').toLowerCase();
      if (own1.length < 6 || bare(asked1).includes(own1) || digits(asked1).includes(own1)) continue;
      const seen1 = o.includes('@') ? text.includes(own1) : new RegExp(`(?<![\\p{L}\\d])(?:(?:\\+|00)?972[ ()./-]*)?0?[ ()./-]*${[...own1].join('[ ()./-]*')}(?![\\p{L}\\d])`, 'u').test(text);
      if (seen1) taken.add(o);
    }
    return [...taken];
  }

  /* What an answer or a page shows: every number in it with its kind, and which of those that wait are seen there with the mark. The mark has to stand
     in the thing itself or in one box in it. In a list inside it, or as its last call, it says nothing: the card of a customer shows the calls of the check */
  function readOf({ answer, html, made, wanted = [] }, all) {
    /* old products send the answer of code as if it were a page */
    if (!answer && /^\s*[[{]/.test(html ?? '')) try { answer = JSON.parse(html); html = undefined; } catch { /* a page after all */ }
    /* The answer of the act that made it may only say back what was sent, and whoever is found by a phone looks like one that was made: it proves nothing.
       What came into being in a record that is known as ours was not found but made, and only people may be found there too */
    const everyone = all, waits = all.filter((m) => m.unseen && (!made || (m.in?.length && !isPerson(kindOf(m)))));
    const ids = [], seen = new Set(), doubted = new Set(), theirs = new Map(), proven = new Set(), facts = new Map(), found = new Map(), mark1 = (place.mark ?? '').toLowerCase(), marks = (v) => { const at = typeof v === 'string' && mark1 ? v.toLowerCase().indexOf(mark1) : -1; return at >= 0 && v.toLowerCase().split(mark1).slice(1).some((rest) => !/^\d/.test(rest)); };
    const HOLDS = /^(d|value|record|object|entity|resource|row|result|list|node|edge|doc|document|hit|entry|page|content|collection|item|payload|response|output|data)$/;
    const WORK = /^(order|call|invoice|payment|job|visit|appointment|ticket|booking|quote|deal|case|repair|purchase|transaction|treatment|reservation|delivery|sale|subscription|policy|claim|loan|project|vehicle|car|pet|donation|lesson|session|service|task|request|lead)$/;
    const HISTORY = /^(history|log|timeline|activity|audit|change|revision|note|comment|message|reply|event|payment|transaction|receipt)$/, LIKE = /^(related|similar|other|suggested|recent|nearby|previous)$/;
    /* a name that the product gives by itself: "CALL-31", "New call", "Repair". It is no name of somebody else, and none of ours */
    const madeUp = (text, kind) => saidIn(text).every((w) => /^(\d+|[a-z]{1,3}\d+|[a-z])$/.test(w) || WORK.test(w) || VISITOR.test(w) || kindWords(kind).includes(w) || /^(new|no|nr|num|number|id|card|detail|view|edit|editing|change|update|updating|show|first|draft|untitled|the|of|page|my|info|information|general|summary|overview|item|record|entry)$/.test(w));
    /* a customer who is nobody */
    const nobody = (text) => /^[\s\-–—.*?]*$|^(n\/?a|none|null|unknown|anonymous|general|default|guest|casual|cash|walk[ -]?in|no name|occasional|temporary)( (customer|client|guest|user|visitor|buyer))?$|מזדמן|מזדמנת|כללי|אנונימי|לא ידוע|ללא שם|^(לקוח|אורח)( (מזומן|קופה|רגיל))?$/i.test(text.trim());
    const isRenting = (p, kind) => [...kindWords(kind), ...p.leaves.flatMap((l) => l.words)].some((w) => /^(lease|rent|rental|unit|apartment|flat)$/.test(w));
    /* its own texts, those that stand in a box that only holds them, and the names of its customer. A lead, a buyer, a contact and whoever stands on the bill may be a worker as well: their name proves, and denies nothing.
       A tenant is who rents a flat, or the whole business that the record stands in */
    const textsOf = (p, kind, m) => {
      const visitor = (words) => { const w = words.find((x) => VISITOR.test(x)); return w === 'tenant' && !isRenting(p, kind) ? 'tenant' : !w || /^(lead|buyer|contact)$/.test(w) ? 'soft' : 'visitor'; };
      const namesIn = (v, w) => plainOf(v, w).leaves.filter((l) => !l.aside && typeof l.value === 'string' && l.value.trim() && roleOf(l.words, w) === 'own').map((l) => l.value);
      const said = [...p.leaves.filter((l) => !l.aside && typeof l.value === 'string' && l.value.trim()).map((l) => { const role = roleOf(l.words, kind); return { role: role === 'visitor' ? visitor(l.words) : role, text: l.value, at: l.words.join(' '), sure: !l.weak && (l.words.length > 1 || /\p{L}\s+\p{L}/u.test(l.value)) }; }),
        ...p.boxes.flatMap(({ words, k, value }) => {
          const its = words.filter((w) => !HOLDS1.test(w)), w = its.at(-1) ?? '', id = numberIn(value);
          /* and the box of our own record that it was made in */
          if ((m?.in ?? []).some((x) => same(kindOf(x), fieldOf(k).kind))) return namesIn(value, w).map((text) => ({ role: 'visitor', text, at: w }));
          return its.length === 1 && (VISITOR.test(w) || ONBILL.test(w)) && !isPerson(kind) ? namesIn(value, w).map((text) => ({ role: visitor([w]), text, at: w, sure: true, id, of: w, box: k })) : [];
        })];
      return said.filter((t) => t.role).map((t) => (t.role !== 'tenant' ? t : { ...t, role: marks(t.text) && (m?.names ?? []).some((n) => marks(n) && t.text.toLowerCase().includes(n.toLowerCase())) ? 'visitor' : 'place' }));
    };
    /* true: the mark stands where it counts. false: it has a name, and not that one. null: it says nothing */
    const shows = (texts, kind) => {
      const of1 = (...roles) => texts.filter((t) => roles.includes(t.role)).map((t) => t.text), its = of1('own').filter((v) => marks(v) || !madeUp(v, kind));
      if (its.some(marks)) return true;
      if (isPerson(kind)) return its.length ? false : null;
      if (of1('visitor', 'soft').some(marks)) return true;
      return its.length || of1('visitor').some((v) => !nobody(v)) ? false : (of1('words').some(marks) && !of1('soft').some((v) => !nobody(v))) || null;
    };
    /* What is told against it, and for it. `why`: it was there before the check, for good. `doubt`: nobody can say, so it is not taken for ours, and is not locked either. `now`: it came into being with the act */
    const tells = (p, m, texts) => {
      const kind = kindOf(m), somebody = isPerson(kind), own1 = [...(place.mine ?? []), ...everyone.filter((x) => !(place.mine ?? []).includes(x))].filter((x) => !x.denied), nameless = place.nameless ?? 0, room = own1.filter((x) => !isPerson(kindOf(x))).length + nameless;
      const dayIn = (l, kind1 = kind) => { const name = dayName(l.words, kind1), d = name && dayOf(l.value); return d && !wasTyped(d, m.days) ? { ...d, name, far: !!l.far, utc: l.words.some((w) => /^(utc|gmt)$/.test(w)), form: (typeof l.value !== 'string' && (typeof l.value === 'object' || l.words.some((w) => CLOCK.test(w)))) || /^\D{0,3}\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}/.test(String(l.value).trim()) || /^\\?\/Date/.test(l.value), year: !d.bases.length } : null; };
      const days = p.leaves.map((l) => dayIn(l)).filter(Boolean), old = (d) => isBefore(d, m, d.name === 'stamp');
      const against = () => {
        if (days.some((d) => (['stamp', 'made', 'changed', 'past'].includes(d.name) || (d.name === 'bare' && !somebody)) && old(d) && !(d.far && !somebody))) return 'the day on which it was made is before the check';
        if (p.lists.concat(p.boxes.map((b) => ({ ...b, rows: rowsIn(b.value) }))).some(({ words, rows }) => HISTORY.test(words.at(-1) ?? '') && !words.some((w) => LIKE.test(w)) && rows.some((row) => isBox(row) && plainOf(row, words.at(-1)).leaves.some((l) => { const d = dayIn(l, words.at(-1)); return d && ['stamp', 'made', 'bare', 'changed'].includes(d.name) && isBefore(d, m); })))) return 'something was written in it before the check';
        const business = businessOf(p).filter(([k]) => /^(tenant|garage|business|organi[sz]ation|org|workspace|clinic|school|franchise)$/.test(k)), known = (k) => (m.around ?? []).filter(([k1]) => k1 === k).map(([, v]) => String(v));
        if (business.some(([k, v]) => known(k).length && !known(k).includes(v))) return 'it stands in another business';
        const paid = (l) => l.words.includes('paid') && l.words.every((w) => /^(paid|amount|total|sum)$/.test(w)) && l.words.length > 1;
        if (!somebody) {
          const names = [...own1, m].flatMap((x) => x.names ?? []).flatMap((n) => n.toLowerCase().split(/\s+/)), strangers = texts.filter((t) => t.role === 'visitor' && t.sure && !nobody(t.text) && !(t.id !== undefined && own1.some((x) => String(x.id) === String(t.id) && same(kindOf(x), t.of))));
          /* first name and family name stand apart, so they are asked for together */
          for (const box of new Set(strangers.map((t) => t.box))) { const theirNames = strangers.filter((t) => t.box === box).map((t) => t.text); if (!theirNames.some(marks) && !texts.some((t) => t.role === 'visitor' && t.box === box && marks(t.text)) && !theirNames.join(' ').toLowerCase().split(/\s+/).every((w) => names.includes(w))) return 'its customer has another name'; }
          /* nobody of the check pays */
          if (p.leaves.some((l) => paid(l) && Number(l.value) > 0) || p.lists.some(({ words, rows }) => /^(payment|receipt)$/.test(words.at(-1) ?? '') && !words.some((w) => LIKE.test(w)) && rows.some((row) => isBox(row) && Number(row.amount ?? row.sum ?? row.total) > 0 && !/pend|due|open|unpaid|plan|schedul|draft|cancel|fail/i.test(String(row.status ?? row.state ?? ''))))) return 'it was paid before';
          return null;
        }
        /* a mail that the product made for whoever gave none: customer17@, no-name-17@ */
        const isGiven = (v) => { const its = v.split('@')[0].toLowerCase().match(/\p{L}+|\d+/gu) ?? []; return its.includes(String(m.id)) && its.every((w) => w === String(m.id) || kindWords(kind).includes(w) || VISITOR.test(w) || /^(no|name|noname|mail|email|noemail|nomail|user|id|temp|auto|placeholder)$/.test(w)); };
        const isOwn = (id, work) => own1.some((x) => String(x.id) === String(id) && same(kindOf(x), work)), isLate = (row, work) => isBox(row) && plainOf(row, work).leaves.some((l) => { const d = dayName(l.words, work) === 'stamp' && dayOf(l.value); return d && !d.whole && d.from >= (m.since ?? Infinity) - 120000; }), others = (rows, work) => rows.filter((row) => row && !marks(JSON.stringify(row)) && !isLate(row, work) && !(isBox(row) && Object.values(row).some((v) => isValue(v) && String(v).length > 5 && isOurs(v))) && ![numberIn(row), row?.[`${work}Id`], row?.[`${work}_id`], row].some((id) => isValue(id) && isOwn(id, work)));
        const workOf = (words) => { const its = words.filter((w) => !/^(ids?|connection|list|count|number|num|total|of|no)$/.test(w)); return its.length === 1 && WORK.test(its[0]) ? its[0] : null; };
        for (const { words, rows, value } of [...p.lists, ...p.boxes.map((b) => ({ ...b, rows: rowsIn(b.value) }))]) { const work = workOf(words); if (work && (others(rows, work).length > nameless || countIn(value) > room)) return 'it has work that the check did not open'; }
        for (const { words, k, value, aside } of p.leaves) {
          const work = workOf(words), counts = words.some((w) => /^(count|number|num|total)$/.test(w)) || aside || /s$/i.test(k);
          if (work && counts && !/id$/i.test(k) && Number(value) > room) return 'it has work that the check did not open';
          /* the last order, by its number or its name */
          if (!nameless && !marks(value) && words.some((w) => /^(last|latest|recent|previous)$/.test(w)) && words.some((w) => WORK.test(w)) && /^(id|name|number|no|title)$/.test(words.at(-1)) && !/^(0|null|none|-)$/i.test(String(value)) && !isOwn(value, words.find((w) => WORK.test(w)))) return 'it has work that the check did not open';
          if (words.some((w) => /^(spent|paid)$/.test(w)) && words.some((w) => /^(total|lifetime|sum|amount)$/.test(w)) && Number(value) > 0) return 'it has paid before';
          /* a phone and a mail go out only when they are the check's own */
          const reach = words.filter((w) => !/^(main|primary|home|work|personal|contact|number|no|address|full|the)$/.test(w) && !kindWords(kind).includes(w) && !/^\d+$/.test(w)), v = String(value);
          if (!aside && reach.length && reach.every((w) => /^(phone|mobile|cell|cellular|cellphone|telephone|tel|whatsapp|mail|email|e)$/.test(w)) && (/^[^\s@*]+@[^\s@*]+\.\w+$/.test(v) ? !/no-?(reply|e?mail)|placeholder|unknown|anonymous/i.test(v) && !isGiven(v) : /^[+\d][\d ()./-]*$/.test(v) && digits(v).length > 6 && !/^(\d)\1+$/.test(digits(v))) && !isOurs(v) && !v.toLowerCase().replace(/[^\p{L}\d]/gu, '').includes(mark1.replace(/[^\p{L}\d]/gu, ''))) return 'it has a phone or a mail that the check did not give';
        }
        return null;
      };
      const why = against(), changed = days.filter((d) => d.name === 'changed'), utc = changed.some((d) => !d.sure && isAct(d, m, true) && !isAct(d, m));
      const now = !why && days.some((d) => (d.name === 'stamp' || (d.name === 'made' && !somebody)) && !d.far && isAct(d, m, d.utc || utc));
      const by = (is) => p.leaves.concat(p.boxes.map((b) => ({ ...b, value: numberIn(b.value) }))).find((l) => l.words.at(-1) === 'by' && l.words.length > 1 && l.words.slice(0, -1).every((w) => is.test(w)) && isValue(l.value))?.value, [first, last1] = [by(MADE), by(CHANGED)];
      const doubt = !why && !now && (days.some((d) => d.far && !somebody && ['stamp', 'made', 'changed', 'past', 'bare'].includes(d.name) && old(d)) || days.some((d) => (d.name === 'other' || (d.name === 'bare' && somebody)) && d.form && !d.year && d.to < (m.since ?? Date.now()) - ONEDAY)
        || (typeof first === typeof last1 && first !== undefined && first !== last1)
        || p.leaves.some((l) => /^(version|revision|version (id|number|no)|lock version|row version|edit count)$/.test(l.words.join(' ')) && Number(l.value) > 4 && Number(l.value) < 1e5 && Number.isInteger(Number(l.value)))
        || businessOf(p).some(([k, v]) => (m.around ?? []).some(([k1]) => k1 === k) && !(m.around ?? []).some(([k1, v1]) => k1 === k && String(v1) === v))
        || (somebody && own1.filter((x) => !isPerson(kindOf(x))).length + nameless === 0 && p.leaves.some((l) => !l.aside && l.words.some((w) => /^(balance|point|credit)$/.test(w)) && l.words.every((w) => /^(balance|point|credit|account|current|open|outstanding|customer|client|loyalty|reward|total|store)$/.test(w)) && Number(l.value) !== 0 && !Number.isNaN(Number(l.value)))));
      return { why, doubt, now };
    };
    /* asked for with the mark: then the mark in what came is the question */
    const isAsked = marks(plain(url.pathname + url.search.replaceAll('+', ' '))) || (!made && marks(`${body ?? ''}\n${fields.map(([, v]) => v).join('\n')}`));
    const meet = (w, id) => found.set(w, (found.get(w) ?? new Set()).add(id)), asMine = (w, id) => ({ path: listOf(w.path), id: String(id), key: `${w.kind.replaceAll(' ', '_')}_id`, since: w.since, loose: w.loose, names: w.names, days: w.days });
    const isNew = (w, id) => {
      const known = (w.before ?? []).filter(([, kind]) => kind === w.kind).map(([v]) => v);
      return known.length > 0 && !(w.before ?? []).some(([v]) => v === String(id)) && !everyone.some((m) => String(m.id) === String(id) && isOf(m, w.kind)) && (!/^\d+$/.test(String(id)) || known.every((v) => !/^\d+$/.test(v) || Number(v) < Number(id)));
    };
    /* its own card, with the mark on it, says also whose it is and in which branch it stands */
    const learnt = (m, texts, parents = []) => {
      const customer = !m.customer && texts.some((t) => ['visitor', 'soft'].includes(t.role) && marks(t.text)), more = parents.filter(([k, v]) => !(m.around ?? []).some(([k1, v1]) => k === k1 && v === String(v1)));
      const places = [...new Set(texts.filter((t) => ['own', 'visitor', 'soft'].includes(t.role) && marks(t.text)).map((t) => t.at))].filter((at) => at && !m.at?.includes(at));
      if (customer || more.length || places.length) facts.set(m, { ...m, ...(customer ? { customer } : {}), ...(more.length ? { around: [...(m.around ?? []), ...more] } : {}), ...(places.length ? { at: [...(m.at ?? []), ...places] } : {}) });
    };
    /* A number may be given again, and two cards may become one. Another name in the place where ours stood says that this is somebody else now, also when it was seen as ours before. A part of our
       name, a name that the check typed itself, one that the product gives, and what a page says instead of the record are none */
    const isAnother = (m, texts) => {
      const typed = (m.names ?? []).flatMap((n) => n.toLowerCase().split(/[\s,.]+/)), kind = kindOf(m);
      return texts.some((t) => ['own', 'visitor'].includes(t.role) && (m.at?.includes(t.at) || (isPerson(kind) && t.role === 'own' && /(^|\s)name$/.test(t.at ?? ''))) && !marks(t.text) && !nobody(t.text) && !madeUp(t.text, kind)
        && !/^\W*(deleted|removed|archived|erased|former)\b|נמחק|הוסר|not found|no longer|error|denied|forbidden|\b(log|sign) ?(in|out)\b|expired|wrong|sorry|oops|loading|try again|unavailable|maintenance|missing|not exist|לא נמצא|שגיאה|הרשאה|התחבר|כניסה|פג תוקף|נסו שוב|טוען/i.test(t.text)
        && !t.text.toLowerCase().split(/[\s,.]+/).filter(Boolean).every((w) => typed.some((n) => n.startsWith(w))));
    };
    const settle = (m, p, texts, says1) => {
      const { why, doubt, now } = tells(p, m, texts);
      if (why) { theirs.set(m, why); return; }
      if (!m.unseen && !says1 && isAnother(m, texts)) { theirs.set(m, 'it carries another name now'); return; }
      if (now) proven.add(m);
      if (doubt || (says1 === false && waits.includes(m))) doubted.add(m);
      else if (says1 && !isAsked) { if (waits.includes(m)) seen.add(m); if (!made && !m.denied) learnt(m, texts, businessOf(p)); }
    };
    /* the address is of this very thing: its number is the last in it, and what follows only does something */
    const isItsAddress = (m) => {
      const at = parts.lastIndexOf(String(m.id)), from = parts.slice(0, Math.max(at, 0)), n = from.findLastIndex(isNumber);
      return at > 0 ? isOf(m, lastKind(from.slice(n + 1))) && parts.slice(at + 1).every((p) => !isNumber(p) && !kindIn(p)) : !inPath.length && isOf(m, of) && picked.some(([k, v]) => v === String(m.id) && fieldOf(k).isId && isOf(m, fieldOf(k).kind || of));
    };
    /* `alone`: what came is one thing and no list, so that it is the one that the address names */
    const walk = (at, said, deep, alone) => {
      if (deep > 14) return;
      if (Array.isArray(at)) { for (const row of at) if (row && typeof row === 'object') walk(row, said, deep + 1, false); else if (isValue(row) && /\d/.test(row)) ids.push([String(row), said]); return; }
      const bare = numberIn(at), all = Object.entries(at), type = kindIn(typeof at.__typename === 'string' ? at.__typename : typeof at.type === 'string' && (at.attributes || at.relationships || !said) ? at.type : ''), kind = said || type, kinds = [...new Set([kind, type])].filter((k, i) => k || !i);
      let form; const formOf = () => { form ??= plainOf(at, kind); return form; };
      if (bare !== undefined) for (const k of kinds) ids.push([String(bare), k]);
      /* one that was made here and whose number nobody told: it stands here with the mark, its number was not there before the act, and it is the highest */
      if (bare !== undefined) for (const w of wanted) if (kinds.includes(w.kind) && isNew(w, bare)) { const m = asMine(w, bare), texts = textsOf(formOf(), w.kind, m), told1 = tells(formOf(), m, texts); if (shows(texts, w.kind) && !told1.why && !told1.doubt) meet(w, String(bare)); }
      /* what only wraps the thing is not the thing: a day of the envelope is not its day */
      const wraps = bare === undefined && all.some(([k, v]) => isBox(v) && (fieldOf(k).kind === of || HOLDS.test(saidIn(k).join(' ')))) && !all.some(([k, v]) => typeof v === 'string' && v && roleOf(saidIn(k), kind) === 'own');
      for (const m of everyone) {
        const byKind = all.filter(([k, v]) => isValue(v) && fieldOf(k).isId && fieldOf(k).kind && isOf(m, fieldOf(k).kind)).map(([, v]) => v);
        const its = bare ?? byKind.find((v) => String(v) === String(m.id)) ?? (alone && !wraps && !byKind.length && isItsAddress(m) ? m.id : undefined);
        if (its === undefined || String(its) !== String(m.id) || (typeof its === 'number' && !Number.isSafeInteger(its)) || !kinds.some((k) => isOf(m, k))) continue;
        const texts = textsOf(formOf(), kindOf(m), m);
        settle(m, formOf(), texts, shows(texts, kindOf(m)));
      }
      for (const [k, v] of all) {
        const field = fieldOf(k), holds = !field.kind || HOLDS.test(field.kind), apart = field.kind === 'included';
        if (/^\d+$/.test(k)) ids.push([k, kind]);
        if (isValue(v) && field.isId && (!field.glued || /\d/.test(v))) ids.push([String(v), field.kind || kind]);
        /* what stands in a thing with a number of its own is another thing */
        else if (v && typeof v === 'object') walk(v, field.isId ? field.kind || kind : apart ? '' : holds ? (bare !== undefined ? '' : kind) : field.kind, deep + 1, alone && bare === undefined && (holds || field.kind === of));
      }
    };
    if (answer && typeof answer === 'object') walk(answer, of, 0, true);
    if (html) {
      /* what a framework writes into the page for itself */
      for (const [, inner] of html.matchAll(/<script\b[^>]*json[^>]*>([\s\S]*?)<\/script\s*>/gi)) { let box; try { box = JSON.parse(inner); } catch { continue; } if (box && typeof box === 'object') walk(box, '', 0, false); }
      const page = html.replace(/<!--[\s\S]*?-->|<(script|style|template|noscript)\b[\s\S]*?<\/\1\s*>/gi, ' '), code = (n) => { try { return String.fromCodePoint(n); } catch { return ' '; } };
      const text = (part) => part.replace(/<[^>]*>/g, '').replace(/&#x([\da-f]+);/gi, (_, n) => code(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => code(Number(n))).replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
      const LINK = /\/([\p{L}\w-]+)\/(\d+|(?=[\w-]*\d)[\w-]{16,})(?=["'/?#&\s>])/gu;
      for (const [, name, id] of page.matchAll(LINK)) ids.push([id, kindIn(name)]);
      for (const [, name, id] of page.matchAll(/([\w.-]+)\?(?:[^"'\s>]*&(?:amp;)?)?\w*id=(\w+)/gi)) ids.push([id, kindIn(name)]);
      const said = (tag, what) => { const m = new RegExp(`\\s${what}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag); return text(m?.[1] ?? m?.[2] ?? m?.[3] ?? ''); };
      const signs = marks(page) || everyone.length > 0;
      /* what stands around the thing on every page is not of it; a time says its moment in its tag */
      const inner = page.replace(/<(nav|aside|footer)\b[\s\S]*?<\/\1\s*>/gi, ' ').replace(/<([\w-]+)\b[^>]*\sdatetime\s*=\s*["']([^"']+)["'][^>]*>[\s\S]*?<\/\1\s*>/gi, ' $2 ');
      const forms = !signs ? [] : [...inner.matchAll(/<form\b([^>]*)>([\s\S]*?)<\/form\s*>/gi)].filter(([, how]) => /method\s*=\s*["']?post/i.test(how)).map(([, how, part]) => {
        const inputs = [...part.matchAll(/<input\b[^>]*>/gi)].map(([tag]) => [said(tag, 'type').toLowerCase(), said(tag, 'name'), said(tag, 'value')]), last1 = (k) => k.split(/[[\].$:]+/).filter(Boolean).at(-1) ?? '';
        const typed = [...inputs.filter(([type]) => !/^(hidden|search|submit|button)$/.test(type)).map(([, k, v]) => [k, v]), ...[...part.matchAll(/(<textarea\b[^>]*>)([\s\S]*?)<\/textarea\s*>/gi)].map(([, tag, words]) => [said(tag, 'name'), text(words)]),
          ...[...part.matchAll(/(<select\b[^>]*>)([\s\S]*?)<\/select\s*>/gi)].map(([, tag, options]) => [said(tag, 'name').replace(/[_-]?id\]?$/i, ''), text(/<option\b[^>]*\sselected\b[^>]*>([^<]*)/i.exec(options)?.[1] ?? '')])].filter(([k]) => k && !/[[.]\d+[\].]/.test(k)).map(([k, v]) => [last1(k), v]);
        let to; try { to = new URL(said(` ${how}`, 'action') || asked.url, asked.url); } catch { to = null; }
        return { to, typed: typed.filter(([, v]) => v), ids: inputs.filter(([, k]) => fieldOf(last1(k)).isId).map(([, , v]) => v), comments: typed.some(([k]) => /^(comment|reply|review|message|question)$/.test(saidIn(k).at(-1) ?? '')) };
      });
      /* what stands beside its label: <dt>, <th>, <label>, two cells, "Customer: ..." in one line, and a label with its value in the next line */
      const cells = (row) => [...row.matchAll(/<(td|th)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi)].map(([, tag, c]) => [tag.toLowerCase(), text(c)]);
      const rows = !signs ? [] : [...inner.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr\s*>/gi)].map(([, r]) => cells(r));
      const lines = !signs ? [] : inner.replace(/\s+/g, ' ').replace(/<br\b[^>]*>/gi, '\n').replace(/<(p|div|li|ul|ol|td|th|tr|table|dt|dd|dl|h[1-6]|section|article|header|form|fieldset|label|main|blockquote|pre|tbody|thead)\b[^>]*>/gi, '\n').replace(/<\/(p|div|li|ul|ol|td|th|tr|table|dt|dd|dl|h[1-6]|section|article|header|form|fieldset|label|main|blockquote|pre|tbody|thead)\s*>(?=\s*[^\s<])/gi, '\n').split('\n').map(text).filter(Boolean);
      const paired = [...[...inner.matchAll(/<dt\b[^>]*>([\s\S]*?)<\/dt\s*>\s*<dd\b[^>]*>([\s\S]*?)<\/dd\s*>/gi), ...inner.matchAll(/<label\b[^>]*>([^<]*)<\/label\s*>\s*<(?:span|div|p|b|strong|output)\b[^>]*>([^<]*)</gi)].map(([, label, v]) => [text(label), text(v)]),
        ...rows.flatMap((r) => (r.length === 2 && !(r[0][0] === 'th' && r[1][0] === 'th') ? [[r[0][1], r[1][1]]] : r.flatMap(([, c], i) => (/:$/.test(c) && r[i + 1] && !/:$/.test(r[i + 1][1]) ? [[c, r[i + 1][1]]] : [])))),
        ...lines.flatMap((l, i) => { const m = /^([^:]{2,40}?)\s*:\s*(\S.*)$/.exec(l); return m ? [[m[1], m[2]]] : /^[^:]{2,40}:$/.test(l) && lines[i + 1] && !/:$/.test(lines[i + 1]) && !rows.some((r) => r.some(([, c]) => c === l)) ? [[l, lines[i + 1]]] : []; })].filter(([k, v]) => k && v);
      const title = text(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i.exec(page)?.[1] ?? ''), GREETS = /^(hello|hi|hey|welcome|good (morning|afternoon|evening)|dear|(logged|signed) in)\b|^(שלום|היי|ברוך|ברוכה|ברוכים|בוקר|ערב|צהריים)( |,|$)/i;
      const heads = !signs ? [] : [...inner.matchAll(/<(h[1-6])\b[^>]*>([\s\S]*?)<\/\1\s*>/gi)].filter(([, , h]) => !/<a\b[^>]*\shref\s*=\s*["']?\/["'\s>]/i.test(h)).map(([, , h]) => text(h)).filter((h) => h && !GREETS.test(h));
      for (const m of made ? waits : everyone) {
        if (!isItsAddress(m)) continue;
        const kind = kindOf(m), named2 = (m.names ?? []).filter(marks), isName = (t) => marks(t) && (!named2.length || named2.some((n) => t.toLowerCase().replace(/\s+/g, ' ').includes(n.toLowerCase().replace(/\s+/g, ' ').trim())));
        /* who is signed in may be called by the mark as well: then a heading says nothing */
        const signed = text(page.replace(/<(\/?)(div|p|li|td|br|span|nav|header|a|h\d)\b[^>]*>/gi, '\n').replace(/\n+/g, ' ¦ ')).split(' ¦ ').some((l, i, list) => isName(l) && (GREETS.test(l) || /\b(log(ged)?|sign(ed)?)[ -]?(in|out|off)\b|התנתק|מחובר|יציאה/i.test(l)));
        const own1 = heads.find((t) => isName(t) || !madeUp(t, kind)), head = own1 === undefined ? (isName(title) && !GREETS.test(title) && !signed ? true : null) : isName(own1) ? (signed ? null : true) : false;
        /* the form of this record: it goes to this very address, or to one of its kind with its number. A form for a note, a profile, a comment is beside it */
        const isOwnForm = ({ to, ids: sent, comments }) => {
          if (!to || (head === false && comments)) return false;
          const way = plain(to.pathname).split('/').filter(Boolean), at = way.lastIndexOf(String(m.id));
          if (to.pathname === url.pathname) return true;
          if (at > 0) return isOf(m, lastKind(way.slice(0, at))) && way.slice(at + 1).every((p) => !isNumber(p) && !kindIn(p));
          return !way.some(isNumber) && (isOf(m, lastKind(way)) || !lastKind(way)) && (sent.includes(String(m.id)) || [...to.searchParams.values()].includes(String(m.id)));
        };
        const typed = forms.filter(isOwnForm).flatMap((f) => f.typed), pairs = [...typed.map(([k, v]) => ({ words: saidIn(k), value: v, k })), ...paired.map(([k, v]) => ({ words: saidIn(k), value: v, k }))];
        const weak = lines.flatMap((l, i) => {
          const its = saidIn(l), isLabel = l.length < 30 && !/\d/.test(l) && (dayName(its, kind) || ['own', 'visitor'].includes(roleOf(its, kind)));
          if (isLabel && lines[i + 1]) return [{ words: its, value: lines[i + 1], k: l, weak: true }];
          /* "Opened about 3 years ago by ..." */
          const at = l.length > 160 ? -1 : its.findIndex((w) => MADE.test(w)), before = its.slice(0, Math.max(at, 0)), rest = l.split(/\s+/).slice(at + 1).join(' ');
          return at >= 0 && before.every((w) => kindWords(kind).includes(w) || w === String(m.id) || /^(this|the|was|is|on|number|no|since|member|customer|client)$/.test(w)) && dayOf(rest) ? [{ words: [...before.filter((w) => /^(customer|client|member)$/.test(w)), its[at]], value: rest, k: its[at], weak: true }] : [];
        }).filter((w) => !pairs.some((s) => s.words.join(' ') === w.words.join(' ')));
        /* What is told of the thing itself ends where the next part of the page begins, and on the page of a person also at the first call or order: a day behind that may be of something else, and proves nothing */
        const parts1 = [...inner.matchAll(/<(h[1-6])\b[^>]*>([\s\S]*?)<\/\1\s*>/gi)].map((x) => ({ from: x.index, to: x.index + x[0].length, text: text(x[2]) })).filter((x) => x.text), first = parts1.find((x) => isName(x.text)) ?? parts1.find((x) => !GREETS.test(x.text));
        const isItsPart = (t) => isName(t) || saidIn(t).every((w) => /^\d+$/.test(w) || kindWords(kind).includes(w) || /^(detail|info|information|general|summary|overview|profile|data|basic|personal|contact|the|of|my|view|edit|show|card|number|id|about)$/.test(w));
        const ends = [...parts1.filter((x) => first && x.from >= first.to && !isItsPart(x.text)).map((x) => x.from), ...(isPerson(kind) ? [...inner.matchAll(LINK)].filter((x) => WORK.test(kindIn(x[1])) && !same(kindIn(x[1]), kind)).map((x) => x.index) : [])], near = text(inner.slice(0, Math.min(inner.length, ...ends)).replace(/<[^>]*>/g, ' $& '));
        const isFar = (l) => !typed.some(([, v]) => v === l.value) && !near.includes(l.value);
        /* a label that stands more than once: ours by one of them is ours, what is told of the thing itself comes first, and then the last day counts */
        const kept = [...pairs, ...weak].map((l) => (dayOf(l.value) && isFar(l) ? { ...l, far: true } : l)).filter((l, i, list) => { const twins = list.filter((x) => x !== l && x.words.join(' ') === l.words.join(' ')), d = dayOf(l.value); return !twins.some((x) => (marks(x.value) && !marks(l.value)) || (d && dayOf(x.value) && (l.far && !x.far ? true : !!l.far === !!x.far && dayOf(x.value).to > d.to))); }).filter((l) => !(head === false && l.words.join(' ') === 'name' && !typed.some(([, v]) => v === l.value)));
        const p = { leaves: kept, boxes: [], lists: [] }, texts = textsOf(p, kind, m).filter((t) => t.sure || marks(t.text) || t.role !== 'visitor'), hasName = texts.some((t) => t.role === 'visitor' || (t.role === 'own' && (marks(t.text) || !madeUp(t.text, kind))));
        /* work of a person that the check did not open, on their own page */
        const links = !isPerson(kind) ? [] : [...inner.matchAll(LINK)].filter(([, name, id]) => WORK.test(kindIn(name)) && !(place.mine ?? []).concat(everyone).some((x) => String(x.id) === id && same(kindOf(x), kindIn(name)))).map(([, name, id]) => `${kindIn(name)} ${id}`);
        settle(m, p, [...texts, ...(own1 !== undefined && !(isName(own1) && signed) ? [{ role: 'own', text: own1, at: `heading${url.search}` }] : [])], hasName ? shows(texts, kind) : head ?? shows(texts, kind));
        if (new Set(links).size > (place.nameless ?? 0) && !proven.has(m)) doubted.add(m);
      }
      /* the row of a list, or the link itself, in which the mark stands: the one number of its kind that is in it. What stands under a worker says nothing */
      if (wanted.length) {
        const numbersIn = (part, kind) => new Set([...[...part.matchAll(LINK)].filter(([, name]) => kindIn(name) === kind).map(([, , id]) => id), ...[...part.matchAll(/([\w./-]*)\?(?:[^"'\s>]*&(?:amp;)?)?(\w*id)=(\w+)/gi)].filter(([, where, k]) => [kind, ''].includes(fieldOf(k).kind) && (lastKind(where.split('/').filter(Boolean)) || of) === kind).map(([, , , id]) => id)]);
        const ofOthers1 = /(technician|worker|agent|owner|employee|assignee|assigned|clerk|by|טכנאי|עובד|מטפל|נציג|אחראי)/i;
        for (const [table] of page.matchAll(/<table\b[\s\S]*?<\/table\s*>|<(ul|ol)\b[\s\S]*?<\/\1\s*>/gi)) {
          const heads1 = [...(/<tr\b[^>]*>((?:\s*<th\b[\s\S]*?<\/th\s*>)+)\s*<\/tr\s*>/i.exec(table)?.[1] ?? '').matchAll(/<th\b[^>]*>([\s\S]*?)<\/th\s*>/gi)].map(([, h]) => text(h));
          for (const [row] of table.matchAll(/<tr\b[\s\S]*?<\/tr\s*>|<li\b[\s\S]*?<\/li\s*>/gi)) {
            const its = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td\s*>/gi)].map(([, c]) => text(c)), known = its.length > 0 && heads1.length === its.length;
            if (!(known ? its.some((c, i) => marks(c) && !ofOthers1.test(heads1[i])) : marks(text(row)))) continue;
            for (const w of wanted) for (const id of numbersIn(row, w.kind)) if (isNew(w, id) && !(known && its.some((c, i) => { const name = dayName(saidIn(heads1[i]), w.kind), d = ['stamp', 'made', 'bare', 'changed'].includes(name) && dayOf(c); return d && !wasTyped(d, w.days) && isBefore(d, w); }))) meet(w, id);
          }
        }
        for (const [link] of page.matchAll(/<a\b[\s\S]*?<\/a\s*>/gi)) if (marks(text(link))) for (const w of wanted) for (const id of numbersIn(link, w.kind)) if (isNew(w, id)) meet(w, id);
      }
    }
    /* and the names that it gave */
    const typedNames = [...new Set([...names1st, ...leaves.filter((l) => typeof l.value === 'string' && l.value.trim() && ['own', 'visitor'].includes(roleOf(saidIn(l.name), of))).map((l) => l.value.trim())])].slice(0, 50);
    /* `seen`: ours, by its mark. `denied`: it was there before the check, and `why`. `proven`: it came into being after the act. `facts`: whose it is, in which branch, and where the mark stood. `days` and `names`: those that this request typed, into the records of `on` */
    return { ids, seen: [...seen].filter((m) => !doubted.has(m) && !theirs.has(m)), denied: [...theirs].filter(([m]) => !m.denied).map(([m, why]) => ({ ...m, why })), proven: [...proven].filter((m) => !theirs.has(m) && !m.fresh), facts: [...facts.values()].filter((m) => !m.denied && ![...theirs.keys()].some((x) => x.id === m.id && x.path === m.path)),
      found: [...found].filter(([, ids1]) => ids1.size === 1).map(([w, [id]]) => ({ ...asMine(w, id), of: w })), taken: takenIn(answer, html), days: typedDays, names: typedNames, on: inOurs };
  }

  /* A BUSINESS OF THE CHECK INSIDE A LIVING SYSTEM (docs/OWN-BUSINESS.md). Before a browser is in, it looks, and the one act that opens the business goes once.
     In it everything goes but for what is named here, one rule after the other. What is known stands in `place.space`:
     `name`; `by`, the acts that open it, and `used`, those that went; `in`; `own`, the numbers and the names in the address by which the product calls it, [[kind, value]];
     `ways`, what stood before them in an address; `shown`, every number that a browser that is in was shown, with its kinds; `shared`, those of them that all businesses share;
     `locked`, those that were there before the business or belong to another; `heard`, long numbers that were met and not shown inside; `others`, [[kind, value]] of other
     businesses; `taken`, phones that stand on somebody who is not ours; `allow`; `was`, what was shown in an earlier check, and is ours again as soon as it is seen; `unwatched`, nobody sits beside it, and what sends stays closed also where it was opened; `stopped`, one business was seen in another; `blind`, there were answers that nobody could read.
     `asked.beside`: [[name, value]] of what goes beside, headers and cookies. `asked.pressed`: the words that were pressed, for an act of the server that has no name. */
  if (place.level === 'space') return inSpace();
  function inSpace() {
    const sp = place.space ?? {}, NAME = String(sp.name ?? '').trim();
    /* the pictures and papers that a form carries are no words of it */
    if (body && !asked.bare && /form-data;[^\r\n]*filename="?[^"\r\n]/i.test(body)) return judge({ ...asked, bare: true, body: body.replace(/(form-data;[^\r\n]*filename="?[^"\r\n][^\r\n]*(?:\r?\n[^\r\n]+)*\r?\n\r?\n)[\s\S]*?(?=\r?\n--)/gi, '$1') }, place);
    /* in a business that was given a code is asked for and typed by the hands as well: whoever it is for stands on the list (below) */
    const plainly1 = judge(asked, { ...place, level: 'look', ...(sp.given ? { window: true } : {}) });
    /* signing in through a function of the server: on a page of signing in, with a password, and no number in its address */
    const signsIn = !!asked.action && !plainly1.go && !numbers.length && /^(login|log-?in|signin|sign-?in|auth|כניסה|התחברות)$/i.test(parts.at(-1) ?? '') && fields.some(([k, v]) => /pass(word|wd)?$|pwd|סיסמה/i.test(k) && v);
    /* where a business was given: a page of a code may be called by nothing else. It is known by what is sent, which is somebody or a code, and nothing beside */
    const asksCode = !!sp.given && !sp.in && !plainly1.go && method === 'POST' && !numbers.length && !isGraph && leaves.some((l) => isOn(l.value)) && /^(code|verify|verification|otp|login|log-?in|signin|sign-?in|auth|magic|כניסה|התחברות|קוד|אימות)$/i.test(parts.at(-1) ?? '') && !(parts.length > 1 && !/^(api|rest|v\d+|auth|login|users?|accounts?|public|site|app|sms|phone|email|[a-z]{2})$/i.test(parts.at(-2)))
      && leaves.every((l) => !isOn(l.value) || /^((phone|mobile|tel|mail|email|user|identifier|login|code|otp|pin|password|token|csrf|nonce|remember|captcha|channel|method|locale|lang|language|country|prefix|submit|commit|next|redirect)( (number|no|code|address|name|me|token|to|url))?|user ?name|utf8)$/.test(wordsOf(l.name).map(one).filter((w) => !/^\d+$/.test(w)).join(' ')) || l.name.startsWith('$'));
    const plainly = signsIn || asksCode ? { ...plainly1, go: true, kind: 'entry' } : plainly1;

    const HEB = { קריאה: 'call', קריאות: 'call', לקוח: 'customer', לקוחות: 'customer', לקוחה: 'customer', עובד: 'employee', עובדים: 'employee', עובדת: 'employee', טכנאי: 'employee', טכנאים: 'employee', רכב: 'vehicle', רכבים: 'vehicle', הצעה: 'quote', הצעות: 'quote', משימה: 'task', משימות: 'task', הזמנה: 'order', הזמנות: 'order', תור: 'appointment', תורים: 'appointment', פגישה: 'appointment', פגישות: 'appointment', מוצר: 'product', מוצרים: 'product', חלק: 'part', חלקים: 'part', סניף: 'branch', סניפים: 'branch', מוסך: 'garage', מוסכים: 'garage', עסק: 'business', עסקים: 'business', חנות: 'store', חנויות: 'store', מרפאה: 'clinic', מרפאות: 'clinic', מטופל: 'patient', מטופלים: 'patient', תלמיד: 'student', תלמידים: 'student' };
    /* `one` leaves "branche" of branches and "businesse" of businesses */
    const norm = (kind) => String(kind ?? '').split(' ').filter(Boolean).map((w) => HEB[w] ?? w.replace(/(ch|sh|ss|x)e$/, '$1')).join(' '), endOf = (kind) => norm(kind).split(' ').at(-1);
    const STAFF = /^(worker|employee|user|member|technician|mechanic|staff|agent|assignee|assigned|owner|driver|manager|advisor|adviser|handler|handled|operator|personnel|person|people|responsible|clerk|seller|salesperson|doctor|therapist|teacher|trainer|instructor|coach|author|creator|created|opened|closed|by|profile|contact|performer|performed)$/;
    const GUEST = (w) => VISITOR.test(w) || /^(person|people|user|contact|owner|payer|party|individual|debtor)$/.test(w), CAR = /^(vehicle|car|auto|automobile|bike|motorcycle|truck|van)$/;
    const WORKS = /^(order|call|invoice|payment|job|visit|appointment|ticket|booking|quote|quotation|estimate|offer|proposal|deal|case|repair|purchase|transaction|treatment|reservation|delivery|shipment|sale|claim|loan|project|vehicle|car|bike|truck|pet|message|note|comment|lead|opportunity|task|document|attachment|file|request|inspection|receipt|reminder|shift|session|inquiry|enquiry|issue|incident|report|expense|subtask|step|line|photo|image|contract|agreement|lesson|exam|enrollment|enrolment|registration|membership|cart|return|refund|credit)$/;
    const LISTS = /^(supplier|vendor|distributor|manufacturer|maker|company)$/;
    const serious = (kind) => { const w = endOf(kind); return !LISTS.test(w) && (isPerson(norm(kind)) || STAFF.test(w) || WORKS.test(w)); };
    const some = (kind, list) => norm(kind).split(' ').some((w) => (typeof list === 'function' ? list(w) : list.test(w)));
    const fits = (a, b) => { const [x, y] = [norm(a), norm(b)]; return !x || !y || same(x, y) || (some(x, STAFF) && some(y, STAFF)) || (GUEST(endOf(x)) && GUEST(endOf(y))) || (CAR.test(endOf(x)) && CAR.test(endOf(y))); };
    const at = (map, v) => (map && Object.prototype.hasOwnProperty.call(map, v) ? [map[v]].flat() : null), long = (v) => String(v).length >= 16;
    const stands = (map, v, kind) => { const kinds = at(map, v); return !!kinds && (long(v) || kinds.some((k) => fits(typeof k === 'string' ? k : '', kind))); };
    const names = new Set(Object.values(sp.shown ?? {}).flat().map(norm).filter(Boolean)), isNoun = (kind) => { const w = endOf(kind); return !!w && ([...names].some((k) => same(k, norm(kind))) || serious(kind) || isPerson(norm(kind)) || THING.test(w)); };

    /* the businesses: ours by its numbers and its names, and what is called so and is not ours */
    const own = sp.own ?? [], others = sp.others ?? [], ownKinds = new Set(own.map(([k]) => endOf(k)));
    const isBiz = (kind) => { const w = endOf(kind); return !!w && ownKinds.has(w); };
    const isOwn = (v) => own.some(([, o]) => String(o) === String(v)) || (!!NAME && String(v).includes(NAME)), isOther = (v) => others.some(([k, o]) => k !== 'name' && String(o) === String(v));
    const letters = (v) => /[^\d\W]|\p{L}/u.test(String(v));
    /* our name, and not a longer one that begins with it: "Test studio 70" is not "Test studio 7" */
    const bears = (text) => { const t = String(text ?? ''); for (let i = NAME ? t.indexOf(NAME) : -1; i >= 0; i = t.indexOf(NAME, i + 1)) if (!/[\p{L}\d]/u.test(t[i + NAME.length] ?? ' ')) return true; return false; };

    /* which parts of the address are numbers, also short ones with letters in them; an act and the name of a list are none */
    const many = (w) => one(w) !== w || /(ים|ות)$|^(people|staff|children|media)$/.test(w), afterList = (i) => i > 0 && many(wordsOf(nameOf(parts[i - 1])).at(-1) ?? '');
    const isRef = parts.map((p, i) => {
      if (isNumber(p)) return true;
      if (/^v?\d+$/.test(p) || /\.\w{2,5}$/.test(p) || DOES.test(p.toLowerCase()) || !afterList(i)) return !/^v\d+$/.test(p) && /\d/.test(p) && !/\.\w{2,5}$/.test(p) && !/^[a-z]{2,}[-_]?\d{1,2}$/i.test(p);
      if (at(sp.shown, p) || at(sp.locked, p) || /\d/.test(p)) return true;
      const words = p.replace(/([a-z\d])([A-Z])/g, '$1 $2').split(/[\s_-]+/);
      return /^[A-Za-z_-]{5,}$/.test(p) && words.length > 1 && p.length / words.length <= 2.5;
    });
    const plainParts = parts.filter((_, i) => !isRef[i]), doing = isGraph ? written : [...plainParts, ...toldActs];
    const target = doing.map(kindIn).filter(Boolean).findLast(isNoun) ?? of;
    const pathRefs = parts.flatMap((v, i) => (isRef[i] ? [{ v, kind: kindIn(parts[i - 1] ?? '') || (i > 1 && !isRef[i - 2] ? kindIn(parts[i - 2]) : '') || target, inPath: true, target: true }] : []));

    /* what is sent: which of its values are numbers of a record, and of what. A sum, a day, a size and a place in a row are none, and neither is a colour or a status */
    const LINK = /^(into|with|to|target|source|from|parent|duplicate|original|other|next|previous|after|before|replace|replacement|related|linked|ref|reference)$/, links = [...plainParts, ...told, ...operations].flatMap(wordsOf).some((w) => /^(merge|move|transfer|assign|reassign|link|attach|replace|swap|convert|join|delegate|copy|split)$/.test(w));
    const CARRY = /(^| )(client|request|trace|correlation|device|idempotency|hash|signature|captcha|fingerprint|build|instance|connection|tab|window|state|challenge|verifier|key|token|csrf|nonce|viewstate|digest|checksum|etag|cursor)( |$)/;
    const DESCRIBES = /^(type|kind|statu|status|state|stage|phase|role|permission|theme|format|icon|locale|timezone|title|range|scale|day|hour|coordinate|dimension)$/;
    const JUNK = /^(json|i|input|arg|args|option|item0|self|this)$/;
    /* { order: [{ id: 9 }] } of an act that puts things in a row */
    const sorts = /(^|[/_-])(re-?order|sort|arrange|rearrange|positions?|sequence)$/i.test(parts.at(-1) ?? ''), isRow = (w) => sorts && /^order(ing)?$/i.test(w);
    const wayKind = (way) => [...way].filter((w) => !isRow(w)).reverse().map((w) => kindIn(String(w).replace(/_?attributes$/i, '')).split(' ').filter((x) => x && !BOX.test(x) && !JUNK.test(x) && x.length > 1).join(' ')).find(Boolean) ?? '';
    const isPlain = (e, words, end) => DAY.test(e.v) || AMOUNT.test(end) || WHEN.test(end) || COUNTS.test(end) || (ABOUT.test(end) && end !== 'code') || DESCRIBES.test(end) || (words.length > 0 && OFLIST.test(end));
    /* a column is called by a word as well: columnId: "done" */
    const isKey = (v, kind) => /^[a-z][a-z_-]{0,30}$/i.test(v) && !at(sp.locked, v) && !isBiz(kind) && !serious(kind) && !isPerson(norm(kind));
    const doubtOf = (v) => (long(v) && !at(sp.shown, v) ? (at(sp.unsure, v) ?? []).find((k) => k && serious(k)) : undefined);
    const refOf = (e) => {
      const words = wordsOf(e.name).map(one).filter((w, i, all1) => all1.length < 2 || !/^(eq|in)$/.test(w)), end = words.at(-1) ?? '', named1 = fieldOf(e.name).kind;
      if (/^(0|-\d+|new|(new|tmp|temp|temporary|draft|local|optimistic)[-_]?[\w-]*)$/i.test(e.v)) return null;
      /* { keepId, removeId }, { sourceId }: the name says no kind, or another one. A long number that was shown here as work or somebody of whom nothing says whose they are is that one */
      const shownAs = doubtOf(e.v);
      if (shownAs && !(named1 && fits(shownAs, named1))) return { ...e, kind: shownAs };
      if (e.isId) { const kind = named1 || wayKind((e.way ?? []).slice(0, -1)) || (e.asked && !inPath.length ? target : '') || target; return OFLIST.test(endOf(kind)) || DESCRIBES.test(endOf(kind)) || isKey(e.v, kind) ? null : { ...e, kind, unnamed: !named1 && !wayKind((e.way ?? []).slice(0, -1)), target: !named1 && !wayKind((e.way ?? []).slice(0, -1)) || same(norm(kind), norm(target)) }; }
      if (e.who) return null;
      if (e.listed && !(end !== 'order' && isPlain(e, words, end))) return { ...e, kind: isNoun(named1) && end !== 'order' ? named1 : '' };
      /* a span of time: nextVisitIn: 14 */
      if (!e.isId && /^\d{1,4}$/.test(e.v) && /^[^ ].* (in|within|every)$/.test(wordsOf(e.name).join(' '))) return null;
      const joins = words.length > 1 && /^(swap|merge|exchange|replace|switch|combine|link|attach|move|copy)$/.test(words[0]);
      if ((links || joins) && LINK.test(end) && !DAY.test(e.v)) return { ...e, kind: (words.length === 1 || joins) && !/assign|transfer|delegate/.test(line(doing.flatMap(wordsOf))) ? target : '' };
      if (end === 'order' && /^\d+$/.test(e.v)) return Number(e.v) > 50 ? { ...e, kind: 'order' } : null;
      if (/ (assigned|handled|created|opened|closed|performed) (to|by) $/.test(line(words)) && /^\d+$/.test(e.v)) return { ...e, kind: 'worker' };
      if (e.unsure) { const noun = words.filter((w) => !/^(no|num|number|nr|ref|code|key)$/.test(w)).join(' '); return serious(noun) || isBiz(noun) ? { ...e, kind: noun, target: same(norm(noun), norm(target)) } : !noun && end !== 'code' && method !== 'POST' ? { ...e, kind: target } : null; }
      if (isPlain(e, words, end)) return null;
      if (long(e.v)) return CARRY.test(words.join(' ')) || /\s/.test(e.v) ? null : { ...e, kind: isNoun(named1) ? named1 : '' };
      if (!/^\d+$/.test(e.v)) return at(sp.locked, e.v) || isBiz(named1) ? { ...e, kind: named1 } : null;
      return isBiz(named1) || serious(named1) || isPerson(norm(named1)) || INSIDE.test(endOf(named1)) || CAR.test(endOf(named1)) || (names.has(norm(named1)) && one(end) === end) ? { ...e, kind: named1 } : null;
    };
    /* what goes in one value: eq.17, in.(17,18), "17,18", and a number with its kind: gid://app/Call/17 */
    const KINDED = /(?:^|[/:#])([A-Za-z][\w-]*)[/:#](\d+)$/, apart = (r) => {
      const said = /^(eq|is|in)\.\(?(.*?)\)?$/.exec(r.v);
      return (said ? said[2] : r.v).split(/[,;|]/).map((v) => v.trim().replace(/^"|"$/g, '')).filter(Boolean).flatMap((v) => { const m = !at(sp.shown, v) && KINDED.exec(v); return m ? [{ ...r, v: m[2], kind: kindIn(m[1]) || r.kind }] : [{ ...r, v }]; });
    };
    const ROAD = /(^| )(url|uri|link|path|href|redirect|return|next|callback|referer|referrer|page|route|src|file|filename)( |$)/;
    const kinded = leaves.filter((l) => typeof l.value === 'string' && l.value.length < 200 && !/\s|^https?:/i.test(l.value) && KINDED.test(l.value) && !DAY.test(l.value) && !fieldOf(l.name).isId && !ROAD.test(line(wordsOf(l.name)))).map((l) => ({ name: l.name, v: l.value, kind: '', way: l.way }));
    /* and { id: { _eq: 17 } } that is written into a GraphQL text itself */
    const asksWhere = isGraph ? [json].flat().map((op) => String(op?.query ?? '')).join(' ') : '';
    const inWhere = [...asksWhere.matchAll(/(\w+)\s*:\s*\{\s*_?(?:eq|equals|in)\s*:\s*(\[[^\]]*\]|"[^"]*"|[\w-]+)/g)].filter(([, name]) => fieldOf(name).isId).map(([, name, v]) => { const kind = fieldOf(name).kind; return { name, v: v.replace(/[[\]"\s]/g, ''), kind: kind || target, target: !kind || same(norm(kind), norm(target)), way: ['where', name] }; });
    /* and several in one value: { orders: "…,…" }, "order:…", "/orders/…" */
    const joined1 = leaves.filter((l) => typeof l.value === 'string' && l.value.length < 5000 && /[,;|:/]/.test(l.value) && !/\s/.test(l.value)).flatMap((l) => l.value.split(/[,;|:/]/).filter((v) => doubtOf(v)).map((v) => ({ name: l.name, v, kind: doubtOf(v), way: l.way })));
    const refs = [...pathRefs, ...sentIds.map(refOf).filter(Boolean), ...inWhere, ...kinded, ...joined1].flatMap(apart);
    /* THE PLACE OF A FILE is an address as well: "garage/3/calls/700/card.pdf" in `key`, in `path` or in the name of the file. The folder of a business and the folder of a record are asked like the
       numbers of any address. They only hold: a place in a store proves nothing of what the request is on */
    const placesIn = (text) => {
      const steps1 = plain(text).split(/[/\\:]+/).filter(Boolean), folders = steps1.slice(0, /[/\\:]\s*$/.test(plain(text)) || !/\.\w{2,5}$/.test(steps1.at(-1) ?? '') ? undefined : -1);
      if (/:\/\//.test(text)) return [];
      return folders.flatMap((v, i) => {
        const joined = /^(\p{L}+)[-_](\d+)$/u.exec(v), kind = joined ? kindIn(joined[1]) : kindIn(folders[i - 1] ?? ''), id = joined ? joined[2] : v, isOne = isNumber(id) || (/\d/.test(id) && !!at(sp.shown, id));
        if (letters(v) && isOther(v) && !isOwn(v)) return [{ v, kind: [...ownKinds][0] ?? '' }];
        if (isBiz(kind)) return isOne || isOther(id) ? [{ v: id, kind }] : [];
        /* the number of a business may stand first, with no name before it */
        if (i === 0 && folders.length > 1 && !joined && isOther(v) && !isOwn(v)) return [{ v, kind: [...ownKinds][0] ?? '' }];
        /* a year and its month, and the size of a picture */
        return isOne && !/^(19|20)\d\d$/.test(id) && !/\d{4}|^(images?|photos?|pictures?|files?|media|thumbnails?)$/i.test(joined ? '' : folders[i - 1] ?? '') && kind && (serious(kind) || names.has(norm(kind))) ? [{ v: id, kind }] : [];
      });
    };
    /* the way of a page and the name under which a choice is kept look the same: a file is spoken of, or the value is one */
    const ofFiles = has('file|upload|storage|attachment|photo|image|picture|document|presign|presigned|blob|bucket|media|asset|object', path) || /form-data;[^\r\n]*filename=/i.test(body ?? ''), placed = [...leaves.filter((l) => typeof l.value === 'string' && l.value.length < 500 && (ofFiles || /\.\w{2,5}$|\w\/$/.test(l.value)) && /(^| )(key|path|folder|prefix|file ?name|object|destination|dir|directory|location)$/.test(wordsOf(l.name).join(' '))).map((l) => l.value), ...[...(body ?? '').matchAll(/form-data;[^\r\n]*filename="([^"\r\n]*)"/gi)].map(([, name]) => name)].flatMap(placesIn);
    /* two acts in one request: a number without a kind has to be of both */
    const kindsWritten = isGraph ? [...new Set(written.map(kindIn).map(norm).filter(Boolean))] : [];

    /* WHOEVER CHOOSES A BUSINESS says which one: by its number, by its name in an address, or by its own name; and so does a write that goes straight into one. Compared is like with like: a number says
       nothing of ours where ours is known by its name alone. What is signed in with beside a phone or a password is a code that people type, and that is a door like any other */
    const FIRM = /^(business|tenant|org|organi[sz]ation|workspace|ws|company|garage|clinic|merchant|studio|gym|salon|agency|franchise|shop|store|school|עסק|מוסך|חנות|מרפאה)$/, SURELY = /^(business|org|organi[sz]ation|workspace|ws)$/, isFirm = (kind) => isBiz(kind) || FIRM.test(endOf(kind));
    const entering = plainly.go && plainly.kind === 'entry', typesWho = fields.some(([k, v]) => v && /(^| )(password|passwd|pwd|pass|otp|pin|phone|mobile|mail|email|user ?name|login|code)$/.test(wordsOf(k).join(' ')) && !isFirm(fieldOf(k).kind));
    const PICKS = /^(choose|select|switch|pick|enter|activate|use|impersonate|בחר|בחירה|החלף|מעבר)$/, units = [...plainParts, ...told, ...operations].map((p) => wordsOf(nameOf(p)).map(one)), picks = units.some((u) => u.some((w) => PICKS.test(w))), ofPeople = /^(api|rest|graphql|v\d+|app|auth|me|session|user|account|profile|preference|setting)$/;
    /* "switch" with nothing beside it of what: among businesses */
    const isBare = !isRef.some(Boolean) && units.flat().some((w) => /^(choose|switch|בחר|החלף)$/.test(w)) && units.flat().filter((w) => !ofPeople.test(w)).every((w) => PICKS.test(w)), ofFirm = isBare || units.some((u) => u.some(isFirm)), hasFirm = (u) => !!u?.some(isFirm), besideFirm = isBare || units.some((u, i) => u.some((w) => PICKS.test(w)) && [u, units[i - 1], units[i + 1]].some(hasFirm));
    const formOf = (v) => (/^\d+$/.test(v) ? 'number' : /\s|[^\x00-\x7f]/.test(v) ? 'name' : long(v) ? 'long' : 'word'), chosen = [
      ...leaves.filter((l) => l.value !== null && ['string', 'number'].includes(typeof l.value)).flatMap((l) => {
        const f = fieldOf(l.name), v = String(l.value).trim(), isPlain1 = /^(slug|name|code|value|to|target|key|handle)$/i.test(l.name), kind = (isPlain1 ? '' : f.kind) || kindIn(l.way.at(-2) ?? ''), isIt = f.isId || f.kind || isPlain1;
        return !isIt ? [] : isFirm(kind) ? [{ v, kind, surely: (SURELY.test(endOf(kind)) && isNumber(v)) || /(^| )(current|active|selected)( |$)/.test(wordsOf(l.name).join(' ')), isNow: /(^| )(current|active|selected|last|default)( |$)/.test(wordsOf(l.name).join(' ')) || (hasFirm(units[plainParts.length - 1]) && units.slice(0, plainParts.length - 1).flat().every((w) => ofPeople.test(w))) }] : !kind && picks && ofFirm ? [{ v, kind: '' }] : [];
      }),
      ...parts.flatMap((p, i) => (i > 0 && isFirm(kindIn(parts[i - 1])) && (isRef[i] || !DOES.test(p.toLowerCase()) && picks && !/^(choose|select|pick|enter|use)$/i.test(p) && (one(parts[i - 1].toLowerCase()) !== parts[i - 1].toLowerCase() || one(p.toLowerCase()) === p.toLowerCase())) ? [{ v: p, kind: kindIn(parts[i - 1]), surely: isRef[i] && SURELY.test(endOf(kindIn(parts[i - 1]))) }] : [])),
    ].filter(({ v }) => v !== ''), picked = !reading && ((entering && !typesWho) || picks) ? chosen : reading ? [] : chosen.filter((c) => c.surely && !entering);
    const strays = picked.filter(({ v, kind }) => !isOwn(v) && !stands(sp.shown, v, kind) && (formOf(v) === 'name' ? !!NAME && isFirm(kind) : own.some(([, o]) => formOf(String(o)) === formOf(v)))), choosesOurs = entering && !typesWho && chosen.length > 0 && chosen.every(({ v }) => isOwn(v));
    /* the same among the acts of the work, where the one that is chosen cannot be compared, or nobody says which: it goes, and from there on nothing tells in which business this browser stands */
    const isKnownHere = ({ v, kind }) => isOwn(v) || stands(sp.shown, v, kind), moves = !reading && !entering && (chosen.some((c) => c.isNow && !isKnownHere(c)) || (picks && ofFirm && (chosen.length ? !chosen.every(isKnownHere) : besideFirm)));
    const door = new RegExp(`^(log ?out|sign ?out|end session|יציאה|התנתקות)$`).test(line(wordsOf(nameOf(parts.at(-1) ?? ''))).trim()) || (method === 'DELETE' && plainly.kind === 'entry') ? 'out' : plainly.go && plainly.kind === 'entry' ? (fields.some(([k, v]) => /^refresh_?token$/i.test(k) || (/^grant_?type$/i.test(k) && /refresh/i.test(v))) || /refresh/.test(last) || url.searchParams.get('grant_type') === 'refresh_token' || (sp.in && choosesOurs) ? 'same' : 'in') : null;
    /* by these somebody signs in later; and the days that the check itself wrote, which prove nothing */
    const logins = leaves.filter((l) => typeof l.value === 'string' && l.value.trim() && /(^| )(mail|email|phone|mobile|user ?name|login|user|identifier)( |$)/.test(line(wordsOf(l.name).map(one)).trim())).map((l) => l.value.trim().toLowerCase()).slice(0, 200);
    const days = leaves.map((l) => String(l.value ?? '')).filter((v) => DAY.test(v) || /^\d{4}-\d{2}-\d{2}T/.test(v)).slice(0, 200);
    /* a long number that was met nowhere was made up by the page for something new */
    const RANDOM = /^([0-9a-f]{8}-[0-9a-f]{4}-[47][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}|[0-9A-HJKMNP-TV-Z]{26}|[0-9a-f]{24}|[0-9a-f]{32}|c[a-z0-9]{24}|[a-z][a-z0-9]{23}|(?=.*\d)[A-Za-z0-9]{20}|(?=.*\d)[\w-]{21})$/i;
    const isMoment = (v) => /^1[5-9]\d{11}$/.test(v) && Math.abs(Number(v) - Date.now()) < 2 * 86400000, madeUp = (v) => (RANDOM.test(v) || isMoment(v)) && !sp.blind && !at(sp.heard, v) && !at(sp.locked, v) && !at(sp.unsure, v);
    /* the words that the check writes inside: by them its records are known again. No password, no status, no number */
    const texts = [...new Set(leaves.filter((l) => { const w = wordsOf(l.name).map(one), v = l.value, end = w.at(-1) ?? ''; return typeof v === 'string' && v.trim() && v.length < 500 && /\p{L}{2}|\d{7}/u.test(v) && !DAY.test(v) && !/^\d{4}-\d\d-\d\dT/.test(v) && !fieldOf(l.name).isId && !/(pass|pwd|secret|token|csrf|nonce|captcha|otp|pin|signature|hash|verif)/i.test(l.name)
      && (/(name|title|subject|description|note|text|comment|remark|address|plate|phone|mobile|mail|complaint|problem|label|message|content|summary|model)$/.test(w.join('')) || (!DESCRIBES.test(end) && !ABOUT.test(end) && !OFLIST.test(end) && !WHEN.test(end) && (/\p{L}\s+\p{L}/u.test(v) || /[^\x00-\x7f]/.test(v)))); }).map((l) => String(l.value).toLowerCase().trim()).map((v) => (/@|^[+\d][\d ()./-]{6,}$/.test(v) ? bare(v) : (v.match(/[\p{L}\d]+/gu) ?? []).join(' '))).filter(Boolean))].slice(0, 300);
    const strangeRef = (r) => !isBiz(r.kind) && !stands(sp.shown, r.v, r.kind);
    const tell = (go, kind, more) => ({ go, kind, what, ...(go ? { spaceOf, door, ...(moves ? { moves } : {}), logins, days, texts, brought: refs.filter((r) => strangeRef(r) && !stands(sp.unsure, r.v, r.kind) && madeUp(r.v)).map((r) => [r.v, norm(r.kind)]), unknown: refs.some((r) => serious(r.kind) && strangeRef(r) && !stands(sp.locked, r.v, r.kind)), heard: refs.filter((r) => long(r.v) && strangeRef(r)).map((r) => r.v), makes, kindOf: target, ways: parts.flatMap((p, i) => (i > 0 && isOwn(p) ? [`/${parts.slice(0, i).join('/')}/`] : [])) } : {}), ...more });

    /* what it does */
    const did = [...plainParts, ...told, ...operations, ...(asked.action && asked.pressed ? [asked.pressed] : [])].flatMap(wordsOf).map(one), says1 = (list) => did.some((w) => list.test(w)), didLine = line(did);
    const verbs = isGraph ? written.flatMap(wordsOf).map(one) : [...wordsOf(nameOf(plainParts.at(-1) ?? '')), ...toldActs.flatMap(wordsOf)].map(one);
    const erases = method === 'DELETE' || has(ERASE, didLine), CHANGES = /^(update|edit|change|modify|patch|set|rename|clear|empty|archive|unarchive|restore|close|reopen|cancel|void|approve|reject|accept|decline|confirm|complete|finish|reset|mark|toggle|enable|disable|activate|deactivate|lock|unlock|bulk|mass|replace|reassign)$/;
    const changes = erases || ['PUT', 'PATCH'].includes(method) || verbs.some((w) => CHANGES.test(w)) || reading, makes = method === 'POST' && !changes && !isRef.at(-1);

    const allowedBy = (sp.allow ?? []).map((a) => (typeof a === 'string' ? a : a?.what)).filter(Boolean), acts1 = [...new Set([...written, ...(toldActs.length ? toldActs : [])])];
    const isAllowed = allowedBy.some((entry) => (entry.includes(' ') ? matches([entry]) && !acts1.length : acts1.length > 0 && acts1.every((a) => allowedBy.includes(a))));
    const opening = (sp.by ?? []).find((entry) => (entry.includes(' ') ? matches([entry]) : acts1.includes(entry)));

    /* ANOTHER BUSINESS, by its number or its name, wherever it stands: also for who only looks */
    const beside = (asked.beside ?? []).filter(([, v]) => v), otherNames = others.filter(([k, v]) => k === 'name' && String(v).trim().length > 5 && !NAME.includes(String(v).trim())).map(([, v]) => String(v).trim());
    const hasName = (text) => otherNames.some((n) => { const i = String(text).indexOf(n); return i >= 0 && !/[\p{L}\d]/u.test(String(text)[i - 1] ?? ' ') && !/[\p{L}\d]/u.test(String(text)[i + n.length] ?? ' '); });
    const byName = parts.some((p, i) => !/^\d+$/.test(p) && isOther(p) && !isOwn(p) && i < parts.length) || url.hostname.split('.').some((l) => letters(l) && isOther(l) && !isOwn(l)) || beside.some(([, v]) => letters(v) && isOther(v) && !isOwn(v)) || parts.some(hasName)
      || leaves.some((l) => typeof l.value === 'string' && l.value.length > 3 && letters(l.value) && isOther(l.value) && !isOwn(l.value));
    const known = [...refs, ...placed].some((r) => isBiz(r.kind) && isOther(r.v) && !isOwn(r.v)) || beside.some(([k, v]) => isBiz(fieldOf(k).kind) && isOther(v) && !isOwn(v)) || byName;
    const older = [...refs, ...placed].some((r) => stands(sp.locked, r.v, r.kind) && !(at(sp.locked, r.v) ?? []).includes('') || (at(sp.locked, r.v) && !r.kind));
    /* A BUSINESS THAT SOMEBODY ELSE MADE FOR THE CHECK: one signs in there only as somebody of its list. A phone that is nobody's by its form is somebody's there: the people of the sample
       businesses carry such phones, and so may whoever owns the site. The second step, with the code alone, goes after a first one of the list */
    if (sp.given) {
      const contactsOf = (v) => [...(String(v).match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []), ...(String(v).match(/(?<![\w.+-])(\+\d|0\d)[\d ()-]{6,14}\d(?![\w-])/g) ?? [])];
      const whoComes = [...new Set([...logins, ...leaves.flatMap((l) => contactsOf(l.value ?? '')), ...query.flatMap(([, v]) => contactsOf(v)), ...parts.flatMap(contactsOf)].map(bare))].filter(Boolean), list = (sp.given.contacts ?? []).map(bare);
      const isDoor = door === 'in' || (reading && whoComes.length > 0 && !sp.in && [...parts, ...operations].flatMap(wordsOf).some((w) => /^(login|signin|sign|auth|otp|code|verify|verification|magic|token|session|כניסה)$/.test(w)));
      if (isDoor && sp.tries) return tell(false, 'tries');
      if (isDoor && !(whoComes.length ? whoComes.every((v) => list.includes(v)) : sp.stepped)) return tell(false, 'unlisted');
    }
    if (sp.tries && door === 'in') return tell(false, 'tries');
    if (strays.length && !opening && door !== 'out') return tell(false, 'another');
    /* A CODE THAT DOES SOMETHING TO A RECORD (`otp/verify { orderId, otp }` hands it over) is an act on it: whoever is in gives one only for what is surely ours, and none that pays */
    if (plainly.go && plainly.kind === 'entry' && door === 'in' && sp.in) {
      const isAsked0 = (l) => /^(challenge|request|verification|attempt|transaction|otp|code)( ?id| token| ref)$/.test(wordsOf(l.name).map(one).join(' '));
      const on = refs.filter((r) => serious(r.kind) && !isBiz(r.kind) && !isPerson(norm(r.kind)) && !some(r.kind, STAFF) && !/^(session|request)$/.test(endOf(r.kind)) && !leaves.some((l) => isAsked0(l) && String(l.value) === r.v)), off = on.filter((r) => !stands(sp.shown, r.v, r.kind) || (stands(sp.unsure, r.v, r.kind) && !at(sp.shown, r.v)?.some((k) => k && fits(k, r.kind))));
      if (on.length && sp.stopped) return tell(false, 'stopped');
      if (off.length) return tell(false, off.every((r) => stands(sp.unsure, r.v, r.kind)) ? 'unsure' : 'unshown');
      if (leaves.some((l) => /^(purpose|reason|action|scope|for|kind|type)$/i.test(l.name) && wordsOf(String(l.value ?? '')).map(one).some((w) => /^(pay|payment|charge|checkout|purchase|transfer|withdraw|withdrawal|payout|refund)$/.test(w)))) return tell(false, 'pay');
      /* nor one that closes or erases what it does not name */
      if (!on.length && leaves.some((l) => /^(purpose|reason|action|scope|for|kind|type)$/i.test(l.name) && wordsOf(String(l.value ?? '')).map(one).some((w) => /^(close|delete|remove|erase|cancel|terminate|deactivate|disable|destroy|wipe|reset|transfer)$/.test(w)))) return tell(false, 'system');
    }
    if (plainly.go && ['read', 'entry'].includes(plainly.kind)) return known ? tell(false, 'another') : older ? tell(false, 'older') : tell(true, plainly.kind);
    if (door === 'out' && !numbers.length) return tell(true, 'entry');
    if (plainly.kind === 'counts') return tell(false, 'counts');

    /* `{ barcode: 1042 }`, `{ number }`: an act on work that says which one by nothing but the number that people see. Each business may count from one, so it goes only where that number was shown here as ours */
    const actOf = wordsOf(nameOf(parts.at(-1) ?? '')).map(one), isPart0 = /^(note|comment|remark|photo|picture|image|file|attachment|line|item|step)$/.test(actOf.at(-1) ?? ''), isNew0 = !isNumber(parts.at(-1) ?? '') && (/^(open|create|add|new|insert|register|book)$/.test(actOf[0] ?? '') || (actOf.length === 1 && many(wordsOf(nameOf(parts.at(-1) ?? ''))[0])));
    const isOnlyNumber = (l) => {
      const v = String(l.value ?? '').trim().replace(/^eq\./, ''), short1 = v.replace(/^[^\d]+/, ''), kindsOf = (map, x) => (at(map, x) ?? []).filter((k) => k && serious(k)), isOne = (x) => (at(sp.shown, x) ?? []).some((k) => !k || !target || same(endOf(k), endOf(target)) || (isPart0 && serious(k)));
      if (!/^\p{L}{0,8}[ #№/-]{0,2}\d[\d/-]{0,11}[a-z]?$/iu.test(v) || DAY.test(v) || isOne(v) || isOne(short1)) return false;
      const w = wordsOf(l.name).map(one), says = w.every((x) => /^(reference|ref|no|num|nr|number|docket|record|doc|document|barcode|qr|scan|scanned|slip|ticket|tag|folio|serial|identifier|code|key|internal|display|public|short|מספר)$/.test(x));
      /* the number under which a doubtful one was shown here, under whatever name it goes, also for something new that is tied to it */
      if (!COUNTS.test(w.at(-1) ?? '') && !AMOUNT.test(w.at(-1) ?? '') && [v, short1].some((x) => x.length > 2 && !at(sp.shown, x) && (kindsOf(sp.unsure, x).length || kindsOf(sp.locked, x).length)) && !fieldOf(l.name).isId) return true;
      /* a day, a shelf and a house have numbers of their own: it is which one only of work and of people */
      const isWork0 = !target || norm(target).split(' ').every((x) => /^(get|find|search|lookup|query|scan|and|or|then)$/.test(x) || CHANGES.test(x)) || /^(work|scan)$/.test(endOf(target)) || (serious(target) && !/^(profile|contact|by)$/.test(endOf(target))) || [sp.unsure, sp.locked].some((map) => Object.values(map ?? {}).flat().some((k) => k && same(norm(k), norm(target))));
      return says && isWork0 && (!isNew0 || isPart0);
    };
    const isLooking = actOf.some((w) => /^(search|find|lookup|filter|query)$/.test(w)) && !actOf.some((w) => CHANGES.test(w)), isWhich0 = (l) => !reading && !isLooking && isOnlyNumber(l) && ![...refs, ...placed].some((r) => isOwn(r.v) || stands(sp.shown, r.v, r.kind));

    const strange = leaves.filter((l) => {
      if (!strangerIn(l) || / serial $/.test(line(wordsOf(l.name).map(one).filter((w) => !/^(no|number|num|code)$/.test(w))))) return false;
      const v = String(l.value ?? '').trim(), all1 = [...(v.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []), ...(v.match(/(?<![\w.+-])(\+\d|0\d)[\d ()-]{6,14}\d(?![\w-])/g) ?? []).filter((n) => !DAY.test(n))];
      return !(all1.length ? all1 : [v]).every(isNobodys);
    });
    /* the card of a student or of a member is a record like any other: it was shown inside, and nothing on it pays */
    const isRecord = (v) => { const kinds = (at(sp.shown, v) ?? []).map(endOf); return kinds.includes('card') && !kinds.includes('bankcard'); };
    const isCard = (l) => { const w = line(wordsOf(l.name).map(one)), v = String(l.value ?? '').trim(); return (isOn(v) && ((/ card id $/.test(w) && !isRecord(v)) || / (cvv|cvc|cvv2|iban) | (card|cc|credit) (number|no|num|token) | (cc|credit) (card )?id | credit card | payment (token|nonce|intent|method id|method nonce) | (stripe|paypal|tranzila|cardcom) /.test(w))) || /^(tok|pm|pi|src|card|cus|ba|seti)_\w{4,}/.test(v) || (/^(?:\d[ -]?){13,19}$/.test(v) && !/ (id|time|date|at|barcode|ean|gtin|tracking) /.test(w) && !/^1[5-9]\d{11}$/.test(v)); };
    const money = leaves.some((l) => /(^| )(amount|sum|iban|bank|account)( |$)/.test(line(wordsOf(l.name)).trim()) && isOn(l.value));
    /* money that goes back on a payment that the check wrote down: nobody paid it, so it is a paper too */
    const goesBack = refs.some((r) => !isBiz(r.kind) && !isPerson(norm(r.kind)) && WORKS.test(endOf(r.kind)));
    /* an order to a bank, that somebody signs: it takes money by itself from then on, and the form may ask for the account on another page */
    const ordersBank = / (mandate|sepa|standing order|direct debit|הוראת קבע|הרשאה לחיוב) /.test(didLine) && !refs.some((r) => !isBiz(r.kind));
    const really = ordersBank || leaves.some(isCard) || says1(/^(charge|payout|withdraw|withdrawal|subscription|checkout|purchase|buy|procurement|prepay|preauth|debit|disburse|payroll|billing|upgrade|חיוב|חייב|סליקה|רכישה|רכש)$/) || (says1(/^(refund|זיכוי)$/) && !goesBack) && !/ billing address /.test(didLine)
      || (says1(/^subscribe$/) && !says1(/^(push|newsletter|notification|channel|topic|webhook)$/)) || (says1(/^capture$/) && !says1(/^(photo|image|picture|signature|screen)$/)) || (says1(/^transfer$/) && (money || says1(/^(bank|money|fund|wallet)$/)))
      || (says1(/^(order|reorder|po)$/) && (says1(/^(supplier|vendor|distributor|stock|replenish|wholesale)$/) || leaves.some((l) => isOn(l.value) && / (supplier|vendor|distributor) /.test(line([...l.way.flatMap(wordsOf)].map(one))))))
      || leaves.some((l) => doesBeside(l) === 'pay' && isYes(l.value) && wordsOf(l.name).map(one).some((w) => /^(charge|refund|capture|withdraw|buy|purchase|subscription|pay)$/.test(w)) && !wordsOf(l.name).map(one).some((w) => /^(invoice|receipt)$/.test(w)));

    /* BEFORE A BROWSER IS IN it looks and no more, but for the one act by which the business comes into being */
    const signsUp = /^(sign-?up|register|registration|onboarding|create-?account|הרשמה)$/i.test(parts.at(-1) ?? '') && parts.slice(0, -1).every((p) => /^(api|rest|v\d+|auth|users?|accounts?|public|site|app|[a-z]{2})$/i.test(p)) || written.some((w) => /^(sign_?up|register|registerUser|register(Business|Tenant|Organization|Company))$/i.test(w));
    if (!sp.in) {
      if (!opening) return tell(false, 'outside');
      if ((sp.used ?? []).includes(opening)) return tell(false, 'again');
      if (body === null || unclear || (isGraph && (!json || typeof json !== 'object' || unnamed))) return tell(false, 'unread');
      if (known || refs.some((r) => isOther(r.v)) || sentIds.some((e) => e.isId && /^(garage|business|tenant|org|organi[sz]ation|workspace|company|clinic|shop|store|school|franchise)$/.test(endOf(fieldOf(e.name).kind)))) return tell(false, 'another');
      if (really) return tell(false, 'pay');
      if (strange.length) return tell(false, 'whose', { fields: [...new Set(strange.map((l) => l.name))] });
      if (opening === sp.by.at(-1) && !leaves.some((l) => String(l.value ?? '').includes(NAME))) return tell(false, 'nameless');
      return tell(true, 'opens', { opens: opening });
    }
    if (sp.stopped) return tell(false, 'stopped');
    if (opening) return tell(false, 'again');
    if (leaves.some(isWhich0)) return tell(false, 'unshown');

    /* somebody who is in does not sign up once more, by whatever address */
    if (signsUp) return tell(false, 'again');

    /* a picture that is sent as it is, to a record of ours */
    const isFile = body === null && /^(image|video|audio)\/|^application\/(pdf|octet-stream|zip)/i.test(asked.type ?? '') && refs.length > 0;
    if ((body === null && !isFile) || (unclear && !isFile) || (isGraph && !reading && (!json || typeof json !== 'object' || unnamed))) return tell(false, 'unread');

    const wrongBiz = [...refs, ...placed].some((r) => isBiz(r.kind) && !isOwn(r.v)) || beside.some(([k, v]) => isBiz(fieldOf(k).kind) && !isOwn(v)) || parts.some((p, i) => i > 0 && !isRef[i] && i < parts.length - 1 && afterList(i) && isBiz(kindIn(parts[i - 1])) && !isOwn(p) && !DOES.test(p.toLowerCase()))
      || (sp.ways ?? []).some((w) => here.startsWith(w) && !isOwn(here.slice(w.length).split('/')[0])) || leaves.some((l) => typeof l.value === 'string' && letters(l.value) && isBiz(fieldOf(l.name).kind) && norm(fieldOf(l.name).kind).split(' ').length === 1 && !isOwn(l.value));
    if (known || wrongBiz || leaves.some((l) => typeof l.value === 'string' && hasName(l.value))) return tell(false, 'another');
    if (older) return tell(false, 'older');
    /* A trial that turns into a payment has to be ended: once that was allowed, our own plan may be ended, and never bought, raised or renewed */
    const PLAN = /^(plan|subscription|tier|edition|trial|billing|renewal|membership)$/, planned = leaves.filter((l) => { const w = wordsOf(l.name).map(one).join(' '); return /^((new|target|selected|subscription|current)? ?(plan|tier|edition)( id| name| code)?|(subscription )?statu|(auto ?)?renew(al)?|cancel( at period end)?)$/.test(w); });
    const ENDED = /^(none|free|cancel|cancell?ed|end|ended|stop|stopped|off|no|false|0|)$/i, isEnd = (l) => (/^cancel/i.test(l.name) ? isYes(l.value) : ENDED.test(String(l.value ?? '').trim()));
    const endsPlan = (did.some((w) => PLAN.test(w)) || (planned.length > 0 && (isBiz(target) || /^(account|profile|setting|me|)$/.test(endOf(target))) && leaves.some((l) => wordsOf(l.name).map(one).some((w) => PLAN.test(w) || w === 'renew')))) && !leaves.some(isCard) && !money && planned.every(isEnd) && !parts.some((p, i) => isRef[i] && !isOwn(p)) && (planned.length > 0 || method === 'DELETE' || says1(/^(cancel|end|stop|terminate|downgrade)$/)) && ![...did, ...leaves.filter((l) => !planned.includes(l)).flatMap((l) => wordsOf(l.name).map(one))].some((w) => /^(renew|upgrade|resume|reactivate|restart|buy|purchase|checkout|raise|extend|start|subscribe|activate|charge|refund|payout|withdraw|withdrawal|transfer|pay|payment|payroll|order|invoice|capture|deposit)$/.test(w))
      && !plainParts.some((p, i) => i > 0 && /^(plans|subscriptions|tiers)$/i.test(plainParts[i - 1]) && !DOES.test(p)) && !refs.some((r) => !isBiz(r.kind));
    /* one that was given is closed by whoever gave it, and so is its plan */
    if (sp.given) {
      const biz = (kind) => isBiz(kind) || /^(garage|business|tenant|org|organi[sz]ation|workspace|company|clinic|shop|store|school|franchise|studio|gym|salon|account|me)$/.test(endOf(kind)), at1 = plainParts.at(-1) ?? '';
      const ends = /^(close|deactivate|disable|terminate|cancel|suspend|archive|shut|freeze|erase|delete|remove|destroy|leave|wipe|purge|reset|transfer)$/, itself = biz(target) && (biz(kindIn(at1)) || toldActs.some((a1) => biz(kindIn(a1))) || isGraph || DOES.test(at1.toLowerCase()) || ends.test(at1.toLowerCase()));
      if (endsPlan || (itself && (erases || says1(ends) || leaves.some((l) => /^(is )?(active|enabled|disabled|statu|status|state|closed|suspended|archived|deleted|frozen)( at)?$/.test(wordsOf(l.name).map(one).join(' ')))))) return tell(false, 'given');
    }
    if (endsPlan) return isAllowed && !sp.unwatched ? tell(true, 'space') : tell(false, really ? 'pay' : 'system');
    if (really) return tell(false, 'pay');
    if (strange.length) return tell(false, 'whose', { fields: [...new Set(strange.map((l) => l.name))] });
    /* NOBODY WATCHES: a round of the guard, long after the check. What was opened then for whoever sat beside it sends nothing now, by itself neither, to the person's own phone */
    if (sp.unwatched && leaves.some((l) => { const v = String(l.value ?? ''), found = [...mailsIn(v), ...(v.match(/(?<![\w.+-])(\+\d|0\d)[\d ()-]{6,14}\d(?![\w-])/g) ?? [])]; return (found.length ? found : knows(l.name) ? [v] : []).some(reachesUs); })) return tell(false, 'tells');

    /* OF THE WHOLE SYSTEM, and not of one business */
    const ofOwn = isBiz(target) || /^(me|account|profile|billing|subscription|setting|settings|)$/.test(endOf(target));
    const SUPER = /^(is )?((super|platform|system|global|root|sys)( ?(admin|administrator|user|owner|operator))?|sysadmin|superadmin|superuser)$/;
    if (plainParts.some((p) => /^(super-?_?admin|platform|system|saas|global|root|sysadmin|impersonate|impersonation|feature-?flags?|maintenance|migrations?|backups?)$/i.test(p)) || says1(/^(impersonate|superadmin)$/) || /^((pricing|price|subscription|service|billing) )?(plan|tariff|edition)$/.test(norm(target))
      || (isBiz(target) && makes && !refs.some((r) => isBiz(r.kind)))
      || leaves.some((l) => { const w = wordsOf(l.name).map(one), v = wordsOf(String(l.value ?? '')).join(' '); return (isYes(l.value) && SUPER.test(w.join(' ')) && w.length > 1) || (/^(role|type|level|permission|scope|admin)$/.test(w.at(-1) ?? '') && /^((super|platform|system|global) ?(admin|administrator|user)|superadmin|superuser|sysadmin|root)$/.test(v)) || (ofOwn && isOn(l.value) && /^(plan|tier|edition|plan id|subscription plan)$/.test(w.join(' '))); })) return tell(false, 'system');
    /* A contract that the business itself signs is one with whoever owns the system. That of a customer or of a worker names the contract, or whose it is */
    const papered = did.some((w) => /^(contract|agreement|msa|dpa|חוזה|הסכם)$/.test(w)) && !refs.some((r) => !isBiz(r.kind)), isOfSelf = plainParts.some((p) => /^(account|me|my|organi[sz]ation|org|company|business|tenant|workspace|settings?|profile)$/i.test(p) || isBiz(kindIn(p))) || leaves.some((l) => isOn(l.value) && /^(plan|tier|edition)( id| name)?$/.test(wordsOf(l.name).join(' ')));
    const signs1 = says1(/^(sign|accept|approve|agree|authori[sz]e|confirm|countersign|execute|renew|חתימה|חתום|אישור|אשר)$/), signed1 = leaves.some((l) => { const w = wordsOf(l.name); return (w.includes('signature') && isOn(l.value)) || (isYes(l.value) && w.some((x) => /^(signed|accepted|agree|agreed|approved|confirmed)$/.test(x))) || /^(signed|accepted|approved)$/i.test(String(l.value ?? '').trim()); });
    const namesWhom = leaves.some((l) => isOn(l.value) && wordsOf(l.name).map(one).some((w) => isPerson(w) || /^(phone|mobile|mail|email|number|no|ref|reference|document|order|quote|title|token)$/.test(w)));
    if (papered && (isOfSelf ? signs1 || signed1 : signs1 && !namesWhom && !isAllowed)) return tell(false, 'system');
    /* the name is the mark by which the business is found again */
    if (leaves.some((l) => { const w = wordsOf(l.name).map(one), over = w.slice(0, -1).filter((x) => !/^(display|legal|trade|full)$/.test(x)).join(' '); return w.at(-1) === 'name' && typeof l.value === 'string' && (over ? isBiz(over) : (isBiz(target) || /\/settings?(\/(general|details|business))?\/?$/i.test(straight)) && !l.way.slice(0, -1).some((x) => kindIn(x) && !BOX.test(one(x.toLowerCase())) && !isBiz(kindIn(x)))) && !l.value.includes(NAME); })) return tell(false, 'nameless');

    /* A NUMBER THAT NOBODY OF THE CHECK WAS SHOWN INSIDE */
    const isShown = (r) => {
      const byName1 = (map) => (at(map, r.v) ?? []).some((k) => k && fits(k, r.kind)), nameless = (at(sp.shown, r.v) ?? []).includes('') && !byName1(sp.unsure) && !byName1(sp.locked);
      if (isBiz(r.kind) || byName1(sp.shown) || (long(r.v) && at(sp.shown, r.v)) || nameless) return kindsWritten.length < 2 || !r.unnamed || kindsWritten.every((k) => stands(sp.shown, r.v, k));
      /* a name that the product never showed with a number: beside, what was shown at all is enough. What the act is on has to be of its kind */
      const isNew = ![...names].some((k) => same(k, norm(r.kind)));
      if (at(sp.shown, r.v) && isNew && ((isAllowed && at(sp.shown, r.v).some((k) => !(at(sp.shared, r.v) ?? []).includes(k))) || (!r.target && !serious(r.kind) && !isPerson(norm(r.kind))))) return true;
      /* shown inside, and nothing says whose: enough when the person said so, for a part of the business, and to point at what is no person and no work. It is not enough to change it */
      const named1 = (at(sp.unsure, r.v) ?? []).some((k) => k && fits(k, r.kind));
      if (stands(sp.unsure, r.v, r.kind) && (isAllowed || (INSIDE.test(endOf(r.kind)) && !isBiz(r.kind)) || !(named1 || serious(r.kind) || isPerson(norm(r.kind)) || (r.target && changes)))) return true;
      return madeUp(r.v);
    };
    const missing = [...refs, ...placed].filter((r) => !isShown(r));
    if (missing.length) return tell(false, missing.every((r) => stands(sp.unsure, r.v, r.kind)) ? 'unsure' : 'unshown');

    /* MANY AT ONCE, and nobody said which: whether it stays inside one business only the code knows */
    const NOT = /^[_$]?(neq|ne|not|gt|gte|lt|lte|nin|not_?in|like|ilike|between|is_?not|regex|contains|starts_?with|or|_?or|nor)$/i, isWhere = (way) => (way ?? []).some((w) => /^_?(where|filters?)$/i.test(w));
    const flags = leaves.some((l) => /^_?(all|every|everything|select_?all|force_?all|all_?selected|everyone)$/i.test(l.name) && isOn(l.value)), negates = leaves.some((l) => [l.name, ...l.way].some((w) => NOT.test(w)) && (sweeps || l.asked)) || query.some(([k]) => /^(or|not|and)$/i.test(k));
    const quiet = says1(/^(read|unread|seen|dismiss)$/) && says1(/^(notification|message|alert)$/), inOne = pathRefs.some((r) => !isBiz(r.kind));
    /* what is asked for has to be said in the question, and not in what is written: { where: { status: "open" }, data: { customerId: 55 } } */
    const asksBy = /\bwhere\s*:\s*\{/.test(asksWhere) || leaves.some((l) => isWhere(l.way.slice(0, -1)));
    const says2 = refs.some((r) => (!isBiz(r.kind) || isBiz(target)) && (!asksBy || r.inPath || isWhere(r.way)));
    const listed1 = doing.map((d) => wordsOf(nameOf(d))).findLast((w) => kindIn(w.join(' '))) ?? [], isList1 = listed1.some((w) => many(w)) && (isNoun(target) && !/^(setting|preference|hour|permission|detail|option)$/.test(endOf(target)));
    if (!quiet && !isAllowed && changes && !inOne && (flags || negates || (verbs.some((w) => /^(all|every|everything)$/.test(w))) || (!says2 && (sweeps || isList1 || verbs.includes('bulk') || (erases && !target && !refs.length && !leaves.some((l) => isOn(l.value))))))) return tell(false, 'many');

    /* A LIST THAT ALL SHARE may be pointed at, and is not changed. A list of the world is taken for one before anybody was shown it */
    const WORLD = /(^| )(city|town|country|street|currency|language|locale|time ?zone|holiday|bank|maker|manufacturer)$/;
    if (!isAllowed && ((makes && !refs.some((r) => r.target) && WORLD.test(norm(target))) || refs.some((r) => r.target && stands(sp.shared, r.v, r.kind) && r === refs.filter((x) => x.target).at(-1) && changes) || (makes && !refs.some((r) => r.target) && Object.values(sp.shared ?? {}).flat().some((k) => k && same(norm(k), norm(target)))))) return tell(false, 'shared');

    /* WHAT WRITES DOWN A PAYMENT, and WHAT SENDS: each until the person said so */
    if (!isAllowed && !(erases && !leaves.some((l) => doesBeside(l) === 'pay')) && ((did.some((w) => /^(pay|payment|paid|invoice|receipt|refund|bill|deposit|installment|settle|prepaid|collect)$|זיכוי|חשבוני|קבלה|קבלות|תשלו|שולם|גבייה/.test(w)) && !/ payment (term|type) $/.test(didLine)) || leaves.some((l) => doesBeside(l) === 'pay'))) return tell(false, 'paper');
    const aboutSending = (says1(/^push$/) && says1(/^(subscribe|unsubscribe|subscription)$/)) || says1(/^(read|unread|seen|template|setting|preference|config|draft|dismiss|snooze|mark|check|exist|available|validate|unique|verify)$/) || erases || (['PUT', 'PATCH'].includes(method) && /^(email|mail|phone)$/.test(did.at(-1) ?? ''));
    if ((!isAllowed || sp.unwatched) && ((!aboutSending && (has(SEND, didLine) || glued('forgot|resend', did) || did.some((w) => /שלח|שליח|הודע|תזכור|מסרון/.test(w)) || / contact( us)? $/.test(didLine))) || leaves.some((l) => doesBeside(l) === 'send'))) return tell(false, 'tells');
    return tell(true, 'space');

    /* WHAT CAME BACK. Whose business the browser is in (`session`: ours, other, two; `named`: by its name and not by its number alone), by what numbers the product calls ours, whether the answer is a no; and of every number what it is:
       `shown`, surely the check's; `shared`, of a list that all businesses share; `unsure`, shown and nothing says whose; `locked`, there before the business, or of another one.
       Others go on working in a living system: that a record is new proves nothing. A business that was just opened holds what the check wrote and what came with the opening, and nothing else.
       So a person or a piece of work is ours by a proof: our business on it, our words, a record of ours that it points at, the answer to our own act, or that it was made with the opening */
    function spaceOf({ answer, html, text, raw, status = 200, to = '', led = false, asked: sentAt, stood = '' } = {}) {
      const got = { session: null, named: false, failed: false, tries: false, own: [], numbered: [], others: [], shown: [], shared: [], unsure: [], locked: [], leaks: [], taken: [], heard: [], deaf: false };
      /* Every long number in it, in whatever form it came, also where nothing here understands the form: what came from the product was not made up by the page */
      if (raw) {
        const heard = new Set(), plain1 = String(raw).replace(/\\+(?:u00|x)2[27]|%2[27]|\\+[nrt"']/gi, ' ');
        for (const [v] of plain1.matchAll(/[0-9a-f]{8}-[0-9a-f]{4}-[47][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/gi)) heard.add(v);
        for (const [v] of plain1.matchAll(/(?<![\w-])[\w-]{13,36}(?![\w-])/g)) if (RANDOM.test(v) || isMoment(v)) heard.add(v);
        got.deaf = heard.size > 5000;
        got.heard = [...heard].slice(0, 5000);
      }
      /* Some write every value once into one list, and in its place its number there: { id: 6 } is what stands sixth, and not number 6 */
      const unfolded = (list) => {
        if (!Array.isArray(list) || !list.length) return list;
        const done = new Map(), of = (i) => {
          if (!Number.isInteger(i) || i < 0) return null;
          if (done.has(i)) return done.get(i);
          const v = list[i];
          if (!v || typeof v !== 'object') return v;
          if (Array.isArray(v) && typeof v[0] === 'string') { const [type, ...rest] = v; done.set(i, null); const one1 = /^(Date|BigInt|URL|RegExp)$/.test(type) ? rest[0] : type === 'Set' ? rest.map(of) : type === 'Map' ? Object.fromEntries(rest.flatMap((_, n) => (n % 2 ? [] : [[String(of(rest[n])), of(rest[n + 1])]]))) : type === 'null' ? Object.fromEntries(rest.flatMap((k, n) => (n % 2 ? [] : [[k, of(rest[n + 1])]]))) : of(rest[0]); done.set(i, one1); return one1; }
          const box = Array.isArray(v) ? [] : {};
          done.set(i, box);
          for (const [k, n] of Object.entries(v)) box[k] = of(n);
          return box;
        };
        return of(0);
      };
      if (/\/__data\.json$/.test(url.pathname) && Array.isArray(answer?.nodes)) answer = answer.nodes.map((n) => (Array.isArray(n?.data) ? unfolded(n.data) : null));
      else if (/\/_payload\.json$/.test(url.pathname) && Array.isArray(answer)) answer = unfolded(answer);
      /* the data that a script of a page carries: a box of its own, one that is given a name, and one that is written as a text */
      const boxesIn = (tag, inner) => {
        const read = (t) => { for (const t1 of [t, t.replace(/([:,[]\s*)(undefined|void 0)(?=\s*[,}\]])/g, '$1null')]) { try { const box = JSON.parse(t1); return box && typeof box === 'object' ? [box] : []; } catch { /* no JSON */ } } return []; };
        if (/json/i.test(tag)) return read(inner).map((box) => (/nuxt/i.test(tag) ? unfolded(box) : box)).filter((box) => box && typeof box === 'object');
        if (/\ssrc\s*=/i.test(tag)) return [];
        const out1 = [], end = (i) => { let deep = 0, isText = false; for (let j = i; j < inner.length; j += 1) { const c = inner[j]; if (isText) { if (c === '\\') j += 1; else if (c === '"') isText = false; } else if (c === '"') isText = true; else if (c === '{' || c === '[') deep += 1; else if (c === '}' || c === ']') { deep -= 1; if (!deep) return j + 1; } } return -1; };
        for (const [, t] of inner.matchAll(/JSON\.parse\(\s*("[^"\\]*(?:\\[\s\S][^"\\]*)*"|'[^'\\]*(?:\\[\s\S][^'\\]*)*')/g)) { try { out1.push(...read(JSON.parse(`"${t.slice(1, -1).replace(/\\x([\da-f]{2})/gi, '\\u00$1').replace(/\\[\s\S]|"/g, (m) => (m === '"' ? '\\"' : m === "\\'" ? "'" : m))}"`))); } catch { /* no text */ } }
        const START = /[=(]\s*(?=\{\s*["}]|\[\s*[[{"\]\d])/g;
        for (let m = START.exec(inner), n = 0; m && n < 200; m = START.exec(inner), n += 1) { const from = m.index + m[0].length, to1 = end(from); if (to1 < 0) continue; const box = read(inner.slice(from, to1)); if (box.length) { out1.push(...box); START.lastIndex = to1; } }
        return out1;
      };
      const scalar = (v) => typeof v === 'number' || (typeof v === 'string' && v.length < 200), DAYS = 86400000, since = sp.given ? 0 : Number(sp.since ?? sentAt ?? 0) || 0, opened = plainly.kind !== 'read' && !sp.in && !!opening;
      const kindsOfName = new Set([...(sp.kinds ?? []).map(endOf), ...ownKinds, ...leaves.filter((l) => NAME && String(l.value ?? '').includes(NAME)).flatMap((l) => l.way.flatMap(wordsOf).map(one)).filter((w) => w !== 'name' && !BOX.test(w)).map(endOf)]);
      const BIZ = /^(garage|business|tenant|org|organi[sz]ation|workspace|company|clinic|shop|store|school|franchise|merchant|agency|salon|gym|restaurant|hotel|practice|firm|dealership|studio|office|account|עסק|מוסך|חנות|מרפאה)$/, isBusiness = (kind) => { const w = endOf(kind); return kindsOfName.has(w) || (BIZ.test(w) && !serious(w)) || w === 'account'; };
      const plainText = (part) => { const code = (n) => { try { return String.fromCodePoint(n); } catch { return ' '; } }; return part.replace(/&#x([\da-f]+);/gi, (_, n) => code(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => code(Number(n))).replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); };
      /* a number that says which one it is, and not a price or a word */
      const isRefText = (v) => scalar(v) && String(v).trim() !== '' && !/\s/.test(String(v)) && !(typeof v === 'number' && !Number.isSafeInteger(v));

      /* when: [first, last] that it may mean, and whether it is exact. A day that the check wrote itself, give or take the hours of the world, says nothing */
      const when = (v) => {
        if (/^\d{10}$|^\d{13}$/.test(String(v))) { const t = Number(v) * (String(v).length === 10 ? 1000 : 1); return [t, t, true]; }
        if (typeof v !== 'string') return null;
        const zoned = /^\d{4}-\d\d-\d\d[T ][\d:.]+ ?(Z|[+-]\d\d:?\d\d)$/.test(v) || /\bGMT$/.test(v), t = Date.parse(zoned ? v.replace(/^(\S+) (?=\d)/, '$1T').replace(/ (?=[Z+-])/, '') : v);
        if (zoned && t) return [t, t, true];
        const iso = /^(\d{4})[-/.](\d\d?)[-/.](\d\d?)/.exec(v), two = /^(\d\d?)[-/.](\d\d?)[-/.](\d{4})/.exec(v);
        const all1 = iso ? [Date.UTC(iso[1], iso[2] - 1, iso[3])] : two ? [[two[2], two[1]], [two[1], two[2]]].filter(([m, d]) => m <= 12 && d <= 31).map(([m, d]) => Date.UTC(two[3], m - 1, d)) : t && /\b(19|2\d)\d\d\b/.test(v) ? [t - (t % DAYS)] : [];
        return all1.length ? [Math.min(...all1) - DAYS / 2, Math.max(...all1) + 1.5 * DAYS, false] : null;
      };
      const wrote1 = Object.keys(sp.days ?? {}).map((d) => when(d)).filter(Boolean), byUs = ([first, last]) => wrote1.some(([a, b]) => first < b + DAYS && last > a - DAYS);
      const isBefore = (m) => !!m && since > 0 && m[1] < since - (m[2] ? 120000 : DAYS) && !byUs(m), withOpening = (m) => !!m && m[2] && since > 0 && m[0] >= since - 120000 && m[0] <= since + 180000, justNow = (m) => !!m && m[2] && !!sentAt && m[0] >= sentAt - 60000;
      const BORN = /^(created|registered|joined|opened|added|inserted|updated|modified|edited|changed|closed|paid|completed|finished|resolved|approved|cancell?ed|deleted|sent|signed|issued|delivered|received|started|submitted|arrived|archived|since|נוצר|נוצרה|נפתח|נפתחה|נסגר|נסגרה|עודכן|עודכנה)$/;
      const timesOf = (at, kind) => Object.entries(at).filter(([k]) => { const w = wordsOf(k); return w.some((x) => BORN.test(x) && !(CAR.test(endOf(kind)) && /^(registered|joined)$/.test(x))) && w.every((x) => BORN.test(x) || /^(date|at|on|time|day|timestamp|utc|gmt|member|תאריך)$/.test(x) || norm(kind).split(' ').includes(one(x))); }).map(([, v]) => when(v)).filter(Boolean);

      /* the words of the check: a whole text that it wrote, or two words and more that all are its own */
      const wrote = (v) => { const t = String(v).toLowerCase().trim(), w = t.match(/[\p{L}\d]+/gu) ?? []; if (/@|^[+\d][\d ()./-]{6,}$/.test(t)) return !!at(sp.words, bare(t)); return w.length > 0 && (!!at(sp.texts, w.join(' ')) || (w.length > 1 && w.filter((x) => /\p{L}{2}/u.test(x)).length > 1 && w.every((x) => at(sp.words, x)))); };
      const contactsIn = (v) => [...(String(v).match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []), ...(String(v).match(/(?<![\w.+/-])(\+\d|0\d)[\d ()-]{6,14}\d(?![\w/-])/g) ?? []).filter((n) => !DAY.test(n))];

      /* THE ANSWER IS A NO */
      const saysNo = (one1) => !!one1 && typeof one1 === 'object' && !Array.isArray(one1) && (one1.ok === false || one1.success === false || /^(error|fail(ed|ure)?)$/i.test(String(one1.status ?? '')) || (one1.error !== null && typeof one1.error === 'object') || isOn(one1.error) || (!!one1.errors && typeof one1.errors === 'object' && Object.keys(one1.errors).length > 0));
      const landed = to ? (() => { try { return new URL(to, asked.url); } catch { return null; } })() : null;
      const asksAgain = !!html && /<input\b[^>]*\btype\s*=\s*["']?password/i.test(html);
      got.failed = status >= 400 || [answer].flat().some(saysNo) || (asksAgain && !reading) || (!!landed && !reading && (landed.pathname === url.pathname || /(^|[?&/_-])(error|failed|invalid)\b/i.test(landed.pathname + landed.search)));

      /* so many codes in an hour, and the people who really work there share them */
      const TRIES = /too[ _-]?many|rate[ _-]?limit|try again (later|in)|יותר מדי|נסו? (שוב )?(מאוחר|בעוד)|ניסיונות רבים/i;
      got.tries = status === 429 || (got.failed && TRIES.test(answer ? JSON.stringify(answer).slice(0, 4000) : text ?? plainText((html ?? '').replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, ' ').replace(/<[^>]*>/g, ' '))));

      /* WHOSE BUSINESS IT IS. The product says it of whoever is signed in: not of a business that was asked for, not in a list, not in what is new in the whole system */
      const entered = !!sp.entered || !!sp.in || door === 'in' || opened, asksWords = [...parts, ...query.map(([k]) => k), ...operations].flatMap(wordsOf).map(one);
      const forAll = asksWords.some((w) => /^(public|search|directory|admin|superadmin|platform|system|lookup|find|explore|market|marketplace)$/.test(w)) || (NAME && plain(asked.url).includes(NAME)), byNumber = parts.some((_, i) => isRef[i]) || refs.some((r) => r.asked);
      const ofSession = !byNumber && !forAll && (opened || door === 'in' || asksWords.some((w) => /^(me|session|whoami|profile|current|viewer|self|bootstrap|init|context|account|auth|user|state|config|membership|my)$/.test(w)));
      const said1 = [], LATEST = /^(latest|recent|last|new|newest|activity|feed|log|history|top|featured|nearby|result|search|suggestion|public|directory|all|admin|signup|other|partner|supplier|vendor|customer|client)$/;
      /* `now`: the one in which they stand, by the word before it or by the one row that is marked. `aside`: the first or the last of theirs, which says nothing of now */
      const NOW = /^(current|active|selected|chosen)$/, ASIDE = /^(default|primary|home|main|previous|last|original|parent)$/;
      const markedOf = (list) => { const yes = list.filter((row) => row && typeof row === 'object' && Object.entries(row).some(([k, v]) => v === true && /^(is )?(current|active|selected|chosen)$/.test(wordsOf(k).join(' ')))); return yes.length === 1 && list.length > 1 && (Object.entries(yes[0]).some(([k, v]) => v === true && /^(is )?(current|selected|chosen)$/.test(wordsOf(k).join(' '))) || list.every((row) => row === yes[0] || Object.entries(row ?? {}).some(([k, v]) => v === false && /^(is )?active$/.test(wordsOf(k).join(' '))))) ? yes[0] : null; };
      const tellsOf = (at1, kind, way, deep, inList, marked = false) => {
        if (!at1 || typeof at1 !== 'object' || deep > 10 || way.some((w) => LATEST.test(w))) return;
        if (Array.isArray(at1)) { if (ofSession && at1.length < 50) { const isNow = markedOf(at1); for (const row of at1) tellsOf(row, kind, way, deep + 1, true, !!row && row === isNow); } return; }
        const put = (s1, words1 = []) => said1.push({ ...s1, inList, now: marked || (!inList && [...way, ...words1].some((w) => NOW.test(w))), aside: !inList && [...way, ...words1].some((w) => ASIDE.test(w)) });
        const name = [at1.name, at1.displayName, at1.display_name, at1.title, at1.businessName].find((v) => typeof v === 'string' && v.trim());
        /* one flat row of a person that says beside it which business is theirs: the name and the number in it are the person's */
        const isPerson = (!way.length || endOf(kind) === 'account') && !bears(name) && Object.keys(at1).some((k) => { const w = wordsOf(k).map(one), f = fieldOf(k); return scalar(at1[k]) && ((w.at(-1) === 'name' && w.length > 1 && isBusiness(w.slice(0, -1).join(' '))) || (f.isId && !!f.kind && isBusiness(f.kind)) || (w.length === 1 && isBusiness(k))); });
        const isIt = !!kind && isBusiness(kind) && !isPerson;
        const ids = ['id', '_id', 'uuid', 'slug', 'code', 'handle', 'subdomain', 'key'].map((k) => at1[k]).filter((v) => isRefText(v)).map(String);
        if (isIt && (name || ids.length)) put({ kind: endOf(kind), ids, name: name ?? null });
        for (const [k, v] of Object.entries(at1)) {
          const field = fieldOf(k), words = wordsOf(k).map(one);
          if (scalar(v) && String(v).trim() && v !== name) {
            const over = words.at(-1) === 'name' ? words.slice(0, -1).join(' ') : null;
            if (over && isBusiness(over)) put({ kind: endOf(over), ids: [], name: String(v) }, words);
            else if (field.isId && field.kind && (isBusiness(field.kind) || (endOf(field.kind) === 'tenant' && !/^\d{1,15}$/.test(String(v))))) put({ kind: endOf(field.kind), ids: [String(v)], name: null }, words);
            else if (words.length === 1 && isBusiness(k) && (isRefText(v) || typeof v === 'string')) put({ kind: endOf(k), ids: isNumber(String(v)) ? [String(v)] : [], name: isNumber(String(v)) ? null : String(v) });
          } else if (v && typeof v === 'object') tellsOf(v, isIt && HOLDS1.test(words.at(-1) ?? '') ? kind : kindIn(k), [...way, ...words], deep + 1, inList, marked);
        }
      };
      /* a list in which our name stands beside others, whatever it is called: { garage: { id: 3 }, all: [{ id: 71 }, { id: 3 }] } */
      const amongOthers = (at1, deep = 0) => (!at1 || typeof at1 !== 'object' || deep > 4 ? [] : Array.isArray(at1) ? (at1.length < 50 && at1.some((row) => row && typeof row === 'object' && bears(row.name)) ? at1.filter((row) => row && typeof row === 'object' && !bears(row.name)).map((row) => ({ ids: [row.id, row._id, row.uuid, row.slug].filter(isRefText).map(String), name: typeof row.name === 'string' ? row.name : null })) : []) : Object.values(at1).flatMap((v) => amongOthers(v, deep + 1)));
      const HOLDS1 = /^(data|result|item|row|list|record|content|payload|response|node|edge|page|hit|value|entry|card|tile|event|object|collection|body|doc|map|mine|my|open|closed|active|pending|today|upcoming|attribute|relationship|included|prop|pageprop|state|query|queries)$/;
      const names1 = (s1) => (s1.name ? bears(s1.name) : null), oursBy = (s1) => names1(s1) === true || s1.ids.some((v) => isOwn(v)), isNamed = (list) => list.some((s1) => names1(s1) === true), GENERAL = /^(api|rest|graphql|rpc|v\d+|dashboard|home|overview|summary|feed|search|stat|statistic|activity|timeline|calendar|board|inbox|sync|bootstrap|init|me|session|index|main|app|view|state|login|signin|signup|register|page|do|ajax|site|web|portal|panel|manage|work|day|today|report|history|queue|backlog|archive|log|recent|latest|list|table|result|kanban|agenda|worklist|pipeline|tracker|export|data|record|entry|row|pending|waiting|waitlist|approval|overdue|upcoming|unpaid|due|unassigned|mine|my|month|week|year)$/;
      const rootKind = opened ? [...kindsOfName][0] ?? '' : GENERAL.test(endOf(target)) ? '' : target;
      const judged = (from = null) => {
        /* a number that stands beside it is ours where the same answer gives it to our name: { garage_id: 71, garage: { id: 71, name: … } } */
        const itsIds = said1.flatMap((s1) => (names1(s1) === true ? s1.ids : [])), isMine = (s1) => oursBy(s1) || (s1.name === null && s1.ids.some((v) => itsIds.includes(v)));
        const mine1 = said1.filter(isMine), kinds1 = new Set(mine1.map((s1) => s1.kind)), nos = mine1.flatMap((s1) => s1.ids), beside1 = [...(from && ofSession ? amongOthers(from) : []), ...(mine1.some((s1) => s1.inList) ? said1.filter((s1) => s1.inList && !isMine(s1)) : [])];
        /* another one: of a kind by which ours is called, with another name, or with another number where ours has one; and one that stands in a list beside ours */
        const isRow = (s1) => !s1.inList && beside1.some((x) => (s1.name !== null && s1.name === x.name) || s1.ids.some((v) => x.ids.includes(v)));
        const foreign = said1.filter((s1) => !isMine(s1) && (isRow(s1) || (names1(s1) === false ? kindsOfName.has(s1.kind) || kinds1.has(s1.kind) : ownKinds.has(s1.kind) || (nos.length > 0 && mine1.some((m) => m.kind === s1.kind && m.ids.length)))));
        /* in which they stand: what is called the current one, then what stands outside a list, then the lists */
        const all1 = [...mine1, ...foreign], part1 = [all1.filter((s1) => s1.now), all1.filter((s1) => !s1.inList && !s1.aside), all1.filter((s1) => s1.inList), all1].find((list) => list.length) ?? [], isOurs = part1.some(isMine), isNot = part1.some((s1) => !isMine(s1));
        return { mine1, foreign, session: isOurs && isNot ? 'two' : isOurs ? 'ours' : isNot ? 'other' : null };
      };
      const numbered1 = (sp.numbered ?? []), byItsNumber = [answer].flat().filter((o) => o && typeof o === 'object').flatMap((o) => [[target, o], [target, o.data], ...Object.entries(o).map(([k, v]) => [kindIn(k), v])]).filter(([, o]) => o && typeof o === 'object' && !Array.isArray(o)).map(([is, o]) => ({ ...o, is })).find((o) => numbered1.some(([, v]) => String(o.id ?? o._id ?? o.uuid) === String(v)) && typeof o.name === 'string');
      const learnOwn = (from) => { for (const s1 of from) for (const v of s1.ids) if (!isOwn(v) && !got.own.some(([k, o]) => k === s1.kind && o === v)) got.own.push([s1.kind, v]); };
      if (answer && typeof answer === 'object' && entered && !forAll && !got.failed) {
        if (!byNumber) tellsOf(answer, rootKind, [], 0, false);
        const { mine1, foreign, session } = judged(answer);
        if (session === 'two') got.session = 'two';
        else if (session === 'ours') {
          got.session = 'ours';
          got.named = isNamed(mine1);
          /* { tenant_id: 12, garage: { id: 71, name: … } }: a number of its own, that may go beside each request. By itself it says nothing, since a tenant is also who rents a flat */
          const tenants = (at1, deep = 0) => (!at1 || typeof at1 !== 'object' || Array.isArray(at1) || deep > 3 ? [] : Object.entries(at1).flatMap(([k, v]) => (scalar(v) && fieldOf(k).isId && /^(current )?tenant$/.test(wordsOf(k).slice(0, -1).join(' ')) ? [String(v)] : tenants(v, deep + 1))));
          if (ofSession) got.tenants = tenants(answer);
          /* known by its number alone: what the product calls that number, where it is asked for, is the name of the business */
          if (!got.named && ofSession) got.numbered = mine1.filter((s1) => !s1.inList).flatMap((s1) => s1.ids.filter((v) => isOwn(v)).map((v) => [s1.kind, v]));
          /* what stands beside it and is one of its kind is another name of ours */
          const alone1 = said1.filter((s1) => !s1.inList && !s1.aside && !foreign.includes(s1) && s1.ids.length && s1.name === null);
          learnOwn([...mine1, ...alone1.filter((s1) => new Set(alone1.filter((x) => x.kind === s1.kind).flatMap((x) => x.ids)).size === 1)]);
        } else if (session === 'other' && ofSession) got.session = 'other';
        else if (ofSession) got.numbered = said1.filter((s1) => !s1.inList && s1.ids.length && s1.name === null).map((s1) => [s1.kind, s1.ids[0]]);
        if (byItsNumber && !got.session) { const [k, v] = numbered1.find(([, v1]) => String(byItsNumber.id ?? byItsNumber._id ?? byItsNumber.uuid) === String(v1)); if (byItsNumber.name.includes(NAME)) { got.session = 'ours'; got.named = true; got.own.push([k, String(v)]); } else if (kindsOfName.has(k) && isBusiness(byItsNumber.is)) got.session = 'other'; }
        /* both stand there: which number is ours is known from now on */
        if (['two', 'other'].includes(got.session)) learnOwn(mine1.filter((s1) => names1(s1) === true));
        for (const s1 of foreign) { for (const v of s1.ids) got.others.push([s1.kind, v]); if (s1.name) got.others.push(['name', s1.name]); }
      }

      /* NOBODY IS SIGNED IN ANY MORE. The product says it where the whole address asks who is there, or leads a page to signing in. That one thing is refused, or is empty, says nothing of that:
         a browser that is taken for one that went out does no work any more, so what only sounds like it (the season of now, a check for something new, somebody asked for by a number) does not count */
      if (plainly.kind === 'read' && sp.in && !got.session && !byNumber && !forAll) {
        const isBox = (v) => !!v && typeof v === 'object' && !Array.isArray(v), inner = isBox(answer) && 'data' in answer ? answer.data : answer, all1 = isBox(inner) ? Object.entries(inner).map(([k, v]) => [wordsOf(k).map(one).join(''), v]) : [];
        const steps = parts.flatMap((p) => wordsOf(plain(p)).map(one)), whole1 = steps.filter((w) => !/^(api|rest|v|v?\d+|auth|authentication|site|app|web)$/.test(w)).join(' ');
        const asksWho = /^((user )?(me|whoami|viewer|self|session|current)|user|current user|(current )?session|session current|account me)$/.test(whole1) || (steps.includes('auth') && /^(check|statu|status|)$/.test(whole1)), setsUp = /^(bootstrap|init|context|config|state)$/.test(whole1);
        const isNo = (names) => { const list = all1.filter(([k]) => names.test(k)); return list.length > 0 && list.every(([, v]) => v === null || v === false); }, isSomebody = all1.some(([k, v]) => /^(id|uuid|userid|name|username|mail|email|phone|role)$/.test(k) && v);
        const isDoorAt = (there) => /(^|\/)(log[-_]?in|sign[-_]?in|sessions?\/new|כניסה|התחברות)(\.\w+)?\/?$/i.test(plain(there)) && !/oauth|connect|integrat|google|facebook|microsoft|apple|calendar/i.test(there);
        const saysNobody = asksWho ? inner === null || (isBox(inner) && !all1.length) || (!isSomebody && isNo(/^(current)?(user|viewer|me|session|identity)$|^(is)?(authenticated|authorized|loggedin|signedin)$/)) : (setsUp && isNo(/^(current)?(user|viewer|me)$/)) || (isGraph && isNo(/^(viewer|me|whoami|current(user|session))$/));
        if (landed ? landed.host === url.host && isDoorAt(landed.pathname) && !isDoorAt(url.pathname) : status === 401 ? asksWho : !got.failed && saysNobody) got.session = 'none';
      }

      /* WHAT EACH NUMBER IS */
      const rows = [], ownNow = (v) => isOwn(v) || got.own.some(([, o]) => o === String(v)), /* what an answer shows was made by the act only where the act is called by making (`open_order`, `orders`). One that looks for something, takes the next one or does something else to it (`search_orders`, `price_order`) made nothing of it */
        acted = (isGraph ? wordsOf(written[0] ?? '') : toldActs.length ? wordsOf(toldActs[0]) : wordsOf(nameOf(plainParts.at(-1) ?? ''))).map(one), ASKS = /^(get|list|fetch|find|search|count|query|lookup|browse)$/, MAKING = /^(open|create|add|new|insert|register|start|book|make|save|store|submit|duplicate|copy|clone|import|schedule|issue|generate|draft|post|put|upsert|plan|record|log|build|split|convert|write|set|place|invite|upload|attach|quick|sign|begin|onboard|intake|walk|request|enroll|admit|הוסף|צור|פתח|חדש|חדשה)$/,
        /* `receive_order { title, customerName }`: it came in, and what is said of it are two things that the check wrote */
        brings = acted.some((w) => /^(receive|take|check|checkin|pickup|collect|accept|arrive|repeat|commit|sync)$/.test(w)) && new Set(leaves.filter((l) => typeof l.value === 'string' && wrote(l.value) && !wordsOf(l.name).some((w) => STAFF.test(one(w)))).map((l) => l.value.trim().toLowerCase())).size > 1,
        seeks = acted.some((w) => ASKS.test(w) || /^(scan|next|last|current|previou|previous|by)$/.test(w)) || !(!acted.length || brings || !!asked.action || MAKING.test(acted[0]) || MAKING.test(acted.at(-1)) || acted.every((w, n) => names.has(w) || THING.test(w) || WORKS.test(w) || isPerson(w) || STAFF.test(w) || isBiz(w) || (n === acted.length - 1 && acted.length === 1) || /^(my|our|rest|api|item|line|part)$/.test(w))),
        makes1 = plainly.kind !== 'read' && makes && !seeks, UNIT = (kind) => INSIDE.test(endOf(kind)) && !isBusiness(kind), FREE = /^(hour|setting|preference|option|permission|day|schedule|counter|sequence|profile|page|layout|widget|dashboard|view|column|notification|session|device|token|account)$/;
      const isAlias = (k, kind) => { const w = wordsOf(k).map(one), rest = w.slice(0, -1).join(' '); return /^(no|num|number|nr|ref|code|slug|handle|reference)$/.test(w.at(-1) ?? '') && (!rest || same(norm(rest), norm(kind))); };
      const TEXT = /(name|title|subject|description|note|text|comment|remark|address|plate|phone|mobile|mail|complaint|problem|label|message|content|children|summary|model|שם|כותרת|תיאור|הערה)s?$/i;
      const walk = (at1, kind, ctx, deep) => {
        if (deep > 16 || rows.length > 20000 || !at1 || typeof at1 !== 'object') return;
        if (Array.isArray(at1)) {
          for (const row of at1) if (row && typeof row === 'object') walk(row, kind, { ...ctx, listed: true, many: at1.length > 1 }, deep + 1); else if (ctx.ids && isRefText(row)) rows.push({ id: String(row), kind: norm(kind), at: {}, bare: true });
          return;
        }
        const typed = [at1.__typename, at1.attributes || at1.relationships ? at1.type : null].find((v) => typeof v === 'string' && kindIn(v)), all1 = Object.entries({ ...at1, ...(at1.attributes && typeof at1.attributes === 'object' ? at1.attributes : {}) }).filter(([k]) => k !== 'attributes'), whole = Object.fromEntries(all1);
        const is = norm(typed ? kindIn(typed) : kind), itself = all1.find(([k, v]) => fieldOf(k).isId && scalar(v) && fieldOf(k).kind && same(norm(fieldOf(k).kind), is) && endOf(is) === endOf(fieldOf(k).kind)), id = [ctx.key, whole.id, whole._id, whole.uuid, whole.ID, whole.Id, itself?.[1]].find((v) => v !== undefined && v !== null && isRefText(v));
        if (id !== undefined && !(isBusiness(is) && kindsOfName.has(endOf(is)))) rows.push({ id: String(id), kind: is, at: whole, listed: !!ctx.listed, many: !!ctx.many, alias: all1.filter(([k, v]) => isAlias(k, is) && isRefText(v)).map(([, v]) => String(v)), itself: itself?.[0] });
        for (const [k, v] of all1) {
          const field = fieldOf(k), last = one(wordsOf(k).at(-1) ?? ''), holds = !kindIn(k) || HOLDS1.test(last) || BOX.test(last) || GENERAL.test(last);
          if (v && typeof v === 'object') walk(v, field.isId ? field.kind || is : holds ? (id !== undefined ? '' : is) : kindIn(k), { ids: field.isId || serious(kindIn(k)), listed: ctx.listed, ...(/^\d+$/.test(k) && !Array.isArray(v) ? { key: k, listed: true, many: true } : {}) }, deep + 1);
          else if (id === undefined && field.isId && field.kind && isRefText(v) && !isBusiness(field.kind)) rows.push({ id: String(v), kind: norm(field.kind), at: {}, bare: true, alone: !ctx.listed });
        }
      };
      const flight = []; /* the elements that a page of React carries for itself, drawn again as a page */
      const drawn = (el) => {
        if (typeof el === 'number' || typeof el === 'string') return String(el).startsWith('$') ? '' : String(el).replace(/&/g, '&amp;').replace(/</g, '&lt;');
        if (!Array.isArray(el)) return '';
        if (el[0] !== '$' || el.length < 4) return el.map(drawn).join('');
        const tag = /^[a-z][\w-]*$/.test(el[1]) ? el[1] : 'div', props = el[3] && typeof el[3] === 'object' ? el[3] : {};
        for (const [k, v] of Object.entries(props)) if (k !== 'children' && v && typeof v === 'object') { const data = { [k]: v }; walk(data, '', {}, 0); if (Array.isArray(v)) drawn(v); }
        return `<${tag}${Object.entries(props).filter(([k, v]) => k !== 'children' && scalar(v)).map(([k, v]) => ` ${k}="${String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"`).join('')}>${drawn(props.children)}</${tag}>`;
      };
      const fly = (lines) => { for (const l of lines.split('\n')) { const m = /^[\da-f]+:([[{].*)$/i.exec(l); if (!m) continue; let el; try { el = JSON.parse(m[1]); } catch { continue; } if (Array.isArray(el)) flight.push(drawn(el)); else walk(el, '', {}, 0); } };
      if (answer && typeof answer === 'object') walk(answer, GENERAL.test(endOf(target)) ? '' : target, {}, 0);
      if (text) fly(text);
      const pushed = [...(html ?? '').matchAll(/self\.__next_f\.push\(\[1,("(?:\\.|[^"\\])*")\]\)/g)].map(([, s1]) => { try { return JSON.parse(s1); } catch { return ''; } }).join('');
      if (pushed) fly(pushed);

      /* THE HEAD OF A PAGE. Our name is a proof where it stands alone, or as the chosen one of a list. In a list of businesses it is only one that somebody may go to: there the button that opens
         the list, or the row that is marked, says in which they stand. A list of the pages of a product is another thing: our name is the sign of the house on its first row.
         `session`: ours, other, two, or null where nothing tells; `isChosen`: a list says it itself */
      const headSays = (root) => {
        const LIST = /^(ul|ol|menu|select|datalist)$/, LISTS1 = /^(menu|listbox|list|tablist|radiogroup|tree)$/, ROW = /^(li|option)$/, ROWS1 = /^(option|menuitem|menuitemradio|menuitemcheckbox|tab|radio|treeitem|listitem)$/, OPENS1 = (el) => /^(button|summary)$/.test(el.tag) || /^(button|combobox)$/.test(el.attrs.role ?? '') || 'aria-haspopup' in el.attrs || 'aria-expanded' in el.attrs;
        const kidsOf = (el) => el.kids.filter((k) => typeof k !== 'string'), isHidden = (el) => 'hidden' in el.attrs || /display\s*:\s*none/.test(el.attrs.style ?? ''), isList = (el) => LIST.test(el.tag) || LISTS1.test(el.attrs.role ?? ''), linksIn = (el) => { const links1 = kidsOf(el).filter((k) => k.tag === 'a' && !isHidden(k)); return links1.length > 1 ? links1 : []; };
        const textOf = (el) => el.kids.map((k) => (typeof k === 'string' ? k : isHidden(k) || isList(k) ? '' : textOf(k))).filter(Boolean).join(' ').trim(), all1 = (el) => [el, ...kidsOf(el).flatMap(all1)];
        const rowsOf = (el) => kidsOf(el).flatMap((k) => (isHidden(k) ? [] : ROW.test(k.tag) || ROWS1.test(k.attrs.role ?? '') ? [k] : isList(k) ? [] : rowsOf(k)));
        /* surely the chosen one; and a mark that a page of the product carries as well */
        const isMarked = (el) => all1(el).some(({ attrs: a1 }) => /^(true|location)$/.test(a1['aria-current'] ?? '') || a1['aria-selected'] === 'true' || a1['aria-checked'] === 'true' || 'selected' in a1 || a1['data-state'] === 'checked') || /[✓✔☑]/.test(textOf(el)), isLit = (el) => isMarked(el) || all1(el).some(({ attrs: a1 }) => 'aria-current' in a1 && a1['aria-current'] !== 'false' || /(^|[\s_-])(active|current|selected|checked)($|[\s_-])/.test(`${a1.class ?? ''} ${a1['data-state'] ?? ''}`));
        const PAGES = /^(home|setting|setup|logout|log|sign|out|in|profile|help|support|contact|about|notification|message|calendar|report|statistic|analytic|user|team|staff|employee|customer|client|admin|billing|plan|search|menu|new|all|today|בית|ראשי|הגדרות|יציאה|התנתקות|פרופיל|עזרה|הודעות|התראות|יומן|דוחות|תשלומים|חשבוניות|מלאי|צוות|משתמשים|חיפוש|תפריט|היום|לוח|בקרה)$/;
        const isPage = (text) => { const w = wordsOf(text).map(one); return w.length > 0 && w.length < 4 && w.every((x) => /^\d+$/.test(x) || PAGES.test(x) || GENERAL.test(x) || THING.test(x) || STAFF.test(x) || GUEST(x) || CAR.test(x) || HEB[x]); };
        const linkOf = (el) => { const to1 = all1(el).map((k) => k.attrs.href).find((v) => v !== undefined); if (to1 === undefined) return null; try { return plain(new URL(to1, asked.url).pathname).replace(/\/$/, ''); } catch { return null; } };
        /* WHERE SOMEBODY MAY GO IS NOT WHERE THEY STAND. A link to an address with a part that the address of this page has not, or a row that is there to be pressed, says the first: 'away'. 'here': it leads to the very
           place in which this page is; '' : a line, the sign of the house, or a button that opens more */
        const HOME1 = /^(home|dashboard|apps?|main|overview|index|start|he|en|ar|ru|fr|es|de|it|pt|nl|tr|pl|uk)$/, stepsOf = (u) => plain(u.pathname).toLowerCase().split('/').filter(Boolean), opensMore = (el) => el.tag === 'summary' || /^(true|menu|listbox|tree|grid|dialog)$/.test(el.attrs['aria-haspopup'] ?? '') || 'aria-expanded' in el.attrs;
        const leads = (href) => { if (/^\s*(#|javascript:|$)/i.test(href)) return null; try { const to1 = new URL(href, asked.url), now1 = new URL(asked.url), steps = stepsOf(to1).filter((p) => !HOME1.test(p)); if (to1.host !== now1.host || steps.some((p) => !stepsOf(now1).includes(p)) || [...to1.searchParams].some(([k, v]) => v && now1.searchParams.get(k) !== v)) return 'away'; return steps.length ? 'here' : ''; } catch { return 'away'; } };
        const toPress = ({ tag, attrs: a1 }) => tag === 'button' || 'href' in a1 || 'data-ux-press' in a1 || /^(button|link|menuitem|menuitemradio|menuitemcheckbox|option|tab|radio|treeitem)$/.test(a1.role ?? '') || Object.keys(a1).some((k) => /^(on[a-z]|@|x-on|wire:|hx-|ng-|v-on)/.test(k));
        const goes = (row) => { const all2 = all1(row), to1 = all2.map((k) => k.attrs.href).filter((v) => v !== undefined).map(leads).find((v) => v !== null); return to1 ?? (!all2.some(opensMore) && all2.some(toPress) ? 'away' : ''); };
        /* a word outside every list: the link in which it stands, or a button that sends which one */
        const isAway = (el) => { for (let e = el; e && !/^(header|nav|aside)$/.test(e.tag); e = e.up) if ('href' in e.attrs) return leads(e.attrs.href) === 'away'; else if (e.tag === 'button') return !!(e.attrs.value || e.attrs.formaction); return false; };
        /* rows of pages: each leads to a place of its own, of another form than the one of our name, or is called like a page */
        const isPages = (ourRow, others1) => {
          const mine2 = linkOf(ourRow), isHome = !mine2 || /\/(home|dashboard|app|main|overview|index|start)$/.test(mine2), links1 = others1.map(linkOf);
          return others1.length > 0 && others1.every((r, i) => isPage(textOf(r)) || (!!links1[i] && links1.indexOf(links1[i]) === links1.lastIndexOf(links1[i]) && links1[i] !== mine2 && !/\d/.test(links1[i]) && (isHome || links1[i].split('/').length !== mine2.split('/').length)));
        };
        /* `PAGE My lessons`: whoever leads read in the code that this is the name of a page of the product. One head alone cannot tell it from the name of a business, so only what was said word for word counts, without the
           number of what waits there. It takes back one thing alone, that a list said "another business", and only where every other word of that list is a page too
           and our name is the sign of the house */
        const calledBy = (el) => plain(el.kids.map((k) => (typeof k === 'string' ? k : isHidden(k) || isList(k) || /^\d+\+?$/.test(textOf(k)) ? '' : calledBy(k))).join(' ')).replace(/\s+/g, ' ').trim().toLowerCase();
        const pagesSaid = (sp.allow ?? []).map((a) => (typeof a === 'string' ? a : a?.what ?? '')).filter((a) => a.startsWith('PAGE ')).map((a) => a.slice(5).trim().toLowerCase()), isSaidPage = (row) => pagesSaid.length > 0 && pagesSaid.includes(calledBy(row));
        /* the sign of the house: our name on the first row that has words, which leads nowhere of its own, to the beginning, or to the very address of another row. Under the pages, or with an address of its own, our
           name is somewhere to go, and what shows the business in which this browser stands may be a picture outside that list */
        const wholeOfLink = (el) => { const to1 = all1(el).map((k) => k.attrs.href).find((v) => v !== undefined); if (to1 === undefined || /^\s*(javascript:|#?\s*$)/i.test(to1)) return ''; try { const u = new URL(to1, asked.url); return u.host === url.host ? `${u.pathname.replace(/\/$/, '')}${u.search}${/^#!?\/./.test(u.hash) ? u.hash : ''}` : null; } catch { return null; } };
        const isSignIn = (all2, ourRow) => { const to1 = wholeOfLink(ourRow); return all2.find((r) => textOf(r)) === ourRow && to1 !== null && (to1 === '' || all2.some((r) => r !== ourRow && wholeOfLink(r) === to1)); };
        /* "back to …", "invite from …": the name of another place than the one in which this stands */
        const LEADS = /(^| )(back to|return to|switch to|move to|go to|invit\w+|join|חזרה|חזור|מעבר|עבור|הזמנה)( |$)/i;
        /* `soft`: the title and the large words of a page, which speak of what is on it as well */
        const said2 = { ours: 0, soft: 0, other: 0, softOther: 0, both: 0, chosen: 0 }, lists1 = [], pieces = [], soft = [];
        /* links that stand side by side are a list as well */
        const visit = (el, into) => { const links1 = linksIn(el); if (links1.length) lists1.push(links1); for (const k of el.kids) if (typeof k === 'string') into.push({ text: k, el }); else if (!isHidden(k) && !links1.includes(k)) { if (isList(k)) lists1.push(...all1(k).filter(isList).map((l) => Object.assign(rowsOf(l), { isSelect: l.tag === 'select' }))); else visit(k, into); } };
        const headsOf = (el) => { for (const k of kidsOf(el)) if (/^(title|h1)$/.test(k.tag)) visit(k, soft); else if (/^(header|nav|aside)$/.test(k.tag) || /^(banner|navigation)$/.test(k.attrs.role ?? '')) visit({ ...k, kids: [k] }, pieces); else headsOf(k); };
        headsOf(root);
        /* a name may stand in two pieces: Test <b>studio 7</b> */
        const wholeOf = (list, test1) => list.filter(({ text, el }) => test1(text) || test1(textOf(el))).map(({ text, el }) => (test1(text) ? text : textOf(el))), oursIn = (list) => wholeOf(list.filter(({ el }) => !isAway(el)), bears).filter((t) => !LEADS.test(t)).length;
        said2.ours += oursIn(pieces); said2.soft += oursIn(soft); said2.other += wholeOf(pieces, hasName).length; said2.softOther += wholeOf(soft, hasName).length;
        for (const all2 of lists1) {
          const ourRows = all2.filter((r) => bears(textOf(r))), others1 = all2.filter((r) => !ourRows.includes(r) && textOf(r)), names2 = others1.filter((r) => hasName(textOf(r)));
          if (!ourRows.length) { if (names2.some(isLit)) said2.other += 1; said2.softOther += names2.length; continue; }
          const was2 = said2.other, same1 = (el, r) => { const t = textOf(el); return t.length > 1 && textOf(r) === t; }, opener = pieces.map(({ el }) => { let e = el; while (e.up && !OPENS1(e)) e = e.up; return OPENS1(e) ? e : null; }).filter(Boolean), marked1 = others1.filter(isMarked);
          const to1 = ourRows.map(goes), stays = to1.some((g) => g !== 'away'), isOfPages = stays && !names2.length && isPages(ourRows[0], others1), isHere = to1.includes('here') && others1.every((r) => goes(r) !== 'here' || isPage(textOf(r)));
          if ((!others1.length && (stays || all2.isSelect)) || (ourRows.some(isMarked) && !marked1.length) || (ourRows.some(isLit) && !others1.some(isLit))) { said2.ours += 1; said2.chosen += 1; } else if (others1.some((r) => !isPage(textOf(r)) && opener.some((el) => same1(el, r)))) said2.other += 1;
          else if (isOfPages || (isHere && !marked1.length)) said2.ours += 1; else if (marked1.length) said2.other += 1;
          else if (!others1.some((r) => isPage(textOf(r))) && others1.some((r) => isLit(r) || pieces.some(({ el }) => same1(el, r)))) said2.other += 1;
          else if (names2.length || all2.isSelect) said2.both += 1;
          if (said2.other > was2 && !names2.length && isSignIn(all2, ourRows[0]) && !(marked1.length && !stays) && others1.some(isSaidPage) && others1.every((r) => isSaidPage(r) || isPage(textOf(r)))) said2.other = was2;
        }
        const of2 = (ours1, other1) => (ours1 && other1 ? 'two' : other1 ? 'other' : ours1 ? 'ours' : null);
        /* another text where our name stood. What a page or a list of pages of this product is called, whom we know, and what only waits, is no name of a business */
        const isPlain = (t) => !/\p{L}{2}/u.test(t) || t.length > 80 || /^(loading|please wait|טוען|טוענת|רגע)( |\W|$)/i.test(t) || isPage(t) || !!at(sp.texts, t.toLowerCase()) || lists1.some((l) => !l.some((r) => bears(textOf(r))) && l.some((r) => textOf(r) === t) && l.some((r) => textOf(r) !== t && isPage(textOf(r))));
        return { isStrange: !!stood && !isPlain(plainText(stood).trim()), isChosen: said2.chosen > 0, session: of2(said2.ours, said2.other) ?? (said2.both ? 'two' : of2(said2.soft, said2.softOther)) };
      };

      /* A PAGE, as a tree: each number with the largest part of the page that is about it alone */
      const lookAt = (source, whole) => {
        const carried = (box) => { walk(box, '', {}, 0); if (entered && !forAll && !byNumber) { tellsOf(box, '', [], 0, false); const { mine1, session } = judged(box); if (session === 'ours') { got.session ??= 'ours'; got.named ||= got.session === 'ours' && isNamed(mine1); learnOwn(mine1); } } };
        for (const [, tag, inner] of source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) for (const box of boxesIn(tag, inner)) carried(box);
        const root = { tag: '', attrs: {}, kids: [], up: null }, hits = []; let cur = root, count = 0;
        for (const m of source.replace(/<!--[\s\S]*?-->|<(script|style|template|noscript)\b[\s\S]*?<\/\1\s*>/gi, ' ').matchAll(/<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>|([^<]+)/g)) {
          if ((count += 1) > 60000) break;
          if (m[4] !== undefined) { const t = plainText(m[4]); if (t) cur.kids.push(t); continue; }
          const tag = m[2].toLowerCase();
          if (m[1]) { let a = cur; while (a && a.tag !== tag) a = a.up; if (a?.up) cur = a.up; continue; }
          if (/^(li|tr|td|th|option|p|dt|dd)$/.test(tag) && cur.tag === tag) cur = cur.up;
          const el = { tag, attrs: Object.fromEntries([...m[3].matchAll(/([\w:@.-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)].map(([, k, a, b, c]) => [k.toLowerCase(), plainText(a ?? b ?? c ?? '')])), kids: [], up: cur };
          cur.kids.push(el);
          if (!/^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/.test(tag) && !/\/\s*$/.test(m[3])) cur = el;
        }
        const wordsUnder = (el, all1 = false) => el.kids.flatMap((k) => (typeof k === 'string' ? [k] : !all1 && /^(header|nav|aside|footer)$/.test(k.tag) ? [] : [...(k.attrs.datetime ? [k.attrs.datetime] : []), ...(k.tag === 'input' && !/^(hidden|submit|button|search)$/.test(k.attrs.type ?? '') && k.attrs.value ? [k.attrs.value] : []), ...wordsUnder(k, all1)]));
        const hit = (el, id, kind, over = []) => { if (id && isRefText(id)) hits.push({ el, id: String(id), kind: norm(kind), over }); };
        const see = (el) => {
          const a = el.attrs;
          for (const [k, v] of Object.entries(a)) {
            if (/^\s*(\{\s*"|\[\s*[[{])/.test(v)) { let box; try { box = JSON.parse(v); } catch { continue; } carried(box); }
            else if (/^(on|@|wire:|x-on|hx-on|ng-|v-on)/.test(k)) for (const [, fn, id] of v.matchAll(/([A-Za-z_]\w*)\(\s*['"]?([\w-]*\d[\w-]*)['"]?/g)) hit(el, id, kindIn(fn));
            else if (/^(href|action|formaction|data-(href|url|path|link)|hx-(get|post|put|patch|delete))$/.test(k)) {
              let there; try { there = new URL(v, asked.url); } catch { continue; }
              if (there.host !== url.host || !/^https?:$/.test(there.protocol)) continue;
              const steps = plain(there.pathname).split('/').filter(Boolean), found1 = steps.flatMap((s1, i) => (i > 0 && isNumber(s1) && !isNumber(steps[i - 1]) ? [[s1, kindIn(steps[i - 1])]] : []));
              const asks1 = [...there.searchParams].filter(([n, x]) => fieldOf(n).isId && isRefText(x)).map(([n, x]) => [x, fieldOf(n).kind || kindIn(steps.at(-1) ?? '')]);
              const main = asks1.at(-1) ?? found1.at(-1);
              if (main) hit(el, main[0], main[1], [...found1, ...asks1].filter((x) => x !== main));
            } else if (/^data-/.test(k) && (fieldOf(k.slice(5)).isId || serious(kindIn(k.slice(5)))) && isRefText(v) && /\d/.test(v)) hit(el, v, fieldOf(k.slice(5)).kind || target);
            else if (k === 'id') { const m = /^([a-z][\w]*?)[-_](\d+)$/i.exec(v); if (m && serious(kindIn(m[1]))) hit(el, m[2], kindIn(m[1])); }
          }
          const box = el.tag === 'option' ? (() => { let up = el.up; while (up && up.tag !== 'select') up = up.up; return up?.attrs.name; })() : ['input', 'button'].includes(el.tag) ? a.name : null;
          if (box && a.value && !/token|csrf|nonce|verif/i.test(box)) { const field = fieldOf(String(box).split(/[[\].]+/).filter(Boolean).at(-1) ?? ''); if ((field.isId || serious(field.kind)) && (isNumber(a.value) || /^[\w-]*\d[\w-]*$/.test(a.value))) hit(el, a.value, field.kind || target); }
          for (const k of el.kids) if (typeof k !== 'string') see(k);
        };
        see(root);
        const under = new Map(); for (const h of hits) for (let e = h.el; e; e = e.up) under.set(e, [...(under.get(e) ?? []), h]);
        const STOP = /^(|html|body|main|table|tbody|thead|ul|ol|dl|select|header|nav|aside|footer)$/, part = (h, wide) => { let e = h.el; while (e.up && !STOP.test(e.up.tag) && under.get(e.up).every((x) => (wide && !same(x.kind, h.kind) && x.kind !== h.kind) || x.id === h.id)) e = e.up; return e; };
        for (const h of hits) {
          if (isBusiness(h.kind) && kindsOfName.has(endOf(h.kind))) { said1.push({ kind: endOf(h.kind), ids: [h.id], name: null, inList: ['option', 'a'].includes(h.el.tag) }); continue; }
          const ofPage = whole && isNumber(parts.at(-1) ?? '') && parts.at(-1) === h.id, person = isPerson(h.kind) || some(h.kind, STAFF);
          rows.push({ id: h.id, kind: h.kind, at: {}, cells: ofPage ? wordsUnder(root) : wordsUnder(part(h, !person)), over: h.over, listed: true, many: hits.some((x) => x.kind === h.kind && x.id !== h.id) });
          for (const [id, kind] of h.over) if (!isBusiness(kind)) rows.push({ id, kind: norm(kind), at: {}, bare: true });
        }
        /* the administration of one business and its search are pages like all others: their head gives the proof back to whoever stood in ours, and lets nobody in for the first time */
        if (whole && entered && (!forAll || led) && !asksAgain && !got.failed) {
          const chosen = new Set(said1.filter((s1) => s1.inList && kindsOfName.has(s1.kind)).flatMap((s1) => s1.ids)), head = headSays(root), mayBeOurs = !byNumber || led || parts.some((p) => ownNow(p));
          /* what an answer said is not overruled by the head of a page: where the two do not agree nobody is in */
          const saidBy = head.session === 'ours' && !mayBeOurs ? null : head.session === 'ours' && chosen.size > 1 && !head.isChosen ? 'two' : head.session;
          if (head.isStrange && !saidBy) got.strange = true;
          if (saidBy && got.session !== 'none') { got.byHead = !got.session; got.session = got.session && got.session !== saidBy ? 'two' : saidBy; got.named ||= got.session === 'ours'; }
          if (got.session === 'ours' && saidBy && !forAll) learnOwn(said1.filter((s1) => !s1.inList && new Set(said1.filter((x) => !x.inList && x.kind === s1.kind).flatMap((x) => x.ids)).size === 1));
        }
      };
      if (html) lookAt(html, true);
      if (flight.length) lookAt(flight.join('\n'), false);
      /* a card that is kept to pay with is another thing than the card of a person, and is known by what stands on it */
      for (const row of rows) if (endOf(row.kind) === 'card' && (Object.keys(row.at).some((k) => /^(last|last_?4|last_?four|exp|exp(iry|iration)?_?(month|year|date)?|expires?|pan|card_?holder|funding|fingerprint)$/i.test(k)) || [...Object.values(row.at), ...(row.cells ?? [])].some((v) => typeof v === 'string' && /visa|master ?card|amex|american express|isracard|diners|ויזה|מאסטרקארד|ישראכרט|דיינרס|[*•x]{3,} ?\d{4}|\d\d ?\/ ?\d\d$/i.test(v)))) row.kind = 'bankcard';

      /* and now of each what it is, one proof leading to the next */
      const shown1 = new Set(), nameIt = (id, kind) => `${id}\n${endOf(kind)}`, had = (id) => [...(at(sp.shown, id) ?? []), ...(at(sp.was, id) ?? [])], isKnown = (id, kind) => !!kind && (shown1.has(nameIt(id, kind)) || (had(id).some((k) => k && fits(k, kind)) && !stands(sp.locked, id, kind)));
      const out = (list, id, kind, why) => { if (!list.some((x) => x[0] === id && x[1] === kind)) list.push(why ? [id, kind, why] : [id, kind]); };
      const ofRow = (row) => {
        const { kind, at: fields1, cells } = row, all1 = Object.entries(fields1), isWho = isPerson(kind) || some(kind, STAFF);
        const biz = [], refs1 = [...(row.over ?? [])], names = [], guests = [], contacts = [], texts = [];
        for (const [k, v] of all1) {
          const field = fieldOf(k), words = wordsOf(k).map(one), nested = v && typeof v === 'object' && !Array.isArray(v) ? v : null, k1 = field.isId ? field.kind : kindIn(k);
          if (k === row.itself) continue;
          if (words.at(-1) === 'name' && words.length > 1 && isBusiness(words.slice(0, -1).join(' ')) && scalar(v)) { if (kindsOfName.has(endOf(words.slice(0, -1).join(' ')))) biz.push([endOf(words.slice(0, -1).join(' ')), null, String(v)]); continue; }
          if (kindsOfName.has(endOf(k1)) && k1 && (field.isId || nested || isRefText(v))) { const id = nested ? nested.id ?? nested._id ?? nested.uuid : v; if (id !== undefined && id !== null && String(id) !== '') biz.push([endOf(k1), field.isId || nested || isNumber(String(id)) ? String(id) : null, nested ? nested.name ?? null : field.isId || isNumber(String(id)) ? null : String(id)]); else if (nested?.name) biz.push([endOf(k1), null, String(nested.name)]); continue; }
          if (nested) { const id = nested.id ?? nested._id ?? nested.uuid; if (isRefText(id) && serious(kindIn(k))) refs1.push([String(id), kindIn(k)]); if (GUEST(endOf(kindIn(k))) || isPerson(kindIn(k))) { const n = [nested.name, nested.fullName, nested.full_name].find((x) => typeof x === 'string' && x.trim()) ?? [nested.firstName ?? nested.first_name, nested.lastName ?? nested.last_name].filter(Boolean).join(' '); if (n) guests.push(n); } continue; }
          if (!scalar(v) || !String(v).trim()) continue;
          if (field.isId && field.kind) { if (serious(field.kind)) refs1.push([String(v), field.kind]); continue; }
          if (/^(created|opened|assigned|updated|handled|closed)$/.test(words[0] ?? '') && /^(by|to)$/.test(words.at(-1) ?? '') && isNumber(String(v))) { refs1.push([String(v), 'user']); continue; }
          if (serious(k1) && words.length === 1 && isNumber(String(v))) { refs1.push([String(v), k1]); continue; }
          contacts.push(...contactsIn(v), ...(knows(k) && !ABOUT.test(words.at(-1) ?? '') && digits(v).length > 6 && !contactsIn(v).length ? [String(v)] : []));
          if (typeof v !== 'string' || !/\p{L}/u.test(v)) continue;
          const over = words.filter((w) => !/^(name|full|first|last|display|title|family|given)$/.test(w)).join(' ');
          if (/(^| )(name|fullname|firstname|lastname)$/.test(words.join(' ')) && over && !same(norm(over), kind) && (GUEST(endOf(over)))) guests.push(v);
          else if (isWho && /(name|surname)$/.test(words.at(-1) ?? '') && !/^(user|login|nick|file|role|company)$/.test(words[0] ?? '') && !/^username$/.test(words.at(-1))) names.push(v);
          else if (TEXT.test(k)) texts.push(v);
        }
        if (cells) { contacts.push(...cells.flatMap(contactsIn)); texts.push(...cells); }
        const strange = contacts.filter((v) => !isNobodys(v)), times = [...timesOf(fields1, kind), ...(cells ?? []).map((c) => /^([^\d]{0,40}?)[-\s]*(\d{4}[-/.]\d\d?[-/.]\d\d?.*|\d\d?[-/.]\d\d?[-/.]\d{4}.*)$/.exec(c.trim())).filter((m) => m && (m[1].toLowerCase().match(/\p{L}+/gu) ?? []).every((w) => BORN.test(w) || /^(at|on|date|by|the|תאריך|ב|בתאריך|פתיחה|יצירה)$/.test(w))).map((m) => when(m[2])).filter(Boolean)];
        const foreign = biz.filter(([, id, name]) => (id !== null && !ownNow(id) && (ownKinds.size > 0 || got.own.length > 0)) || (id === null && !!name && !name.includes(NAME)) || (!!name && !name.includes(NAME) && !(id !== null && ownNow(id)))), ourBiz = biz.some(([, id, name]) => (id !== null && ownNow(id)) || (!!name && name.includes(NAME)));
        /* { order, existing }: of two that come together nobody knows which was made, unless its words say so */
        const isOne1 = new Set(rows.filter((x) => (x.bare ? x.alone : !x.listed || !x.many) && endOf(x.kind) === endOf(kind)).map((x) => x.id)).size < 2, mine1 = isOne1 && makes1 && !got.failed && !!kind && (!row.listed || !row.many) && !row.bare && (same(norm(target), kind) || endOf(target) === endOf(kind)), nameStrange = names.length > 0 && !names.every(wrote) && !wrote(names.join(' '));
        const strong = ourBiz || (got.session === 'ours' && !row.listed && !cells) || times.some(withOpening) || (mine1 && (!isWho || !nameStrange || times.some(justNow))) || (row.alone && isOne1 && makes1 && endOf(target) === endOf(kind));
        return { biz, foreign, refs1, guests, strange, contacts, texts, names, nameStrange, older: times.some(isBefore), strong, isWho };
      };
      /* What only work has, also where nobody knows its name: somebody whom it is for, or a state that it goes through */
      const STATE = /^(open|opened|reopened|closed|new|pending|waiting|on[ _-]?hold|(in[ _-]?)?progress|done|completed?|finished|resolved|ready|scheduled|cancell?ed|overdue|unpaid|paid|פתוח|פתוחה|סגור|סגורה|חדש|חדשה|בטיפול|ממתין|ממתינה|הושלם|הושלמה|בוטל|בוטלה|מוכן|מוכנה)$/i;
      const goesOn = (row, r) => r.guests.length > 0 || r.refs1.some(([, k]) => !some(k, STAFF)) || Object.entries(row.at).some(([k, v]) => { const w = wordsOf(k).map(one); return (/^(statu|status|state|stage)$/.test(w.at(-1) ?? '') && STATE.test(String(v).trim())) || (/^(due|deadline|assignee|priority)$/.test(w[0] ?? '') && isOn(v)); });
      const heavy = (row, r) => serious(row.kind) || (!!row.kind && !UNIT(row.kind) && !LISTS.test(endOf(row.kind)) && goesOn(row, r));
      const looked = rows.map((row) => ({ row, of: ofRow(row) })), LINE = (row, r) => heavy(row, r) || UNIT(row.kind);
      for (const { row, of: r } of looked) for (const [k, id, name] of r.foreign) { if (id !== null) got.others.push([k, id]); if (name) got.others.push(['name', name]); }
      const lost = new Set();
      for (const { row, of: r } of looked) {
        /* of no kind that is known: its number says nothing elsewhere, and that it is seen here is a finding as well */
        if (!row.kind && !row.bare && !forAll && !r.strong && !(had(row.id).length && !r.foreign.length)) { const why = r.foreign.length && r.texts.length ? 'another' : !goesOn(row, r) ? null : r.older ? 'older' : r.strange.length ? 'stranger' : null; if (why) out(got.leaks, 'record', why, row.id); }
        if (!row.kind || row.bare || isKnown(row.id, row.kind) && !r.foreign.length) continue;
        const contactOurs = r.isWho && r.contacts.some((v) => isNobodys(v) && wrote(v)), why = r.foreign.length || r.texts.some(hasName) ? 'another' : r.older && LINE(row, r) ? 'older' : r.strong || !heavy(row, r) ? null : r.strange.length ? 'stranger' : contactOurs && r.nameStrange ? 'stranger' : null;
        if (!why) continue;
        lost.add(row); out(got.locked, row.id, row.kind, why);
        if (LINE(row, r)) out(got.leaks, row.kind, why, row.id);
        if (contactOurs && r.nameStrange) for (const v of r.contacts) if (isNobodys(v) && !got.taken.includes(v)) got.taken.push(v);
      }
      const proven = new Set();
      for (let i = 0; i < 5; i += 1) for (const { row, of: r } of looked) {
        if (lost.has(row) || proven.has(row) || !row.kind) continue;
        if (got.locked.some(([id, k]) => id === row.id && same(k, row.kind))) continue;
        const unknown = r.refs1.filter(([id, k]) => !isKnown(id, k)), yes = isKnown(row.id, row.kind) || r.strong || (!row.bare && (r.isWho ? (r.names.length ? !r.nameStrange : r.contacts.some(wrote) || r.texts.some(wrote)) && !r.strange.length
          : !unknown.length && !(r.guests.length && !r.guests.every(wrote)) && (r.refs1.length > 0 || r.texts.some(wrote) || r.contacts.some(wrote))));
        if (yes) { proven.add(row); shown1.add(nameIt(row.id, row.kind)); }
      }
      /* a list that says no name of what is in it: what waits, what is of today. What is surely ours there is known by its number alone, and a thing of another name never is */
      for (const { row, of: r } of looked) {
        if (row.kind || row.bare || r.foreign.length || r.older || r.strange.length || r.texts.some(hasName) || !r.guests.every(wrote) || r.refs1.some(([id, k]) => !isKnown(id, k)) || !r.texts.filter((v) => [row.at.name, row.at.fullName, row.at.full_name].includes(v)).every(wrote)) continue;
        if (r.contacts.some(wrote) || r.refs1.some(([, k]) => !some(k, STAFF)) || (goesOn(row, r) && r.texts.some(wrote))) out(got.shown, row.id, '');
      }
      for (const { row, of: r } of looked) {
        for (const [id, k] of r.refs1) if (isKnown(id, k)) out(got.shown, id, norm(k)); else if (!got.locked.some(([x, k2]) => x === id && same(k2, norm(k)))) out(got.unsure, id, norm(k));
        if (lost.has(row) || got.locked.some(([id, k]) => id === row.id && same(k, row.kind))) continue;
        const ids = [row.id, ...(row.alias ?? [])];
        if (row.kind && (proven.has(row) || isKnown(row.id, row.kind))) for (const id of ids) out(got.shown, id, row.kind);
        else if (!row.kind || heavy(row, r) || (r.strange.length > 0 && !LISTS.test(endOf(row.kind))) || (UNIT(row.kind) && row.many)) for (const id of ids) out(got.unsure, id, row.kind);
        else { for (const id of ids) out(got.shown, id, row.kind); if (!UNIT(row.kind) && !FREE.test(endOf(row.kind))) for (const id of ids) out(got.shared, id, row.kind); }
      }
      got.unsure = got.unsure.filter(([id, k]) => !got.shown.some(([x, k2]) => x === id && (k === k2 || !k)));
      if (makes1 && landed && !got.failed) { const steps = plain(landed.pathname).split('/').filter(Boolean), id = steps.at(-1) ?? '', k = kindIn(steps.at(-2) ?? ''); if (isNumber(id) && k && endOf(k) === endOf(target)) out(got.shown, id, norm(k)); }
      return got;
    }
  }
  /* The check's own: what was named with --ours, also as a pattern (10-000-9**), and what is nobody's by its form. What stands on somebody who is not ours is closed */
  function isNobodys(v) {
    const text = String(v ?? '').trim().toLowerCase();
    if ((place.space?.taken ?? []).some((t) => bare(t) === bare(text))) return false;
    if (isOurs(text)) return true;
    if ((place.ours ?? []).some((o) => isLike(o, text))) return true;
    return isSample(text);
  }
  function isLike(o, text) { return o.includes('*') && (o.includes('@') ? new RegExp(`^${o.toLowerCase().split('*').map((p) => p.replace(/[.+?^$()[\]{}|\\]/g, '\\$&')).join('[\\w.+-]*')}$`).test(text) : new RegExp(`^${o.replace(/[^\d*]/g, '').replaceAll('*', '\\d')}$`).test(digits(text))); }
  /* A phone or a mail that was named with --ours and that somebody really has: the person's own, to whom the messages of a check go */
  function reachesUs(v) {
    const text = String(v ?? '').trim().toLowerCase();
    return !isSample(text) && (place.ours ?? []).filter((o) => o.includes('@') || /^(\+|0)[\d* ()./-]{8,}$/.test(o.trim())).some((o) => saidAs(o, text) || isLike(o, text));
  }
  function isSample(text) {
    const only1 = digits(text), isDigits = /^[+\d][\d ()./-]*$/.test(text);
    return /^[\w.+-]+@([\w-]+\.)*example\.(com|org|net)$/.test(text) || (isDigits && /^(0|(00)?972)500000\d{3}$/.test(only1)) || (isDigits && /^1?\d{3}55501\d\d$/.test(only1));
  }

  if (reading) {
    /* Looking alone. A list of the forms in which a visit changes something is never whole. So it is asked the other way round: does the address say WHICH one is meant? Then
       every word in it is looked at, wherever it stands and however it is written, and one that acts holds it. Where an act would stand (after a number, before it under a list,
       as what "action" says) only what is known to be looked at goes: a word that nobody thought of is held */
    const set = (text) => new Set(text.split('|')), end1 = parts.at(-1) ?? '', isUnder = (list) => parts.some((p) => new RegExp(`^(${list})$`, 'i').test(p));
    /* What is drawn is given to be kept, also in the address of a visit, and whatever the address says of itself. A page shows a small picture of its own through the server that cuts pictures
       ("url", "src"): that one goes at an address of pictures, beside a size and nothing else. Points and lines stand in an address for a map and a chart as well, so they need a word that somebody signs */
    const isInk = (k) => has('signature|sign|signed|sig|ink|stroke|autograph|חתימה|חתימת|חתום', `${path}${line(wordsOf(k))}`), isShown = (k) => /^(url|src|placeholder|icon|logo)$/i.test(k) && !isInk(k) && !parts.some(isNumber) && has('image|img|thumb|thumbnail|avatar|resize', last)
      && query.every(([x]) => x === k || /^(w|h|q|width|height|size|quality|dpr|format|fm|fit|blur|name|alt|v)$/i.test(x));
    if (parts.some(isPicture1) || query.some(([k, v]) => (isPicture1(v || k) && !isShown(k)) || (isStrokes(v || k) && isInk(k)))) return say(false, 'write');
    /* No product answers an act as an icon, a font or a picture, but a picture of one point; one that stands right under the number of a piece of work and is called by an act is none of its pictures */
    const isMasked = /^(delete|remove|destroy|cancel|close|reopen|approve|reject|decline|confirm|submit|send|archive|complete|finish)\.\w+$/i.test(end1) && isNumber(parts.at(-2) ?? '') && has('call|ticket|case|order|task|job|appointment|booking|visit|invoice|quote|lead|deal|request|claim|reservation|shipment|delivery', line(wordsOf(parts.at(-3) ?? ''))) && parts.length < 7
      && !isUnder('_next|static|assets|img|images?|icons?|fonts?|media|uploads?|files?|public');
    if (isMasked && !matches(place.reads) && /\.(ico|woff2?|ttf|otf|png|jpe?g|svg|webp|avif|gif)$/i.test(end1)) return { ...judge({ ...asked, url: `${url.origin}${url.pathname.replace(/\.\w+$/, '')}${url.search}` }, place), what };
    if (/\.(mjs|jsx|tsx?|vue|svelte|ico|woff2?|ttf|otf|wasm)$/i.test(end1)) return say(true, 'read');
    const isPicture = /\.(png|jpe?g|svg|webp|avif|gif|mp4|webm|mp3)$/i.test(end1), isPaper = /\.(pdf|txt|csv|docx?|xlsx?|pptx?|zip|ics)$/i.test(end1);
    if ((isPicture || isPaper) && isUnder('_next|static|img|icons?|fonts?|sprites?|svg')) return say(true, 'read');
    if (isUnder('signalr') && /^(negotiate|start|connect|reconnect|ping|poll|hubs)$/i.test(end1)) return say(true, 'read');
    /* Whoever leads opens a way, and not all that may be asked there: "GET /orders.php" shows the orders, and "/orders.php?action=delete&id=18" still erases one */
    if (matches(place.reads)) {
      const alone1 = { ...place, reads: place.reads.filter((r) => !r.includes(' ')) }, said = url.search ? judge(asked, alone1) : null;
      return said && ['pay', 'send', 'erase'].includes(said.kind) && judge({ ...asked, url: `${url.origin}${url.pathname}` }, alone1).kind !== said.kind ? said : say(true, 'read');
    }

    /* THE DRESS OF A FRAMEWORK. A page asks for the data of another one before anybody pressed: each link that comes into view, and each one that the mouse stands on. The product does at such an
       address what it does at the bare one, so the dress is taken off and what stands beneath it is judged */
    const isDress = (pair) => { const [k, v = ''] = pair.split('='); return /^(_rsc|x-sveltekit-(invalidated|trailing-slash))$/i.test(plain(k)) || (/^_(data|routes)$/i.test(plain(k)) && /^(root|routes?|app)([/._-]|$)/i.test(plain(v))); };
    const beneath = (way, asks1 = url.search.slice(1)) => ({ ...judge({ ...asked, url: `${url.origin}${way || '/'}${asks1 ? `?${asks1}` : ''}` }, place), what });
    /* What stands after a ";" in a step of the address is asked for as what stands after the "?": /orders;close=18. The number of a session, a version and an alphabet are nobody's question */
    const joined1 = url.pathname.replace(/%3b/gi, ';');
    if (joined1.includes(';')) {
      const asks2 = [], bare2 = joined1.split('/').map((p) => { const [name, ...rest] = p.split(';'); asks2.push(...rest.filter((x) => x && !/^(jsessionid|phpsessid|sid|v|ver|version|charset|codecs|q)(=|$)/i.test(x))); return name; }).join('/');
      return beneath(bare2, [...asks2, url.search.slice(1)].filter(Boolean).join('&'));
    }
    const bareWay = url.pathname.replace(/\/(__data\.json|_payload\.(json|js)|q-data\.json|_root\.data)$/, '').replace(/(?<=[^/])\.(data|rsc|turbo_stream)$/, ''), bareAsks = url.search.slice(1).split('&').filter((p) => p && !isDress(p)).join('&');
    if (bareWay !== url.pathname || url.search.slice(1).split('&').some(isDress)) return beneath(bareWay, bareAsks);

    /* acts wherever it stands */
    const FIRM = set('delete|del|remove|rm|destroy|erase|purge|wipe|truncate|cancel|discard|undelete|untrash|close|reopen|approve|reject|accept|decline|deny|dismiss|assign|reassign|unassign|enable|disable|activate|deactivate|reactivate|merge|unarchive|restore|revoke|confirm|submit|finalize|finalise|fulfill|fulfil|dispatch|send|resend|save|insert|upsert|duplicate|clone|promote|demote|unlock|suspend|unsuspend|increase|decrease|increment|decrement|execute|disconnect|unlink|attach|detach|unfollow|unlike|impersonate|escalate|recalculate|recalc|regenerate|generate|notify|remind|terminate|abort|retry|rerun|requeue|deploy|redeploy|reboot|restart|renew|extend|upgrade|downgrade|redeem|verify|snooze|unhold|unhide|unban|unblock|unpublish|publish|unsubscribe|unsub|reindex|flush|rebuild|create|make|update|convert|reset|expire|reschedule|postpone|unpin|unstar|unflag|unmute|unmark|unset|install|uninstall|revert|rollback|refund|capture|settle|allocate|deliver|reorder|acknowledge|rename|migrate|kick|evict|expel|consume|kill|adjust|arrive|conclude|consolidate|debit|deduct|defer|delegate|disburse|dispose|distribute|eject|endorse|enqueue|enroll|enrol|unenroll|exclude|freeze|unfreeze|fix|forget|forgive|grant|halt|ignore|init|initiate|initialize|invalidate|invoke|modify|nullify|override|overwrite|propagate|provision|prune|quarantine|recall|receive|reclaim|reconcile|recover|recreate|refill|reinstate|relocate|remit|replace|replenish|replicate|reprice|reprocess|reroute|resolve|respond|resubmit|resync|retire|retract|reverse|rotate|split|substitute|unclaim|unregister|untag|vacate|void|waive|warn|whitelist|blacklist|expedite|boost|nudge|bounce|collect|harvest|obliterate|zap|shred|recycle|dispense|prescribe|administer|inject|discharge|admit|unseat|dial|hire|onboard|offboard|enlist|adjourn|commit|squash|tow|furlough|garnish|embargo|evacuate|lend|borrow|sell|recharge|withdraw|cashout|reimburse|topup|writeoff|chargeback|handover|takeover|checkin|clockin|clockout|signoff|shutdown|poweroff|poweron|wakeup|unplug|unmount|scrape|rescan|reload|rearrange|regroup|reseed|seed|populate|vacuum|compact|defrag|renumber|cosign|countersign|authorize|authorise|deauthorize|nuke|clobber|bump|poke|veto|nominate|intubate|unpark|unstage'
      + '|מחק|מחקי|מחיקה|מחיקת|למחוק|הסר|הסרה|הסרת|להסיר|בטל|ביטול|לבטל|שלח|שליחה|שליחת|לשלוח|פרסם|לפרסם|שלם|לשלם|חייב|לחייב|זכה|לזכות|הפק|הפקה|הפקת|להפיק|אשר|לאשר|דחה|לדחות|סמן|סימון|לסמן|העבר|להעביר|השבת|להשבית|הפעל|להפעיל|עדכן|לעדכן|שמור|לשמור|הקצה|להקצות|שייך|לשייך|חסום|לחסום|שחזר|לשחזר|אפס|לאפס|שכפל|לשכפל|מזג|למזג|נעל|לנעול|שחרר|לשחרר|סיים|לסיים|השלם|להשלים|צור|ליצור|לסגור|סגירה|סגירת|נתק|לנתק'
      + '|eliminar|borrar|enviar|cerrar|supprimer|annuler|envoyer|löschen|stornieren|senden|удалить|отменить|отправить|закрыть|حذف|إلغاء|إرسال');
    /* acts as a whole name, or as its first word: "archive" and "add line", but not "lock box" for sale and not "charge types" */
    const DIRECT = set('hold|lock|ban|undo|redo|pause|resume|skip|trash|spam|archive|toggle|follow|join|leave|mute|subscribe|reply|forward|add|clear|drop|empty|do|perform|process|finish|complete|sync|import|buy|purchase|hide|trigger|swap|handle|logout|signout|logoff');
    /* acts where an act stands, and is a thing anywhere else: /move/18, ?start=20 */
    const SOFT = set('set|mark|move|take|start|stop|run|end|switch|charge|ship|transfer|link|like|vote|release|block|pay|invite|pin|star|watch|flag|mail|email|sms|whatsapp|use|read|change|push|put|apply|bill|return|copy|ping|register|launch|transition|סגור|פתח|קבל|קח|שנה');
    /* a thing of a product, and an act where an act stands: "book" after a number */
    const DOUBTS = set('book|claim|issue|call|message|exchange|credit|deposit|request|offer|visit|quote|order|post|record|tag|group|open|token|test|check|report|answer|seat');
    const THINGS = set('admin|api|app|page|index|home|main|default|dashboard|board|kanban|menu|tab|queue|call|ticket|case|issue|claim|order|item|line|row|product|variant|category|collection|catalog|brand|model|unit|vehicle|car|asset|equipment|part|service|treatment|appointment|booking|book|reservation|visit|meeting|event|room|table|seat|property|building|contract|agreement|policy|warranty|insurance|license|licence|certificate|passport|document|doc|file|folder|attachment|photo|picture|image|gallery|media|video|audio|avatar|logo|thumbnail|icon|note|remark|comment|message|mail|email|sms|conversation|thread|chat|inbox|feed|review|rating|score|survey|form|question|answer|result|report|registry|chart|graph|stat|statistic|analytics|timeline|activity|audit|history|hierarchy|log|journal|diary|calendar|schedule|agenda|availability|attendance|shift|hour|day|week|month|year|date|map|location|address|route|direction|position|stock|inventory|quantity|price|cost|total|amount|balance|statement|receipt|invoice|bill|payment|payroll|payslip|salary|tax|fee|discount|coupon|voucher|gift|card|budget|expense|income|revenue|profit|commission|ledger|account|transaction|subscription|plan|password|permission|role|access|security|privacy|profile|detail|info|information|data|summary|overview|status|state|stage|step|progress|priority|setting|config|configuration|preference|option|template|version|revision|diff|structure|tree|parent|child|sibling|customer|client|owner|contact|user|member|worker|employee|staff|team|manager|supplier|vendor|driver|patient|doctor|student|teacher|family|guest|lead|deal|opportunity|quote|estimate|proposal|company|organization|organisation|branch|store|shop|department|project|task|job|reminder|notification|notice|shipping|shipment|delivery|package|parcel|tracking|label|barcode|qr|code|link|tag|group|list|grid|type|reason|field|column|request|field|author|lesson|course|class|grade|test|exam|prescription|diagnosis|referral|recipe|ingredient|menu|pdf|csv|json|html|excel|xls|xlsx|billing|pricing|training|checklist|diagram|discussion|faq|feedback|gantt|general|health|homework|kpi|manifest|record|pipeline|portfolio|related|roadmap|timesheet|usage|waybill|wishlist|workflow|workload|goal|insight|instruction|integration|machine|material|metric|milestone|movement|weight|domain|weekend|dataset|usecase|switchboard|billboard|sendgrid|server|device|network|warehouse|supply|pet|animal|partner|sponsor|donor|campaign|audience|segment|channel|language|translation|holiday|vacation|absence|overtime|skill|risk|incident|defect|bug|sprint|epic|requirement|procedure|protocol|specification|drawing|sheet|slide|presentation|signature|attempt|quiz|folio|telemetry|topic|similar|crm|content|newsletter|node|wallet|raffle|repair|catalogue|snapshot|timetable|mileage|coverage|storage|postage|percentage|garage|breakdown|proof|chair|floor|bay|course|js|io|callback|apartment|policyholder|cow|trip|flight|pupil|court|hearing|lawsuit|litter|greenhouse|battery|meter|sensor|firmware|pallet|container|truck|auction|garment|locker|instructor|pool|lane|player|league|club|venue|artist|album|song|episode|season|podcast|camera|drone|lab|sample|specimen|nurse|ward|clinic|tooth|implant|sku|barcode|payday|pincode|usecase|dish|meal|hotel|suite|villa|tenant|lease|landlord|mortgage|broker|passenger|luggage|visa|itinerary|tour|boat|cabin|crew|cargo|tournament|squad|stadium|exhibit|playlist|genre|actor|vaccine|dose|allergy|symptom|surgery|tractor|warehouse'
      + '|פרטים|כרטיס|היסטוריה|סיכום|יומן|דוח|חשבונית|קבלה|מסמך|קובץ|הערה|לקוח|לקוחה|קריאה|הזמנה|תשלום|תור|רכב|עובד|ספק|מוצר|פריט|כתובת|סטטוס|מצב|מידע|תמונה|יתרה|תזכורת|הודעה|מחיר|שם|תאריך|טלפון|סקר|שאלון|משוב|ביקורת|משמרת');
    /* begins a name that only looks */
    const SEES = set('view|show|see|get|list|fetch|find|search|browse|load|query|count|display|details|detail|edit|new|print|preview|download|export|track|compare|calculate|simulate|share|index|lookup|next|previous|prev|tzfiya|tsfiya|hatzeg|reshima|pratim|hadpasa|hadpes|aricha|hipus|chipus|עריכה|ערוך|עריכת|צפייה|צפיה|הצג|הצגה|הדפס|הדפסה|הדפסת|חדש|חדשה|חיפוש|חפש|ייצוא|הורדה');
    /* says how a thing is, and not what is done to it */
    const HOW = set('latest|recent|today|tomorrow|yesterday|daily|weekly|monthly|yearly|annual|upcoming|past|current|active|inactive|closed|pending|archived|deleted|unread|unpaid|overdue|mine|my|own|public|private|full|basic|advanced|simple|general|personal|raw|mobile|old|first|last|dark|light|compact|inline|embed|popup|modal|readonly|all|billing|pricing|training|reporting|hiring|onboarding');
    /* an act by how the word is built: prioritize, certify, evaluate, rebook, autoclose */
    const isBuilt = (w) => (/.{3}(ize|ise|ify)$/.test(w) && !/^(exercise|enterprise|merchandise|franchise|expertise|premise|promise|surprise|shopify|spotify)$/.test(w)) || (/.{4}ate$/.test(w) && !/^(certific|templ|estim|candid|corpor|priv|clim|chocol|affili|associ|(under)?gradu|advoc|mand|sen|ultim|accur|altern|coordin|aggreg|lamin|syndic|surrog|magistr|subordin|intermedi|immedi|appropri|approxim|delic|moder|prob|est|calcul|simul)ate$/.test(w) && !THINGS.has(w))
      || (/^(re|un|over|auto|bulk|mass|force|quick|do)./.test(w) && !/^(remark|rebate|unread|record|report|request|review|research|return|release)$/.test(w) && [FIRM, DIRECT, SOFT].some((l) => l.has(w.replace(/^(re|un|over|auto|bulk|mass|force|quick|do)/, '')))) || /^(rebook|reopen|reissue|repost|reorder|unbook|overbook|unclaim)$/.test(w);
    const isFirm = (w) => FIRM.has(w) || isBuilt(w);
    const ABOUT = /^(request|type|reason|log|template|policy|rule|form|page|list|method|setting|guide|term|history)$/, WITH = /^(as|to|in|out|up|down|off|on|by|now|all|and|it|this|again)$/;
    const isThing = (w) => THINGS.has(w) || THINGS.has(one(w)), isMany = (w) => /^([a-z]{2,}[^su]|up|in|out|off|on|id)s$/.test(w) || /.(ים|ות)$/.test(w);
    /* a thing by how the word is built: payment, warranty, housekeeping */
    const isDoing = (w) => w.endsWith('ing') && [w.slice(0, -3), `${w.slice(0, -3)}e`, w.slice(0, -4)].some((x) => FIRM.has(x) || DIRECT.has(x));
    const isNoun = (w) => !isDoing(w) && /(ment|.{3}ing|ity|ance|ence|ory|ary|ness|logy|cy|lty|.{3}ship)$/.test(w) && !/^(implement|supplement|advance|enhance|commence|influence|sequence)$/.test(w);
    /* known to be looked at, also two things in one word: memberlist */
    const isKnown = (w) => /^(by|sales|work|sub|new|all|main|medical|lab|field|site|web|online|local|internal|external|for|of|the|id)$/.test(w) || isMany(w) || isThing(w) || SEES.has(w) || isNoun(w) || (/tion$/.test(w) && !/^(cancell?a|activa|deactiva|dele|duplica|termina|escala|transi|ac)tion$/.test(w))
      || (w.length > 6 && [...w].some((_, i) => i > 2 && w.length - i > 2 && isThing(w.slice(0, i)) && (isThing(w.slice(i)) || isMany(w.slice(i)))));
    /* the words of a name, also of one that is glued: where what is left of it is a word of its own, or where the act is one that is never the beginning of a thing */
    const apart = (w) => {
      if (w.length < 5 || isThing(w) || [FIRM, DIRECT, SOFT, DOUBTS, SEES].some((l) => l.has(w))) return [w];
      const whole1 = (rest) => (isThing(rest) && !/^(day|grade|rate|type|period|code|list|sheet)$/.test(rest)) || /^(all|paid|done|sent|read|now|next|as|in|out|closed|by)$/.test(rest);
      for (const v of [...FIRM, ...DIRECT, ...SOFT, ...SEES]) {
        /* "domain", "pincode" and "weekend" hold a short one by chance */
        if (/^(do|pin|end|use|put|run|ban|buy|hide|see)$/.test(v)) continue;
        if (w.startsWith(v)) { const rest = w.slice(v.length); if (whole1(rest) || (/^(toggle|suspend|unsuspend|terminate|activate|deactivate|approve|reject|disable|unlock)$/.test(v) && rest.length > 2 && !(v.endsWith('e') ? /^(d|rs?$)/ : /^(ed|er|ion|ing)/).test(rest)) || (/^(delete|remove|destroy|erase|purge|cancel|trash|untrash)$/.test(v) && rest.length > 2 && !/^(ers|ing|als|able|led|ling|lation|lations|lable)$/.test(rest))) return [v, rest]; }
        if ((FIRM.has(v) || DIRECT.has(v)) && (v.length > 3 || v === 'del') && w.endsWith(v) && isThing(w.slice(0, -v.length))) return [w.slice(0, -v.length), v];
      }
      return [w];
    };
    const EXT = /\.(php\d?|phtml|aspx?|ashx|asmx|svc|axd|jspx?|do|action|cgi|pl|py|cfm|cfc|jsf|faces|x?html?|shtml|mvc|dll|exe|rss|atom|json|xml|csv|pdf|txt|docx?|xlsx?|pptx?|zip|ics|jspa)$/i;
    const wordsIn = (text) => String(text).replace(EXT, '').replace(/([a-z\d])([A-Z])/g, '$1 $2').replace(/([A-Z])([A-Z][a-z])/g, '$1 $2').toLowerCase().split(/[^\p{L}\d]+/u).filter((w) => w && !/^(v?\d+|\p{L})$/u.test(w)).flatMap(apart);

    /* which one: a number, a long random word, TASK-0018, a list of them. A day is none, and neither is click2call */
    const isWhich = (v) => !/^\d{4}-\d\d?(-\d\d?)?$/.test(v) && !/^[a-z]{3,}2[a-z]{3,}$/.test(v) && (isNumber(v) || /^-?\d+(,-?\d+)*$/.test(v) || /^(?=.*\d)[A-Z\d]+([-_][A-Z\d]+)*$/.test(v) || (/^[a-z\d]{5,}$/i.test(v) && /\d[a-z]/i.test(v) && !/^\d+[a-z]+$/.test(v)));
    /* names that say how the page is drawn, or who asks */
    const VIEW = /^(page|p|pg|per_?page|page_?(size|no|num|number|index)|limit|offset|start|take|length|draw|cursor|after|before|sort\w*|(order|sort)_?(by|dir)|dir|direction|lang|language|locale|currency|country|theme|tab|layout|search|query|keywords?|term|_?\w*filters?(\[.*)?|status\w*|state|stage|from|to|since|until|date|day|week|month|year|hour|time|include|expand|fields|select|columns|format|utm_\w+|gclid|fbclid|ref|referrer|v|ver|version|_|ts|cb|width|height|w|h|debug|embed|popup|return\w*|redirect\w*|next|callback|back|(columns|order|search|sort|fields|include|where|range|dt)\[.*|\$\w+|(\w+_)?(date|time|url|uri|count)|\w+_(at|after|before|since|until)|(מ|עד|ל)?[-_ ]?(תאריך|יום|חודש|שנה|שבוע|שעה)|עמוד|מיון|חיפוש|לשונית|שפה|תצוגה)$/i, MOMENT = /[a-z](Date|Time|Url|Uri|Count|At|After|Before|Since|Until)$/;
    const isView = (k) => VIEW.test(k) || MOMENT.test(k), WHO = /(token|hint|nonce|csrf|session|sid|signature|sig|hash|challenge|redirect_uri|client_id|apikey|^key)$/i, IDS = /(^|[_\W])(uu|gu)?ids?$|[a-z]Ids?$|^(pk|cid|uid)$/;
    /* what stands in a value as JSON is asked for as well: input={"id":18}, and an act that stands in one that was put into letters (base64, also inside a token) */
    const letters1 = (v) => v.split('.').filter((p) => /^(eyJ|W3s)[\w+/=-]{8,}$/.test(p)).map((p) => Buffer.from(p.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')).find((t) => /"(action|act|op|cmd|do|intent|operation)"\s*:\s*"(?!(log|sign)-?in")/i.test(t));
    const opened1 = ([k, v]) => { const out = [], walk = (at, name) => { if (out.length > 200) return; if (at && typeof at === 'object') for (const [k1, v1] of Object.entries(at)) walk(v1, Array.isArray(at) ? name : k1); else out.push([name, String(at ?? '')]); }; const folded = isView(k) && k !== 'p' ? null : letters1(v); if (folded || (/^\s*[[{]/.test(v) && !isView(k))) try { walk(JSON.parse(folded ?? v), k); } catch { /* it is looked at as it is */ } return out; };
    const pairs = query.flatMap(([k, v]) => [[k.replace(/\[\d*\]$/, ''), v], ...opened1([k, v])]), isOff = (v) => /^(0|false|no|off|null|undefined|none|לא)$/i.test(v), isSaidYes = (v) => /^(1|true|yes|on|y|ok|כן)$/i.test(v);
    const picks = ([k, v]) => !!v && !WHO.test(k) && (IDS.test(k) || (/^(to|from)$/i.test(k) ? isWhich(v) : !isView(k) && isWhich(v) && !/^[01]$/.test(v)) || /^\s*[[{][^]*\d/.test(v));
    /* what a form would write, in the address */
    const typed = pairs.some(([k, v]) => v && /(^|[_\W])(title|name|text|notes?|comment|description|amount|price|sum|phone|e?mail|address|subject|body|message|content|value)$/i.test(k) && (!isWhich(v) || /(amount|price|sum)$/i.test(k)));
    const given = pairs.some(([k, v]) => v && !isView(k) && !TELLS.test(k) && !isOff(v)), byQuery1 = pairs.some(picks);

    /* THE ENDING OF A SCRIPT. What lies in a folder of files, or carries the print of what is in it, is a file. Elsewhere a server may answer an act as a script ("/calls/18/close.js"), so it is judged
       without its ending as soon as the address says which one is meant or takes all of them. There the usual names of scripts go, and a word that nobody knows holds only beside a number on the way */
    if (/\.(js|css|map)$/i.test(end1)) {
      const name1 = end1.replace(/(\.(min|js|css|map|chunk|bundle))+$/i, ''), at1 = parts.slice(0, -1).findLastIndex((p) => /^(_next|_nuxt|_app|static|assets|dist|build|js|css|chunks|vendors?|cdn|node_modules|packs|bundles?|scripts?|styles?|stylesheets|javascripts?|fonts|libs?|src|public|media|themes?|plugins|modules|components|resources|wp-(content|includes)|\.vite|@[\w-]+)$/i.test(p));
      const isFile = (at1 >= 0 && !(at1 < parts.length - 2 && /^\d{1,9}$/.test(parts[at1 + 1]))) || /[-._](?=[a-z\d]*\d)(?=[a-z\d]*[a-z])[a-z\d]{8,}$/i.test(name1), w = wordsIn(name1), isBeside = parts.slice(0, -1).some(isWhich);
      const isAsked = isBeside || query.some(([k, v]) => v && !/^(v|ver|version|_|t|ts|cb|hash|rev|build)$/i.test(k));
      if (isFile || !(isAsked || w.some((x) => /^(all|everything)$/.test(x))) || w.every((x) => /^(loader|embed|widget|script|main|bundle|init|config|tracker|sdk|client|player|app|index|styles?|theme|custom|snippet|popup|iframe|print)$/.test(x))) return say(true, 'read');
      const said = beneath(url.pathname.replace(/\.(js|css|map)$/i, ''));
      return said.go || isBeside || w.some((x) => isFirm(x) || DIRECT.has(x) || SOFT.has(x)) ? said : say(true, 'read');
    }

    /* the address as steps: names, and which one. Calls(18), id:18, /order_id/18 and desk.api.close_call are taken apart */
    const DATED = /^(blog|news|post|article|press|event|magazine|archive|calendar|agenda|diary|upload)$/, SECTION = /^(product|item|collection|category|article|blog|post|news|page|recipe|brand|p|c|movie|event|tag|help|faq|doc|guide|support|kb|wiki|legal|topic|story|press|magazine|shop|store)$/;
    /* cancel-and-refund-v2: long and with a number in it, and still a name */
    const isSaying = (p, isThere) => { const [first] = wordsIn(p); return !!isThere && /^\p{L}+([-_]\p{L}+)+[-_]?v?\d{1,4}$/iu.test(p) && (isFirm(first) || DIRECT.has(first) || SOFT.has(first)); };
    const stepsOf = (list, isOurs1 = () => false) => {
      const out = [];
      for (let i = 0; i < list.length; i += 1) {
        const p = list[i].replace(/;.*$/, '').replace(EXT, ''), next = (list[i + 1] ?? '').replace(EXT, ''), last1 = out.at(-1);
        /* order_id is the name of a number, and removeById is an act */
        const isKey = IDS.test(p) && !wordsIn(p).some((w) => w === 'by' || [FIRM, DIRECT, SOFT, SEES].some((l) => l.has(w)));
        const called1 = /^([^()]+)\(([^()]*)\)$/.exec(p), pair = /^([a-z_]+):(.+)$/i.exec(p);
        if (/^(19|20)\d\d$/.test(p) && last1?.t && DATED.test(one(last1.t.toLowerCase()))) out.push({ day: true });
        else if (/^\d\d?$/.test(p) && last1?.day) out.push({ day: true });
        /* an hour that somebody can take is named by its time */
        else if (/^\d{4}-\d\d-\d\d[T ]\d\d/.test(p)) out.push({ id: true });
        else if ((isOurs1(i) || isWhich(p)) && !isSaying(p, last1?.id || (isPaper && i === list.length - 1))) out.push({ id: true });
        else if (pair && isWhich(pair[2])) { if (!isView(pair[1])) out.push({ id: true, keyed: true }); }
        else if (next && ((isKey && isWhich(next)) || (p === 'key' && i > 1) || (/^(page|p|limit|offset)$/i.test(p) && isNumber(next)))) { if (isKey) out.push({ id: true, keyed: true }); i += 1; }
        else {
          const names2 = (called1 ? called1[1] : p).split(/[.:]/).filter(Boolean);
          /* /calls/18:close */
          if (names2.length > 1 && isWhich(names2[0]) && !called1) { out.push({ id: true }); names2.shift(); }
          if (names2.length) out.push({ t: names2.at(-1), space: names2.slice(0, -1), fn: !!called1, no: /(^\d+[-_])|([-_]\d+$)/.test(p), file: i === list.length - 1 && isPaper });
          if (called1 && /\d/.test(called1[2])) out.push({ id: true });
        }
      }
      return out;
    };
    const steps = stepsOf(isPicture ? parts.slice(0, -1) : parts, (i) => isNo(i)), which = byQuery1 || steps.some((s) => s.id);

    /* what somebody works on, one by one: "answer call"; and what is looked at: "vend order" may be an act, "vend report" is none */
    const JOB = /^(call|ticket|case|order|task|job|appointment|booking|room|table|seat|slot|visit|service|treatment|meeting|receipt|invoice|refund|card|certificate|credit|voucher|license|permit|gift|coupon|reward|shift|loan|payment|quote|document|customer|lead|deal|user|member|product|item|vehicle|car|subscription|account|request|claim|reservation|shipment|delivery)$/;
    const LOOKS = /^(report|board|dashboard|log|list|detail|info|information|history|page|summary|overview|status|view|calendar|schedule|timetable|chart|graph|map|sheet|profile|form|file|data|stat|statistics|index|menu|tree|grid|gallery|label|type|category|template|setting|result|timeline|journal|register|registry|catalog|catalogue|plan|statement|budget|price|name|number|code)$/;
    const queue = /^(queue|ticket|line|turn|job|task|number)$/, nextOne = (w, before1) => /^(pop|dequeue|acquire|(take|claim|get|fetch|pull|call|serve) next( \S+)?)$/.test(w.join(' ')) || /^(take (number|ticket|turn)|קחי? (מספר|תור))$/.test(w.join(' '))
      || ((w.join(' ') === 'next' || /^(draw|pull|claim|issue) (number|ticket|turn)$/.test(w.join(' '))) && queue.test(one(wordsIn(before1?.t ?? '').at(-1) ?? '')));
    /* A page that was printed says so by itself, and it is written down: print-count, print/done, after-print. The history of its prints, and how many copies, are read */
    const isPrinted = (w, at) => { const way = steps.slice(0, at).filter((x) => x.t).at(-1); return /(^| )(print(ed)? (count(er)?|log|done|finish(ed)?|completed?|success|ok|event|mark|hit|ping|callback|track(ing|er)?)|(count|track|after|on|did|log) print(ed)?)$/.test([...(way ? wordsIn(way.t) : []), ...w].join(' ')); };
    /* does a name act? `stands`: it is where an act stands. `closed1`: and there only what is known to be looked at goes */
    const acts1 = (w, stands, closed1, mild, isThere) => {
      const [first] = w, end2 = w.at(-1);
      if (SEES.has(first) && !(first === 'next' && w.length > 1)) return (w.some((x) => /^(and|or|then)$/.test(x)) && w.some((x) => isFirm(x) || DIRECT.has(x) || SOFT.has(x))) || (first === 'get' && /^(lock|paid|out|off|done)$/.test(w[1] ?? '')) || (w.length === 2 && (stands || closed1) && isFirm(end2));
      if (w.some((x) => isFirm(x))) return !(!closed1 && w.length > 1 && /^(refund|reset|update|upgrade|capture|renew)$/.test(first) && ABOUT.test(one(end2)));
      if (w.length === 1 && (DIRECT.has(first) || (stands && SOFT.has(first)))) return true;
      /* known by both of their words */
      if (/^(report card|(purchase|transfer|return) orders|(leave|change|return|transfer) requests|release notes)$/.test(w.join(' '))) return false;
      if (w.length > 1 && (DIRECT.has(first) || SOFT.has(first)) && (closed1 || w.length > 3 || !((!stands && isMany(end2)) || ABOUT.test(one(end2))))) return true;
      if (w.length > 1 && stands && (DIRECT.has(end2) || SOFT.has(end2))) return true;
      /* check in, write off, take over */
      if (stands && w.length === 2 && /^(in|out|up|down|off|over|on|back|away)$/.test(end2)) return true;
      if (w.length === 2 && /^(issue|book|claim|open|request|answer|exchange)$/.test(first) && JOB.test(end2)) return true;
      if (!closed1) return stands && w.length === 2 && (isThing(first) || isMany(first)) && !isThing(end2) && !isMany(end2) && !SEES.has(end2) && !HOW.has(end2);
      if (mild && ((HOW.has(end2) && !(w.length > 1 && WITH.test(end2))) || (isThere && w.length === 1 && DOUBTS.has(first)))) return false;
      return (DOUBTS.has(first) && (w.length === 1 || !(isMany(end2) || ABOUT.test(end2) || /^(line|item|summary|status|invoice|detail)$/.test(end2)))) || WITH.test(end2) || /^(next|no|not|check|clock|punch|sign|log)$/.test(w.length > 1 ? first : '') || !isKnown(end2);
    };
    /* an act that needs no number: it is the whole name, or it takes everything */
    const sweeps1 = (w, only1) => {
      const [first] = w, end2 = w.at(-1), acts2 = FIRM.has(first) || DIRECT.has(first) || SOFT.has(first) || first === 'sign';
      if (w.some((x) => /^(cron|webhook|ipn|postback)$/.test(x)) && w.length < 3) return true;
      if (w.length === 1) return FIRM.has(first) ? !/^(create|make|submit|verify|confirm|reset|activate|upgrade|redeem|install|authori[sz]e)$/.test(first) || (!only1 && /^(submit|activate|install)$/.test(first)) : /^(sync|undo|redo|pause|resume|skip|hold|lock|perform|empty)$/.test(first) || (!only1 && /^(start|stop|run|clear|finish)$/.test(first));
      if (!acts2) return false;
      if (w.some((x) => /^(all|everything)$/.test(x)) || /^(cache|now|next|day|queue|payroll|index|backup)$/.test(end2)) return true;
      return FIRM.has(first) && w.length < 4 && !/^(create|make|submit|verify|confirm)$/.test(first) && !ABOUT.test(one(end2)) && end2 !== 'password';
    };
    /* the name of an article or of a thing for sale begins with the same words */
    const isTitle = (list, i, w) => {
      let j = i - 1;
      while (j >= 0 && !list[j].t) j -= 1;
      if (w.length < 2 || j < 0 || !SECTION.test(one(list[j].t.toLowerCase()))) return false;
      /* what stands in the back office is no title, and neither is what takes all of them, or all that has a price */
      if (isUnder('admin|api|manage|management|backoffice|dashboard|rest')) return false;
      const isShop = /^(product|item|category|post)$/.test(one(list[j].t.toLowerCase()));
      if (/^(shop|store)$/i.test(list[j].t) && w.length < 3 && !list[i].no) return false;
      if (!list.slice(j + 1, i).some((s) => s.id)) return !(sweeps1(w, false) && (/^(all|now|cache|everything)$/.test(w.at(-1)) || (isShop && w.length === 2 && isMany(w.at(-1)))));
      const [first, second] = w, acts2 = isFirm(first) || DIRECT.has(first) || SOFT.has(first);
      return acts2 ? w.length > 2 && !WITH.test(second) && !has(`${ERASE}|${SEND}|${PAY}|cancel`, ` ${first} `) : !w.some((x) => isFirm(x));
    };
    /* THE NAME OF A FILE says what it is ("cancel form", "close-up", "release notes"), and only now and then what is done while it is given. So a word that acts is not enough, and beside it has to
       stand what the act is on: the one that the number is of (close-order), what becomes of it (mark-sent), where it goes (send-to-customer), what is done besides (cancel-and-refund), the day of
       work that ends (close-day), or a piece of work after a word that only orders and says of no paper what kind it is (issue-receipt) */
    const ORDERS = set('send|resend|submit|issue|sign|approve|accept|decline|confirm|finalize|finalise|close|reopen|cancel|create|generate|make|delete|remove|assign|reassign|activate|deactivate|terminate|publish|renew|deliver|charge|buy'), acts2 = (x) => isFirm(x) || ORDERS.has(x) || /^(mark|end|pay|ship|lock|release)$/.test(x);
    const PAPER = /^(form|policy|agreement|request|report|list|sheet|slip|letter|note|notice|log|guide|manual|instruction|term|rule|template|summary|history|checklist|confirmation|certificate|statement|receipt|plan|code|date|number|type|status|page)$/, WORK1 = (x) => JOB.test(x) || /^(label|waybill|parcel|package|contract|agreement|lease|offer|day)$/.test(x);
    const DONE = /^(sent|paid|done|read|seen|final)$|^.{3,}(?<!e)ed$/, TITLE = /^((purchase order|leave|clear to|close to|start to|end to end|add to calendar)( |$)|(ship|bill|sold|deliver|remit) to( (address|party|name|location|label|code|site|contact))?$|(buy|rent|lease) to (let|rent|own|hold|sell)$|mark to (market|model)$|(return|release|back) to (work|play|school|service|duty)$)/;
    /* where people put papers under names of their own, and where articles stand */
    const TITLED = /^(file|attachment|upload|media|library|download|asset|article|blog|post|news|page|help|faq|guide|support|kb|wiki|legal|topic|story|press|magazine)$/, ISSUES = /^(magazine|journal|newspaper|newsletter|publication|periodical|comic|bulletin|gazette|volume|series|project|repo|repository|board)$/;
    /* in Hebrew the act stands first and the paper as well: "סגור" orders, "סגירת" names, and a few are both */
    const HENAME = /^(מחיקה|מחיקת|הסרה|הסרת|ביטול|שליחה|שליחת|הפקה|הפקת|סימון|סגירה|סגירת)$/, HEBOTH = /^(השבת|מזג|נעל|אפס|אשר|חייב|זכה|שנה|פתח|העבר|הפעל|צור|קבל)$/, isHe = (x) => /^(הנפק|להנפיק|הזמן|להזמין|לחתום|להחזיר)$/.test(x) || (/^[א-ת]/.test(x) && (FIRM.has(x) || SOFT.has(x)) && !HENAME.test(x));
    const actsAsFile = (w, before, isNo1) => {
      const [first, second = ''] = w, end2 = w.at(-1), said = w.join(' '), names1 = before.filter((x) => x.t).map((x) => wordsIn(x.t).map(one)).filter((x) => x.length);
      const its = new Set([...names1.flatMap((x) => [x.join(' '), x.at(-1)]), ...pairs.filter(picks).map(([k]) => one(wordsIn(k).filter((x) => !/^ids?$/.test(x)).at(-1) ?? ''))]), owner = names1.at(-1)?.at(-1) ?? '', isOwn1 = (x) => its.has(x.map(one).join(' '));
      if (w.length === 1) return isFirm(first) || (isHe(first) && !HEBOTH.test(first)) || (!its.has(first) && (/^(lock|hold|undo|redo|sign|charge|buy)$/.test(first) || (first === 'issue' && !isNo1 && !ISSUES.test(owner))));
      if ((SEES.has(first) || isHe(first)) && w.some((x) => x[0] === 'ו' && isHe(x.slice(1)))) return true;
      if (isHe(first)) return !HEBOTH.test(first) || THINGS.has(second);
      if (TITLE.test(said)) return false;
      const besides = w.findIndex((x) => /^(and|then)$/.test(x)), isAct1 = acts2(first) || DIRECT.has(first);
      if (besides > 0 && (isAct1 || SEES.has(first) || SOFT.has(first) || !isKnown(first)) && (acts2(w[besides + 1]) || DIRECT.has(w[besides + 1])) && !PAPER.test(one(end2))) return true;
      if (first === 'mark' ? second === 'as' || w.slice(1).some((x) => DONE.test(x)) : /^(set|flag)$/.test(first) && w.length === 2 && DONE.test(second)) return true;
      if (/^(day|shift|register|till|drawer|payroll|month|year|period|cash|batch|queue)$/.test(end2) && w.length === 2 && /^(close|reopen|start|end|finish|run|lock|post|process|approve)$/.test(first)) return true;
      /* order-close, print-close */
      if (w.length === 2 && (its.has(one(first)) || SEES.has(first)) && isFirm(end2) && ORDERS.has(end2)) return true;
      if (second === 'to' && (isAct1 || /^(move|transfer|copy|push|mail|email)$/.test(first))) return true;
      const whom = one(w[w.indexOf('to') + 1] ?? '');
      if (w.includes('to') && (isPerson(whom) || /^(courier|accountant|bank|authority|insurer|lawyer)$/.test(whom)) && !isKnown(first) && !/^(how|welcome|thank|thanks)$/.test(first)) return true;
      if (w.length === 2 && /^(now|it|this|all|everything)$/.test(second)) return acts2(first);
      if ((isAct1 || /^(start|stop|use|take|email|sms|whatsapp|apply|invite|book|post)$/.test(first)) && isOwn1(w.slice(1).filter((x, i) => i || !/^(my|this|the|that|whole|current)$/.test(x)))) return !(/^(form|letter|note|notice|request|report|list|sheet|slip|statement|confirmation)$/.test(one(end2)) && /^(cancel|release|refund|return|import|complete|dispatch|discharge|update|reply|recall|post|book|take)$/.test(first));
      if (!isAct1) return false;
      if (TITLED.test(owner) || /^(up|off|in|out|on|by|over|away|down|back)$/.test(second)) return false;
      if (/^(re)?send$/.test(first) || (ORDERS.has(first) && (WORK1(second) || WORK1(end2)) && (first === 'issue' || !PAPER.test(one(end2))))) return true;
      return w.length === 2 && isFirm(first) && THINGS.has(end2) && !PAPER.test(end2) && !/^(refund|reset|update|upgrade|capture|dispatch|discharge|admit|recall|split|reverse|replace|convert|collect|boost|seed|sell|borrow|lend|withdraw|debit|fix|recycle|compact|vacuum|exclude|void|commit|make|save|delete|create|cancel)$/.test(first);
    };
    const isTop = /^(admin|api|app|v\d+|page|pages|index|home|main|dashboard|settings|reports?|shop|store|data|web|menu|search|default|form|forms|file|files)$/i;
    /* the first name on the way that acts, by its words */
    const actOn = (list, byOther, isRoute) => {
      const some1 = byOther || list.some((s) => s.id);
      for (const [i, s] of list.entries()) {
        if (!s.t) continue;
        const w = wordsIn(s.t), before1 = list[i - 1], after1 = list[i + 1], isLast = !list.slice(i + 1).some((x) => x.t), owner = s.space.at(-1) ?? before1?.t;
        if (!w.length || (!s.space.length && isTitle(list, i, w))) continue;
        if (nextOne(w, before1)) return w;
        if (s.space.length && some1 && wordsIn(s.space.join(' ')).some((x) => isFirm(x))) return wordsIn(s.space.join(' '));
        if (/^(run|generate|execute|build)$/.test(w.join(' ')) && /^(report|query|search)$/.test(one((owner ?? '').toLowerCase()))) continue;
        /* /projects/our-house/archive: a name stands in place of the number */
        const over1 = list[i - 2]?.t && before1?.t && !s.space.length ? wordsIn(list[i - 2].t).at(-1) ?? '' : '', name1 = over1 ? wordsIn(before1.t) : [], isNamed1 = isMany(over1) && !isTop.test(over1) && !SECTION.test(one(over1)) && name1.length > 0 && !isMany(name1.at(-1)) && !isThing(name1.at(-1)) && !SEES.has(name1[0]) && !HOW.has(name1.at(-1)) && !DIRECT.has(name1[0]) && !SOFT.has(name1[0]) && !DOUBTS.has(name1[0]);
        if (isNamed1 && isLast && acts1(w, true, true, true)) return w;
        /* coming in through another product */
        if (/^authori[sz]e$/.test(w.join(' ')) && (!some1 || isUnder('oauth2?|auth|connect|sso|openid|login'))) continue;
        /* /calls/archive-18 */
        if (s.no && w.length < 3 && acts1(w, true, false)) return w;
        if (!some1) { if (sweeps1(w, list.length === 1) || (w.includes('and') && SEES.has(w[0]) && acts1(w, false, false)) || (isLast && given && !/^(create|logout|signout|logoff)$/.test(w.join(' ')) && acts1(w, true, false)) || (isLast && typed && /^(create|edit)$/.test(w[0]))) return w; continue; }
        if (s.file) { if (actsAsFile(w, list.slice(0, i), s.no)) return w; continue; }
        if (list === steps && isPrinted(w, i)) return w;
        /* /calls/18/status is read, and /calls/18/status/closed sets it */
        if (/^(status|state|stage|phase)$/.test(w.at(-1)) && ((before1?.id && after1 && (after1.id || !SEES.has(after1.t) && !isThing(after1.t))) || (isLast && query.some(([k, v]) => v && /^(status|state|stage|phase|to|value|new|s)$/i.test(k))))) return ['set', ...w];
        if (isLast && before1?.id && query.some(([k, v]) => v && (/^(value|val|set|new_?\w*)$/i.test(k) || (k === 'to' && !query.some(([k1]) => k1 === 'from'))))) return ['set', ...w];
        const word = w.join(' '), isAfter = !!before1?.id;
        /* the page of a form: it writes nothing as long as the address does not say what */
        if (isLast && !isAfter && !after1 && /^(create|add|new)$/.test(word) && (word === 'new' || (!typed && (word === 'create' || !byOther)))) continue;
        if (isLast && !typed && ((isRoute && word === 'update') || (word === 'change' && isAfter && i > 3))) continue;
        if (typed && isLast && w[0] === 'edit') return w;
        if (isAfter && ((word === 'pay' && /^(invoice|bill|payment|checkout|order)$/.test(one(list[i - 2]?.t?.toLowerCase() ?? ''))) || (word === 'apply' && /^(job|position|career|vacancy)$/.test(one(list[i - 2]?.t?.toLowerCase() ?? ''))) || (word === 'reply' && /^(inbox|mailbox)$/.test(list[i - 2]?.t?.toLowerCase() ?? '')))) continue;
        const underList = after1?.id && owner && !s.fn && !(before1?.id && !s.space.length) && !SECTION.test(one(owner.toLowerCase())) && !/^(settings|reports|sales|news|analytics)$/i.test(owner) && (isMany(wordsIn(owner).at(-1) ?? '') || (/^[A-Z]/.test(owner) && /^[A-Z]/.test(s.t)));
        /* /orders/frobnicate?id=18: the number stands in the question */
        const lastOf = (x) => wordsIn(x ?? '').at(-1) ?? 'api', isSolid = owner && !isTop.test(lastOf(owner)) && (isMany(lastOf(owner)) || isThing(lastOf(owner)) || isNoun(lastOf(owner)));
        const asked1 = isSolid && ((isLast && !after1) || (after1?.id && isLast && !s.fn && !SECTION.test(one(owner.toLowerCase()))));
        const strict1 = !s.fn && (isAfter || !!after1?.keyed || !!underList || (isLast && isRoute && list.length > 1 && byOther));
        if (word === 'dispatch' && after1?.t && !JOB.test(one(wordsIn(after1.t).at(-1) ?? ''))) continue;
        /* /do/get_call, /archive/calls/18: the way there */
        if (!isLast && !after1?.id && !isAfter && /^(do|process|handle|archive|trash|spam|import|purchase|drop|hide)$/.test(word)) continue;
        /* /start/18, /check_out/18: an act and never a thing */
        const isPure = after1?.id && (/^(start|stop|end|move|mark|take|pay|invite|switch|change|push|put|apply|use|launch|transition|סגור|פתח|קבל|קח|שנה)$/.test(word) || (w.length === 2 && /^(in|out|up|down|off|over|on|back|away)$/.test(w[1])));
        const closed1 = strict1 || asked1;
        if (acts1(w, closed1 || isPure || (isLast && !after1) || (s.fn && w.length > 1 && w.at(-1) !== 'set'), closed1, !strict1, !!after1?.id)) return w;
        /* /vend/18, /vend.php?id=18, VendCall(18): nobody can tell the act from the thing, and whoever leads the check opens it by its address. In /vend/18/parts it is a thing */
        const end2 = w.at(-1), isNew = (x) => !isKnown(x) && !HOW.has(x) && !isTop.test(x) && !SECTION.test(x) && !SOFT.has(x) && !DOUBTS.has(x) && x !== 'set';
        if (isLast && (after1?.id || byOther) && !SEES.has(w[0]) && !(owner && SECTION.test(one(owner.toLowerCase()))) && (isNew(end2) || (w.length > 1 && (s.fn || !LOOKS.test(end2)) && !isMany(end2) && isNew(w[0])))) return w;
      }
      return null;
    };

    /* what a field of the address does by its name: ?close=18, ?set_status=closed, ?save=1, ?closed=1 of that one */
    const nouns1 = steps.flatMap((s) => (s.t ? [one(wordsIn(s.t).at(-1) ?? '')] : [])), itsOwn = steps.at(-1)?.id || pairs.some(([k, v]) => v && (/^_?(id|ids|pk|cid|uid|no|num)$/i.test(k) || (picks([k, v]) && nouns1.includes(one(k.toLowerCase()))) || (IDS.test(k) && nouns1.includes(one(wordsIn(k).filter((x) => !/^ids?$/.test(x)).at(-1) ?? '')))));
    const LOUD = /^(hold|lock|ban|kick|pay|run|sync|undo|redo|pause|resume|skip|trash|spam|archive|toggle|mail|email|sms|whatsapp|finish|complete|clear|drop|empty|add|invite|pin|flag|follow|like|join|leave|mute|charge|ship|block|stop|move|reply|forward|buy|import|logout)$/, isFiled = /^(expanded|collapsed|embedded|detailed|selected|related|nested)$/;
    const byName = ([k, v]) => {
      const w = wordsIn(k), [first] = w, word = w.join(' ');
      if (!w.length || isView(k) || /(^|[-_ ])(cart|basket)$/i.test(k) || /^(lang|language|locale|currency|country|theme|view|page|size|method|type|by|only|mode|url|label|address)$/.test(w.at(-1))) return null;
      if (/^(submit|button|btn|commit|go)$/.test(word)) return (which || wordsIn(v).some((x) => FIRM.has(x) && !/^(submit|update|create|save|reset)$/.test(x))) && !SEES.has(wordsIn(v)[0]) && !/^(go|filter|סנן)$/i.test(v) ? [...w, ...wordsIn(v)] : null;
      /* a page says so of what was just saved */
      if (/^(created|saved|updated|added|edited|changed|submitted|registered|success|error|ok)$/.test(word)) return null;
      /* "mark" and "issue" order, and a list that is given may be marked whole: they need no number. A mark out of a hundred, and the issue of a magazine or of a project, are things */
      const m1 = /^(auto|then|and|also|should|please)$/.test(first) ? w.slice(1) : w, last1 = w.at(-1), isState = (x) => DONE.test(x) || x === 'all';
      if (m1[0] === 'mark' && !isOff(v) && (m1.length === 1 ? isSaidYes(v) || wordsIn(v).some(isState) : last1 === 'as' || m1.slice(1).some(isState) ? !!v
        : isSaidYes(v) && !/^(min|max|scheme|scale|range|from|to|group|colou?r|style|width|position|total|avg|average|weight|unit|limit|sheet)$/.test(last1))) return w;
      if (/^(set|flag)$/.test(first) && w.length === 2 && DONE.test(last1) && isSaidYes(v)) return w;
      if (m1[0] === 'issue' && isSaidYes(v) && (m1.length > 1 ? /^(all|now|it|this)$/.test(last1) || JOB.test(last1)
        : !/^1$/.test(v) || !(nouns1.some((x) => ISSUES.test(x) || /^(issue|comment|article|news?|post|blog|story|bug|sprint|milestone|edition|archive)$/.test(x)) || query.some(([x]) => /^(vol|volume|journal|magazine|year)$/i.test(x))))) return w;
      if (which && word === 'purchase' && isSaidYes(v)) return w;
      /* the paper of that one, and what became of it */
      if (steps.at(-2)?.id && /^(pdf|print|download|label|הורדה|הדפסה)$/i.test(steps.at(-1)?.t ?? '') && (/^(sent|printed|issued|e?mailed|exported)$/.test(word) || (word === 'done' && /^print$/i.test(steps.at(-1).t))) && isSaidYes(v)) return w;
      if (itsOwn && isSaidYes(v) && w.length < 3 && (/(ed|paid|done|sent|read)$/.test(word) || /^(active|visible|hidden|public|default|primary)$/.test(word)) && !isFiled.test(word)) return w;
      if (!v && itsOwn && new RegExp(`[?&]${k.replace(/[^\p{L}\d]/gu, '.')}(&|$)`, 'u').test(plain(url.search)) && acts1(w, true, true, true)) return w;
      if (itsOwn && /^(true|yes|on|כן)$/i.test(v) && !isFiled.test(word) && !(SEES.has(first) || HOW.has(w.at(-1)) || isThing(w.at(-1)) || isMany(w.at(-1)) || /^(ajax|iframe|highlight|autoplay|refresh|nocache|fullscreen|download|nav|header|footer|sidebar)$/.test(word))) return w;
      /* ?finishattempt=1, and ?watch=topic that says on what */
      if (which && v === '1' && w.length === 1 && !isThing(word) && [...FIRM, ...DIRECT].some((x) => x.length > 3 && word.startsWith(x) && word.length > x.length + 2 && !/^(ing|able|ment)/.test(word.slice(x.length)))) return w;
      if (itsOwn && w.length === 2 && isSaidYes(v) && DIRECT.has(first) && first !== 'hide') return w;
      if (which && (LOUD.test(word) || /^(watch|subscribe|bookmark|star|vote|rate)$/.test(word)) && THINGS.has(v.toLowerCase())) return w;
      if (isOff(v) && !(v === '0' && has(`${ERASE}|cancel`, ` ${first} `))) return itsOwn && /^(active|visible|public)$/.test(word) ? w : null;
      if (/^(wc|wp) (api|cron)$/.test(word) || w.includes('cron')) return w;
      if (w.some((x) => isFirm(x))) return which || !/^(reset|create|make|verify|update)$/.test(word) ? w : null;
      /* on the page of another one it says which line to show */
      if (word === 'mark' && isWhich(v) && !steps.some((s) => s.id)) return w;
      if (w.length === 1) return LOUD.test(word) && (isWhich(v) && !isSaidYes(v) ? !/^(e?mail|sms|whatsapp)$/.test(word) : (isSaidYes(v) || !v) && (which || /^(run|sync|undo|import)$/.test(word))) ? w : null;
      return which && /^(set|change|mark|move|toggle|take|switch|swap|add|pay|put|hold|lock|skip|clear|drop|charge|ship|transfer)$/.test(first) && k !== 'pay_for_order' ? w : null;
    };
    /* and by what it says: ?action=delete, ?r=call/delete, ?q=closeCall. What names the act itself has to be known, once it is said which one */
    const NAMES = /^(_?action\d?|act|do|op|oper|operation|cmd|command|task|intent|_?method|handler|func|function|fn|f|a|exec|proc|mode|todo|opt|ac|req|wc-ajax|entryPoint|פעולה|peula|pe)$/i, FREE = /^(s|title|\w*name|text|notes?|comment|description|subject|message|body|content|reason|source|channel|model|doctype|\w+_type|url|path_info|variables|extensions|operationName|input|params)$/i;
    const byValue = ([k, v]) => {
      /* ?action=21 of that one: an act that is told by its number */
      if (/^(_?action\d?|act|op|oper|operation|cmd|command)$/i.test(k) && /^\d+$/.test(v) && v !== '0' && itsOwn) return ['do', 'number'];
      if (!v || isView(k) && !/^(page|p)$/i.test(k) || FREE.test(k) || WHO.test(k) || isWhich(v) || /^(get|post|put|patch|head|-1)$/i.test(v) || v.length > 80) return null;
      const says1 = NAMES.test(k), w = wordsIn(v);
      if (which && /^event$/i.test(k) && /^(after ?)?print(ed)?$/.test(w.join(' '))) return w;
      if (!w.length || w.length > 6 || /(^|[-_ ])(cart|basket)$/i.test(v) || (k === 'q' && /\s/.test(v))) return null;
      if (/^[^\s]+[/.][^\s]+$/.test(v) && /^(r|route|q|page|p|path|view|section|c|m|mod|module|controller|call|do|task|action|method|handler|cmd|f|fn|func)$/i.test(k)) return actOn(stepsOf(v.split('/').filter(Boolean)), byQuery1, true);
      if (says1) return which ? (acts1(w, true, true, /^(mode|opt)$/i.test(k)) ? w : null) : w.some((x) => isFirm(x)) || (w.length === 1 ? DIRECT.has(w[0]) && w[0] !== 'add' : DIRECT.has(w[0]) || SOFT.has(w[0])) ? w : null;
      if (!which || (/^(type|kind|category|tag|label|group)$/i.test(k) && !itsOwn)) return null;
      return w.some((x) => isFirm(x)) || LOUD.test(w.join(' ')) || (w.length > 1 && (DIRECT.has(w[0]) || SOFT.has(w[0])) && !isMany(w.at(-1))) ? w : null;
    };

    /* WHAT NO SINGLE WORD SAYS, but two that stand together: a name and the one before it, or a thing and what is asked of it. The ways of the address: its own, and one that stands in the question */
    const ways = [steps, ...query.filter(([k, v]) => v && v.length < 80 && /^(r|route|q|page|main_page|p|path|view|section|screen|c|m|mod|module|controller|do|act|action|task|cmd|op)$/i.test(k)).map(([, v]) => stepsOf(v.split('/').filter(Boolean)))].map((list) => list.map((s) => (s.t ? s.t.replace(/([a-z\d])([A-Z])/g, '$1 $2').toLowerCase().split(/[^\p{L}\d]+/u).filter(Boolean).join(' ') : '#')));
    const wordsAt = new Set([...steps.flatMap((s) => (s.t ? wordsIn(s.t) : [])), ...ways.flat().flatMap((n) => n.split(' '))]), at1 = (list) => new RegExp(`^(${list})$`), isAt = (list) => [...wordsAt].some((w) => at1(list).test(w)), asksWith = (names1) => pairs.some(([k, v]) => v && at1(names1).test(wordsIn(k).join(' ') || k.toLowerCase())), asksFor = (names1, values) => pairs.some(([k, v]) => at1(names1).test(wordsIn(k).join(' ') || k.toLowerCase()) && (values ? at1(values).test(v.toLowerCase()) : isSaidYes(v)));
    /* the last name of a way with the one before it, where no article and no help stands before them */
    const isTold = (list) => list.slice(0, -1).some((n) => /^(blog|news|post|article|help|faq|doc|guide|support|kb|wiki|legal|topic|story|press|magazine|product|item|collection|category|brand|recipe|tag|author|עזרה|בלוג|מאמר|מאמרים|מדריך|מדריכים|חדשות)s?$/.test(n)), lastTwo = (test) => ways.some((list) => list.length > 0 && !isTold(list) && test(list.at(-1), list.at(-2) ?? ''));
    /* places the order, in the shops that do it by a plain visit */
    const buys = lastTwo((n, before1) => /^(checkout ?process|process checkout|do checkout|checkout (submit|execute|place order)|place (the |my |your )?order)$/.test(n) || (/^(checkout|onepage|one ?(step|page) ?checkout)$/.test(before1) && /^(process|submit|execute|place|(save|process) order)$/.test(n)))
      || ways[0].some((n, i) => /^modules?$/.test(n) && (n === 'module' || ways[0][i + 1] !== '#') && ways[0][i + 2] === 'validation') || (query.some(([k]) => k === 'module') && asksFor('controller', 'validation'));
    /* the one original of an invoice is spent */
    const isOriginal = which && isAt('invoices?|receipts?|bills?|print|pdf|docs?|documents?|חשבונית|חשבוניות|קבלה|קבלות|מסמך|מסמכים|הדפסה') && !isAt('photos?|images?|pictures?|pics?|media|videos?|gallery|תמונה|תמונות')
      && (asksFor('(is |as )?(original|makor|מקור)') || asksFor('type|copy|version|mode|kind|print|doc type|סוג|עותק', 'original|makor|מקור'));
    /* an export that marks what it took, and one that takes what waits */
    const isTaking = (isAt('export|payroll|masav|extract|edi|ייצוא|יצוא|מסב') && asksFor('(is |as |and |set )?(final|finali[sz]e|flag|mark|commit|lock|close|סופי|סמן|נעל)')) || lastTwo((n, before1) => n === 'pull' && !!before1);
    /* the report by which a till closes its day. Of a day, or by its number, it is one that is over */
    const isZ = !byQuery1 && !query.some(([k, v]) => /\d/.test(v) && /date|day|month|year|from|to$|since|until|start|end|^page$|תאריך|יום|חודש/i.test(k)) && (lastTwo((n, before1) => /^(z ?(report|out|tape|reading)|דוח ?z)$/.test(n) || (n === 'z' && /^(pos|reports?|till|registers?|cash|cashier|drawer|kupa|דוחות|דוח|קופה)$/.test(before1)))
      || (ways[0].at(-1) === 'report' && asksFor('type|kind|name|report', 'z')));
    /* rings at somebody: a name that says so, or "call" of one, with a phone in the address */
    const isPhone = (v) => /^[+*]?[\d ().-]{8,18}$/.test(v) && /^\d{8,15}$/.test(digits(v)), atPhone = parts.some(isPhone) || query.some(([k, v]) => !/^(_|t|ts)$/.test(k) && (isPhone(v) || (/^(phone|tel|mobile|ext|extension|callee|msisdn|טלפון|נייד|שלוחה)$/i.test(k) && /\d{3}/.test(v))));
    const rings = ways.some((list) => { const n = list.filter((x) => x !== '#').at(-1) ?? ''; return !isTold(list) && (/^(click ?(2|to) ?call|c2c|(auto|power)? ?dial(er| out)?|originate|(make|start|place) ?(a )?(phone )?call|call (now|out)|חייג|חיוג|התקשר|התקשרי|להתקשר)$/.test(n) ? atPhone || /^(click ?(2|to) ?call|c2c)$/.test(n) : /^(call|ring|phone ?call)$/.test(n) && atPhone); })
      || (atPhone && asksFor('a|act|action|do|op|cmd|command|method|task|פעולה', 'call|dial|ring|click2call|click-to-call|originate|חייג|התקשר'));
    /* opens a gate, a door or a drawer: one, and not the list of those that are open */
    const DOOR = '(gate|door|barrier|drawer|lock|shutter|turnstile|relay|שער|דלת|מגירה|מחסום|תריס|מנעול)', OPENS = '(open|up|unlock|release|raise|lift|trigger|pulse|buzz|פתח|פתחי|פתיחה|פתיחת|לפתוח)', isDoor = (n) => new RegExp(`^([^ ]+ )?${DOOR}$`).test(n);
    const opensDoor = lastTwo((n, before1) => new RegExp(`^${OPENS} (the )?([^ ]+ )?${DOOR}$|^([^ ]+ )?${DOOR} ${OPENS}$`).test(n) || (at1(OPENS).test(n) && isDoor(before1)))
      || (lastTwo(isDoor) && (asksFor(OPENS) || query.some(([k, v]) => !v && at1(OPENS).test(k)) || asksFor('a|act|action|do|op|cmd|command|turn|set|פעולה', `${OPENS}|on|off|toggle`)))
      || pairs.some(([k, v]) => /^(cmnd|cmd|command)$/i.test(k) && /^(backlog )?(power|relay|light|lamp|switch|pump|valve|output|gate|door|barrier|siren|alarm|heater|fan)\d* (on|off|toggle|open|up|down|[0-2])\b/i.test(v));
    /* WHAT BECOMES OF THAT ONE, said in the question: a script, the number of one record, and a field of it with a value. The same beside a page, an order or a view is a filter, and so is a field that
       the thing in the name has not itself: the calls of a customer are open, and the customer is not. A clean address of a list ("/calls?id=18&status=closed") filters */
    const script = /\.(php\d?|phtml|aspx?|ashx|jspx?|jspa|do|action|cgi|pl|py|cfm|cfc|jsf|xhtml|mvc|dll|exe)$/i.test(end1), subject = ways.map((list) => list.filter((n) => !/^(#|index|main|default|ajax|edit|update|page|admin|api|app)$/.test(n)).at(-1)).filter(Boolean).at(-1) ?? '', thing1 = one(subject.split(' ').at(-1)), fieldOf = (k) => wordsIn(k).filter((x) => !/^(ids?|new|set|to|קוד|מזהה)$/.test(x)).join(' ');
    const namesIt = ([k, v]) => !!v && (/^_?(id|ids|pk|cid|uid|no|num|מזהה|מספר|מס|קוד)$/i.test(k) || (isWhich(v) && !!thing1 && (fieldOf(k) === thing1 || k.toLowerCase() === `${thing1[0]}id` || (/^(stock|inventory|מלאי)$/.test(thing1) && /^(item|product|sku|part|פריט|מוצר)$/i.test(fieldOf(k))))));
    const isFiltered = query.some(([k, v]) => v && (/^(tab|view|limit|offset|per_?page|sort\w*|order|order_?(by|dir)|from|to|since|until|q|search|query|filters?|month|year|week|לשונית|תצוגה|מיון|חיפוש|סינון|עמוד|חודש|שנה)$/i.test(k) || (/^dir$/i.test(k) && /^(asc|desc)$/i.test(v)) || (/^(page|p|pg)$/i.test(k) && /^\d+$/.test(v))));
    /* people and places that have much under them, what only shows, and what is sold by its price or stands on its days */
    const HOLDS = /^(customer|client|patient|supplier|vendor|worker|employee|doctor|therapist|teacher|student|pupil|branch|store|shop|project|department|team|warehouse|company|user|member|contact|driver|courier|agent|technician|class|group|room|account|vehicle|car|calendar|diary|schedule|agenda|slot|availability|hour|time|report|list|board|dashboard|log|history|archive|search|export|print|pdf|statement|profile|detail|info|summary|stat|statistic|movement|attendance|timesheet|לקוח|לקוחות|מטופל|מטופלים|ספק|ספקים|עובד|עובדים|סניף|סניפים|פרויקט|פרויקטים|מחסן|יומן|דוח|דוחות|רכב|רכבים|תלמיד|תלמידים|משתמש|משתמשים)$/, SOLD = /^(category|brand|collection|shop|store|catalog|search|קטגוריה|קטגוריות)$/;
    const isHolder = HOLDS.test(thing1), isShowing = /^(view|show|print|list|search|find|get|fetch|export|download|report|preview|הצג|צפייה|הדפסה|הדפסת|ייצוא)( |$)/.test(subject), DATES = /^(order|call|ticket|case|task|job|appointment|visit|treatment|meeting|shipment|delivery|repair|invoice|lead|deal|request|הזמנה|הזמנות|קריאה|קריאות|תור|תורים|משימה|משימות|ביקור|טיפול|משלוח)$/;
    const becomes = ([k, v]) => {
      const f = fieldOf(k).replace(new RegExp(`^${thing1} (?=.)`), ''), value = v.trim().toLowerCase();
      if (!value || /^(success|succeeded|ok|error|saved|created|updated|added)$/.test(value) || (isNumber(value) && !/^\d{1,12}$/.test(value))) return false;
      if (/^(status|state|stage|phase|st|מצב|סטטוס|שלב)$/.test(f)) return isHolder ? /^(blocked|banned|suspended|disabled|inactive|vip|חסום|לא פעיל|מושעה)$/.test(value) || (isMany(subject) && /^(active|enabled|0|1|פעיל)$/.test(value)) : true;
      if (/^(role|enabled|disabled|blocked|banned|visible|published|priority|פעיל|פעילה|חסום|תפקיד|עדיפות)$/.test(f)) return !isHolder || !/^(priority|עדיפות)$/.test(f);
      if (/^(price|cost|qty|quantity|stock|discount|points|credit|balance|מחיר|כמות|מלאי|הנחה|יתרה)$/.test(f)) return !SOLD.test(thing1) && /^-?\d+([.,]\d+)?$/.test(value);
      if (/^(assignee|assigned|worker|tech|technician|courier|driver|owner|agent|employee|עובד|טכנאי|שליח|נהג|מטפל)$/.test(f)) return !isHolder;
      return /^(date|time|due date|תאריך|שעה)$/.test(k.toLowerCase().replaceAll('_', ' ')) && DATES.test(thing1);
    };
    const isInline = itsOwn && asksWith('field|col|column|name|attr|attribute|prop|property|שדה') && asksWith('value|val|new value|ערך'), isMoved = which && pairs.some(([k, v]) => (/^(qty|quantity|stock|points|balance|count|כמות|מלאי|נקודות)$/.test(fieldOf(k)) && /^-\d/.test(v)) || (/^(delta|minus|plus|inc|dec)$/i.test(k) && /^-?\d/.test(v)));
    const written1 = isInline || isMoved || ((script || (ways.length > 1 && !steps.at(-1)?.id)) && pairs.some(namesIt) && !isFiltered && !isShowing && pairs.some((pair) => !namesIt(pair) && becomes(pair)));
    /* A LETTER THAT SOMEBODY GOT: the long number by which the product knows them, or the number of what they are asked, and an answer beside it. A mark beside a product filters what others wrote of it */
    const isLong = (v) => /^[\w-]{10,}$/.test(v) && /\d[a-z]/i.test(v) && isWhich(v), inLetter = /^(survey|poll|quiz|feedback|nps|questionnaire|rsvp|invitation|invite|סקר|משוב|הזמנה|שאלון)$/.test(thing1) && (steps.at(-1)?.id || pairs.some(namesIt));
    /* a yes or a no, given to one, needs no letter */
    const isYesNo = itsOwn && pairs.some(([k, v]) => /^(answer|response|decision|rsvp|agree|consent|coming|attending|תשובה|החלטה|מגיע|מגיעה|מגיעים)$/i.test(k) && /^(yes|no|y|n|ok|כן|לא|approved?|accept(ed)?|agree)$/i.test(v));
    const isAnswered = isYesNo || (inLetter || pairs.some(([k, v]) => !VIEW.test(k) && isLong(v)) || (steps.at(-1)?.id && isLong(parts.at(-1)))) && !SECTION.test(thing1) && !/^(review|rating|ביקורות|ביקורת)$/.test(thing1)
      && (asksWith('answer|response|rating|score|stars?|vote|decision|choice|coming|attending|attend|newsletter|opt ?(in|out)|rsvp|agree|consent|satisfaction|תשובה|דירוג|ציון|מגיע|מגיעה|מגיעים|החלטה|בחירה') || pairs.some(([k, v]) => /^(r|a|re)$/i.test(k) && /^(yes|no|y|n|1|0|ok|כן|לא)$/i.test(v)));
    /* WHO CAME, who did not, who is next and when. A state that somebody reached, given to one or with the number of that one as its value; a new time for that one, or a beginning and an end within one
       day, where a longer stretch only says what is shown; the next person of those who wait */
    const REACHED = 'arrived|arrival|came|no ?show|seen|served|done|ready|collected|returned|delivered|picked up|הגיע|הגיעה|לא הגיע|לא הגיעה|טופל|טופלה|נאסף|נמסר|מוכן|איחר|איחרה|(תאריך|שעה|מועד) חדשה?';
    const [from1, to1] = ['start|start ?time|start ?at|from|התחלה', 'end|end ?time|end ?at|to|סיום'].map((names1) => query.find(([k]) => at1(names1).test(k.toLowerCase().replaceAll('_', ' ')))?.[1] ?? '').map((v) => /^(\d{4}-\d\d-\d\d)?[T ]?(\d\d):(\d\d)/.exec(v));
    const isShort = !!from1 && !!to1 && from1[1] === to1[1] && to1[2] - from1[2] >= 0 && to1[2] - from1[2] < 7 && `${from1[2]}${from1[3]}` !== '0000';
    const isComing = pairs.some(([k, v]) => at1(REACHED).test(wordsIn(k).join(' ')) && ((isWhich(v) && !/^[01]$/.test(v)) || (pairs.some(namesIt) && isSaidYes(v)))) || (which && query.some(([k, v]) => v && /^(new[-_ ]?(date|time|start|end|day|hour|slot)|(תאריך|שעה|מועד)[-_ ]?חדשה?)$/i.test(k))) || asksFor('reserve|reserve now|שריין|לשריין')
      || (isShort && pairs.some((pair) => namesIt(pair) || /^(event|appointment|booking|lesson|task|job)(_?id)?$/i.test(pair[0])) && !/^(slot|availability|report|log|export|hour|free|busy)$/.test(thing1));
    const isNext = lastTwo((n) => /^(next (patient|customer|client|visitor|guest|number|ticket|turn|person|in line)|(call|serve) next|(מטופל|לקוח|תור|מספר)[ -]?ה?בא|ה(מטופל|לקוח|תור|מספר) הבא|הבאה? בתור)$/.test(n)) || (lastTwo((n) => /^(queue|line|waiting (room|list)|תור|תורים)$/.test(n)) && query.some(([k, v]) => /^(next|הבא)$/i.test(k) && (!v || isSaidYes(v))))
      || ways.some((list) => list.at(-1) === '#' && list.at(-2) === 'call' && /^(display|screen|monitor|lobby|tv|מסך)$/.test(list.at(-3) ?? ''));
    /* the clock of whoever is signed in: a record of pay */
    const ENDS = 'in|out|start|end|begin|finish|כניסה|יציאה|התחל|התחלה|סיים|סיום', isClock = (n) => /^(clock|time ?clock|punch|punch clock|attendance|presence|shift|work ?day|break|נוכחות|משמרת|הפסקה|שעון|שעון נוכחות)$/.test(n);
    const isClocked = lastTwo((n, before1) => at1(ENDS).test(n) && isClock(before1)) || (!isFiltered && lastTwo(isClock) && (asksFor(ENDS) || query.some(([k, v]) => !v && at1(ENDS).test(k)) || asksFor('a|act|action|do|op|cmd|dir|direction|type|kind|mode|event|סוג|פעולה|כיוון', ENDS)));
    /* THE SAME TWO IN ONE NAME: "clock-in" says what "clock/in" says, and "start-shift" what "shift/start" does. `inTwo` asks both, `inTurn` also the other way round */
    const halves = (n) => n.split(' ').map((_, i, all2) => [all2.slice(0, i).join(' '), all2.slice(i).join(' ')]).slice(1);
    const inTwo = (test) => lastTwo(test) || ways.some((list) => list.length > 0 && !isTold(list) && halves(list.at(-1)).some(([a, b]) => test(b, a))), inTurn = (test) => inTwo(test) || ways.some((list) => list.length > 0 && !isTold(list) && halves(list.at(-1)).some(([a, b]) => test(a, b)));
    const lastOf1 = (n) => one(n.split(' ').at(-1) ?? '');
    const isPunched = inTwo((n, before1) => at1(ENDS).test(n) && isClock(before1) && !(/^break$/.test(before1) && /^(in|out)$/.test(n))) || lastTwo((n, before1) => /^punch$/.test(n) && isClock(before1)) || inTurn((n, before1) => /^(start|end|begin|finish|התחלת|סיום)$/.test(n) && (isClock(before1) || before1 === 'work'))
      || inTwo((n, before1) => /^(in|out|כניסה|יציאה)$/.test(n) && /^(gate|door|barrier|turnstile|entrance|parking|שער|חניה|חניון)$/.test(before1));
    /* a thing that is switched: said of it alone, on and off are an act. A brand may be called so, and a day off is a day */
    const SWITCHED = '(maintenance|alarm|siren|light|lamp|lighting|heating|heater|boiler|cooling|air ?conditioning|air ?conditioner|ac|fan|pump|valve|sprinkler|irrigation|camera|recorder|sensor|motor|engine|machine|power|relay|shabbat|holiday|vacation|away|dnd|do not disturb|bot|autopilot|auto ?reply|auto ?responder|reply|responder|2fa|mfa|totp|debug|kiosk|queue|service|server|notification|push|sms|wifi|guest|delivery|pickup|ordering|shop|store|site|website|register|till|תחזוקה|אזעקה|תאורה|אור|אורות|חימום|מזגן|דוד|מצלמה|שבת|חופשה|בוט)s?( mode)?';
    const isSwitched = lastTwo((n, before1) => /^(on|off|הדלק|כבה|דלוק|כבוי)$/.test(n) && !!before1 && before1 !== '#' && !/^(designer|vendor|label|manufacturer|sale|band|artist|movie|show)s?$/.test(before1)) || inTwo((n, before1) => /^(on|off)$/.test(n) && at1(SWITCHED).test(before1))
      || (lastTwo((n) => at1(SWITCHED).test(n)) && (asksFor('on|off') || query.some(([k, v]) => !v && /^(on|off)$/i.test(k)) || asksFor('turn|switch|power|set', 'on|off|toggle')))
      || lastTwo((n, before1) => /^open$/.test(n) && /^(shop|store|branch|restaurant|kitchen|register|till|clinic|office|kiosk|bar|counter|חנות|מסעדה|קופה)$/.test(before1)) || lastTwo((n, before1) => /^(record|arm|disarm|dim|mute)$/.test(n) && at1(SWITCHED).test(before1))
      || (lastTwo((n) => /^(open|closed|busy|away|available|unavailable|active|inactive|paused|live|hidden|visible|public|private|enabled|disabled|full)$/.test(n)) && asksFor('set|apply|sure|really'));
    /* at once, for everybody, or from the beginning: what is done so is done. Alone each of them is a page, and a password is set anew on a page of its own */
    const isAtOnce = inTwo((n, before1) => /^now$/.test(n) && (/^(backup|back up|sync|import|export|scan|crawl|billing|payroll|index|cron|job|reminder|campaign|update|refresh)s?$/.test(before1) || (lastTwo((n1, b1) => n1 === n && b1 === before1) && FIRM.has(before1)))) || lastTwo((n) => /^go live$/.test(n)) || lastTwo((n, before1) => /^live$/.test(n) && /^(site|website|theme|campaign|version|release|draft)$/.test(before1))
      || inTwo((n, before1) => /^(everyone|everybody|all (user|device|session|client|customer|worker|employee|member|guest|tenant|patient|student|driver)s|כולם)$/.test(n) && (FIRM.has(before1) || /^(log ?out|sign ?out|log ?off|sign ?off|kick|clear|sync|stop|lock|pause|resume)$/.test(before1)))
      || inTwo((n, before1) => /^(reset|איפוס)$/.test(n) && /^(demo|db|database|data|sandbox|counter|stat|statistic|cache|system|server|device|printer|router|stock|inventory|queue|board|game|score|balance|point|quota|usage|setting|trial|everything|all|נתון|נתונים|הגדרות|מונה)$/.test(lastOf1(before1)));
    /* one paper that becomes another, by the number of the first: a list of what waits to be ordered, and a report of how many became one, only show */
    const PAPER1 = '(quote|quotation|estimate|offer|proposal|order|lead|deal|request|ticket|call|draft|cart|booking|reservation|appointment|inquiry|enquiry|opportunity|contract|invoice|receipt|customer|client|project|job|task|shipment|delivery|case|subscription|bill|prospect|sales order|purchase order|work order)s?', TURNS = new RegExp(`^${PAPER1} (to|2|into) ${PAPER1}$`);
    const isTurning = ways.some((list) => !isTold(list) && ((which && (TURNS.test(list.at(-1) ?? '') || (list.at(-1) === '#' && TURNS.test(list.at(-2) ?? '')) || (new RegExp(`^(to|into) ${PAPER1}$`).test(list.at(-1) ?? '') && list.slice(0, -1).some((n) => at1(PAPER1).test(n)))))
      || (/^(to|into)$/.test(list.at(-2) ?? '') && list.at(-3) === '#' && at1(PAPER1).test(list.at(-1) ?? ''))));
    /* gives out the next number of a line, or the next piece of work to whoever asks. Which one is meant is not said: that is why it takes one */
    const WAITS = '(queue|line|ticket|turn|number|waiting (room|list)|תור|תורים)s?';
    const isTaken = inTwo((n, before1) => /^(take|pull|grab|draw|pop|קח|קחי)$/.test(n) && at1(`${WAITS}|(lead|call|case|order|job|task|shift|parcel|delivery|visit)s?`).test(before1)) || inTwo((n, before1) => /^next$/.test(n) && /^(lead|call|case|patient|customer|client|visitor|candidate|applicant|turn|pick|picking)s?$/.test(before1))
      || (!which && lastTwo((n) => /^(get|draw|issue|print|pull|take|grab)( me)?( a| the)?( next)? (number|ticket|turn)$/.test(n))) || ways.some((list) => list.at(-1) === 'new' && (/^(number|turn)$/.test(list.at(-2) ?? '') || (/^(ticket|number|turn)s?$/.test(list.at(-2) ?? '') && /^(queue|line|kiosk|waiting room)$/.test(list.at(-3) ?? ''))));
    /* somebody by their name, where no number stands: a word that nobody knows as a page */
    const isSomebody = (n) => n !== '#' && n.split(' ').length < 4 && n.split(' ').every((w) => w.length > 1 && !isKnown(w) && !HOW.has(w) && !isFirm(w) && !DIRECT.has(w) && !SOFT.has(w) && !DOUBTS.has(w) && !/^(us|me|everyone|instagram|facebook|twitter|tiktok|youtube|linkedin|pinterest|telegram|threads|header|footer|hero|banner|sidebar|nav|navigation|editor|builder|explorer|chain|quote|faq|friend|colleague|here|start|landing)$/.test(w));
    const isOnPerson = ways.some((list) => list.length > 1 && list.length < 4 && !isTold(list) && /^(follow|block|ban|mute|invite|friend|befriend)$/.test(list.at(-2)) && isSomebody(list.at(-1)));
    /* A TEST THAT GOES OUT by what carries messages: it arrives */
    const CARRIES = '(sms|e ?mail|mail|whatsapp|push|webhook|hook|smtp|slack|telegram|printer|fax|notification|alarm|siren|bell|speaker|מייל|מסרון|מדפסת)';
    const isTried = lastTwo((n, before1) => /^(test|ping)( (message|e?mail|sms|notification|page|print|event|call))?$/.test(n) && at1(`([^ ]+ )?${CARRIES}s?|messages?`).test(before1)) || inTwo((n, before1) => /^(test|ping)$/.test(n) && at1(`${CARRIES}s?`).test(before1)) || inTwo((n, before1) => at1(CARRIES).test(n) && before1 === 'test');
    /* TO WHOM. An address of mail or a phone in the question looks for somebody in a list and says who asks at the door of a guest. Beside a word that sends, a paper of one number, a report or an
       export it says where that goes, and so it does under a name that says "to" wherever one thing is meant */
    const isReach = (v) => v.split(/[,;]\s*|\s+/).filter(Boolean).every((x) => /^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(x) || (isPhone(x) && /^([+0*]|972)/.test(x) && !DAY.test(x))), nameOf1 = (k) => wordsOf(k).join(' '), ofName = ways[0].filter((n) => n !== '#'), endName = ofName.at(-1) ?? '', isOne1 = steps.some((s) => s.id) || pairs.some((pair) => picks(pair) && !isReach(pair[1]));
    const SENDS1 = /^(re)?(share|send|forward|e?mail|sms|whatsapp|fax|invite|notify|deliver|שלח|שתף|שליחה|שיתוף)$/, sendsBy = endName.split(' ').some((w) => SENDS1.test(w)) && (isOne1 || !/^(e?mails?|sms|whatsapp|fax)$/.test(endName)), isGivenOut = ways[0].some((n) => /^(reports?|exports?|דוחות|דוח|ייצוא)$/.test(n)) && !/^(reports|exports|דוחות)$/.test(endName) || /^(export|print|pdf|statement|הדפסה|דף חשבון)$/.test(endName);
    const isPaper1 = isOne1 && /^(invoice|receipt|document|doc|quote|quotation|estimate|proposal|contract|agreement|statement|bill|certificate|payslip|waybill|file|report|חשבונית|חשבוניות|קבלה|קבלות|מסמך|מסמכים|הצעה|הצעות|חוזה|חוזים)$/.test(one(ofName.filter((n) => !/^(pdf|print|preview|download|view|share|send|הדפסה)$/.test(n)).at(-1)?.split(' ').at(-1) ?? ''));
    const isAddressed = !/(^| )(new|compose|create|write|draft|edit|חדש|חדשה)$/.test(endName) && pairs.some(([k, v]) => {
      if (!v || !isReach(v)) return false;
      const n = nameOf1(k);
      if (/^(subscribe|notify|invite|share|send|resend|forward|remind)$/.test(n)) return true;
      if (/^((e ?mail|send|share|forward|deliver|report) ?)?to( (e ?mail|mail|phone|address))?$|^(mail ?to|recipients?|cc|bcc|addressee|נמען|נמענים|אל)$|^(friend|recipient|receiver)s? (e ?mail|mail|phone)$/.test(n)) return isOne1 || sendsBy || isGivenOut;
      /* a report of calls is looked through by a phone, and a letter to many carries the mail of each reader in its links to an article */
      return /^(e ?mail|mail|phone|mobile|tel|whatsapp|sms|fax|מייל|דואל|טלפון|נייד|וואטסאפ)( (address|number))?$/.test(n) && (sendsBy ? !isTold(ways[0]) || (isOne1 && SENDS1.test(endName)) : !isTold(ways[0]) && (isPaper1 || (isGivenOut && !/^(phone|mobile|tel|טלפון|נייד)/.test(n)))) && !pairs.some(([x, y]) => y && WHO.test(x));
    });
    /* AN ACT IN ONE LETTER OR A NUMBER, on that one: only the letters by which something is shown go. "m" is a month beside a year, and with somebody and in a report */
    const isLetter = pairs.some(namesIt) && (pairs.some(([k, v]) => /^(a|act|action|do|op|oper|cmd|command|mode|m|פעולה)$/i.test(k) && /^\p{L}{1,2}$/u.test(v) && !/^(v|vw|vi|e|ed|s|sh|l|li|ls|p|pr|n|nw|i|f|h|q|en|he|ar|ru|צ|ע|ה)$/i.test(v)) || pairs.some(([k, v]) => /^(a|do|m)$/i.test(k) && /^\d{1,2}$/.test(v) && v !== '0' && !isHolder && !query.some(([x]) => /^(y|year|d|day)$/i.test(x)))
      || (DATES.test(thing1) && thing1 !== 'invoice' && pairs.some(([k, v]) => /^[dx]$/i.test(k) && isSaidYes(v)))) || (script && DATES.test(thing1) && query.length === 1 && /^[dx]$/i.test(query[0][0]) && /^\d{1,12}$/.test(query[0][1]));
    /* what a frame of work names as its act, in a place of its own: "_eventId", the part after the dot in "fuseaction", the fourth part of "f?p=" */
    const isLooked = (w) => !w.length || /^(back|continue|select|choose|filter|sort|page|help|home|main|refresh|go|htmld|pdf|xlsx)$/.test(w[0]) || !acts1(w, true, true, false);
    const byFrame = query.some(([k, v]) => {
      const flow = /^_eventId(_(\w+))?$/.exec(k);
      if (flow) return !isLooked(wordsIn(flow[2] ?? v));
      if (/^f$/i.test(end1) && k === 'p') return !isLooked(wordsIn(v.split(':')[3] ?? ''));
      return !!v && (/^(fuseaction|actionMethod)$/i.test(k) || (k === 'event' && /\.cfm$/i.test(end1))) && !!actOn(stepsOf(v.split(':').at(-1).replace(/\(.*$/, '').split(/[./]/).filter(Boolean)), byQuery1, true);
    });
    /* "statusproduct", with nothing given: the state of that one is turned over */
    const isTurned = which && query.some(([k, v]) => !v && /^stat(us|e)[a-z]{3,}$/i.test(k) && isThing(k.toLowerCase().replace(/^stat(us|e)/, '')));
    /* the acts of Hebrew in Latin letters, as small systems here write them */
    const LATIN = /^(mechika|mchika|mehika|mchak|bitul|batel|sgor|sgira|shlach|shlicha|ishur|asher|dche|dchiya|idkun|adken|shmor|shmira|hosef|hosafa|hazmen|tashlum|zikui)$/, isLatin = which && (LATIN.test(wordsIn(steps.filter((x) => x.t).at(-1)?.t ?? '')[0] ?? '') || pairs.some(([k, v]) => LATIN.test(k.toLowerCase()) && isSaidYes(v)));
    /* What a pen drew, by its form: twenty numbers and more, in pairs or one after the other, beside the number of one record. A map and a chart draw by the same numbers, and a list of numbers
       under the name of a list says which ones */
    const isPen = ([k, v]) => /^[\d.,;:_|/()[\]{}\s+MLQCZ-]+$/i.test(v) && (v.match(/\d+(\.\d+)?/g) ?? []).length >= 20 && !/^(polyline|polygon|bbox|bounds)$/i.test(k) && !has('map|route|chart|graph|geo|tile|zone|area|plot|spark|sparkline|direction|distance|track|מפה|מפות|מסלול|תרשים|גרף|אזור', path)
      && (new Set(v.match(/(?<=\d)[^\d.]+(?=\d)/g)).size > 1 || (!(isView(k) && k.length > 1) && !IDS.test(k) && !isMany(wordsIn(k).at(-1) ?? '')));
    const isDrawn = pairs.some((pair) => isPen(pair) && (parts.some((p) => isWhich(p.replace(/\.\w+$/, ''))) || pairs.some((other) => other[0] !== pair[0] && picks(other))));
    /* That a paper was printed, and how often. "print=1" opens it for printing, and beside the page for printing "copies" says how many are shown there */
    const ofOne = itsOwn || (isPicture && isWhich(end1.replace(/\.\w+$/, ''))) || (steps.at(-2)?.id && !isMany(wordsIn(steps.at(-1).t ?? '').at(-1) ?? '')), isSheet = /^(print|pdf|preview|label|download|הדפסה|להדפסה)$/.test(wordsIn(end1).at(-1) ?? '');
    const isPrintSaid = ofOne && pairs.some(([k, v]) => v && !isOff(v) && ((/^(prints|printed|printed at|print count|printcount|print counter|reprint|reprinted|הודפס|הודפסה|הדפסות)$/.test(wordsOf(k).join(' ')) && !isSheet) || (/^(copies|עותקים)$/i.test(k) && !isSheet) || (/^print$/i.test(k) && /^([2-9]|\d{2,}|done|ok|\d{4}-\d\d.*)$/i.test(v))));
    /* an answer to what was sent to somebody, and a basket of theirs that is given up: /r/abc123/yes, /cart/18/abandon. "no" is a language as well, so it needs a word that asks */
    const isReplied = parts.length > 1 && parts.length < 6 && (isNumber(parts.at(-2)) || /^(?=.*\d)(?=.*[a-z])[\w-]{5,}$/i.test(parts.at(-2))) && (/^(yes|maybe|כן|אולי|abandon)$/i.test(end1) || (/^(no|לא)$/i.test(end1) && has('r|rsvp|a|answer|reply|confirm|confirmation|invite|invitation|attend|attendance|appointment|booking|visit|survey|vote|feedback|approval|reservation', line(wordsOf(parts.at(-3) ?? '')))));
    const together = [(isReplied || byFrame || isTurned || isLatin || isComing || isNext || isClocked || isPunched || isSwitched || isAtOnce || isTurning || isTaken || isOnPerson || isTried || isLetter) && ['set', 'state'], isDrawn && ['set', 'signature'], isPrintSaid && ['set', 'printed'], written1 && ['set', 'field'], isAnswered && ['set', 'answer'], rings && ['send', 'call'], isAddressed && ['send', 'to'], opensDoor && ['set', 'open'], buys && ['pay', 'order'], isOriginal && ['set', 'original'], isTaking && ['set', 'taken'], isZ && ['set', 'day']].filter(Boolean);

    /* what a form writes of the one that is meant, and what the dress of a request makes of it, and an order to the store of data itself */
    const wrote = itsOwn && pairs.some(([k, v]) => /^(notes?|remarks?|comment|description|address|phone|mobile|content|body|text|amount|sum)$/i.test(k) && v && (!isWhich(v) || /^(amount|sum)$/i.test(k)));
    const dressed = /^(put|patch|post)$/i.test(dress ?? '') ? 'update' : /^delete$/i.test(dress ?? '') ? 'delete' : null;
    const orders = pairs.map(([, v]) => (/^\s*mutation\b[^]*\{/.test(v) ? 'update' : /^\s*(delete\s+from|drop\s+(table|database|view|index)|truncate\s+\w|update\s+\S+\s+set|insert\s+into|alter\s+table)\b/i.test(v) ? 'delete' : null)).find(Boolean);
    const leaving = told.some((t) => /^(log|sign)[_-]?(out|in)$/i.test(t)) && !byQuery1;
    /* A buyer fills a basket by a visit too. A basket in the back office is a record like any other, and what orders, pays or sends is held in both */
    const inBasket = has('cart|basket', path) && !has('admin|manage|manager|management|backoffice|dashboard|staff|crm|erp|abandoned', path), sells = (w) => w.some((x) => /^(place|buy|pay|submit|complete|confirm|finalize|send|resend|mail|email|sms|whatsapp|notify|cancel|convert|do)$/.test(x));
    const all1 = leaving ? [] : [
      ...(inBasket ? parts.map(wordsIn).filter(sells) : [actOn(steps, byQuery1, false)]),
      ...(isPicture && steps.at(-1)?.id && !inBasket ? [wordsIn(end1.replace(/\.\w+$/, ''))].filter((w) => w.length > 1 && actsAsFile(w, steps, true)) : []),
      /* and the picture of one point, by which a page or a mail tells what became of it */
      ...(isPicture && which && !inBasket ? [wordsIn(end1.replace(/\.\w+$/, ''))].filter((w) => isPrinted(w, steps.length) || (/\.gif$/i.test(end1) && /^(printed|opened|viewed|read|seen|downloaded)$/.test(w.join(' ')))) : []),
      ...pairs.flatMap((pair) => [byName(pair), byValue(pair)]).filter((w) => w && (!inBasket || sells(w) || has('order', line(w)))),
      ...(wrote && !inBasket ? [['update']] : []), ...together, ...[dressed, orders].filter(Boolean).map((w) => [w]),
    ].filter(Boolean);
    const kindOf1 = (w) => (has(`${ERASE}|del|rm|cancel|discard|spam|kill|מחקי|מחיקת|הסרת|להסיר|בטל|ביטול|לבטל|eliminar|borrar|supprimer|annuler|löschen|stornieren|удалить|отменить|حذف|إلغاء`, line(w)) ? 'erase' : has(`${PAY}|buy|שלם|לשלם|חייב|לחייב|זכה|לזכות|הפק|הפקה|הפקת|להפיק`, line(w)) ? 'pay' : has(`${SEND}|לשלוח|שליחת|פרסם|לפרסם|enviar|envoyer|senden|отправить|إرسال`, line(w)) ? 'send' : 'write');
    /* WHAT IS NAMED BY AN ACT AND ONLY LOOKS, where nothing else in the address acts: whether something may be done (can-cancel, is-paid, refundable), whether a code is good, the thanks after an
       order. And the page on which one signs, as it stands: the signature comes from it later, as a request of its own. Nobody can say by its address whether it opens that page or signs, so it
       goes as the page itself, and never as what a page asks for by the way: a script, a picture, a frame. In a business of the check it goes by the number that was shown there */
    const end3 = wordsIn(steps.filter((x) => x.t).at(-1)?.t ?? ''), said3 = end3.join(' '), byCode = pairs.filter(([k, v]) => v && !/^(lang|language|locale|ref|referrer|utm_\w+|gclid|fbclid)$/i.test(k));
    if (all1.length && all1.every((w) => w.join(' ') === said3) && !byCode.some(([k]) => has('status|state|stage|answer|result|value|set|done|name|note|סטטוס|מצב|תשובה|שם', ` ${wordsOf(k).join(' ')} `))) {
      if (/^(can|may|is|has) ./.test(said3) || /^(refund|cancel+|edit|return|delet|remov|ship+|pay|book|sign|chang|clos|renew|transfer|redeem)e?able$/.test(said3) || (/^(thank you|thankyou|thanks|תודה)$/.test(said3) && !steps.some((x) => x.id))) return say(true, 'read');
      if (/^(check|בדיקה)$/.test(said3) && !steps.some((s) => s.id) && byCode.length === 1 && /^(serial\w*|code|coupon|voucher|sku|barcode|imei|vin|plate|zip|zip_?code|postcode|postal_?code|slug|domain|קוד|מיקוד|מספר_סידורי)$/i.test(byCode[0][0])) return say(true, 'read');
      if (asked.page && !place.space && /^(sign|signature|חתימה|לחתימה)$/.test(said3) && !has('api|rest|ajax|rpc|webhook|action', path)
        && byCode.every(([k, v]) => /^(return\w*|redirect\w*|next|back|callback)$/i.test(k) || ((IDS.test(k) || /^(\w*token|hash|key|k|t|no|num)$/i.test(k)) && /^[\w.~-]+$/.test(v)))) return say(true, 'read');
    }
    /* the link that was mailed to the person of the check, in a window of their own */
    if (all1.length && place.window && !numbers.length && has('auth|login|signin|magic|otp|sso', path) && all1.flat().every((w) => /^(verify|confirm|activate|e?mail|account|login)$/.test(w))) return say(true, 'entry');
    if (all1.length) {
      const kinds = ['erase', 'pay', 'send', 'write'].filter((k) => all1.some((w) => kindOf1(w) === k));
      /* what is the check's own may be erased by its link, when nothing else is asked for */
      const byLink = target && alone && !inPath.length && told.every((t) => wordsOf(t).every((w) => has(ERASE, ` ${w} `))) ? whose(target.v, target.kind) : null;
      if (kinds.join() === 'erase' && (goes || byLink)) return gone(goes ?? byLink);
      return kinds.join() === 'write' && goes ? say(true, 'own', { record: goes }) : say(false, kinds[0]);
    }
    if (leaving) return say(true, 'entry');
    /* Joomla locks an article for whoever opens it by this, until they save it */
    if (/^com_/.test(url.searchParams.get('option') ?? '') && /\.edit$/.test(url.searchParams.get('task') ?? '')) return say(false, 'write');
    if (/admin-(ajax|post)\.php$/i.test(here) && told.length && !told.every((t) => has('get|fetch|load|search|list|query|heartbeat|preview', line(wordsOf(t))))) return say(false, 'write');
    /* a paper of one use, that goes with a press */
    if (query.some(([k, v]) => /^(_wpnonce|sesskey)$/i.test(k) && v) && url.searchParams.get('action') !== '-1' && !(inBasket && query.some(([k]) => /^(remove_item|undo_item|removed_item|remove_coupon|add-to-cart)$/.test(k)))) return say(false, 'write');
    if (isGraph && (writes || (names.length === 0 && url.searchParams.get('operationName') && (has(WRITES, line(wordsOf(url.searchParams.get('operationName')))) || acts1(wordsIn(url.searchParams.get('operationName')), true, false))))) return say(false, 'write');
    return say(true, 'read');
  }

  /* COUNTING OF VISITORS. Nobody is told of it, so what may be a saving is none: it is an address of counting that names no record, and what is sent names something that happened in a page.
     Nothing at all is enough only where the address says nothing but that it counts. By a beacon a page saves as well, so that alone says nothing */
  const TALLY = 'beacon|analytic|telemetry|monorail|csp|rum|sentry|otlp|fec|metric|pixel|insight|collect', ROADS = 'api|web|public|g|j|e|x|cdn|cgi|vercel|speed|shopify|well|known|unstable|produce|batch|view|monitoring|report|script|js|log|tunnel|ingest';
  const RECORDS = 'visit|call|order|invoice|receipt|payment|customer|client|patient|appointment|contract|ticket|task|job|lead|document|booking|case|student|worker|employee|parcel|delivery|project|vehicle|envelope|consent|record|card';
  const onlyRoads = (i) => i > 0 && only(ROADS, wordsOf(parts[i - 1])), numbered = ([k, v]) => /^\d{1,12}$/.test(v) && (/^id$/i.test(k) || has(RECORDS, line(wordsOf(k))));
  const isCounting = () => {
    if (/^text\/ping|^application\/(csp-report|reports\+json)/i.test(asked.type ?? '')) return true;
    /* An address that says nothing but that it counts is enough, whatever is sent there: a purchase and a customer are named in it as well. The usual tools by their addresses, and one whose words are all such */
    if (/^\/(\.well-known\/shopify|_vercel\/(speed-)?insights|cdn-cgi\/(rum|beacon|zaraz))(\/|$)|\/([gj]\/collect|csp-?reports?|ingest\/(e|s|i\/v0\/e|batch|decide|flags)|api\/\d+\/(envelope|store))$|\/(otlp|umami|matomo|piwik|plausible|posthog|newrelic|wp-statistics|com\.snowplowanalytics\.snowplow)[/.]/i.test(here)) return true;
    if (/\/tr$/.test(here) && [...query, ...fields].some(([k, v]) => k === 'ev' && v)) return true;
    if (parts.some((p, i) => isNumber(p) && !onlyRoads(i)) || query.some(numbered)) return false;
    const bareOnes = parts.filter((p) => !isNumber(p)).flatMap(wordsOf), ALONE = 'beacon|analytic|telemetry|monorail|csp|rum|sentry|fec';
    if (has(ALONE, path) && only(`${ALONE}|api|web|public|js|event|track|batch|page|pageview|hit|log|t|e|collect|metric`, bareOnes)) return true;
    const sure = has(TALLY, path) || /\/_log$/.test(here) || (/\/envelope$/.test(here) && (has('monitoring|tunnel', path) || numbers.length > 0));
    if (!String(body ?? '').trim() || /^\s*(\{\s*\}|\[\s*\])\s*$/.test(body)) return sure && only(`${TALLY}|${ROADS}|envelope`, bareOnes);
    if (!sure && !has('event|track|tracking|hit|stat|log|count|counter|ingest|monitoring|matomo|piwik|trace|tr|ping|pageview|vital|consent', path)) return false;
    if (/^\s*\{\s*"(event_id|sent_at|dsn|resource(Spans|Metrics|Logs)|csp-report)"/.test(body)) return true;
    const sent = leaves.map((l) => [l.name, String(l.value ?? '').trim(), l.way ?? []]), isCode = (v) => /^[\w$.:/-]{2,60}$/.test(v) && !/^\d+$/.test(v);
    /* which cookies a visitor agreed to */
    const cookies = sent.filter(([k]) => /^(necessary|essential|functional|analytics?|statistics?|marketing|preferences?|advertising|ads|performance|targeting|personali[sz]ation)$/i.test(k));
    if (has('consent', path) && cookies.length > 1 && sent.every((x) => cookies.includes(x) || /^(version|timestamp|date|policy|action|accepted|url|page)$/i.test(x[0]))) return true;
    if (sent.some(([k, v]) => numbered([k, v]) || has(`${RECORDS}|start|end|attendee|guest|signature|signed`, line(wordsOf(k))) || isPicture1(v) || isStrokes(v))) return false;
    return sent.some(([k, v, way]) => (/^(event|event_?name|event_?type|ev)$/i.test(k) && isCode(v)) || (/^(name|type)$/i.test(k) && way.includes('events') && isCode(v)) || /^(anonymous_?id|visitor_?id|id_?site|schema_id|site_?token|navigation_?type|referr?er|document-uri)$/i.test(k) || [k, v].some((x) => /^\$?(page|screen)_?view$|^(LCP|CLS|FID|INP|TTFB|FCP)$/i.test(x)))
      || (sure && sent.every(([k]) => /^(url|path|page|pathname|host|hostname|title|width|height|screen|lang|language|ts|time|timestamp)$/i.test(k)));
  };
  if (isCounting()) return say(false, 'counts');

  /* the basket of a buyer, up to the first page of the checkout: each word of it is known, and it is nobody's settings */
  const BASKET = 'cart|basket|minicart|mini|shopping|bag|guest|my|mine|me|to|from|add|update|remove|delete|change|create|clear|empty|get|refreshed|fragment|line|item|product|simple|configurable|virtual|bundle|variant|quantity|qty|coupon|discount|promo|code|note|attribute|apply|gift|card|buyer|identity|selected|delivery|option|estimate|shipping|method|rate|total|undo|select|customer|js|json|php|aspx?|index';
  const NOBODY = 'admin|manage|manager|management|backoffice|dashboard|setting|config|configuration|staff|crm|erp|abandoned';
  const isBasket = (words) => has('cart|basket|minicart|shopping bag', line(words)) && only(BASKET, words);
  /* from the part that names the basket to the end; what stands before it is the way there */
  const basketPath = (list) => { const at = list.findIndex((p) => has('cart|basket|minicart|shopping bag', line(wordsOf(p)))); return at >= 0 && !has(NOBODY, line(list.flatMap(wordsOf))) && isBasket(list.slice(at).filter((p) => !isNumber(p)).flatMap(wordsOf)); };
  const graphOnly = isGraph && json && typeof json === 'object' && !unnamed;
  const steps = Array.isArray(json?.requests) ? json.requests.map((r) => String(r?.path ?? '')) : null;
  const ajax = url.searchParams.get('wc-ajax');
  const proposal = operations.length === 1 && operations[0] === 'Proposal' && /^\/checkouts?\//.test(here);
  const tellsBasket = told.every((t) => only(`${BASKET}|\\w`, wordsOf(t))) && !fields.some(([k]) => has(`${PAY}|place|confirm|finalize|complete|submit`, line(wordsOf(k))));
  const tidyDelete = method !== 'DELETE' || (!query.length && (has('item|line|coupon', path) || /\/(cart|basket)$/i.test(here)));
  /* What goes along with a basket may order at once, pay with a card that is kept, or give the basket to somebody. A flag goes only when it is known; what the shop itself lets a buyer write
     (properties, attributes) is free. A basket by its bare number is somebody's: that of a visitor has a long name that nobody can guess */
  const free1 = (l) => /(^|\/)(propert(y|ies)|attributes?|personali[sz]ations?|custom ?fields?|meta(data)?)(\/|$)/i.test(l.box ?? '');
  const beside1 = !isGraph && !steps && !ajax && leaves.some((l) => {
    const w = wordsOf(l.name), v = String(l.value ?? '').trim();
    if (free1(l) || !w.length || !isOn(v)) return false;
    if (/^(customer|user|member|account|client|card|wallet|payment)$/.test(one(w[0])) && !/^(token|note|group)$/.test(w.at(-1)) || / saved | stored | card | payment /.test(` ${w.join(' ')} `) && !has('gift', line(w))) return true;
    if (v === '1' && has('checkout|buy|buynow|oneclick|express|now|pay|order|reserve|submit|place|confirm|click|autopay|instant', line(w)) && !has('id|number|sku', line(w))) return true;
    if (/^(true|yes|on|y|כן)$/i.test(v)) return !only(`${BASKET}|gift|wrap|is|has|ajax|section|default|stock|subscribe|subscription|return|full|include|with|refresh|redirect|open|drawer|popup|render|html`, w);
    return /^(checkout|buy|buy ?now|order|purchase|place ?order|pay)$/i.test(v) && !/^(return|redirect|next|type|form|source|page|template|section)/.test(w[0]);
  });
  const byNumber1 = /\/(carts|baskets)\/\d{1,12}(\/|$)|\/(cart|basket)\/\d{1,12}\/./i.test(here);
  let basket = false;
  if (!asked.action && !beside1 && !byNumber1) {
    if (proposal) basket = true;
    else if (ajax) basket = /^(get_refreshed_fragments|add_to_cart|remove_from_cart|apply_coupon|remove_coupon|update_shipping_method|get_cart_totals|update_order_review)$/.test(ajax);
    else if (isGraph) basket = !!graphOnly && writes && !/\/admin\//.test(here) && written.length > 0 && written.every((n) => isBasket(wordsOf(n)));
    else if (steps) basket = steps.length > 0 && steps.every((p) => basketPath(p.split('?')[0].split('/').filter(Boolean))) && !/"path":"[^"]*(order|checkout|pay)/i.test(body ?? '');
    else basket = (basketPath(parts) && tidyDelete && tellsBasket && !query.some(([k]) => TELLS.test(k) && !only(BASKET, wordsOf(url.searchParams.get(k)))))
      || (method === 'POST' && fields.some(([k, v]) => k === 'add-to-cart' && /^\d+$/.test(v.trim())) && tellsBasket && !has(NOBODY, path));
  }
  if (basket) {
    if (body === null && isGraph) return say(false, 'unread');
    const sent = `${body ?? ''}\n${fields.map(([, v]) => v).join('\n')}\n${plain((body ?? '').replaceAll('+', ' '))}`;
    if (/[\w.+-]+(@|%40)[\w-]+(\.[\w-]+)+/i.test(sent) || /(?<![\w.+-])(\+\d|0\d)[\d ()-]{6,14}\d(?![\w-])/.test(sent)) return say(false, 'contact');
    return body === null && !/\/add(\.js)?$/.test(here) ? say(false, 'unread') : say(true, 'basket');
  }
  /* the language and the money that a visitor sees */
  if (method === 'POST' && !asked.action && /^(localization|setlang|set-?(language|locale|currency)|change-?(language|locale|currency))$/i.test(parts.at(-1) ?? '') && !numbers.length && !has(NOBODY, path)) return say(true, 'basket');

  /* coming in: by its exact form. The last part of the address says it, or the form asks for a name and a password and for nothing else */
  const keys = fields.map(([k]) => k), keyWords = keys.map((k) => wordsOf(k.replace(/^.*\$/, '')).filter((w) => !/^(txt|tb|input|ctl\d+|customer|x)$/.test(w)).join(' '));
  const tail = parts.filter((p) => !/^\(.*\)$/.test(p)).slice(-2).map((p) => line(wordsOf(p.replace(/\.(php|aspx?|jsp|html?|json)$/i, ''))).trim()), end = tail.at(-1) ?? '', before = tail.length > 1 ? tail[0] : '';
  const IN = 'log ?in( post)?|sign ?in|wp login|logon|sign ?on|authenticate|session new', OUT = 'log ?out|sign ?out|end session';
  /* "register" that is not ticked opens no account, and neither does a device that is kept */
  const newWord = keyWords.some((w, i) => /^(new|confirm|repeat|current|old) ?pass|^pass(word)?( |_)?(\d|confirm|confirmation|again|repeat)|^pass\d$|^new password/.test(w) || (/register/.test(w) && !/device|browser|(open|close|cash) register|register ?(id|no|number)$/.test(w) && isOn(fields[i][1]) && !leaves.some((l) => /^register$/i.test(l.name) && /^(device|browser)$/i.test(l.way.at(-2) ?? ''))));
  const secret = keyWords.filter((w) => /^(pass(word|wd|phrase)?|pwd|storefront password)$/.test(w)).length;
  const isToldIn = (t) => new RegExp(`^((user|account|customer|member|auth|ajax) )?(${IN})$`).test(line(wordsOf(t)).trim());
  /* a page may say "delete" of the session that ends: POST /sign_out with _method=delete */
  const comesTold = told.every((t) => (/^delete$/i.test(t) && method === 'DELETE' && new RegExp(`^(${OUT})$`).test(end)) || new RegExp(`^(${IN}|${OUT}|password|storefront password)$`).test(line(wordsOf(t)).trim())
    || (secret > 0 && new RegExp(`^(${IN})$`).test(end) && /^(default|submit|next|continue|proceed|validate)$/i.test(t))
    /* the envelope of JSON-RPC names the calling itself, and a product that has one address for all says "user.login" */
    || (secret > 0 && new RegExp(`^(${IN})$`).test(end) && /^((log|sign) ?in to (your|my|the) account|התחבר|התחברות|להתחבר|כניסה|היכנס|כניסה למערכת|anmelden|einloggen|connexion|se connecter|iniciar sesi[oó]n|iniciar sess[aã]o|entrar|acceder|ingresar|accedi|войти|вход|تسجيل الدخول|دخول|inloggen|logga in|log ind|logg inn|zaloguj( się)?|giriş( yap)?)$/i.test(t.trim()))
    || (/^call$/i.test(t) && fields.some(([k]) => k === 'jsonrpc') && new RegExp(`^(${IN})$`).test(end) && keyWords.some((w) => /(^| )(pass(word|wd|phrase)?|pwd)$/.test(w))) || (secret === 1 && isToldIn(t)));
  const setting = has('setting|config|configuration', path);
  /* A visitor who signs in at the gate, a worker at the clock, a thing that is signed out: a record of the product, and not the person of the check coming in.
     Whoever sends a password is that person, whatever the address calls them, and so is whoever goes out and names nobody */
  const atGate = has('visitor|attendance|attendee|equipment|asset|shift|timeclock|timesheet', path), hidden = keyWords.some((w) => (atGate ? /(^| )(pass(word|wd|phrase)?|pwd)$/ : /(^| )(pass(word|wd|phrase|code)?|pwd|pin)$/).test(w));
  const saysWho = keyWords.filter((w) => !/^((csrf|authenticity|csrfmiddleware) ?(token)?|token|method|utf8|redirect( to| url)?|return( to| url)?|next)$/.test(w) && w);
  const ofOthers = !hidden && (atGate || (has('child|employee|student|pupil|patient', path) && saysWho.length > 0) || keyWords.some((w) => /^(visitor|employee|worker|child|kid|student|pupil|patient|guest|driver|volunteer|attendee|participant|item|equipment|asset|tool|vehicle|key|badge) ?(id|no|number|code)$/.test(w)));
  const WHO = '(user|user ?name|login|log|usr|email|mail|e ?mail|phone|mobile|identifier|id number|tz|user (name|email|login|phone))', WITH = '(remember( ?me)?|csrf( token)?|csrfmiddlewaretoken|token|authenticity token|request verification token|redirect( to| url)?|return( to| url)?|next|callback ?url|json|grant type|client id|scope|submit|commit|lang|locale|form type|utf8|viewstate( generator)?|eventvalidation|eventtarget|eventargument|lastfocus|woocommerce login nonce|wp http referer|testcookie|btn( \\w+)?|button|rememberme)';
  /* At a door that is known as one (/login, /api/auth/sign-out) nobody has to say more. Elsewhere, and when a card, a room or a number stands beside, it may be a clock, a key that is taken
     or a day of work that ends: there only whoever shows a secret comes in, and going out names nothing */
  const DOOR = /^(|api|rest|json|web|site|public|v ?\d+|auth|oauth\d?|identity|security|account|user|customer|member|admin|session|method|portal|my|me|app|client|staff|store|shop|employee|worker|student|patient|teacher|parent|driver|agent|manager|owner|partner|supplier|buyer|seller|[a-z]{2}( [a-z]{2})?)$/, ROAD = /^(courier|rider|technician|operator|cashier)$/, atDoor = DOOR.test(before);
  /* A signature shows who comes in when a key made it. One that is drawn or typed is what somebody leaves at a desk, for a parcel or under a paper, whatever stands beside it */
  const signs = fields.filter(([k, v], i) => /(^| )signature$/.test(keyWords[i]) && String(v).trim()).map(([, v]) => v), isLeft = () => (!secret && !keyWords.some((w) => /^(authenticator data|client data json)$/.test(w)) && !signs.every(isKeyed)) || fields.some(([, v], i) => isPicture1(v) || ((!secret || /(^| )(signature|sign|sig)( |$)/.test(keyWords[i])) && isStrokes(v)));
  const shows = !!secret || signs.length > 0 || fields.some(([k, v]) => k === 'type' && v === 'PasswordCallback') || saysWho.some((w) => /(^| )(pass(word|wd|phrase|code)?|pwd|pin|otp|code|token|credential|assertion)$/.test(w) && !/^(refresh|csrf)/.test(w));
  const isIn = shows || (atDoor && saysWho.every((w) => new RegExp(`^(${WHO}|${WITH})$`).test(w)));
  const isOut = saysWho.every((w) => new RegExp(`^(${WITH}|refresh ?token|id token( hint)?|device( id| token)?|all( devices| sessions)?|everywhere|global|logout|post logout redirect uri|state)$`).test(w)) && (atDoor || (/log ?out$/.test(end) && !saysWho.length));
  /* WHAT GOES ALONG WITH A PASSWORD. What remembers, proves, leads on and says from where is known, and a name that nobody knows only says something. An act, and a record of the work with what is
     to become of it, are neither: they are held and named. In a business of the check a day of work that begins is of its own people, and a record is judged as any other */
  const besideIn = () => {
    const isButton = (w) => /^((.* )?(commit|submit|button|btn)|btn .*|action|op|do|log ?in|sign ?in|send|go|ok|enter|save|continue|next|then|after|also|sub|(next|sub) (action|step)|mode|step|flow|purpose|event|(op|action|btn) ?\d|acci[oó]n|a[cç][aã]o|azione|aktion|פעולה|действие|إجراء)$/.test(w.join(' '));
    /* "session[save]", "device.register": one word in the box of the sign-in is said of the sign-in, unless it is told of which record */
    const isOfBox = (l, w, v) => w.length === 1 && l.way.length > 1 && /^(create|start|open|save|keep|store|persist|register|refresh|renew|extend|end|close|submit|send|set|update|accept|confirm|link|add|switch|change)$/.test(w[0]) && !/^\d{2,}$|^[2-9]$/.test(v) && isCompanion(wordsOf(l.way.at(-2)));
    /* A field is judged by its own name: the box in which it stands excuses nothing. A button has no value, or its own words, and a form sends it so; in JSON nothing is nothing */
    /* the basket of a guest that is joined, a notice, a cache, what was seen last: a product sends it with every sign-in, and it touches nobody else */
    const isOwn1 = (w) => /^((merge|sync|transfer|restore|keep|load|join|combine|save|import|move) (my |the )?((guest|anonymous|local|old|session) )?(cart|basket|bag|wishlist|favou?rites?)|(link|switch) accounts?|(enable|allow|activate) ((push|browser|desktop|web) )?(notifications?|push)|(open|close) (popup|modal|dialog|in app|app)|(clear|reset|renew|update) cache|update last seen)$/.test(w.join(' ')) || (secret > 0 && /^((auto )?sync|renew|reset)$/.test(w.join(' ')));
    const isActing = (l) => {
      const w = wordsOf(l.name).filter((x, i) => i || !/^(btn|button|cmd|chk|cb|txt)$/.test(x)), v = String(l.value ?? '').trim(), on = isOn(l.value), bare = isForm && !v, /* an hour is of a clock, unless the other end of the stay stands beside it */ stays = /^check ?(in|out)$/.test(w.join(' ')) && (!/[T ]\d/.test(v) || ['in', 'out'].every((end) => leaves.some((x) => new RegExp(`^check ?${end}$`).test(wordsOf(x.name).join(' '))))), isDay = (w.includes('day') || stays) && (DAY.test(v) || /^(sun|mon|tues|wednes|thurs|fri|satur)day$/i.test(v));
      if (!on && !bare) return false;
      if (on && isButton(wordsOf(l.name)) && saysDeed(v)) return true;
      if (bare && !w.some((x) => isWork(one(x)) || new RegExp(`^${DAY2}$`).test(x)) && !/^(clock|punch) ?(in|out)$/.test(w.join(' '))) return false;
      if (/^update last (log ?in|sign ?in|visit|activity)$/.test(w.join(' ')) || (l.way.length === 1 && isYes(l.value) && isOwn1(w))) return false;
      /* which ones, whose, or an hour: that is told of an act, and of no wish about the sign-in */
      if (on && ((/^(auto )?sync$/.test(w.join(' ')) && !isYes(l.value)) || /^(link|connect|unlink|disconnect) \S.* accounts?$/.test(w.join(' ')) || (/^check ?out$/.test(w.join(' ')) && DAY.test(v) && !stays))) return true;
      if (isCompanion(w) || bare) return !isDay && doesIn(w);
      if (isOfBox(l, w, v)) return false;
      return actIn(l.name, l.value, isYes) || actOver({ ...l, way: l.way.filter((n, i) => i === l.way.length - 1 || !isCompanion(wordsOf(n))) }) || (isYes(l.value) && /^(newsletter|mailing list)$/.test(w.join(' '))) || (!isDay && doesIn(w)) || (isYes(l.value) && doesAbroad(l.name));
    };
    /* whoever drives, rides or answers gets work from others from the moment they say that they are there */
    const onRoad = has('driver|courier|rider|messenger|agent|technician|operator|dispatcher|vehicle|extension|queue', `${path}${leaves.filter((l) => isOn(l.value)).map((l) => line(wordsOf(l.name)).replace(/ user agent /, ' ')).join('')}`);
    const isThere = (l) => onRoad && /(^| )(statu|status|presence|availability)$/.test(wordsOf(l.name).map(one).join(' ')) && /^(online|available|ready|on[ _-]?duty|working|זמין|זמינה)$/i.test(String(l.value ?? '').trim());
    const does = place.space ? [] : leaves.filter((l) => !TELLS.test(l.name) && (isActing(l) || isThere(l)));
    const boxes = new Map();
    for (const l of leaves) if (l.way.length > 1) { const at = `${l.way.slice(0, -1).join('.')} ${l.box}`; boxes.set(at, [...(boxes.get(at) ?? []), l]); }
    const isNumbered = (l) => isOn(l.value) && (/^_?((uu|gu)?id|pk|no|num|number)$/i.test(l.name) || fieldOf(l.name).isId), isState = (l) => isOn(l.value) && /(^| )(statu|stage|done|closed|paid|open|active|role|permission|balance)$/.test(wordsOf(l.name).map(one).join(' '));
    const TOOLS = /^(device|browser|session|captcha|challenge|credential|client|app|application|platform|scope|realm|domain|connection|provider|identity|auth|sso|language|locale|timezone|country|terminal|station|printer|meta|metadata|context|info|widget|form|page|flow|attempt|experiment|variant|campaign|analytic|tracking|request|interaction|correlation|system|environment|config)$/;
    const records = [...boxes.values()].filter((list) => {
      const own1 = list[0].way.slice(0, -1).map((n) => wordsOf(n).map(one).filter((w) => !BOX.test(w)).at(-1)).filter(Boolean).at(-1) ?? '';
      if (!own1 || /^(attribute|variable|option)$/.test(own1) || TOOLS.test(own1) || !list.some(isNumbered) || list.some((l) => /pass|pwd/i.test(l.name) && isOn(l.value))) return false;
      return PARENT.test(own1) || PERSON.test(own1) || VISITOR.test(own1) ? list.some(isState) : list.some((l) => isOn(l.value) && !isNumbered(l)) || leaves.some((l) => isOn(l.value) && l.way.length > list[0].way.length && list[0].way.slice(0, -1).every((n, i) => l.way[i] === n));
    }).flat().filter((l) => isOn(l.value));
    const isEnd = (l) => /^(open(ed)?|closed?|cancell?ed|done|paid|ready|approved|rejected|declined|completed?|finished|shipped|delivered|confirmed|accepted|arrived|started|in[ _-]progress|סגור|סגורה|פתוח|פתוחה|בוצע|שולם|מבוטל)$/i.test(String(l.value).trim());
    /* the same laid flat: orderId=18&status=closed */
    const home = leaves.find((l) => isOn(l.value) && /^(pass(word|wd|phrase)?|pwd)$/.test(wordsOf(l.name).join(' ')))?.way.slice(0, -1).join('.'), flat = leaves.filter((l) => l.way.length === 1 || l.way.slice(0, -1).join('.') === home), become = flat.filter((l) => isOn(l.value) && !isCompanion(wordsOf(l.name)) && (/(^| )(statu|stage|done|closed|paid)$/.test(wordsOf(l.name).map(one).join(' ')) || (/(^| )state$/.test(wordsOf(l.name).join(' ')) && isEnd(l))));
    /* "id" alone may be whoever comes in: it is a record where what stands beside it says what became of it */
    const ABROAD1 = /^(заказ|pedido|orden|ordine|bestellung|auftrag|commande|הזמנה|קריאה|תור|משלוח|طلب)$/, ended = flat.filter((l) => isOn(l.value) && /^(статус|estado|stato|statut|סטטוס|מצב|الحالة)$/.test(wordsOf(l.name).join(' ')));
    /* the number of a till says where somebody works. What is in it, its report and its state say that it is opened or closed */
    const isTill = (l) => isOn(l.value) && /^(cash )?(register|till|drawer)( (id|no|number))?$/.test(wordsOf(l.name).join(' ')), atTill = flat.some(isTill) || has('cashier|till|register|drawer', path), isCash = (l) => isOn(l.value) && (/^(opening|closing|starting|ending|initial) (cash|float|balance|amount)$|^z ?report$/.test(wordsOf(l.name).join(' ')) || (atTill && /^(float|cash|amount|cash (count|float|amount|balance|in drawer)|counted( cash)?)$/.test(wordsOf(l.name).join(' '))));
    const till = [...flat.filter(isCash), ...(flat.some(isTill) ? [...new Set([...become.filter(isEnd), ...flat.filter((l) => (/^(mode|type|action type|state|status)$/.test(wordsOf(l.name).join(' ')) && /^(open|close)(ed|d)?$/i.test(String(l.value).trim())) || (isYes(l.value) && /^(is )?(open|close)(ed|d)?$/.test(wordsOf(l.name).join(' '))))])] : [])], foreign = ended.length ? [...flat.filter((l) => isOn(l.value) && ABROAD1.test(wordsOf(l.name).join(' '))), ...ended] : [];
    const of1 = flat.filter((l) => isOn(l.value) && ((fieldOf(l.name).isId && isWork(fieldOf(l.name).kind.split(' ').at(-1))) || (isWork(wordsOf(l.name).map(one).join(' ')) && /^\d+$/.test(String(l.value).trim())) || (/^id$/i.test(l.name) && /^\d+$/.test(String(l.value).trim()) && become.some(isEnd))));
    /* whoever leads named it with its value, as every field that is opened: a product may send it with each sign-in. What pays, sends or erases is not opened so, and no record */
    const saysAll = (l) => isButton(wordsOf(l.name)) && saysDeed(l.value), isOpened = (l) => (isNamed(l) || (place.fields ?? []).some((f) => f.trim().toLowerCase() === `${l.way.join('.')}=${String(l.value).trim()}`.toLowerCase())) && !doesBeside(l) && !has(ERASE, line(wordsOf(l.name))) && !(saysAll(l) && has(`${PAY}|${SEND}|${ERASE}|order`, line(wordsOf(l.value))));
    return [...new Set([...does.filter((l) => records.includes(l) || !isOpened(l)), ...records, ...(place.space ? [] : [...till, ...(foreign.length > ended.length ? foreign : [])]), ...(of1.length && become.length ? [...of1, ...become] : [])].map((l) => { const v = String(l.value).trim(); return `${l.way.join('.')}${(/^[\p{L}\d_-]{1,20}$/u.test(v) || saysAll(l)) && !isSecret(l) ? `=${v}` : ''}`; }))];
  };
  const comesIn = () => { const more = besideIn(); return more.length ? say(false, 'beside', { fields: more }) : say(true, 'entry'); };
  /* Where all acts share one address: one mutation, whose every word says that somebody comes in, with a password, and beside it only what is known by its name */
  if (isGraph && json && !Array.isArray(json) && !unnamed && !unclear && !asked.action && written.length === 1) {
    const w = wordsOf(written[0]), said = w.join(' '), nameIn = (l) => wordsOf(l.name).join(' '), on1 = leaves.filter((l) => isOn(l.value) && l.name !== 'operationName');
    if (/(^| )(log ?in|sign ?in|authenticate|token auth|access token create|create access token|token create|obtain token|obtain jwt)( |$)/.test(said) && w.every((x) => /^(log|in|login|sign|signin|authenticate|auth|token|access|jwt|create|obtain|get|with|by|password|credentials|email|username|phone|user|customer|admin|member|staff|account|mutation)$/.test(x))
      && (!w.some((x) => /^(create|obtain|get)$/.test(x)) || w.some((x) => /^(token|jwt)$/.test(x))) && on1.some((l) => /^(pass(word|wd|phrase)?|pwd)$/.test(nameIn(l)))) {
      if (besideIn().length) return comesIn();
      if (on1.every((l) => new RegExp(`^(${WHO}|${WITH}|pass(word|wd|phrase)?|pwd|client mutation id|device( (id|name|type|token))?|platform|(re)?captcha( token)?|otp|code|tenant( id)?|branch( id)?|shop id|time ?zone|fingerprint|user agent)$`).test(nameIn(l)))) return say(true, 'entry');
    }
  }
  if (!asked.action && !setting && comesTold && !newWord && !ofOthers && !isLeft()) {
    if (new RegExp(`^(${OUT})$`).test(end) && ['POST', 'DELETE'].includes(method) && !numbers.length && isOut) return say(true, 'entry');
    if (method === 'DELETE' && !query.length && /^(session|session current|session me)$/.test(`${end}`) && !numbers.length && /^(auth|api|v\d+|)$/.test(before) && /session$/.test(here)) return say(true, 'entry');
    if (method === 'POST' && !numbers.length) {
      if ((new RegExp(`^(${IN})$`).test(end) && isIn) || /accounts:signInWith(Password|CustomToken)$/.test(here)) return comesIn();
      if (end === 'credential' && before === 'callback') return comesIn();
      if (new RegExp(`^(${IN})$`).test(before) && /^(username|password|credential)$/.test(end) && secret) return comesIn();
      if (/^(token|refresh|refresh token)$/.test(end) && (/^(auth|oauth\d?|oauth2?|connect|v1|session|token|sanctum)$/.test(before) || keys.includes('grant_type'))) return comesIn();
      const who = keyWords.filter((w) => new RegExp(`^${WHO}$`).test(w)).length;
      if (/^sessions?$/.test(end) && (atDoor || (ROAD.test(before) && saysWho.every((w) => new RegExp(`^(${WHO}|${WITH}|pass(word|wd|phrase)?|pwd|platform|device( (id|name|type|token|info))?|(fcm|push|apns|expo|notification) ?(push )?token|app version|os( version)?|language|time ?zone)$`).test(w)))) && secret === 1 && who > 0) return comesIn();
      /* A code that came by phone or by mail and is typed: it asks for no other one, and nothing is sent. The address says that a code is proved at the way in, whoever comes is named, and
         beside them stands only what is known: a code proves a new number, a new password, an arrival and a parcel as well */
      const isWho1 = (w) => new RegExp(`^(${WHO}|(phone|mobile|cell) ?(number|no)?)$`).test(w), said1 = [...fields, ...query].map(([k, v]) => [wordsOf(k.replace(/^.*\$/, '')).join(' '), String(v ?? '').trim()]);
      const isTyped = ([w, v]) => /^(otp|code|token|pin|(otp|sms|verification|one time|login|auth) (code|token|password)|passcode)$/.test(w) && /^\d{4,8}$/.test(v);
      const isProving = /^(verify|confirm|check|validate)( (otp|code|sms|pin|login|sign ?in))?$|^(otp|code|sms|login) (verify|confirm|check|validate)$/.test(end) && !told.length && said1.filter(isTyped).length === 1 && said1.some(([w, v]) => isOn(v) && isWho1(w))
        && parts.slice(0, -1).every((p) => /^(api|rest|v ?\d+|auth|oauth\d?|identity|user|customer|account|member|admin|session|log ?in|sign ?in|otp|code|sms|phone|[a-z]{2})$/.test(line(wordsOf(p)).trim())) && (has('auth|oauth\\d?|log ?in|sign ?in', path) || (/(^| )otp( |$)/.test(`${before} ${end}`) && parts.slice(0, -1).every((p) => /^(api|v\d+|otp)$/i.test(p))));
      /* what stands beside the code, in what is sent and in the question of the address: how it came, whither it goes on, whose product it is. What it is for is said only of signing in */
      const isKnown1 = ([w, v]) => {
        if (/^type$/.test(w)) return /^(sms|email|phone|otp|magiclink|login|signin|signup)$/i.test(v);
        if (/^channel$/.test(w)) return /^(sms|whatsapp|e?mail|phone|voice|call|app|push|web)$/i.test(v);
        if (/^(purpose|reason|mode|flow)$/.test(w)) return /^(log[ _-]?in|sign[ _-]?in|auth|authentication|otp|mfa|2fa|verify)$/i.test(v);
        if (/^scope$/.test(w)) return v.split(/[ +,]+/).every((x) => /^(openid|e?mail|profile|phone|address|offline_access|login|api|web|user|\*)$/i.test(x));
        /* a short number may be that of a class or of a visit */
        if (/^session id$/.test(w)) return !/^\d{1,9}$/.test(v);
        return /^(trust|remember|keep|save) (this )?(device|browser|me)$|^(fcm|push|apns|expo|notification) ?(push )?token$|captcha|^utm |^(device|browser)( (id|name|type|token|info))?$|^(platform|country code|dial code|prefix|time ?zone|language|user agent|fingerprint|app version|step|v|version|theme|ref|source|state|nonce|prompt|code (challenge|verifier)( method)?|response (type|mode)|(redirect|return) ur[il]|tenant|branch)$/.test(w) || isWho1(w) || new RegExp(`^(${WITH})$`).test(w);
      };
      if (isProving && besideIn().length) return comesIn();
      if (isProving && said1.every((f) => !isOn(f[1]) || isTyped(f) || isKnown1(f))) return say(true, 'entry');
      if (/accounts:signInWithPhoneNumber$/.test(here) && keys.includes('sessionInfo') && keys.includes('code') && !keys.includes('idToken')) return comesIn();
      const known = keyWords.every((w) => /^(pass(word|wd|phrase)?|pwd|storefront password)$/.test(w) || new RegExp(`^(${WHO}|${WITH})$`).test(w));
      const people = has('user|customer|employee|worker|member|register|sign up|signup|create|new|add|reset|lost|forgot|change|profile|invite|confirm|rpc|rest', path) || (has('account', path) && !keys.includes('woocommerce-login-nonce'));
      if (secret === 1 && who > 0 && new RegExp(`^(${IN})$`).test(before) && /^(index|check|process|submit)$/.test(end) && parts.slice(0, -2).every((p) => DOOR.test(line(wordsOf(p)).trim()) || /^(moodle|lms|campus|learn)$/i.test(p))) return comesIn();
      if (secret === 1 && who > 0 && told.length && told.every(isToldIn) && /^(|index|main|default|home|ajax|admin ajax|process|login)$/.test(end)) return comesIn();
      if (secret === 1 && known && !people && (who >= 1 && who <= 2 || /form_type=storefront_password/.test(body ?? ''))) return comesIn();
    }
  }
  /* the person themselves, in a window of their own: a code that is sent to them is theirs */
  if (place.window && method === 'POST' && !numbers.length && !setting && !isLeft() && !has(`${ERASE}|${PAY}|register|sign up|signup|disable|enable|change|reset|user`, all) && has('auth|log ?in|sign ?in|signin|otp|mfa|2fa|two factor|challenge|passkey|webauthn|sso|saml|oidc|oauth|verify code', all)) return comesIn();

  /* what only reads, and has to send its question */
  /* unless a field of the question makes what it does not find, or the name says that it takes one or counts one */
  const makesToo = leaves.some((l) => isYes(l.value) && /^(create|insert|save|upsert|add|make|update|overwrite|delete|remove|send|notify|auto)$/.test(wordsOf(l.name)[0] ?? '')) || (!isGraph && / next .*(ticket|job|task|number|turn|order|call|item) | (visit|view|hit|click|impression|download) $| (or|and) (create|insert|add|update|lock|take) /.test(last));
  if (!asked.action && method === 'POST' && matches(place.reads)) return say(true, 'read');
  /* a question of the product's own making: a flag that is no filter, or a word that makes, stands beside what is looked for; and an act that is told has to be the question itself */
  const FILTERS = /^(include|with|without|has|have|is|in|only|show|exact|fuzzy|partial|match|case|strict|active|inactive|archived|open|closed|paid|unpaid|overdue|deleted|all|any|count|total|desc|descending|asc|ascending|reverse|distinct|unique|expand|populate|full|detailed|details|brief|compact|highlight|facets?|paginate|available|sale|featured|published|draft|mine|my|own|assigned|unassigned|urgent|vip|today|recent|nearby|global|public|private|enabled|disabled|verified|approved|pending|completed|cancell?ed|unread|new)$/;
  const besideQuestion = leaves.some((l) => {
    const w = wordsOf(l.name), v = String(l.value ?? '').trim();
    if (!w.length) return false;
    if (/^on (sale|offer|promotion|discount|stock|display|request|demand)$/.test(w.join(' '))) return false;
    if (/^(true|yes|on|y|כן)$/i.test(v)) return !FILTERS.test(w[0]) && w.at(-1) !== 'only' && !/(ed|able)$/.test(w.at(-1));
    if (v === '1') return /^(or|auto|autocreate|if|register|log|keep|remember|persist|store)$/.test(w[0]) || has(WRITES, line(w));
    return /^(create|insert|upsert|add|make|save|register)$/i.test(v) && !/^(q|s|query|text|term|search|keywords?|name|title|phrase|input|value|filter)$/.test(w.at(-1));
  });
  /* the question itself is asked, and an act or an object of changes hangs on it: { id: 18, set: { status: 'closed' } }. Inside of what is asked the names are those of columns */
  const writesToo = leaves.some((l) => isOn(l.value) && !l.way.slice(0, -1).some((n) => /^(where|filters?|query|q|search|criteria|conditions?|must|must_not|should|not|and|or|bool|terms?|match|range|domain|aggs|aggregations|sort|order|order_?by|post_filter|columns?|fields|facets?|(filter|sort)_?model|kwargs|args)$/i.test(n))
    && ((!FILTERS.test(wordsOf(l.name.replace(/^p_/, ''))[0] ?? '') && actIn(l.name, l.value, (v) => /^(true|yes|on|כן)$/i.test(v))) || actOver(l)));
  /* a list and what is done with the ticked ones share an address: the second button, or the list of acts beside it */
  const ticked = leaves.some((l) => isOn(l.value) && /^(ids?|selected|checked|chk\w*|(selected|checked|ticked|marked) (rows?|ids?|items?|records?))$/.test(wordsOf(l.name).join(' '))) || ((list) => list.length > 1 || list.some((l) => /^row$/i.test(l.name) || !/^\d{1,3}$/.test(String(l.value).trim()) || /\d$/.test(l.box ?? '')))(leaves.filter((l) => /^rows?$/i.test(l.name) && isOn(l.value))) || fields.some(([k, v]) => /^rows?\[\d*\](\[(on|id|selected|checked|ticked)\])?$/.test(k) && isOn(v));
  const ACTS3 = /^(close|open|send|save|pay|ship|deliver|confirm|complete|finish|mark|move|release|block|apply)$/, doesTicked = (w0, w = w0.length > 2 && w0[0] === 'print' && (w0[1] === 'and' || ((ACTS2.test(w0[1]) || ACTS3.test(w0[1])) && /^(selected|ticked|checked|marked|all|them)$/.test(w0.at(-1)))) ? w0.slice(w0[1] === 'and' ? 2 : 1) : w0) => (w !== w0 && isDeed(w0.join(' '))) || (w.length === 1 ? ACTS2.test(w[0]) || (ACTS3.test(w[0]) && !/^(open|apply)$/.test(w[0])) : isDeed(w.join(' ')) || ((ACTS2.test(w[0]) || ACTS3.test(w[0])) && /^(selected|ticked|checked|marked|all|them)$/.test(w.at(-1))));
  const secondButton = leaves.some((l) => {
    const w = wordsOf(l.name).filter((x, n, list) => n || list.length < 2 || !/^(btn|button)$/.test(x)), v = String(l.value ?? '').trim(), said = w.join(' ');
    if (/^((bulk|batch|mass|multi|group|selected) ?(action|operation|command|op)|bulk|with selected|action ?2)$/.test(said)) return isOn(v) && !/^(-1|none|search|filter|view|show)$/i.test(v);
    if (!ticked) return false;
    if (isOn(v) && (/^(new|target) (status|state|stage)$|^(status|state|stage) to$|^(assign|move|transfer|forward|send) to$/.test(said) || (/^(commit|submit|button|btn)$/.test(said) && doesTicked(wordsOf(v))))) return true;
    return isForm && (!v || wordsOf(v)[0] === w[0]) && doesTicked(w);
  });
  const asksItself = isGraph || told.every((t) => reads(t) || line(wordsOf(t)) === last);
  /* a name of the database's function is looked at as an address is: every word of it that nobody knows holds it */
  const asksOnly = (name) => /^(get|list|fetch|find|search|query|count) (?!.*\b(and|or|then)\b)/.test(`${wordsOf(name).join(' ')} `) && !takes(name) && judge({ method: 'GET', url: `${url.origin}/x/18/${wordsOf(name).slice(1).join('-').replace(/-by-[\w-]+$/, '').replace(/(?<=\w-)(phone|name|e?mail|address|title|text|image|photo)$/, 'details').replace(/^((all|my|open|closed|paid|unpaid|overdue|new|active|available|unread|pending|latest|recent)-)+(?=\w)/, '').replace(/^(book|claim|issue|call|message|credit|deposit|request|offer|visit|quote|order|post|record|tag|group|test|check|report|answer|seat)$/, '$1-details') || 'list'}`, type: '', body: null }, { level: 'look' }).go;
  if (!asked.action && method === 'POST' && !makesToo && !writesToo && !secondButton && asksItself) {
    const end1 = parts.at(-1) ?? '', kept = has(`${NOBODY}|saved|view|save`, path), engine = /\/(_m?search|_count|multi_search)$|\/indexes\/|\/call_kw\//.test(here);
    if (!kept && (engine || !besideQuestion) && /^(_?m?search|multi_search|_count|lookup|autocomplete|suggest(\.json)?|search_read|web_search_read|name_search|read_group|web_read_group|search_count|fields_get|get_views|has_group)$/i.test(end1)) return say(true, 'read');
    if (!kept && !besideQuestion && !numbers.length && /^filter$/i.test(end1)) return say(true, 'read');
    if (!kept && !numbers.length && /^(calculate|estimate|rates)$/i.test(end1) && has('shipping|price|pricing|rate|delivery|tax|cost', path)) return say(true, 'read');
    if (/^\/\d+\/indexes\/[^/]+\/quer(y|ies)$/.test(here)) return say(true, 'read');
    /* the terms of the shop, that its checkout shows beside the form */
    if (operations.length === 1 && operations[0] === 'MerchantPolicies' && /^\/checkouts?\//.test(here)) return say(true, 'read');
    if (/:(runQuery|batchGet|runAggregationQuery|lookup)$/.test(here) || /\.Firestore\/Listen\/channel$/.test(here)) return say(true, 'read');
    if (/^\/storage\/v1\/object\/(list|sign)\//.test(here)) return say(true, 'read');
    if (/^\/rest\/v1\/rpc\/[^/]+$/.test(here) && asksOnly(end1)) return say(true, 'read');
    if (/^\/socket\.io$/.test(here) && url.searchParams.get('transport') === 'polling' && body && body.split('\u001e').every((m) => /^([0-6](probe)?|4[01](\/[\w-]+,?)?(\{.*\})?)$/.test(m))) return say(true, 'read');
  }

  /* what is held on a real place whatever was opened */
  if (has(PAY, all) || (/ checkout /.test(all) && / complete | submit | place | confirm /.test(all)) || / checkout $/.test(path) || (/ cart | basket /.test(all) && has('checkout|place|order|confirm|finalize|complete|submit', all)) || ajax === 'checkout' || / submit for completion /.test(all)) return say(false, 'pay');
  if (has(SEND, all) || glued('forgot|resend', parts.flatMap(wordsOf)) || /^contact(-us)?$/i.test(parts.at(-1) ?? '') || fields.some(([k, v]) => k === 'form_type' && /^(contact|customer)$/.test(v))) return say(false, 'send');
  const erases = method === 'DELETE' || !!flipped || has(ERASE, `${last}${asks}`) || told.some((t) => glued('delete|trash|remove|destroy|erase|purge', wordsOf(t)));
  if (erases) return (goes || byBody) && !asked.action ? gone(goes ?? byBody) : say(false, 'erase');

  if (isGraph) {
    if (json && typeof json === 'object' && !unnamed && !writes) return say(true, 'read');
    if (!json || typeof json !== 'object' || unnamed) return say(false, 'unread');
  }
  if (place.level === 'own') {
    /* Whatever is ours goes through here: what stands in it may still pay, write to somebody, or reach another */
    const lets = (kind, more = {}) => {
      const makes = !!more.newIn, does = leaves.map(doesBeside).find(Boolean), rec = named ?? inOurs[0];
      if (strangers.length) return say(false, 'whose', { fields: strangers });
      if (does) return say(false, does);
      if (elsewhere || leaves.some((l) => moves(l, makes) || (!makes && joins(l))) || (!makes && foreign.some((e) => e.isId && isVisitor(e.kind)))) return say(false, 'write');
      if (makes && [...of.split(' '), ...act].some((w) => /^(stock|inventory|point|credit|balance|wallet|loyalty|movement|adjustment)$/.test(one(w)))) return say(false, 'write');
      /* what is kept under a name and not under a number is not made anew: saving writes over it */
      if (makes && (has('setting|config|configuration|preference|option|permission|role|parameter|feature|flag', ` ${of} `) || (act[0] === 'save' && leaves.some((l) => { const w = wordsOf(l.name).map(one); return isOn(l.value) && !String(l.value).includes(place.mark) && (/^(key|slug|handle|sku|identifier)$/.test(w.at(-1)) || w.join(' ') === 'code'); })))) return say(false, 'write');
      if (makes && !/(^| )(quote|quotation|estimate|offer|proposal|draft|template|list|wishlist)$/.test(of) && foreign.some((e) => e.isId && !isPerson(e.kind)) && leaves.some((l) => isOn(l.value) && wordsOf(l.name).some((w) => /^(qty|quantity|units?|pieces)$/.test(w)))) return say(false, 'write');
      /* what no name of a field opens: a customer who is not ours by a bare number, what everybody sees or what opens a day for all */
      if (leaves.some((l) => VISITOR.test(wordsOf(l.name).map(one).at(-1) ?? '') && /^\d+$/.test(String(l.value ?? '').trim()) && String(l.value).trim() !== '0' && isNamed(l) && !ours.some((e) => e.name === l.name))) return say(false, 'write');
      if (makes && [...of.split(' '), ...act.map(one)].some((w) => /^(transaction|journal|ledger|donation|topup|expense|salary|payroll|debit|settlement|הוצאה|הוצאות|תרומה|תרומות)$/.test(w))) return say(false, 'pay');
      if (makes && ([...of.split(' '), ...act.map(one)].some((w) => /^(coupon|promotion|webhook|script|import|undo|default|arrival|macro|rule|automation|workflow|discount)$/.test(w)) || (/^(open|start)$/.test(act[0] ?? '') && /^(day|shift|gate|register|door|till|drawer|period|season|cash|sale|line|queue)$/.test(one(act.at(-1)))))) return say(false, 'write');
      const unknown = leaves.filter((l) => !isOurPerson(l) && !keepsOnly(l, makes)), shut = unknown.filter((l) => !canOpen(l)), asked1 = unknown.filter((l) => canOpen(l) && !isNamed(l));
      const told2 = (list, whole) => ({ fields: [...new Set(list.map((l) => `${labelOf(l)}${(whole || withValue(l)) && !isSecret(l) ? `=${String(l.value ?? '').trim().slice(0, 40)}` : ''}`))] });
      if (shut.length) return say(false, 'beside', told2(shut, true));
      /* what everybody sees at once, unless it says that it is a draft */
      if (makes && SHOWN.test(of.split(' ').at(-1)) && !leaves.some((l) => /^(draft|hidden|private|unpublished|inactive|טיוטה)$/i.test(String(l.value ?? '').trim()))) return say(false, 'beside', { fields: ['no word that it is a draft'] });
      if (asked1.length) return say(false, 'field', told2(asked1));
      if (!makes && rec && !isPerson(kindOf(rec)) && !rec.customer && !ours.some((e) => isVisitor(e.kind)) && leaves.some(ofGuest)) return say(false, 'guest');
      return say(true, kind, more);
    };
    /* by its own address: nothing of another may be changed through it, neither one of its kind nor a box with a number of its own */
    if (named && !asked.action) return body !== null && !unclear && !sweeps && !staff && !foreign.some((e) => e.bare || (e.isId && same(e.kind, of)) || toldActs.some((a) => wordsOf(a).some((w) => LINKS.test(w)))) ? lets('own') : say(false, body === null || unclear ? 'unread' : 'write');
    const opened = matches(place.may) || (isGraph && writes && !unnamed && written.length === 1 && (place.may ?? []).includes(written[0]));
    /* a code by which the person of the check proves themselves in the middle of the work: it changes no record */
    if (opened && method === 'POST' && !asked.action && !numbers.length && fields.length === 1 && /^(code|pin|passcode|password|otp)$/i.test(fields[0][0].split('.').at(-1)) && has('prove|verify|confirm|unlock|sudo', path) && has('auth|code|pin|password|session|login', path)) return say(true, 'entry');
    if (opened && place.mark && pathIsMine && !url.searchParams.has('on_conflict') && !(isGraph && /\bon_?conflict\b/i.test(String(body)))) {
      /* An act that makes says so: create, add, open, or the bare name of a list. Saving makes what has no number yet. Whatever else changes something that is there */
      const many = (w) => one(w) !== w || /(ים|ות)$|^(people|staff|children|media)$/.test(w), around = parts.slice(0, -1);
      const AREA = /^(sales|objects|operations|logistics|finances|resources|records|entities|modules|services|apps)$/;
      const isList = !isGraph && !asked.action && !toldActs.length && act.length > 0 && !act.some((w) => DOES.test(w)) && !around.some((p) => /^(do|rpc|acts?|actions?|fn|functions?|ajax|commands?)$/i.test(p))
        && (many(act.at(-1)) ? around.every((p, i) => isNo(i) || isNo(i + 1) || AREA.test(p) || !many(wordsOf(p).at(-1) ?? '')) : around.every((p, i) => !isNo(i) && !kindIn(p)));
      const saves = act[0] === 'save' && !asked.action && !sentIds.some((e) => e.bare || same(e.kind, of)) && (sayNew || ours.length > 0 || !foreign.some((e) => !e.isId));
      const makes = method === 'POST' && !isNo(parts.length - 1) && toldActs.length < 2 && !act.some((w) => /^(or|update|upsert|edit|change|replace|merge|overwrite|sync|import)$/.test(w)) && (MAKES.test(act[0] ?? '') || (act.length > 1 && /^(create|add|insert|new)$/.test(act.at(-1)) && !act.slice(0, -1).some((w) => DOES.test(w))) || isList || saves);
      /* another's number may stand beside ours only when its kind is known and is not what the act is on: the worker of a call that is closed */
      const wide = asked.action || !of || acts.some((a) => wordsOf(a).some((w) => LINKS.test(w)));
      const others = foreign.filter((e) => !e.who);
      const touched = sweeps || (!makes && staff) || (makes && foreign.some((e) => e.isId && isVisitor(e.kind))) || others.some((e) => wide || e.bare || (e.unsure && !e.isId) || nouns.has(e.kind.split(' ').at(-1)) || ofTheCheck.some((m) => same(kindOf(m), e.kind)) || (!makes && e.listed && !e.isId));
      const changesOurs = [...ours, ...inPath.filter((e) => whose(e.v, e.kind))].some((e) => e.kind === of) && (inPath.length > 0 || method === 'POST');
      const within = [...ours, ...inPath].map((e) => whose(e.v, e.kind)).filter(Boolean), text = `${body}\n${fields.map(([, v]) => v).join('\n')}`;
      const marked = text.includes(place.mark) && (!Array.isArray(json) || asked.action || json.every((r) => JSON.stringify(r).includes(place.mark)));
      const more = makes ? { newIn: (came) => newIn(came, within), within: within.map((m) => ({ path: m.path, id: m.id })), names: names1st, dated, around: branches, scope: asked.scope, thing: of } : {};
      if (body === null) return under && !asked.action && (makes || changesOurs) ? lets('own', more) : say(false, 'unread');
      if (unclear) return say(false, 'unread');
      /* the first of its kind was not seen gone yet, so nobody knows that such a record can be taken away */
      const goes1 = !touched && ((makes && marked) || (!asked.action && (makes ? within.length > 0 : changesOurs)));
      if (goes1 && makes && marked) return lets('made', more).go && place.waits?.includes(what) ? say(false, 'first') : lets('made', more);
      if (goes1) return lets('own', more);
    }
  }
  /* a list of orders may be the product's own work, and then it can be opened; what buys in a shop looks the same, and is told as such */
  if (body !== null && !asked.action && has('order', all)) return say(false, 'pay', { opens: true });
  return say(false, body === null || asked.action ? 'unread' : 'write');
}

/** One message of a line that stays open (a web socket): only what listens goes out, and nothing else stands in it. */
export function frame(text) {
  if (typeof text !== 'string') return false;
  if (/^[0-6](probe)?$/.test(text) || /^4[01](\/[\w-]+,?)?(\{.*\})?$/s.test(text)) return true;
  if (/^(CONNECT|STOMP|SUBSCRIBE|UNSUBSCRIBE|DISCONNECT)\n/.test(text) || /^\n?$/.test(text)) return true;
  const LISTENS = /^(phx_join|phx_leave|heartbeat|access_token|ping|pong|connect|connection_init|subscribe|unsubscribe|sub|unsub|auth|authenticate|join|hello|presence|watch|unwatch|listen|modifyqueryset|handshake|pusher:(subscribe|unsubscribe|ping|pong))$/i;
  let said;
  try { said = JSON.parse(text.replace(/^42\d*/, '').replace(/\u001e$/, '')); } catch { return false; }
  if (Array.isArray(said)) return text.startsWith('42') ? LISTENS.test(said[0]) : said.length === 5 && LISTENS.test(said[3]);
  if (!said || typeof said !== 'object') return false;
  const keys = Object.keys(said);
  if (keys.length === 2 && said.protocol && said.version) return true;
  if (said.type === 6) return true;
  if (said.t === 'd' && ['q', 'n', 's', 'g'].includes(said.d?.a)) return true;
  const does = ['event', 'type', 'msg', 'action', 'method', 'command'].map((k) => said[k]).filter((v) => typeof v === 'string');
  const graph = said.payload?.query;
  if (typeof graph === 'string') return /^(subscribe|start)$/.test(said.type) && !/\bmutation\b/.test(graph.replace(/"(\\.|[^"\\])*"/g, ' '));
  if (/^(start|subscribe)$/.test(said.type) && said.payload?.extensions) return false;
  if (/^(stop|complete)$/.test(said.type)) return keys.every((k) => ['id', 'type'].includes(k));
  const KNOWN = ['event', 'type', 'msg', 'action', 'method', 'command', 'id', 'topic', 'payload', 'ref', 'join_ref', 'channel', 'channels', 'topics', 'room', 'data', 'identifier', 'auth', 'token', 'params', 'name', 'version', 'support', 'session', 'baseVersion', 'newVersion', 'modifications', 'sessionId', 'connectionCount', 'lastCloseReason', 'clientTs', 'maxObservedTimestamp'];
  return does.length > 0 && does.every((d) => LISTENS.test(d)) && keys.every((k) => KNOWN.includes(k));
}

/** One address behind which every act of a product stands: a name of it opens all of them, so it is not opened. */
const EVERYTHING = /\/(graphql|gql|livewire\/update|livewire\/message.*|json-?rpc|rpc|trpc|api|admin-(ajax|post)\.php|run_sql|_actions?)\/?$/i;

/** A call that only reads although it is sent as if it saved: the last word of its address has to say so, or nothing in it pays, sends or erases. The words of `--reads`. */
export function notAReading(entry) {
  const closed = closedForGood(entry), last = entry.split(/[ /]/).at(-1).replace(/([a-z])([A-Z])/g, '$1-$2');
  return closed && closed !== 'everything' && /(^|[-_.])(get|list|fetch|load|data|table|grid|page|report|export|preview|check|validate|search|query|filter|find|count|summary|stats?|options)([-_.]|$)/i.test(last) ? null : closed;
}

/** What stays closed on a real place, also when somebody wants to open it: 'pay', 'send', 'erase', 'everything', or null. The words of `--may` and `--reads`. */
export function closedForGood(entry) {
  const [method, path] = entry.includes(' ') ? entry.split(' ') : ['POST', '/graphql'];
  if (entry.includes(' ') && EVERYTHING.test(path)) return 'everything';
  const body = entry.includes(' ') ? '{"a":1}' : JSON.stringify({ query: `mutation { ${entry} }` });
  const { kind, opens } = judge({ method, url: `https://x.example${path.replaceAll('*', '1')}`, type: 'application/json', body }, { level: 'look' });
  return ['pay', 'send', 'erase'].includes(kind) && !opens ? kind : null;
}
