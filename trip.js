// Trip planner heuristic: picked heritage items -> day-by-day route grouped by region.
// Pure (no DOM) so scripts/test-trip.js can run it under Node. All travel times are rough.
(() => {
  'use strict';

  // Where an international visitor lands; Gyeongju has no international airport.
  const ENTRY = {
    seoul: { airport: 'Incheon (ICN)', hint: 'AREX airport train to Seoul Station', time: '~1h' },
    busan: { airport: 'Gimhae (PUS)', hint: 'Light rail + metro into Busan', time: '~1h' },
    jeju: { airport: 'Jeju (CJU)', hint: 'Bus or taxi into Jeju City', time: '~20m' },
  };
  // [a, b, mode, door-to-door hours for day budgeting, shown time, label a->b, label b->a]
  const LEG_ROWS = [
    ['seoul', 'gyeongju', 'rail', 3, '~2h 10m', 'KTX Seoul → Gyeongju (Singyeongju)', 'KTX Gyeongju (Singyeongju) → Seoul'],
    ['seoul', 'busan', 'rail', 3.5, '~2h 40m', 'KTX Seoul → Busan', 'KTX Busan → Seoul'],
    ['gyeongju', 'busan', 'rail', 1.5, '~40m', 'Train Gyeongju → Busan', 'Train Busan → Gyeongju'],
    ['seoul', 'jeju', 'flight', 3, '~1h 10m', 'Flight Gimpo (GMP) → Jeju', 'Flight Jeju → Gimpo (GMP)'],
    ['busan', 'jeju', 'flight', 2.5, '~1h', 'Flight Gimhae (PUS) → Jeju', 'Flight Jeju → Gimhae (PUS)'],
    ['gyeongju', 'jeju', 'flight', 4, '~3h', 'Train to Busan, then flight to Jeju', 'Flight Jeju → Busan, then train to Gyeongju'],
  ];
  const LEGS = {};
  for (const [a, b, mode, h, time, ab, ba] of LEG_ROWS) {
    LEGS[`${a}>${b}`] = { from: a, to: b, mode, h, time, label: ab };
    LEGS[`${b}>${a}`] = { from: b, to: a, mode, h, time, label: ba };
  }
  const leg = (a, b) => LEGS[`${a}>${b}`] || null;
  const DAY_HOURS = 7;
  const MAX_DAYS = 14;

  // museum items under one roof become a single stop
  function stopsFor(items) {
    const out = [], byPlace = {};
    for (const it of items) {
      const shared = /Museum|Park/.test(it.place);
      if (shared && byPlace[it.place]) { byPlace[it.place].items.push(it); continue; }
      const s = { place: it.place, items: [it] };
      if (shared) byPlace[it.place] = s;
      out.push(s);
    }
    for (const s of out) s.h = s.items.length > 1 ? Math.min(4, 2 + 0.5 * s.items.length) : 2;
    return out;
  }
  const hoursOf = (stops) => stops.reduce((a, s) => a + s.h, 0);

  // keys: picked item keys; days: wanted trip length; from: entry city key
  function plan(ITEMS, keys, days, from) {
    const picked = ITEMS.filter((it) => keys.includes(it.key));
    days = Math.max(1, Math.min(MAX_DAYS, Math.round(days) || 1));
    if (!ENTRY[from]) from = 'seoul';
    if (!picked.length) return { days: [], route: [], from, wanted: days, needed: 0, short: false };

    // route: start at the entry city, then always hop to the closest region not yet visited
    const left = [...new Set(picked.map((it) => it.region))];
    const route = [];
    let at = from;
    while (left.length) {
      left.sort((a, b) => (a === at ? -1 : b === at ? 1 : leg(at, a).h - leg(at, b).h));
      at = left.shift();
      route.push(at);
    }

    const R = route.map((r, i) => {
      const stops = stopsFor(picked.filter((it) => it.region === r));
      const prev = i ? route[i - 1] : from;
      const inLeg = prev !== r ? leg(prev, r) : null;
      return { region: r, stops, inLeg, need: hoursOf(stops) + (inLeg ? inLeg.h : 0), n: 1 };
    });
    // every region gets a day; spare days go where the hours per day are highest
    for (let spare = days - R.length; spare > 0; spare--) R.reduce((a, b) => (b.need / b.n > a.need / a.n ? b : a)).n++;

    const out = [];
    for (const r of R) {
      const rest = r.stops.slice();
      for (let d = 0; d < r.n; d++) {
        const travel = d === 0 && r.inLeg ? r.inLeg.h : 0;
        const target = (hoursOf(rest) + travel) / (r.n - d);
        const today = [];
        let used = travel;
        // fill toward an even share; one stop minimum; the region's last day takes whatever is left
        while (rest.length && (!today.length || used + rest[0].h <= target + 1 || d === r.n - 1)) {
          used += rest[0].h;
          today.push(rest.shift());
        }
        out.push({
          n: out.length + 1, region: r.region, stops: today, hours: used,
          leg: d === 0 ? r.inLeg : null,
          arrive: out.length === 0 ? { city: from, ...ENTRY[from] } : null,
          dayInRegion: d + 1, daysInRegion: r.n,
        });
      }
    }
    const needed = R.reduce((a, r) => a + Math.max(1, Math.ceil(r.need / DAY_HOURS)), 0);
    return { days: out, route, from, wanted: days, needed, short: needed > days };
  }

  const api = { plan, leg, stopsFor, ENTRY, MAX_DAYS, DAY_HOURS };
  if (typeof module !== 'undefined') module.exports = api;
  else window.TripPlan = api;
})();
