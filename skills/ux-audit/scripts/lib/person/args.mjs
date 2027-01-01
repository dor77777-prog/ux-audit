// The command line of the tester's hands. Nothing here reads a file or starts a program.
export class UsageError extends Error { name = 'UsageError'; }

const NAME = /^[a-z][a-z0-9-]{0,31}$/;
const JOB = /^[a-z0-9][a-z0-9-]{0,31}$/;

/** What an act does to a record, for the routes: `note` only writes on it, `move` changes where, when or whose it is. */
export const KINDS = ['make', 'note', 'move', 'money', 'answer', 'undo', 'end'];

export const DEVICES = {
  phone: { width: 390, height: 844, scale: 1.75, touch: true },
  tablet: { width: 820, height: 1180, scale: 1.25, touch: true },
  computer: { width: 1440, height: 900, scale: 1, touch: false },
  large: { width: 1920, height: 1080, scale: 0.78, touch: false }
};

/** What a person who plays may say; the guard lets these through and no others. */
export const TESTER = ['job', 'look', 'press', 'sign', 'type', 'key', 'scroll', 'back', 'wait', 'net', 'turn', 'reload', 'answer', 'choose', 'note', 'end'];
export const ENDS = ['done', 'hard', 'gaveup'];

export const HANDS = {
  open: { words: [], flags: ['run', 'address', 'device', 'also', 'state', 'hands', 'zoom', 'lang', 'files', 'most', 'moves', 'wrong', 'gate-from-env'], switches: ['dark', 'window'] },
  state: { words: [], flags: ['save'] },
  'fill-secret': { words: [], flags: ['from-env', 'made'], switches: ['pad'] },
  record: { words: [], flags: [], switches: ['json'] },
  close: { words: [], flags: ['run'], switches: ['all'] },
  list: { nobody: true, words: [], flags: [] },
  strip: { words: ['job'], flags: [] },
  sift: { words: [], flags: ['rows', 'search', 'most', 'again', 'more'] },
  probe: { words: [], flags: ['send', 'open', 'fields', 'most', 'more', 'seconds'] },
  drive: { words: [], flags: ['on', 'only', 'most', 'more', 'seconds'], switches: ['last'] },
  trace: { words: ['words'], optional: true, flags: ['on', 'as', 'again', 'more', 'seconds'] },
  learn: { words: ['name'], flags: ['kind', 'on', 'press', 'fill', 'after'], switches: ['by-hand', 'done', 'forget'] },
  walk: { words: [], flags: ['routes', 'on', 'seconds'], switches: ['more'] },
  meet: { words: [], flags: ['with', 'on', 'does', 'then', 'list', 'most', 'more', 'seconds'] },
  job: { words: ['job'], flags: ['moves', 'wrong'] },
  look: { words: [] },
  press: { words: ['words'], optional: true, flags: ['at'], switches: ['twice'] },
  sign: { words: ['words'], optional: true, flags: ['at'] },
  type: { words: ['text'], free: true },
  key: { words: ['key', 'times'], least: 1 },
  scroll: { words: ['way'] },
  back: { words: [] },
  wait: { words: ['seconds'] },
  net: { words: ['way'] },
  turn: { words: [] },
  reload: { words: [] },
  answer: { words: ['way', 'text'], least: 1, free: true },
  choose: { words: ['what'], free: true },
  note: { words: ['note'], free: true },
  end: { words: ['how', 'sentence'], free: true },
  tally: { words: [], flags: ['on', 'most', 'more'] },
  roam: { words: [], flags: ['most', 'sizes', 'beside'], switches: ['more'] }
};
/* of which check the member is: needed only when two that run at once, from one folder, have the same name */
for (const spec of Object.values(HANDS)) if (!spec.nobody && !spec.flags?.includes('run')) spec.flags = [...(spec.flags ?? []), 'run'];

export const HELP = `For whoever leads:
  open <member> --run <folder> --address <url> --device phone|tablet|computer|large
       [--also <url>]... [--state <file>] [--hands keyboard|finger] [--zoom 200] [--lang he-IL] [--dark]
       [--files <folder the person may attach from>] [--most N]    (in a real place 2 at the most)
       over all runs as many browsers as the memory carries (UX_AUDIT_BROWSERS=N says); whoever finds none free stands in a line, and the first in it comes in first; who did not move for a minute and a half may sleep when a seat is needed (ten minutes, where something typed stands there), and wakes at the next command
       [--gate-from-env NAME]                  the whole site stands behind the password window of the browser: the variable NAME holds "name:password", and it goes to this address alone
       [--window]                              on the screen of the computer, for the person to come in by themselves (then: state, close)
       [--moves 40] [--wrong 4]                the patience of this person for one job; whoever plays cannot say more
  state <member> --save <file>                 the signed-in state, for this user alone
  fill-secret <member> --from-env <NAME>       into the field that has the cursor
  fill-secret <member> --made <name>           the password that the tool made up for this person of the check, always the same in this run
       [--pad]                                 with either: not into a field. The buttons of a pad are pressed one after the other, and nothing says which
  record <member> [--json]                     every move, what the page said behind the scenes, and the files that the product made (kept in RUN/files)
  strip <member> <job>                         the pictures of a job in one row
  sift <member> [--rows "words of one row"] [--search "word"] [--most 60]
                                               the list on the page held against itself: every filter, order, number and page of it, alone and by twos. A table comes back
       sift <member> --again <n>               the steps of table n once more, after something was changed: which rows came and left, which numbers moved
       sift <member> --more <n>                goes on with table n, where the time of one command was too short
  probe <member> --send "Save"                 the form that stands there, filled so that it would go through: one other value at a time in each field, sent, and what came of it.
       [--fields "price, until"] [--most 40]   It really sends, up to forty times: in a place for trying alone. No picture is looked at, and a table comes back
       [--open "New customer"]                 what has the form again after the page is loaded anew, where it stands in a window: a button, or "words of its row > Edit"
  drive <member> [--only "Close, Note"] [--most 60]
                                               the record or the screen that stands there, of the check's own: every control of it used, one after the other, by a press and by the
                                               keyboard, done and undone, and what opens left by each way out. After each the page is loaded anew: is it kept as it was shown?
       [--on "/orders/7, /orders/8"]           these records, one after the other as they are used up: then what deletes is used too
       [--last]                                what deletes is used too, last of all, on the one record. In a place for trying alone. A table comes back
       drive <member> --more <n>               goes on with table n
  trace <member> "<words of a record>" --on "/a, /b, /c"
       [--as desk,owner]                       what each address shows of one record, to this member and to others who are in: its row, the numbers, the buttons. It only opens pages
       [--again <n>]                           table n once more, after an act: only what is different since, and what still stands as it was
       --more <n>                              with either: goes on where table n stopped, when a command's time was over
       [--seconds 45]                          with either: how long one command may take
  meet <member> --with <member> --on "/orders/7, /orders/8, /orders/9"
                                               two on one record: --with changes it while the first has it open, and then the first does each act that stands on the old page. What came
                                               of it is loaded anew by both. It really closes and deletes: records of the check, in a place for trying alone. More records, more is tried
       [--does "Close order, Save"]            what --with does. Without it, by itself: first what changes the record, and last what ends it
       [--then "Save, Add a line"]             what the first does after it, by the words of buttons and fields. Without it, everything
       [--list "/orders"] [--most 30]          the page with a row of each record; without it, the one on which the first stands. And how many times two acts meet
       --more <n> [--on "/orders/10"]          goes on where table n stopped, also with more records
  learn <member> <name> --kind make --on "/orders/new" --press "Save" [--fill "Day=+1"]
                                               one act of this role, for the routes: done once by the words of its button, in a form with ordinary values, and once more on another
                                               record. Only what comes the same is kept (RUN/acts.json). The first is the one that makes a record; for each of the others a fresh one is made
       [--kind make|note|move|money|answer|undo|end]   note: it only writes on the record; move: it changes where, when or whose it is
       [--press "Close" --press "Yes, close"]  more presses, one after the other: what the first opens, the next one sends
       [--fill "Worker=Noa"]                   a value that matters: a choice by its words, yes for a tick, +2 for a day after today, "Note=" for nothing in it. Everything else gets an ordinary one
       [--after "approve, cancel"]             what has to be done with a new record before this can be
       [--on "/orders"]                        the list in whose row the button stands, where it is not on the page of the record
       --by-hand, and later --done             instead of --press: what this member does between the two commands is the act
       --forget                                it is taken out again. An act that two roles can do has one name, and each of them teaches it
  walk <member>,<member> --routes 1-20         the routes of audit.mjs routes, played by itself by those who are in, one of each role: after each act every place that shows the record
                                               is read and held against the others. A table comes back. Said again, or with --more, it goes on. In a place for trying alone
       [--on "/orders, /mine"]                 more pages that show the record, beside those that these members saw
  close <member> | close --all | list          --all: whoever came in from this folder; with --run <folder>, those of one check

  tally <member> [--on "/a, /b"] [--most 60] [--more n]
       every number that stands on a link ("Open 8") against the rows that the link opens, over all their pages, and every filter link in a row against the list that
       it leads to. From the page where the member stands, and --on, or what roam walked over before. It only opens pages, in tabs of its own
  roam <member> [--most 80] [--sizes computer,phone] [--more]
                                               by itself over every page that this member reaches by links: it opens and never presses,
                                               and tells the signs of a fault. --more goes on where it stopped. Not in a real place
  roam <member> --beside <member>              the pages that only one of the two reaches, after each was roamed

Two checks at once on one computer do not meet: a command finds the member that came in from the folder it is given in.
Where that is not enough, every command takes --run <folder> before the member's name.

For the person who plays:
  job <member> <name> [--moves 40] [--wrong 4]
  look <member>
  press <member> "<words that are seen>"  |  press <member> --at <x>,<y>
       [--twice]                               two quick presses, the second before the answer: one move
  sign <member> "<words beside the box>"  |  sign <member> --at <x>,<y>
                                               draws your signature in the box that stands there: one move
  type <member> "<text>" [--over]              into the field that has the cursor; --over marks what is there and types over it
  key <member> Tab|Shift+Tab|Enter|Space|Escape|Backspace|ArrowUp|ArrowDown|ArrowLeft|ArrowRight|PageUp|PageDown|Home|End|SelectAll [times]
                                               the same key up to 10 times in a row: one move, one picture at the end
  scroll <member> up|down | back <member> | reload <member> | turn <member> | wait <member> <seconds> | net <member> off|on
  answer <member> ok|cancel ["<text>"]         a window of the system
  choose <member> "<option or file name>"      an open list, or a field that asks for a file
  note <member> "<expected; got>"              a wrong turn
  end <member> ${ENDS.join('|')} "<one sentence>"`;

const bad = (message) => { throw new UsageError(message); };
/** What the list says of one command alone: each of its lines, and what stands further in below it. */
export function helpOf(command) {
  const lines = HELP.split('\n'), out = [], begins = new RegExp(`(^ {2}|\\| )${command}( [<-]| \\||$| {3})`);
  let its = false;
  for (const line of lines) {
    if (/^ {2}\S/.test(line)) its = begins.test(line); else if (!/^ {7}/.test(line)) its = false;
    if (its) out.push(line);
  }
  return Object.hasOwn(HANDS, command ?? '') && out.length ? out.join('\n') : HELP;
}
/** The text for somebody who asks, or null. What a person types or says is theirs, also where it reads "--help". */
export function helpFor([command, ...rest]) {
  if (command === undefined || ['--help', '-h', 'help'].includes(command)) return HELP;
  return rest.includes('--help') && (!HANDS[command]?.free || rest[0] === '--help') ? helpOf(command) : null;
}
const whole = (flag, value, least, most) => (/^\d+$/.test(value ?? '') && +value >= least && +value <= most ? +value : bad(`--${flag}: a number from ${least} to ${most}`));

/** How much a person bears in one job, where it was said. */
function patience(out) {
  for (const name of ['moves', 'wrong']) if (out[name] !== undefined) out[name] = whole(name, out[name], 1, 999);
}
/** The person's own is the most; without it, what was said for the job, or what is usual. */
export const allowed = (own, asked, usual) => Math.min(own ?? Infinity, asked ?? own ?? usual);

export function parse(argv) {
  const [command, ...rest] = argv;
  if (!Object.hasOwn(HANDS, command ?? '')) bad(`unknown command: ${command ?? '(none)'}\n${HELP}`);
  const spec = HANDS[command];
  const out = { command };
  const words = [];
  /* what a person types is taken as it is; only a last "--over" after it is meant for the tool */
  if (command === 'type' && rest.length >= 3 && rest.at(-1) === '--over') { rest.pop(); out.over = true; }
  for (let i = 0; i < rest.length; i += 1) {
    /* after the member's name, what a person writes is taken as it is, also when it begins with two dashes */
    if (rest[i].startsWith('--') && !(spec.free && words.length > 0)) {
      const flag = rest[i].slice(2);
      if (spec.switches?.includes(flag)) { out[flag] = true; continue; }
      const value = rest[++i];
      if (!spec.flags?.includes(flag) || value === undefined) bad(`${command} does not take --${flag} like this`);
      if (flag === 'also' || (command === 'learn' && ['press', 'fill'].includes(flag))) (out[flag] ??= []).push(value);
      else out[flag] = value;
    } else words.push(rest[i]);
  }
  if (command === 'close' && out.all) return words.length ? bad('close --all takes no name') : out;
  if (command === 'walk') { out.members = (words[0] ?? '').split(',').map((x) => x.trim()).filter(Boolean); for (const name of out.members) if (!NAME.test(name)) bad(`walk needs the names of members, with a comma between: ${name} is none`); words[0] = out.members[0] ?? ''; }
  if (!spec.nobody) {
    out.member = words.shift() ?? '';
    if (!NAME.test(out.member)) bad(`${command} needs a member name: small letters, digits and "-"`);
  }
  const most = spec.words.length;
  const least = spec.optional ? 0 : spec.least ?? most;
  if (words.length < least || words.length > most) bad(`${command} takes ${spec.words.join(', ') || 'nothing more'} (in quotes when it holds a space)`);
  words.forEach((w, i) => { out[spec.words[i]] = w; });
  const one = (name, list, value = out[name]) => (list.includes(value) ? value : bad(`${command}: ${name} is one of ${list.join('|')}`));

  if (command === 'tally') {
    if (out.most !== undefined) out.most = whole('most', out.most, 1, 300);
    if (out.more !== undefined) out.more = whole('more', out.more, 1, 9999);
    if (out.on !== undefined) out.on = out.on.split(',').map((x) => x.trim()).filter(Boolean);
  }
  if (command === 'roam') {
    if (out.most !== undefined) out.most = whole('most', out.most, 1, 500);
    if (out.sizes !== undefined && !out.sizes.split(',').every((size) => Object.hasOwn(DEVICES, size))) bad(`--sizes: of ${Object.keys(DEVICES).join(', ')}, with a comma between`);
    if (out.beside !== undefined && !NAME.test(out.beside)) bad('--beside needs the name of a member');
  }

  if (command === 'open') {
    if (!out.run) bad('open needs --run <folder>');
    if (!out.address) bad('open needs --address <url>');
    one('device', Object.keys(DEVICES));
    if (out.hands) one('hands', ['keyboard', 'finger']);
    if (out['gate-from-env'] !== undefined && !/^[A-Za-z_][A-Za-z0-9_]*$/.test(out['gate-from-env'])) bad('--gate-from-env takes the name of a variable, and never the password itself');
    out.also ??= [];
    out.zoom = out.zoom === undefined ? 100 : whole('zoom', out.zoom, 100, 400);
    if (out.most !== undefined) out.most = whole('most', out.most, 1, 16);
    patience(out);
    if (out.lang && !/^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(out.lang)) bad('--lang looks like he-IL');
  }
  if (command === 'state' && !out.save) bad('state needs --save <file>');
  if (command === 'sift') {
    if (out.again !== undefined && out.more !== undefined) bad('sift takes one of --again and --more');
    for (const name of ['again', 'more']) if (out[name] !== undefined) out[name] = whole(name, out[name], 1, 9999);
    if (out.again === undefined && out.more === undefined) out.most = out.most === undefined ? 60 : whole('most', out.most, 1, 200);
  }
  if (command === 'fill-secret') {
    if ((out['from-env'] === undefined) === (out.made === undefined)) bad('fill-secret needs --from-env <NAME>, or --made <name>');
    if (out.made === undefined ? !/^[A-Za-z_][A-Za-z0-9_]*$/.test(out['from-env']) : !NAME.test(out.made)) bad(out.made === undefined ? 'fill-secret needs --from-env <NAME>' : '--made: whose password it is, a name of small letters, digits and "-", and never a password');
  }
  if ((command === 'job' || command === 'strip') && !JOB.test(out.job)) bad('a job is named with small letters, digits and "-"');
  if (command === 'job') patience(out);
  if (command === 'press' || command === 'sign') {
    if ((out.at === undefined) === (out.words === undefined)) bad(`${command} takes "<words>" or --at <x>,<y>`);
    if (out.at !== undefined) {
      const point = /^(\d{1,5}),(\d{1,5})$/.exec(out.at) ?? bad('--at takes <x>,<y>: a point of the last picture');
      out.at = { x: +point[1], y: +point[2] };
    } else if (!out.words.trim()) bad(`${command}: no words`);
  }
  if (command === 'key' && out.times !== undefined) out.times = /^([1-9]|10)$/.test(out.times) ? +out.times : bad('key: how many times, from 1 to 10');
  if (command === 'probe' || command === 'trace') {
    for (const name of ['more', 'again']) if (out[name] !== undefined) out[name] = whole(name, out[name], 1, 9999);
    if (out.seconds !== undefined) out.seconds = whole('seconds', out.seconds, 10, 45);
    if (out.most !== undefined) out.most = whole('most', out.most, 1, 200);
    const list = (text) => text?.split(',').map((x) => x.trim()).filter(Boolean);
    for (const name of ['fields', 'on', 'as']) if (out[name] !== undefined) out[name] = list(out[name]);
    if (command === 'probe' && !out.more && !out.send?.trim()) bad('probe needs --send "<the words of the button that sends the form>"');
    if (command === 'trace' && !out.more && !out.again && !(out.words?.trim() && out.on?.length)) bad('trace needs "<words of a record>" and --on "/a, /b"');
    for (const name of out.as ?? []) if (!NAME.test(name)) bad(`--as takes names of members: ${name}`);
  }
  if (command === 'drive') {
    for (const [name, least, most] of [['more', 1, 9999], ['seconds', 10, 45], ['most', 1, 300]]) if (out[name] !== undefined) out[name] = whole(name, out[name], least, most);
    for (const name of ['on', 'only']) if (out[name] !== undefined) { out[name] = out[name].split(',').map((x) => x.trim()).filter(Boolean); if (!out[name].length) bad(`--${name}: nothing is named`); }
    if (out.more !== undefined && (out.on || out.only || out.last)) bad('--more goes on with a table as it was begun: without --on, --only and --last');
  }
  if (command === 'learn') {
    out.byHand = out['by-hand'];
    if (!NAME.test(out.name)) bad('learn needs a name for the act: small letters, digits and "-"');
    if (out.after !== undefined) out.after = out.after.split(',').map((x) => x.trim()).filter(Boolean);
    if (out.forget) return out;
    if (!out.done && !out.byHand && !out.press) bad('learn needs --press "<the words of the button>", or --by-hand');
    if (!out.done) { if (out.kind === undefined) bad('learn needs --kind'); if (!KINDS.includes(out.kind)) bad(`--kind: ${KINDS.slice(0, -1).join(', ')} or ${KINDS.at(-1)}`); }
    if (out.kind === 'make' && out.press && !out.on) bad('an act that makes a record is learned from the page of its form: --on "/orders/new"');
  }
  if (command === 'walk') {
    if (out.seconds !== undefined) out.seconds = whole('seconds', out.seconds, 20, 45);
    if (out.on !== undefined) out.on = out.on.split(',').map((x) => x.trim()).filter(Boolean);
    if (!out.routes && !out.more) bad('walk needs --routes 1-20: audit.mjs routes deals them');
    if (out.routes !== undefined) out.routes = out.routes.split(',').flatMap((part) => { const [, a, b = a] = /^\s*(\d{1,4})(?:-(\d{1,4}))?\s*$/.exec(part) ?? bad('--routes: numbers of routes, 1-20 or 3,7'); return +b < +a ? bad(`--routes: ${part.trim()} ends before it begins`) : Array.from({ length: +b - +a + 1 }, (_, i) => +a + i); });
  }
  if (command === 'meet') {
    const list = (text) => text?.split(',').map((x) => x.trim()).filter(Boolean);
    if (out.more !== undefined) out.more = whole('more', out.more, 1, 9999);
    if (out.seconds !== undefined) out.seconds = whole('seconds', out.seconds, 20, 45);
    if (out.most !== undefined) out.most = whole('most', out.most, 1, 200);
    for (const name of ['on', 'does', 'then']) if (out[name] !== undefined) out[name] = list(out[name]);
    if (!out.more && !(NAME.test(out.with ?? '') && out.on?.length)) bad('meet needs --with <member> and --on "/orders/7, /orders/8"');
    if (out.more && (out.with || out.does || out.then)) bad('meet --more goes on with what was asked: it takes only --on, for more records');
  }
  if (command === 'scroll') one('way', ['up', 'down']);
  if (command === 'net') one('way', ['off', 'on']);
  if (command === 'answer') one('way', ['ok', 'cancel']);
  if (command === 'end') one('how', ENDS);
  if (command === 'wait') out.seconds = whole('seconds', out.seconds, 1, 30);
  return out;
}
