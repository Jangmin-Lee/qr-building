#!/usr/bin/env node
// Generates crawlable static guide pages from data/heritage.js (Node standard library only):
//   places/<key>.html   one page per heritage item (live 3D ASCII model + visitor info)
//   regions/<key>.html  one page per region ("things to do in ...")
//   places/index.html   hub listing every place
//   <locale>/places/..., <locale>/regions/...   the same pages in ja, zh-hant, th (see LOCALES)
//   sitemap.xml (with xhtml:link hreflang alternates), robots.txt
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
const STATIC = ['korea.html', 'heritage.html', 'postcard.html'];
const BRAND = 'Korea in ASCII';
// One set of guide pages per locale: en at the root, the others under /<code>/, all hreflang-linked.
// UI copy and (non-English) place / region text: data/locales/<code>.json; en.json defines the keys.
const LOCALES = ['en', 'ja', 'zh-hant', 'th'].map((c) => ({ ...JSON.parse(fs.readFileSync(path.join(ROOT, `data/locales/${c}.json`), 'utf8')), dir: c === 'en' ? '' : `${c}/` }));
const EN = LOCALES[0];

const win = {};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'data/heritage.js'), 'utf8'), { window: win });
const { REGIONS, HERITAGE: ITEMS } = win;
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

// Draft directions (translated per place in data/locales), written from general knowledge: shown with a "to verify" tag until checked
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

// Commercial slots per region (copy in data/locales/<lang>.json as book_<slot>_title / _text). All placeholders: no partner IDs, no prices.
const BOOK = {
  tours: { partner: 'klook', icon: '[>>]' }, hotels: { partner: 'agoda', icon: '[==]' }, hanbok: { partner: 'kkday', icon: '[/\\]' },
  rail: { partner: 'klook', icon: '[==>' }, car: { partner: 'klook', icon: '[o-o]' }, esim: { partner: 'airalo', icon: '[((]' },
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
const abs = (L, rel) => `${SITE}/${L.dir}${rel}`; // rel: 'places/', 'places/<key>.html', 'regions/<key>.html'
const root = (L) => (L.dir ? '../../' : '../'); // from a generated page up to the site root (shared assets, korea.html)
const homeUrl = (L) => `${root(L)}korea.html${L === EN ? '' : `?lang=${L.koreaLang}`}`;
// display width the way search results truncate, roughly: CJK / Hangul / fullwidth count 2, Thai combining marks 0
const width = (s) => [...s].reduce((w, ch) => w + (/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/.test(ch) ? 0 : /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6]/.test(ch) ? 2 : 1), 0);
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

function titleFor(L, it) {
  const kind = kindOf(it.key), n = P(L, it).short, rn = R(L, regionOf(it)).name;
  const tail = t(L, `tail_${kind}`, { region: rn });
  const where = kind === 'object' || kind === 'culture' || n.includes(rn) ? '' : t(L, 'title_where', { region: rn });
  const f = (w, tl) => t(L, 'title_place', { name: n, where: w, tail: tl });
  // longest first: with brand, then without, then a shorter tail for long names
  const tries = [`${f(where, tail)} | ${BRAND}`, f(where, tail), f('', tail), f('', kind === 'object' ? tail : t(L, 'tail_short'))];
  return tries.find((x) => width(x) <= 70) || tries[tries.length - 1];
}
function descFor(L, it) {
  const intro = L === EN ? it.en.replace(/ A UNESCO World Heritage Site\.$/, it.unesco ? ' UNESCO World Heritage.' : '') : P(L, it).intro;
  return clip(t(L, kindOf(it.key) === 'object' ? 'desc_object' : 'desc_site', { intro, region: R(L, regionOf(it)).name }), 158);
}
const regionTitle = (L, r) => t(L, 'region_title', { region: R(L, r).name, n: itemsIn(r.key).length });
const regionDesc = (L, r) => clip(t(L, 'region_desc', { intro: R(L, r).intro, n: itemsIn(r.key).length, list: itemsIn(r.key).slice(0, 4).map((it) => P(L, it).short).join(t(L, 'list_sep')) }), 158);

// ---------------------------------------------------------------------------
// Shared page parts
// ---------------------------------------------------------------------------
function head(L, { rel, title, desc, image, type = 'website', color }) {
  const url = abs(L, rel);
  return `<!doctype html>
<html lang="${L.hreflang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${url}">
  ${LOCALES.map((l) => `<link rel="alternate" hreflang="${l.hreflang}" href="${abs(l, rel)}">`).join('\n  ')}
  <link rel="alternate" hreflang="x-default" href="${abs(EN, rel)}">
  <!-- hreflang TODO: ko, zh-Hans once translated (add data/locales/<code>.json and the code to LOCALES in scripts/build-pages.js) -->
  <meta name="theme-color" content="#05060a">
  <link rel="icon" href="data:,">
  <meta property="og:type" content="${type}">
  <meta property="og:site_name" content="${BRAND}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${image}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:locale" content="${L.ogLocale}">
  ${LOCALES.filter((l) => l !== L).map((l) => `<meta property="og:locale:alternate" content="${l.ogLocale}">`).join('\n  ')}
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

function topbar(L, active, rel) {
  const logo = 'KOREA'.split('').map((ch, i) => `<span style="color:${['#d9473a', '#3fa36a', '#3b7cc4', '#e8b23a', '#f2efe6'][i]}">${ch}</span>`).join('');
  return `
  <header class="top">
    <a class="logo" href="${homeUrl(L)}" aria-label="${BRAND}: ${esc(t(L, 'home'))}">${logo}<small> in ASCII</small></a>
    <nav class="regnav" aria-label="${esc(t(L, 'nav_regions'))}">
      ${REGIONS.map((r) => `<a href="../regions/${r.key}.html" style="--c:${COLOR[r.key]}"${active === r.key ? ' aria-current="page"' : ''}>${esc(R(L, r).name)}</a>`).join('\n      ')}
      <a href="../places/"${active === 'all' ? ' aria-current="page"' : ''}>${esc(t(L, 'all_places'))}</a>
      <a href="${root(L)}heritage.html">${esc(t(L, 'map3d'))}</a>
      <a class="pc" href="${root(L)}postcard.html">${esc(t(L, 'postcard'))}</a>
    </nav>
    <nav class="langs" aria-label="${esc(t(L, 'language'))}">
      ${LOCALES.map((l) => `<a href="${root(L)}${l.dir}${rel}" hreflang="${l.hreflang}" lang="${l.hreflang}"${l === L ? ' aria-current="true"' : ''}>${esc(l.label)}</a>`).join('\n      ')}
    </nav>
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

function card(L, it, i, withDesc) {
  const p = P(L, it);
  return `<li class="card">
          <a href="../places/${it.key}.html">
            <canvas class="thumb" data-model="${it.key}" width="320" height="240" aria-hidden="true"></canvas>
            <span class="num">${String(i + 1).padStart(2, '0')}${it.unesco ? ` · ${esc(t(L, 'unesco'))}` : ''}</span>
            <b>${esc(p.name)}</b>
            <span class="ko" lang="ko">${esc(it.nameKo)}</span>
            ${withDesc ? `<span class="cdesc">${esc(p.intro)}</span>` : ''}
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
      <a href="${root(L)}heritage.html">${esc(t(L, 'map3d_long'))}</a>
      <a href="${root(L)}postcard.html">${esc(t(L, 'postcard_long'))}</a>
      <a href="${homeUrl(L)}">${esc(t(L, 'home_link'))}</a>
    </nav>
    <p>${esc(t(L, 'foot_verify')).replace('{verify}', `<span class="verify">${esc(t(L, 'verify'))}</span>`)}</p>
    <p lang="ko">방문 정보는 확인이 필요한 초안입니다. 방문 전 VisitKorea 공식 페이지를 확인하세요.</p>
  </footer>
  <script src="${root(L)}heritage3d.js"></script>
  <script src="${root(L)}site.js"></script>
</body>
</html>
`;
}

// ---------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------
function placePage(L, it) {
  const r = regionOf(it), rn = R(L, r).name, p = P(L, it), list = itemsIn(r.key), idx = list.indexOf(it), kind = kindOf(it.key);
  const rel = `places/${it.key}.html`, url = abs(L, rel);
  const image = `${SITE}/og/${it.key}.jpg`;
  const museum = /Museum/.test(it.place);
  const entity = {
    '@context': 'https://schema.org',
    '@type': kind === 'object' ? 'VisualArtwork' : 'TouristAttraction',
    name: p.name, alternateName: L === EN ? it.nameKo : [it.nameEn, it.nameKo], description: p.intro, inLanguage: L.hreflang, url, image, sameAs: [it.url],
    ...(kind === 'object'
      ? { temporalCoverage: it.era, contentLocation: { '@type': 'Museum', name: it.place.replace(/, Seoul$/, ''), address: { '@type': 'PostalAddress', addressLocality: cityOf(it), addressCountry: 'KR' } } }
      : { address: { '@type': 'PostalAddress', addressLocality: cityOf(it), addressRegion: r.nameEn, addressCountry: 'KR' }, touristType: ['Cultural tourism', 'Heritage tourism'] }),
  };
  const facts = [
    ['f_hours', t(L, 'v_hours'), true],
    ['f_admission', t(L, 'v_admission'), true],
    ['f_closed', t(L, 'v_closed'), true],
    ['f_access', p.access, true],
    [museum ? 'f_where' : 'f_location', p.place, false],
    ['f_period', p.era, false],
  ];
  const taxiKo = TAXI[it.key] ? TAXI[it.key][0] : it.nameKo, taxiN = taxiName(L, it);
  const ko = encodeURIComponent(taxiKo);
  const others = list.filter((x) => x !== it);
  const faq = [
    [t(L, 'faq_ko_q', { name: p.short }), t(L, TAXI[it.key] ? 'faq_ko_a_taxi' : 'faq_ko_a', { ko: it.nameKo, taxi: taxiKo, taxiName: taxiN })],
    [t(L, 'faq_where_q', { name: p.short }), t(L, 'faq_where_a', { place: p.place, region: rn, access: p.access })],
    [t(L, 'faq_unesco_q', { name: p.short }), t(L, it.unesco ? 'faq_unesco_yes' : 'faq_unesco_no')],
    [t(L, 'faq_hours_q'), t(L, 'faq_hours_a')],
  ];
  return `${head(L, { rel, title: titleFor(L, it), desc: descFor(L, it), image, type: 'article', color: COLOR[r.key] })}
  ${topbar(L, r.key, rel)}
  <main id="main">
  ${crumbs(L, [[t(L, 'korea'), '../places/', abs(L, 'places/')], [rn, `../regions/${r.key}.html`, abs(L, `regions/${r.key}.html`)], [p.name, '', url]])}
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
        <p class="meta">${esc(p.era)} · ${esc(p.place)}</p>
        <p class="lede">${esc(p.intro)}</p>
        <p class="lede ko" lang="ko">${esc(it.ko)}</p>
        ${p.note ? `<p class="note">${esc(p.note)} <span lang="ko">${esc(it.noteKo || '')}</span></p>` : ''}
        <div class="cta">
          <a class="btn primary" href="#" rel="sponsored nofollow noopener" data-affiliate="klook" data-partner-id="PARTNER_ID_TODO" data-slot="hero:tours">${esc(t(L, kind === 'object' ? 'cta_museum_tours' : 'cta_tours'))} →</a>
          <a class="btn" href="${esc(it.url)}" target="_blank" rel="noopener" hreflang="en">${esc(t(L, 'official'))} ↗</a>
        </div>
      </div>
    </section>

    <section class="visit" aria-labelledby="visit-h">
      <p class="kicker">${esc(t(L, 'visit_kicker'))}</p>
      <h2 id="visit-h">${esc(t(L, 'visit_title'))}</h2>
      <dl class="facts">
        ${facts.map(([k, v, tv]) => `<div><dt>${esc(t(L, k))}${tv ? ` <span class="verify">${esc(t(L, 'verify'))}</span>` : ''}</dt><dd>${esc(v)}</dd></div>`).join('\n        ')}
      </dl>
    </section>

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

function regionPage(L, r) {
  const list = itemsIn(r.key), rel = `regions/${r.key}.html`, url = abs(L, rel), rr = R(L, r);
  const json = ld({
    '@context': 'https://schema.org', '@type': 'TouristDestination', name: rr.name, alternateName: L === EN ? r.nameKo : [r.nameEn, r.nameKo], description: rr.intro, inLanguage: L.hreflang, url,
    includesAttraction: list.map((it) => ({ '@type': 'TouristAttraction', name: P(L, it).name, url: abs(L, `places/${it.key}.html`) })),
  });
  const itemList = ld({ '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: list.map((it, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(L, `places/${it.key}.html`), name: P(L, it).name })) });
  const bookKeys = BOOK_BY_REGION[r.key].concat('esim').filter((k, i, a) => a.indexOf(k) === i).slice(0, 3);
  return `${head(L, { rel, title: regionTitle(L, r), desc: regionDesc(L, r), image: `${SITE}/og/region-${r.key}.jpg`, color: COLOR[r.key] })}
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

    <section class="nearby" id="list" aria-labelledby="list-h">
      <p class="kicker">${esc(t(L, 'top_n', { n: list.length }))}</p>
      <h2 id="list-h">${esc(t(L, 'region_list', { n: list.length, region: rr.name }))}</h2>
      <ol class="grid wide">
        ${list.map((x, i) => card(L, x, i, true)).join('\n        ')}
      </ol>
    </section>
${adSlot(L, `region-mid-${r.key}`)}
${bookBlock(L, { name: rr.name, near: rr.name, region: rr.name }, bookKeys, `region:${r.key}`)}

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

function hubPage(L) {
  const rel = 'places/';
  return `${head(L, { rel, title: t(L, 'hub_title', { n: ITEMS.length }), desc: clip(t(L, 'hub_desc'), 158), image: `${SITE}/og/region-seoul.jpg` })}
  ${topbar(L, 'all', rel)}
  <main id="main">
  ${crumbs(L, [[t(L, 'korea'), '', abs(L, rel)]])}
    <section class="hubhead">
      <p class="kicker">${esc(t(L, 'hub_kicker'))}</p>
      <h1>${esc(t(L, 'hub_h1', { n: ITEMS.length }))}</h1>
      <p class="lede">${esc(t(L, 'hub_lede'))}</p>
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

// ---------------------------------------------------------------------------
// Self-check, then write
// ---------------------------------------------------------------------------
const assert = require('assert');
const keys = new Set();
for (const it of ITEMS) {
  assert(!keys.has(it.key), `duplicate key ${it.key}`); keys.add(it.key);
  assert(regionOf(it), `${it.key}: unknown region ${it.region}`);
  assert(ACCESS[it.key], `${it.key}: no directions in ACCESS`);
  assert(new RegExp(`\\b${it.key}\\(\\)\\s*\\{`).test(models), `${it.key}: no model in heritage3d.js`);
}
for (const r of REGIONS) assert(COLOR[r.key] && BOOK_BY_REGION[r.key], `${r.key}: no colour / booking slots`);
assert.strictEqual(ro('경복궁'), '경복궁으로'); assert.strictEqual(ro('부산타워'), '부산타워로'); assert.strictEqual(ro('한라산'), '한라산으로');
assert.strictEqual(clip('one two three', 8), 'one two…');
assert.strictEqual(width('景福宮 Seoul'), 12); assert.strictEqual(width('พระราชวัง'), 8);
assert.strictEqual(clip('あいうえおかきくけこ、さしすせそ', 24), 'あいうえおかきくけこ…'); assert.strictEqual(clip('あいうえおかきくけこ', 9), 'あいうえ…');

// every locale has every key: the ui keys and {placeholders} of en.json, and text for every region, place and taxi stop
const holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
for (const L of LOCALES) {
  assert(L.code && L.hreflang && L.ogLocale && L.label && L.koreaLang, `${L.code}: locale meta missing`);
  assert.deepStrictEqual(Object.keys(L.ui).sort(), Object.keys(EN.ui).sort(), `${L.code}: ui keys differ from en.json`);
  for (const k in EN.ui) assert.strictEqual(holes(L.ui[k]), holes(EN.ui[k]), `${L.code}.ui.${k}: placeholders differ from en.json`);
  if (L === EN) continue;
  assert(/machine-assisted, needs native review/.test(L._comment), `${L.code}: review flag missing in _comment`);
  assert.deepStrictEqual(Object.keys(L.regions).sort(), Array.from(REGIONS, (r) => r.key).sort(), `${L.code}: regions differ`);
  for (const r of REGIONS) assert(L.regions[r.key].name && L.regions[r.key].intro, `${L.code}.regions.${r.key}: name / intro missing`);
  assert.deepStrictEqual(Object.keys(L.places).sort(), Array.from(ITEMS, (it) => it.key).sort(), `${L.code}: places differ`);
  for (const it of ITEMS) {
    const p = L.places[it.key], need = ['name', 'intro', 'era', 'place', 'access', ...(it.note ? ['note'] : []), ...(SHORT[it.key] ? ['short'] : [])];
    assert.deepStrictEqual(Object.keys(p).sort(), need.sort(), `${L.code}.places.${it.key}: keys`);
    for (const k of need) assert(p[k].trim(), `${L.code}.places.${it.key}.${k} empty`);
  }
  assert.deepStrictEqual(Object.keys(L.taxi).sort(), [...new Set(Object.values(TAXI).map((x) => x[1]))].sort(), `${L.code}: taxi names differ`);
}

const out = []; // [locale, rel, html]
for (const L of LOCALES) {
  for (const it of ITEMS) out.push([L, `places/${it.key}.html`, placePage(L, it)]);
  for (const r of REGIONS) out.push([L, `regions/${r.key}.html`, regionPage(L, r)]);
  out.push([L, 'places/', hubPage(L)]);
}
const pages = new Map(out.map(([L, rel, html]) => [abs(L, rel), html]));

// every page: title / description within search-result width, right lang + canonical, reciprocal hreflang, full switcher
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const alts = (html) => Object.fromEntries([...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)].map((m) => [m[1], m[2]]));
const allLangs = [...LOCALES.map((l) => l.hreflang), 'x-default'].sort();
for (const [L, rel, html] of out) {
  const url = abs(L, rel), a = alts(html);
  const title = unesc(html.match(/<title>([^<]*)<\/title>/)[1]), desc = unesc(html.match(/<meta name="description" content="([^"]*)">/)[1]);
  assert(width(title) <= 70, `${url}: title too wide (${width(title)}): ${title}`);
  assert(width(desc) <= 160, `${url}: description too wide (${width(desc)}): ${desc}`);
  assert(html.includes(`<html lang="${L.hreflang}">`) && html.includes(`<link rel="canonical" href="${url}">`), `${url}: lang / canonical`);
  assert.deepStrictEqual(Object.keys(a).sort(), allLangs, `${url}: hreflang set`);
  assert.strictEqual(a[L.hreflang], url, `${url}: hreflang self link`);
  assert.strictEqual(a['x-default'], abs(EN, rel), `${url}: x-default`);
  for (const u of Object.values(a)) {
    assert(pages.has(u), `${url}: hreflang to missing page ${u}`);
    assert.strictEqual(alts(pages.get(u))[L.hreflang], url, `${u} does not link back to ${url}`);
  }
  for (const l of LOCALES) assert(html.includes(`href="${root(L)}${l.dir}${rel}" hreflang="${l.hreflang}"`), `${url}: language switcher misses ${l.code}`);
  assert(!/\{\w+\}/.test(html.replace(/<script[\s\S]*?<\/script>/g, '')), `${url}: unfilled placeholder`);
}
for (const L of LOCALES) assert(pages.get(abs(L, `places/${ITEMS[0].key}.html`)).includes(`href="${root(L)}postcard.html?m=${ITEMS[0].key}#make"`), `${L.code}: place page postcard CTA missing`);

for (const [L, rel, html] of out) {
  const f = path.join(ROOT, L.dir, rel.endsWith('/') ? `${rel}index.html` : rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, html);
}

const today = new Date().toISOString().slice(0, 10);
const RELS = ['places/', ...REGIONS.map((r) => `regions/${r.key}.html`), ...ITEMS.map((it) => `places/${it.key}.html`)];
const xlinks = (rel) => [...LOCALES.map((l) => [l.hreflang, abs(l, rel)]), ['x-default', abs(EN, rel)]].map(([h, u]) => `\n    <xhtml:link rel="alternate" hreflang="${h}" href="${u}"/>`).join('');
const urls = [
  ...STATIC.map((f) => `  <url><loc>${SITE}/${f}</loc><lastmod>${today}</lastmod></url>`),
  ...RELS.flatMap((rel) => LOCALES.map((L) => `  <url><loc>${abs(L, rel)}</loc><lastmod>${today}</lastmod>${xlinks(rel)}\n  </url>`)),
];
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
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
  assert(html.includes(`<link rel="canonical" href="${SITE}/${f}">`), `${f}: no canonical link to stamp`);
  fs.writeFileSync(path.join(ROOT, f), html);
}
console.log(`wrote ${out.length} pages (${LOCALES.map((l) => l.code).join(', ')}) + sitemap.xml (${urls.length} urls) + robots.txt for ${SITE}`);
