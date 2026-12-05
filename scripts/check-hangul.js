// node scripts/check-hangul.js — checks data/hangul.js against Unicode, the lesson words and hangul.html.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
global.window = {};
require('../data/heritage.js');
require('../data/hangul.js');
const H = window.HANGUL;
const items = Object.fromEntries(window.HERITAGE.map((h) => [h.key, h]));

assert.strictEqual(H.compose('ㄱ', 'ㅏ'), '가');
assert.strictEqual(H.compose('ㅎ', 'ㅏ', 'ㄴ'), '한');
assert.strictEqual(H.compose('ㄱ', 'ㅕ', 'ㅇ'), '경');
assert.deepStrictEqual(H.decompose('궁'), ['ㄱ', 'ㅜ', 'ㅇ']);
for (const [s, rr] of [['경', 'gyeong'], ['복', 'bok'], ['석', 'seok'], ['암', 'am'], ['르', 'reu'], ['덕', 'deok'], ['읍', 'eup']]) {
  assert.strictEqual(H.romanize(s), rr, s);
}
assert.strictEqual(H.CONS.length, 14);
assert.strictEqual(H.VOWS.length, 10);

// lessons cover each letter exactly once, and each lesson word is readable by then
const all = H.LESSONS.flatMap((l) => [...l.cons, ...l.vows]);
assert.strictEqual(new Set(all).size, 24);
for (const l of H.LESSONS) {
  assert.ok(H.canRead(items[l.key].nameKo, l.n), `lesson ${l.n}: ${l.key}`);
  assert.ok(l.n === 1 || !H.canRead(items[l.key].nameKo, l.n - 1), `lesson ${l.n} word needs its new letters`);
}
// every READ name uses basic letters only and exists in the heritage data
for (const k of Object.keys(H.READ)) assert.ok(items[k] && H.canRead(items[k].nameKo, 4), k);
// heritage names readable with basic letters all have an RR spelling
for (const it of window.HERITAGE) if (H.canRead(it.nameKo, 4)) assert.ok(H.READ[it.key], `missing READ for ${it.key}`);

// the letter cards in hangul.html match the tables and sit in the right lesson
const html = fs.readFileSync(path.join(__dirname, '..', 'hangul.html'), 'utf8');
const lessonOf = {};
html.split(/data-lesson="/).slice(1).forEach((chunk) => {
  const n = +chunk[0];
  for (const m of chunk.matchAll(/data-j="(.)" data-rr="([a-z]*)"(?: data-fin="([a-z]+)")?/g)) {
    lessonOf[m[1]] = n;
    const c = H.cons(m[1]), v = H.vow(m[1]);
    if (c) { assert.strictEqual(m[2], c.rr, m[1]); assert.strictEqual(m[3], c.fin, m[1]); } else assert.strictEqual(m[2], v.rr, m[1]);
  }
});
for (const l of H.LESSONS) for (const j of [...l.cons, ...l.vows]) assert.strictEqual(lessonOf[j], l.n, `${j} in lesson ${l.n}`);
console.log('hangul checks ok');
