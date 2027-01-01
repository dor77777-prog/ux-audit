// What `walk` and `learn` do inside the browser. As in page.mjs, it is sent there as text and uses nothing from outside itself: an act is a step of `drive`, and a look reads one
// record at many addresses at once, each in a tab of its own, as `trace` reads it at one.

/** `order.do`: `look` reads `order.addresses` and presses nothing; `home` goes back to where the member stood before the first act; everything else is of drive-page.mjs. */
export async function walkStep(tab, order, fns) {
  const { ux, quiet, clean, unheard } = fns;
  if (order.do === 'home' && !order.address) { const address = ux.stood; delete ux.stood; return address ? fns.drive(tab, { ...order, address }, fns) : {}; }
  if (order.do !== 'look') { ux.stood ??= tab.url(); return fns.drive(tab, order, fns); }
  const context = tab.context(), seen = [], left = order.addresses.map((address, i) => ({ address, i }));
  const reads = async () => {
    const own = await quiet(context.newPage(), null);
    if (!own) return;
    while (left.length && !unheard()) {
      const { address, i } = left.shift(), one = await quiet(fns.record(own, { address, words: order.words, shot: order.shots?.[i] }, fns), null);
      const lines = one && !unheard() ? await quiet(own.evaluate(fns.wordsHere), []) : [];
      seen[i] = { ...one, address, lines: undefined, all: lines.filter((l) => !l.bar && !l.button).map((l) => clean(l.text).slice(0, 200)).slice(0, 400) };
    }
    await quiet(own.close());
  };
  await Promise.all(Array.from({ length: Math.min(order.tabs ?? 4, order.addresses.length) }, reads));
  return { seen };
}
