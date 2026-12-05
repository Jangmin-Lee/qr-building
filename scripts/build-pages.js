#!/usr/bin/env node
// Generates crawlable static guide pages from data/heritage.js (Node standard library only):
//   places/<key>.html   one page per heritage item (live 3D ASCII model + visitor info)
//   regions/<key>.html  one page per region ("things to do in ...")
//   places/index.html   hub listing every place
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
const STATIC = ['korea.html', 'heritage.html', 'postcard.html', 'hangul.html', 'studio.html'];
// internal tools: og tags stamped, but noindex, no canonical and not in sitemap.xml
const NOINDEX = ['studio.html'];
const BRAND = 'Korea in ASCII';
// hreflang skeleton: add a locale here once its translated pages exist under /<locale>/
const LOCALES = [{ code: 'en', prefix: '' }];

const win = {};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'data/heritage.js'), 'utf8'), { window: win });
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'data/hangul.js'), 'utf8'), { window: win });
const { REGIONS, HERITAGE: ITEMS, HANGUL } = win;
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

// Draft directions, written from general knowledge: shown with a "to verify" tag until checked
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
  hallasan: 'Bus from Jeju City to the trailheads (e.g. Seongpanak); summit trails may need an advance reservation',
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

// Commercial slots per region. All placeholders: no partner IDs, no prices.
const BOOK = {
  tours: { partner: 'klook', icon: '[>>]', title: (it) => `Tickets & guided tours`, text: (it, r) => `Skip-the-line entry, guided walks and day tours that include ${it.nameEn}.` },
  hotels: { partner: 'agoda', icon: '[==]', title: (it, r) => `Hotels near ${TAXI[it.key] ? TAXI[it.key][1] : short(it)}`, text: (it, r) => `Places to stay in ${r.nameEn} within reach of this sight.` },
  hanbok: { partner: 'kkday', icon: '[/\\]', title: () => 'Hanbok rental', text: () => 'Rent traditional dress for the day and take your photos in the palace courtyards.' },
  rail: { partner: 'klook', icon: '[==>', title: () => 'KTX train tickets', text: (it, r) => `High-speed rail between Seoul and ${r.nameEn}, booked ahead in English.` },
  car: { partner: 'klook', icon: '[o-o]', title: () => 'Car rental on Jeju', text: () => 'Most of the island\'s sights sit far apart; a car makes a loop of them possible.' },
  esim: { partner: 'airalo', icon: '[((]', title: () => 'Korea eSIM / data', text: () => 'Mobile data for maps, translation and ride apps from the moment you land.' },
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
const short = (it) => SHORT[it.key] || it.nameEn.replace(/,.*$/, '').replace(/ \(.*\)$/, '');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const regionOf = (it) => REGIONS.find((r) => r.key === it.region);
const itemsIn = (rk) => ITEMS.filter((it) => it.region === rk);
const cityOf = (it) => it.place.split(',').pop().trim().replace(/ (National Museum|Stone Park|Haenyeo Museum)$/, '') || regionOf(it).nameEn;
const placeUrl = (it) => `${SITE}/places/${it.key}.html`;
const regionUrl = (r) => `${SITE}/regions/${r.key}.html`;
const clip = (s, n) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n - 1)).replace(/[,.;:—-]+$/, '') + '…');

function titleFor(it) {
  const r = regionOf(it), n = short(it);
  const tail = { site: 'Hours, Tickets & How to Get There', nature: 'Visitor Guide & How to Get There', city: 'Visitor Guide & How to Get There', object: `Where to See It in ${r.nameEn}`, culture: 'Where to See Them & How to Visit' }[kindOf(it.key)];
  const where = kindOf(it.key) === 'object' || kindOf(it.key) === 'culture' || n.includes(r.nameEn) ? '' : `, ${r.nameEn}`;
  // longest first: with brand, then without, then a shorter tail for long names
  const tries = [`${n}${where}: ${tail} | ${BRAND}`, `${n}${where}: ${tail}`, `${n}: ${tail}`, `${n}: ${tail.replace('How to Get There', 'Getting There')}`];
  return tries.find((t) => t.length <= 70) || tries[tries.length - 1];
}
function descFor(it) {
  const r = regionOf(it);
  const tail = kindOf(it.key) === 'object' ? ` Where to see it, how to get there and what else to see in ${r.nameEn}.` : ` Opening hours, tickets, how to get there and nearby sights in ${r.nameEn}.`;
  return clip(it.en.replace(/ A UNESCO World Heritage Site\.$/, it.unesco ? ' UNESCO World Heritage.' : '') + tail, 158);
}

// ---------------------------------------------------------------------------
// Shared page parts
// ---------------------------------------------------------------------------
function head({ title, desc, url, image, type = 'website', color, extra = '' }) {
  const alt = LOCALES.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${url.replace(SITE, SITE + l.prefix)}">`).join('\n  ');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${url}">
  ${alt}
  <link rel="alternate" hreflang="x-default" href="${url}">
  <!-- hreflang TODO: ko, ja, zh-Hant, zh-Hans, th once translated pages exist (add to LOCALES in scripts/build-pages.js) -->
  <meta name="theme-color" content="#05060a">
  <link rel="icon" href="../favicon.svg" type="image/svg+xml">
  <meta property="og:type" content="${type}">
  <meta property="og:site_name" content="${BRAND}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${image}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:locale" content="en_US">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(desc)}">
  <meta name="twitter:image" content="${image}">
  <!-- ANALYTICS_TODO: privacy-friendly analytics snippet; affiliate clicks are pushed to window.dataLayer by site.js -->
  <link rel="stylesheet" href="../site.css">
  ${extra}
</head>
<body style="--c: ${color || '#e8b23a'}">
  <a class="skip" href="#main">Skip to content</a>`;
}

function topbar(active) {
  const logo = 'KOREA'.split('').map((ch, i) => `<span style="color:${['#d9473a', '#3fa36a', '#3b7cc4', '#e8b23a', '#f2efe6'][i]}">${ch}</span>`).join('');
  return `
  <header class="top">
    <a class="logo" href="../korea.html" aria-label="${BRAND}: home">${logo}<small> in ASCII</small></a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-menu" hidden>Menu <span aria-hidden="true">≡</span></button>
    <nav class="regnav" id="site-menu" aria-label="Site">
      ${REGIONS.map((r) => `<a href="../regions/${r.key}.html" style="--c:${COLOR[r.key]}"${active === r.key ? ' aria-current="page"' : ''}>${r.nameEn}</a>`).join('\n      ')}
      <a href="../places/"${active === 'all' ? ' aria-current="page"' : ''}>All places</a>
      <a href="../heritage.html">3D map</a>
      <a href="../hangul.html">Learn Hangul</a>
      <a class="pc" href="../postcard.html">Postcard ✉</a>
    </nav>
  </header>`;
}

function crumbs(list) {
  const html = list.map(([name, href], i) => (i === list.length - 1 ? `<span aria-current="page">${esc(name)}</span>` : `<a href="${href}">${esc(name)}</a><span aria-hidden="true">›</span>`)).join('');
  const json = ld({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: list.map(([name, , abs], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs })) });
  return `<nav class="crumbs" aria-label="Breadcrumb">${html}</nav>\n  ${json}`;
}

function bookBlock(it, r, keys, where) {
  return `
    <section class="book" aria-labelledby="book-h">
      <p class="kicker">Book ahead</p>
      <h2 id="book-h">Plan the trip</h2>
      <div class="cards">
        ${keys.map((k) => {
          const b = BOOK[k];
          return `<a class="bcard" href="#" rel="sponsored nofollow noopener" data-affiliate="${b.partner}" data-partner-id="PARTNER_ID_TODO" data-slot="${where}:${k}">
          <span class="bicon" aria-hidden="true">${esc(b.icon)}</span>
          <b>${esc(b.title(it, r))}</b>
          <span>${esc(b.text(it, r))}</span>
          <em>See options →</em>
        </a>`;
        }).join('\n        ')}
      </div>
      <p class="disclose">Partner links (placeholder, <code>PARTNER_ID_TODO</code>). When live, we may earn a commission at no extra cost to you.</p>
    </section>`;
}

const adSlot = (id) => `
    <aside class="ad" data-ad-slot="${id}" aria-label="Advertisement placeholder" hidden><span>Advertisement</span><code>AD_SLOT_TODO · ${id}</code></aside>`;

function card(it, i, withDesc) {
  return `<li class="card">
          <a href="../places/${it.key}.html">
            <canvas class="thumb" data-model="${it.key}" width="320" height="240" aria-hidden="true"></canvas>
            <span class="num">${String(i + 1).padStart(2, '0')}${it.unesco ? ' · UNESCO' : ''}</span>
            <b>${esc(it.nameEn)}</b>
            <span class="ko" lang="ko">${esc(it.nameKo)}</span>
            ${withDesc ? `<span class="cdesc">${esc(it.en)}</span>` : ''}
          </a>
        </li>`;
}

function footer() {
  return `
  <footer class="foot">
    <p class="ascii" aria-hidden="true">· · · ─── ✦ ─── · · ·</p>
    <nav aria-label="Guides">
      ${REGIONS.map((r) => `<a href="../regions/${r.key}.html">Things to do in ${r.nameEn}</a>`).join('\n      ')}
      <a href="../places/">All ${ITEMS.length} places</a>
      <a href="../heritage.html">3D ASCII map</a>
      <a href="../postcard.html">Your name in Korean: postcard</a>
      <a href="../hangul.html">Learn to read Hangul in 4 lessons</a>
      <a href="../korea.html">Home</a>
    </nav>
    <p>Visitor details on this site are drafts marked <span class="verify">to verify</span>; always check the official VisitKorea page or call the Korea Travel Hotline 1330 before you go. Booking links are placeholders.</p>
    <p lang="ko">방문 정보는 확인이 필요한 초안입니다. 방문 전 VisitKorea 공식 페이지를 확인하세요.</p>
  </footer>
  <script src="../heritage3d.js"></script>
  <script src="../site.js"></script>
  <script src="../menu.js"></script>
</body>
</html>
`;
}

// ---------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------
function placePage(it) {
  const r = regionOf(it), list = itemsIn(r.key), idx = list.indexOf(it), kind = kindOf(it.key);
  const url = placeUrl(it), title = titleFor(it), desc = descFor(it);
  const image = `${SITE}/og/${it.key}.jpg`;
  const museum = /Museum/.test(it.place);
  const entity = {
    '@context': 'https://schema.org',
    '@type': kind === 'object' ? 'VisualArtwork' : 'TouristAttraction',
    name: it.nameEn, alternateName: it.nameKo, description: it.en, url, image, sameAs: [it.url],
    ...(kind === 'object'
      ? { temporalCoverage: it.era, contentLocation: { '@type': 'Museum', name: it.place.replace(/, Seoul$/, ''), address: { '@type': 'PostalAddress', addressLocality: cityOf(it), addressCountry: 'KR' } } }
      : { address: { '@type': 'PostalAddress', addressLocality: cityOf(it), addressRegion: r.nameEn, addressCountry: 'KR' }, touristType: ['Cultural tourism', 'Heritage tourism'] }),
  };
  const facts = [
    ['Opening hours', 'Seasonal; check before you go', true],
    ['Admission', 'See official page for current fees', true],
    ['Closed on', 'Check the weekly closing day', true],
    ['Getting there', ACCESS[it.key] || 'See official page', true],
    [museum ? 'Where' : 'Location', it.place, false],
    ['Period', it.era, false],
  ];
  const [taxiKo, taxiEn] = TAXI[it.key] || [it.nameKo, short(it)];
  const ko = encodeURIComponent(taxiKo);
  const others = list.filter((x) => x !== it);
  const faq = [
    [`What is ${short(it)} called in Korean?`, `${it.nameKo}. ${TAXI[it.key] ? `To get there, show a taxi driver ${taxiKo} (${taxiEn}) or type it` : 'Show the Korean name to a taxi driver or type it'} into Naver Map or Kakao Map, which give better directions in Korea than Google Maps.`],
    [`Where is ${short(it)}?`, `${it.place}, in the ${r.nameEn} area of South Korea. ${ACCESS[it.key] ? `Draft directions: ${ACCESS[it.key]} (to verify).` : ''}`],
    [`Is ${short(it)} a UNESCO World Heritage Site?`, it.unesco ? `Yes. ${it.en.match(/UNESCO[^.]*\./) ? it.en.match(/UNESCO[^.]*\./)[0] : ''}` : 'It is not listed as a UNESCO World Heritage Site on its own, but it is a highlight of Korean heritage.'],
    ['Where can I check current opening hours and ticket prices?', 'On the official VisitKorea page linked above, or by calling the Korea Travel Hotline 1330 (English, Japanese and Chinese).'],
  ];
  return `${head({ title, desc, url, image, type: 'article', color: COLOR[r.key] })}
  ${topbar(r.key)}
  <main id="main">
  ${crumbs([['Korea', '../places/', `${SITE}/places/`], [r.nameEn, `../regions/${r.key}.html`, regionUrl(r)], [it.nameEn, '', url]])}
  ${ld(entity)}
    <section class="hero">
      <div class="art">
        <canvas class="model" data-model="${it.key}" data-spin role="img" aria-label="Rotating 3D ASCII model of ${esc(it.nameEn)}"></canvas>
        <p class="artcap" aria-hidden="true">live 3D · ${String(idx + 1).padStart(2, '0')}/${String(list.length).padStart(2, '0')} ${r.nameEn.toLowerCase()}</p>
      </div>
      <div class="intro">
        <p class="kicker">${esc(r.nameEn)} · ${kind === 'object' ? 'Treasure' : kind === 'nature' ? 'Nature' : kind === 'city' ? 'City sight' : kind === 'culture' ? 'Living culture' : 'Heritage site'}${it.unesco ? ' <span class="unesco">UNESCO</span>' : ''}</p>
        <h1>${esc(it.nameEn)}</h1>
        <p class="nameko" lang="ko">${esc(it.nameKo)}</p>
        <p class="meta">${esc(it.era)} · ${esc(it.place)}</p>
        <p class="lede">${esc(it.en)}</p>
        <p class="lede ko" lang="ko">${esc(it.ko)}</p>
        ${it.note ? `<p class="note">${esc(it.note)} <span lang="ko">${esc(it.noteKo || '')}</span></p>` : ''}
        <div class="cta">
          <a class="btn primary" href="#" rel="sponsored nofollow noopener" data-affiliate="klook" data-partner-id="PARTNER_ID_TODO" data-slot="hero:tours">${kind === 'object' ? 'Museum tours' : 'Tickets & tours'} →</a>
          <a class="btn" href="${esc(it.url)}" target="_blank" rel="noopener">Official info · VisitKorea ↗</a>
        </div>
      </div>
    </section>

    <section class="visit" aria-labelledby="visit-h">
      <p class="kicker">Before you go</p>
      <h2 id="visit-h">Plan your visit</h2>
      <dl class="facts">
        ${facts.map(([k, v, tv]) => `<div><dt>${k}${tv ? ' <span class="verify">to verify</span>' : ''}</dt><dd>${esc(v)}</dd></div>`).join('\n        ')}
      </dl>
    </section>

    <section class="taxi" aria-labelledby="taxi-h">
      <div>
        <p class="kicker">Show this to your driver</p>
        <h2 id="taxi-h" class="sr">Korean name for taxis and maps</h2>
        <p class="big" lang="ko" style="--n:${[...taxiKo].length}">${esc(taxiKo)}</p>
        <p class="sub" lang="ko">${esc(ro(taxiKo))} 가 주세요 <span lang="en">· “Please take me to ${esc(taxiEn)}”</span></p>
      </div>
      <div class="maps">
        <button type="button" class="btn" data-copy="${esc(taxiKo)}">Copy Korean name</button>
        <a class="btn" href="https://map.naver.com/p/search/${ko}" target="_blank" rel="noopener">Naver Map ↗</a>
        <a class="btn" href="https://map.kakao.com/?q=${ko}" target="_blank" rel="noopener">Kakao Map ↗</a>
        <a class="btn" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(taxiEn + ' ' + r.nameEn)}" target="_blank" rel="noopener">Google Maps ↗</a>
      </div>
    </section>
${LESSON[it.key] ? `
    <p class="learn"><a href="../hangul.html#lesson-${LESSON[it.key]}" data-track="place_hangul">Learn to read <span lang="ko">${esc(it.nameKo)}</span>: free Hangul lesson ${LESSON[it.key]} of ${HANGUL.LESSONS.length} →</a></p>
` : ''}
    <section class="pcta" aria-labelledby="pc-h">
      <div>
        <p class="kicker">Free · no sign-up</p>
        <h2 id="pc-h">Make your name postcard with this landmark</h2>
        <p>Type your name: we write it in Hangul, build it out of ASCII letters and set it over this rotating ${esc(short(it))}. Download it for your Story.</p>
      </div>
      <a class="btn primary" href="../postcard.html?m=${it.key}#make" data-track="place_postcard">Make my postcard ✉</a>
    </section>
${bookBlock(it, r, BOOK_BY_REGION[r.key], `place:${it.key}`)}
${adSlot(`place-mid-${it.key}`)}

    <section class="nearby" aria-labelledby="near-h">
      <p class="kicker">Same trip</p>
      <h2 id="near-h">More to see in ${esc(r.nameEn)}</h2>
      <ol class="grid">
        ${others.map((x) => card(x, list.indexOf(x), false)).join('\n        ')}
      </ol>
      <p><a class="more" href="../regions/${r.key}.html">All ${list.length} things to do in ${esc(r.nameEn)} →</a></p>
    </section>

    <section class="faq" aria-labelledby="faq-h">
      <p class="kicker">FAQ</p>
      <h2 id="faq-h">Questions visitors ask</h2>
      ${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n      ')}
    </section>

    <section class="to3d">
      <a href="../heritage.html"><span aria-hidden="true">▸</span> Fly over Korea in 3D ASCII: ${REGIONS.length} regions, ${ITEMS.length} rotating models</a>
    </section>
  </main>
${footer()}`;
}

function regionPage(r) {
  const list = itemsIn(r.key), url = regionUrl(r);
  const title = `Things to Do in ${r.nameEn}: ${list.length} Heritage Sights & Visitor Guide`;
  const desc = clip(`${r.en} ${list.length} must-see places with directions, hours and tips: ${list.slice(0, 4).map(short).join(', ')} and more.`, 158);
  const json = ld({
    '@context': 'https://schema.org', '@type': 'TouristDestination', name: r.nameEn, alternateName: r.nameKo, description: r.en, url,
    includesAttraction: list.map((it, i) => ({ '@type': 'TouristAttraction', name: it.nameEn, url: placeUrl(it) })),
  });
  const itemList = ld({ '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: list.map((it, i) => ({ '@type': 'ListItem', position: i + 1, url: placeUrl(it), name: it.nameEn })) });
  return `${head({ title, desc, url, image: `${SITE}/og/region-${r.key}.jpg`, color: COLOR[r.key] })}
  ${topbar(r.key)}
  <main id="main">
  ${crumbs([['Korea', '../places/', `${SITE}/places/`], [r.nameEn, '', url]])}
  ${json}
  ${itemList}
    <section class="hero region">
      <div class="art">
        <canvas class="model" data-model="korea" data-focus="${r.key}" data-label="${esc(r.nameEn)}" data-spin role="img" aria-label="3D ASCII map of South Korea with ${esc(r.nameEn)} raised"></canvas>
      </div>
      <div class="intro">
        <p class="kicker">Region guide · ${list.length} places</p>
        <h1>Things to do in ${esc(r.nameEn)}</h1>
        <p class="nameko" lang="ko">${esc(r.nameKo)}</p>
        <p class="lede">${esc(r.en)}</p>
        <p class="lede ko" lang="ko">${esc(r.ko)}</p>
        <div class="cta">
          <a class="btn primary" href="#" rel="sponsored nofollow noopener" data-affiliate="klook" data-partner-id="PARTNER_ID_TODO" data-slot="region-hero:${r.key}">${esc(r.nameEn)} tours & passes →</a>
          <a class="btn" href="#list">See the ${list.length} places ↓</a>
        </div>
      </div>
    </section>

    <section class="nearby" id="list" aria-labelledby="list-h">
      <p class="kicker">Top ${list.length}</p>
      <h2 id="list-h">${list.length} heritage sights in ${esc(r.nameEn)}</h2>
      <ol class="grid wide">
        ${list.map((x, i) => card(x, i, true)).join('\n        ')}
      </ol>
    </section>
${adSlot(`region-mid-${r.key}`)}
${bookBlock({ key: r.key, nameEn: r.nameEn }, r, BOOK_BY_REGION[r.key].concat('esim').filter((k, i, a) => a.indexOf(k) === i).slice(0, 3), `region:${r.key}`)}

    <section class="nearby" aria-labelledby="other-h">
      <p class="kicker">Keep going</p>
      <h2 id="other-h">Other regions</h2>
      <ul class="regions">
        ${REGIONS.filter((x) => x !== r).map((x) => `<li><a href="${x.key}.html" style="--c:${COLOR[x.key]}"><b>${x.nameEn}</b> <span lang="ko">${x.nameKo}</span><small>${itemsIn(x.key).length} places →</small></a></li>`).join('\n        ')}
      </ul>
    </section>
  </main>
${footer()}`;
}

function hubPage() {
  const url = `${SITE}/places/`;
  const title = `Korea Heritage Travel Guide: ${ITEMS.length} Places in Seoul, Gyeongju, Busan & Jeju`;
  const desc = clip(`Palaces, temples, volcanoes and national treasures across South Korea, each with a rotating 3D ASCII model, directions in Korean for taxis and maps, and visitor tips.`, 158);
  return `${head({ title, desc, url, image: `${SITE}/og/region-seoul.jpg` })}
  ${topbar('all')}
  <main id="main">
  ${crumbs([['Korea', '', url]])}
    <section class="hubhead">
      <p class="kicker">Heritage travel guide</p>
      <h1>${ITEMS.length} places to see in Korea</h1>
      <p class="lede">Every palace, temple and treasure here is a live 3D model drawn in ASCII. Hover or tap one to visit.</p>
      <p><a class="more" href="../hangul.html">New to Korean signs? Learn to read Hangul in 4 short lessons →</a></p>
    </section>
    ${REGIONS.map((r) => `
    <section class="nearby" style="--c:${COLOR[r.key]}" aria-labelledby="h-${r.key}">
      <p class="kicker">${r.nameKo}</p>
      <h2 id="h-${r.key}"><a href="../regions/${r.key}.html">${r.nameEn} →</a></h2>
      <ol class="grid hub">
        ${itemsIn(r.key).map((x, i) => card(x, i, false)).join('\n        ')}
      </ol>
    </section>`).join('')}
${adSlot('hub-bottom')}
  </main>
${footer()}`;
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
for (const r of REGIONS) assert(COLOR[r.key] && BOOK_BY_REGION[r.key], `${r.key}: no colour / booking slots`);
assert.strictEqual(ro('경복궁'), '경복궁으로'); assert.strictEqual(ro('부산타워'), '부산타워로'); assert.strictEqual(ro('한라산'), '한라산으로');
assert.strictEqual(clip('one two three', 8), 'one two…');
assert(placePage(ITEMS[0]).includes(`href="../postcard.html?m=${ITEMS[0].key}#make"`), 'place page: postcard CTA missing');
for (const l of HANGUL.LESSONS) assert(placePage(ITEMS.find((it) => it.key === l.key)).includes(`href="../hangul.html#lesson-${l.n}"`), `${l.key}: no Hangul lesson link`);
assert(!placePage(ITEMS.find((it) => !LESSON[it.key])).includes('hangul.html#lesson-'), 'lesson link on a page with no lesson');
assert(/aria-controls="site-menu"[\s\S]*id="site-menu"/.test(topbar('all')) && topbar('all').includes('href="../hangul.html"'), 'top nav: menu button / Hangul link missing');
assert(hubPage().includes('href="../hangul.html"') && hubPage().includes('href="../favicon.svg"'), 'hub: Hangul link / favicon missing');

const out = [];
const write = (rel, html) => {
  fs.mkdirSync(path.dirname(path.join(ROOT, rel)), { recursive: true });
  fs.writeFileSync(path.join(ROOT, rel), html);
  out.push(rel);
};
for (const it of ITEMS) write(`places/${it.key}.html`, placePage(it));
for (const r of REGIONS) write(`regions/${r.key}.html`, regionPage(r));
write('places/index.html', hubPage());

const today = new Date().toISOString().slice(0, 10);
const locs = ['korea.html', 'heritage.html', 'postcard.html', 'hangul.html', 'places/', ...REGIONS.map((r) => `regions/${r.key}.html`), ...ITEMS.map((it) => `places/${it.key}.html`)];
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${locs.map((l) => `  <url><loc>${SITE}/${l}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`);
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
console.log(`wrote ${out.length} pages + sitemap.xml (${locs.length} urls) + robots.txt for ${SITE}`);
