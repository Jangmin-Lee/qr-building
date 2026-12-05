#!/usr/bin/env node
// Generates crawlable static guide pages from data/heritage.js (Node standard library only):
//   places/<key>.html   one page per heritage item (live 3D ASCII model + visitor info)
//   regions/<key>.html  one page per region ("things to do in ...")
//   places/index.html   hub listing every place
//   seasons/<key>.html  one page per season (data/seasons.js), seasons/index.html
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
if (SITE !== cfg.SITE_URL) fs.writeFileSync(CONFIG, fs.readFileSync(CONFIG, 'utf8').replace(/window\.SITE_URL = '[^']*'/, `window.SITE_URL = '${SITE}'`));
// hand-written pages whose canonical / hreflang / og:url / og:image get the domain stamped in
const STATIC = ['korea.html', 'heritage.html', 'postcard.html', 'hangul.html', 'gallery.html', 'studio.html'];
// internal tools: og tags stamped, but noindex, no canonical and not in sitemap.xml
const NOINDEX = ['studio.html'];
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
const { REGIONS, HERITAGE: ITEMS, HANGUL, SEASONS, MONTHS } = win;
// place key -> Hangul lesson that ends by reading its name (hangul.html#lesson-<n>)
const LESSON = Object.fromEntries(HANGUL.LESSONS.map((l) => [l.key, l.n]));
const models = fs.readFileSync(path.join(ROOT, 'heritage3d.js'), 'utf8');

// Region accent colours: same as the plateaus of the 'korea' model in heritage3d.js
const COLOR = { seoul: '#e04b3c', gyeongju: '#e8b23a', busan: '#3f8fd8', jeju: '#46b37a' };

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
  best_time: /best_time|seasons|festival|lighting/, tips: /\btips\b|cancellation|loop/,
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
  esim: { partner: 'airalo', icon: '[((]' },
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
  jeju: [
    "Jeju is a volcanic island. Hallasan, Seongsan Ilchulbong and the Geomunoreum lava tube system, which includes Manjanggul, together make up the UNESCO World Natural Heritage site 'Jeju Volcanic Island and Lava Tubes', listed in 2007. Hallasan's two summit trails, Seongpanak and Gwaneumsa, need an advance online booking and a full day.",
    'The sights are far apart, so group them. The east side has Seongsan Ilchulbong, Manjanggul, the Haenyeo Museum in Gujwa and Seongeup Folk Village. Around Seogwipo on the south coast are Jeongbang Waterfall and the Jusangjeolli basalt columns near Jungmun. Jeju City, close to the airport, has Yongduam rock and the Mokgwana government office, where original dol hareubang still stand beside Gwandeokjeong.',
  ],
};
const BOOK_BY_REGION = { seoul: ['tours', 'hanbok', 'hotels'], gyeongju: ['tours', 'rail', 'hotels'], busan: ['tours', 'hotels', 'esim'], jeju: ['tours', 'car', 'hotels'] };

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
  <!-- ANALYTICS_TODO: privacy-friendly analytics snippet; affiliate clicks are pushed to window.dataLayer by site.js -->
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
      <a href="${root(L)}heritage.html">${esc(t(L, 'map3d'))}</a>
      <a href="${root(L)}hangul.html">${esc(t(L, 'learn_hangul'))}</a>
      <a class="pc" href="${root(L)}postcard.html">${esc(t(L, 'postcard'))}</a>
    </nav>${rel ? `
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
function bookBlock(L, vars, keys, where) {
  return `
    <section class="book" aria-labelledby="book-h">
      <p class="kicker">${esc(t(L, 'book_kicker'))}</p>
      <h2 id="book-h">${esc(t(L, 'book_title'))}</h2>
      <div class="cards">
        ${keys.map((k) => `<a class="bcard" href="#" rel="sponsored nofollow noopener" data-affiliate="${BOOK[k].partner}" data-partner-id="PARTNER_ID_TODO" data-slot="${where}:${k}">
          <span class="bicon" aria-hidden="true">${esc(BOOK[k].icon)}</span>
          <b>${esc(t(L, `book_${k}_title`, vars))}</b>
          <span>${esc(t(L, `book_${k}_text`, vars))}</span>
          <em>${esc(t(L, 'book_more'))}</em>
        </a>`).join('\n        ')}
      </div>
      <p class="disclose">${esc(t(L, 'book_disclose')).replace('{code}', '<code>PARTNER_ID_TODO</code>')}</p>
    </section>`;
}

const adSlot = (L, id) => `
    <aside class="ad" data-ad-slot="${id}" aria-label="${esc(t(L, 'ad_aria'))}" hidden><span>${esc(t(L, 'ad'))}</span><code>AD_SLOT_TODO · ${id}</code></aside>`;

function card(L, it, i, withDesc, extra = '') {
  const p = P(L, it);
  return `<li class="card">
          <a href="../places/${it.key}.html">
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
      <a href="${root(L)}heritage.html">${esc(t(L, 'map3d_long'))}</a>
      <a href="${root(L)}postcard.html">${esc(t(L, 'postcard_long'))}</a>
      <a href="${root(L)}hangul.html">${esc(t(L, 'hangul_long'))}</a>
      <a href="${homeUrl(L)}">${esc(t(L, 'home_link'))}</a>
    </nav>
    <p>${esc(t(L, 'foot_verify')).replace('{checked}', `<i>${esc(t(L, 'checked'))}</i>`).replace('{verify}', `<span class="verify">${esc(t(L, 'verify'))}</span>`)}</p>
    <p lang="ko">방문 정보는 표시된 날짜에 출처와 대조했지만 바뀔 수 있습니다. 방문 전 VisitKorea 공식 페이지를 확인하거나 1330 관광안내전화에 문의하세요.</p>
  </footer>
  <script src="${root(L)}heritage3d.js"></script>
  <script src="${root(L)}site.js"></script>
  <script src="${root(L)}menu.js"></script>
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
  const ko = encodeURIComponent(taxiKo);
  const others = list.filter((x) => x !== it);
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
        <p class="lede">${esc(p.intro)}</p>
        <p class="lede ko" lang="ko">${esc(it.ko)}</p>
        ${p.note ? `<p class="note">${esc(p.note)} <span lang="ko">${esc(it.noteKo || '')}</span></p>` : ''}
        <div class="cta">
          <a class="btn primary" href="#" rel="sponsored nofollow noopener" data-affiliate="klook" data-partner-id="PARTNER_ID_TODO" data-slot="hero:tours">${esc(t(L, kind === 'object' ? 'cta_museum_tours' : 'cta_tours'))} →</a>
          <a class="btn" href="${esc(it.url)}" target="_blank" rel="noopener">${esc(t(L, 'official'))} ↗</a>
        </div>
      </div>
    </section>

    <section class="visit" aria-labelledby="visit-h">
      <p class="kicker">${esc(t(L, 'visit_kicker'))}</p>
      <h2 id="visit-h">${esc(t(L, 'visit_title'))}</h2>
      <dl class="facts">
        ${facts.map(([k, v, lang, good, stamp]) => `<div><dt>${esc(k)}${tag(good)}</dt><dd${langAttr(lang)}>${esc(v)}${good && stamp ? checked(stamp) : ''}</dd></div>`).join('\n        ')}
      </dl>
      <div class="plan">
        ${plan.map((f) => `<div><h3>${esc(t(L, `f_${f}`))}${tag(ok(f))}</h3><p${langAttr(fv(f)[1])}>${esc(fv(f)[0])}</p>${ok(f) ? checked(f) : ''}</div>`).join('\n        ')}
        ${tips.length ? `<div class="tips"><h3>${esc(t(L, 'f_tips'))}${tag(ok('tips'))}${L === EN ? '' : ` <small>${esc(t(L, 'in_english'))}</small>`}</h3><ul${langAttr(L === EN ? '' : 'en')}>${tips.map((tip) => `<li>${esc(tip)}</li>`).join('')}</ul>${ok('tips') ? checked('tips') : ''}</div>` : ''}
      </div>
    </section>
${seasonBlock(it, r, L)}

    <article class="guide" aria-labelledby="guide-h">
      <p class="kicker">${esc(t(L, 'guide_kicker'))}</p>
      <h2 id="guide-h">${esc(t(L, kind === 'object' ? 'guide_seeing' : 'guide_visiting', { name: p.short }))}</h2>${guide}
      <p class="gsrc">${esc(t(L, 'sources_checked', { date: c.checked }))}: ${c.sources.map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener">${i + 1}. ${esc(host(u))}</a>`).join(' · ')}</p>
      ${L === EN && notes.length ? `<details class="gnotes"><summary>Still being checked (${notes.length})</summary><ul>${notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></details>` : ''}
    </article>

    <section class="taxi" aria-labelledby="taxi-h">
      <div>
        <p class="kicker">${esc(t(L, 'taxi_kicker'))}</p>
        <h2 id="taxi-h" class="sr">${esc(t(L, 'taxi_title'))}</h2>
        <p class="big" lang="ko" style="--n:${[...taxiKo].length}">${esc(taxiKo)}</p>
        <p class="sub" lang="ko">${esc(ro(taxiKo))} 가 주세요 <span lang="${L.hreflang}">· ${esc(t(L, 'taxi_please', { name: taxiN }))}</span></p>
      </div>
      <div class="maps">
        <button type="button" class="btn" data-copy="${esc(taxiKo)}" data-copied="${esc(t(L, 'copied'))}">${esc(t(L, 'copy_ko'))}</button>
        <a class="btn" href="https://map.naver.com/p/search/${ko}" target="_blank" rel="noopener">${esc(t(L, 'naver'))} ↗</a>
        <a class="btn" href="https://map.kakao.com/?q=${ko}" target="_blank" rel="noopener">${esc(t(L, 'kakao'))} ↗</a>
        <a class="btn" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(taxiName(EN, it) + ' ' + r.nameEn)}" target="_blank" rel="noopener">${esc(t(L, 'google'))} ↗</a>
      </div>
    </section>
${LESSON[it.key] ? `
    <p class="learn"><a href="${root(L)}hangul.html#lesson-${LESSON[it.key]}" data-track="place_hangul">${esc(t(L, 'learn_lesson', { n: LESSON[it.key], total: HANGUL.LESSONS.length })).replace('{ko}', `<span lang="ko">${esc(it.nameKo)}</span>`)}</a></p>
` : ''}
    <section class="pcta" aria-labelledby="pc-h">
      <div>
        <p class="kicker">${esc(t(L, 'pc_kicker'))}</p>
        <h2 id="pc-h">${esc(t(L, 'pc_title'))}</h2>
        <p>${esc(t(L, 'pc_body', { name: p.short }))}</p>
      </div>
      <a class="btn primary" href="${root(L)}postcard.html?m=${it.key}#make" data-track="place_postcard">${esc(t(L, 'pc_btn'))}</a>
    </section>
${bookBlock(L, { name: p.name, near: taxiN, region: rn }, BOOK_BY_REGION[r.key], `place:${it.key}`)}
${adSlot(L, `place-mid-${it.key}`)}

    <section class="nearby" aria-labelledby="near-h">
      <p class="kicker">${esc(t(L, 'same_trip'))}</p>
      <h2 id="near-h">${esc(t(L, 'more_in', { region: rn }))}</h2>
      <ol class="grid">
        ${others.map((x) => card(L, x, list.indexOf(x), false)).join('\n        ')}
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
  </main>
${footer(L)}`;
}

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
        <canvas class="model" data-model="korea" data-focus="${r.key}" data-label="${esc(r.nameEn)}" data-spin role="img" aria-label="${esc(t(L, 'region_map_aria', { region: rr.name }))}"></canvas>
      </div>
      <div class="intro">
        <p class="kicker">${esc(t(L, 'region_kicker', { n: list.length }))}</p>
        <h1>${esc(t(L, 'region_h1', { region: rr.name }))}</h1>
        <p class="nameko" lang="ko">${esc(r.nameKo)}</p>
        <p class="lede">${esc(rr.intro)}</p>
        <p class="lede ko" lang="ko">${esc(r.ko)}</p>
        <div class="cta">
          <a class="btn primary" href="#" rel="sponsored nofollow noopener" data-affiliate="klook" data-partner-id="PARTNER_ID_TODO" data-slot="region-hero:${r.key}">${esc(t(L, 'region_cta', { region: rr.name }))} →</a>
          <a class="btn" href="#list">${esc(t(L, 'region_see', { n: list.length }))} ↓</a>
        </div>
      </div>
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
${bookBlock(L, { name: rr.name, near: rr.name, region: rr.name }, BOOK_BY_REGION[r.key].concat('esim').filter((k, i, a) => a.indexOf(k) === i).slice(0, 3), `region:${r.key}`)}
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
  return `${head(L, { rel, title: t(L, 'hub_title', { n: ITEMS.length }), desc: clip(t(L, 'hub_desc'), 158), image: `${SITE}/og/region-seoul.jpg` })}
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
          const line = `<span>${esc(s.banner[L.code][1])}</span>`;
          const body = !ps.length ? line
            : it ? `<span class="when">${esc(tr(ps[0].when))}</span>${L === EN ? `<span>${esc(ps[0].why)}</span>` : line}`
            : `<span>${ps.map((p) => esc(P(L, p.it).short)).join(' · ')}</span>`;
          const tag = !ps.length ? t(L, 'season_guide') : it ? t(L, 'good_time') : t(L, ps.length > 1 ? 'highlights_many' : 'highlights_one', { n: ps.length });
          return `<li${ps.length ? ' class="lit"' : ''} style="--sc:${s.color}"><a href="${root(L)}seasons/${s.key}.html"><b><i aria-hidden="true">${esc(s.icon)}</i> ${esc(L === EN ? s.name : t(L, `season_${s.key.split('-')[0]}`))} <small>${esc(tr(monthSpan(s)))}</small></b>${body}<em>${esc(tag)} →</em></a></li>`;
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
          <a class="btn primary" href="#" rel="sponsored nofollow noopener" data-affiliate="${hero.partner}" data-partner-id="PARTNER_ID_TODO" data-slot="season-hero:${s.key}">${esc(t(EN, `book_${s.book[0]}_title`))} →</a>
          <a class="btn" href="#picks">See the ${picks.length} picks ↓</a>
        </div>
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
${adSlot(EN, 'seasons-hub')}
  </main>
${footer(EN)}`;
}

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
assert(placePage(ITEMS.find((x) => x.key === 'bulguksa')).includes('class="lit"'), 'place page: best-season block not lit for a pick');
assert(regionPage(REGIONS[0]).includes('../seasons/winter.html'), 'region page: no season links');
// Hallasan: seasonal copy and the place page say the same thing as the sourced data (summit trails need a reservation)
const winterHtml = seasonPage(SEASONS.find((s) => s.key === 'winter')), hallaHtml = placePage(ITEMS.find((x) => x.key === 'hallasan'));
assert(/Seongpanak[^.<]*Gwaneumsa[^.<]*require/.test(winterHtml) && /Seongpanak[^.<]*Gwaneumsa[^.<]*require/.test(hallaHtml) && !/may need (an advance )?reservation/.test(winterHtml + hallaHtml + JSON.stringify(ACCESS)), 'hallasan: reservation wording differs between pages');
assert(/favicon\.svg[\s\S]*aria-controls="site-menu"[\s\S]*menu\.js/.test(seasonsHub()), 'seasons hub: favicon / Menu missing');
assert(['class="plan', 'The guide', 'Best season to visit'].every((t) => placePage(ITEMS.find((x) => x.key === 'gyeongbokgung')).includes(t)), 'place page: facts / guide / best-season block missing');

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
    const p = L.places[it.key], need = ['name', 'intro', 'era', 'place', 'access', ...(it.note ? ['note'] : []), ...(SHORT[it.key] ? ['short'] : [])];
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

// The whole site in one indexing mode: generated pages + sitemap.xml
const STATIC_LOCS = ['korea.html', 'heritage.html', 'postcard.html', 'hangul.html', 'gallery.html'];
const RELS = ['places/', ...REGIONS.map((r) => `regions/${r.key}.html`), ...ITEMS.map((it) => `places/${it.key}.html`)];
const SEASON_RELS = ['seasons/', ...SEASONS.map((s) => `seasons/${s.key}.html`)];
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
  const xlinks = (rel) => [...LOCALES.map((l) => [l.hreflang, abs(l, rel)]), ['x-default', abs(EN, rel)]].map(([h, u]) => `\n    <xhtml:link rel="alternate" hreflang="${h}" href="${u}"/>`).join('');
  const url = (loc, alts = '') => `  <url><loc>${loc}</loc><lastmod>${today}</lastmod>${alts}${alts ? '\n  ' : ''}</url>`;
  const urls = [
    ...[...STATIC_LOCS, 'places/', ...SEASON_RELS].map((l) => url(`${SITE}/${l}`, indexable && l === 'places/' ? xlinks(l) : '')),
    ...RELS.filter((l) => l !== 'places/').map((l) => url(`${SITE}/${l}`, indexable ? xlinks(l) : '')),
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
    assert(width(title) <= 70, `${url}: title too wide (${width(title)}): ${title}`);
    assert(width(desc) <= 160, `${url}: description too wide (${width(desc)}): ${desc}`);
    assert(html.includes(`<html lang="${L.hreflang}">`) && html.includes(`<link rel="canonical" href="${url}">`), `${url}: lang / canonical`);
    assert(!/\{\w+\}/.test(html.replace(/<script[\s\S]*?<\/script>/g, '')), `${url}: unfilled placeholder`);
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
}

const { out, sitemap, count } = build(LOCALES_INDEXABLE);
for (const [L, rel, html] of out) {
  const f = path.join(ROOT, L.dir, rel.endsWith('/') ? `${rel}index.html` : rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, html);
}
fs.writeFileSync(path.join(ROOT, 'index.html'), rootPage());
const locs = [...STATIC_LOCS, 'places/', ...SEASON_RELS, ...RELS];
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), sitemap);
fs.writeFileSync(path.join(ROOT, 'robots.txt'), `User-agent: *
Allow: /
Disallow: /pitch/
Disallow: /og.html

Sitemap: ${SITE}/sitemap.xml
`);
// stamp the domain into the hand-written pages
const STAMP = /(<(?:link rel="(?:canonical|alternate)"|meta property="og:(?:url|image)")[^>]*?(?:href|content)=")https?:\/\/[^/"]+/g;
for (const f of STATIC) {
  const html = fs.readFileSync(path.join(ROOT, f), 'utf8').replace(STAMP, `$1${SITE}`);
  if (NOINDEX.includes(f)) assert(html.includes('<meta name="robots" content="noindex">') && html.includes(`<meta property="og:url" content="${SITE}/${f}">`) && !locs.includes(f), `${f}: internal page must be noindex with og:url and stay out of the sitemap`);
  else assert(html.includes(`<link rel="canonical" href="${SITE}/${f}">`), `${f}: no canonical link to stamp`);
  assert(html.includes('<link rel="icon" href="favicon.svg"'), `${f}: no favicon`);
  fs.writeFileSync(path.join(ROOT, f), html);
}
const filled = ITEMS.flatMap((it) => FIELDS.filter((f) => CONTENT[it.key][f] != null).map((f) => doubted(CONTENT[it.key], f)));
console.log(`facts: ${filled.filter((d) => !d).length} checked, ${filled.filter(Boolean).length} to verify, ${ITEMS.length * FIELDS.length - filled.length} with no data (of ${ITEMS.length * FIELDS.length} fields)`);
console.log(`wrote ${out.length + 1} pages (${LOCALES.map((l) => l.code).join(', ')}; other locales ${LOCALES_INDEXABLE ? 'indexable' : 'noindex'}) + sitemap.xml (${count} urls) + robots.txt for ${SITE}`);
