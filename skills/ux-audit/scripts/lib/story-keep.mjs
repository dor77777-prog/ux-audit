// The file of a story over days, RUN/story/<ID>.json: one record, and what happened to it, one thing after the other. Whoever plays a story by hand (audit.mjs story) and
// whatever walks one without a model write here by the same two functions, `addTo` and `readStory`. Nothing that was written is changed: what holds now is read out of the whole.
//
// {"id": "S1", "events": [{"at": 1, "day": 1, "kind": "open", …}]}. `at` is given here, from 1 on. `day` never goes back. The kinds that the account knows (story.mjs):
//   open    record, turn (ordinary, cancelled, part, refused, silent, twice, changed), says; by: "walk" when no model played it. Always the first, and once
//   did     did: what happened, in words of a person; by: the role that did it; knows: [roles that should hear of it]
//   owes    line: its name; who, to, what, amount, knows: something is open from here on, or an open one changed; did, by: the act it came from (none: the one before)
//   done    line; amount: only so much of it was settled; did, by, knows
//   places  as: a role; places: [addresses or words]; own: true for the record's own page; sum: the words beside a total that stands there
//   ask     questions: [{n, ask, …}], and saw: n, is ("yes", "no", "other"), words, amount, rows, shot
// A kind that is not here is kept and passed over: another command may write its own.
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { Problem, isObject, readJson, writeJson } from './base.mjs';
import { alone } from './lock.mjs';

/** The name becomes the name of a file: no way out of the folder, and none that Windows keeps for itself. */
const isName = (id) => /^[A-Z]{1,8}\d{1,4}$/.test(String(id)) && !/^(?:COM|LPT)\d$/.test(id);
const folderOf = (run) => path.join(run, 'story');
function fileOf(run, id) {
  if (!isName(id)) throw new Problem(`"${id ?? ''}": a story is called by capital letters and a number, S1`);
  return path.join(folderOf(run), `${id}.json`);
}
const isWhole = (story) => isObject(story) && typeof story.id === 'string' && Array.isArray(story.events) && story.events.length > 0 && story.events.every(isObject) && story.events[0].kind === 'open';

/** The story as it was written, or null when it was not begun. */
export function readStory(run, id) {
  const file = fileOf(run, id), story = readJson(file, null);
  if (story !== null && !isWhole(story)) throw new Problem(`${file} is no story: {"id", "events": [{"kind": "open", …}]}`);
  return story;
}

/**
 * Adds to a story, while nobody else writes there. An "open" begins it.
 * @param more one event, a list of them, or (story) => either, told from what stands there
 * @returns the story as it stands now
 */
export function addTo(run, id, more) {
  const file = fileOf(run, id);
  return alone(folderOf(run), () => {
    const story = readStory(run, id), fresh = [typeof more === 'function' ? more(story) : more].flat().filter(Boolean), opens = fresh[0]?.kind === 'open';
    if (story && fresh.some((e) => e.kind === 'open')) throw new Problem(`${id} stands already: ${story.events[0].record}. Another one takes another name`);
    if (!story && !opens) throw new Problem(`${id}: no such story in this run. It begins with: audit.mjs story open ${id} --record "order 1042" --turn ordinary`);
    if (!fresh.length) return story;
    const before = story?.events ?? [], whole = { id, events: [...before, ...fresh.map((event, i) => ({ ...event, at: before.length + i + 1 }))].map(({ at, ...event }) => ({ at, ...event })) };
    writeJson(file, whole);
    return whole;
  });
}

const numbered = (id) => [id.replace(/\d+$/, ''), Number(/\d+$/.exec(id)[0])];

/** Every story of the run, {stories, broken: ["story/S3.json"]}. */
export function storiesOf(run) {
  const folder = folderOf(run), stories = [], broken = [];
  for (const file of existsSync(folder) ? readdirSync(folder).filter((f) => f.endsWith('.json')).sort() : []) {
    try { stories.push(readStory(run, file.slice(0, -'.json'.length))); } catch { broken.push(`story/${file}`); }
  }
  return { stories: stories.sort((a, b) => { const [[x, m], [y, n]] = [numbered(a.id), numbered(b.id)]; return x.localeCompare(y) || m - n; }), broken };
}
