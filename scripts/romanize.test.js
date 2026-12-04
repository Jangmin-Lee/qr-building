// node scripts/romanize.test.js — checks the sound rules (romanize.js), including names not in its list
const assert = require('assert');
const { byRules, toHangul, NAMES } = require('../romanize.js');

const RULES = {
  lily: '릴리', ella: '엘라', mia: '미아', luna: '루나', sam: '샘', jack: '잭', kate: '케이트', mike: '마이크',
  steve: '스티브', emily: '에밀리', justin: '저스틴', victor: '빅터', maya: '마야', hannah: '한나', scott: '스콧',
  olivia: '올리비아', amelia: '아멜리아', isabella: '이사벨라', emma: '엠마', anna: '안나', max: '맥스',
  peter: '페터', oliver: '올리버', harper: '하퍼', oscar: '오스카', rose: '로즈', jane: '제인', kyle: '카일',
  sandra: '샌드라', grace: '그레이스', nicole: '니콜', dylan: '딜런', connor: '코너', josh: '조시',
  lucas: '루카스', leo: '레오', zoe: '조이', quinn: '퀸', mateo: '마테오', hunter: '헌터',
};
let bad = 0;
for (const [name, want] of Object.entries(RULES)) {
  const got = byRules(name);
  if (got !== want) { bad++; console.log(`  ${name}: got ${got}, want ${want}`); }
}
assert.strictEqual(bad, 0, `${bad} rule mismatches`);

assert.deepStrictEqual(toHangul('Emma'), { hangul: '엠마', source: 'list' });
assert.deepStrictEqual(toHangul('José'), { hangul: '호세', source: 'list' });
assert.deepStrictEqual(toHangul('Sandra Bell'), { hangul: '샌드라 벨', source: 'rules' });
assert.deepStrictEqual(toHangul('민준'), { hangul: '민준', source: 'hangul' });
assert.deepStrictEqual(toHangul('  '), { hangul: '', source: 'none' });
assert.deepStrictEqual(toHangul('123'), { hangul: '', source: 'none' });
// every rule output is pure Hangul syllables
for (const n of Object.keys(NAMES)) assert.match(byRules(n), /^[가-힣]+$/, n);
console.log('romanize: all checks passed');
