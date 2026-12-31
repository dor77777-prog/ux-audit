// One way, walked without a model: through the hands that the person had, one command for each act, and with eyes that read the screen between them.
import { execFile, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { act as handsAct, readFocus, readWords } from '../../../ux-audit/scripts/lib/person/page.mjs';
import { decode } from '../../../ux-audit/scripts/lib/person/png.mjs';
import { home, memberFile, readJson, recordOf } from '../../../ux-audit/scripts/lib/person/store.mjs';
import { runTool } from '../../../ux-audit/scripts/lib/person/tool.mjs';
import { paceOf } from '../../../ux-audit/scripts/lib/real.mjs';
import { findWords } from '../../../ux-audit/scripts/lib/person/words.mjs';
import { patchOf, samePatch } from '../../../ux-audit/scripts/lib/ways.mjs';
import { again, ears, eyeOf, inside as looks, look, passing, queues } from './eyes.mjs';
import { errorOf, placeKey, plain } from './facts.mjs';
import { isMade, stepOf } from './steps.mjs';

const PERSON = fileURLToPath(new URL('../../../ux-audit/scripts/person.mjs', import.meta.url));
/** How far from where the person pressed one of several of the same name may stand, and be the one that they meant. */
const NEAR = 48;
const TABS = 12, SCREENS = 8;
/** How long a step of a round waits for its own to come up, and for the words that prove it. */
const FINDS = 10_000, PROVES = 20_000;
/** How long after their last act that could send a person of a round stays, so that what goes out late is read. */
const LATE = 6000;

/** The variable from which a hidden text comes: it is never written in a way. */
export const variableOf = (id, step) => `GUARD_${id}_${step}`.toUpperCase().replace(/[^A-Z0-9]/g, '_');

function person(cwd, ...args) {
  return new Promise((done) => {
    execFile(process.execPath, [PERSON, ...args], { cwd, timeout: 75_000, maxBuffer: 16 * 1024 * 1024, windowsHide: true, encoding: 'utf8' }, (error, stdout, stderr) => done({ ok: !error, out: `${stdout}${stderr}`.trim() }));
  });
}

const inside = new Map();
/** For a stop in the middle: whoever is still in comes out. */
export function comeOut() {
  for (const { run, id } of inside.values()) if (readJson(memberFile(id, run))) spawnSync(process.execPath, [PERSON, 'close', '--run', run, id], { cwd: run, windowsHide: true, timeout: 20_000 });
  inside.clear();
}

let codes = 0;
/** Asks the page of a member, beside the hands. Null when it does not answer. */
async function ask(who, fn, what, fns) {
  // the hands may have closed the browser by themselves
  if (!who) return null;
  const cwd = path.join(home(), 'work', who.session), name = `eyes-${process.pid}-${codes += 1}.js`, file = path.join(cwd, name);
  const body = `async page => (${fn})(page, ${JSON.stringify(what)}, { ${Object.entries(fns).map(([k, f]) => `${k}: ${f}`).join(', ')} })`;
  writeFileSync(file, body, { mode: 0o600 });
  try {
    const said = await runTool([`-s=${who.session}`, '--raw', 'run-code', `--filename=${name}`], { cwd, timeout: 90_000 });
    if (said.failed) return null;
    return JSON.parse(said.out);
  } catch { return null; } finally { rmSync(file, { force: true }); }
}

/** A whole picture as 96 by 96 squares, each as dark as it is. */
function printOf(file) {
  const { width, height, data } = decode(readFileSync(file)), SIDE = 96, sum = new Float64Array(SIDE * SIDE), many = new Float64Array(SIDE * SIDE);
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
    const cell = Math.floor((y * SIDE) / height) * SIDE + Math.floor((x * SIDE) / width), at = (y * width + x) * 4;
    sum[cell] += (data[at] + data[at + 1] + data[at + 2]) / 3;
    many[cell] += 1;
  }
  return Buffer.from(sum.map((v, i) => v / Math.max(1, many[i]))).toString('base64');
}

/**
 * Walks a way at a place. A step that was learned is found by what it is; one that was not is found as the person found it, and what stood there is told in `target`.
 * `origins`: where the product stands now, in the order in which the way knew it. `states`: the file that lets a member in. `watch`: the steps whose picture is compared.
 * The way of a round (`lib/steps.mjs`) was written by hand: it proves each step by words, reads nothing anew at the end, and keeps the state of whoever came in, because many products give a new one each time.
 * `there`: the round is played inside a business of the check in a living system (`lib/living.mjs`): { home, save, leaks }. Nobody is in before the product showed its name, and what the hold stopped is told as that.
 */
export async function walkWay({ way, origins, run, states = {}, watch = new Set(), round = false, there = null }) {
  mkdirSync(path.join(run, 'shots'), { recursive: true });
  const steps = [], first = new Map(), out = { id: way.id, steps, again: null, late: [], stopped: null };
  /* the acts that could send, each with the moment at which it was begun and the step that it belongs to */
  const sends = []; let current = 0;
  const hands = async (command, ...args) => {
    const sends1 = ['press', 'sign', 'key', 'choose', 'answer'].includes(command) || (command === 'fill-secret' && args.includes('--pad'));
    const act = sends1 ? { t: Date.now(), of: way.steps[current].of } : null;
    if (act) sends.push(act);
    const said = await person(run, command, '--run', run, way.id, ...args);
    if (act) act.done = Date.now();
    return said;
  };
  const member = () => readJson(memberFile(way.id, run));
  const nowAt = (address) => { const of = [...new Set(way.steps.filter((s) => s.act === 'open').flatMap((s) => s.origins))]; return origins[Math.max(0, of.indexOf(address))] ?? origins[0]; };
  const stop = (step, kind, words, now = [], rows) => { out.stopped = { step, kind, words: words ?? '', now: now.slice(0, 5), ...(rows ? { rows } : {}) }; return false; };
  const lastEntry = () => { const record = recordOf(run, way.id); return record.jobs.at(-1)?.entries.at(-1) ?? record.between.at(-1) ?? {}; };

  /** What the screen says after a step, and what the page said behind it. */
  async function see(i, entries, more = {}) {
    const who = member(), waits = who?.dialog;
    const seen = waits ? null : await ask(who, look, { calls: true }, { inside: looks, eyeOf });
    const lines = seen ? [...new Set(seen.lines.map(plain).filter(Boolean))] : waits ? steps.at(-1)?.lines ?? [] : [];
    const at = seen ? placeKey(seen.url) : steps.at(-1)?.at ?? '/';
    // what came and went between two looks: not what stands now, and not what stood there before
    const passed = [...new Set((seen?.passed ?? []).map(plain))].filter((l) => l && !lines.includes(l) && !(steps[i] ?? steps[i - 1])?.lines.includes(l));
    if (seen && /^https?:/.test(seen.url) && origins.includes(new URL(seen.url).origin) && !first.has(at)) first.set(at, { url: seen.url, lines });
    const errors = [...new Set(entries.flatMap((e) => e.said ?? []).map(errorOf).filter(Boolean))];
    const gave = [...new Set([...steps[i]?.gave ?? [], ...entries.flatMap((e) => e.gave ?? [])])].sort();
    steps[i] = { done: true, at, lines, errors, calls: [...(steps[i]?.calls ?? []), ...(seen?.calls ?? [])], ...(passed.length ? { passed } : {}), ...(gave.length ? { gave } : {}), ...(waits ? { asks: `${waits.kind}: ${plain(waits.message)}` } : {}), ...(who?.shot ? { shot: who.shot } : {}), ...(seen?.focus ? { focus: seen.focus } : {}), ...more };
    if (watch.has(i) && who?.shot && existsSync(who.shot)) try { steps[i].print = printOf(who.shot); } catch { /* a picture of another kind is not compared */ }
    return seen;
  }

  async function comeIn(step, i) {
    if (member()) { await hands('end', 'done', 'walked'); await hands('close'); }
    const state = states[way.id] ?? states['*'];
    if (step.signedIn && !state) return stop(i, 'state', way.id);
    const all = step.origins.map(nowAt), at = nowAt(step.origin);
    const came = await hands('open', '--address', `${at}${step.path}`, '--device', step.device, ...all.filter((o) => o !== at).flatMap((o) => ['--also', o]), ...(step.hands && step.hands !== 'both' ? ['--hands', step.hands] : []),
      '--zoom', String(step.zoom ?? 100), ...(step.lang ? ['--lang', step.lang] : []), ...(step.dark ? ['--dark'] : []), ...(step.signedIn ? ['--state', state] : []), ...(step.files && existsSync(step.files) ? ['--files', step.files] : []), ...(step.gate && (process.env[step.gate] || at === step.origin) ? ['--gate-from-env', step.gate] : []), '--moves', '999', '--wrong', '999');
    if (!came.ok) return stop(i, 'open', came.out.split('\n')[0].slice(0, 300));
    const said = recordOf(run, way.id).between.slice(-1);
    await ask(member(), ears, { origins: all }, { queues, passing, inside: looks });
    const began = await hands('job', 'way');
    if (!began.ok) return stop(i, 'open', began.out.split('\n')[0].slice(0, 300));
    await see(i, [...said, lastEntry()]);
    return true;
  }

  /** Where the person pressed, and what stands there: the first time that a way is walked. */
  async function learn(step, i, who) {
    const mean = (x, y) => ({ x: x / who.scale, y: y / who.scale }), given = step.point ? mean(...step.point.split(',').map(Number)) : null;
    let point = given;
    if (step.words) {
      const read = await ask(who, handsAct, { kind: 'words' }, { readWords, readFocus }), places = findWords(read?.groups ?? [], step.words), far = (p) => Math.hypot(p.x - (given?.x ?? 0), p.y - (given?.y ?? 0));
      point = places.sort((a, b) => far(a) - far(b))[0] ?? null;
      if (!point) return stop(i, 'gone', step.words);
      if (step.several && far(point) > NEAR) return stop(i, 'other', step.words);
    } else if (step.patch && who.shot) {
      if (!samePatch(step.patch, patchOf(decode(readFileSync(who.shot)), given.x * who.scale, given.y * who.scale))) return stop(i, 'other', '');
    }
    const { target } = await ask(who, look, { at: point }, { inside: looks, eyeOf }) ?? {};
    return { ...point, target: { ...(target ?? { kind: 'blank', name: '' }), ...(step.words ? { words: step.words } : {}) } };
  }

  /** Where the same thing stands now. */
  async function find(step, i, who) {
    const { target } = step, words = target.words ?? target.name;
    if (target.kind === 'blank') { const [x, y] = step.point ? step.point.split(',').map((n) => n / who.scale) : [target.x, target.y]; return { x, y }; }
    const { found } = await ask(who, look, { seek: target, ...(round ? { wait: FINDS } : {}) }, { inside: looks, eyeOf }) ?? {};
    if (!found) return stop(i, 'late', words);
    if (found.x !== undefined) return { x: found.x, y: found.y, ...(found.moved && !target.moved ? { moved: true } : {}), ...(found.screens ? { screens: found.screens } : {}) };
    if (found.nomark || found.theirs) return stop(i, found.nomark ? 'nomark' : 'theirs', words, [], found.count);
    if (found.off) return stop(i, 'off', words);
    if (found.covered) return stop(i, 'covered', words);
    if (found.count > 1) return stop(i, 'many', words);
    // one of its kind went and one came: the new name of the same button, as far as a program can tell
    const [had, has] = [target.beside ?? [], found.names ?? []].map((names) => new Set(names.map(plain))), came = [...has].filter((n) => !had.has(n)), went = [...had].filter((n) => !has.has(n));
    if (came.length === 1 && went.length === 1 && target.name && went[0] === plain(target.name)) {
      const heir = (await ask(who, look, { seek: { ...target, words: undefined, key: '', name: found.names.find((n) => plain(n) === came[0]) } }, { inside: looks, eyeOf }))?.found;
      if (heir?.x !== undefined) return { x: heir.x, y: heir.y, guess: came[0] };
    }
    // where nobody wrote down what stood beside it, nothing can be called new
    return stop(i, 'gone', words, target.beside?.length ? came : []);
  }

  async function press(step, i) {
    const who = member(), at = step.target ? await find(step, i, who) : await learn(step, i, who);
    if (!at) return false;
    const point = { x: Math.max(0, Math.round(at.x * who.scale)), y: Math.max(0, Math.round(at.y * who.scale)) };
    const said = await hands('press', '--at', `${point.x},${point.y}`, ...(step.twice ? ['--twice'] : []));
    return after(said, i, { point, ...(at.target ? { target: at.target } : {}), ...(at.moved ? { moved: true } : {}), ...(at.guess ? { guess: at.guess } : {}), ...(round && at.screens ? { screens: at.screens } : {}) });
  }

  const early = new Map();
  /** Right before the last act of a step: words that stand there already will prove nothing of it. */
  async function lookBefore(i) {
    const { of } = way.steps[i], proof = of >= 0 && way.steps.findIndex((s) => s.of === of && s.act === 'see');
    if (!proof || i !== way.steps.findLastIndex((s, n) => n < proof && s.of === of && ['press', 'sign', 'key', 'choose', 'type', ...(s.pad ? ['fill-secret'] : [])].includes(s.act)) || member()?.dialog) return;
    const { words, within, gone } = way.steps[proof];
    if (!gone) early.set(of, (await ask(member(), look, { words, within }, { inside: looks, eyeOf }))?.holds === true);
  }

  /** Did the step go through? The words that prove it come up, or go. */
  async function prove(step, i) {
    const { words, within, gone } = step, seen = await ask(member(), look, { words, within, gone, stays: !!within || words.includes(way.mark), wait: PROVES }, { inside: looks, eyeOf });
    if (!seen?.fine) {
      const looked = await hands('look');
      steps[i] = { errors: looked.ok ? [...new Set((lastEntry().said ?? []).map(errorOf).filter(Boolean))] : [] };
      return stop(i, seen ? (gone ? 'stays' : 'unseen') : 'late', words);
    }
    steps[i] = { ...steps[i - 1], errors: [], calls: [], screens: undefined, gave: undefined, ...(step.timed && seen.ms !== undefined ? { ms: seen.ms } : {}), ...(early.get(step.of) ? { early: true } : {}) };
    return true;
  }

  /** What came of an act: whether it could be done at all, and what is seen now. */
  async function after(said, i, more = {}) {
    const entry = lastEntry(), step = way.steps[i];
    if (!said.ok) return stop(i, 'late', said.out.split('\n')[0].slice(0, 200));
    if (step.pad && /\bpad\b/.test(entry.note ?? '')) return stop(i, 'nopad', step.from);
    if (entry.note === 'no field was open') return stop(i, 'nofield', way.steps.slice(0, i).reverse().find((s) => s.act === 'press')?.words ?? '');
    if (entry.note === 'nothing to choose from') return stop(i, 'nochoice', step.what);
    if (step.act === 'sign') {
      if (entry.note === 'no box to sign') return stop(i, 'nobox', step.words);
      if (entry.note === 'the box to sign is covered') return stop(i, 'covered', step.words);
      if (entry.note === 'not in the picture') return stop(i, 'gone', step.words);
      if (/^stands in/.test(entry.note ?? '')) return stop(i, 'many', step.words);
    }
    const seen = await see(i, [entry], more);
    // a page that does not answer the eyes is told only by the hands: they tried it first
    if (!seen && !steps[i].asks) steps[i].unread = true;
    if (step.asks && !steps[i].asks) steps[i].quiet = step.asks;
    return true;
  }

  async function key(step, i) {
    const said = await hands('key', step.key, ...(step.times ? [String(step.times)] : []));
    if (!await after(said, i)) return false;
    const wanted = step.focus, is = () => { const f = steps[i].focus; return f && f.kind === wanted.kind && plain(f.name) === plain(wanted.name) && f.key === wanted.key; };
    if (!wanted || !/Tab$/.test(step.key) || is()) return true;
    for (let n = 0; n < TABS; n += 1) {
      if (!await after(await hands('key', step.key), i, { moved: true })) return false;
      if (is()) return true;
    }
    return stop(i, 'focus', wanted.name, [steps[i].focus?.name].filter(Boolean));
  }

  let heard = 0;
  /** What the hands wrote down since it was asked last. A saving that the server refused is kept by the step whose act asked for it. */
  function news(i) {
    const record = recordOf(run, way.id), all = [...record.between, ...record.jobs.flatMap((j) => j.entries)], fresh = all.slice(heard);
    heard = all.length;
    for (const fell of fresh.flatMap((e) => e.fell ?? [])) { const of = stepOf(sends, fell.at, way.steps[i].of); if (of >= 0) (out.refused ??= {})[of] ??= fell.status; }
    return fresh;
  }
  const minded = [], halt = (step, kind, words, why) => { out.stopped = { step, kind, words: words ?? '', now: [], ...(why ? { why } : {}) }; return false; };
  const isIn = () => !!member()?.isIn?.includes(there.home);
  /** In a living system: what the hands met with this act weighs more than what stands on the screen. The words of a step may come up although its act was held, for a page may say so by itself. */
  function heed(i, fine, fresh) {
    const { of, act } = way.steps[i], came = fresh.flatMap((e) => e.came ?? []);
    /* what was asked for late belongs to the step of the last act before it, and not to whatever is being done when it is heard of */
    minded.push(...fresh.flatMap((e) => e.acts ?? []).map((a) => ({ ...a, of: stepOf(sends, a.at, of) })));
    const mine = minded.filter((a) => a.of === of), stoppedBy = mine.find((a) => !a.go && a.kind !== 'tells'), [leak] = there.leaks(), message = mine.find((a) => !a.go && a.kind === 'tells');
    if (leak) return halt(i, 'leak', `${leak.leak.split(' ')[0]} ${leak.id}`);
    if (came.includes('other')) return halt(i, 'othername');
    if (came.includes('tries') || mine.some((a) => a.kind === 'tries')) return halt(i, 'tries');
    if (!fine && paceOf(run, there.home).until) return halt(i, 'slow');
    if (of < 0) {
      if (fine) return i + 1 < way.steps.length && way.steps[i + 1].of < 0 ? true : isIn() || halt(i, 'noname');
      return stoppedBy ? halt(i, 'held', stoppedBy.what, stoppedBy.kind) : isIn() || out.stopped.kind === 'secret' ? false : halt(i, way.steps[0].signedIn ? 'ranout' : 'signin', out.stopped.words);
    }
    /* A step that had been passed, and of which something was held afterwards, is told before what came of this one: it is often why. Looked at where a step ends,
       so that the step that is being done is not left in the middle for another one's sake, and at once where this one did not go through */
    const wordless = message && !mine.some((a) => a.go && a.kind === 'space');
    if ((act === 'see' || !fine || stoppedBy) && !heldLate(of, fine && !stoppedBy && !(act === 'see' && wordless))) return false;
    if (stoppedBy) return halt(i, 'held', stoppedBy.what, stoppedBy.kind);
    // a message that goes with a step is not sent, and the step stands. One that is the whole of a step proves nothing
    if (message && (!fine || (act === 'see' && wordless))) return halt(i, 'held', message.what, 'tells');
    return fine;
  }
  /** Was something held of a step that had been passed already? A message that goes with a step does not fail it, and one that is the whole of it proves nothing. `through`: this step went through. */
  function heldLate(now, through) {
    for (let k = 0; k < now; k += 1) {
      const mine = minded.filter((a) => a.of === k), held = mine.find((a) => !a.go && a.kind !== 'tells') ?? (mine.some((a) => a.go && a.kind === 'space') ? undefined : mine.find((a) => !a.go));
      if (!held) continue;
      out.stopped = { step: way.steps.findIndex((s) => s.of === k && s.act === 'see'), kind: 'held', words: held.what, now: [], why: held.kind, ...(through ? { late: true } : {}) };
      return false;
    }
    return true;
  }
  /** Whoever is in is let in by the state of now the next time: nobody signs in twice in a round. */
  const keepState = async () => { if (member() && !member().dialog && isIn()) await hands('state', '--save', there.save); };

  async function one(step, i) {
    const dialog = member()?.dialog;
    if (step.act === 'open') return comeIn(step, i);
    if (step.act === 'answer') {
      if (dialog) return after(await hands('answer', step.way, ...(step.text === undefined ? [] : [step.text])), i);
      // it does not ask any more. Whoever said yes goes on; whoever said no would now have done what they did not want
      if (step.way !== 'ok') return stop(i, 'quiet', steps[i - 1]?.quiet);
      steps[i] = { ...steps[i - 1], errors: [], asks: undefined, quiet: undefined };
      return true;
    }
    if (dialog) return stop(i, 'asks', `${dialog.kind}: ${plain(dialog.message)}`);
    if (step.act === 'see') return prove(step, i);
    if (round) await lookBefore(i);
    if (step.act === 'press') return press(step, i);
    if (step.act === 'sign') {
      /* what a round names may come up a moment after the step before */
      if (round && step.words) await ask(member(), look, { words: step.words, wait: FINDS }, { inside: looks, eyeOf });
      return after(await hands('sign', ...(step.words ? [step.words] : ['--at', step.point])), i);
    }
    if (step.act === 'key') return key(step, i);
    if (step.act === 'fill-secret' || step.hidden) {
      const name = step.from ?? variableOf(way.id, i);
      const pad = step.pad ? ['--pad'] : [];
      if (isMade(name)) return after(await hands('fill-secret', '--made', name.slice(5), ...pad), i);
      return process.env[name] ? after(await hands('fill-secret', '--from-env', name, ...pad), i) : stop(i, 'secret', name);
    }
    if (step.act === 'type') {
      const secret = steps[i - 1]?.focus?.secret;
      return after(await hands('type', step.text, ...(step.over ? ['--over'] : [])), i, secret ? { hidden: true } : {});
    }
    const words = { scroll: step.way, net: step.way, wait: step.seconds, choose: step.what }[step.act];
    return after(await hands(step.act, ...(words === undefined ? [] : [String(words)])), i);
  }

  const me = `${run} ${way.id}`;
  inside.set(me, { run, id: way.id });
  try {
    for (let i = 0; i < (way.until ?? way.steps.length); i += 1) {
      current = i;
      let fine = await one(way.steps[i], i);
      // what the page sent after the last act, and the name at its head, are known only when the hands look once more
      if (there && fine && way.steps[i].act === 'see') await hands('look');
      const fresh = news(i);
      if (there) {
        fine = heed(i, fine, fresh);
        if (fine && way.steps[i].of < 0 && way.steps[i + 1]?.of >= 0) { await keepState(); out.stood = (await ask(member(), look, {}, { inside: looks, eyeOf }))?.url; }
      }
      if (!fine) break;
    }
    /* what a page sends a few seconds after its words is read by nobody once the browser is closed: each person of a round is waited for once, and only after an act that could send */
    const sent = sends.findLast((s) => s.done);
    if (round && !out.stopped && sent && member() && !member().dialog) {
      await new Promise((done) => { setTimeout(done, Math.max(0, sent.done + LATE - Date.now())); });
      await hands('look');
      const i = (way.until ?? way.steps.length) - 1, fresh = news(i);
      if (there) heed(i, true, fresh);
    }
    const who = member(), alive = who && !who.dialog && !who.offline && !['late', 'open'].includes(out.stopped?.kind), screens = [...first].slice(-SCREENS);
    const read = alive && !round && screens.length ? await ask(who, again, screens.map(([, s]) => s.url), { inside: looks }) : null;
    if (read) {
      out.late = read.late;
      // by now a message that goes away by itself is gone, and nobody touched anything
      const end = await ask(who, look, {}, { inside: looks, eyeOf });
      if (end) out.end = { lines: [...new Set(end.lines.map(plain).filter(Boolean))] };
      out.again = Object.fromEntries(screens.flatMap(([at, s], n) => (read.read[n] ? [[at, { first: s.lines, lines: [...new Set(read.read[n].lines.map(plain).filter(Boolean))], calls: read.read[n].calls }]] : [])));
    }
  } finally {
    // many products give a new key at each visit, and the old one lets nobody in any more
    if (there) { if (way.steps[out.stopped?.step ?? way.steps.length - 1].of >= 0) await keepState(); } else if (round && way.steps[0].signedIn && member() && !member().dialog && way.steps[out.stopped?.step ?? way.steps.length - 1].of >= 0) await hands('state', '--save', states[way.id]);
    if (member()) await hands('close');
    inside.delete(me);
  }
  if (there) out.unsent = [...new Set(minded.filter((a) => !a.go && a.kind === 'tells').map((a) => a.what))];
  return out;
}

/** The way with what its first walk learned: what stood under each press, where the keyboard was, which window asked. */
export function learned(way, walk) {
  return {
    ...way, steps: way.steps.map((step, i) => {
      const { target, focus, asks, hidden } = walk.steps[i] ?? {}, { text, ...rest } = step;
      return { ...rest, ...(text === undefined || hidden ? {} : { text }), ...(hidden ? { hidden: true } : {}), ...(target ? { target } : {}), ...(step.act === 'key' && focus ? { focus } : {}), ...(asks ? { asks } : {}) };
    }),
  };
}
