// Hangul lessons: the 14 basic consonants and 10 basic vowels, Revised Romanization (RR),
// Unicode syllable composition, and which heritage names each lesson's letters can read.
// The lesson pages in hangul.html carry the same letters as real text; scripts/check-hangul.js
// checks that both agree.
window.HANGUL = (() => {
  // [letter, RR at the start of a syllable, RR as a final (batchim), name, name in RR]
  const CONS = [
    ['ㄱ', 'g', 'k', '기역', 'giyeok'], ['ㄴ', 'n', 'n', '니은', 'nieun'], ['ㄷ', 'd', 't', '디귿', 'digeut'],
    ['ㄹ', 'r', 'l', '리을', 'rieul'], ['ㅁ', 'm', 'm', '미음', 'mieum'], ['ㅂ', 'b', 'p', '비읍', 'bieup'],
    ['ㅅ', 's', 't', '시옷', 'siot'], ['ㅇ', '', 'ng', '이응', 'ieung'], ['ㅈ', 'j', 't', '지읒', 'jieut'],
    ['ㅊ', 'ch', 't', '치읓', 'chieut'], ['ㅋ', 'k', 'k', '키읔', 'kieuk'], ['ㅌ', 't', 't', '티읕', 'tieut'],
    ['ㅍ', 'p', 'p', '피읖', 'pieup'], ['ㅎ', 'h', 't', '히읗', 'hieut'],
  ].map(([j, rr, fin, name, nameRr]) => ({ j, rr, fin, name, nameRr }));
  const VOWS = [['ㅏ', 'a'], ['ㅑ', 'ya'], ['ㅓ', 'eo'], ['ㅕ', 'yeo'], ['ㅗ', 'o'], ['ㅛ', 'yo'], ['ㅜ', 'u'], ['ㅠ', 'yu'], ['ㅡ', 'eu'], ['ㅣ', 'i']]
    .map(([j, rr]) => ({ j, rr, side: 'ㅏㅑㅓㅕㅣ'.includes(j) })); // side: written to the right of the consonant, else below

  // Each lesson adds letters and ends by reading one heritage name (key in data/heritage.js).
  const LESSONS = [
    { n: 1, cons: 'ㄱㄴㄹㅁㅅㅇ', vows: 'ㅏㅓㅗㅜㅡㅣ', key: 'seokguram', wrong: ['Sangguram', 'Seokmunam'] },
    { n: 2, cons: 'ㄷㅂㅈㅎ', vows: '', key: 'dolhareubang', wrong: ['Dalhareubang', 'Dolhaneubang'] },
    { n: 3, cons: '', vows: 'ㅑㅕㅛㅠ', key: 'gyeongbokgung', wrong: ['Gyeongbukgong', 'Gangbokgung'] },
    { n: 4, cons: 'ㅊㅋㅌㅍ', vows: '', key: 'changdeokgung', wrong: ['Jangdeokgung', 'Changdokgang'] },
  ];

  // RR of every heritage name written only with basic letters (whole-word RR includes sound
  // changes such as 굴+암 -> guram and 한라 -> halla, so it is spelled out, not computed).
  const READ = {
    seokguram: 'Seokguram', dolhareubang: 'Dolhareubang', gyeongbokgung: 'Gyeongbokgung', changdeokgung: 'Changdeokgung',
    jongmyo: 'Jongmyo', manjanggul: 'Manjanggul', hallasan: 'Hallasan', yongduam: 'Yongduam',
    beomeosa: 'Beomeosa Iljumun', jagalchi: 'Jagalchi Sijang', seongsan: 'Seongsan Ilchulbong',
    jeongbang: 'Jeongbang Pokpo', bulguksa: 'Bulguksa Dabotap', seongeup: 'Seongeup Minsok Maeul',
    yangdong: 'Gyeongju Yangdong Maeul', pensive: 'Geumdong Bangasayusang',
    paldalmun: 'Paldalmun', jeonjuhanok: 'Jeonju Hanok Maeul', gyeonggijeon: 'Gyeonggijeon', jeondong: 'Jeondong Seongdang',
    pungnammun: 'Pungnammun', bongjeongsa: 'Bongjeongsa',
  };

  const L = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const V = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
  const T = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
  const cons = (j) => CONS.find((c) => c.j === j);
  const vow = (j) => VOWS.find((v) => v.j === j);

  const compose = (l, v, t = '') => String.fromCharCode(0xac00 + (L.indexOf(l) * 21 + V.indexOf(v)) * 28 + T.indexOf(t));
  const decompose = (ch) => {
    const c = ch.charCodeAt(0) - 0xac00;
    return c < 0 || c > 11171 ? null : [L[Math.floor(c / 588)], V[Math.floor((c % 588) / 28)], T[c % 28]];
  };
  // one syllable on its own (no sound changes across syllables); basic letters only
  const romanize = (ch) => {
    const [l, v, t] = decompose(ch);
    return cons(l).rr + vow(v).rr + (t ? cons(t).fin : '');
  };
  const jamo = (word) => [...word].flatMap((ch) => (decompose(ch) || []).filter(Boolean));
  // letters known after lesson n
  const known = (n) => new Set(LESSONS.filter((x) => x.n <= n).flatMap((x) => [...x.cons, ...x.vows]));
  const canRead = (word, n) => { const k = known(n); return jamo(word).every((j) => k.has(j)); };

  return { CONS, VOWS, LESSONS, READ, cons, vow, compose, decompose, romanize, jamo, known, canRead };
})();
