// The command line of the tester's hands. Nothing here reads a file or starts a program.
export class UsageError extends Error { name = 'UsageError'; }

const NAME = /^[a-z][a-z0-9-]{0,31}$/;
const JOB = /^[a-z0-9][a-z0-9-]{0,31}$/;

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
  trace: { words: ['words'], optional: true, flags: ['on', 'as', 'again', 'more', 'seconds'] },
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
  roam: { words: [], flags: ['most', 'sizes', 'beside'], switches: ['more'] }
};
/* of which check the member is: needed only when two that run at once, from one folder, have the same name */
for (const spec of Object.values(HANDS)) if (!spec.nobody && !spec.flags?.includes('run')) spec.flags = [...(spec.flags ?? []), 'run'];

export const HELP = `For whoever leads:
  open <member> --run <folder> --address <url> --device phone|tablet|computer|large
       [--also <url>]... [--state <file>] [--hands keyboard|finger] [--zoom 200] [--lang he-IL] [--dark]
       [--files <folder the person may attach from>] [--most 4]    (in a real place 2)
       over all runs as many browsers as the memory carries (UX_AUDIT_BROWSERS=N says); who did not move for ten minutes may sleep, and wakes at the next command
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
  trace <member> "<words of a record>" --on "/a, /b, /c"
       [--as desk,owner]                       what each address shows of one record, to this member and to others who are in: its row, the numbers, the buttons. It only opens pages
       [--again <n>]                           table n once more, after an act: only what is different since, and what still stands as it was
       --more <n>                              with either: goes on where table n stopped, when a command's time was over
       [--seconds 45]                          with either: how long one command may take
  close <member> | close --all | list          --all: whoever came in from this folder; with --run <folder>, those of one check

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
      if (flag === 'also') (out.also ??= []).push(value);
      else out[flag] = value;
    } else words.push(rest[i]);
  }
  if (command === 'close' && out.all) return words.length ? bad('close --all takes no name') : out;
  if (!spec.nobody) {
    out.member = words.shift() ?? '';
    if (!NAME.test(out.member)) bad(`${command} needs a member name: small letters, digits and "-"`);
  }
  const most = spec.words.length;
  const least = spec.optional ? 0 : spec.least ?? most;
  if (words.length < least || words.length > most) bad(`${command} takes ${spec.words.join(', ') || 'nothing more'} (in quotes when it holds a space)`);
  words.forEach((w, i) => { out[spec.words[i]] = w; });
  const one = (name, list, value = out[name]) => (list.includes(value) ? value : bad(`${command}: ${name} is one of ${list.join('|')}`));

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
  if (command === 'scroll') one('way', ['up', 'down']);
  if (command === 'net') one('way', ['off', 'on']);
  if (command === 'answer') one('way', ['ok', 'cancel']);
  if (command === 'end') one('how', ENDS);
  if (command === 'wait') out.seconds = whole('seconds', out.seconds, 1, 30);
  return out;
}
