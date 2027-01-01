// Each record of a walked route has its account in RUN/story, as a story that somebody played by hand has (story-keep.mjs): WALK12 is that of route 12, and WALKB12 that of the
// second record of it. `by: "walk"`: what came of it stands in the table of the walk, so nobody is asked to tell of it.
import { addTo } from '../story-keep.mjs';

/** One act of a route that was done. `words`: by which the record is found; `day`: of the route, from 1 on. */
export function walkedStory(run, { route, step, words, day }) {
  const of = step.of ?? 1, id = `WALK${of > 1 ? 'B' : ''}${route.n}`, mine = route.steps.filter((s) => (s.of ?? 1) === of);
  const turn = mine.some((s) => s.amount === 'less') ? 'part' : route.why === 'twice' ? 'twice' : route.why === 'back' ? 'changed' : 'ordinary';
  addTo(run, id, (story) => [...(story ? [] : [{ kind: 'open', day: 1, record: `${words} (route ${route.n})`, turn, by: 'walk' }]), { kind: 'did', day, did: `${step.act}${step.amount ? ` (${step.amount})` : ''}`, by: step.by }]);
}
