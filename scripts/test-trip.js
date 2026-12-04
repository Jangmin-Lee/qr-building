// node scripts/test-trip.js — self-check for the trip planner heuristic in trip.js
const assert = require('assert');
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const T = require('../trip.js');
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../data/heritage.js'), 'utf8'), ctx);
const ITEMS = ctx.window.HERITAGE;
const keysOf = (r, n) => ITEMS.filter((it) => it.region === r).slice(0, n).map((it) => it.key);

// every pick lands on exactly one day, whatever the day count
for (const days of [1, 2, 3, 5, 9, 14]) for (const from of ['seoul', 'busan', 'jeju']) {
  const keys = [...keysOf('seoul', 6), ...keysOf('gyeongju', 4), ...keysOf('jeju', 3), ...keysOf('busan', 2)];
  const p = T.plan(ITEMS, keys, days, from);
  const got = p.days.flatMap((d) => d.stops.flatMap((s) => s.items.map((it) => it.key))).sort();
  assert.deepStrictEqual(got, keys.slice().sort(), `days=${days} from=${from}`);
  assert.strictEqual(p.days.length, Math.max(days, 4));
  assert.strictEqual(p.route[0], from);
}
// Seoul start, Seoul+Gyeongju+Busan: goes down the peninsula, KTX into Gyeongju
const p = T.plan(ITEMS, [...keysOf('busan', 2), ...keysOf('gyeongju', 3), ...keysOf('seoul', 2)], 5, 'seoul');
assert.deepStrictEqual(p.route, ['seoul', 'gyeongju', 'busan']);
assert.strictEqual(p.days[0].arrive.airport, 'Incheon (ICN)');
assert.ok(p.days.find((d) => d.region === 'gyeongju').leg.label.startsWith('KTX Seoul'));
// landing in Busan with only Seoul picks: first day is a travel day
const q = T.plan(ITEMS, keysOf('seoul', 3), 2, 'busan');
assert.strictEqual(q.days[0].leg.label, 'KTX Busan → Seoul');
// museum objects under one roof are one stop
assert.strictEqual(T.stopsFor(ITEMS.filter((it) => /National Museum of Korea/.test(it.place))).length, 1);
// bad input from a shared URL is clamped
assert.strictEqual(T.plan(ITEMS, ['nope'], 99, 'mars').days.length, 0);
assert.strictEqual(T.plan(ITEMS, keysOf('jeju', 1), 99, 'mars').days.length, T.MAX_DAYS);
console.log('trip planner ok');
