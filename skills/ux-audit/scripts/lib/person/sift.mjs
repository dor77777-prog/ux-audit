// `sift <member>`: a list held against itself. The table of the round is written after every part, so that a command that has no more time leaves what it did, and
// the next one goes on from there. What is thought stands in sift-hold.mjs, and what is seen and pressed in sift-page.mjs.
import { actsOf } from './signs.mjs';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { UsageError } from './args.mjs';
import { fileOf, flatOf, headOf, hold, idOf, kindsOf, moved, nextVisits, say, settle, stepsInWords } from './sift-hold.mjs';
import { itemsHere, readList, walkList } from './sift-page.mjs';
import { folder, readJson, writeJson } from './store.mjs';
import { left } from './tool.mjs';

const refuse = (message) => { throw new UsageError(message); };
export const REAL = 'sift presses dozens of things one after the other, and real people use this place: there it is not done, and the filters are pressed one by one.';
/* what is kept of a command's time for the last look and for writing it all down */
const ACT = /^(new|add|create|edit|mark|download|print|share|copy|move|assign|merge|pay|send|save|חדש|הוסף|צור|ערוך|סמן|הורד|הדפס|שתף|העתק|העבר|שייך|שלם|שלח|שמור)(?![\p{L}])/iu;
const TO_END = 8000, PART = 13_000, LANES = 3;
const CEILING = { pages: 10, rows: 400 };

const tableFolder = (run) => folder(run, 'tables');
const read = (run, member, n) => readJson(join(tableFolder(run), `sift-${member}-${n}.json`)) ?? refuse(`there is no table ${n} of ${member} in ${tableFolder(run)}`);
const nextNumber = (run, member) => 1 + Math.max(0, ...readdirSync(tableFolder(run)).map((f) => Number(new RegExp(`^sift-${member}-(\\d+)\\.json$`).exec(f)?.[1] ?? 0)));
/* the head stands first, and is that of now also where the table was read from an earlier file */
const keep = (run, table) => { const head = headOf(table); writeJson(join(tableFolder(run), fileOf(table)), { ...head, ...table, ...head }); };

/** What the page showed at one step, in the words of the table: the rows by their keys, and which of its choices are marked there. */
function toReading(table, visit, got) {
  const find = (c) => got.choices.find((x) => x.how === c.how && x.words === c.words && x.group === c.group && (c.how !== 'select' || x.value === c.value)) ?? got.choices.find((x) => x.how === c.how && x.words === c.words && (x.label ?? '') === (c.label ?? ''));
  const on = [], counts = {}, stands = [];
  for (const c of table.choices.filter((x) => x.how === 'menu')) { const there = got.menus?.find((m) => m.at === c.at); if (there) stands.push(c.id); if (there && there.words !== c.menu && there.words.includes(c.words)) on.push(c.id); }
  for (const c of table.choices.filter((x) => x.how !== 'menu')) { const there = find(c); if (there) stands.push(c.id); if (there?.on) on.push(c.id); if (there?.count !== undefined) counts[c.id] = there.count; }
  const known = new Set(table.texts ?? []);
  return settle(table, { steps: visit.steps, ...(visit.anew ? { anew: true } : {}), url: got.url, pages: got.pages, whole: got.whole, stands, on, counts, around: got.around, says: got.texts.filter((t) => !known.has(t)).slice(0, 4), ...(got.gone ? { gone: got.gone } : {}), took: got.took });
}

/** `hands`: what of hands.mjs is needed here and not given out by it. */
export async function sift(o, who, record, job, hands) {
  const { inBrowser, perform, keepPicture, keepSaid, isReal, places, dismiss, pageLine } = hands;
  const real = () => isReal(places());
  if (real()) refuse(REAL);
  if (who.dialog) refuse(pageLine(who).slice(6));
  if (who.offline) refuse('the net is off for this member: "net on" first');
  const into = job?.entries ?? record.between;

  /** One part of a round in the browser. A window of the system that opens is closed with "cancel", and what led to it is left alone. */
  const walk = async (order) => {
    if (real()) refuse(REAL);
    const time = Math.min(order.lanes > 1 ? 2 * PART : PART, left() - TO_END), answer = await inBrowser(who, `async page => (${walkList})(page, ${JSON.stringify({ time, ceiling: CEILING, quiet: 160, ...order })}, { readList: ${readList}, itemsHere: ${itemsHere} })`, { timeout: Math.max(1000, Math.min(time + 9000, left() - 3000)) });
    try { if (!answer.failed) return JSON.parse(answer.out); } catch { /* said below */ }
    const dialog = answer.late ? null : await dismiss();
    /* what was read before it opened, and at which step it did */
    if (dialog && order.first) return { seen: [], dialog };
    if (dialog) return { ...await walk({ ...order, visits: [], home: false, time: 2000 }), dialog };
    throw new Error(answer.late ? 'the page did not answer in time' : 'the browser tool gave no answer');
  };

  const table = o.more ? read(who.run, o.member, o.more) : o.again ? await again() : await begin();
  const save = () => keep(who.run, table);

  async function begin() {
    const ask = { rows: o.rows, trail: null, tokens: null, search: !!o.search }, { first, opened, dialog } = await walk({ first: true, ask, base: null });
    if (dialog) refuse(`a window of the system stood open and was closed: "${dialog.message}". Say sift again`);
    if (!first.found) refuse(o.rows ? `there is no list on this page in which a row holds "${o.rows}"` : 'no list was found on this page: nothing on it is a table, a list, or boxes that repeat. Go to the page of the list first, or say --rows "words of one row"');
    if (opened === false) refuse('the address of this page, opened by itself, does not bring this list back, and sift comes back to it before each step. Nothing was pressed: try this list by hand, and what a refresh does to it first');
    const found = first.search === undefined ? undefined : o.search;
    /* what stands in menus that are built when they are opened. One that holds an act is no filter, and is not opened again */
    if (first.menus?.length && left() > TO_END + 6000) {
      const { menus = [] } = await walk({ menus: true, base: new URL(first.url, who.origins.find((at) => at === new URL(who.asked?.address ?? who.origins[0]).origin) ?? who.origins[0]).href, ask: { trail: first.trail, tag: first.tag, tokens: first.tokens, sign: first.sign, others: first.others } });
      for (const m of menus) if (m.items.length > 1 && !m.items.some((i) => actsOf({ words: i.words, url: 'http://x/' }) || ACT.test(i.words))) for (const i of m.items) first.choices.push({ how: 'menu', group: `menu ${m.at}`, at: m.at, menu: m.words, label: m.words, words: i.words, on: i.on, folded: true });
    }
    const table = {
      member: o.member, n: nextNumber(who.run, o.member), at: new Date().toISOString(), address: first.url, most: o.most, ...kindsOf(first.choices, first.url, found), list: { trail: first.trail, tag: first.tag, tokens: first.tokens, sign: first.sign, others: first.others },
      texts: first.texts, readings: {}, second: {}, pictures: {}, refused: [],
      notes: [...(o.search && !found ? [`no field for searching was found, so "${o.search}" was not searched for`] : []), ...(first.left ? [`not pressed, because nothing says that they only narrow the list: ${first.left.join(', ')}`] : [])],
    };
    if (!table.kinds.length) table.notes.push('nothing was found beside the list that narrows, orders or turns it');
    return table;
  }
  async function again() {
    const before = read(who.run, o.member, o.again), root = before.again ? read(who.run, o.member, before.again) : before;
    return { ...root, n: nextNumber(who.run, o.member), at: new Date().toISOString(), again: root.n, before: o.again, choices: root.choices.map((c) => ({ ...c, count: undefined })), readings: {}, second: {}, pictures: {}, ids: undefined, notes: [], refused: root.refused ?? [] };
  }

  const inFull = (visit) => ({ ...visit, id: idOf(visit), steps: visit.steps.map((id) => table.choices.find((c) => c.id === id)) });
  const base = new URL(table.address, who.origins.find((at) => at === new URL(who.asked?.address ?? who.origins[0]).origin) ?? who.origins[0]).href;
  const ask = { trail: table.list.trail, tag: table.list.tag, tokens: table.list.tokens, sign: table.list.sign, others: table.list.others };
  let stopped = null;
  /** Goes through these steps as far as the time carries, and puts them where they belong. Returns whether time is left. */
  const go = async (visits, place, extra = {}) => {
    const waiting = visits.map((v) => ({ ...inFull(v), ...(extra.of ? extra.of(v) : {}) }));
    while (waiting.length && left() > TO_END + 2500) {
      const { seen, dialog, cut, alone } = await walk({ base, ask, visits: waiting, refused: table.refused, grows: table.grows, ...(extra.quiet ? { quiet: extra.quiet } : {}), ...(place === table.readings && table.readings[''] && !table.alone ? { lanes: LANES } : {}) });
      if (alone) table.alone = true;
      for (const got of seen) {
        const at = waiting.findIndex((v) => v.id === got.id);
        if (at < 0) continue;
        const [visit] = waiting.splice(at, 1), steps = visit.steps.map((c) => c.id);
        place[got.id] = toReading(table, { steps, anew: visit.anew }, got);
        if (got.id === '') table.grows ??= !!got.grew;
        if (got.refused && !table.refused.includes(got.refused.id)) table.refused.push(got.refused.id);
        if (got.png) extra.shot?.(got);
        into.push({ at: new Date().toISOString(), act: 'sift', note: `${table.n}: ${stepsInWords(table, { steps, anew: visit.anew }).split('; ').slice(1).join('; ') || 'the list as it opens'} -> ${got.gone ?? `${flatOf(place[got.id]).length} rows`}` });
      }
      if (dialog) {
        const [visit] = waiting.splice(Math.max(0, waiting.findIndex((v) => v.id === cut)), 1);
        if (visit) place[visit.id] = { steps: visit.steps.map((c) => c.id), ...(visit.anew ? { anew: true } : {}), pages: [[]], whole: false, on: [], counts: {}, around: [], says: [], gone: `a window of the system opened ("${dialog.message.slice(0, 100)}") and was closed with "cancel"` };
        const last = visit?.steps.at(-1)?.id;
        if (last && visit.steps.length === 1) table.refused.push(last);
      } else if (!seen.length) {
        /* what is left holds only choices that are left alone */
        const barred = waiting.filter((v) => v.steps.some((c) => table.refused.includes(c.id)));
        for (const v of barred) { place[v.id] = { steps: v.steps.map((c) => c.id), ...(v.anew ? { anew: true } : {}), pages: [[]], whole: false, on: [], counts: {}, around: [], says: [], gone: 'it is left alone' }; waiting.splice(waiting.indexOf(v), 1); }
        if (!barred.length) return false;
      }
      save();
    }
    /* side by side they end in any order: the table keeps the order in which they were asked for */
    for (const v of visits) { const id = idOf(v), got = place[id]; if (got) { delete place[id]; place[id] = got; } }
    return !waiting.length;
  };

  let over = true;
  try {
    if (table.again) {
      const before = read(who.run, o.member, table.before);
      over = await go(Object.values(before.readings).filter((r) => !r.gone && !table.readings[idOf(r)]).map(({ steps, anew }) => ({ steps, ...(anew ? { anew } : {}) })), table.readings);
      for (const c of table.choices) c.count = table.readings['']?.counts?.[c.id];
    } else {
      for (let next = nextVisits(table); next.length && over; next = nextVisits(table)) over = await go(next, table.readings);
      /* what differs is looked at a second time, slower, and its picture is taken then */
      while (over) {
        const once = hold(table).filter((l) => l.once), ids = [...new Set(once.flatMap((l) => l.of))].filter((id) => !table.second[id] && table.readings[id]);
        if (!ids.length) break;
        const lineAt = (id) => once.find((l) => l.at === id && !table.pictures[l.key]);
        over = await go(ids.map((id) => table.readings[id]).map(({ steps, anew }) => ({ steps, ...(anew ? { anew } : {}) })), table.second, {
          quiet: 320,
          of: (v) => { const line = lineAt(idOf(v)); return line ? { picture: line.extra.length ? (table.rows[line.extra[0]] ?? '').slice(0, 60) : '', turned: line.turned ?? 1 } : {}; },
          shot: (got) => { const own = once.filter((l) => l.at === got.id), file = keepPicture(who, got); for (const l of own) table.pictures[l.key] ??= file; },
        });
      }
    }
  } catch (error) {
    if (error instanceof UsageError) throw error;
    stopped = error.message;
    over = false;
  }
  const [was, now] = [table.readings[''], table.second['']];
  if (was && now) table.wild = [...flatOf(was).filter((k) => !flatOf(now).includes(k)), ...flatOf(now).filter((k) => !flatOf(was).includes(k))];
  save();

  /* back to where the list stood, and one look like any other: what the page said on the way is told now */
  const out = !table.readings[''] ? ['no list was read yet'] : table.again ? [`RUN/tables/${fileOf(table)}: the steps of table ${table.before} once more`, ...moved(read(who.run, o.member, table.before), table)] : say(table);
  save();
  if (stopped) out.push('', `stopped: ${stopped}`);
  if (left() > 3000) {
    if (!stopped) await walk({ base, ask, visits: [], home: true, time: 3000 }).catch(() => undefined);
    const result = await perform(who, { kind: 'look' }).catch(() => null);
    if (result?.dialog) who.dialog = result.dialog;
    else if (result) {
      const shot = keepPicture(who, result), told = keepSaid(who, record, result, into, { at: new Date().toISOString(), act: 'look', after: shot });
      out.push('', ...told.slice(0, 5), ...[...new Set(into.at(-1).said ?? [])].slice(0, 6).map((line) => `the page behind the scenes: ${line.slice(0, 200)}`), `picture: ${shot}`);
    }
  }
  if (!over) out.push(`the time of one command is over, and the round is not. Go on: sift ${o.member} --more ${table.n}`);
  return out;
}
