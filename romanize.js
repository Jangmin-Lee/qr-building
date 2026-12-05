// Latin-letter name -> Hangul, the way Korean signs and media spell foreign names.
// 1) a list of common given names with their usual Korean spelling, 2) sound rules for the rest.
// English spelling is not phonetic, so the rules are an honest approximation; the page offers a
// manual override. Works in the browser (window.Romanize) and in Node (module.exports) for tests.
(() => {
  'use strict';

  // Usual Korean spellings (as in Korean press / 외래어 표기 practice), lower-case keys
  const NAMES = {
    emma: '엠마', olivia: '올리비아', ava: '에이바', sophia: '소피아', sofia: '소피아', isabella: '이사벨라',
    mia: '미아', amelia: '아멜리아', harper: '하퍼', evelyn: '에벌린', abigail: '애비게일', emily: '에밀리',
    charlotte: '샬럿', chloe: '클로이', grace: '그레이스', lily: '릴리', hannah: '한나', anna: '안나',
    sarah: '사라', sara: '사라', laura: '로라', julia: '줄리아', lucy: '루시', ella: '엘라', zoe: '조이',
    zoey: '조이', nora: '노라', luna: '루나', maya: '마야', leah: '레아', jessica: '제시카',
    jennifer: '제니퍼', jenny: '제니', ashley: '애슐리', megan: '메건', rachel: '레이철', rebecca: '레베카',
    nicole: '니콜', natalie: '내털리', michelle: '미셸', maria: '마리아', marie: '마리', sophie: '소피',
    lea: '레아', valentina: '발렌티나', camila: '카밀라', lucia: '루시아', isabel: '이사벨', ana: '아나',
    gabriela: '가브리엘라', aisha: '아이샤', fatima: '파티마', priya: '프리야', siti: '시티', putri: '푸트리',
    yuki: '유키', sakura: '사쿠라', hana: '하나', kate: '케이트', katie: '케이티', alice: '앨리스',
    amy: '에이미', claire: '클레어', elizabeth: '엘리자베스', victoria: '빅토리아', madison: '매디슨',
    taylor: '테일러', jasmine: '재스민', samantha: '서맨사', stephanie: '스테파니', linda: '린다',
    mary: '메리', susan: '수전', karen: '캐런', lisa: '리사', helen: '헬렌', julie: '줄리', eva: '에바',
    elena: '엘레나', clara: '클라라', mila: '밀라', freya: '프레야', isla: '아일라', ruby: '루비',
    scarlett: '스칼릿', aria: '아리아', layla: '레일라', riley: '라일리', nina: '니나', diana: '다이애나',
    liam: '리암', noah: '노아', oliver: '올리버', james: '제임스', william: '윌리엄', benjamin: '벤저민',
    lucas: '루카스', henry: '헨리', alexander: '알렉산더', alex: '알렉스', michael: '마이클', daniel: '대니얼',
    matthew: '매슈', david: '데이비드', john: '존', jack: '잭', joseph: '조지프', samuel: '새뮤얼', sam: '샘',
    ethan: '이선', jacob: '제이컵', logan: '로건', mason: '메이슨', leo: '레오', max: '맥스', thomas: '토마스',
    tom: '톰', chris: '크리스', christopher: '크리스토퍼', andrew: '앤드루', ryan: '라이언', kevin: '케빈',
    brian: '브라이언', jason: '제이슨', eric: '에릭', mark: '마크', paul: '폴', peter: '피터', robert: '로버트',
    george: '조지', harry: '해리', charlie: '찰리', oscar: '오스카', jayden: '제이든', aiden: '에이든',
    nathan: '네이선', adam: '애덤', luke: '루크', mateo: '마테오', santiago: '산티아고', diego: '디에고',
    juan: '후안', carlos: '카를로스', luis: '루이스', jose: '호세', miguel: '미겔', pablo: '파블로',
    gabriel: '가브리엘', rafael: '라파엘', muhammad: '무함마드', mohammed: '모하메드', ahmed: '아흐메드',
    ali: '알리', omar: '오마르', arjun: '아르준', rahul: '라훌', kenji: '겐지', felix: '펠릭스', lukas: '루카스',
    jonas: '요나스', finn: '핀', louis: '루이', hugo: '휴고', elijah: '일라이자', isaac: '아이작', owen: '오언',
    dylan: '딜런', tyler: '타일러', kyle: '카일', steve: '스티브', steven: '스티븐', ben: '벤', nick: '닉',
    josh: '조시', joshua: '조슈아', anthony: '앤서니', tony: '토니', jake: '제이크', sean: '숀', shawn: '숀',
    connor: '코너', evan: '에번', ian: '이언', julian: '줄리언', adrian: '에이드리언', joe: '조', jim: '짐',
    richard: '리처드', edward: '에드워드', charles: '찰스', martin: '마틴', simon: '사이먼', patrick: '패트릭',
    marco: '마르코', antonio: '안토니오', francesco: '프란체스코', ivan: '이반', dmitri: '드미트리',
    noel: '노엘', kai: '카이', theo: '테오', arthur: '아서', jamie: '제이미', jordan: '조던', morgan: '모건',
  };

  // Hangul syllable = 0xAC00 + (L * 21 + V) * 28 + T
  const L = { p: 17, b: 7, t: 16, d: 3, k: 15, g: 0, f: 17, v: 7, s: 9, z: 12, sh: 9, ch: 14, j: 12, th: 9, m: 6, n: 2, ng: 11, l: 5, r: 5, h: 18 };
  const V = { a: 0, ae: 1, eo: 4, e: 5, o: 8, u: 13, eu: 18, i: 20 };
  const YV = { a: 2, ae: 3, eo: 6, e: 7, o: 12, u: 17, i: 20, eu: 18 }; // after a y glide (and sh)
  const WV = { a: 9, ae: 10, eo: 14, e: 15, o: 14, i: 16, u: 13, eu: 16 }; // after a w glide
  const CODA = { m: 16, n: 4, ng: 21, l: 8, p: 17, t: 19, k: 1 };
  const VOW = 'aeiou';
  const isV = (ch) => VOW.includes(ch) || 'AEIOUY'.includes(ch);

  // spelling -> tokens: { c } consonant, or { v: [jamo keys], short } vowel
  function tokens(word) {
    let w = word.toLowerCase().replace(/[^a-z]/g, '');
    if (!w) return [];
    w = w.replace(/c([eiy])/g, '\u00df$1').replace(/ck/g, 'k').replace(/c(?!h)/g, 'k').replace(/g([eiy])/g, 'j$1').replace(/^x/, 'z').replace(/x/g, 'ks')
      .replace(/qu?/g, 'kw').replace(/ph/g, 'f').replace(/^kn/, 'n').replace(/^wr/, 'r')
      .replace(/wh/g, 'w').replace(/^chr/, 'kr').replace(/gh/g, (m, i) => (i === 0 ? 'g' : ''));
    // magic e: a_e -> "ay", i_e -> "eye", ... (Kate, Mike, Steve, Luke, Rose)
    w = w.replace(/(^|[^aeiou])([aeiouy])([^aeiouywr])e$/, (m, pre, v, c) => pre + v.toUpperCase() + (c === 's' ? 'z' : c));
    w = w.replace(/\u00df/g, 's'); // soft c is an s, but never voiced by the magic e (Grace)
    if (/[^aeiou]e$/.test(w) && w.length > 3) w = w.slice(0, -1); // silent final e (Belle, Anne, Brooke)
    w = w.replace(/ey$/, 'i').replace(/([^aeiou])y$/, '$1i').replace(/([^aeiou])y([^aeiou]|$)/g, '$1i$2');

    const out = [];
    const DIG = [['ee', ['i']], ['ea', ['i']], ['ie', ['i']], ['oo', ['u']], ['ou', ['u']], ['oa', ['o']],
      ['oe', ['o', 'i']], ['au', ['o']], ['aw', ['o']], ['ow', ['o']], ['ew', ['u']], ['oi', ['o', 'i']], ['oy', ['o', 'i']],
      ['ai', ['e', 'i']], ['ay', ['e', 'i']], ['ei', ['e', 'i']], ['ey', ['e', 'i']]];
    const LONG = { A: ['e', 'i'], I: ['a', 'i'], O: ['o'], U: ['u'], E: ['i'], Y: ['a', 'i'] };
    let i = 0;
    while (i < w.length) {
      const two = w.slice(i, i + 2), next2 = w[i + 2];
      const dig = DIG.find(([s]) => s === two);
      // "ay"/"ey"/"oy"/"aw"/"ow" before a vowel: the y/w starts the next syllable (Maya, Rowan)
      if (dig && !('yw'.includes(two[1]) && next2 && isV(next2))) { out.push({ v: dig[1] }); i += 2; continue; }
      const ch = w[i];
      if (LONG[ch]) { out.push({ v: LONG[ch] }); i++; continue; }
      if (VOW.includes(ch)) { out.push({ v: [ch === 'a' ? 'a' : ch], short: true, letter: ch }); i++; continue; }
      const tri = ['tch', 'sch'].find((s) => w.startsWith(s, i));
      if (tri) { out.push({ c: tri === 'tch' ? 'ch' : 'sh' }); i += 3; continue; }
      if (['sh', 'ch', 'th', 'ng'].includes(two) && !(two === 'ng' && next2 && (isV(next2) || 'rl'.includes(next2)))) {
        out.push({ c: two === 'th' && i === 0 ? 't' : two }); i += 2; continue;
      }
      if (ch === 'y' || ch === 'w') { out.push({ c: ch }); i++; continue; }
      const prev = out[out.length - 1];
      if (prev && prev.c === ch) { prev.double = true; i++; continue; }
      out.push({ c: ch }); i++;
    }
    return out;
  }

  const sylCode = (l, v, t = 0) => String.fromCharCode(0xac00 + (l * 21 + v) * 28 + t);

  function byRules(word) {
    const tk = tokens(word);
    const isVow = (t) => t && t.v;
    // vowel colouring: r after a vowel and not before one, short a/u in closed syllables
    for (let k = 0; k < tk.length; k++) {
      const t = tk[k], n1 = tk[k + 1], n2 = tk[k + 2];
      if (!isVow(t)) continue;
      if (n1 && n1.c === 'r' && !n1.double && !isVow(n2)) {
        const last = t.v.length - 1, x = t.v[last];
        const end = !n2;
        t.v = t.v.slice(); t.v[last] = x === 'a' ? 'a' : x === 'o' ? (end ? 'eo' : 'o') : x === 'i' && !t.short ? 'i' : 'eo';
        if (x === 'i' && !t.short) t.v.push('eo'); // "ire" -> 아이어
        n1.silent = true; t.r = true;
        continue;
      }
      const closed = n1 && n1.c && !n1.double && !'rwyh'.includes(n1.c) && (!n2 || (n2.c && n2.c !== n1.c && !'lrwy'.includes(n2.c)));
      const first = !tk.slice(0, k).some(isVow); // stressed, roughly
      if (t.short && closed && t.letter === 'a') t.v = [first ? 'ae' : n1.c === 's' ? 'a' : 'eo']; // Sam, Dylan, Lucas
      if (t.short && closed && t.letter === 'u' && first) t.v = ['eo'];
      if (t.short && closed && t.letter === 'o' && !first) t.v = ['eo']; // Brandon, Wilson
    }
    const syl = []; // { l, v, t }
    let onset = null, glide = null;
    const lastSyl = () => syl[syl.length - 1];
    const prevIsVowel = (k) => isVow(tk[k - 1]) || (tk[k - 1] && tk[k - 1].silent && isVow(tk[k - 2]));
    for (let k = 0; k < tk.length; k++) {
      const t = tk[k], nx = tk[k + 1];
      if (t.silent) continue;
      if (isVow(t)) {
        t.v.forEach((jv, q) => {
          const g = q === 0 ? glide : null, on = q === 0 ? onset : null;
          const table = g === 'y' || on === 'sh' ? YV : g === 'w' ? WV : V;
          syl.push({ l: on ? L[on] : 11, v: table[jv], t: 0 });
        });
        onset = null; glide = null;
        continue;
      }
      const c = t.c;
      const beforeVowel = isVow(nx) || ((nx && (nx.c === 'y' || nx.c === 'w')) && isVow(tk[k + 2]) && c !== 'y' && c !== 'w');
      if (c === 'y' || c === 'w') { if (isVow(nx)) glide = c; continue; }
      if (beforeVowel) {
        const ps = lastSyl();
        if (ps && !ps.t && prevIsVowel(k)) {
          if (c === 'l') ps.t = CODA.l; // Olivia -> 올리비아
          else if (t.double && (c === 'm' || c === 'n') && nx.v && nx.v[0] === 'a') ps.t = CODA[c]; // Emma, Anna
        }
        onset = c === 'ng' ? 'n' : c;
        continue;
      }
      // consonant that does not start a syllable
      const ps = lastSyl();
      const afterV = ps && !ps.t && prevIsVowel(k);
      if (afterV && (c === 'm' || c === 'n' || c === 'ng' || c === 'l')) { ps.t = CODA[c]; continue; }
      if (afterV && 'ptk'.includes(c) && tk[k - 1].short && !(nx && 'lrwy'.includes(nx.c))) { ps.t = CODA[c]; continue; }
      if (c === 'h' || (c === 'r' && afterV)) continue;
      if (!L[c] && L[c] !== 0) continue;
      syl.push({ l: L[c], v: c === 'sh' || c === 'ch' || c === 'j' ? V.i : V.eu, t: 0 });
    }
    return syl.map((s) => sylCode(s.l, s.v, s.t)).join('');
  }

  const HANGUL = /[ᄀ-ᇿ㄰-㆏가-힯]/;

  // full input -> { hangul, source: 'list' | 'rules' | 'hangul' | 'none' }
  function toHangul(input) {
    const text = String(input || '').normalize('NFC').trim();
    if (!text) return { hangul: '', source: 'none' };
    if (HANGUL.test(text)) return { hangul: text.replace(/[^가-힯㄰-㆏ ]/g, '').trim(), source: 'hangul' };
    const raw = text.normalize('NFKD').replace(/[̀-ͯ]/g, ''); // José -> Jose
    const words = raw.split(/[\s\-_.]+/).filter((x) => /[a-z]/i.test(x)).slice(0, 3);
    if (!words.length) return { hangul: '', source: 'none' };
    let fromList = true;
    const hangul = words.map((wd) => {
      const key = wd.toLowerCase().replace(/[^a-z]/g, '');
      if (NAMES[key]) return NAMES[key];
      fromList = false;
      return byRules(key);
    }).join(' ');
    return { hangul, source: fromList ? 'list' : 'rules' };
  }

  const api = { toHangul, byRules, NAMES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.Romanize = api;
})();
