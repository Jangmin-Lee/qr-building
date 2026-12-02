// Builds data/heritage-data.js for heritage.html:
//   1. downloads each heritage image from Wikimedia Commons into .cache/heritage/
//   2. converts it into an RGB character grid
//
//   node scripts/build-heritage.js
//
// Every QR points to the place's page on VisitKorea (Korea Tourism Organization, English).
// Objects held in museums link to the museum's VisitKorea page.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.join(__dirname, '..');
const CACHE = path.join(ROOT, '.cache', 'heritage');
const UA = 'qr-building-artworks/0.1 (build script)';
const VK = (id) => `https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=${id}`;
const CELL_BUDGET = 8000;
const CELL_ASPECT = 0.59;

const VISITKOREA = {
  gyeongbokgung: VK(87740), changdeokgung: VK(94399), jongmyo: VK(94412), sungnyemun: VK(111038),
  hwaseong: VK(94415), bulguksa: VK(94395), seokguram: VK(94436), cheomseongdae: VK(94442),
  haeinsa: VK(111156), hahoe: VK(111087), nmk: VK(83891), gyeongjuMuseum: VK(111324),
  kansong: VK(97542), buyeoMuseum: VK(111441),
};

const HERITAGE = [
  {
    key: 'gyeongbokgung', nameEn: 'Gyeongbokgung Palace', nameKo: '경복궁', era: 'Joseon, 1395', place: 'Seoul', placeKo: '서울',
    en: 'The main royal palace of the Joseon dynasty. Its throne hall, Geunjeongjeon, is where kings held state ceremonies.',
    ko: '조선 왕조의 법궁. 근정전은 왕이 나라의 큰 의식을 치르던 정전입니다.',
    file: 'Gyeongbokgung(palace) Geunjeongjeon(hall).jpg', url: VISITKOREA.gyeongbokgung, art: 'art/heritage/gyeongbokgung.svg',
  },
  {
    key: 'changdeokgung', nameEn: 'Changdeokgung Palace', nameKo: '창덕궁', era: 'Joseon, 1405', place: 'Seoul', placeKo: '서울', unesco: true,
    en: 'A palace built to follow the shape of the land, with a secret rear garden. A UNESCO World Heritage Site.',
    ko: '자연 지형을 따라 지은 궁궐로, 아름다운 후원이 있습니다. 유네스코 세계유산.',
    file: 'Injeongjeon Hall 01.jpg', url: VISITKOREA.changdeokgung,
  },
  {
    key: 'jongmyo', nameEn: 'Jongmyo Shrine', nameKo: '종묘', era: 'Joseon, 1395', place: 'Seoul', placeKo: '서울', unesco: true,
    en: 'The royal ancestral shrine of Joseon, where memorial rites for kings and queens are still held. A UNESCO World Heritage Site.',
    ko: '조선 왕과 왕비의 신주를 모신 사당으로, 지금도 종묘제례가 이어집니다. 유네스코 세계유산.',
    file: 'Jeongjeon, Jongmyo (Autumn, 2012).jpg', url: VISITKOREA.jongmyo,
  },
  {
    key: 'sungnyemun', nameEn: 'Sungnyemun Gate', nameKo: '숭례문', era: 'Joseon, 1398', place: 'Seoul', placeKo: '서울',
    en: "The south gate of Seoul's old city wall, also called Namdaemun. Restored in 2013 after a fire in 2008.",
    ko: '한양도성의 남쪽 정문, 남대문. 2008년 화재 후 2013년에 복구되었습니다.',
    file: 'Sungnyemun Gate, front, 2013.jpg', url: VISITKOREA.sungnyemun,
  },
  {
    key: 'hwaseong', nameEn: 'Suwon Hwaseong Fortress', nameKo: '수원 화성', era: 'Joseon, 1796', place: 'Suwon', placeKo: '수원', unesco: true,
    en: 'A 5.7 km fortress built by King Jeongjo, combining Eastern and Western engineering. A UNESCO World Heritage Site.',
    ko: '정조가 쌓은 약 5.7km의 성곽으로, 동서양의 축성 기술이 어우러졌습니다. 유네스코 세계유산.',
    file: 'The Wall and a Watchtower of Suwon Hwasung.jpg', url: VISITKOREA.hwaseong, art: 'art/heritage/hwaseong.svg',
  },
  {
    key: 'bulguksa', nameEn: 'Dabotap Pagoda, Bulguksa Temple', nameKo: '불국사 다보탑', era: 'Unified Silla, 8th century', place: 'Gyeongju', placeKo: '경주', unesco: true,
    en: 'An intricate stone pagoda at Bulguksa, the Silla temple meant to be the Buddha’s land on earth. A UNESCO World Heritage Site.',
    ko: '부처의 나라를 이 땅에 구현하려 한 불국사의 정교한 석탑. 유네스코 세계유산.',
    file: 'Dabotap Pagoda 01.jpg', url: VISITKOREA.bulguksa,
  },
  {
    key: 'seokguram', nameEn: 'Seokguram Grotto', nameKo: '석굴암', era: 'Unified Silla, 8th century', place: 'Gyeongju', placeKo: '경주', unesco: true,
    en: 'A man-made granite cave temple whose seated Buddha faces the East Sea. A UNESCO World Heritage Site.',
    ko: '화강암으로 쌓은 인공 석굴 사원. 본존불이 동해를 바라보고 있습니다. 유네스코 세계유산.',
    file: 'Front view of Buddha at Seokguram.jpg', url: VISITKOREA.seokguram,
  },
  {
    key: 'cheomseongdae', nameEn: 'Cheomseongdae Observatory', nameKo: '첨성대', era: 'Silla, 7th century', place: 'Gyeongju', placeKo: '경주',
    en: 'Built under Queen Seondeok, it is the oldest surviving astronomical observatory in East Asia.',
    ko: '선덕여왕 때 세운, 동아시아에서 현존하는 가장 오래된 천문대입니다.',
    file: 'Cheomseongdae Observatory 01.jpg', url: VISITKOREA.cheomseongdae,
  },
  {
    key: 'haeinsa', nameEn: 'Janggyeong Panjeon, Haeinsa Temple', nameKo: '해인사 장경판전', era: 'Joseon, 15th century', place: 'Hapcheon', placeKo: '합천', unesco: true,
    en: 'The halls that have kept the 80,000 woodblocks of the Tripitaka Koreana safe for centuries. A UNESCO World Heritage Site.',
    ko: '팔만대장경 목판을 수백 년 동안 온전히 지켜 온 보관 건물. 유네스코 세계유산.',
    file: '20170812.해인사 장경판전(Haeinsa Janggyeong Panjeon).01.jpg', url: VISITKOREA.haeinsa,
  },
  {
    key: 'hahoe', nameEn: 'Andong Hahoe Village', nameKo: '안동 하회마을', era: 'Joseon', place: 'Andong', placeKo: '안동', unesco: true,
    en: 'A clan village where a river bends around tiled and thatched houses; home of the Hahoe mask dance. A UNESCO World Heritage Site.',
    ko: '강이 마을을 휘감아 도는 씨족 마을로, 하회별신굿탈놀이의 고장입니다. 유네스코 세계유산.',
    file: 'Hahoe Folk Village 03.jpg', url: VISITKOREA.hahoe,
  },
  {
    key: 'pensive', nameEn: 'Gilt-bronze Pensive Bodhisattva', nameKo: '금동 반가사유상', era: 'Three Kingdoms, 6th–7th century', place: 'National Museum of Korea, Seoul', placeKo: '국립중앙박물관, 서울',
    en: 'A bodhisattva lost in thought with a faint smile. Two national treasures are shown together in the museum’s "Room of Quiet Contemplation".',
    ko: '옅은 미소를 띤 채 사유에 잠긴 보살상. 국보 두 점이 ‘사유의 방’에 함께 전시됩니다.',
    file: 'Pensive Bodhisattva 01.jpg', url: VISITKOREA.nmk,
  },
  {
    key: 'crown', nameEn: 'Gold Crown of Silla', nameKo: '신라 금관', era: 'Silla, 5th–6th century', place: 'Gyeongju National Museum', placeKo: '국립경주박물관',
    en: 'Gold crowns with tree- and antler-shaped uprights and jade ornaments, found in the royal tombs of Gyeongju.',
    ko: '나뭇가지와 사슴뿔 모양 장식에 곱은옥을 단 금관으로, 경주의 왕릉에서 출토되었습니다.',
    file: 'Gold crown from Cheonmachong.jpg', url: VISITKOREA.gyeongjuMuseum,
  },
  {
    key: 'celadon', nameEn: 'Celadon Incense Burner with Openwork Design', nameKo: '청자 투각 칠보무늬 향로', era: 'Goryeo, 12th century', place: 'National Museum of Korea, Seoul', placeKo: '국립중앙박물관, 서울',
    en: 'Goryeo celadon, prized for its jade-green glaze. A pierced sphere sits on a lotus held up by three little rabbits.',
    ko: '비취색 유약으로 이름난 고려청자. 세 마리 토끼가 받친 연꽃 위에 구멍을 뚫은 둥근 뚜껑이 얹혀 있습니다.',
    file: 'Korea - Seoul - National Museum - Incense Burner 0252-06a.jpg', url: VISITKOREA.nmk,
  },
  {
    key: 'moonjar', nameEn: 'White Porcelain Moon Jar', nameKo: '백자 달항아리', era: 'Joseon, 17th–18th century', place: 'National Museum of Korea, Seoul', placeKo: '국립중앙박물관, 서울',
    en: 'A large, softly uneven white jar named for its resemblance to the full moon; a symbol of Joseon simplicity.',
    ko: '보름달을 닮은 넉넉하고 은은한 백자 항아리로, 조선의 소박한 미를 상징합니다.',
    file: '백자 달항아리(보물 제1437호).jpg', url: VISITKOREA.nmk, art: 'art/heritage/moonjar.svg',
  },
  {
    key: 'hunminjeongeum', nameEn: 'Hunminjeongeum Haerye', nameKo: '훈민정음 해례본', era: 'Joseon, 1446', place: 'Kansong Art Museum, Seoul', placeKo: '간송미술관, 서울',
    en: 'The book in which King Sejong introduced and explained Hangeul, the Korean alphabet. UNESCO Memory of the World.',
    ko: '세종이 한글을 반포하며 그 원리를 풀이한 책. 유네스코 세계기록유산.',
    file: 'Hunminjeongeum Haerye 03.jpg', url: VISITKOREA.kansong,
  },
  {
    key: 'incense', nameEn: 'Gilt-bronze Incense Burner of Baekje', nameKo: '백제 금동대향로', era: 'Baekje, 6th–7th century', place: 'Buyeo National Museum', placeKo: '국립부여박물관',
    en: 'A phoenix tops a lid of mountains filled with musicians and animals. Unearthed in 1993 in Buyeo.',
    ko: '봉황이 앉은 뚜껑에 산과 악사, 동물이 새겨진 향로. 1993년 부여에서 출토되었습니다.',
    file: '백제 금동대향로.jpg', url: VISITKOREA.buyeoMuseum,
  },
  {
    key: 'bell', nameEn: 'Sacred Bell of King Seongdeok', nameKo: '성덕대왕신종', era: 'Unified Silla, 771', place: 'Gyeongju National Museum', placeKo: '국립경주박물관',
    en: 'A bronze bell over 3.6 m tall, famous for its long, resonant tone. Also known as the Emille Bell.',
    ko: '높이 3.6m가 넘는 청동 종으로, 길고 깊은 울림으로 유명합니다. ‘에밀레종’이라고도 불립니다.',
    file: 'Bell of King Seongdeok.jpg', url: VISITKOREA.gyeongjuMuseum,
  },
  {
    key: 'inwang', nameEn: 'Inwangjesaekdo', nameKo: '인왕제색도', era: 'Jeong Seon, 1751', place: 'National Museum of Korea, Seoul', placeKo: '국립중앙박물관, 서울',
    en: 'Mount Inwang clearing after rain, painted by Jeong Seon, master of "true-view" landscapes of real Korean scenery.',
    ko: '비 갠 뒤의 인왕산을 그린 정선의 대표작. 우리 산천을 직접 보고 그린 진경산수화입니다.',
    file: 'Inwangjesaekdo.jpg', url: VISITKOREA.nmk, note: 'Shown in rotation, not on permanent display.', noteKo: '상설 전시가 아니라 교체 전시됩니다.',
  },
  {
    key: 'ssireum', nameEn: 'Ssireum (Wrestling)', nameKo: '씨름', era: 'Kim Hong-do, 18th century', place: 'National Museum of Korea, Seoul', placeKo: '국립중앙박물관, 서울',
    en: 'A lively scene of a wrestling match and its crowd, from Kim Hong-do’s album of everyday Joseon life.',
    ko: '씨름판과 구경꾼을 생생하게 담은 김홍도 풍속화첩의 한 장면입니다.',
    file: 'Danwon Ssireum.jpg', url: VISITKOREA.nmk, note: 'Shown in rotation, not on permanent display.', noteKo: '상설 전시가 아니라 교체 전시됩니다.',
  },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (res.ok) return res;
    if (res.status !== 429 && res.status < 500) throw new Error(`HTTP ${res.status} ${url}`);
    await sleep(Math.min(60000, Number(res.headers.get('retry-after')) * 1000 || 5000 * 2 ** attempt));
  }
  throw new Error(`gave up: ${url}`);
}

async function commonsInfo(file) {
  const u = 'https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({
    action: 'query', format: 'json', formatversion: '2', titles: `File:${file}`, prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: '960',
  });
  const page = (await (await get(u)).json()).query.pages[0];
  if (!page.imageinfo) throw new Error(`not on Commons: ${file}`);
  const ii = page.imageinfo[0];
  const m = ii.extmetadata || {};
  const strip = (s) => (s || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  return { page: ii.descriptionurl, thumb: ii.thumburl, license: strip(m.LicenseShortName?.value), credit: strip(m.Artist?.value).slice(0, 160) };
}

// flat = our own SVG illustration: more, smaller cells and a clean empty background
async function grid(file, flat = false) {
  const img = sharp(file).flatten({ background: '#000000' });
  const { width, height } = await img.metadata();
  const ratio = (height / width) * CELL_ASPECT;
  const budget = flat ? CELL_BUDGET * 2.5 : CELL_BUDGET;
  const cols = Math.max(40, Math.min(flat ? 280 : 170, Math.round(Math.sqrt(budget / ratio))));
  const rows = Math.max(24, Math.min(flat ? 220 : 140, Math.round(cols * ratio)));
  const data = await img.resize(cols, rows, { fit: 'fill', kernel: 'lanczos3' }).removeAlpha().raw().toBuffer();
  return { c: cols, r: rows, d: data.toString('base64'), ...(flat && { flat: true }) };
}

(async () => {
  fs.mkdirSync(CACHE, { recursive: true });
  const metaPath = path.join(CACHE, 'meta.json');
  const meta = fs.existsSync(metaPath) ? JSON.parse(fs.readFileSync(metaPath, 'utf8')) : {};
  const items = [];
  for (const h of HERITAGE) {
    if (h.art) {
      const { file, art, ...rest } = h;
      items.push({ ...rest, image: { file: path.basename(art), page: art, license: 'Original illustration', credit: 'qr-building' }, grid: await grid(path.join(ROOT, art), true) });
      console.log(`${h.key.padEnd(15)} illustration   ${art}`);
      continue;
    }
    let info = meta[h.key];
    const imgPath = path.join(CACHE, `${h.key}.img`);
    if (!info || info.file !== h.file || !fs.existsSync(imgPath)) {
      info = { file: h.file, ...(await commonsInfo(h.file)) };
      fs.writeFileSync(imgPath, Buffer.from(await (await get(info.thumb)).arrayBuffer()));
      meta[h.key] = info;
      fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2));
      await sleep(1500);
    }
    const { file, ...rest } = h;
    items.push({ ...rest, image: { file, page: info.page, license: info.license, credit: info.credit }, grid: await grid(imgPath) });
    console.log(`${h.key.padEnd(15)} ${info.license.padEnd(14)} ${h.file}`);
  }
  const js = `// Generated by scripts/build-heritage.js — do not edit by hand.\nwindow.HERITAGE = ${JSON.stringify(items)};\n`;
  fs.writeFileSync(path.join(ROOT, 'data', 'heritage-data.js'), js);
  console.log(`${items.length} items, ${(js.length / 1024).toFixed(0)} KB`);
})();
