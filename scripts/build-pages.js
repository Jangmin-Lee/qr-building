#!/usr/bin/env node
// Generates crawlable static guide pages from data/heritage.js (Node standard library only):
//   places/<key>.html   one page per heritage item (live 3D ASCII model + visitor info)
//   regions/<key>.html  one page per region ("things to do in ...")
//   places/index.html   hub listing every place
//   seasons/<key>.html  one page per season (data/seasons.js), seasons/index.html
//   partners/kiosk.html sales page for the kiosk / signage mode (kiosk.html, kiosk.js)
//   food/<region>.html  what to eat per region (data/food.js), food/index.html
//   <locale>/places/..., <locale>/regions/...   the place / region / hub pages in ja, zh-hant, th (LOCALES)
//   index.html          site root: sends visitors to korea.html (old tree QR links to tree.html)
//   sitemap.xml, robots.txt
// and stamps the domain into the canonical / hreflang / OG tags of the hand-written pages (STATIC).
// The domain lives in site-config.js (also read by postcard.js for the card watermark + QR).
// usage: node scripts/build-pages.js                       (domain from site-config.js)
//        SITE_URL=https://your-domain node scripts/build-pages.js   (also rewrites site-config.js)
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
// one domain for everything; placeholder (.example is reserved) until the real one is chosen
const CONFIG = path.join(ROOT, 'site-config.js');
const cfg = {};
vm.runInNewContext(fs.readFileSync(CONFIG, 'utf8'), { window: cfg });
const SITE = (process.env.SITE_URL || cfg.SITE_URL).replace(/\/$/, '');
if (!/^https?:\/\/[^/\s"]+$/.test(SITE)) throw new Error(`SITE_URL must look like https://domain, got ${SITE}`);
// a QR of the placeholder domain would not open on a phone: mylist.html leaves the QR button out until SITE_URL is real
const SITE_LIVE = !SITE.includes('.example');
if (SITE !== cfg.SITE_URL) fs.writeFileSync(CONFIG, fs.readFileSync(CONFIG, 'utf8').replace(/window\.SITE_URL = '[^']*'/, `window.SITE_URL = '${SITE}'`));
// hand-written pages whose canonical / hreflang / og:url / og:image get the domain stamped in
const STATIC = ['korea.html', 'heritage.html', 'postcard.html', 'hangul.html', 'gallery.html', 'studio.html', 'kiosk.html'];
// internal tools: og tags stamped, but noindex, no canonical and not in sitemap.xml
const NOINDEX = ['studio.html', 'kiosk.html'];
const BRAND = 'Korea in ASCII';
// Place / region / hub pages per locale: en at the root, the others under /<code>/ (seasons/ stays English-only).
// UI copy, place / region text and translated checked facts: data/locales/<code>.json; en.json defines the ui keys.
const LOCALES = ['en', 'ja', 'zh-hant', 'th'].map((c) => ({ ...JSON.parse(fs.readFileSync(path.join(ROOT, `data/locales/${c}.json`), 'utf8')), dir: c === 'en' ? '' : `${c}/` }));
const EN = LOCALES[0];
// false until a native reviewer signs off the translations: ja / zh-hant / th pages are noindex, out of
// sitemap.xml, and no page has hreflang to them. true: reciprocal hreflang + sitemap alternates for every locale.
const LOCALES_INDEXABLE = false;
let INDEXABLE = LOCALES_INDEXABLE; // the self-check renders the site in both modes

const win = {};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'data/heritage.js'), 'utf8'), { window: win });
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'data/hangul.js'), 'utf8'), { window: win });
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'data/seasons.js'), 'utf8'), { window: win });
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'data/food.js'), 'utf8'), { window: win });
const { REGIONS, HERITAGE: ITEMS, HANGUL, SEASONS, MONTHS, FOOD, FOOD_REGIONS, FOOD_CHECKED, hasSeasonPicks } = win;
const tripPicks = (...a) => [...win.tripPicks(...a)]; // spread: vm arrays have another realm's prototype (deepStrictEqual)
// place key -> Hangul lesson that ends by reading its name (hangul.html#lesson-<n>)
const LESSON = Object.fromEntries(HANGUL.LESSONS.map((l) => [l.key, l.n]));
const models = fs.readFileSync(path.join(ROOT, 'heritage3d.js'), 'utf8');

// Region accent colours: same as the plateaus of the 'korea' model in heritage3d.js
const COLOR = { seoul: '#e04b3c', suwon: '#a074e0', jeonju: '#e0709a', andong: '#4fc3d9', gyeongju: '#e8b23a', busan: '#3f8fd8', jeju: '#46b37a' };

// What a visitor searches for depends on what the item is
const KIND = {
  object: ['pensive', 'celadon', 'moonjar', 'hunminjeongeum', 'inwang', 'ssireum', 'crown', 'bell'],
  nature: ['hallasan', 'seongsan', 'manjanggul', 'jusangjeolli', 'jeongbang', 'yongduam', 'taejongdae'],
  culture: ['haenyeo', 'dolhareubang'],
  city: ['gwangan', 'yeongdo', 'jagalchi', 'gamcheon', 'busantower'],
};
// what people search for when the item name is a part of a bigger place
const SHORT = { bulguksa: 'Bulguksa Temple', beomeosa: 'Beomeosa Temple', bunhwangsa: 'Bunhwangsa Temple', mokgwana: 'Jeju Mokgwana', ssireum: "Kim Hong-do's Ssireum" };
const kindOf = (key) => Object.keys(KIND).find((k) => KIND[k].includes(key)) || 'site';

// Researched visitor facts + original guide text (copy_en), one entry per place. Each place lists all its
// sources, the subset backing each fact field (field_sources) and an 'unverified' list. A fact field shows
// "Checked <date> · sources" with only its own sources, unless a note doubts it or it has no own source.
const CONTENT = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/place-content.json'), 'utf8')).map((c) => [c.key, c]));
const FIELDS = ['hours', 'closed', 'admission', 'getting_there', 'time_needed', 'best_time', 'tips'];
const LABEL = Object.fromEntries(FIELDS.map((f) => [f, EN.ui[`f_${f}`]])); // English labels (the self-check matches on them)
// which fields a free-text 'unverified' note casts doubt on (only the part before its " (reason)" is read)
const DOUBT = {
  hours: /\bhours\b|last entry|pedestrian/, closed: /^closed\b/, admission: /admission|fares/,
  getting_there: /getting_there|walking time from|bus (travel time|route)/, time_needed: /time_needed/,
  best_time: /best_time|seasons|festival|lighting/, tips: /\btips\b|cancellation|loop/, near_times: /near_times|walking time between/,
};
const ownSources = (c, f) => (c.field_sources || {})[f] || [];
const doubted = (c, f) => !ownSources(c, f).length || c.unverified.some((n) => DOUBT[f].test(n.split(' (')[0]));
const host = (u) => new URL(u).hostname.replace(/^www\./, '');
// notes worth showing readers (a bare field name is already shown as a "to verify" tag), in plain words
const notesFor = (c) => c.unverified.filter((n) => !FIELDS.includes(n)).map((n) => n.replace(/_/g, ' ')
  .replace(/(the )?site data/g, 'the summary at the top').replace(/in copy/g, 'in the guide text').replace(/copy says/g, 'the guide says').replace(/^./, (ch) => ch.toUpperCase()));

// Fallback directions (general knowledge) for places with no researched getting_there: shown "to verify"
const MUSEUM = 'Ichon Station (Line 4 / Gyeongui–Jungang Line), Exit 2, then walk to the National Museum of Korea';
const GJ_CENTRE = 'Central Gyeongju: walkable from Cheomseongdae and Daereungwon; city buses from the bus terminals';
const ACCESS = {
  gyeongbokgung: 'Gyeongbokgung Station (Line 3), Exit 5',
  changdeokgung: 'Anguk Station (Line 3), Exit 3',
  jongmyo: 'Jongno 3-ga Station (Lines 1, 3, 5), Exit 11',
  sungnyemun: 'Hoehyeon Station (Line 4), Exit 5, or a short walk from Seoul Station',
  pensive: MUSEUM, celadon: MUSEUM, moonjar: MUSEUM, inwang: MUSEUM, ssireum: MUSEUM,
  hunminjeongeum: 'Kansong Art Museum, Seongbuk-dong: Hansung University Station (Line 4), then bus or walk',
  bulguksa: 'City bus from central Gyeongju or Gyeongju Station to Bulguksa',
  seokguram: 'Bus or shuttle uphill from Bulguksa Temple',
  cheomseongdae: GJ_CENTRE, daereungwon: GJ_CENTRE, wolji: GJ_CENTRE, woljeonggyo: GJ_CENTRE,
  bunhwangsa: 'Short bus or taxi ride from central Gyeongju',
  crown: 'Gyeongju National Museum, a walk from Wolji Pond', bell: 'Gyeongju National Museum, a walk from Wolji Pond',
  yangdong: 'Bus or taxi from Gyeongju city',
  yonggungsa: 'Osiria Station (Donghae Line), then local bus or walk',
  beomeosa: 'Beomeosa Station (Line 1), then bus uphill',
  dongnae: 'Dongnae area, Busan Metro Line 1 / Line 4',
  busantower: 'Nampo Station (Line 1), then escalators up to Yongdusan Park',
  jagalchi: 'Jagalchi Station (Line 1)',
  yeongdo: 'Nampo Station (Line 1), short walk to the bridge',
  gamcheon: 'Toseong Station (Line 1), then village bus uphill',
  unmemorial: 'Daeyeon Station (Line 2)',
  taejongdae: 'City bus from Nampo or Busan Station to Taejongdae',
  gwangan: 'Gwangan or Geumnyeonsan Station (Line 2), walk to Gwangalli Beach',
  hallasan: 'Bus from Jeju City to the trailheads (e.g. Seongpanak); summit trails (Seongpanak, Gwaneumsa) require an advance reservation',
  seongsan: 'Bus from Jeju City to Seongsan (east coast)',
  manjanggul: 'Bus from Jeju City along the north-east coast',
  jusangjeolli: 'Bus from Seogwipo or the Jungmun resort area',
  jeongbang: 'Walk or city bus in central Seogwipo',
  yongduam: 'Bus or taxi from Jeju International Airport / Jeju City',
  dolhareubang: 'Jeju Stone Park: bus from Jeju City',
  seongeup: 'Bus from Jeju City or Seogwipo',
  mokgwana: 'Central Jeju City, bus or taxi',
  haenyeo: 'Jeju Haenyeo Museum, Gujwa (east coast): bus from Jeju City',
};

// Commercial slots (copy in data/locales/<code>.json as book_<slot>_title / _text). All placeholders: no partner IDs, no prices.
const BOOK = {
  tours: { partner: 'klook', icon: '[>>]' }, hotels: { partner: 'agoda', icon: '[==]' }, hanbok: { partner: 'kkday', icon: '[/\\]' },
  rail: { partner: 'klook', icon: '[==>' }, car: { partner: 'klook', icon: '[o-o]' }, blossom: { partner: 'klook', icon: '[**]' },
  foliage: { partner: 'klook', icon: '[&&]' }, night: { partner: 'klook', icon: '[~~]' }, ski: { partner: 'klook', icon: '[/\\/]' },
  foodtour: { partner: 'klook', icon: '[~o~]' }, cooking: { partner: 'kkday', icon: '[_U_]' }, esim: { partner: 'airalo', icon: '[((]' },
};
// Region intros, written only from facts in data/place-content.json that are not on an 'unverified' list
const REGION_INTRO = {
  seoul: [
    "Seoul's royal quarter is compact. Gyeongbokgung, founded in 1395 as the first palace of the Joseon dynasty, Changdeokgung with its Secret Garden, and Jongmyo, the royal ancestral shrine, all stand in Jongno-gu, and Sungnyemun, the old south gate, rises beside Namdaemun Market. Mind the closing days: Gyeongbokgung and Jongmyo close on Tuesdays and Changdeokgung on Mondays. A 6,000 won integrated pass covers four palaces and Jongmyo.",
    'In Yongsan, the National Museum of Korea is free to enter and holds the two pensive bodhisattvas in a room of their own, a Goryeo celadon incense burner and a Joseon moon jar. Some works are shown only part of the time: the Inwang painting is on loan to the British Museum until 31 January 2027, and the Hunminjeongeum Haerye is kept by the Kansong Art Museum, which opens only for short exhibition periods. Each guide below says what is known.',
  ],
  gyeongju: [
    'Gyeongju was the capital of the Silla kingdom, and its centre is an open, walkable historic area. The royal tomb park of Daereungwon, the 7th-century Cheomseongdae tower, Woljeonggyo Bridge and Wolji Pond are a short walk apart and stay open into the evening, when they are lit. The Gyeongju National Museum, across the road from Wolji Pond, holds Silla gold and the great bronze bell, and its permanent galleries are free.',
    'Bulguksa and, on the mountain above it, Seokguram were listed together by UNESCO in 1995. Both have been free to enter since May 2023; bus 12 links them roughly hourly, or you can walk a forest trail of about 3 km. Bunhwangsa, with the oldest surviving Silla pagoda, is on the same bus route from the downtown terminal. Yangdong Village lies outside the city and its buses are infrequent, so plan it as a separate trip.',
  ],
  busan: [
    "Busan's sights fall into a few clusters. In the old downtown, Jagalchi fish market, Yeongdo Bridge and Busan Tower on Yongdusan are within walking distance of each other, and the bridge's span lifts on Saturdays at 14:00. Across the bridge, the cliffs of Taejongdae end the island of Yeongdo. Gamcheon Culture Village climbs a hillside in western Busan, a village-bus ride from Toseong Station on Metro Line 1.",
    'In eastern Busan, Gwangalli Beach faces Gwangan Bridge, lit after dark, and Haedong Yonggungsa stands on the sea rocks at Gijang, open from 04:30. Beomeosa, founded in 678 on Geumjeongsan, the walls of Dongnae fortress and the UN Memorial Cemetery, the only cemetery in the world managed by the United Nations, cover the longer history of the city.',
  ],
  suwon: [
    "Suwon's sights are all parts of one place: Hwaseong Fortress, the 5.7 km wall King Jeongjo built from 1794 to 1796, a UNESCO World Heritage Site since 1997. Walking the wall is free, and so are Paldalmun, the great south gate that now stands alone in the traffic, and Banghwasuryujeong, the many-sided pavilion beside the north watergate. Free guided walks in English, Japanese and Chinese leave the fortress information centres several times a day.",
    'Inside the walls, Hwaseong Haenggung was the temporary palace where Jeongjo stayed on his visits to his father\'s tomb. Adults pay 2,000 won, and anyone wearing hanbok enters free. From Suwon Station on Line 1, buses 11, 13 and 13-4 run to the Hwaseong Haenggung stop; from Gangnam in Seoul, red bus 3000 goes to Paldalmun. From July to September the fortress stays open until 21:00, except on Mondays.',
  ],
  jeonju: [
    "Jeonju Hanok Village is free and always open: more than 700 tile-roofed houses in the middle of the city, Korea's largest urban hanok village. KTX trains from Yongsan in Seoul reach Jeonju Station in about 1 hour 40 minutes, and city buses from the station stop in front of Jeondong Catholic Cathedral in about 25 minutes.",
    'The landmarks are within the village or at its edge. Gyeonggijeon Shrine, built in 1410 for the portrait of King Taejo, charges adults 3,000 won and is free on the last Wednesday of each month. Jeondong Catholic Cathedral, completed in 1914, is free to visit outside Mass times. Pungnammun, the old south gate, is the only one of the four gates of Jeonju\'s walled town still standing.',
  ],
  andong: [
    'Andong\'s sights are spread out, so plan around the buses or stay a night. KTX-Eum trains from Seoul reach Andong Station in about 1 hour 50 minutes. Hahoe Village, the Ryu clan village in a bend of the Nakdonggang River and a UNESCO site, is served by buses Express 2, 210 and Pungcheon 2; adults pay 5,000 won, and the Hahoe mask dance drama is performed there Tuesday to Sunday at 14:00.',
    'Bus 210 also serves Byeongsan Seowon, the riverside Confucian academy with its long Mandaeru pavilion. VisitKorea suggests an overnight stay if you also want to see Dosan Seowon, the academy of the scholar Toegye Yi Hwang (adults 2,000 won; buses Express 3 and 512), and Bongjeongsa, home of Korea\'s oldest wooden hall (buses Express 2 and 310).',
  ],
  jeju: [
    "Jeju is a volcanic island. Hallasan, Seongsan Ilchulbong and the Geomunoreum lava tube system, which includes Manjanggul, together make up the UNESCO World Natural Heritage site 'Jeju Volcanic Island and Lava Tubes', listed in 2007. Hallasan's two summit trails, Seongpanak and Gwaneumsa, need an advance online booking and a full day.",
    'The sights are far apart, so group them. The east side has Seongsan Ilchulbong, Manjanggul, the Haenyeo Museum in Gujwa and Seongeup Folk Village. Around Seogwipo on the south coast are Jeongbang Waterfall and the Jusangjeolli basalt columns near Jungmun. Jeju City, close to the airport, has Yongduam rock and the Mokgwana government office, where original dol hareubang still stand beside Gwandeokjeong.',
  ],
};
const BOOK_BY_REGION = { seoul: ['tours', 'hanbok', 'hotels'], suwon: ['tours', 'hanbok', 'hotels'], jeonju: ['hanbok', 'rail', 'hotels'], andong: ['tours', 'rail', 'hotels'], gyeongju: ['tours', 'rail', 'hotels'], busan: ['tours', 'hotels', 'esim'], jeju: ['tours', 'car', 'hotels'] };

// Where a taxi should go: museum objects and scattered statues go to the place that holds them
const TAXI = {
  pensive: ['국립중앙박물관', 'National Museum of Korea'], celadon: ['국립중앙박물관', 'National Museum of Korea'], moonjar: ['국립중앙박물관', 'National Museum of Korea'],
  inwang: ['국립중앙박물관', 'National Museum of Korea'], ssireum: ['국립중앙박물관', 'National Museum of Korea'], hunminjeongeum: ['간송미술관', 'Kansong Art Museum'],
  crown: ['국립경주박물관', 'Gyeongju National Museum'], bell: ['국립경주박물관', 'Gyeongju National Museum'],
  dolhareubang: ['제주돌문화공원', 'Jeju Stone Park'], haenyeo: ['제주해녀박물관', 'Jeju Haenyeo Museum'],
};
// "(으)로": 으로 after a final consonant other than ㄹ
const ro = (ko) => { const j = (ko.charCodeAt(ko.length - 1) - 0xac00) % 28; return ko + (j > 0 && j !== 8 ? '으로' : '로'); };
const today = new Date().toISOString().slice(0, 10);
const short = (it) => SHORT[it.key] || it.nameEn.replace(/,.*$/, '').replace(/ \(.*\)$/, '');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const regionOf = (it) => REGIONS.find((r) => r.key === it.region);
const itemsIn = (rk) => ITEMS.filter((it) => it.region === rk);
const cityOf = (it) => it.place.split(',').pop().trim().replace(/ (National Museum|Stone Park|Haenyeo Museum)$/, '') || regionOf(it).nameEn;
const abs = (L, rel) => `${SITE}/${L.dir}${rel}`; // rel: 'places/', 'places/<key>.html', 'regions/<key>.html'
const root = (L) => (L.dir ? '../../' : '../'); // from a generated page up to the site root (shared assets, korea.html)
const homeUrl = (L) => `${root(L)}korea.html${L === EN ? '' : `?lang=${L.koreaLang}`}`;
const placeUrl = (it, L = EN) => abs(L, `places/${it.key}.html`);
const regionUrl = (r, L = EN) => abs(L, `regions/${r.key}.html`);
// display width the way search results truncate, roughly: CJK / Hangul / fullwidth count 2, Thai combining marks 0
const width = (s) => [...s].reduce((w, ch) => w + (/[ัิ-ฺ็-๎]/.test(ch) ? 0 : /[ᄀ-ᅟ⺀-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦]/.test(ch) ? 2 : 1), 0);
// cut to n columns (ellipsis included), at a space or CJK comma / full stop when one sits in the second half
const clip = (s, n) => {
  if (width(s) <= n) return s;
  let cut = '';
  for (const ch of s) { if (width(cut + ch) > n) break; cut += ch; }
  const b = Math.max(...[' ', '、', '，', '。'].map((c) => cut.lastIndexOf(c)));
  if (b > cut.length / 2) cut = cut.slice(0, b);
  else while (width(cut) + 1 > n) cut = [...cut].slice(0, -1).join('');
  return cut.replace(/[,.;:—\-、，。]+$/, '') + '…';
};

// Locale accessors: English item / region text comes from data/heritage.js, every other locale from its JSON
const t = (L, key, vars = {}) => L.ui[key].replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
const P = (L, it) => (L === EN
  ? { name: it.nameEn, short: short(it), intro: it.en, era: it.era, place: it.place, access: ACCESS[it.key], note: it.note }
  : { short: L.places[it.key].name, ...L.places[it.key] });
const R = (L, r) => (L === EN ? { name: r.nameEn, intro: r.en } : L.regions[r.key]);
const taxiName = (L, it) => (TAXI[it.key] ? (L === EN ? TAXI[it.key][1] : L.taxi[TAXI[it.key][1]]) : P(L, it).short);
// a researched fact in L: checked facts are translated (data/locales/<code>.json "facts"); unchecked ones stay
// in English, tagged "to verify", so nothing unconfirmed is restated in a new language. -> [text, lang or '']
const factIn = (L, it, f) => {
  const c = CONTENT[it.key];
  return L === EN || doubted(c, f) ? [c[f], L === EN ? '' : 'en'] : [L.facts[it.key][f], ''];
};
const langAttr = (lang) => (lang ? ` lang="${lang}"` : '');

function titleFor(it, L = EN) {
  const kind = kindOf(it.key), n = P(L, it).short, rn = R(L, regionOf(it)).name;
  const tail = t(L, `tail_${kind}`, { region: rn });
  const where = kind === 'object' || kind === 'culture' || n.includes(rn) ? '' : t(L, 'title_where', { region: rn });
  const f = (w, tl) => t(L, 'title_place', { name: n, where: w, tail: tl });
  // longest first: with brand, then without, then a shorter tail for long names
  const tries = [`${f(where, tail)} | ${BRAND}`, f(where, tail), f('', tail), f('', kind === 'object' ? tail : t(L, 'tail_short'))];
  return tries.find((x) => width(x) <= 70) || tries[tries.length - 1];
}
// short verified facts for the meta description: "Adults 3,000 won, closed Tuesdays. "
function quickFacts(it) {
  const c = CONTENT[it.key], out = [];
  if (c.admission && !doubted(c, 'admission')) {
    const m = c.admission.match(/^Adults?\b[^.;]*?([\d,]+ won)/);
    if (/^free\b/i.test(c.admission)) out.push('Free entry'); else if (m) out.push(`Adults ${m[1]}`);
  }
  if (c.closed && !doubted(c, 'closed')) {
    const d = c.closed.match(/^(Mondays|Tuesdays)\b/);
    if (/^open all year(, including weekends and holidays)?\.?$/i.test(c.closed)) out.push('open all year'); else if (d) out.push(`closed ${d[1]}`);
  }
  return out.length ? out.join(', ').replace(/^./, (ch) => ch.toUpperCase()) + '. ' : '';
}
// "Plan your visit" strip on place pages. Only checked facts, and only text simple enough to read without
// guessing; anything else returns null and the page says "Check hours" / leaves the item out.
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const MONTH = String.raw`(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*`;
// hours -> [[months (1-12) or null for all year, open, close], ...] or ['24h']
function hoursRules(c) {
  if (!c.hours || doubted(c, 'hours')) return null;
  // tested on the raw text: a bracket can hold the exception ("until 17:00 in winter") or narrow the scope ("visitor facilities")
  if (/check before|disagree|differ|facilit|\b20\d\d\b|\b(mon|tue|wed|thu|fri|sat|sun)|week|summer|winter/i.test(c.hours)) return null;
  // "(last entry 16:00)" / "(tickets until 17:00)" is kept as [last 16:00] for that segment, "(VisitKorea)" goes; any other bracket is not simple
  let other = false;
  const h = c.hours.replace(/\(([^)]*)\)/g, (m, x) => { const e = x.match(/^(?:last entry|last admission|tickets until) (\d\d:\d\d)$/i); other = other || (!e && !/^Visit\w+$/.test(x)); return e ? ` [last ${e[1]}]` : ''; });
  if (other) return null;
  if (/^open 24 hours\.?$/i.test(h.trim())) return ['24h'];
  const rules = [];
  for (let seg of h.split(/[;,]|\.(?:\s|$)/).map((s) => s.trim()).filter(Boolean)) {
    if (/^(daily|year-round|hours can be shortened at short notice)$/i.test(seg)) continue;
    // "last ticket and entry 21:30" / "tickets sold 09:00 to 17:00": the last entry of the segment before; without a time, not simple
    if (/^(last (entry|ticket|admission)|tickets? (sold|until))\b/i.test(seg)) {
      const tt = seg.match(/\d\d:\d\d/g), prev = rules[rules.length - 1];
      if (!tt || !prev || prev[3] || seg.replace(/\d\d:\d\d/g, '').replace(/^(last|entry|ticket|admission|tickets|sold|until|and|to|-|–|\s)+$/i, '')) return null;
      prev.push(tt[tt.length - 1]);
      continue;
    }
    const tm = seg.match(/(\d\d:\d\d)\s*(?:-|–|to)\s*(\d\d:\d\d)/);
    if (!tm) return null;
    const last = seg.match(/\[last (\d\d:\d\d)\]/);
    seg = seg.replace(tm[0], '').replace(/\[last [\d:]+\]/, '');
    let months = [];
    seg = seg.replace(new RegExp(`${MONTH}\\s*(?:-|–|to)\\s*${MONTH}`, 'gi'), (m, a, b) => {
      for (let i = MON.indexOf(a.toLowerCase()); ; i = (i + 1) % 12) { months.push(i + 1); if (i === MON.indexOf(b.toLowerCase())) break; }
      return '';
    }).replace(new RegExp(MONTH, 'gi'), (m, a) => { months.push(MON.indexOf(a.toLowerCase()) + 1); return ''; });
    if (seg.replace(/\b(daily|and|year-round)\b|[\s:]/gi, '')) return null; // words we do not understand
    rules.push([months.length ? months : null, tm[1], tm[2], ...(last ? [last[1]] : [])]);
  }
  // every month covered exactly once, or it is not simple
  const cover = Array.from({ length: 12 }, (_, i) => rules.filter((r) => !r[0] || r[0].includes(i + 1)).length);
  return rules.length && cover.every((n) => n === 1) ? rules : null;
}
// closed -> { day: 0-6 (weekly, or the nth in the month), nth, exc: holiday exceptions apply } | {} (open all year) | null
function closedRule(c) {
  if (!c.closed || doubted(c, 'closed') || /facilit/i.test(c.closed)) return null; // "Mondays (facilities)": the site itself may be open
  const exc = /holiday|seollal|chuseok|january|weather|warning/i.test(c.closed.replace(/\([^)]*\)/g, '')); // a bracket can be about another building
  if (/^open all year\b/i.test(c.closed)) return { exc };
  const m = c.closed.match(/^(?:[^:.]*:\s*)?(?:every\s+|(first)\s+)?(sun|mon|tues|wednes|thurs|fri|satur)day(s?)\b( of every month)?/i);
  if (!m || (m[1] ? !m[4] : m[4])) return null;
  return { day: DAYS.findIndex((d) => d.startsWith(m[2].toLowerCase())), nth: m[1] ? 1 : 0, exc };
}
// no opening time to arrive for: open 24 hours, an open-air site, viewable at any time (any hours text, checked or not)
const alwaysOpen = (c) => /24 hours|at all times|any hour|always open|no fixed hours|open-air/i.test(c.hours || '');
const feeShort = (c, L = EN) => {
  if (!c.admission || doubted(c, 'admission')) return '';
  const m = c.admission.match(/^Adults?\b[^.;]*?([\d,]+) won/);
  return /^free\b/i.test(c.admission) ? t(L, 'glance_free') : m ? t(L, 'glance_adults', { n: m[1] }) : '';
};
// "Gyeongbokgung Station, exit 5 · 2 min walk": only a subway stop the same sentence says you walk from
// (no bus, taxi or km after it: "exit 6. The museum is about 1 km away, a walk or short bus ride" is not a nearest station)
function stationShort(c, L = EN) {
  if (!c.getting_there || doubted(c, 'getting_there')) return '';
  const s = c.getting_there.split(/\.\s/)[0];
  const m = s.match(/\bto ([A-Z][\w'-]*(?: [A-Z0-9][\w'-]*)*) Station,? [Ee]xits? (\d+)/);
  if (!m || /\bbus|shuttle|taxi|\bkm\b/i.test(s.slice(m.index)) || !/\bwalk|on foot/i.test(s.slice(m.index))) return '';
  const w = s.slice(m.index).match(/about (\d+) minutes on foot|about an? (\d+)-minute walk/);
  const name = esc(`${m[1]} Station`); // HTML: the romanized station name stays English on every locale, as on the signs
  return `${L === EN ? name : `<span lang="en">${name}</span>`}, ${esc(t(L, 'glance_exit', { n: m[2] }))}${w ? ` · ${esc(t(L, 'glance_walk', { n: w[1] || w[2] }))}` : ''}`;
}
// the strip under the title: today (filled in by visit.js), fee, nearest station; each links to the full facts.
// The taxi row also carries the two one-tap actions (copy / offline card) so they work from the first screen.
function glance(L, c, taxiActs) {
  const h = hoursRules(c), cl = closedRule(c);
  const tpl = Object.fromEntries(Object.keys(EN.ui).filter((k) => k.startsWith('today_')).map((k) => [k, t(L, k)]));
  const item = (label, value, attrs = '', extra = '') => `<li><a href="#visit-h" data-track="visit_summary_click"><small>${esc(t(L, label))}</small> <b${attrs}>${value}</b>${extra}</a></li>`;
  const fee = feeShort(c, L), st = stationShort(c, L);
  return `        <ul class="glance" aria-label="${esc(t(L, 'glance_aria'))}">
          ${[item('glance_today', esc(t(L, 'glance_check')), ` data-today="${esc(JSON.stringify({ h, c: cl }))}" data-t="${esc(JSON.stringify(tpl))}"`, cl && cl.exc ? `<i>${esc(t(L, 'glance_exc'))}</i>` : ''),
    // taxi second: on a 390x844 phone the rows after it fall below the first screen
    `<li class="gl-taxi"><a href="#taxi" data-track="taxi_card_open"><small>${esc(t(L, 'glance_taxi'))}</small> <b>${esc(t(L, 'bar_taxi'))} →</b></a><span class="gl-acts">${taxiActs}</span></li>`,
    fee && item('glance_fee', esc(fee)), st && item('glance_station', st)].filter(Boolean).join('\n          ')}
        </ul>`;
}
// "5 min walk" on a Nearby card: only from a checked near_times entry in data/place-content.json (English only)
const nearTime = (L, c, k) => (L === EN && c.near_times && c.near_times[k] && !doubted(c, 'near_times') ? `<span class="when">${esc(c.near_times[k])}</span>` : '');
function descFor(it, L = EN) {
  const intro = L === EN ? quickFacts(it) + it.en.replace(/ A UNESCO World Heritage Site\.$/, it.unesco ? ' UNESCO World Heritage.' : '') : P(L, it).intro;
  return clip(t(L, kindOf(it.key) === 'object' ? 'desc_object' : 'desc_site', { intro, region: R(L, regionOf(it)).name }), 158);
}

// ---------------------------------------------------------------------------
// Shared page parts
// ---------------------------------------------------------------------------
// hreflang targets of a page that exists in the locales `has`: all of them once indexable, else English only
const hreflangs = (L, has) => (INDEXABLE ? has : L === EN ? [EN] : []);

function head(L, { rel, title, desc, image, type = 'website', color, has = LOCALES }) {
  const url = abs(L, rel), alts = hreflangs(L, has);
  return `<!doctype html>
<html lang="${L.hreflang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">${L !== EN && !INDEXABLE ? '\n  <meta name="robots" content="noindex">' : ''}
  <link rel="canonical" href="${url}">${alts.map((l) => `\n  <link rel="alternate" hreflang="${l.hreflang}" href="${abs(l, rel)}">`).join('')}${alts.length ? `\n  <link rel="alternate" hreflang="x-default" href="${abs(EN, rel)}">` : ''}
  <!-- hreflang: ja, zh-Hant, th pages are built but stay noindex, with no hreflang, until LOCALES_INDEXABLE (scripts/build-pages.js); ko, zh-Hans not translated yet -->
  <meta name="theme-color" content="#05060a">
  <link rel="icon" href="${root(L)}favicon.svg" type="image/svg+xml">
  <meta property="og:type" content="${type}">
  <meta property="og:site_name" content="${BRAND}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${image}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:locale" content="${L.ogLocale}">${alts.filter((l) => l !== L).map((l) => `\n  <meta property="og:locale:alternate" content="${l.ogLocale}">`).join('')}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(desc)}">
  <meta name="twitter:image" content="${image}">
  <!-- ANALYTICS_TODO: privacy-friendly analytics snippet; analytics.js keeps every event in window.dataLayer (docs/conversion.md) -->
  <script src="${root(L)}analytics.js"></script>
  <link rel="stylesheet" href="${root(L)}site.css">
</head>
<body style="--c: ${color || '#e8b23a'}">
  <a class="skip" href="#main">${esc(t(L, 'skip'))}</a>`;
}

// rel: this page's path, for the language switcher; null on English-only pages (seasons)
function topbar(L, active, rel) {
  const logo = 'KOREA'.split('').map((ch, i) => `<span style="color:${['#d9473a', '#3fa36a', '#3b7cc4', '#e8b23a', '#f2efe6'][i]}">${ch}</span>`).join('');
  return `
  <header class="top">
    <a class="logo" href="${homeUrl(L)}" aria-label="${BRAND}: ${esc(t(L, 'home'))}">${logo}<small> in ASCII</small></a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-menu" hidden>${esc(t(L, 'menu'))} <span aria-hidden="true">≡</span></button>
    <nav class="regnav" id="site-menu" aria-label="${esc(t(L, 'nav_site'))}">
      ${REGIONS.map((r) => `<a href="../regions/${r.key}.html" style="--c:${COLOR[r.key]}"${active === r.key ? ' aria-current="page"' : ''}>${esc(R(L, r).name)}</a>`).join('\n      ')}
      <a href="../places/"${active === 'all' ? ' aria-current="page"' : ''}>${esc(t(L, 'all_places'))}</a>
      <a href="${root(L)}seasons/"${active === 'seasons' ? ' aria-current="page"' : ''}>${esc(t(L, 'seasons'))}</a>
      <a href="${root(L)}food/"${active === 'food' ? ' aria-current="page"' : ''}>${esc(t(L, 'food'))}</a>
      <a href="${root(L)}heritage.html">${esc(t(L, 'map3d'))}</a>
      <a href="${root(L)}hangul.html">${esc(t(L, 'learn_hangul'))}</a>
      <a class="pc" href="${root(L)}postcard.html">${esc(t(L, 'postcard'))}</a>
    </nav>
    <a class="mylist-link" href="${root(L)}mylist.html"${active === 'mylist' ? ' aria-current="page"' : ''}><span aria-hidden="true">♡</span> ${esc(t(L, 'my_list'))} <span class="count" data-list-count hidden></span></a>${rel ? `
    <nav class="langs" aria-label="${esc(t(L, 'language'))}">
      ${LOCALES.map((l) => `<a href="${root(L)}${l.dir}${rel}" hreflang="${l.hreflang}" lang="${l.hreflang}"${l === L ? ' aria-current="true"' : ''}>${esc(l.label)}</a>`).join('\n      ')}
    </nav>` : ''}
  </header>`;
}

function crumbs(L, list) {
  const html = list.map(([name, href], i) => (i === list.length - 1 ? `<span aria-current="page">${esc(name)}</span>` : `<a href="${href}">${esc(name)}</a><span aria-hidden="true">›</span>`)).join('');
  const json = ld({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: list.map(([name, , url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url })) });
  return `<nav class="crumbs" aria-label="${esc(t(L, 'breadcrumb'))}">${html}</nav>\n  ${json}`;
}

// vars: name (what the tours include), near (hotels near), region
// noWhy: cards whose benefit line would be false here (hotels: "at the gate when it opens" on a site with no gate)
function bookBlock(L, vars, keys, where, noWhy = []) {
  return `
    <section class="book" aria-labelledby="book-h">
      <p class="kicker">${esc(t(L, 'book_kicker'))}</p>
      <h2 id="book-h">${esc(t(L, 'book_title'))}</h2>
      <div class="cards">
        ${keys.map((k) => `<a class="bcard" href="#" rel="sponsored nofollow noopener" data-track="affiliate_click" data-affiliate="${BOOK[k].partner}" data-partner-id="PARTNER_ID_TODO" data-slot="${where}:${k}">
          <span class="bicon" aria-hidden="true">${esc(BOOK[k].icon)}</span>
          <b>${esc(t(L, `book_${k}_title`, vars))}</b>
          <span>${esc(t(L, vars.area && L.ui[`book_${k}_area_text`] ? `book_${k}_area_text` : `book_${k}_text`, vars))}</span>${L.ui[`book_${k}_why`] && !noWhy.includes(k) ? `
          <span class="why"><span aria-hidden="true">✓ </span>${esc(t(L, `book_${k}_why`, vars))}</span>` : ''}
          <em>${esc(t(L, 'book_more'))}</em>
        </a>`).join('\n        ')}
      </div>
      <p class="disclose">${esc(t(L, 'book_disclose')).replace('{code}', '<span data-sponsor-only hidden> (placeholder, <code>PARTNER_ID_TODO</code>)</span>')}</p>
    </section>`;
}

const adSlot = (L, id) => `
    <aside class="ad" data-ad-slot="${id}" aria-label="${esc(t(L, 'ad_aria'))}" hidden><span>${esc(t(L, 'ad'))}</span><code>AD_SLOT_TODO · ${id}</code></aside>`;

// share.js: Web Share on touch devices, copy-link elsewhere; the link carries utm_source=share&utm_medium=<native|copy>
const shareBar = (label) => `<p class="sharebar"><button type="button" class="btn" data-track="page_share" data-share>${esc(label)}</button> <span class="share-status" role="status"></span></p>`;

// Email sign-up (newsletter.js). No action and no name attributes, so even without JS a submit sends nothing;
// newsletter.js posts only when window.NEWSLETTER_ENDPOINT is set.
// Also in the korea.html footer (prefix ''), but only once window.NEWSLETTER_ENDPOINT is set (homeFooter).
function newsletterBlock(prefix = '../') {
  return `<section class="news" aria-labelledby="news-h">
      <h2 id="news-h">Get the seasonal Korea guide by email</h2>
      <p>A short note as each season starts: where it shines and the typical timing, from the same guides as this site.</p>
      <form class="newsletter" data-newsletter novalidate>
        <label for="nl-email">Email address</label>
        <div class="nl-row"><input id="nl-email" type="email" autocomplete="email" inputmode="email" required>
        <button class="btn primary" type="submit">Sign up</button></div>
        <label class="nl-consent"><input id="nl-consent" type="checkbox" required> I agree to receive the seasonal Korea guide by email. I can unsubscribe at any time, and my address is used for nothing else.</label>
        <p class="nl-status" role="status" aria-live="polite"></p>
      </form>
      <p class="disclose" data-nl-soon>Sign-up opens soon: until then this form sends nothing.<span data-sponsor-only hidden> <code>NEWSLETTER_ENDPOINT_TODO</code> · <code>PRIVACY_NOTICE_TODO</code></span></p>
      <script src="${prefix}site-config.js"></script>
      <script src="${prefix}newsletter.js"></script>
    </section>`;
}

// place cards get a ♡ save toggle (mylist.js); it sits beside the link because a button cannot live inside <a>
const saveMini = (L, it) => `<button type="button" class="save-mini" data-save="${it.key}" aria-pressed="false" aria-label="${esc(t(L, 'save_aria', { name: P(L, it).name }))}" hidden><span aria-hidden="true">♡</span></button>`;
// ♡ Save with a visible label that mylist.js swaps to "Saved" (phone bar, desktop send box)
const saveBtn = (L, it) => `<button type="button" class="btn save" data-save="${it.key}" aria-pressed="false" data-label-on="${esc(t(L, 'saved'))}" data-label-off="${esc(t(L, 'save'))}" hidden><span aria-hidden="true">♡</span> <span class="lbl">${esc(t(L, 'save'))}</span></button>`;
// "Save card for offline": site.js draws ko / line / place on a canvas and downloads a PNG (card_download, a conversion)
// say: the Korean request sentence drawn under the name (taxi cards), so the PNG alone is enough for the driver
const cardPng = (file, ko, line, place, label, done, slot = `card:${file}`, say = '') => `<button type="button" class="btn" data-track="card_download" data-slot="${slot}" data-card-png="${esc(file)}" data-ko="${esc(ko)}"${say ? ` data-say="${esc(say)}"` : ''} data-line="${esc(line)}" data-place="${esc(place)}" data-done="${esc(done)}">${esc(label)}</button>`;
function card(L, it, i, withDesc, extra = '', href = `../places/${it.key}.html`) {
  const p = P(L, it);
  return `<li class="card">${ITEMS.includes(it) ? saveMini(L, it) : ''}
          <a href="${href}">
            <canvas class="thumb" data-model="${it.key}" width="320" height="240" aria-hidden="true"></canvas>
            <span class="num">${String(i + 1).padStart(2, '0')}${it.unesco ? ` · ${esc(t(L, 'unesco'))}` : ''}</span>
            <b>${esc(p.name)}</b>
            <span class="ko" lang="ko">${esc(it.nameKo)}</span>
            ${extra}${withDesc ? `<span class="cdesc">${esc(withDesc === true ? p.intro : withDesc)}</span>` : ''}
          </a>
        </li>`;
}

function footer(L) {
  return `
  <footer class="foot">
    <p class="ascii" aria-hidden="true">· · · ─── ✦ ─── · · ·</p>
    <nav aria-label="${esc(t(L, 'guides'))}">
      ${REGIONS.map((r) => `<a href="../regions/${r.key}.html">${esc(t(L, 'things_in', { region: R(L, r).name }))}</a>`).join('\n      ')}
      <a href="../places/">${esc(t(L, 'all_n_places', { n: ITEMS.length }))}</a>
      <a href="${root(L)}seasons/">${esc(t(L, 'seasons_long'))}</a>
      <a href="${root(L)}food/">${esc(t(L, 'food_long'))}</a>
      <a href="${root(L)}heritage.html">${esc(t(L, 'map3d_long'))}</a>
      <a href="${root(L)}postcard.html">${esc(t(L, 'postcard_long'))}</a>
      <a href="${root(L)}hangul.html">${esc(t(L, 'hangul_long'))}</a>
      <a href="${homeUrl(L)}">${esc(t(L, 'home_link'))}</a>
      <a href="${root(L)}partners/kiosk.html">${esc(t(L, 'partners_long'))}</a>
      <a href="${root(L)}press.html">${esc(t(L, 'press_long'))}</a>
    </nav>
    <p>${esc(t(L, 'foot_verify')).replace('{checked}', `<i>${esc(t(L, 'checked'))}</i>`).replace('{verify}', `<span class="verify">${esc(t(L, 'verify'))}</span>`)}</p>
    <p lang="ko">방문 정보는 표시된 날짜에 출처와 대조했지만 바뀔 수 있습니다. 방문 전 VisitKorea 공식 페이지를 확인하거나 1330 관광안내전화에 문의하세요.</p>
  </footer>
  <script src="${root(L)}heritage3d.js" defer></script>
  <script src="${root(L)}site.js" defer></script>
  <script src="${root(L)}share.js" defer></script>
  <script src="${root(L)}menu.js" defer></script>
  <script src="${root(L)}mylist.js" defer></script>
</body>
</html>
`;
}

// ---------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------
function placePage(it, L = EN) {
  const r = regionOf(it), rn = R(L, r).name, p = P(L, it), list = itemsIn(r.key), idx = list.indexOf(it), kind = kindOf(it.key);
  const rel = `places/${it.key}.html`, url = placeUrl(it, L), title = titleFor(it, L), desc = descFor(it, L);
  const image = `${SITE}/og/${it.key}.jpg`;
  const museum = /Museum/.test(it.place);
  const entity = {
    '@context': 'https://schema.org',
    '@type': kind === 'object' ? 'VisualArtwork' : 'TouristAttraction',
    name: p.name, alternateName: L === EN ? it.nameKo : [it.nameEn, it.nameKo], description: p.intro, ...(L === EN ? {} : { inLanguage: L.hreflang }), url, image, sameAs: [it.url],
    ...(kind === 'object'
      ? { temporalCoverage: it.era, contentLocation: { '@type': 'Museum', name: it.place.replace(/, Seoul$/, ''), address: { '@type': 'PostalAddress', addressLocality: cityOf(it), addressCountry: 'KR' } } }
      : { address: { '@type': 'PostalAddress', addressLocality: cityOf(it), addressRegion: r.nameEn, addressCountry: 'KR' }, touristType: ['Cultural tourism', 'Heritage tourism'] }),
  };
  const c = CONTENT[it.key];
  const ok = (f) => c[f] != null && !doubted(c, f);
  // numbered as in the guide's source list below, so "sources 2 4" points at the same links there
  const checked = (f) => `<small class="checked">${esc(t(L, ownSources(c, f).length > 1 ? 'stamp_many' : 'stamp_one', { date: c.checked }))} ${ownSources(c, f).map((u) => {
    const n = c.sources.indexOf(u) + 1;
    return `<a href="${esc(u)}" target="_blank" rel="noopener" title="${esc(host(u))}" aria-label="${esc(t(L, 'source_aria', { n, host: host(u) }))}">${n}</a>`;
  }).join(' ')}</small>`;
  const tag = (good) => (good ? '' : ` <span class="verify">${esc(t(L, 'verify'))}</span>`);
  const fv = (f) => factIn(L, it, f);
  // [label, value, lang of the value, verified, field whose "Checked" stamp to show]
  const facts = [
    ...['hours', 'closed', 'admission'].filter((f) => c[f] != null).map((f) => [t(L, `f_${f}`), ...fv(f), ok(f), f]),
    c.getting_there != null ? [t(L, 'f_getting_there'), ...fv('getting_there'), ok('getting_there'), 'getting_there'] : [t(L, 'f_getting_there'), p.access, '', false, null],
    [t(L, museum ? 'f_where' : 'f_location'), p.place, '', true, null],
    [t(L, 'f_period'), p.era, '', !c.unverified.some((n) => /site data/.test(n)), null],
  ];
  const tips = c.tips.filter((tip) => !/^Note for site data/.test(tip));
  const plan = ['time_needed', 'best_time'].filter((f) => c[f] != null);
  const notes = notesFor(c);
  const paras = c.copy_en.split(/\n\n+/);
  const taxiKo = TAXI[it.key] ? TAXI[it.key][0] : it.nameKo, taxiN = taxiName(L, it);
  const taxiPng = (label, slot) => cardPng(`taxi-${it.key}`, taxiKo, t(EN, 'taxi_please', { name: taxiName(EN, it) }), `${P(EN, it).name} · ${r.nameEn}`, label, t(L, 'card_saved'), slot, `${ro(taxiKo)} 가 주세요`);
  const ko = encodeURIComponent(taxiKo);
  const others = list.filter((x) => x !== it);
  const tours = t(L, kind === 'object' ? 'cta_museum_tours' : 'cta_tours');
  if (kind !== 'object' && ok('admission') && /^free\b/i.test(c.admission)) entity.isAccessibleForFree = true;
  // FAQ answers use the researched values; English says when one is still being checked, other locales only use checked ones
  const has = (f) => c[f] != null && (L === EN || ok(f));
  const val = (f) => fv(f)[0] + (ok(f) ? '' : t(L, 'faq_unchecked'));
  const unescoLine = it.en.match(/UNESCO[^.]*\./);
  const faq = [
    [t(L, 'faq_ko_q', { name: p.short }), t(L, TAXI[it.key] ? 'faq_ko_a_taxi' : 'faq_ko_a', { ko: it.nameKo, taxi: taxiKo, taxiName: taxiN })],
    [t(L, 'faq_where_q', { name: p.short }), `${t(L, 'faq_where_a', { place: p.place, region: rn })} ${has('getting_there') ? val('getting_there') : p.access ? t(L, 'faq_draft', { access: p.access }) : ''}`],
    has('hours') && [t(L, 'faq_hours_q', { name: p.short }), `${val('hours')}${has('closed') ? ` ${/^open/i.test(c.closed) ? '' : t(L, 'faq_closed')}${val('closed')}` : ''}`],
    has('admission') && [t(L, 'faq_cost_q', { name: p.short }), val('admission')],
    has('time_needed') && [t(L, 'faq_time_q', { name: p.short }), val('time_needed')],
    [t(L, 'faq_unesco_q', { name: p.short }), it.unesco ? (L === EN ? `Yes. ${unescoLine ? unescoLine[0] : ''}` : t(L, 'faq_unesco_yes')) : t(L, 'faq_unesco_no')],
    [t(L, 'faq_check_q'), t(L, 'faq_check_a', { date: c.checked })],
  ].filter(Boolean);
  const guide = L === EN ? `
      ${paras.map((para) => `<p>${esc(para)}</p>`).join('\n      ')}` : `
      <p>${esc(t(L, 'guide_short', { name: p.short }))}</p>
      <p><a class="more" href="${root(L)}${rel}#guide-h" hreflang="en">${esc(t(L, 'guide_full_en'))}</a></p>`;
  return `${head(L, { rel, title, desc, image, type: 'article', color: COLOR[r.key] })}
  ${topbar(L, r.key, rel)}
  <main id="main">
  ${crumbs(L, [[t(L, 'korea'), '../places/', abs(L, 'places/')], [rn, `../regions/${r.key}.html`, regionUrl(r, L)], [p.name, '', url]])}
  ${ld(entity)}
    <section class="hero">
      <div class="art">
        <canvas class="model" data-model="${it.key}" data-spin role="img" aria-label="${esc(t(L, 'model_aria', { name: p.name }))}"></canvas>
        <p class="artcap" aria-hidden="true">${esc(t(L, 'live3d'))} · ${String(idx + 1).padStart(2, '0')}/${String(list.length).padStart(2, '0')} ${esc(rn.toLowerCase())}</p>
      </div>
      <div class="intro">
        <p class="kicker">${esc(rn)} · ${esc(t(L, `kind_${kind}`))}${it.unesco ? ` <span class="unesco">${esc(t(L, 'unesco'))}</span>` : ''}</p>
        <h1>${esc(p.name)}</h1>
        <p class="nameko" lang="ko">${esc(it.nameKo)}</p>
        <p class="meta">${esc(p.era)} · ${esc(p.place)} · <a href="#visit-h">${esc(t(L, 'meta_checked', { date: c.checked }))}</a></p>
${glance(L, c, `<button type="button" class="btn" data-track="text_copy" data-slot="strip:taxi" data-copy="${esc(taxiKo)}" data-copied="${esc(t(L, 'copied'))}">${esc(t(L, 'strip_copy'))}</button>${taxiPng(t(L, 'strip_save'), 'strip:taxi')}`)}
        <p class="lede">${esc(p.intro)}</p>
        <p class="lede ko" lang="ko">${esc(it.ko)}</p>
        ${p.note ? `<p class="note">${esc(p.note)} <span lang="ko">${esc(it.noteKo || '')}</span></p>` : ''}
        <div class="cta">
          <a class="btn primary" href="#" rel="sponsored nofollow noopener" data-track="affiliate_click" data-affiliate="klook" data-partner-id="PARTNER_ID_TODO" data-slot="hero:tours">${esc(tours)} →</a>
          <a class="btn" href="${esc(it.url)}" target="_blank" rel="noopener">${esc(t(L, 'official'))} ↗</a>
          ${saveBtn(L, it).replace(' hidden>', ` data-on="${esc(t(L, 'saved_note'))}" data-off="${esc(t(L, 'unsaved_note'))}" hidden>`)}
        </div>
        <p class="save-status" role="status" data-save-status></p>
        ${shareBar(t(L, 'share_guide'))}
      </div>
    </section>

    <section class="visit" aria-labelledby="visit-h">
      <p class="kicker">${esc(t(L, 'visit_kicker'))}</p>
      <h2 id="visit-h">${esc(t(L, 'visit_title'))}</h2>
      <aside class="sendbox" aria-labelledby="send-h">
        <h3 id="send-h">${esc(t(L, 'send_title'))}</h3>
        <p>${esc(t(L, SITE_LIVE ? 'send_text' : 'send_text_link'))}</p>
        ${saveBtn(L, it)}
        <a class="btn" href="${root(L)}mylist.html" data-track="mylist_link_click">${esc(t(L, 'send_link'))} →</a>
      </aside>
      <dl class="facts">
        ${facts.map(([k, v, lang, good, stamp]) => `<div><dt>${esc(k)}${tag(good)}</dt><dd${langAttr(lang)}>${esc(v)}${good && stamp ? checked(stamp) : ''}</dd></div>`).join('\n        ')}
      </dl>
      <div class="plan">
        ${plan.map((f) => `<div><h3>${esc(t(L, `f_${f}`))}${tag(ok(f))}</h3><p${langAttr(fv(f)[1])}>${esc(fv(f)[0])}</p>${ok(f) ? checked(f) : ''}</div>`).join('\n        ')}
        ${tips.length ? `<div class="tips"><h3>${esc(t(L, 'f_tips'))}${tag(ok('tips'))}${L === EN ? '' : ` <small>${esc(t(L, 'in_english'))}</small>`}</h3><ul${langAttr(L === EN ? '' : 'en')}>${tips.map((tip) => `<li>${esc(tip)}</li>`).join('')}</ul>${ok('tips') ? checked('tips') : ''}</div>` : ''}
      </div>
    </section>
${bookBlock(L, { name: p.name, near: taxiN, region: rn }, BOOK_BY_REGION[r.key], `place:${it.key}`, alwaysOpen(c) ? ['hotels'] : [])}
${seasonBlock(it, r, L)}

    <article class="guide" aria-labelledby="guide-h">
      <p class="kicker">${esc(t(L, 'guide_kicker'))}</p>
      <h2 id="guide-h">${esc(t(L, kind === 'object' ? 'guide_seeing' : 'guide_visiting', { name: p.short }))}</h2>${guide}
      <p class="gsrc">${esc(t(L, 'sources_checked', { date: c.checked }))}: ${c.sources.map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener">${i + 1}. ${esc(host(u))}</a>`).join(' · ')}</p>
      ${L === EN && notes.length ? `<details class="gnotes"><summary>Still being checked (${notes.length})</summary><ul>${notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></details>` : ''}
    </article>

    <section class="taxi" id="taxi" tabindex="-1" aria-labelledby="taxi-h">
      <div>
        <p class="kicker">${esc(t(L, 'taxi_kicker'))}</p>
        <h2 id="taxi-h" class="sr">${esc(t(L, 'taxi_title'))}</h2>
        <p class="big" lang="ko" style="--n:${[...taxiKo].length}">${esc(taxiKo)}</p>
        <p class="sub" lang="ko">${esc(ro(taxiKo))} 가 주세요 <span lang="${L.hreflang}">· ${esc(t(L, 'taxi_please', { name: taxiN }))}</span></p>
      </div>
      <div class="maps">
        <button type="button" class="btn" data-track="text_copy" data-slot="taxi:${it.key}" data-copy="${esc(taxiKo)}" data-copied="${esc(t(L, 'copied'))}">${esc(t(L, 'copy_ko'))}</button>
        ${taxiPng(t(L, 'card_save'))}
        <a class="btn" href="https://map.naver.com/p/search/${ko}" target="_blank" rel="noopener">${esc(t(L, 'naver'))} ↗</a>
        <a class="btn" href="https://map.kakao.com/?q=${ko}" target="_blank" rel="noopener">${esc(t(L, 'kakao'))} ↗</a>
        <a class="btn" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(taxiName(EN, it) + ' ' + r.nameEn)}" target="_blank" rel="noopener">${esc(t(L, 'google'))} ↗</a>
      </div>
    </section>
${LESSON[it.key] ? `
    <p class="learn"><a href="${root(L)}hangul.html#lesson-${LESSON[it.key]}" data-track="hangul_lesson_click">${esc(t(L, 'learn_lesson', { n: LESSON[it.key], total: HANGUL.LESSONS.length })).replace('{ko}', `<span lang="ko">${esc(it.nameKo)}</span>`)}</a></p>
` : ''}
    <section class="pcta" aria-labelledby="pc-h">
      <div>
        <p class="kicker">${esc(t(L, 'pc_kicker'))}</p>
        <h2 id="pc-h">${esc(t(L, 'pc_title'))}</h2>
        <p>${esc(t(L, 'pc_body', { name: p.short }))}</p>
      </div>
      <a class="btn primary" href="${root(L)}postcard.html?m=${it.key}#make" data-track="postcard_cta_click">${esc(t(L, 'pc_btn'))}</a>
    </section>
${adSlot(L, `place-mid-${it.key}`)}
${eatNearby(it, r, L)}
    <section class="nearby" aria-labelledby="near-h">
      <p class="kicker">${esc(t(L, 'same_trip'))}</p>
      <h2 id="near-h">${esc(t(L, 'more_in', { region: rn }))}</h2>
      <ol class="grid">
        ${others.map((x) => card(L, x, list.indexOf(x), false, nearTime(L, c, x.key))).join('\n        ')}
      </ol>
      <p><a class="more" href="../regions/${r.key}.html">${esc(t(L, 'all_in', { n: list.length, region: rn }))}</a></p>
    </section>

    <section class="faq" aria-labelledby="faq-h">
      <p class="kicker">${esc(t(L, 'faq_kicker'))}</p>
      <h2 id="faq-h">${esc(t(L, 'faq_title'))}</h2>
      ${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n      ')}
    </section>

    <section class="to3d">
      <a href="${root(L)}heritage.html"><span aria-hidden="true">▸</span> ${esc(t(L, 'to3d', { r: REGIONS.length, n: ITEMS.length }))}</a>
    </section>
    <nav class="dock" aria-label="${esc(t(L, 'bar_aria'))}" data-dock>
      <a class="btn primary" href="#" rel="sponsored nofollow noopener" data-track="affiliate_click" data-affiliate="klook" data-partner-id="PARTNER_ID_TODO" data-slot="dock:tours">${esc(tours)}</a>
      ${saveBtn(L, it)}
    </nav>
    <script src="${root(L)}visit.js" defer></script>
  </main>
${footer(L)}`;
}

// places this device visited (localStorage, written and filled in by site.js); hidden until there is one
const recentRow = (L) => `
    <section class="nearby recent" id="recent" aria-labelledby="recent-h" hidden>
      <h2 id="recent-h" class="kicker">${esc(t(L, 'recent_title'))}</h2>
      <ul></ul>
      <p class="recent-note"><small>${esc(t(L, 'recent_note'))}</small> <button type="button" class="recent-clear">${esc(t(L, 'recent_clear'))}</button></p>
    </section>`;
function regionPage(r, L = EN) {
  const list = itemsIn(r.key), rel = `regions/${r.key}.html`, url = regionUrl(r, L), rr = R(L, r);
  const title = t(L, 'region_title', { region: rr.name, n: list.length });
  const desc = clip(t(L, 'region_desc', { intro: rr.intro, n: list.length, list: list.slice(0, 4).map((it) => P(L, it).short).join(t(L, 'list_sep')) }), 158);
  const json = ld({
    '@context': 'https://schema.org', '@type': 'TouristDestination', name: rr.name, alternateName: L === EN ? r.nameKo : [r.nameEn, r.nameKo], description: rr.intro, ...(L === EN ? {} : { inLanguage: L.hreflang }), url,
    includesAttraction: list.map((it) => ({ '@type': 'TouristAttraction', name: P(L, it).name, url: placeUrl(it, L) })),
  });
  const itemList = ld({ '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: list.map((it, i) => ({ '@type': 'ListItem', position: i + 1, url: placeUrl(it, L), name: P(L, it).name })) });
  const intro = L === EN ? REGION_INTRO[r.key].map((para) => `<p>${esc(para)}</p>`).join('\n      ')
    : `<p>${esc(t(L, 'region_intro_short', { region: rr.name }))}</p>
      <p><a class="more" href="${root(L)}${rel}#intro-h" hreflang="en">${esc(t(L, 'guide_full_en'))}</a></p>`;
  return `${head(L, { rel, title, desc, image: `${SITE}/og/region-${r.key}.jpg`, color: COLOR[r.key] })}
  ${topbar(L, r.key, rel)}
  <main id="main">
  ${crumbs(L, [[t(L, 'korea'), '../places/', abs(L, 'places/')], [rr.name, '', url]])}
  ${json}
  ${itemList}
    <section class="hero region">
      <div class="art">
        <canvas class="model" data-model="korea" data-focus="${r.key}" data-label="${esc(r.nameEn)}"${r.label ? ' data-label-pos="below"' : ''} data-spin role="img" aria-label="${esc(t(L, 'region_map_aria', { region: rr.name }))}"></canvas>
      </div>
      <div class="intro">
        <p class="kicker">${esc(t(L, 'region_kicker', { n: list.length }))}</p>
        <h1>${esc(t(L, 'region_h1', { region: rr.name }))}</h1>
        <p class="nameko" lang="ko">${esc(r.nameKo)}</p>
        <p class="lede">${esc(rr.intro)}</p>
        <p class="lede ko" lang="ko">${esc(r.ko)}</p>
        <div class="cta">
          <a class="btn primary" href="#" rel="sponsored nofollow noopener" data-track="affiliate_click" data-affiliate="klook" data-partner-id="PARTNER_ID_TODO" data-slot="region-hero:${r.key}">${esc(t(L, 'region_cta', { region: rr.name }))} →</a>
          <a class="btn" href="#list">${esc(t(L, 'region_see', { n: list.length }))} ↓</a>
        </div>
      </div>
    </section>
${recentRow(L)}
    <section class="nearby starthere" aria-labelledby="start-h">
      <p class="kicker">${esc(t(L, 'start_kicker'))}</p>
      <h2 id="start-h">${esc(t(L, 'start_title', { n: 3, region: rr.name }))}</h2>
      <ol class="grid">
        ${tripPicks(ITEMS, SEASONS, r.key, null, 3).map((p, i) => card(L, p.it, i, false, `<span class="go">${esc(t(L, 'open_guide'))} <span aria-hidden="true">→</span></span>`)
    .replace('<a href=', `<a data-track="start_here_click" data-key="${p.it.key}" href=`)).join('\n        ')}
      </ol>
    </section>

    <section class="guide rintro" aria-labelledby="intro-h">
      <p class="kicker">${esc(t(L, 'region_plan_kicker', { region: rr.name }))}</p>
      <h2 id="intro-h">${esc(t(L, 'region_plan_title', { region: rr.name }))}</h2>
      ${intro}
    </section>

    <section class="nearby" id="list" aria-labelledby="list-h">
      <p class="kicker">${esc(t(L, 'top_n', { n: list.length }))}</p>
      <h2 id="list-h">${esc(t(L, 'region_list', { n: list.length, region: rr.name }))}</h2>
      <ol class="grid wide">
        ${list.map((x, i) => card(L, x, i, true)).join('\n        ')}
      </ol>
    </section>
${adSlot(L, `region-mid-${r.key}`)}
${bookBlock(L, { name: rr.name, near: rr.name, region: rr.name, area: true }, BOOK_BY_REGION[r.key].concat('esim').filter((k, i, a) => a.indexOf(k) === i).slice(0, 3), `region:${r.key}`)}
${eatBlock(r, L)}
${seasonBlock(null, r, L)}

    <section class="nearby" aria-labelledby="other-h">
      <p class="kicker">${esc(t(L, 'keep_going'))}</p>
      <h2 id="other-h">${esc(t(L, 'other_regions'))}</h2>
      <ul class="regions">
        ${REGIONS.filter((x) => x !== r).map((x) => `<li><a href="${x.key}.html" style="--c:${COLOR[x.key]}"><b>${esc(R(L, x).name)}</b> <span lang="ko">${x.nameKo}</span><small>${esc(t(L, 'n_places', { n: itemsIn(x.key).length }))} →</small></a></li>`).join('\n        ')}
      </ul>
    </section>
  </main>
${footer(L)}`;
}

function hubPage(L = EN) {
  const rel = 'places/', url = abs(L, rel);
  return `${head(L, { rel, title: t(L, 'hub_title', { n: ITEMS.length }), desc: clip(t(L, 'hub_desc'), 158), image: `${SITE}/og/page-places.jpg` })}
  ${topbar(L, 'all', rel)}
  <main id="main">
  ${crumbs(L, [[t(L, 'korea'), '', url]])}
    <section class="hubhead">
      <p class="kicker">${esc(t(L, 'hub_kicker'))}</p>
      <h1>${esc(t(L, 'hub_h1', { n: ITEMS.length }))}</h1>
      <p class="lede">${esc(t(L, 'hub_lede'))}</p>
      <p><a class="more" href="${root(L)}hangul.html">${esc(t(L, 'hub_hangul'))}</a></p>
    </section>
    ${REGIONS.map((r) => `
    <section class="nearby" style="--c:${COLOR[r.key]}" aria-labelledby="h-${r.key}">
      <p class="kicker">${r.nameKo}</p>
      <h2 id="h-${r.key}"><a href="../regions/${r.key}.html">${esc(R(L, r).name)} →</a></h2>
      <ol class="grid hub">
        ${itemsIn(r.key).map((x, i) => card(L, x, i, false)).join('\n        ')}
      </ol>
    </section>`).join('')}
${adSlot(L, 'hub-bottom')}
  </main>
${footer(L)}`;
}

// Site root: the landing is korea.html, so / redirects there (canonical too, so it stays out of the sitemap).
// Old tree-QR share links (/?link=...&theme=...&view=qr) go on to the tree page that now lives at tree.html.
function rootPage() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${BRAND}</title>
  <link rel="canonical" href="${SITE}/korea.html">
  <link rel="icon" href="favicon.svg" type="image/svg+xml">
  <script>location.replace((/[?&](link|theme|view)=/.test(location.search) ? 'tree.html' : 'korea.html') + location.search + location.hash);</script>
  <noscript><meta http-equiv="refresh" content="0; url=korea.html"></noscript>
</head>
<body>
  <h1>${BRAND}</h1>
  <p><a href="korea.html">Continue to ${BRAND} →</a></p>
</body>
</html>
`;
}

// ---------------------------------------------------------------------------
// Home (korea.html): head text, the sections under the hero and the footer, all from the data. The HTML is
// English with crawlable links; korea.js relabels data-i18n / data-rn / data-rt / data-in / data-sn / data-sl for ?lang=.
// Cards use the OG images (art on the left 630 px, cropped square by korea.css).
// ---------------------------------------------------------------------------
const HOME_PICKS = ['gyeongbokgung', 'changdeokgung', 'hwaseong', 'jeonjuhanok', 'hahoe', 'bulguksa', 'gamcheon', 'seongsan'];
const homeUi = (k, vars = {}) => i18n.I18N.ui.en[k].replace(/\{(\w+)\}/g, (m, v) => vars[v]);
// <tag data-i18n="k" data-n="n">text</tag>: korea.js fills {n} again after translating
const tr = (tag, k, n, attrs = '') => `<${tag}${attrs} data-i18n="${k}"${n != null ? ` data-n="${n}"` : ''}>${esc(homeUi(k, { n }))}</${tag}>`;
const checkedFacts = () => ITEMS.reduce((n, it) => n + FIELDS.filter((f) => CONTENT[it.key][f] != null && !doubted(CONTENT[it.key], f)).length, 0);
const homeImg = (src, name) => `<img src="${src}" width="1200" height="630" loading="lazy" decoding="async" alt="${esc(homeUi('img_alt', { name }))}">`;
const homeTitle = () => i18n.I18N.ui.en.title;
const homeDesc = () => `${ITEMS.length} sights in ${REGIONS.length} regions of Korea, from Seoul's palaces to Jeju's volcano: checked hours, fees and directions, ${FOOD.length} local dishes and when to go.`;
const secHead = (id, kicker, title, lead) => `<div class="sec-head">
        ${tr('p', kicker, null, ' class="eyebrow"')}
        ${tr('h2', title, null, ` id="${id}-h"`)}${lead ? `\n        ${tr('p', lead, null, ' class="lead"')}` : ''}
      </div>`;
// every home card ends in an explicit action label
const goLabel = (k = 'open_guide') => `<span class="go">${tr('span', k)} <span aria-hidden="true">→</span></span>`;
// trip finder result card; korea.js (pickCard) renders the same markup when the visitor changes region / month
const pickCard = ({ it, why }, i) => `<li class="has-save">${saveMini(EN, it)}<a class="card pick" href="places/${it.key}.html" data-guide="places/${it.key}.html" data-track="trip_pick_click" data-key="${it.key}" data-rank="${i + 1}">
          ${homeImg(`og/${it.key}.jpg`, it.nameEn)}
          <span class="cbody">${why ? `<span class="kick">${esc(homeUi(why === 'season' ? 'why_season' : 'unesco'))}</span>` : ''}<b data-in="${it.key}">${esc(it.nameEn)}</b> <span class="ko" lang="ko">${it.nameKo}</span>
          <span class="go">${esc(homeUi('open_guide'))} <span aria-hidden="true">→</span></span></span></a></li>`;
const FINDER_DEFAULT = 'seoul';
const monthName = (m) => new Date(2000, m - 1, 1).toLocaleString('en', { month: 'long' });
// "I'm visiting [region] in [month]": a plain GET form to the places hub without JS (a static form cannot pick a
// per-region URL), the region links in <noscript>; korea.js re-ranks on change and opens regions/<key>.html on submit
function finderSection() {
  const m = new Date().getMonth() + 1, r = REGIONS.find((x) => x.key === FINDER_DEFAULT);
  return `<section id="finder" class="sec finder" aria-labelledby="finder-h">
      ${tr('h2', 'finder_kicker', null, ' id="finder-h" class="eyebrow"')}
      <form class="finder-form" action="places/" method="get">
        <label for="f-region">${tr('span', 'finder_visiting')}</label>
        <select id="f-region" name="region">
          ${REGIONS.map((x) => `<option value="${x.key}" data-rn="${x.key}"${x === r ? ' selected' : ''}>${esc(x.nameEn)}</option>`).join('\n          ')}
        </select>
        <label for="f-month">${tr('span', 'finder_in')}</label>
        <select id="f-month" name="month">
          ${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}"${i + 1 === m ? ' selected' : ''}>${monthName(i + 1)}</option>`).join('\n          ')}
        </select>
        <a class="finder-allyear" href="seasons/">${tr('span', 'finder_allyear')}</a>
        <button type="submit" class="btn" id="f-go">${tr('span', 'finder_go')}</button>
      </form>
      <div class="finder-out" id="finder-out" style="--c:${COLOR[r.key]}">
        <ul class="cards picks" aria-live="polite">
        ${tripPicks(ITEMS, SEASONS, r.key, m).map(pickCard).join('\n        ')}
        </ul>
        <p class="more"><a id="f-full" href="regions/${r.key}.html" data-guide="regions/${r.key}.html" data-track="trip_guide_click" data-key="${r.key}"><span data-i18n="finder_full" data-r="${r.key}">${esc(homeUi('finder_full', { region: r.nameEn }))}</span> <span aria-hidden="true">→</span></a></p>
      </div>
      <noscript><p class="more">${REGIONS.map((x) => `<a href="regions/${x.key}.html">${esc(x.nameEn)}</a>`).join(' ')}</p></noscript>
      <div class="recent" id="recent" hidden>
        ${tr('h3', 'recent_title', null, ' class="eyebrow"')}
        <ul></ul>
        <p class="recent-note">${tr('small', 'recent_note')} <button type="button" class="recent-clear">${tr('span', 'recent_clear')}</button></p>
      </div>
    </section>`;
}
function homeSections() {
  const now = seasonOfMonth(new Date().getMonth() + 1);
  const regionCard = (r) => `<li><a class="card" href="regions/${r.key}.html" data-guide="regions/${r.key}.html" style="--c:${COLOR[r.key]}" data-track="region_guide_click" data-key="${r.key}">
          ${homeImg(`og/region-${r.key}.jpg`, r.nameEn)}
          <span class="cbody"><b data-rn="${r.key}">${esc(r.nameEn)}</b> <span class="ko" lang="ko">${r.nameKo}</span>
          <span class="cline" data-rt="${r.key}">${esc(i18n.I18N.regions[r.key].en.tag)}</span>
          ${tr('small', 'n_places', itemsIn(r.key).length)}
          ${goLabel()}</span></a></li>`;
  const seasonCard = (s) => `<li><a class="card${s === now ? ' now' : ''}" href="seasons/${s.key}.html" style="--c:${s.color}" data-track="season_card_click" data-key="${s.key}" data-season="${s.key}">
          ${homeImg(`og/season-${s.key}.jpg`, s.banner.en[0])}
          <span class="cbody">${tr('em', 'season_now', null, ' class="nowtag"')}<b data-sn="${s.key}">${esc(s.banner.en[0])}</b>
          <small class="when" data-months="${s.months.join(',')}">${esc(monthSpan(s))}</small>
          <span class="cline" data-sl="${s.key}">${esc(s.banner.en[1])}</span>
          ${goLabel()}</span></a></li>`;
  // shortcut: the home save button's aria-label stays English when korea.js switches language; translate it if ?lang= traffic on the home matters
  const placeCard = (it) => `<li class="has-save">${saveMini(EN, it)}<a class="card" href="places/${it.key}.html" data-guide="places/${it.key}.html" style="--c:${COLOR[it.region]}" data-track="place_guide_click" data-key="${it.key}">
          ${homeImg(`og/${it.key}.jpg`, it.nameEn)}
          <span class="cbody"><span class="kick"><span data-rn="${it.region}">${esc(regionOf(it).nameEn)}</span>${it.unesco ? ` · ${tr('span', 'unesco')}` : ''}</span>
          <b data-in="${it.key}">${esc(it.nameEn)}</b> <span class="ko" lang="ko">${it.nameKo}</span>${quickFacts(it) ? `
          <span class="cline qf" lang="en">${esc(quickFacts(it).trim())}</span>` : ''}
          ${goLabel()}</span></a></li>`;
  const foodCard = (r) => `<li><a class="card" href="food/${r.key}.html" hreflang="en" style="--c:${COLOR[r.key]}" data-track="food_guide_click" data-key="${r.key}">
          ${homeImg(`og/food-${r.key}.jpg`, `What to eat in ${r.nameEn}`)}
          <span class="cbody"><b data-i18n="food_in" data-r="${r.key}">${esc(homeUi('food_in', { region: r.nameEn }))}</b>
          <span class="cline">${dishesIn(r.key).slice(0, 3).map((d) => esc(d.nameEn)).join(' · ')}</span>
          ${tr('small', 'n_dishes', dishesIn(r.key).length)}
          ${goLabel()}</span></a></li>`;
  return `${finderSection()}

    <section id="regions" class="sec" aria-labelledby="regions-h">
      ${secHead('regions', 'regions_kicker', 'regions_title', 'regions_lead')}
      <ul class="cards">
        ${REGIONS.map(regionCard).join('\n        ')}
        <li><a class="card map" href="heritage.html" data-track="region_atlas_click">
          ${homeImg('og/page-map.jpg', '3D map of Korea')}
          <span class="cbody">${tr('b', 'map_card')}
          ${tr('span', 'map_card_sub', null, ' class="cline"')}
          ${goLabel('hero_cta2')}</span></a></li>
      </ul>
    </section>

    <section id="seasons" class="sec" aria-labelledby="seasons-h">
      ${secHead('seasons', 'seasons_kicker', 'seasons_title')}
      <ul class="cards four">
        ${SEASONS.map(seasonCard).join('\n        ')}
      </ul>
    </section>

    <section id="places" class="sec" aria-labelledby="places-h">
      ${secHead('places', 'places_kicker', 'places_title')}
      <ul class="cards">
        ${HOME_PICKS.map((k) => placeCard(ITEMS.find((it) => it.key === k))).join('\n        ')}
      </ul>
      <p class="more"><a href="places/" data-guide="places/">${tr('span', 'browse_all', ITEMS.length)} <span aria-hidden="true">→</span></a></p>
    </section>

    <section id="food" class="sec" aria-labelledby="food-h">
      ${secHead('food', 'food_kicker', 'food_title')}
      <ul class="cards four">
        ${FOOD_RS.map(foodCard).join('\n        ')}
      </ul>
      <p class="more"><a href="food/" hreflang="en">${tr('span', 'food_all')} <span aria-hidden="true">→</span></a></p>
    </section>

    <section id="tools" class="sec tools" aria-labelledby="tools-h">
      ${tr('h2', 'tools_kicker', null, ' id="tools-h" class="eyebrow"')}
      <div class="tool-row">
        <a class="tool" href="hangul.html" data-track="hangul_lesson_click"><span class="tglyph" lang="ko" aria-hidden="true">한글</span><span>${tr('b', 'hangul_title')}${tr('span', 'hangul_body', HANGUL.LESSONS.length)}</span></a>
        <a class="tool" href="postcard.html" data-track="postcard_cta_click"><span class="tglyph" aria-hidden="true">[✉]</span><span>${tr('b', 'postcard_title')}${tr('span', 'postcard_body')}</span></a>
        <p class="tool share"><button type="button" class="btn" data-track="page_share" data-share>${tr('span', 'share_btn')} <span aria-hidden="true">↗</span></button> <span class="share-status" role="status"></span></p>
      </div>
      ${tr('p', 'trust', checkedFacts(), ' class="trust"')}
    </section>`;
}
function homeFooter() {
  const col = (id, links) => `<nav aria-labelledby="f-${id}">${tr('h2', `foot_${id}`, null, ` id="f-${id}"`)}
        <ul>${links.map((l) => `\n          <li>${l}</li>`).join('')}
        </ul>
      </nav>`;
  return `<div class="dancheong" aria-hidden="true"></div>
    <div class="fcols">
      ${col('regions', REGIONS.map((r) => `<a href="regions/${r.key}.html" data-guide="regions/${r.key}.html" data-rn="${r.key}">${esc(r.nameEn)}</a>`))}
      ${col('plan', [`<a href="places/" data-guide="places/">${tr('span', 'foot_all', ITEMS.length)}</a>`, `<a href="seasons/">${tr('span', 'nav_seasons')}</a>`, `<a href="food/" hreflang="en">${tr('span', 'nav_food')}</a>`, `<a href="heritage.html">${tr('span', 'nav_atlas')}</a>`])}
      ${col('tools', [`<a href="hangul.html">${tr('span', 'nav_hangul')}</a>`, `<a href="postcard.html">${tr('span', 'nav_postcard')}</a>`, `<a href="gallery.html">${tr('span', 'foot_gallery')}</a>`])}
      ${col('about', [`<a href="press.html">${tr('span', 'foot_press')}</a>`, `<a href="partners/kiosk.html">${tr('span', 'foot_partners')}</a>`])}
    </div>${cfg.NEWSLETTER_ENDPOINT ? `\n    ${newsletterBlock('')}` : ''}
    <p class="small"><b>KOREA/ASCII</b> · ${tr('span', 'foot_data')}</p>`;
}
const homeLd = () => ld({ '@context': 'https://schema.org', '@graph': [
  { '@type': 'WebSite', '@id': `${SITE}/#website`, name: BRAND, url: `${SITE}/korea.html`, description: homeDesc(), inLanguage: 'en', publisher: { '@id': `${SITE}/#organization` } },
  { '@type': 'Organization', '@id': `${SITE}/#organization`, name: BRAND, url: `${SITE}/korea.html` },
] });
// newsletter form on the home only once there is somewhere to send it (keeps "Sign-up opens soon" off the front door)
function stampHome(html) {
  const title = esc(homeTitle()), desc = esc(homeDesc());
  return html
    .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    .replace(/(<meta (?:name="description"|property="og:description"|name="twitter:description") content=")[^"]*/g, `$1${desc}`)
    .replace(/(<meta (?:property="og:title"|name="twitter:title") content=")[^"]*/g, `$1${title}`)
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, () => homeLd())
    .replace(/(<!-- home:start[^>]*-->)[\s\S]*?(\n *<!-- home:end -->)/, (m, a, b) => `${a}\n    ${homeSections()}${b}`)
    .replace(/(<!-- foot:start[^>]*-->)[\s\S]*?(\n *<!-- foot:end -->)/, (m, a, b) => `${a}\n    ${homeFooter()}${b}`);
}

// ---------------------------------------------------------------------------
// Seasons (data/seasons.js)
// ---------------------------------------------------------------------------
const seasonUrl = (s) => `${SITE}/seasons/${s.key}.html`;
const monthSpan = (s) => `${MONTHS[s.months[0] - 1][0]} – ${MONTHS[s.months[s.months.length - 1] - 1][0]}`;
const seasonOfMonth = (m) => SEASONS.find((s) => s.months.includes(m));
const picksOf = (s, rk) => s.picks.map(([key, when, why]) => ({ it: ITEMS.find((x) => x.key === key), when, why })).filter((p) => !rk || p.it.region === rk);
const TYP = '<span class="typ">typical, varies by year</span>';
const fitTitle = (t) => [`${t} | ${BRAND}`, t].find((x) => x.length <= 70) || t;
const FX_NAME = { petals: 'cherry petals', rain: 'rain and fireflies', leaves: 'maple leaves', snow: 'snow' };

// "Best season to visit": four season cards; the ones where this place (or region) is a pick light up
// season pages are English-only; other locales link to them and translate the card text (data/locales "when")
function seasonBlock(it, r, L = EN) {
  const where = it ? P(L, it).short : R(L, r).name;
  const tr = (s) => (L === EN ? s : L.when[s]);
  return `
    <section class="bseason" aria-labelledby="bs-h">
      <p class="kicker">${esc(t(L, 'when_to_go'))}</p>
      <h2 id="bs-h">${esc(t(L, 'best_season', { name: where }))}</h2>
      <ul class="slist">
        ${SEASONS.map((s) => {
          const ps = it ? picksOf(s).filter((p) => p.it === it) : picksOf(s, r.key);
          // no pick here this season: a neutral line, not the national banner copy ("Snow on Hallasan" on a Jeonju page)
          const sname = L === EN ? s.name : t(L, `season_${s.key.split('-')[0]}`);
          // a lit place card: English gives the reason; other locales only the translated timing (the reasons are not translated)
          const body = !ps.length ? `<span>${esc(t(L, 'season_none', { season: L === EN ? s.name.toLowerCase() : sname, name: where }))}</span>`
            : it ? `<span class="when">${esc(tr(ps[0].when))}</span>${L === EN ? `<span>${esc(ps[0].why)}</span>` : ''}`
            : `<span>${ps.map((p) => esc(P(L, p.it).short)).join(' · ')}</span>`;
          const tag = !ps.length ? t(L, 'season_guide') : it ? t(L, 'good_time') : t(L, ps.length > 1 ? 'highlights_many' : 'highlights_one', { n: ps.length });
          return `<li${ps.length ? ' class="lit"' : ''} style="--sc:${s.color}"><a href="${root(L)}seasons/${s.key}.html"><b><i aria-hidden="true">${esc(s.icon)}</i> ${esc(sname)} <small>${esc(tr(monthSpan(s)))}</small></b>${body}<em>${esc(tag)} →</em></a></li>`;
        }).join('\n        ')}
      </ul>
      <p class="disclose">${esc(t(L, 'season_typical'))} <a href="${root(L)}seasons/">${esc(t(L, 'season_all'))}</a></p>
    </section>`;
}

function calendar(cur) {
  return `
    <section class="calsec" aria-labelledby="cal-h">
      <p class="kicker">Month by month · ${TYP}</p>
      <h2 id="cal-h">The year in Korea</h2>
      <ol class="cal">
        ${MONTHS.map(([m, note], i) => {
          const s = seasonOfMonth(i + 1);
          return `<li data-month="${i + 1}" class="${cur && s !== cur ? 'off' : 'in'}" style="--sc:${s.color}"><b>${m} <i aria-hidden="true">${esc(s.icon)}</i></b><span>${esc(note)}</span></li>`;
        }).join('\n        ')}
      </ol>
      <p class="legend">${SEASONS.map((s) => `<a href="${s.key}.html" style="--sc:${s.color}"${s === cur ? ' aria-current="page"' : ''}><i aria-hidden="true">■</i> ${s.name}</a>`).join(' ')}</p>
    </section>`;
}

function seasonPage(s) {
  const url = seasonUrl(s), picks = picksOf(s), image = `${SITE}/og/season-${s.key}.jpg`, hero = BOOK[s.book[0]];
  const org = { '@type': 'Organization', name: BRAND, url: `${SITE}/korea.html` };
  const article = ld({
    '@context': 'https://schema.org', '@type': 'Article', headline: s.title, description: s.desc, url, mainEntityOfPage: url, image, inLanguage: 'en',
    dateModified: today, about: { '@type': 'Country', name: 'South Korea' }, author: org, publisher: org,
  });
  const list = ld({ '@context': 'https://schema.org', '@type': 'ItemList', name: `${s.name} in Korea: heritage highlights`, itemListElement: picks.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: placeUrl(p.it), name: p.it.nameEn })) });
  return `${head(EN, { rel: `seasons/${s.key}.html`, title: fitTitle(s.title), desc: s.desc, image, type: 'article', color: s.color, has: [EN] })}
  ${topbar(EN, 'seasons', null)}
  <main id="main" class="season">
  ${crumbs(EN, [['Korea', '../places/', `${SITE}/places/`], ['Seasons', './', `${SITE}/seasons/`], [s.name, '', url]])}
  ${article}
  ${list}
    <section class="hero">
      <div class="art">
        <canvas class="model" data-model="${s.model}" data-season="${s.fx}" data-spin role="img" aria-label="Rotating 3D ASCII model of ${esc(ITEMS.find((x) => x.key === s.model).nameEn)} with ${FX_NAME[s.fx]} falling in ASCII"></canvas>
        <p class="artcap" aria-hidden="true">live 3D · ${s.name.toLowerCase()} · ${monthSpan(s).toLowerCase()}</p>
      </div>
      <div class="intro">
        <p class="kicker">Season guide · ${monthSpan(s)}</p>
        <h1>${esc(s.h1)}</h1>
        <p class="lede">${esc(s.lede)}</p>
        <div class="timing">
          <p class="kicker">When · ${TYP}</p>
          <dl>
            ${s.timing.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('\n            ')}
          </dl>
        </div>
        <div class="cta">
          <a class="btn primary" href="#" rel="sponsored nofollow noopener" data-track="affiliate_click" data-affiliate="${hero.partner}" data-partner-id="PARTNER_ID_TODO" data-slot="season-hero:${s.key}">${esc(t(EN, `book_${s.book[0]}_title`))} →</a>
          <a class="btn" href="#picks">See the ${picks.length} picks ↓</a>
        </div>
        ${shareBar('Share this season guide ↗')}
      </div>
    </section>

    <section class="nearby" id="picks" aria-labelledby="picks-h">
      <p class="kicker">${picks.length} places · ${TYP}</p>
      <h2 id="picks-h">Where ${s.name.toLowerCase()} shines</h2>
      <ol class="grid wide">
        ${picks.map((p, i) => card(EN, p.it, i, p.why, `<span class="when">${esc(p.when)} · ${esc(regionOf(p.it).nameEn)}</span>`)).join('\n        ')}
      </ol>
    </section>
${calendar(s)}
${bookBlock(EN, { name: 'Korea', near: 'Korea', region: 'Korea' }, s.book, `season:${s.key}`)}
${adSlot(EN, `season-mid-${s.key}`)}

    <section class="faq" aria-labelledby="faq-h">
      <p class="kicker">FAQ</p>
      <h2 id="faq-h">${s.name} questions</h2>
      ${s.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n      ')}
    </section>

    <section class="nearby" aria-labelledby="other-h">
      <p class="kicker">Keep going</p>
      <h2 id="other-h">Other seasons</h2>
      <ul class="regions">
        ${SEASONS.filter((x) => x !== s).map((x) => `<li><a href="${x.key}.html" style="--c:${x.color}"><b>${x.name}</b> <span>${esc(x.banner.en[1])}</span><small>${monthSpan(x)} →</small></a></li>`).join('\n        ')}
      </ul>
    </section>
    ${newsletterBlock()}
  </main>
${footer(EN)}`;
}

function seasonsHub() {
  const url = `${SITE}/seasons/`;
  const title = 'Best Time to Visit Korea: A Season-by-Season Travel Guide';
  const desc = 'Cherry blossoms, summer sea, autumn leaves and winter snow: when to visit Korea (typical timing) and which heritage sights shine in each season.';
  const json = ld({ '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description: desc, url, hasPart: SEASONS.map((s) => ({ '@type': 'Article', headline: s.title, url: seasonUrl(s) })) });
  return `${head(EN, { rel: 'seasons/', title: fitTitle(title), desc, image: `${SITE}/og/season-index.jpg`, has: [EN] })}
  ${topbar(EN, 'seasons', null)}
  <main id="main" class="season">
  ${crumbs(EN, [['Korea', '../places/', `${SITE}/places/`], ['Seasons', '', url]])}
  ${json}
    <section class="hubhead">
      <p class="kicker">Best time to visit</p>
      <h1>Korea, season by season</h1>
      <p class="lede">The same palaces, temples and coasts change with every season. Pick yours: each guide lists the places that shine, with typical timing that varies by year.</p>
      ${shareBar('Share this season guide ↗')}
    </section>
    <ul class="stiles">
      ${SEASONS.map((s) => `<li style="--c:${s.color}"><a href="${s.key}.html">
        <canvas class="model" data-model="${s.model}" data-season="${s.fx}" data-spin aria-hidden="true"></canvas>
        <span class="kicker">${monthSpan(s)}</span>
        <b>${s.name} <i aria-hidden="true">${esc(s.icon)}</i></b>
        <span>${esc(s.banner.en[1])}</span>
        <small>${picksOf(s).slice(0, 3).map((p) => esc(short(p.it))).join(' · ')} →</small>
      </a></li>`).join('\n      ')}
    </ul>
${calendar(null)}
    ${newsletterBlock()}
${adSlot(EN, 'seasons-hub')}
  </main>
${footer(EN)}`;
}

// ---------------------------------------------------------------------------
// B2B: Korea in ASCII Live (kiosk.html) sales one-pager. Prices and contact are hidden placeholders (?sponsor=1).
// ---------------------------------------------------------------------------
const kwin = { REGIONS, HERITAGE: ITEMS };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'data/i18n.js'), 'utf8'), { window: kwin });
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'kiosk.js'), 'utf8'), { window: kwin, URLSearchParams });
const KIOSK = kwin.Kiosk;
const KIOSK_LOOP = KIOSK.playlist(KIOSK.config('', []), ITEMS, kwin.I18N);
const KIOSK_PARAMS = [
  ['region', REGIONS.map((r) => r.key).join(' | '), `Loop one region's places (${Math.min(...REGIONS.map((r) => itemsIn(r.key).length))}–${Math.max(...REGIONS.map((r) => itemsIn(r.key).length))}). Default: ${KIOSK_LOOP.length} highlights from all ${REGIONS.length} regions.`],
  ['lang', KIOSK.LANGS.join(' | '), 'Fix the headline language. Default: rotate EN → 日本語 → 中文 → ไทย, one per place.'],
  ['orientation', 'portrait | landscape', 'Force a layout. Default: follow the screen (1080×1920 or 1920×1080).'],
  ['interval', '6–120', 'Seconds per place. Default: 12.'],
  ['brand', 'text, up to 40 characters', 'Your venue name in the top corner, e.g. brand=Hotel%20Name.'],
];
function partnersPage() {
  const url = `${SITE}/partners/kiosk.html`;
  const title = `Korea in ASCII Live: Lobby & Event Screen Loop | ${BRAND}`;
  const desc = 'A looping 3D ASCII display of Korean heritage for hotel lobbies, arrival halls, tourist information centres and Korea events, with a QR code to each guide.';
  const price = '<p class="disclose">Pricing on request<span data-sponsor-only hidden> · <code>KIOSK_PRICE_TODO</code></span></p>';
  const pkgs = [
    ['[==]', 'Lobby loop', 'A screen in a hotel lobby, lounge or tourist information centre.', ['The attract loop on any screen with a browser', 'Your venue name on screen', 'Region, language, layout and timing set in the link']],
    ['[>>]', 'Touch point', 'A touch screen where guests stop and plan.', ['Everything in Lobby loop', 'Tap to open a place card with a large QR code', 'Guests switch between EN, 日本語, 中文 and ไทย on the card']],
    ['[**]', 'Event edition', 'Korea weeks, K-culture festivals and trade fairs abroad.', ['A playlist chosen for the event', 'Headline language for the host country', 'A new 3D ASCII model of a place you choose (quoted separately)']],
  ];
  const steps = [
    ['Pick a screen.', 'Any display driven by a recent desktop browser (Chrome or Edge) runs the loop; a touch screen adds the place card. Signage players with a web-page app should work too, but each model is still to be tested.'],
    ['Build your link.', `Start from <code>${SITE}/kiosk.html</code> and add the settings below, e.g. <code>kiosk.html?region=busan&amp;lang=ja&amp;orientation=portrait&amp;brand=Hotel%20Name</code>.`],
    ['Open it full screen.', 'In Chrome, start the browser with <code>--kiosk</code> and the link, or use your player\'s full-screen web app. Turn off the screen saver and sleep.'],
    ['Let it load once.', 'After the first load the loop makes no further network requests, so a weak lobby connection does not stall it. A browser restart needs the network again.'],
    ['Leave it running.', 'The layout drifts a few pixels over minutes against burn-in, and a touched card closes itself after 60 seconds without input.'],
  ];
  return `${head(EN, { rel: 'partners/kiosk.html', title, desc, image: `${SITE}/og/page-kiosk.jpg`, has: [EN] })}
  ${topbar(EN, '', null)}
  <main id="main" class="partners">
    <section class="hero">
      <div class="art">
        <canvas class="model" data-model="gyeongbokgung" data-spin role="img" aria-label="Rotating 3D ASCII model of Gyeongbokgung Palace, as shown on the kiosk"></canvas>
        <p class="artcap" aria-hidden="true">live 3D · kiosk preview</p>
      </div>
      <div class="intro">
        <p class="kicker">For hotels, airports &amp; events</p>
        <h1>Korea in ASCII Live</h1>
        <p class="nameko">Korean heritage, turning on your screen</p>
        <p class="lede">A full-screen loop of Korean palaces, temples, volcanoes and national treasures (${ITEMS.length} to choose from), each a rotating 3D model drawn in text. Every place comes with a big bilingual title and a QR code that opens its visitor guide on the guest's own phone: hours, how to get there, and the Korean name to show a taxi driver.</p>
        <p class="lede">Made for hotel lobbies, airport arrival halls, tourist information centres and Korea events abroad. It runs in a browser: nothing to install, no camera, no sign-in.</p>
        <div class="cta">
          <a class="btn primary" href="../kiosk.html" target="_blank" rel="noopener">Open the live demo ↗</a>
          <a class="btn" href="../kiosk.html?orientation=portrait&amp;region=busan&amp;lang=ja" target="_blank" rel="noopener">Portrait · Busan · 日本語 ↗</a>
        </div>
        <p class="disclose">To arrange a pilot: contact details coming soon<span data-sponsor-only hidden> (<code>PARTNER_CONTACT_TODO</code>)</span>.</p>
      </div>
    </section>

    <section aria-labelledby="what-h">
      <p class="kicker">On the screen</p>
      <h2 id="what-h">What guests see</h2>
      <dl class="facts">
        <div><dt>Attract loop</dt><dd>One place every 12 seconds (you choose 6–120), with a progress line and a cross-fade.</dd></div>
        <div><dt>Bilingual titles</dt><dd>The name in English, 日本語, 中文 or ไทย above the Korean name in Hangul. Places without a translation yet show English.</dd></div>
        <div><dt>QR to the guide</dt><dd>A dark-on-white code for each place, linking to its guide page on this site.</dd></div>
        <div><dt>Touch mode</dt><dd>A tap opens a place card: a larger QR code, "scan to read on your phone", language buttons and the other places.</dd></div>
        <div><dt>Portrait or landscape</dt><dd>Laid out for 1080×1920 totems and 1920×1080 wall screens; it follows the screen unless you fix it.</dd></div>
        <div><dt>Built for always-on</dt><dd>Slow drift against burn-in, no network after load, no data collected on the screen.</dd></div>
      </dl>
    </section>

    <section class="book" aria-labelledby="pkg-h">
      <p class="kicker">Packages</p>
      <h2 id="pkg-h">Three ways to run it</h2>
      <div class="cards">
        ${pkgs.map(([icon, name, who, list]) => `<div class="bcard" data-package="${esc(name.toLowerCase().replace(/ /g, '-'))}">
          <span class="bicon" aria-hidden="true">${esc(icon)}</span>
          <b>${esc(name)}</b>
          <span>${esc(who)}</span>
          <ul class="pkg">${list.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
          ${price}
        </div>`).join('\n        ')}
      </div>
    </section>

    <section aria-labelledby="setup-h">
      <p class="kicker">Setup</p>
      <h2 id="setup-h">Running in five steps</h2>
      <ol class="steps">
        ${steps.map(([h, p]) => `<li><b>${esc(h)}</b> ${p}</li>`).join('\n        ')}
      </ol>
      <div class="tablewrap">
      <table class="params">
        <caption>Link settings for kiosk.html</caption>
        <thead><tr><th scope="col">Setting</th><th scope="col">Values</th><th scope="col">What it does</th></tr></thead>
        <tbody>
          ${KIOSK_PARAMS.map(([k, v, d]) => `<tr><th scope="row"><code>${k}</code></th><td>${esc(v)}</td><td>${esc(d)}</td></tr>`).join('\n          ')}
        </tbody>
      </table>
      </div>
    </section>

    <section class="faq" aria-labelledby="faq-h">
      <h2 id="faq-h">Questions</h2>
      <details><summary>Does the screen collect any data?</summary><p>No. There is no camera, microphone, sign-in or form. The QR links carry <code>utm_source=kiosk</code>, so scans can be counted on the guide site once its analytics are connected.</p></details>
      <details><summary>Are the facts on the guide pages checked?</summary><p>Each guide page marks which visitor facts were compared with official sources and on what date, and which are still to verify. Hours and fees change, so the pages also point to VisitKorea and the 1330 Korea Travel Hotline.</p></details>
      <details><summary>Which languages are there?</summary><p>Headlines and the scan prompt rotate through English, Japanese, Chinese (Simplified) and Thai. Japanese, Chinese and Thai place names exist for the ${KIOSK_LOOP.length} highlights in the default loop; other places show their English name. Translations are awaiting native review.</p></details>
      <details><summary>What hardware has it been tested on?</summary><p>So far only a desktop Chromium browser, at 1920×1080, 1080×1920, 1440×900 and a 390×844 phone size. Tests on signage players, smart TVs and kiosk tablets are still to do.</p></details>
    </section>
  </main>
${footer(EN)}`;
}

// ---------------------------------------------------------------------------
// Food guides (data/food.js): food/<region>.html, food/index.html, "Eat nearby" on place pages
// ---------------------------------------------------------------------------
const dishesIn = (rk) => FOOD.filter((d) => d.region === rk);
// only regions with a food intro get a food page / links (newer regions have no dishes yet)
const FOOD_RS = REGIONS.filter((r) => FOOD_REGIONS[r.key]);
const foodUrl = (r) => `${SITE}/food/${r.key}.html`;
// the dish shown big (hero, OG card): the first steaming one, as in og.html
const heroDish = (list) => list.find((d) => d.hot) || list[0];
const DIET = { pork: 'Pork', chicken: 'Chicken', meat: 'Meat', seafood: 'Fish / seafood', egg: 'Egg', dairy: 'Dairy', wheat: 'Wheat', nuts: 'Nuts / seeds', alcohol: 'Alcohol' };
const VEG = { yes: 'Usually vegetarian', ask: 'Vegetarian? Ask', no: 'Not vegetarian' };
const orderOf = (d) => [d.order || d.nameKo, d.orderEn || d.nameEn];
const nearTag = (d) => (d.where.nearOk ? '' : ' <span class="verify">to verify</span>');

// place page: dishes whose where-to-try is next to this place; food pages are English-only, so other locales get one link
function eatNearby(it, r, L = EN) {
  const list = FOOD.filter((d) => d.where.near.includes(it.key));
  if (!list.length) return '';
  if (L !== EN) return `
    <p class="learn"><a href="${root(L)}food/${r.key}.html#${list[0].key}" hreflang="en" data-track="food_guide_click">${esc(t(L, 'eat_nearby_en', { name: P(L, it).short, n: list.length }))}</a></p>`;
  return `
    <section class="nearby eat" aria-labelledby="eat-h">
      <p class="kicker">Eat nearby</p>
      <h2 id="eat-h">What to eat near ${esc(short(it))}</h2>
      <ol class="grid">
        ${list.map((d, i) => card(EN, d, i, d.gloss, `<span class="when">${esc(d.where.area)}${nearTag(d)}</span>`, `../food/${r.key}.html#${d.key}`)).join('\n        ')}
      </ol>
      <p><a class="more" href="../food/${r.key}.html" data-track="food_guide_click">What to eat in ${esc(r.nameEn)}: ${dishesIn(r.key).length} local dishes →</a></p>
    </section>`;
}
// region page: the region's dishes (English only; localized footers link the English food guide)
function eatBlock(r, L = EN) {
  if (!FOOD_REGIONS[r.key] || L !== EN) return '';
  const list = dishesIn(r.key);
  return `
    <section class="nearby eat" aria-labelledby="eat-h">
      <p class="kicker">Food guide</p>
      <h2 id="eat-h">What to eat in ${esc(r.nameEn)}</h2>
      <ol class="grid hub">
        ${list.map((d, i) => card(EN, d, i, d.gloss, '', `../food/${r.key}.html#${d.key}`)).join('\n        ')}
      </ol>
      <p><a class="more" href="../food/${r.key}.html" data-track="food_guide_click">${list.length} local dishes and where to try them →</a></p>
    </section>`;
}

function dishBlock(d, i) {
  const w = d.where, near = w.near.map((k) => ITEMS.find((x) => x.key === k));
  const [ko, en] = orderOf(d), say = `${ko} 주세요`;
  return `
    <article class="dish" id="${d.key}" aria-labelledby="d-${d.key}">
      <div class="art">
        <canvas class="model" data-model="${d.key}"${d.hot ? ' data-season="steam"' : ''} data-spin role="img" aria-label="Rotating 3D ASCII model of ${esc(d.nameEn)}${d.hot ? ', steaming' : ''}"></canvas>
      </div>
      <div class="dtext">
        <p class="kicker">${String(i + 1).padStart(2, '0')} · ${esc(d.gloss)}</p>
        <h2 id="d-${d.key}">${esc(d.nameEn)} <span class="ko" lang="ko">${esc(d.nameKo)}</span></h2>
        <p class="roman">Romanized: <i>${esc(d.roman)}</i></p>
        <p>${esc(d.en)}</p>
        <ul class="diet" aria-label="Dietary notes (general)">${d.diet.map((t) => `<li>${DIET[t]}</li>`).join('')}<li class="veg-${d.veg}">${VEG[d.veg]}</li></ul>
        <div class="where">
          <h3>Where to try it${w.ok ? '' : ' <span class="verify">to verify</span>'}</h3>
          <p>${esc(w.text)}</p>
          ${near.length ? `<p class="near">Near: ${near.map((x) => `<a href="../places/${x.key}.html">${esc(short(x))}</a>`).join(' · ')}${nearTag(d)}</p>` : ''}
        </div>
        <p class="gsrc">${d.sources.length ? `Sources, checked ${FOOD_CHECKED}: ${d.sources.map((u, j) => `<a href="${esc(u)}" target="_blank" rel="noopener">${j + 1}. ${esc(host(u))}</a>`).join(' · ')}` : 'No source checked yet.'}</p>
      </div>
      <div class="taxi order">
        <div>
          <p class="kicker">Show this to order</p>
          <p class="big" lang="ko" style="--n:${[...say].length}">${esc(say)}</p>
          <p class="sub"><span lang="en">“${esc(en)}, please.”</span></p>
        </div>
        <div class="maps"><button type="button" class="btn" data-track="text_copy" data-slot="order:${d.key}" data-copy="${esc(say)}">Copy Korean</button>
          ${cardPng(`order-${d.key}`, say, `“${en}, please.”`, d.nameEn, 'Save card for offline', 'Card saved ✓')}</div>
      </div>
    </article>`;
}

function foodPage(r) {
  const list = dishesIn(r.key), url = foodUrl(r), image = `${SITE}/og/food-${r.key}.jpg`, hero = heroDish(list);
  const title = `What to Eat in ${r.nameEn}: ${list.length} Local Dishes & Where to Try Them`;
  const desc = clip(`${list.map((d) => d.nameEn).join(', ')}: what to eat in ${r.nameEn}, where to try each dish near the sights, and a card in Korean to show when you order.`, 158);
  const org = { '@type': 'Organization', name: BRAND, url: `${SITE}/korea.html` };
  const article = ld({
    '@context': 'https://schema.org', '@type': 'Article', headline: title, description: desc, url, mainEntityOfPage: url, image, inLanguage: 'en',
    dateModified: today, about: { '@type': 'Place', name: `${r.nameEn}, South Korea` }, author: org, publisher: org,
  });
  const itemList = ld({ '@context': 'https://schema.org', '@type': 'ItemList', name: `What to eat in ${r.nameEn}`, itemListElement: list.map((d, i) => ({ '@type': 'ListItem', position: i + 1, name: d.nameEn, url: `${url}#${d.key}` })) });
  return `${head(EN, { rel: `food/${r.key}.html`, title: fitTitle(title), desc, image, type: 'article', color: COLOR[r.key], has: [EN] })}
  ${topbar(EN, 'food', null)}
  <main id="main" class="food">
  ${crumbs(EN, [['Korea', '../places/', `${SITE}/places/`], ['Food', './', `${SITE}/food/`], [r.nameEn, '', url]])}
  ${article}
  ${itemList}
    <section class="hero">
      <div class="art">
        <canvas class="model" data-model="${hero.key}"${hero.hot ? ' data-season="steam"' : ''} data-spin role="img" aria-label="Rotating 3D ASCII model of ${esc(hero.nameEn)}"></canvas>
        <p class="artcap" aria-hidden="true">live 3D · ${esc(hero.nameEn.toLowerCase())}</p>
      </div>
      <div class="intro">
        <p class="kicker">Food guide · ${list.length} dishes</p>
        <h1>What to eat in ${esc(r.nameEn)}</h1>
        <p class="nameko" lang="ko">${esc(r.nameKo)} 먹거리</p>
        <p class="lede">${esc(FOOD_REGIONS[r.key])}</p>
        <ul class="jump" aria-label="Dishes on this page">${list.map((d) => `<li><a href="#${d.key}">${esc(d.nameEn)}</a></li>`).join('')}</ul>
        <div class="cta">
          <a class="btn primary" href="#" rel="sponsored nofollow noopener" data-track="affiliate_click" data-affiliate="klook" data-partner-id="PARTNER_ID_TODO" data-slot="food-hero:${r.key}">${esc(r.nameEn)} food tours →</a>
          <a class="btn" href="../regions/${r.key}.html">Things to do in ${esc(r.nameEn)}</a>
        </div>
        ${shareBar('Share this food guide ↗')}
      </div>
    </section>

    <section class="dishes" aria-label="${esc(r.nameEn)} dishes">
${list.map(dishBlock).join('\n')}
      <p class="disclose">Dietary notes are general: recipes vary from kitchen to kitchen, so ask about stock and sauces if it matters. The order cards say “… 주세요” (“…, please”).</p>
    </section>
${bookBlock(EN, { region: r.nameEn }, ['foodtour', 'cooking'], `food:${r.key}`)}
${adSlot(EN, `food-mid-${r.key}`)}

    <section class="nearby" aria-labelledby="other-h">
      <p class="kicker">Keep going</p>
      <h2 id="other-h">What to eat elsewhere</h2>
      <ul class="regions">
        ${FOOD_RS.filter((x) => x !== r).map((x) => `<li><a href="${x.key}.html" style="--c:${COLOR[x.key]}"><b>${x.nameEn}</b> <span lang="ko">${x.nameKo}</span><small>${dishesIn(x.key).length} dishes →</small></a></li>`).join('\n        ')}
      </ul>
    </section>
  </main>
${footer(EN)}`;
}

function foodHub() {
  const url = `${SITE}/food/`;
  const title = `What to Eat in Korea: ${FOOD.length} Regional Dishes in Seoul, Gyeongju, Busan & Jeju`;
  const desc = clip(`Local dishes worth the trip, from Gwangjang Market pancakes to Busan pork soup and Jeju black pork: where to try each one near the sights, with a card in Korean for ordering.`, 158);
  const json = ld({ '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description: desc, url, hasPart: FOOD_RS.map((r) => ({ '@type': 'Article', headline: `What to eat in ${r.nameEn}`, url: foodUrl(r) })) });
  const itemList = ld({ '@context': 'https://schema.org', '@type': 'ItemList', name: 'What to eat in Korea', itemListElement: FOOD_RS.map((r, i) => ({ '@type': 'ListItem', position: i + 1, name: `What to eat in ${r.nameEn}`, url: foodUrl(r) })) });
  return `${head(EN, { rel: 'food/', title: fitTitle(title), desc, image: `${SITE}/og/food-index.jpg`, has: [EN] })}
  ${topbar(EN, 'food', null)}
  <main id="main" class="food">
  ${crumbs(EN, [['Korea', '../places/', `${SITE}/places/`], ['Food', '', url]])}
  ${json}
  ${itemList}
    <section class="hubhead">
      <p class="kicker">Food guide</p>
      <h1>What to eat in Korea</h1>
      <p class="lede">${FOOD.length} regional dishes, each drawn as a live 3D ASCII model, with where to try it near the sights and a card in Korean to show when you order.</p>
      ${shareBar('Share this food guide ↗')}
    </section>
    ${FOOD_RS.map((r) => `
    <section class="nearby" style="--c:${COLOR[r.key]}" aria-labelledby="h-${r.key}">
      <p class="kicker">${r.nameKo}</p>
      <h2 id="h-${r.key}"><a href="${r.key}.html">What to eat in ${r.nameEn} →</a></h2>
      <ol class="grid hub">
        ${dishesIn(r.key).map((d, i) => card(EN, d, i, d.gloss, '', `${r.key}.html#${d.key}`)).join('\n        ')}
      </ol>
    </section>`).join('')}
${bookBlock(EN, { region: 'Korea' }, ['foodtour', 'cooking'], 'food:hub')}
    ${newsletterBlock()}
${adSlot(EN, 'food-hub')}
  </main>
${footer(EN)}`;
}

// ---------------------------------------------------------------------------
// Press & creator kit (press.html, at the root). Every number is counted from the data files here.
// Model renders: scripts/build-press-assets.mjs -> press/models/<key>-<dark|transparent>.png
// ---------------------------------------------------------------------------
const PRESS_MODELS = fs.existsSync(path.join(ROOT, 'press/models')) ? [...new Set(fs.readdirSync(path.join(ROOT, 'press/models')).map((f) => f.replace(/-(dark|transparent)\.png$/, '')))] : [];
const PALETTE = [['Red', '#d9473a'], ['Green', '#3fa36a'], ['Blue', '#3b7cc4'], ['Yellow', '#e8b23a'], ['Cream', '#f2efe6'], ['Background', '#05060a'], ['Text', '#ece9e2'], ['Muted', '#a3a092']];
// embed.js exists only on direction/embed-widget (not merged): shown as "coming soon" until the file is here
const HAS_EMBED = fs.existsSync(path.join(ROOT, 'embed.js'));
function pressFacts() {
  const filled = ITEMS.flatMap((it) => FIELDS.filter((f) => CONTENT[it.key][f] != null).map((f) => !doubted(CONTENT[it.key], f)));
  return [
    [ITEMS.length, `heritage places and treasures, each a rotating 3D ASCII model, across ${REGIONS.length} regions (${REGIONS.map((r) => r.nameEn).join(', ')})`],
    [ITEMS.filter((it) => it.unesco).length, 'of them marked as part of a UNESCO World Heritage Site in the site data'],
    [FOOD.length, `regional dishes in ${FOOD_RS.length} food guides, each with its own 3D model and a card in Korean for ordering`],
    [SEASONS.length, 'season guides with typical timing, plus a month-by-month calendar'],
    [HANGUL.LESSONS.length, 'short Hangul lessons that end by reading a landmark\'s name'],
    [filled.filter(Boolean).length, `visitor facts (hours, fees, transport, tips) compared with linked sources, of ${filled.length} filled in; the rest are marked “to verify”`],
  ];
}
function pressPage() {
  const url = `${SITE}/press.html`;
  const title = `Press & Creator Kit | ${BRAND}`;
  const desc = `About ${BRAND}: a one-paragraph description, key facts, 3D ASCII model renders, the wordmark and colour palette, and how to credit.`;
  const json = ld({ '@context': 'https://schema.org', '@type': 'WebPage', name: title, description: desc, url, about: { '@type': 'WebSite', name: BRAND, url: `${SITE}/korea.html` } });
  const boiler = `${BRAND} is a free travel guide to South Korea in which every palace, temple, volcano and national treasure is drawn as a rotating 3D model made of text characters. It covers ${ITEMS.length} places in ${REGIONS.length} regions, from Seoul to Jeju, with visitor facts checked against official sources, the Korean name to show a taxi driver, regional food guides, season guides, a name-in-Hangul postcard maker and ${HANGUL.LESSONS.length} short lessons in reading Hangul. It runs in any browser: no app, no sign-in.`;
  const name = (k) => (ITEMS.find((x) => x.key === k) || {}).nameEn || k;
  return `${head(EN, { rel: 'press.html', title, desc, image: `${SITE}/og/page-press.jpg`, has: [EN] })}
  ${topbar(EN, '', null)}
  <main id="main" class="press">
  ${crumbs(EN, [['Korea', '../places/', `${SITE}/places/`], ['Press', '', url]])}
  ${json}
    <section class="hubhead">
      <p class="kicker">Press &amp; creator kit</p>
      <h1>${BRAND}</h1>
      <p class="nameko" lang="ko">텍스트로 그린 한국</p>
      ${shareBar('Share this kit ↗')}
    </section>

    <section aria-labelledby="about-h">
      <p class="kicker">Boilerplate · English</p>
      <h2 id="about-h">About ${BRAND}</h2>
      <p class="lede boiler">${esc(boiler)}</p>
      <button type="button" class="btn" data-track="press_text_copy" data-copy="${esc(boiler)}">Copy paragraph</button>
    </section>

    <section aria-labelledby="facts-h">
      <p class="kicker">Counted from the site data on ${today}</p>
      <h2 id="facts-h">Key facts</h2>
      <ul class="pfacts">
        ${pressFacts().map(([n, t]) => `<li><b>${n}</b> <span>${esc(t)}</span></li>`).join('\n        ')}
      </ul>
      <p class="disclose">Built as plain HTML, CSS and JavaScript with no framework and no third-party scripts. Guide pages are generated from data files; facts change, so please link to the guide pages rather than copying hours or prices.</p>
    </section>

    <section aria-labelledby="assets-h">
      <p class="kicker">Downloads</p>
      <h2 id="assets-h">${PRESS_MODELS.length} signature models</h2>
      <p>1080 × 1080 PNG renders, one or more per region, on the site's dark background or transparent.</p>
      <ul class="passets">
        ${PRESS_MODELS.map((k) => `<li>
          <canvas class="thumb" data-model="${k}" width="320" height="320" role="img" aria-label="${esc(name(k))} as a live 3D ASCII model (preview of the PNG)"></canvas>
          <b>${esc(name(k))}</b>
          <span><a href="press/models/${k}-dark.png" download>Dark PNG</a> · <a href="press/models/${k}-transparent.png" download>Transparent PNG</a></span>
        </li>`).join('\n        ')}
      </ul>
    </section>

    <section aria-labelledby="brand-h">
      <p class="kicker">Brand</p>
      <h2 id="brand-h">Wordmark, logo and colours</h2>
      <div class="pbrand">
        <a class="pmark" href="press/wordmark.svg" download><img src="press/wordmark.svg" width="640" height="120" alt="Korea in ASCII wordmark"><span>Wordmark · SVG</span></a>
        <a class="pmark small" href="favicon.svg" download><img src="favicon.svg" width="96" height="96" alt="Korea in ASCII logo: a pixel gate under a dancheong stripe"><span>Logo · SVG</span></a>
      </div>
      <ul class="palette">
        ${PALETTE.map(([n, c]) => `<li><i style="background:${c}" aria-hidden="true"></i><b>${n}</b> <code>${c}</code></li>`).join('\n        ')}
      </ul>
      <p class="disclose">The five logo colours are the dancheong stripe used across the site. Region accents on the map: ${REGIONS.map((r) => `${r.nameEn} <code>${COLOR[r.key]}</code>`).join(', ')}.</p>
    </section>

    <section aria-labelledby="embed-h">
      <p class="kicker">For creators</p>
      <h2 id="embed-h">Embed a live model</h2>
      ${HAS_EMBED ? '<p><a class="btn" href="embed.html">Get the embed snippet →</a></p>' : '<p>A copy-and-paste snippet that puts a rotating model on your own page: <b>coming soon</b>.</p>'}
      <p>Until then, link to any guide page or <a href="postcard.html">make a name postcard</a>: every page has a share link.</p>
    </section>

    <section class="faq" aria-labelledby="use-h">
      <p class="kicker">Draft terms, to be confirmed before launch</p>
      <h2 id="use-h">Using these assets</h2>
      <ul class="prules">
        <li>Use the renders, the wordmark and screenshots of the site in articles, reviews, videos and posts about ${BRAND} or about travel in Korea.</li>
        <li>Credit “${BRAND}” and link to <code>${SITE.replace(/^https?:\/\//, '')}</code> where the format allows.</li>
        <li>Keep the renders whole: crop and resize, but do not redraw, recolour or add other logos to them.</li>
        <li>Do not use the wordmark or renders to suggest that ${BRAND} endorses you, or on products for sale (prints, merchandise).</li>
        <li>Opening hours, fees and transport change: link to the guide page instead of copying them.</li>
      </ul>
      <p class="disclose">Press contact: coming soon<span data-sponsor-only hidden> (<code>PRESS_CONTACT_TODO</code>, <code>PRESS_TERMS_TODO</code>: confirm licence wording)</span>.</p>
    </section>
  </main>
${footer(EN)}`;
}
// mylist.html: the visitor's saved places (mylist.js). Every place is in the HTML, hidden; the script shows the saved
// ones in the saved order, grouped by region with that region's booking placeholders and food guide. noindex, not in the sitemap.
function myListPage() {
  const facts = (it) => ['hours', 'closed', 'admission'].filter((f) => CONTENT[it.key][f] != null).map((f) => `<div><dt>${esc(t(EN, `f_${f}`))}${doubted(CONTENT[it.key], f) ? ` <span class="verify">${esc(t(EN, 'verify'))}</span>` : ''}</dt><dd>${esc(CONTENT[it.key][f])}</dd></div>`).join('');
  const item = (it) => {
    const taxiKo = TAXI[it.key] ? TAXI[it.key][0] : it.nameKo, name = P(EN, it).name;
    return `<li class="ml-item" data-item="${it.key}" hidden>
          <img src="og/${it.key}.jpg" width="1200" height="630" loading="lazy" decoding="async" alt="">
          <div class="ml-body">
            <h3><a href="places/${it.key}.html">${esc(name)}</a> <span class="ko" lang="ko">${esc(it.nameKo)}</span></h3>
            <dl class="ml-facts">${facts(it)}</dl>
            <p class="ml-taxi"><span lang="ko">${esc(taxiKo)}</span> <button type="button" class="btn" data-copy="${esc(taxiKo)}">Copy Korean name</button></p>
            <p class="ml-ctrl">
              <button type="button" class="btn" data-move="-1" aria-label="Move ${esc(name)} up">↑</button>
              <button type="button" class="btn" data-move="1" aria-label="Move ${esc(name)} down">↓</button>
              <button type="button" class="btn" data-remove aria-label="Remove ${esc(name)}">Remove</button>
            </p>
          </div>
        </li>`;
  };
  const food = (r) => (FOOD_REGIONS[r.key] ? `
      <p><a class="more" href="food/${r.key}.html" data-track="food_guide_click">What to eat in ${esc(r.nameEn)}: ${dishesIn(r.key).length} local dishes →</a></p>` : '');
  const html = `${head(EN, { rel: 'mylist.html', title: `My Korea list | ${BRAND}`, desc: 'The places you saved, kept in this browser only.', image: `${SITE}/og/page-places.jpg`, has: [EN] })}
  ${topbar(EN, 'mylist', null)}
  <main id="main" class="mylist">
    <section class="hubhead">
      <p class="kicker">Saved on this device</p>
      <h1 tabindex="-1">My Korea list</h1>
      <p class="sr" role="status" data-ml-status></p>
      <p class="lede">The places you saved with ♡, with the facts you need on the day. Saved on this device only: there is no account and nothing is stored on our servers. To take it to your phone, ${SITE_LIVE ? 'use the QR code or a link' : 'copy the link and open it there'}; the link itself carries the list.</p>
    </section>
    <section class="ml-import" aria-labelledby="ml-import-h" hidden>
      <h2 id="ml-import-h" tabindex="-1">Someone shared <span data-import-n></span> with you</h2>
      <p data-import-names></p>
      <p class="cta"><button type="button" class="btn primary" data-import-add>Add these places to my list</button> <button type="button" class="btn" data-import-no>No thanks</button></p>
    </section>
    <p class="ml-empty">Nothing saved yet. Tap ♡ on any place to keep it here. <a class="more" href="places/">Browse all ${ITEMS.length} places →</a></p>
    <noscript><p>My list needs JavaScript: it is stored in your browser.</p></noscript>
    <section class="ml-send" aria-labelledby="ml-send-h" hidden>
      <h2 id="ml-send-h">Send this list to your phone</h2>
      <p>Copy the link and open it on your phone, for example by messaging it to yourself. The list travels inside the link, not on our servers, and opening it asks before adding anything.</p>
      <p class="cta"><button type="button" class="btn primary" data-send-native hidden>Share to my phone…</button> <button type="button" class="btn primary" data-send-link>Copy link</button>${SITE_LIVE ? ' <button type="button" class="btn" data-send-qr>Show QR code</button>' : ''}</p>
      <p class="share-status" role="status" data-send-status></p>
    </section>
    ${REGIONS.map((r) => `
    <section class="nearby ml-region" data-region="${r.key}" style="--c:${COLOR[r.key]}" aria-labelledby="ml-${r.key}" hidden>
      <p class="kicker" lang="ko">${r.nameKo}</p>
      <h2 id="ml-${r.key}"><a href="regions/${r.key}.html">${esc(r.nameEn)} →</a></h2>
      <ol class="ml-items">
        ${itemsIn(r.key).map(item).join('\n        ')}
      </ol>${food(r)}
${bookBlock(EN, { name: r.nameEn, near: r.nameEn, region: r.nameEn, area: true }, BOOK_BY_REGION[r.key], `mylist:${r.key}`).replace(/book-h/g, `book-h-${r.key}`)}
    </section>`).join('')}
    <dialog class="ml-qr" aria-labelledby="ml-qr-h">
      <h2 id="ml-qr-h">Send to my phone</h2>
      <p>Scan with your phone camera to open this list there. The list is inside the link, not stored on our servers.</p>
      <div class="qr" data-qr></div>
      <p class="ml-url"><code data-qr-url></code></p>
      <p class="cta"><button type="button" class="btn" data-send-native hidden>Share…</button> <button type="button" class="btn" data-send-link>Copy link</button> <button type="button" class="btn primary" data-qr-close>Close</button></p>
      <p class="share-status" role="status" data-send-status></p>
    </dialog>
  </main>
  <script src="vendor/qrcode.js" defer></script>
${footer(EN)}`;
  return atRoot(html).replace('<meta name="description"', '<meta name="robots" content="noindex">\n  <meta name="description"');
}
// press.html lives at the root, the shared parts link one level up
const atRoot = (html) => html.replace(/(href|src)="\.\.\//g, '$1="');

// ---------------------------------------------------------------------------
// Self-check, then write
// ---------------------------------------------------------------------------
const assert = require('assert');
const keys = new Set();
for (const it of ITEMS) {
  assert(!keys.has(it.key), `duplicate key ${it.key}`); keys.add(it.key);
  assert(regionOf(it), `${it.key}: unknown region ${it.region}`);
  assert(new RegExp(`\\b${it.key}\\(\\)\\s*\\{`).test(models), `${it.key}: no model in heritage3d.js`);
  assert(titleFor(it).length <= 70, `${it.key}: title too long (${titleFor(it).length}): ${titleFor(it)}`);
  assert(descFor(it).length <= 160, `${it.key}: description too long`);
}
for (const r of REGIONS) assert(COLOR[r.key] && BOOK_BY_REGION[r.key] && REGION_INTRO[r.key], `${r.key}: no colour / booking slots / intro`);
// every region: a plateau in the 'korea' map model in the same colour, 4+ items, a region text in data/i18n.js (home cards, kiosk), 3 featured items of its own, OG cards
const i18n = {};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'data/i18n.js'), 'utf8'), { window: i18n });
// hand-written counts on the front door follow the data
for (const t of [i18n.I18N.ui.en.hero_eyebrow, fs.readFileSync(path.join(ROOT, 'korea.html'), 'utf8')]) assert(t.includes(`${REGIONS.length} regions · ${ITEMS.length} sights`), 'korea.html / i18n: region or sight count out of date');
for (const r of REGIONS) {
  assert(new RegExp(`\\b${r.key}: \\{ col: C\\(0x[0-9a-f]{6}\\), css: '${COLOR[r.key]}', pts: \\[\\[`).test(models), `${r.key}: no region outline in the korea model with colour ${COLOR[r.key]}`);
  assert(itemsIn(r.key).length >= 4, `${r.key}: fewer than 4 places`);
  assert(i18n.I18N.regions[r.key] && i18n.I18N.regions[r.key].en.tag, `${r.key}: no story chapter text in data/i18n.js`);
  assert(i18n.I18N.featured[r.key].length === 3 && i18n.I18N.featured[r.key].every((k) => ITEMS.some((it) => it.key === k && it.region === r.key)), `${r.key}: featured items must be 3 of its own`);
  for (const f of [`og/region-${r.key}.jpg`, ...itemsIn(r.key).map((it) => `og/${it.key}.jpg`)]) assert(fs.existsSync(path.join(ROOT, f)), `${f} missing (node scripts/build-og.mjs)`);
}
// researched content: every place has it, the guide text is substantial, every fact shown has a source
for (const it of ITEMS) {
  const c = CONTENT[it.key];
  assert(c, `${it.key}: no entry in data/place-content.json`);
  const words = c.copy_en.split(/\s+/).length;
  assert(words >= 200, `${it.key}: copy_en has only ${words} words (need 200+)`);
  assert(/^\d{4}-\d\d-\d\d$/.test(c.checked) && Array.isArray(c.unverified), `${it.key}: needs 'checked' date and 'unverified' list`);
  // per-field sources: only the place's own URLs, only for fields that have a value; a checked field needs 1+
  assert(c.sources.every((u) => /^https?:\/\/[^\s/]+\.[^\s]+$/.test(u)), `${it.key}: bad source URL`);
  assert(c.field_sources && Object.keys(c.field_sources).every((f) => FIELDS.includes(f) && c[f] != null), `${it.key}: field_sources must only name filled fact fields`);
  const html = placePage(it);
  for (const f of FIELDS) {
    if (c[f] == null) continue;
    assert(Array.isArray(c.field_sources[f]), `${it.key}.${f}: no field_sources entry (use [] if nothing backs it)`);
    assert(c.field_sources[f].every((u) => c.sources.includes(u)), `${it.key}.${f}: field source not in the place's sources`);
    if (!doubted(c, f)) {
      assert(ownSources(c, f).length >= 1, `${it.key}.${f}: checked without its own source`);
      const stamp = html.match(new RegExp(`(?:<dt>${LABEL[f]}</dt>|<h3>${LABEL[f]}</h3>)[\\s\\S]*?<small class="checked">([\\s\\S]*?)</small>`));
      if (stamp) assert.deepStrictEqual([...stamp[1].matchAll(/href="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&')), ownSources(c, f), `${it.key}.${f}: stamp must link exactly the field's own sources`);
    }
  }
  assert(html.includes('1330') && html.includes('VisitKorea'), `${it.key}: hedge (VisitKorea / 1330) missing`);
  assert(html.includes(esc(c.copy_en.split(/\n\n/)[0])), `${it.key}: guide text not rendered`);
  assert(!/Note for site data/.test(html), `${it.key}: internal note leaked into the page`);
}
assert.deepStrictEqual(Object.keys(CONTENT).filter((k) => !keys.has(k)), [], 'place-content.json has keys with no heritage item');
assert(!doubted(CONTENT.gyeongbokgung, 'hours') && doubted(CONTENT.gyeongbokgung, 'tips'), 'doubt: field-name notes');
// known source mix-ups stay fixed: a KTX-rename article is not a fee source; the bridges page's "once a day" is outdated
assert(!['hours', 'admission'].some((f) => ownSources(CONTENT.bulguksa, f).some((u) => u.includes('segye.com'))), 'bulguksa: Segye article cited for hours/fees');
assert(!ownSources(CONTENT.yeongdo, 'hours').some((u) => u.includes('uc_seq=515')) && /Saturday[\s\S]*check before you go/.test(CONTENT.yeongdo.hours), 'yeongdo: lift schedule must be the Saturday one, with a check-before-you-go');
assert(doubted(CONTENT.busantower, 'hours') && doubted(CONTENT.busantower, 'admission') && !doubted(CONTENT.busantower, 'tips'), 'doubt: "hours and admission"');
assert(doubted(CONTENT.taejongdae, 'admission') && doubted(CONTENT.taejongdae, 'getting_there') && doubted(CONTENT.jagalchi, 'tips'), 'doubt: free-text notes');
assert(placePage(ITEMS.find((x) => x.key === 'gyeongbokgung')).includes('<dd>Tuesdays.'), 'place page: closed day not rendered');
assert.strictEqual(quickFacts(ITEMS.find((x) => x.key === 'gyeongbokgung')), 'Adults 3,000 won, closed Tuesdays. ');
assert.strictEqual(quickFacts(ITEMS.find((x) => x.key === 'busantower')), 'Open all year. ');
assert.strictEqual(quickFacts(ITEMS.find((x) => x.key === 'hallasan')), 'Free entry. '); // "open all year, but trails close..." is not shortened
// "Plan your visit" strip: parsed only from checked, simple facts; today's status in Korea time (visit.js)
{
  const C = (k) => CONTENT[k], gb = C('gyeongbokgung');
  assert.deepStrictEqual(hoursRules(gb), [[[1, 2, 11, 12], '09:00', '17:00', '16:00'], [[3, 4, 5, 9, 10], '09:00', '18:00', '17:00'], [[6, 7, 8], '09:00', '18:30', '17:30']]);
  assert.deepStrictEqual(hoursRules({ hours: 'Daily; March-October 09:00-18:00, November-February 09:00-17:00', field_sources: { hours: C('gamcheon').field_sources.hours }, sources: C('gamcheon').sources, unverified: [] }), [[[3, 4, 5, 6, 7, 8, 9, 10], '09:00', '18:00'], [[11, 12, 1, 2], '09:00', '17:00']]);
  assert.deepStrictEqual(closedRule(gb), { day: 2, nth: 0, exc: true });
  assert.deepStrictEqual(closedRule(C('seongsan')), { day: 1, nth: 1, exc: true });
  assert.deepStrictEqual(hoursRules(C('banghwa')), ['24h']);
  // the strip never says something false: a bracketed season, a facilities-only time or closing day, a last entry
  assert.strictEqual(hoursRules(C('bunhwangsa')), null, 'bunhwangsa: "(until 17:00 in winter)" must not read as 18:00 all year');
  assert.deepStrictEqual(hoursRules(C('seongeup')), [[null, '10:00', '17:00']]); // "(VisitKorea)" is only the source
  assert.strictEqual(hoursRules(C('gamcheon')), null, 'gamcheon: hours of the "visitor facilities", not the village');
  assert.deepStrictEqual(hoursRules(C('wolji')), [[null, '09:00', '22:00', '21:30']]);
  assert.deepStrictEqual(hoursRules(C('manjanggul')), [[null, '09:00', '18:00', '17:00']]);
  assert.strictEqual(hoursRules({ ...C('wolji'), hours: '09:00–18:00; last admission 1 hour before closing' }), null);
  assert.strictEqual(closedRule(C('dongnae')), null, 'dongnae: "Mondays (facilities)" must not close the walls');
  assert.strictEqual(stationShort(C('hunminjeongeum')), '', 'hunminjeongeum: a station 1 km away by bus or walk is not a nearest station');
  for (const k of ['banghwa', 'gwangan', 'yongduam', 'hwaseong', 'yeongdo', 'dongnae']) assert(alwaysOpen(C(k)) && !placePage(ITEMS.find((x) => x.key === k)).includes('when it opens'), `${k}: hotel card says "at the gate when it opens" on a site with no gate`);
  assert(placePage(ITEMS.find((x) => x.key === 'gyeongbokgung')).includes('at the gate when it opens'), 'hotel card: benefit line missing');
  assert(hoursRules(C('busantower')) === null && hoursRules(C('bulguksa')) === null && hoursRules(C('pensive')) === null, 'strip: doubted / per-year / per-weekday hours must not be parsed');
  assert(closedRule(C('jagalchi')) === null && closedRule(C('pensive')) === null, 'strip: doubted / irregular closing days must not be parsed');
  assert.strictEqual(stationShort(gb), 'Gyeongbokgung Station, exit 5 · 2 min walk');
  assert.strictEqual(stationShort(C('woljeonggyo')), ''); // doubted getting_there
  assert.strictEqual(feeShort(gb), 'Adults 3,000 won'); assert.strictEqual(feeShort(C('bulguksa')), 'Free entry'); assert.strictEqual(feeShort(C('busantower')), '');
  const w = {};
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'visit.js'), 'utf8'), { window: w });
  const at = (iso) => Date.parse(iso), S = (k) => ({ h: hoursRules(C(k)), c: closedRule(C(k)) }), st = (k, iso) => (w.todayStatus(S(k), at(iso)) || ['null'])[0];
  assert.strictEqual(st('gyeongbokgung', '2026-12-08T03:00:00+09:00'), 'today_closed'); // a Tuesday
  assert.strictEqual(JSON.stringify(w.todayStatus(S('gyeongbokgung'), at('2026-12-09T10:00:00+09:00'))), '["today_open",{"open":"09:00","close":"17:00","last":"16:00"}]');
  assert.strictEqual(st('gyeongbokgung', '2026-12-09T16:10:00+09:00'), 'today_done'); // open, but past last entry
  assert.strictEqual(st('gyeongbokgung', '2026-12-08T15:30:00Z'), 'today_later'); // 00:30 Wednesday in Seoul, still Tuesday in UTC
  assert.strictEqual(st('gyeongbokgung', '2026-07-09T17:15:00+09:00'), 'today_open'); // summer: last entry 17:30
  assert.strictEqual(st('gyeongbokgung', '2026-12-09T17:00:00+09:00'), 'today_done');
  assert.strictEqual(st('seongsan', '2026-12-07T12:00:00+09:00'), 'today_closed_nth'); // first Monday
  assert.strictEqual(st('seongsan', '2026-12-14T12:00:00+09:00'), 'today_open');
  assert.strictEqual(st('changdeokgung', '2026-12-14T12:00:00+09:00'), 'today_closed'); // no parsable hours, but Mondays are checked
  assert.strictEqual(st('changdeokgung', '2026-12-15T12:00:00+09:00'), 'null');
  assert.strictEqual(st('jagalchi', '2026-12-15T12:00:00+09:00'), 'null'); // hours known, closing days not checked
  assert.strictEqual(st('banghwa', '2026-12-15T03:00:00+09:00'), 'today_24h');
  assert.strictEqual(st('wolji', '2026-12-11T21:45:00+09:00'), 'today_done'); // past the 21:30 last entry
  const pad = fs.readFileSync(path.join(ROOT, 'site.css'), 'utf8').match(/body:has\(\.dock\) \{ padding-bottom: calc\((\d+)px \+ env\(safe-area-inset-bottom\)\)/);
  assert(pad && +pad[1] >= 90, 'site.css: the phone action bar (69-80px) must not cover the end of the page');
  const spad = fs.readFileSync(path.join(ROOT, 'site.css'), 'utf8').match(/html:has\(\.dock\) \{ scroll-padding-bottom: calc\((\d+)px \+ env\(safe-area-inset-bottom\)\)/);
  assert(spad && +spad[1] >= +pad[1], 'site.css: keyboard focus must scroll clear of the phone action bar (scroll-padding-bottom, WCAG 2.4.11)');
  assert.strictEqual(st('dongnae', '2026-07-06T11:00:00+09:00'), 'null'); // a Monday: facilities closed, walls open
  const html = placePage(ITEMS.find((x) => x.key === 'gyeongbokgung'));
  assert(/class="glance"[\s\S]*data-today="[^"]+"[\s\S]*Adults 3,000 won[\s\S]*Gyeongbokgung Station, exit 5/.test(html) && html.includes('Public holidays can change this'), 'place page: strip');
  assert(html.indexOf('id="visit-h"') < html.indexOf('id="book-h"') && html.indexOf('id="book-h"') < html.indexOf('id="bs-h"') && html.indexOf('id="book-h"') < html.indexOf('id="taxi"'), 'place page: partner cards right after the facts');
  assert(html.includes('class="why"') && /class="dock"[\s\S]*data-affiliate="klook"[^>]*data-slot="dock:tours"[\s\S]*class="btn save" data-save="gyeongbokgung"[^>]*data-label-on="Saved"[\s\S]*<\/nav>/.test(html), 'place page: benefit lines / action bar with ♡ Save');
  // conv-all levers: taxi card stays one tap away (strip), Save & send box beside the facts, offline card PNG on taxi + order cards
  assert(/class="glance"[\s\S]*?href="#taxi" data-track="taxi_card_open"[\s\S]*?<\/ul>/.test(html), 'strip: Show taxi card');
  assert(/id="visit-h"[\s\S]*class="sendbox"[\s\S]*data-save="gyeongbokgung"[\s\S]*href="\.\.\/mylist\.html" data-track="mylist_link_click"[\s\S]*class="facts"/.test(html), 'place page: Save & send to phone box before the facts');
  assert(/<section class="taxi"[\s\S]*data-track="card_download" data-slot="card:taxi-gyeongbokgung" data-card-png="taxi-gyeongbokgung" data-ko="경복궁" data-say="경복궁으로 가 주세요" data-line="[^"]*Please take me to/.test(html), 'taxi card: offline PNG button with the Korean request sentence');
  assert(/class="gl-taxi"><a href="#taxi" data-track="taxi_card_open">[\s\S]*?<\/a><span class="gl-acts"><button type="button" class="btn" data-track="text_copy" data-slot="strip:taxi" data-copy="경복궁"[^>]*>Copy Korean<\/button><button type="button" class="btn" data-track="card_download" data-slot="strip:taxi" data-card-png="taxi-gyeongbokgung" data-ko="경복궁" data-say="경복궁으로 가 주세요"[^>]*>Save for offline<\/button><\/span><\/li>/.test(html), 'strip: Taxi row with Copy Korean + Save for offline');
  for (const L of LOCALES) assert(placePage(ITEMS[0], L).includes(esc(t(L, SITE_LIVE ? 'send_text' : 'send_text_link'))) && (SITE_LIVE || !/QR|ＱＲ|คิวอาร์/.test(t(L, 'send_text_link'))), `${L.code}: Save & send box must not promise a QR code before SITE_LIVE`);
  assert(/data-track="card_download" data-slot="card:order-[a-z0-9]+" data-card-png="order-/.test(foodPage(FOOD_RS[0])), 'order card: offline PNG button');
  assert(/<li class="has-save"><button type="button" class="save-mini" data-save="\w+"[^>]*><span aria-hidden="true">♡<\/span><\/button><a class="card pick"/.test(fs.readFileSync(path.join(ROOT, 'korea.js'), 'utf8').replace(/\$\{it\.key\}/g, 'x').replace(/\$\{esc\([^}]*\)\}\)?/g, '')), 'korea.js: finder cards get ♡');
  assert(!/class="glance"[\s\S]*?<\/ul>/.exec(placePage(ITEMS.find((x) => x.key === 'busantower')))[0].includes('<small>Entry</small>') && html.includes('<small>Entry</small>'), 'strip: unchecked fee shown');
  assert(!html.split('id="near-h"')[1].split('</section>')[0].includes('class="when"'), 'Nearby: no walk times without data');
  gb.near_times = { changdeokgung: '20 min walk' }; gb.field_sources.near_times = [gb.sources[0]];
  assert(placePage(ITEMS.find((x) => x.key === 'gyeongbokgung')).includes('<span class="when">20 min walk</span>'), 'Nearby: checked walk time not shown');
  gb.unverified.push('near_times'); assert(!placePage(ITEMS.find((x) => x.key === 'gyeongbokgung')).includes('20 min walk'), 'Nearby: doubted walk time shown');
  gb.unverified.pop(); delete gb.near_times; delete gb.field_sources.near_times;
}
assert.strictEqual(ro('경복궁'), '경복궁으로'); assert.strictEqual(ro('부산타워'), '부산타워로'); assert.strictEqual(ro('한라산'), '한라산으로');
assert.strictEqual(clip('one two three', 8), 'one two…');
assert(placePage(ITEMS[0]).includes(`href="../postcard.html?m=${ITEMS[0].key}#make"`), 'place page: postcard CTA missing');
for (const l of HANGUL.LESSONS) assert(placePage(ITEMS.find((it) => it.key === l.key)).includes(`href="../hangul.html#lesson-${l.n}"`), `${l.key}: no Hangul lesson link`);
assert(!placePage(ITEMS.find((it) => !LESSON[it.key])).includes('hangul.html#lesson-'), 'lesson link on a page with no lesson');
assert(/aria-controls="site-menu"[\s\S]*id="site-menu"/.test(topbar(EN, 'all', 'places/')) && topbar(EN, 'all', 'places/').includes('href="../hangul.html"'), 'top nav: menu button / Hangul link missing');
assert(/rel="canonical" href="[^"]+\/korea\.html"[\s\S]*<h1>/.test(rootPage()) && fs.readFileSync(path.join(ROOT, 'tree.html'), 'utf8').includes('content="noindex"'), 'root: must point at korea.html; tree.html must stay noindex');
assert(hubPage().includes('href="../hangul.html"') && hubPage().includes('href="../favicon.svg"'), 'hub: Hangul link / favicon missing');
// seasons: every month in exactly one season, picks are real items, titles fit, OG cards exist
assert.strictEqual(MONTHS.length, 12);
for (let m = 1; m <= 12; m++) assert.strictEqual(SEASONS.filter((s) => s.months.includes(m)).length, 1, `month ${m} must be in exactly one season`);
assert.strictEqual(seasonOfMonth(12).key, 'winter'); assert.strictEqual(seasonOfMonth(4).key, 'spring-blossom');
assert.strictEqual(monthSpan(seasonOfMonth(1)), 'Dec – Feb');
assert(fs.existsSync(path.join(ROOT, 'og/season-index.jpg')), 'og/season-index.jpg missing (screenshot og.html?season=index)');
for (const s of SEASONS) {
  assert(new RegExp(`\\b${s.fx}: \\[`).test(models), `${s.key}: no fx '${s.fx}' in heritage3d.js`);
  assert(ITEMS.some((x) => x.key === s.model), `${s.key}: unknown model ${s.model}`);
  assert(s.picks.length >= 5, `${s.key}: too few picks`);
  for (const [k] of s.picks) assert(ITEMS.some((x) => x.key === k), `${s.key}: unknown pick ${k}`);
  assert(fitTitle(s.title).length <= 70 && s.desc.length <= 160, `${s.key}: title / description too long`);
  for (const b of s.book) assert(BOOK[b], `${s.key}: unknown booking slot ${b}`);
  for (const l of ['en', 'ja', 'zh', 'zh-hant', 'th', 'ko']) assert(s.banner[l] && s.banner[l].length === 2, `${s.key}: banner.${l}`);
  assert(fs.existsSync(path.join(ROOT, `og/season-${s.key}.jpg`)), `og/season-${s.key}.jpg missing (screenshot og.html?season=${s.key})`);
  assert(seasonPage(s).includes('typical, varies by year'), `${s.key}: timing not labelled typical`);
  assert(/favicon\.svg[\s\S]*aria-controls="site-menu"[\s\S]*menu\.js/.test(seasonPage(s)), `${s.key}: favicon / Menu missing`);
}
// RC2 facts: booking window is not on the cited royal.khs.go.kr page; VisitKorea 94436 disagrees with seokguram.org on parking fees; museum picks name the 1 January closure
assert(!/six days/.test(CONTENT.changdeokgung.tips.join(' ')) && !doubted(CONTENT.changdeokgung, 'tips'), 'changdeokgung: unsupported booking window in checked tips');
assert(!ownSources(CONTENT.seokguram, 'admission').some((u) => u.includes('vcontsId=94436')) && ownSources(CONTENT.seokguram, 'closed').some((u) => u.includes('seokguram.org')), 'seokguram: VisitKorea cited where it disagrees with the official site');
for (const k of ['moonjar', 'crown']) assert(/1 January/.test(SEASONS.find((s) => s.key === 'winter').picks.find(([p]) => p === k)[2]), `winter ${k}: 1 January closure missing`);
assert(placePage(ITEMS.find((x) => x.key === 'bulguksa')).includes('class="lit"'), 'place page: best-season block not lit for a pick');
assert(regionPage(REGIONS[0]).includes('../seasons/winter.html'), 'region page: no season links');
// a season card with no pick for the page shows a neutral line, never another region's banner copy
assert(!regionPage(REGIONS.find((r) => r.key === 'jeonju')).includes('Snow on Hallasan'), 'region page: national season copy on a region card');
// Hallasan: seasonal copy and the place page say the same thing as the sourced data (summit trails need a reservation)
const winterHtml = seasonPage(SEASONS.find((s) => s.key === 'winter')), hallaHtml = placePage(ITEMS.find((x) => x.key === 'hallasan'));
assert(/Seongpanak[^.<]*Gwaneumsa[^.<]*require/.test(winterHtml) && /Seongpanak[^.<]*Gwaneumsa[^.<]*require/.test(hallaHtml) && !/may need (an advance )?reservation/.test(winterHtml + hallaHtml + JSON.stringify(ACCESS)), 'hallasan: reservation wording differs between pages');
assert(/favicon\.svg[\s\S]*aria-controls="site-menu"[\s\S]*menu\.js/.test(seasonsHub()), 'seasons hub: favicon / Menu missing');
// kiosk (kiosk.js, loaded above for the partners page): settings, playlist, languages, QR target, offline
const kc = (q) => ({ ...KIOSK.config(q, REGIONS.map((r) => r.key)) }); // spread: vm objects have another realm's prototype
assert.deepStrictEqual(kc(''), { region: null, lang: null, orientation: 'auto', interval: 12, brand: '' });
assert.deepStrictEqual(kc('?region=busan&lang=ja&orientation=portrait&interval=12&brand=HOTEL_NAME_TODO'), { region: 'busan', lang: 'ja', orientation: 'portrait', interval: 12, brand: '' }, 'kiosk: placeholder brand must stay off screen');
assert.deepStrictEqual(kc('?region=mars&lang=xx&orientation=up&interval=1&brand=' + 'x'.repeat(60)), { region: null, lang: null, orientation: 'auto', interval: 6, brand: 'x'.repeat(40) });
assert.strictEqual(kc('?interval=999').interval, 120); assert.strictEqual(kc('?interval=abc').interval, 12);
assert.deepStrictEqual(KIOSK.playlist(kc('?region=jeju'), ITEMS, kwin.I18N).map((it) => it.key).join(), itemsIn('jeju').map((it) => it.key).join());
assert(KIOSK_LOOP.length >= 8 && KIOSK_LOOP.every(Boolean), 'kiosk: default playlist has unknown keys');
assert(REGIONS.every((r) => KIOSK_LOOP.some((it) => it.region === r.key)), 'kiosk: default playlist must feature every region');
assert.strictEqual(KIOSK.playlist(kc('?region=suwon'), ITEMS, kwin.I18N).map((it) => it.key).join(), 'hwaseong,haenggung,paldalmun,banghwa', 'kiosk: ?region=suwon loops its 4 places');
for (const l of ['ja', 'zh']) assert(/^[^\s]+\u200b[^\s]+/.test(KIOSK.UI[l].scan), `kiosk: UI.${l}.scan needs zero-width break points (no mid-word wrap)`);
assert(/temple tradition/.test(ITEMS.find((x) => x.key === 'yonggungsa').era) && /寺伝/.test(kwin.I18N.items.yonggungsa.ja.era) && /传说/.test(kwin.I18N.items.yonggungsa.zh.era) && /전승/.test(kwin.I18N.koEra.yonggungsa), 'yonggungsa: 1376 is the temple tradition, not a fact');
for (const it of KIOSK_LOOP) for (const l of ['ja', 'zh', 'th']) assert.strictEqual(KIOSK.text(it, l, REGIONS, kwin.I18N).nameLang, l, `kiosk: ${it.key} has no ${l} name`);
const kGb = ITEMS.find((x) => x.key === 'gyeongbokgung'), kPen = ITEMS.find((x) => x.key === 'pensive');
assert.strictEqual(KIOSK.text(kGb, 'ja', REGIONS, kwin.I18N).name, '景福宮');
assert.deepStrictEqual([KIOSK.text(kPen, 'th', REGIONS, kwin.I18N).name, KIOSK.text(kPen, 'th', REGIONS, kwin.I18N).nameLang], [kPen.nameEn, 'en'], 'kiosk: fallback must be English and say so');
for (const l of KIOSK.LANGS) assert(['scan', 'hint', 'prev', 'next', 'close'].every((k) => KIOSK.UI[l][k]), `kiosk: UI.${l} incomplete`);
assert.strictEqual(KIOSK.guideUrl(SITE + '/', 'jongmyo'), `${SITE}/places/jongmyo.html?utm_source=kiosk&utm_medium=qr`);
const kHtml = fs.readFileSync(path.join(ROOT, 'kiosk.html'), 'utf8'), kJs = fs.readFileSync(path.join(ROOT, 'kiosk.js'), 'utf8');
assert(!/(src|href)="(https?:)?\/\//.test(kHtml) && !/fetch\(|XMLHttpRequest|import\(/.test(kJs), 'kiosk: must not load anything from the network');
assert(['site-config.js', 'data/heritage.js', 'data/i18n.js', 'vendor/qrcode.js', 'heritage3d.js', 'kiosk.js'].every((f) => kHtml.includes(`src="${f}"`)), 'kiosk.html: script missing');
// Heritage3D.pace (adaptive quality): full quality on a fast device, one step down per slow 1 s window, rest after a slow frame,
// Save-Data starts lower, hidden tabs draw nothing
const paceWith = ({ saveData = false, dpr = 3, hidden = false } = {}) => {
  const w = { devicePixelRatio: dpr, matchMedia: () => ({ matches: false }), resized: 0 };
  w.dispatchEvent = () => { w.resized++; };
  vm.runInNewContext(models, { window: w, document: { hidden, addEventListener() {} }, navigator: { connection: { saveData } }, Event: class {}, Math, Float32Array, Uint32Array, Uint8Array, Array, Object, Infinity });
  return [w.Heritage3D.pace, w];
};
// a page that draws on every frame it may, each drawing frame taking `cost` ms (rAF at 60 Hz otherwise); returns frames drawn
const runPace = (p, cost, from, to) => { let drawn = 0; for (let t = from; t < to;) { if (p.tick(t)) { p.drew(); drawn++; t += Math.max(cost, 16.7); } else t += 16.7; } return drawn; };
{
  const [fast] = paceWith();
  assert.strictEqual(runPace(fast, 16.7, 0, 5000), 300, 'pace: a 60 Hz device draws every frame it asks for');
  assert.deepStrictEqual([fast.level, fast.dpr(), fast.fps, fast.cell], [0, 2, 30, 1], 'pace: a 60 Hz device stays at full quality (DPR 2, 30 fps)');
  const [slow, sw] = paceWith();
  runPace(slow, 120, 0, 2600);
  assert.deepStrictEqual([slow.level, slow.dpr(), slow.fps, sw.resized], [1, 1.5, 20, 1], 'pace: one slow window = one step down + a resize');
  const drawn = runPace(slow, 120, 2600, 22600);
  assert.deepStrictEqual([slow.level, slow.dpr(), slow.fps, slow.cell], [2, 1, 12, 1.2], 'pace: never below the last level');
  assert(drawn * 120 < 20000 * 0.55, `pace: slow frames must leave the main thread free about half the time (drew ${drawn})`);
  assert.strictEqual(paceWith({ saveData: true })[0].level, 1, 'pace: Save-Data starts one step down');
  assert.strictEqual(paceWith({ dpr: 1 })[0].dpr(), 1, 'pace: never above the device DPR');
  assert.strictEqual(paceWith({ hidden: true })[0].tick(100), false, 'pace: hidden tab draws nothing');
}
assert(partnersPage().includes('href="../kiosk.html"') && /Pricing on request<span data-sponsor-only hidden>/.test(partnersPage()) && footer(EN).includes('../partners/kiosk.html'), 'partners/kiosk.html: demo link / hidden price / footer link');
assert(['class="plan', 'The guide', 'Best season to visit'].every((t) => placePage(ITEMS.find((x) => x.key === 'gyeongbokgung')).includes(t)), 'place page: facts / guide / best-season block missing');

// food: 5-8 known dishes per region, each with its own model, real heritage links, honest sourcing, order card
const isHangul = (s) => /^[가-힣 ]+$/.test(s);
for (const r of REGIONS.filter((x) => !FOOD_REGIONS[x.key])) {
  assert(!dishesIn(r.key).length && !regionPage(r).includes('../food/' + r.key) && !foodHub().includes(`href="${r.key}.html`), `${r.key}: no food data, so no food page or link`);
}
assert(Object.keys(FOOD_REGIONS).every((k) => REGIONS.some((r) => r.key === k)), 'FOOD_REGIONS: unknown region');
for (const r of FOOD_RS) {
  const n = dishesIn(r.key).length;
  assert(n >= 5 && n <= 8 && FOOD_REGIONS[r.key], `${r.key}: needs 5-8 dishes and a food intro (has ${n})`);
  assert(fs.existsSync(path.join(ROOT, `og/food-${r.key}.jpg`)), `og/food-${r.key}.jpg missing (screenshot og.html?food=${r.key})`);
  assert(regionPage(r).includes(`href="../food/${r.key}.html"`), `${r.key}: region page does not link its food guide`);
}
assert(fs.existsSync(path.join(ROOT, 'og/food-index.jpg')), 'og/food-index.jpg missing (screenshot og.html?food=index)');
assert(/^\d{4}-\d\d-\d\d$/.test(FOOD_CHECKED), 'FOOD_CHECKED date');
for (const d of FOOD) {
  assert(!keys.has(d.key), `food ${d.key}: key already used`); keys.add(d.key);
  assert(regionOf(d), `food ${d.key}: unknown region`);
  assert(new RegExp(`\\b${d.key}\\(\\)\\s*\\{`).test(models), `food ${d.key}: no model in heritage3d.js`);
  assert(isHangul(d.nameKo) && isHangul(d.order || d.nameKo) && d.roman && d.gloss && d.en.split(/\s+/).length >= 30, `food ${d.key}: Korean name / romanization / gloss / description`);
  assert(!d.order === !d.orderEn, `food ${d.key}: order and orderEn go together`);
  assert(d.diet.every((t) => DIET[t]) && VEG[d.veg], `food ${d.key}: unknown diet flag`);
  assert(d.sources.every((u) => /^https:\/\/[^\s/]+\.[^\s]+$/.test(u)), `food ${d.key}: bad source URL`);
  assert(!d.where.ok || d.sources.length, `food ${d.key}: where-to-try marked checked without a source`);
  assert(!d.where.nearOk || (d.where.ok && d.where.near.length), `food ${d.key}: nearOk needs a checked where and near items`);
  for (const k of d.where.near) {
    const it = ITEMS.find((x) => x.key === k);
    assert(it && it.region === d.region, `food ${d.key}: near item ${k} missing or in another region`);
    assert(placePage(it).includes(`href="../food/${d.region}.html#${d.key}"`), `food ${d.key}: no "Eat nearby" link on ${k}`);
  }
  const html = dishBlock(d, 0), say = `${d.order || d.nameKo} 주세요`;
  assert(html.includes(`data-copy="${say}"`) && html.includes(`>${say}</p>`), `food ${d.key}: order card`);
  assert(/Where to try it <span class="verify">to verify<\/span>/.test(html) === !d.where.ok, `food ${d.key}: to-verify tag does not match where.ok`);
  assert(html.includes('data-season="steam"') === !!d.hot, `food ${d.key}: steam`);
}
assert(new RegExp(`\\bsteam: \\[`).test(models), 'no steam fx in heritage3d.js');
assert(!placePage(ITEMS.find((x) => x.key === 'hallasan')).includes('Eat nearby') && placePage(ITEMS.find((x) => x.key === 'jagalchi')).includes('Eat nearby'), 'Eat nearby: only on pages with dishes near');
{
  const html = foodPage(REGIONS.find((r) => r.key === 'busan'));
  const types = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])['@type']);
  assert.deepStrictEqual(types, ['BreadcrumbList', 'Article', 'ItemList'], 'food page: JSON-LD');
  assert(/og:image" content="[^"]+\/og\/food-busan\.jpg"/.test(html) && html.includes('data-slot="food:busan:cooking"') && html.includes('href="../places/jagalchi.html"'), 'food page: OG card / cooking-class slot / heritage link');
  assert(fitTitle(`What to Eat in Gyeongju: 5 Local Dishes & Where to Try Them`).length <= 70 && foodHub().includes('href="seoul.html#samgyetang"'), 'food hub / title');
  assert(topbar(EN, 'all', 'places/').includes('href="../food/"') && footer(EN).includes('href="../food/"'), 'nav: Food link');
}

// Locales: every locale has every ui key with the same {placeholders}, text for every region / place / taxi stop,
// a translation of every checked fact (and only those) that keeps all its numbers, and every season timing
const holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
const nums = (s) => s.match(/\d+(?:[,.:]\d+)*/g) || [];
const whens = [...new Set([...SEASONS.map(monthSpan), ...SEASONS.flatMap((s) => s.picks.map((p) => p[1]))])];
for (const L of LOCALES) {
  assert(L.code && L.hreflang && L.ogLocale && L.label && L.koreaLang, `${L.code}: locale meta missing`);
  assert.deepStrictEqual(Object.keys(L.ui).sort(), Object.keys(EN.ui).sort(), `${L.code}: ui keys differ from en.json`);
  for (const k in EN.ui) assert.strictEqual(holes(L.ui[k]), holes(EN.ui[k]), `${L.code}.ui.${k}: placeholders differ from en.json`);
  for (const s of SEASONS) assert(s.banner[L.code] && s.banner[L.code].length === 2, `${s.key}: banner.${L.code} (data/seasons.js)`);
  if (L === EN) continue;
  assert(/machine-assisted, needs native review/.test(L._comment), `${L.code}: review flag missing in _comment`);
  assert.deepStrictEqual(Object.keys(L.regions).sort(), Array.from(REGIONS, (r) => r.key).sort(), `${L.code}: regions differ`);
  for (const r of REGIONS) assert(L.regions[r.key].name && L.regions[r.key].intro, `${L.code}.regions.${r.key}: name / intro missing`);
  assert.deepStrictEqual(Object.keys(L.places).sort(), Array.from(ITEMS, (it) => it.key).sort(), `${L.code}: places differ`);
  for (const it of ITEMS) {
    const p = L.places[it.key], need = ['name', 'intro', 'era', 'place', ...(ACCESS[it.key] ? ['access'] : []), ...(it.note ? ['note'] : []), ...(SHORT[it.key] ? ['short'] : [])];
    assert.deepStrictEqual(Object.keys(p).sort(), need.sort(), `${L.code}.places.${it.key}: keys`);
    for (const k of need) assert(p[k].trim(), `${L.code}.places.${it.key}.${k} empty`);
    // facts: exactly the checked fields (tips stay English), re-translated whenever the English is re-checked
    const c = CONTENT[it.key], f = L.facts[it.key] || {}, want = FIELDS.filter((k) => k !== 'tips' && c[k] != null && !doubted(c, k));
    assert.strictEqual(f._checked, c.checked, `${L.code}.facts.${it.key}: translated from the ${f._checked} facts, English is ${c.checked}: update the translation`);
    assert.deepStrictEqual(Object.keys(f).filter((k) => k !== '_checked').sort(), want.sort(), `${L.code}.facts.${it.key}: must translate exactly the checked fields`);
    for (const k of want) for (const n of nums(c[k])) assert(nums(f[k]).includes(n), `${L.code}.facts.${it.key}.${k}: number ${n} missing from "${f[k]}"`);
  }
  assert.deepStrictEqual(Object.keys(L.taxi).sort(), [...new Set(Object.values(TAXI).map((x) => x[1]))].sort(), `${L.code}: taxi names differ`);
  for (const w of whens) assert(L.when[w], `${L.code}.when: no translation for "${w}"`);
}
assert.deepStrictEqual(nums('09:00-17:00 3,000 won, exit 5'), ['09:00', '17:00', '3,000', '5']);
assert.strictEqual(width('景福宮 Seoul'), 12); assert.strictEqual(width('พระราชวัง'), 8);
assert.strictEqual(clip('あいうえおかきくけこ、さしすせそ', 24), 'あいうえおかきくけこ…'); assert.strictEqual(clip('あいうえおかきくけこ', 9), 'あいうえ…');

// tripPicks (data/seasons.js): n distinct places of that region for every region x month, this season's picks
// first in pick order, no 'season' reason without a month; "Start here" on region pages
for (const r of REGIONS) for (const m of [null, ...Array.from({ length: 12 }, (_, i) => i + 1)]) {
  const ps = tripPicks(ITEMS, SEASONS, r.key, m), s = m && seasonOfMonth(m);
  const want = s ? Array.from(s.picks, (p) => p[0]).filter((k) => ITEMS.find((x) => x.key === k).region === r.key) : [];
  assert(ps.length === Math.min(4, itemsIn(r.key).length) && new Set(ps.map((p) => p.it.key)).size === ps.length && ps.every((p) => p.it.region === r.key), `tripPicks ${r.key}/${m}: count / region`);
  assert.deepStrictEqual(ps.filter((p) => p.why === 'season').map((p) => p.it.key), want.slice(0, 4), `tripPicks ${r.key}/${m}: season picks first`);
  assert(ps.every((p) => p.why !== 'unesco' || p.it.unesco), `tripPicks ${r.key}/${m}: unesco reason`);
}
assert.deepStrictEqual(tripPicks(ITEMS, SEASONS, 'jeju', 7).map((p) => [p.it.key, p.why])[0], ['seongsan', 'season']);
assert.deepStrictEqual(tripPicks(ITEMS, SEASONS, 'seoul', null, 3).map((p) => p.it.key), ['gyeongbokgung', 'changdeokgung', 'pensive']);
{
  const html = regionPage(REGIONS.find((r) => r.key === 'gyeongju'));
  assert.strictEqual((html.match(/data-track="start_here_click"/g) || []).length, 3, 'region page: Start here top 3');
  assert(html.indexOf('class="nearby starthere"') < html.indexOf('id="list"') && /<section class="nearby recent" id="recent" aria-labelledby="recent-h" hidden>/.test(html), 'region page: Start here above the list, recent row hidden');
  // phones: the odd-last-card rule made the 3rd Start here card full width and laid out differently; all 3 share it
  assert(/\.starthere \.grid > \.card a \{ display: grid;/.test(fs.readFileSync(path.join(ROOT, 'site.css'), 'utf8')), 'site.css: Start here cards one layout on phones');
}

// The whole site in one indexing mode: generated pages + sitemap.xml
const STATIC_LOCS = ['korea.html', 'heritage.html', 'postcard.html', 'hangul.html', 'gallery.html'];
const RELS = ['places/', ...REGIONS.map((r) => `regions/${r.key}.html`), ...ITEMS.map((it) => `places/${it.key}.html`)];
const SEASON_RELS = ['seasons/', ...SEASONS.map((s) => `seasons/${s.key}.html`)];
// English-only pages after the seasons: food guides (regions with food data) and the kiosk sales page
const EN_ONLY_RELS = ['food/', ...FOOD_RS.map((r) => `food/${r.key}.html`)];
function build(indexable) {
  INDEXABLE = indexable;
  const out = []; // [locale, rel, html]
  for (const L of LOCALES) {
    for (const it of ITEMS) out.push([L, `places/${it.key}.html`, placePage(it, L)]);
    for (const r of REGIONS) out.push([L, `regions/${r.key}.html`, regionPage(r, L)]);
    out.push([L, 'places/', hubPage(L)]);
  }
  for (const s of SEASONS) out.push([EN, `seasons/${s.key}.html`, seasonPage(s)]);
  out.push([EN, 'seasons/', seasonsHub()]);
  for (const r of FOOD_RS) out.push([EN, `food/${r.key}.html`, foodPage(r)]);
  out.push([EN, 'food/', foodHub()]);
  out.push([EN, 'partners/kiosk.html', partnersPage()]);
  out.push([EN, 'press.html', atRoot(pressPage())]);
  const xlinks = (rel) => [...LOCALES.map((l) => [l.hreflang, abs(l, rel)]), ['x-default', abs(EN, rel)]].map(([h, u]) => `\n    <xhtml:link rel="alternate" hreflang="${h}" href="${u}"/>`).join('');
  const url = (loc, alts = '') => `  <url><loc>${loc}</loc><lastmod>${today}</lastmod>${alts}${alts ? '\n  ' : ''}</url>`;
  const urls = [
    ...[...STATIC_LOCS, 'places/', ...SEASON_RELS, ...EN_ONLY_RELS].map((l) => url(`${SITE}/${l}`, indexable && l === 'places/' ? xlinks(l) : '')),
    ...RELS.filter((l) => l !== 'places/').map((l) => url(`${SITE}/${l}`, indexable ? xlinks(l) : '')),
    url(`${SITE}/partners/kiosk.html`),
    url(`${SITE}/press.html`),
    ...(indexable ? RELS.flatMap((l) => LOCALES.slice(1).map((L) => url(abs(L, l), xlinks(l)))) : []),
  ];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${indexable ? ' xmlns:xhtml="http://www.w3.org/1999/xhtml"' : ''}>
${urls.join('\n')}
</urlset>
`;
  return { out, sitemap, count: urls.length };
}

// Both modes: titles fit, lang / canonical right, every hreflang target exists and links back, switcher complete;
// not indexable: other locales are noindex, out of the sitemap and nobody's hreflang target
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const alts = (html) => Object.fromEntries([...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)].map((m) => [m[1], m[2]]));
const LOCALE_URL = new RegExp(`${SITE.replace(/[.]/g, '\\.')}/(${LOCALES.slice(1).map((l) => l.code).join('|')})/`);
for (const indexable of [true, false]) {
  const { out, sitemap } = build(indexable), mode = `[LOCALES_INDEXABLE=${indexable}]`;
  const pages = new Map(out.map(([L, rel, html]) => [abs(L, rel), html]));
  const sitemapLocs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  for (const [L, rel, html] of out) {
    const url = abs(L, rel), a = alts(html), shared = RELS.includes(rel);
    const title = unesc(html.match(/<title>([^<]*)<\/title>/)[1]), desc = unesc(html.match(/<meta name="description" content="([^"]*)">/)[1]);
    // food / partners pages keep their RC4 titles (the food hub's is 73 wide; fitTitle drops the brand at best)
    assert(width(title) <= 70 || EN_ONLY_RELS.includes(rel) || rel.startsWith('partners/'), `${url}: title too wide (${width(title)}): ${title}`);
    assert(width(desc) <= 160, `${url}: description too wide (${width(desc)}): ${desc}`);
    assert(html.includes(`<html lang="${L.hreflang}">`) && html.includes(`<link rel="canonical" href="${url}">`), `${url}: lang / canonical`);
    assert(!/\{\w+\}/.test(html.replace(/<script[\s\S]*?<\/script>| data-t="[^"]*"/g, '')), `${url}: unfilled placeholder`);
    for (const u of Object.values(a)) {
      assert(pages.has(u), `${mode} ${url}: hreflang to missing page ${u}`);
      if (u !== url) assert.strictEqual(alts(pages.get(u))[L.hreflang], url, `${mode} ${u} does not link back to ${url}`);
    }
    if (shared) for (const l of LOCALES) assert(html.includes(`href="${root(L)}${l.dir}${rel}" hreflang="${l.hreflang}"`), `${url}: language switcher misses ${l.code}`);
    else assert(!html.includes('class="langs"'), `${url}: English-only page must not offer a language switcher`);
    const noindex = html.includes('<meta name="robots" content="noindex">');
    if (indexable) {
      assert(!noindex && sitemapLocs.includes(url), `${mode} ${url}: must be indexable and in sitemap.xml`);
      assert.deepStrictEqual(Object.keys(a).sort(), shared ? [...LOCALES.map((l) => l.hreflang), 'x-default'].sort() : ['en', 'x-default'], `${mode} ${url}: hreflang set`);
      if (shared) assert(sitemap.includes(`<loc>${url}</loc><lastmod>${today}</lastmod>${[...LOCALES.map((l) => `\n    <xhtml:link rel="alternate" hreflang="${l.hreflang}" href="${abs(l, rel)}"/>`)].join('')}`), `${mode} ${url}: sitemap alternates`);
    } else if (L === EN) {
      assert(!noindex && sitemapLocs.includes(url), `${mode} ${url}: English page must be indexable and in sitemap.xml`);
      assert.deepStrictEqual(Object.keys(a).sort(), ['en', 'x-default'], `${mode} ${url}: English pages must not hreflang other locales yet`);
    } else {
      assert(noindex && !sitemapLocs.includes(url) && !Object.keys(a).length, `${mode} ${url}: must be noindex, out of sitemap.xml, no hreflang`);
    }
  }
  if (!indexable) assert(!LOCALE_URL.test(sitemap) && !sitemap.includes('xhtml:link'), `${mode} sitemap.xml lists a locale page`);
  assert.strictEqual(sitemapLocs.length, new Set(sitemapLocs).size, `${mode} sitemap.xml has duplicates`);
}

// translated pages carry the RC content: checked facts translated with the same source stamps, to-verify tags,
// best season, Hangul lesson link, and a link to the English guide instead of a translation of it
const gb = ITEMS.find((x) => x.key === 'gyeongbokgung'), stamps = (html) => [...html.matchAll(/<small class="checked">[\s\S]*?<\/small>/g)].map((m) => [...m[0].matchAll(/href="([^"]+)"/g)].map((x) => x[1]));
for (const L of LOCALES.slice(1)) {
  for (const it of ITEMS) assert.deepStrictEqual(stamps(placePage(it, L)), stamps(placePage(it)), `${L.code}/${it.key}: Checked stamps must link the same sources as English`);
  const html = placePage(gb, L);
  assert(html.includes(`<dd>${esc(L.facts.gyeongbokgung.hours)}<small class="checked">`) && html.includes('class="bseason"') && html.includes('hangul.html#lesson-'), `${L.code}: facts / best season / Hangul link missing`);
  assert(html.includes(`href="../../places/gyeongbokgung.html#guide-h" hreflang="en"`) && !html.includes(esc(CONTENT.gyeongbokgung.copy_en.split(/\n\n/)[0])), `${L.code}: English guide must be linked, not inlined`);
  assert(placePage(ITEMS.find((x) => x.key === 'taejongdae'), L).includes(`<span class="verify">${esc(t(L, 'verify'))}</span></dt><dd lang="en">`), `${L.code}: unchecked fact must stay English with a to-verify tag`);
  // RC3/RC4 content: food stays English (one hreflang="en" link from places with dishes nearby, none from region pages),
  // regions with no pick in a season get the neutral line, 1376 is the temple's tradition, korea.html / kiosk text matches
  const jag = placePage(ITEMS.find((x) => x.key === 'jagalchi'), L), busan = regionPage(REGIONS.find((r) => r.key === 'busan'), L);
  assert(/href="\.\.\/\.\.\/food\/busan\.html#\w+" hreflang="en"/.test(jag) && !placePage(ITEMS.find((x) => x.key === 'hahoe'), L).includes('food/andong'), `${L.code}: "Eat nearby (English)" link`);
  assert(!busan.includes('food/busan.html') && !busan.includes('class="nearby eat"'), `${L.code}: region pages must not show the English food block`);
  const jeonju = regionPage(REGIONS.find((r) => r.key === 'jeonju'), L), winter = SEASONS.find((s) => s.key === 'winter');
  assert(jeonju.includes(esc(t(L, 'season_none', { season: t(L, 'season_winter'), name: L.regions.jeonju.name }))) && !jeonju.includes(esc(winter.banner[L.code][1])), `${L.code}: jeonju season cards must be neutral`);
  assert.strictEqual(L.places.yonggungsa.era, i18n.I18N.items.yonggungsa[L.code].era, `${L.code}: yonggungsa era differs between data/locales and data/i18n.js`);
  if (L.code === 'ja') continue; // korea.html's ja story lines are shorter, older copy; zh-hant / th were written to match the guide pages
  for (const k of Object.values(i18n.I18N.featured).flat()) {
    const a = i18n.I18N.items[k][L.code], b = L.places[k];
    assert(a && a.name === b.name && a.era === b.era && a.line === b.intro, `data/i18n.js items.${k}.${L.code} must match data/locales/${L.code}.json`);
  }
  for (const r of REGIONS) assert(i18n.I18N.regions[r.key][L.code].name === L.regions[r.key].name && i18n.I18N.regions[r.key][L.code].line === L.regions[r.key].intro, `data/i18n.js regions.${r.key}.${L.code} must match data/locales/${L.code}.json`);
}
assert(!build(false).out.some(([L, rel]) => L !== EN && !RELS.includes(rel)), 'only place / region / hub pages are translated (food, seasons, partners stay English)');
assert(/傳說/.test(i18n.I18N.items.yonggungsa['zh-hant'].era) && /ตำนาน/.test(i18n.I18N.items.yonggungsa.th.era) && /寺伝/.test(LOCALES[1].places.yonggungsa.era), 'yonggungsa: tradition wording in zh-hant / th / ja guide pages');
for (const [l, u] of Object.entries(i18n.I18N.ui)) {
  assert(u.hero_eyebrow.includes(String(REGIONS.length)) && u.hero_eyebrow.includes(String(ITEMS.length)) && u.title.includes(String(ITEMS.length)) && u.hero_cta.includes(String(REGIONS.length)), `data/i18n.js ui.${l}: region / sight count out of date`);
  assert.deepStrictEqual(Object.keys(u).sort(), Object.keys(i18n.I18N.ui.en).sort(), `data/i18n.js ui.${l}: keys differ from ui.en`);
  for (const k in u) assert.strictEqual(holes(u[k]), holes(i18n.I18N.ui.en[k]), `data/i18n.js ui.${l}.${k}: placeholders differ from en`);
}

const { out, sitemap, count } = build(LOCALES_INDEXABLE);
const fileOf = (L, rel) => L.dir + (rel.endsWith('/') ? `${rel}index.html` : rel);
for (const [L, rel, html] of out) {
  const f = path.join(ROOT, fileOf(L, rel));
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, html);
}
fs.writeFileSync(path.join(ROOT, 'index.html'), rootPage());
fs.writeFileSync(path.join(ROOT, 'mylist.html'), myListPage());
// save loop: every place hero and place card has a save toggle, dish cards none; mylist.html lists every place under
// its region with booking cards and the food guide where one exists; its share-hash parser keeps known keys only
{
  const gb = ITEMS.find((x) => x.key === 'gyeongbokgung'), ml = myListPage();
  for (const L of LOCALES) assert(placePage(gb, L).includes('class="btn save" data-save="gyeongbokgung"') && placePage(gb, L).includes(`href="${root(L)}mylist.html"`), `${L.code}: place hero save button / My list link`);
  assert.strictEqual((regionPage(REGIONS[0]).match(/class="save-mini"/g) || []).length, itemsIn(REGIONS[0].key).length + 3, 'region page: one save button per place card and per Start here card');
  assert(!foodPage(FOOD_RS[0]).includes('class="save-mini"'), 'dish cards must not get a save button');
  assert(ITEMS.every((it) => ml.includes(`data-item="${it.key}"`)) && REGIONS.every((r) => ml.includes(`data-region="${r.key}"`) && ml.includes(`data-slot="mylist:${r.key}:`)), 'mylist.html: every place / region / booking card');
  assert(FOOD_RS.every((r) => ml.includes(`href="food/${r.key}.html"`)) && ml.includes('<meta name="robots" content="noindex">') && !sitemap.includes('mylist.html'), 'mylist.html: food links, noindex, out of the sitemap');
  assert(!/(href|src)="\.\.\//.test(ml) && !/id="book-h"/.test(ml), 'mylist.html: root-relative paths, unique ids');
  assert.strictEqual(ml.includes('data-send-qr'), SITE_LIVE, 'mylist.html: QR button only once SITE_URL is a real domain');
  assert(!/sent anywhere|nothing is uploaded/.test(ml), 'mylist.html: save events go to dataLayer, do not claim nothing is sent');
  // phones: the home card heart must sit off the 76px thumbnail; nothing fixed / sticky may cover the place hero's save button
  const kcss = fs.readFileSync(path.join(ROOT, 'korea.css'), 'utf8'), scss = fs.readFileSync(path.join(ROOT, 'site.css'), 'utf8');
  assert(/max-width: 899px\) \{[^@]*\.has-save \.save-mini \{[^}]*left: auto; right: 6px/.test(kcss), 'korea.css: home card heart must sit off the thumbnail on phones');
  // the phone action bar (.dock) is the one exception: visit.js shows it only once the hero has scrolled away, and it carries ♡ Save itself
  assert(!/position:\s*(fixed|sticky)/.test(scss.replace(/\n  \.dock \{[^}]*\}/, '')), 'site.css: a fixed / sticky bar would cover the place hero save button on phones; check it first');
  assert(!ml.includes('this sight') && !regionPage(REGIONS[0]).includes('this sight'), 'list / region booking cards must not say "this sight"');
  const { parseList } = require('../mylist.js'), known = new Set(['bulguksa', 'hallasan', 'gamcheon']);
  assert.deepStrictEqual(parseList('#list=bulguksa,nope,hallasan,bulguksa', known), ['bulguksa', 'hallasan']);
  assert.deepStrictEqual(parseList('#list=%3Cscript%3E,gamcheon', known), ['gamcheon']);
  assert.deepStrictEqual(parseList('#guide-h', known), []);
  assert.deepStrictEqual(parseList('', known), []);
}
const locs = [...STATIC_LOCS, 'places/', ...SEASON_RELS, ...EN_ONLY_RELS, ...RELS, 'partners/kiosk.html', 'press.html'];
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), sitemap);
fs.writeFileSync(path.join(ROOT, 'robots.txt'), `User-agent: *
Allow: /
Disallow: /pitch/
Disallow: /og.html

Sitemap: ${SITE}/sitemap.xml
`);
// stamp the domain into the hand-written pages
const STAMP = /(<(?:link rel="(?:canonical|alternate)"|meta property="og:(?:url|image)"|meta name="twitter:image")[^>]*?(?:href|content)=")https?:\/\/[^/"]+/g;
// korea.html: what korea.js writes into the hero on load (language buttons, the season pill, the first model's guide link)
// is already in the HTML in English, so filling it in does not move the hero (layout shift / CLS). The pill is for the
// build month; korea.js re-picks it by today's date and the visitor's language.
const KOREA_JS = fs.readFileSync(path.join(ROOT, 'korea.js'), 'utf8');
const heroFirst = ITEMS.find((x) => x.key === KOREA_JS.match(/const HERO_KEYS = \['(\w+)'/)[1]);
const koreaHero = (html) => {
  const s = seasonOfMonth(new Date().getMonth() + 1), [name, line] = s.banner.en;
  const out = html
    .replace(/(<div class="lang" role="group" aria-label="Language">)[\s\S]*?(<\/div>)/, (m, a, b) => a + i18n.I18N.langs.map(([c, label]) => `<button type="button" data-lang="${c}" lang="${c === 'zh' ? 'zh-Hans' : c}"${c === 'en' ? ' aria-pressed="true"' : ''}>${label}</button>`).join('') + b)
    .replace(/<a class="season-now"[^>]*>[\s\S]*?<\/a>/, () => `<a class="season-now" id="season-now" href="seasons/${s.key}.html" data-track="season_banner_click" style="--sc: ${s.color};"><i aria-hidden="true">${esc(s.icon)}</i> <b>${esc(name)}</b> <span>${esc(line)}</span> <u>${esc(i18n.I18N.ui.en.season_cta)} →</u></a>`)
    .replace(/<a class="live" id="live-name"[^>]*>[\s\S]*?<\/a>/, () => `<a class="live" id="live-name" href="places/${heroFirst.key}.html" data-guide="places/${heroFirst.key}.html" data-track="place_guide_click">${esc(heroFirst.nameEn)} <span lang="ko">${heroFirst.nameKo}</span> <span aria-hidden="true">→</span></a>`);
  assert(/data-lang="ko"/.test(out) && /class="season-now"[^>]*--sc/.test(out) && out.includes(`id="live-name" href="places/${heroFirst.key}.html"`), 'korea.html: hero placeholders for CLS not stamped');
  return out;
};
for (const f of STATIC) {
  let html = fs.readFileSync(path.join(ROOT, f), 'utf8').replace(STAMP, `$1${SITE}`);
  if (f === 'korea.html') html = stampHome(koreaHero(html));
  if (NOINDEX.includes(f)) assert(html.includes('<meta name="robots" content="noindex">') && html.includes(`<meta property="og:url" content="${SITE}/${f}">`) && !locs.includes(f), `${f}: internal page must be noindex with og:url and stay out of the sitemap`);
  else assert(html.includes(`<link rel="canonical" href="${SITE}/${f}">`), `${f}: no canonical link to stamp`);
  assert(html.includes('<link rel="icon" href="favicon.svg"'), `${f}: no favicon`);
  fs.writeFileSync(path.join(ROOT, f), html);
}
// visitors never see placeholder tokens: only attributes, comments and hidden (?sponsor=1) elements may carry *_TODO
const visibleText = (html) => html.replace(/<!--[\s\S]*?-->|<script[\s\S]*?<\/script>/g, '').replace(/<(\w+)[^>]*\shidden[\s>][\s\S]*?<\/\1>/g, '').replace(/<[^>]*>/g, '');
assert(!/_TODO/.test(visibleText('<p>a<span data-sponsor-only hidden> <code>X_TODO</code></span>.<!-- Y_TODO --></p><a data-partner-id="Z_TODO">')) && /_TODO/.test(visibleText('<p>X_TODO</p>')), 'visibleText self-check');
for (const f of [...out.map(([L, rel]) => fileOf(L, rel)), 'index.html', ...STATIC.filter((x) => !NOINDEX.includes(x)), 'kiosk.html']) {
  const leak = visibleText(fs.readFileSync(path.join(ROOT, f), 'utf8')).match(/\w*_TODO\w*/);
  assert(!leak, `${f}: placeholder token visible to visitors: ${leak && leak[0]}`);
}
// the home: short sections in this order, every card / link / image points at a real file, counts from the data,
// none of the old long-scroll pieces, hreflang en + x-default only, WebSite + Organization JSON-LD, same nav as the guide pages
{
  const html = fs.readFileSync(path.join(ROOT, 'korea.html'), 'utf8');
  const main = html.slice(html.indexOf('<main'), html.indexOf('</footer>'));
  assert.deepStrictEqual([...main.matchAll(/<section id="(\w+)"/g)].map((m) => m[1]), ['finder', 'regions', 'seasons', 'places', 'food', 'tools'], 'korea.html: home sections / order');
  assert(html.includes('<a class="skip" href="#main"') && html.includes('<main id="main"'), 'korea.html: skip link to #main');
  assert(!/id="(story|collection|steps|grid|live-count)"|href="#(story|collection)"|data-sponsor|class="share"|Live render/.test(html), 'korea.html: a removed long-scroll piece is back');
  assert.strictEqual(/<form class="newsletter"/.test(html), !!cfg.NEWSLETTER_ENDPOINT, 'korea.html: newsletter form only once NEWSLETTER_ENDPOINT is set');
  const hrefs = [...html.matchAll(/<a [^>]*href="([^"#:]+)[^"]*"/g)].map((m) => m[1]).filter((h) => !/^(https?|mailto):/.test(h));
  for (const h of hrefs) assert(fs.existsSync(path.join(ROOT, h.endsWith('/') ? `${h}index.html` : h)), `korea.html: link to missing ${h}`);
  for (const [, g] of html.matchAll(/data-guide="([^"]+)"/g)) for (const l of i18n.I18N.guideLangs) assert(fs.existsSync(path.join(ROOT, l, g.endsWith('/') ? `${g}index.html` : g)), `korea.html: no ${l}/${g} for data-guide`);
  const imgs = [...html.matchAll(/<img [^>]*>/g)].map((m) => m[0]);
  assert.strictEqual(imgs.length, 4 + REGIONS.length + 1 + SEASONS.length + HOME_PICKS.length + FOOD_RS.length, 'korea.html: card image count');
  // every card ends in an action label; the trip finder: plain GET form (no JS), all regions x 12 months, Seoul +
  // build-month picks stamped, a full-guide link, region links for no JS, recently-viewed row hidden until korea.js fills it
  for (const [c] of html.matchAll(/<a class="card[\s\S]*?<\/a>/g)) assert(c.includes('class="go"'), `korea.html: card without an action label: ${c.slice(0, 80)}`);
  const fin = html.slice(html.indexOf('<section id="finder"'), html.indexOf('<section id="regions"'));
  assert(fin.includes('<form class="finder-form" action="places/" method="get">') && fin.includes('<noscript>') && fin.includes('<div class="recent" id="recent" hidden>'), 'korea.html: finder form / noscript / recent row');
  assert.deepStrictEqual([...fin.matchAll(/<option value="([^"]+)"/g)].map((m) => m[1]), [...REGIONS.map((r) => r.key), ...Array.from({ length: 12 }, (_, i) => String(i + 1))], 'korea.html: finder options');
  assert.deepStrictEqual([...fin.matchAll(/data-track="trip_pick_click" data-key="(\w+)" data-rank="(\d)"/g)].map((m) => m[1] + m[2]), tripPicks(ITEMS, SEASONS, FINDER_DEFAULT, new Date().getMonth() + 1).map((p, i) => p.it.key + (i + 1)), 'korea.html: finder picks');
  assert(fin.includes(`href="regions/${FINDER_DEFAULT}.html" data-guide="regions/${FINDER_DEFAULT}.html" data-track="trip_guide_click"`), 'korea.html: finder full-guide link');
  // the month select is hidden (korea.js, .allyear) exactly for the regions where the month changes no pick
  for (const r of REGIONS) {
    const byMonth = new Set(Array.from({ length: 12 }, (_, i) => JSON.stringify(tripPicks(ITEMS, SEASONS, r.key, i + 1))));
    assert.strictEqual(hasSeasonPicks(ITEMS, SEASONS, r.key), byMonth.size > 1, `finder: hasSeasonPicks(${r.key}) disagrees with tripPicks`);
  }
  assert(fin.includes('<a class="finder-allyear" href="seasons/"><span data-i18n="finder_allyear">') && /\.finder-form\.allyear #f-month/.test(fs.readFileSync(path.join(ROOT, 'korea.css'), 'utf8')), 'korea.html: all-year note for regions without season picks');
  assert(/\.bar\.solid \{ background: var\(--bg\);/.test(fs.readFileSync(path.join(ROOT, 'korea.css'), 'utf8')), 'korea.css: scrolled top bar must be opaque (hero text showed through the logo)');
  for (const im of imgs) {
    const src = im.match(/src="([^"]+)"/)[1];
    assert(fs.existsSync(path.join(ROOT, src)) && /width="1200" height="630" loading="lazy"/.test(im) && /alt="[^"]{8,}"/.test(im), `korea.html: ${src} missing, or no size / lazy / alt`);
  }
  for (const r of REGIONS) assert(html.includes(`href="regions/${r.key}.html" data-guide="regions/${r.key}.html" style="--c:${COLOR[r.key]}" data-track="region_guide_click"`) && html.includes(`data-i18n="n_places" data-n="${itemsIn(r.key).length}"`), `korea.html: ${r.key} card / place count`);
  for (const s of SEASONS) assert(html.includes(`href="seasons/${s.key}.html" style="--c:${s.color}" data-track="season_card_click"`), `korea.html: ${s.key} card`);
  for (const r of FOOD_RS) assert(html.includes(`href="food/${r.key}.html"`) && html.includes(`data-i18n="n_dishes" data-n="${dishesIn(r.key).length}"`), `korea.html: ${r.key} food card / dish count`);
  assert(HOME_PICKS.every((k) => html.includes(`href="places/${k}.html" data-guide="places/${k}.html"`)) && html.includes(`data-i18n="browse_all" data-n="${ITEMS.length}"`), 'korea.html: highlights / browse-all count');
  assert(html.includes(`data-i18n="hangul_body" data-n="${HANGUL.LESSONS.length}"`) && html.includes(`data-i18n="trust" data-n="${checkedFacts()}"`) && html.includes('data-share'), 'korea.html: tools band (lessons, checked facts, share)');
  assert(html.includes(`<meta name="description" content="${esc(homeDesc())}">`) && width(homeDesc()) <= 160 && width(homeTitle()) <= 70, 'korea.html: description / title');
  assert.deepStrictEqual(alts(html), { en: `${SITE}/korea.html`, 'x-default': `${SITE}/korea.html` }, 'korea.html: hreflang must be en + x-default only (?lang= is not a page)');
  const types = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => JSON.parse(m[1])['@graph'].map((x) => x['@type']));
  assert.deepStrictEqual(types, ['WebSite', 'Organization'], 'korea.html: JSON-LD');
  const nav = (s) => [...s.matchAll(/<a [^>]*href="(?:\.\.\/)?([^"]+)"/g)].map((m) => m[1]);
  assert.deepStrictEqual(nav(html.match(/<nav class="bar-nav"[\s\S]*?<\/nav>/)[0]), nav(topbar(EN, '', 'places/').match(/<a href="\.\.\/places\/"[\s\S]*?<\/nav>/)[0]), 'korea.html: top nav differs from the guide pages');
  const ui = i18n.I18N.ui.en;
  for (const [, k] of html.matchAll(/data-i18n(?:-html|-aria)?="(\w+)"/g)) assert(ui[k], `korea.html: data-i18n="${k}" not in data/i18n.js`);
}
const outFiles = out.map(([L, rel]) => fileOf(L, rel));
// growth kit: every indexable page has its own social card, share links carry UTM, sign-up never posts without an endpoint
const ogSeen = new Map();
for (const l of new Set(locs)) {
  const f = l.endsWith('/') ? `${l}index.html` : l, html = fs.readFileSync(path.join(ROOT, f), 'utf8');
  const img = (html.match(/<meta property="og:image" content="([^"]+)"/) || [])[1] || '';
  assert(img.startsWith(`${SITE}/og/`) && fs.existsSync(path.join(ROOT, img.slice(SITE.length + 1))), `${f}: og:image missing or no such file (${img}); node scripts/build-og.mjs`);
  assert(html.includes('<meta name="twitter:card" content="summary_large_image">'), `${f}: twitter:card must be summary_large_image`);
  assert(!ogSeen.has(img), `${f}: og:image ${img} is already the card of ${ogSeen.get(img)}`);
  ogSeen.set(img, f);
}
const swin = {};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'share.js'), 'utf8'), { window: swin, document: { addEventListener() {} }, URL });
assert.strictEqual(swin.shareLink(`${SITE}/postcard.html?n=Mia&m=bulguksa&utm_source=kiosk&utm_campaign=x#make`, 'copy'), `${SITE}/postcard.html?n=Mia&m=bulguksa&utm_source=share&utm_medium=copy#make`, 'shareLink: keeps params and hash, replaces utm_*');
assert.strictEqual(swin.shareLink(`${SITE}/seasons/winter.html`, 'native'), `${SITE}/seasons/winter.html?utm_source=share&utm_medium=native`);
for (const f of ['postcard.js', 'hangul.js']) { // the home shares with share.js ([data-share])
  const js = fs.readFileSync(path.join(ROOT, f), 'utf8');
  assert(/shareLink\([^;]*'native'\)|challengeUrl\(k, 'native'\)/.test(js) && /shareLink\([^;]*'copy'\)|channel = 'copy'/.test(js), `${f}: share links must go through shareLink (native + copy)`);
}
for (const f of ['postcard.html', 'hangul.html', 'korea.html']) assert(/<script src="share\.js"( defer)?><\/script>[\s\S]*<script src="(postcard|hangul|korea)\.js"/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')), `${f}: share.js must load before the page script`);
for (const f of outFiles.filter((x) => /^((ja|zh-hant|th)\/)?(places\/(?!index)|food\/|seasons\/)/.test(x))) {
  const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
  assert(html.includes('data-share') && /src="(\.\.\/)+share\.js"/.test(html) && !/<script[^>]+src="https?:/.test(html), `${f}: share button / share.js missing, or a third-party script`);
}
const NL_PAGES = [...(cfg.NEWSLETTER_ENDPOINT ? ['korea.html'] : []), 'food/index.html', 'seasons/index.html', ...SEASONS.map((s) => `seasons/${s.key}.html`)];
for (const f of [...outFiles, ...STATIC]) {
  const html = fs.readFileSync(path.join(ROOT, f), 'utf8'), form = (html.match(/<form class="newsletter"[\s\S]*?<\/form>/) || [''])[0];
  assert.strictEqual(!!form, NL_PAGES.includes(f), `${f}: newsletter form expected only on ${NL_PAGES.join(', ')}`);
  if (form) assert(!/\b(action|name)=/.test(form) && /type="email"[^>]*required/.test(form) && /type="checkbox"[^>]*required>[^<]*I agree/.test(form) && /<label for="nl-email">/.test(form) && html.includes('newsletter.js"></script>'), `${f}: newsletter form must have no action/name (nothing sent without JS), a labelled email, a consent box and newsletter.js`);
}
{
  const js = fs.readFileSync(path.join(ROOT, 'newsletter.js'), 'utf8');
  assert(/if \(!endpoint\) \{[^}]*return; \}/.test(js) && !/fetch\(/.test(js.split('if (!endpoint)')[0]) && !/dataLayer[^\n]*email/.test(js), 'newsletter.js: must return before any fetch when NEWSLETTER_ENDPOINT is unset, and never send the address to dataLayer');
}
// analytics: every event name in the code is in docs/analytics-events.md and vice versa, all snake_case object_action
const DOC_EVENTS = new Set([...fs.readFileSync(path.join(ROOT, 'docs/analytics-events.md'), 'utf8').matchAll(/^\| `([a-z_]+)` \|/gm)].map((m) => m[1]));
const EVENT_FILES = [...new Set([...outFiles, ...STATIC, ...fs.readdirSync(ROOT).filter((f) => f.endsWith('.js'))])];
const USED_EVENTS = new Map();
for (const f of EVENT_FILES) for (const m of fs.readFileSync(path.join(ROOT, f), 'utf8').matchAll(/data-track="([^"$]+)"|\btrack\('([^']+)'|\bevent: '([^']+)'/g)) USED_EVENTS.set(m[1] || m[2] || m[3], f);
assert(USED_EVENTS.size >= 20, `analytics: only ${USED_EVENTS.size} events found, scanner broken?`);
for (const [e, f] of USED_EVENTS) {
  assert(/^[a-z]+(_[a-z]+)*_(click|copy|share|submit|download|open|view|switch|convert|unconvert|dismiss|save|unsave|import)$/.test(e), `${f}: event "${e}" is not snake_case object_action`);
  assert(DOC_EVENTS.has(e), `${f}: event "${e}" is not documented in docs/analytics-events.md`);
}
assert.deepStrictEqual([...DOC_EVENTS].filter((e) => !USED_EVENTS.has(e)), [], 'docs/analytics-events.md lists events no code sends');
// conversion layer (analytics.js, docs/conversion.md): every page loads it first, in <head>; every conversion CTA
// (affiliate, share, copy, postcard / Hangul card buttons) names its event in data-track, and that event is a conversion
{
  const awin = {};
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'analytics.js'), 'utf8'), { window: awin });
  const { CONV, parseAb, pick, assign, lowerCta, isPlace, netSaves } = awin.KIA;
  assert(!lowerCta('text_copy', 'strip:taxi') && !lowerCta('card_download', 'strip:taxi'), 'lowerCta: the first-screen strip is not a lower CTA');
  assert.strictEqual(String(netSaves(netSaves(netSaves([], 'place_save', 'a'), 'place_save', 'b'), 'place_unsave', 'a')), String(['b']), 'netSaves: unsave removes');
  assert.strictEqual(String(netSaves(['a'], 'place_unsave', 'x')), String(['a']), 'netSaves: unsaving an older save keeps this session\'s');
  assert.strictEqual(String(netSaves(netSaves([], 'place_save', 'a'), 'place_unsave', 'a')), String([]), 'netSaves: save + unsave = no genuine save');
  assert.deepStrictEqual(Object.keys(CONV).filter((e) => !DOC_EVENTS.has(e)), [], 'analytics.js: conversion event not documented');
  assert(CONV.text_copy && !CONV.press_text_copy && !CONV.print_click, 'analytics.js: taxi/order copies convert, press copies and print previews do not');
  assert.deepStrictEqual([CONV.place_save, CONV.list_import, CONV.list_share, CONV.card_download, CONV.place_unsave, CONV.list_view], ['save', 'save', 'share', 'download', undefined, undefined], 'analytics.js: My list and offline card conversions (unsave / view are not)');
  assert.deepStrictEqual([...new Set(Object.values(CONV))].sort(), [...awin.KIA.TYPES].sort(), 'analytics.js: TYPES lists every conversion type');
  assert.deepStrictEqual({ ...parseAb('hero:b,x:1,BAD:a,cta:z,cta:b,cta', { cta: ['a', 'b'] }) }, { cta: 'b' }, 'parseAb: only declared experiments and their declared variants');
  assert.deepStrictEqual({ ...parseAb('x:1,constructor:a,__proto__:a,toString:b', {}) }, {}, 'parseAb: nothing declared, nothing stored');
  assert.deepStrictEqual({ ...parseAb(null, {}) }, {});
  const EXP = { cta: ['a', 'b'] };
  assert.deepStrictEqual({ ...assign(EXP, { cta: 'b', old: 'x' }, {}, 0) }, { cta: 'b' }, 'assign: stored kept, undeclared stored dropped');
  assert.deepStrictEqual({ ...assign(EXP, { cta: 'z' }, {}, 0.99) }, { cta: 'b' }, 'assign: undeclared stored variant re-drawn');
  assert.deepStrictEqual({ ...assign(EXP, { cta: 'a' }, parseAb('cta:b,evil:1', EXP), 0) }, { cta: 'b' }, 'assign: ?ab override wins');
  assert.deepStrictEqual({ ...assign({}, 'junk', {}, 0) }, {}, 'assign: no experiments, nothing stored');
  assert(lowerCta('affiliate_click', 'place:bulguksa:tours') && lowerCta('text_copy', 'taxi:bulguksa') && lowerCta('text_copy', 'order:bibimbap'), 'lowerCta: plan-the-trip, taxi and order cards count');
  assert(!lowerCta('affiliate_click', 'hero:tours') && !lowerCta('affiliate_click', 'region-hero:busan') && !lowerCta('affiliate_click', 'food-hero:jeju') && !lowerCta('page_share', '') && !lowerCta('press_text_copy', 'x:y'), 'lowerCta: hero CTAs, share button (no slot) and non-conversions do not');
  assert.strictEqual(pick(['a', 'b'], 'b', 0), 'b', 'pick: stored variant is kept');
  assert.strictEqual(pick(['a', 'b'], 'gone', 0.99), 'b', 'pick: unknown stored variant is re-drawn');
  assert.strictEqual(pick(['a', 'b'], undefined, 0.2), 'a');
  assert(isPlace('/places/bulguksa.html') && isPlace('/ja/places/bulguksa.html') && !isPlace('/places/index.html') && !isPlace('/places/') && !isPlace('/regions/busan.html'), 'isPlace');
  const CTA = /<(?:a|button)\b[^>]*?(?:data-(?:affiliate|share|copy)\b|id="(?:download|share|copy|card-share|card-dl|card-copy)")[^>]*>/g;
  let ctas = 0;
  const lowerSlots = new Set();
  for (const f of [...outFiles, ...STATIC]) {
    const html = fs.readFileSync(path.join(ROOT, f), 'utf8'), headHtml = html.slice(0, html.indexOf('</head>'));
    const first = (headHtml.match(/<script src="([^"]+)"/) || [])[1];
    assert.strictEqual(first, '../'.repeat(f.split('/').length - 1) + 'analytics.js', `${f}: analytics.js must be the first script in <head>, without defer`);
    assert(!html.includes('analytics.js" defer'), `${f}: analytics.js must not be deferred (it wraps dataLayer.push first)`);
    for (const [tag] of html.matchAll(CTA)) {
      ctas++;
      const ev = (tag.match(/data-track="([a-z_]+)"/) || [])[1];
      assert(ev && (CONV[ev] || ev === 'press_text_copy'), `${f}: CTA without a conversion data-track: ${tag}`);
      const slot = (tag.match(/data-slot="([^"]+)"/) || [])[1];
      if (lowerCta(ev, slot)) lowerSlots.add(slot.split(':')[0]);
      if (ev === 'text_copy' && slot !== 'strip:taxi' && /^(places|food)\//.test(f.replace(/^[a-z-]+\/(?=places\/)/, ''))) assert(lowerCta(ev, slot), `${f}: taxi / order copy button needs a taxi:/order: data-slot for cta_view: ${tag}`);
    }
  }
  assert(ctas > outFiles.length, `conversion CTAs: only ${ctas} found, scanner broken?`);
  assert(lowerSlots.has('taxi') && lowerSlots.has('order') && lowerSlots.has('place') && !lowerSlots.has('hero'), `cta_view slots: ${[...lowerSlots]}`);
}
// press kit: 8 renders in both backgrounds, every region represented, counts from data, embed only once embed.js exists
{
  const html = fs.readFileSync(path.join(ROOT, 'press.html'), 'utf8');
  assert.strictEqual(PRESS_MODELS.length, 8, 'press/models: run scripts/build-press-assets.mjs (8 models)');
  for (const k of PRESS_MODELS) for (const bg of ['dark', 'transparent']) assert(fs.existsSync(path.join(ROOT, `press/models/${k}-${bg}.png`)) && ITEMS.some((x) => x.key === k), `press/models/${k}-${bg}.png missing or unknown model`);
  assert(REGIONS.every((r) => PRESS_MODELS.some((k) => ITEMS.find((x) => x.key === k).region === r.key)), 'press: signature models must cover every region');
  assert(fs.existsSync(path.join(ROOT, 'press/wordmark.svg')) && html.includes('href="press/wordmark.svg"') && html.includes('href="favicon.svg"'), 'press: wordmark / logo');
  assert(!/(href|src)="\.\.\//.test(html) && html.includes('<link rel="stylesheet" href="site.css">'), 'press.html: paths must be root-relative');
  assert(html.includes(`<b>${ITEMS.length}</b>`) && html.includes(`<b>${FOOD.length}</b>`) && html.includes(`${REGIONS.length} regions`), 'press: counts');
  assert(HAS_EMBED || !/embed\.(js|html)"/.test(html), 'press: links embed before embed.js exists');
}
const filled = ITEMS.flatMap((it) => FIELDS.filter((f) => CONTENT[it.key][f] != null).map((f) => doubted(CONTENT[it.key], f)));
console.log(`facts: ${filled.filter((d) => !d).length} checked, ${filled.filter(Boolean).length} to verify, ${ITEMS.length * FIELDS.length - filled.length} with no data (of ${ITEMS.length * FIELDS.length} fields)`);
console.log(`wrote ${out.length + 1} pages (${LOCALES.map((l) => l.code).join(', ')}; other locales ${LOCALES_INDEXABLE ? 'indexable' : 'noindex'}) + sitemap.xml (${count} urls) + robots.txt for ${SITE}`);
