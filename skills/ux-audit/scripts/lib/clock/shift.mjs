// Put before a Node server of a copy with `--import` (audit.mjs clock says how): its "today" then goes by the file that UX_AUDIT_CLOCK names, also while it
// runs, in its worker threads and in the programs that it starts. A file that is not there moves nothing, and nothing here ever fails the server.
import { appendFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { moveDates } from './date.mjs';

const file = process.env.UX_AUDIT_CLOCK;
/* the tool's own programs keep the real time, also in a shell where the variables were left standing */
const ofTheTool = ['audit.mjs', 'person.mjs', path.join('person', 'door.mjs')].some((name) => process.argv[1] === path.join(path.dirname(fileURLToPath(import.meta.url)), name === path.join('person', 'door.mjs') ? '..' : '../..', name));

if (file && !ofTheTool) {
  const since = performance.now.bind(performance);
  let shift = 0, read = -Infinity;
  const shiftOf = () => {
    const at = since();
    if (at - read < 250) return shift;
    read = at;
    try {
      const said = JSON.parse(readFileSync(file, 'utf8')).shift;
      if (Number.isFinite(said)) shift = said;
    } catch (error) { if (error.code === 'ENOENT') shift = 0; /* half written, or held by another: what was stays */ }
    return shift;
  };
  const began = Date.now();
  moveDates(globalThis, shiftOf);
  /* who took the clock, so that a move can say whom it reaches */
  try { appendFileSync(`${file}.seen`, `${JSON.stringify({ pid: process.pid, what: 'node', at: began })}\n`, { mode: 0o600 }); } catch { /* the run is gone */ }
}
