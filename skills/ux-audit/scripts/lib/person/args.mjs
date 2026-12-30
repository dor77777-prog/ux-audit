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
export const TESTER = ['job', 'look', 'press', 'type', 'key', 'scroll', 'back', 'wait', 'net', 'turn', 'reload', 'answer', 'choose', 'note', 'end'];
export const ENDS = ['done', 'hard', 'gaveup'];

export const HANDS = {
  open: { words: [], flags: ['run', 'address', 'device', 'also', 'state', 'hands', 'zoom', 'lang', 'files', 'most', 'moves', 'wrong', 'gate-from-env'], switches: ['dark', 'window'] },
  state: { words: [], flags: ['save'] },
  'fill-secret': { words: [], flags: ['from-env', 'made'] },
  record: { words: [], flags: [], switches: ['json'] },
  close: { words: [], flags: ['run'], switches: ['all'] },
  list: { nobody: true, words: [], flags: [] },
  strip: { words: ['job'], flags: [] },
  job: { words: ['job'], flags: ['moves', 'wrong'] },
  look: { words: [] },
  press: { words: ['words'], optional: true, flags: ['at'], switches: ['twice'] },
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
  end: { words: ['how', 'sentence'], free: true }
};
/* of which check the member is: needed only when two that run at once, from one folder, have the same name */
for (const spec of Object.values(HANDS)) if (!spec.nobody && !spec.flags?.includes('run')) spec.flags = [...(spec.flags ?? []), 'run'];

export const HELP = `For whoever leads:
  open <member> --run <folder> --address <url> --device phone|tablet|computer|large
       [--also <url>]... [--state <file>] [--hands keyboard|finger] [--zoom 200] [--lang he-IL] [--dark]
       [--files <folder the person may attach from>] [--most 4]    (in a real place 2)
       [--gate-from-env NAME]                  the whole site stands behind the password window of the browser: the variable NAME holds "name:password", and it goes to this address alone
       [--window]                              on the screen of the computer, for the person to come in by themselves (then: state, close)
       [--moves 40] [--wrong 4]                the patience of this person for one job; whoever plays cannot say more
  state <member> --save <file>                 the signed-in state, for this user alone
  fill-secret <member> --from-env <NAME>       into the field that has the cursor
  fill-secret <member> --made <name>           the password that the tool made up for this person of the check, always the same in this run
  record <member> [--json]                     every move, and what the page said behind the scenes
  strip <member> <job>                         the pictures of a job in one row
  close <member> | close --all | list          --all: whoever came in from this folder; with --run <folder>, those of one check

Two checks at once on one computer do not meet: a command finds the member that came in from the folder it is given in.
Where that is not enough, every command takes --run <folder> before the member's name.

For the person who plays:
  job <member> <name> [--moves 40] [--wrong 4]
  look <member>
  press <member> "<words that are seen>"  |  press <member> --at <x>,<y>
       [--twice]                               two quick presses, the second before the answer: one move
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
  if (command === 'fill-secret') {
    if ((out['from-env'] === undefined) === (out.made === undefined)) bad('fill-secret needs --from-env <NAME>, or --made <name>');
    if (out.made === undefined ? !/^[A-Za-z_][A-Za-z0-9_]*$/.test(out['from-env']) : !NAME.test(out.made)) bad(out.made === undefined ? 'fill-secret needs --from-env <NAME>' : '--made: whose password it is, a name of small letters, digits and "-", and never a password');
  }
  if ((command === 'job' || command === 'strip') && !JOB.test(out.job)) bad('a job is named with small letters, digits and "-"');
  if (command === 'job') patience(out);
  if (command === 'press') {
    if ((out.at === undefined) === (out.words === undefined)) bad('press takes "<words>" or --at <x>,<y>');
    if (out.at !== undefined) {
      const point = /^(\d{1,5}),(\d{1,5})$/.exec(out.at) ?? bad('--at takes <x>,<y>: a point of the last picture');
      out.at = { x: +point[1], y: +point[2] };
    } else if (!out.words.trim()) bad('press: no words');
  }
  if (command === 'key' && out.times !== undefined) out.times = /^([1-9]|10)$/.test(out.times) ? +out.times : bad('key: how many times, from 1 to 10');
  if (command === 'scroll') one('way', ['up', 'down']);
  if (command === 'net') one('way', ['off', 'on']);
  if (command === 'answer') one('way', ['ok', 'cancel']);
  if (command === 'end') one('how', ENDS);
  if (command === 'wait') out.seconds = whole('seconds', out.seconds, 1, 30);
  return out;
}
