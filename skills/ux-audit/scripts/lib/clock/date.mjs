// What moves "today" for the code of one realm: in a Node server (shift.mjs) and in a page of a member (../person/clock.mjs). It is sent to the page as
// text, so it uses nothing from outside itself. Only what is said of "now" moves: a moment that was given stays, and so do timers and `performance`.
export function moveDates(scope, shiftOf) {
  const Real = scope.Date, realNow = Real.now.bind(Real), now = () => realNow() + shiftOf();
  const Moved = new Proxy(Real, {
    construct: (target, args, as) => Reflect.construct(target, args.length ? args : [now()], as),
    apply: () => String(new Real(now())),
  });
  Object.defineProperty(Real, 'now', { value: { now: () => now() }.now, writable: true, configurable: true, enumerable: false });
  Object.defineProperty(Real.prototype, 'constructor', { value: Moved, writable: true, configurable: true, enumerable: false });
  scope.Date = Moved;
  /* Intl takes "now" from inside the engine when it is given nothing */
  const Format = scope.Intl?.DateTimeFormat?.prototype;
  if (!Format) return;
  const own = Object.getOwnPropertyDescriptor(Format, 'format'), bound = new WeakMap();
  Object.defineProperty(Format, 'format', { ...own, get() {
    if (!bound.has(this)) { const real = own.get.call(this); bound.set(this, (date) => real(date === undefined ? now() : date)); }
    return bound.get(this);
  } });
  const parts = Format.formatToParts;
  Format.formatToParts = { formatToParts(date) { return parts.call(this, date === undefined ? now() : date); } }.formatToParts;
}
