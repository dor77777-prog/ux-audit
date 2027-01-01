// What a run does with its stories: what came of them goes to the claims, the check asks that each is told, and the report gets its days out of the account.
import { isObject } from './base.mjs';
import { takenBy } from './claims.mjs';
import { judge, placesIn } from './story-judge.mjs';
import { storiesOf } from './story-keep.mjs';

const isText = (v) => typeof v === 'string' && Boolean(v.trim()) && v.trim() !== '…';
const rows = (v) => (Array.isArray(v) ? v.filter(isObject) : []);
const CAME = '{"id": "S1", "came": "what came of it, in one sentence"}';

/** What was not looked at, day by day and by its places. */
function missedInWords(missed) {
  const days = new Map();
  for (const q of missed) days.set(q.day, [...(days.get(q.day) ?? []), q]);
  return [...days].map(([day, qs]) => `day ${day}: ${[placesIn(qs), ...new Set(qs.filter((q) => !q.at).map((q) => q.asked))].filter(Boolean).join('; ')}`).join('. ');
}

/** Every conclusion of every story, those of a walk too, as a thing that was noted, and in one line what nobody looked at: {claims, broken}. */
export function storyClaims(run) {
  const { stories, broken } = storiesOf(run);
  return { broken, claims: stories.map(judge).flatMap(({ id, record, notes, missed }) => [
    ...notes.map((x) => ({ id: `story-${id}:${x.n}`, says: `${record} · ${x.says}`, weight: '' })),
    ...(missed.length ? [{ id: `story-${id}:unanswered`, says: `${missed.length} ${missed.length === 1 ? 'thing of this story was' : 'things of this story were'} not looked at. ${missedInWords(missed)}`, weight: '' }] : []),
  ]) };
}

/** A walk plays its stories by itself and tells of them in its own table: those that somebody played are told one by one. */
const played = (run) => storiesOf(run).stories.map(judge).filter((s) => s.by !== 'walk');

/** @param asked whether this run is asked for stories: it was opened since they are, and it is a whole check or one of an area */
export function problemsOfStories(run, data, asked) {
  const out = [], own = played(run), told = data.stories, ids = new Set(own.map((s) => s.id));
  if (data.story_not !== undefined && !isText(data.story_not)) out.push('story_not: why nobody followed a record over days, in words');
  if (told !== undefined && !(Array.isArray(told) && told.every(isObject))) return [...out, `stories: a list, ${CAME} for each that was played`];
  if (asked && !own.length && !isText(data.story_not)) out.push('nobody followed a record over days: an agent ux-examiner with lens 12 plays the life of each main record, an ordinary one and one with a bad turn, and keeps its account by "audit.mjs story". Or "story_not": "why no record here lives for days"');
  rows(told).forEach((row, i) => {
    if (!ids.has(row.id)) out.push(`stories[${i}]: ${isText(row.id) ? row.id : 'it'} is no story of this run. "audit.mjs story" lists them`);
    else if (!isText(row.came)) out.push(`stories[${i}].came: what came of ${row.id}, in one sentence`);
  });
  for (const s of own) if (!rows(told).some((row) => row.id === s.id)) out.push(`stories: ${s.id} (${s.record}, ${s.turn}) was played, and the report does not tell of it: ${CAME.replace('S1', s.id)}. Its days and what stayed open are written by the tool`);
  return out;
}

/** The rows of the report with what the account knows. Of "came" alone the report says it in its own words. True when something changed. */
export function fillStories(run, data) {
  if (!rows(data.stories).length) return false;
  const own = new Map(played(run).map((s) => [s.id, s])), taken = takenBy(data), before = JSON.stringify(data.stories);
  data.stories = data.stories.map((row) => {
    const s = own.get(row.id);
    if (!s) return row;
    const days = s.days.map((d) => {
      const findings = [...new Set(d.notes.flatMap((n) => taken.get(`story-${s.id}:${n}`) ?? []))].filter((by) => by !== 'left_out');
      return { day: d.day, did: d.did, looked: !d.looked ? (d.quiet && s.answered ? 'quiet' : 'no') : s.missed.some((q) => q.day === d.day) ? 'part' : 'yes', ...(findings.length ? { findings } : {}) };
    });
    return { id: s.id, record: s.record, turn: s.turn, ...(s.says ? { says: s.says } : {}), days, open: s.open.map((l) => `${l.what || l.name}${l.amount === undefined ? '' : `, ${l.amount.toLocaleString('en-US')}`}`), came: row.came };
  });
  return JSON.stringify(data.stories) !== before;
}
