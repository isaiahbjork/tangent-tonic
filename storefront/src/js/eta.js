import { HOLIDAYS } from '../data/flavours.js';
// Honest delivery estimate: orders placed before 2 pm Pacific on a weekday ship that day,
// UPS Ground takes 3 business days. Nothing resets on reload; it is computed from the clock.
const CUTOFF_HOUR_PT = 14;
const fmt = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'America/Los_Angeles' });

function ptParts(d) {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short' }).formatToParts(d);
  const o = Object.fromEntries(p.map((x) => [x.type, x.value]));
  return { wd: o.weekday, h: +o.hour % 24, m: +o.minute };
}
const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' });
// "weekend" = any day the warehouse doesn't ship: Saturday, Sunday or a listed holiday
const isWeekend = (d) => ['Sat', 'Sun'].includes(ptParts(d).wd) || HOLIDAYS.includes(ymd.format(d));
const addDays = (d, n) => new Date(d.getTime() + n * 864e5);

export function estimate(now = new Date()) {
  let ship = now;
  const { h, m } = ptParts(now);
  let msLeft = ((CUTOFF_HOUR_PT - h) * 60 - m) * 60000;
  if (isWeekend(now) || msLeft <= 0) {
    ship = addDays(now, 1);
    while (isWeekend(ship)) ship = addDays(ship, 1);
    msLeft = null;
  }
  let arrive = ship, biz = 0;
  while (biz < 3) { arrive = addDays(arrive, 1); if (!isWeekend(arrive)) biz++; }
  return { msLeft, ship, arrive, arriveText: fmt.format(arrive), shipText: fmt.format(ship) };
}

export function etaText(now = new Date()) {
  const e = estimate(now);
  if (e.msLeft != null) {
    const hrs = Math.floor(e.msLeft / 36e5), mins = Math.floor((e.msLeft % 36e5) / 6e4);
    return `Order in the next <strong>${hrs ? hrs + ' h ' : ''}${mins} min</strong> for dispatch today. Arrives <strong>${e.arriveText}</strong>.`;
  }
  return `Ships ${e.shipText}. Arrives <strong>${e.arriveText}</strong>.`;
}
