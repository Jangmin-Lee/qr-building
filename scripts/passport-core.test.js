// node scripts/passport-core.test.js
const assert = require('assert');
global.window = global;
require('../passport-core.js');
require('../data/heritage.js');
require('../data/passport.js');
const { codeFor, distanceKm, badgeLevel, parseHash, stampUrl } = window.PassportCore;

assert.match(codeFor('jongmyo'), /^[0-9a-z]{6}$/);
assert.notStrictEqual(codeFor('jongmyo'), codeFor('jongmyo2'));
const d = distanceKm([37.5796, 126.977], [35.1796, 129.0756]); // Seoul -> Busan, about 325 km
assert.ok(d > 300 && d < 350, d);
assert.strictEqual(distanceKm([33.5, 126.5], [33.5, 126.5]), 0);
assert.deepStrictEqual([0, 4, 5, 9, 10].map((n) => badgeLevel(n, 10)), [0, 0, 1, 1, 2]);
assert.deepStrictEqual(parseHash(stampUrl('passport.html', 'bell').slice('passport.html'.length)), { stamp: 'bell', code: codeFor('bell') });
for (const h of window.HERITAGE) assert.ok(window.PASSPORT_SITES[h.key], `no check-in site for ${h.key}`);
console.log('passport-core ok');
