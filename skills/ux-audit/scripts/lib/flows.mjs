// One record that goes from hand to hand: FLOW1-A, FLOW1-B … as a line of stations, and what passed between each two.

const STATION = /^(FLOW\d+)-([A-Z]\d*)$/;

export function flowsOf(data) {
  const flows = new Map();
  for (const s of data.scenarios ?? []) {
    const at = STATION.exec(s?.id ?? '');
    if (at) flows.set(at[1], [...(flows.get(at[1]) ?? []), s]);
  }
  const number = (id) => Number(id.slice(4));
  return [...flows].sort(([a], [b]) => number(a) - number(b)).map(([id, stations]) => {
    stations.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
    const taken = new Set();
    const passages = stations.slice(1).map((to, i) => {
      const from = stations[i];
      const found = (data.handoffs ?? []).filter((h) => !taken.has(h) && (Array.isArray(h.between) ? h.between[0] === from.id && h.between[1] === to.id : h.from === from.role && h.to === to.role));
      found.forEach((h) => taken.add(h));
      return found;
    });
    return { id, stations, passages };
  });
}
