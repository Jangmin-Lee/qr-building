// Seasonal guides: read by scripts/build-pages.js (seasons/*.html, "Best season" links) and by
// korea.js (the "now in Korea" banner, picked by month). Every date is a typical range written
// from general, widely known patterns; the pages label them "typical, varies by year".
// picks: [item key, typical timing, one-line why]. fx: particle kind in heritage3d.js (Heritage3D.fx).
window.SEASONS = [
  {
    key: 'spring-blossom', months: [3, 4, 5], name: 'Spring', icon: '*', fx: 'petals', model: 'bulguksa', color: '#f08fae',
    title: 'Korea Cherry Blossom Guide: When & Where to See Spring Flowers',
    h1: 'Korea in spring: cherry blossoms, canola & lanterns',
    desc: 'When Korea\'s cherry blossoms and canola flowers bloom (typical ranges), and the heritage sights in Seoul, Gyeongju, Busan and Jeju that shine in spring.',
    lede: 'Blossoms move up the peninsula from south to north: Jeju first, then Gyeongju and Busan, then Seoul. Palace courtyards, temple approaches and royal tombs are at their prettiest, and lanterns follow for Buddha\'s Birthday.',
    timing: [
      ['Canola flowers, Jeju', 'March – April'],
      ['Cherry blossoms, Jeju', 'late March – early April'],
      ['Cherry blossoms, Gyeongju & Busan', 'late March – early April'],
      ['Cherry blossoms, Seoul', 'early – mid April'],
      ['Buddha\'s Birthday lanterns', 'late April – May (lunar date)'],
    ],
    picks: [
      ['daereungwon', 'late Mar – early Apr', 'The stone-wall lane beside the royal mounds is one of Gyeongju\'s best-known cherry blossom walks.'],
      ['bulguksa', 'early Apr', 'Cherry trees line the way up to the temple; lanterns are hung for Buddha\'s Birthday a few weeks later.'],
      ['cheomseongdae', 'Apr', 'The flower fields around the observatory turn yellow with canola in spring.'],
      ['seongsan', 'Mar – Apr', 'Yellow canola fields below the crater are one of Jeju\'s classic spring views.'],
      ['gyeongbokgung', 'Apr', 'Blossoming trees around the palace courtyards and pond pavilions make it a classic spring visit.'],
      ['changdeokgung', 'Apr – May', 'The rear garden, laid out around ponds and pavilions, is fresh green and in flower. Entry is by timed ticket and slots sell out, so book ahead.'],
      ['beomeosa', 'late Apr – May', 'A wisteria grove in the valley near the temple blooms purple in late spring.'],
      ['yonggungsa', 'Apr – May', 'Lanterns are strung over the seaside temple for Buddha\'s Birthday.'],
      ['hallasan', 'late May – early Jun', 'Royal azaleas colour the upper slopes of the mountain at the end of spring.'],
    ],
    book: ['blossom', 'hanbok', 'esim'],
    faq: [
      ['When is cherry blossom season in Korea?', 'Typically from late March to mid April, moving from south to north: Jeju first, then Gyeongju and Busan, then Seoul. Exact dates change every year with the weather, so check a current blossom forecast a couple of weeks before you travel.'],
      ['Where can I see cherry blossoms and heritage together?', 'In Gyeongju, along the lane beside Daereungwon and on the way up to Bulguksa; in Seoul, around the palaces. On Jeju, canola flowers below Seongsan Ilchulbong are the classic spring scene.'],
    ],
    banner: {
      en: ['Spring in Korea', 'Cherry blossoms move from Jeju to Seoul.'],
      ja: ['韓国の春', '桜は済州からソウルへと北上します。'],
      zh: ['韩国的春天', '樱花从济州一路开到首尔。'],
      'zh-hant': ['韓國的春天', '櫻花從濟州一路開到首爾。'],
      th: ['ฤดูใบไม้ผลิในเกาหลี', 'ซากุระบานไล่จากเชจูขึ้นไปถึงโซล'],
      ko: ['한국의 봄', '벚꽃이 제주에서 서울로 올라옵니다.'],
    },
  },
  {
    key: 'summer', months: [6, 7, 8], name: 'Summer', icon: '/', fx: 'rain', model: 'gwangan', color: '#4fb27a',
    title: 'Korea in Summer: Beaches, Night Views & Rainy-Season Tips',
    h1: 'Korea in summer: sea, night lights & cool escapes',
    desc: 'Korea in summer: the rainy season and beach season (typical ranges), cool caves, waterfalls and museums, and the best night views in Busan and Gyeongju.',
    lede: 'Summer is hot and humid, with a rainy season early on. Plan the sea and the night views for evenings, and keep a cave, a waterfall or a museum for the hottest or wettest hours.',
    timing: [
      ['Rainy season (jangma)', 'late June – late July'],
      ['Beach season, Busan', 'July – August'],
      ['Hottest weeks', 'late July – mid August'],
      ['Typhoon risk', 'August – September'],
    ],
    picks: [
      ['gwangan', 'Jul – Aug', 'Gwangalli Beach sits right in front of the bridge, which is lit in changing colours every night.'],
      ['seongsan', 'Jun – Aug', 'Summer sunrises come early, and the climb to the crater rim is coolest at dawn.'],
      ['jeongbang', 'Jun – Sep', 'A waterfall that drops straight into the sea: cool spray on a hot day.'],
      ['manjanggul', 'all year', 'The lava tube stays cool all year round, a natural escape from the summer heat. Bring a layer.'],
      ['jusangjeolli', 'Jun – Sep', 'Waves break over the hexagonal basalt columns; a short coastal stop near the Jungmun resort area.'],
      ['wolji', 'Jul – Aug', 'Long evenings suit the pond\'s famous night view, and the lotus fields nearby bloom in midsummer.'],
      ['pensive', 'rainy days', 'The National Museum of Korea is a cool, dry place to spend a rainy afternoon; start in the Room of Quiet Contemplation.'],
      ['busantower', 'evenings', 'Watch the port lights come on from the hilltop park once the heat drops.'],
    ],
    book: ['night', 'car', 'esim'],
    faq: [
      ['Is summer a good time to visit Korea?', 'It can be, if you plan around the weather. It is hot and humid, and the rainy season (jangma) typically runs from late June to late July. Keep museums and caves for rainy hours and the sea, beaches and night views for the evenings.'],
      ['Do typhoons affect travel in Korea?', 'Typhoons can reach Korea in late summer, typically August to September, mostly on Jeju and the south coast. Flights and ferries may be cancelled, so check the forecast and keep plans flexible.'],
    ],
    banner: {
      en: ['Summer in Korea', 'Beaches, night views and cool caves.'],
      ja: ['韓国の夏', 'ビーチ、夜景、ひんやりした洞窟。'],
      zh: ['韩国的夏天', '海滩、夜景和凉爽的熔岩洞。'],
      'zh-hant': ['韓國的夏天', '海灘、夜景和涼爽的熔岩洞。'],
      th: ['ฤดูร้อนในเกาหลี', 'ชายหาด วิวกลางคืน และถ้ำลาวาเย็นสบาย'],
      ko: ['한국의 여름', '바다와 야경, 시원한 동굴.'],
    },
  },
  {
    key: 'autumn-foliage', months: [9, 10, 11], name: 'Autumn', icon: '&', fx: 'leaves', model: 'changdeokgung', color: '#e0612f',
    title: 'Korea Autumn Foliage Guide: When & Where to See Fall Colours',
    h1: 'Korea in autumn: maple leaves over palaces & temples',
    desc: 'When Korea\'s autumn leaves turn (typical ranges), and the palaces, temples and mountains in Seoul, Gyeongju, Busan and Jeju with the best fall colours.',
    lede: 'Clear skies and red maples: the colours start on the high mountains and move down into the cities. Palace gardens in Seoul and the temples of Gyeongju are the classic heritage-and-foliage pairings.',
    timing: [
      ['Pink muhly & silver grass', 'September – November'],
      ['First colours, high mountains', 'early – mid October'],
      ['Foliage peak, Seoul', 'late October – mid November'],
      ['Foliage peak, Gyeongju', 'late October – mid November'],
    ],
    picks: [
      ['bulguksa', 'late Oct – mid Nov', 'One of Korea\'s classic maple scenes: red leaves around the temple\'s stone terraces and stairways.'],
      ['changdeokgung', 'late Oct – mid Nov', 'The rear garden is one of Seoul\'s most famous autumn-colour walks. Entry is by timed ticket and slots sell out, so book ahead.'],
      ['gyeongbokgung', 'late Oct – mid Nov', 'Maples and ginkgo frame the palace roofs under clear autumn skies.'],
      ['seokguram', 'late Oct – early Nov', 'The way up to the grotto runs through the autumn woods of Tohamsan.'],
      ['cheomseongdae', 'Sep – Oct', 'Pink muhly grass and autumn flowers fill the fields around the observatory.'],
      ['daereungwon', 'late Oct – mid Nov', 'Trees around the grassy royal mounds turn gold and red.'],
      ['hallasan', 'early – mid Oct', 'Colours start high on the mountain, earlier than in the cities below.'],
      ['beomeosa', 'late Oct – mid Nov', 'The temple sits on the forested slopes of Geumjeongsan, a popular autumn hike.'],
      ['gwangan', 'autumn (date varies)', 'Busan\'s big fireworks festival is usually staged over the bridge in autumn.'],
    ],
    book: ['foliage', 'hanbok', 'esim'],
    faq: [
      ['When is autumn foliage season in Korea?', 'Colours typically start on the high mountains in early to mid October and reach Seoul and Gyeongju from late October to mid November. Timing varies by year; check a foliage forecast closer to your trip.'],
      ['Where are the best autumn colours with heritage?', 'Bulguksa and the road to Seokguram in Gyeongju, the rear garden of Changdeokgung and the grounds of Gyeongbokgung in Seoul, and Beomeosa on Geumjeongsan in Busan.'],
    ],
    banner: {
      en: ['Autumn in Korea', 'Maple leaves over palaces and temples.'],
      ja: ['韓国の秋', '宮殿と寺を彩る紅葉。'],
      zh: ['韩国的秋天', '宫殿与寺庙的红叶季。'],
      'zh-hant': ['韓國的秋天', '宮殿與寺廟的紅葉季。'],
      th: ['ฤดูใบไม้ร่วงในเกาหลี', 'ใบเมเปิลแดงเหนือพระราชวังและวัด'],
      ko: ['한국의 가을', '궁궐과 사찰을 물들이는 단풍.'],
    },
  },
  {
    key: 'winter', months: [12, 1, 2], name: 'Winter', icon: '*', fx: 'snow', model: 'hallasan', color: '#9cc7ee',
    title: 'Korea in Winter: Snow, New Year Sunrise & Warm Escapes',
    h1: 'Korea in winter: snow on Hallasan & the first sunrise',
    desc: 'Visiting Korea in winter: snow on Hallasan, New Year sunrise spots, milder Busan and warm museums, with typical timing for snow, tangerines and Lunar New Year.',
    lede: 'Cold, dry and clear. Snow settles on Hallasan and, some days, on Seoul\'s palace roofs; the first sunrise of the year draws crowds to the east-facing coast; Busan stays milder than the capital.',
    timing: [
      ['Coldest month', 'January'],
      ['Snow on Hallasan', 'December – March'],
      ['First sunrise of the year', '31 December – 1 January'],
      ['Jeju tangerine season', 'November – February'],
      ['Lunar New Year (Seollal)', 'late January or February'],
    ],
    picks: [
      ['hallasan', 'Dec – Mar', 'Snow on South Korea\'s highest peak. Winter hikes need crampons, and the two summit trails (Seongpanak, Gwaneumsa) require an advance reservation.'],
      ['seongsan', '31 Dec – 1 Jan', 'A favourite place to greet the first sunrise of the year, from the crater by the sea.'],
      ['yonggungsa', '1 Jan', 'The east-facing seaside temple is a popular spot for New Year\'s Day sunrise.'],
      ['gyeongbokgung', 'Dec – Feb', 'Snow on the palace roofs is a rare and prized photo; crisp, clear days in between.'],
      ['gamcheon', 'Dec – Feb', 'Busan is usually milder than Seoul in winter, which makes the hillside alleys easier to walk.'],
      ['wolji', 'Dec – Feb', 'The pond\'s night view, with fewer crowds than in the warmer months. Dress warmly.'],
      ['crown', 'all winter', 'Warm indoor time at the Gyeongju National Museum. Which Silla crowns are on show changes, so check before you go; closed 1 January and on Seollal day.'],
      ['moonjar', 'all winter', 'Seoul\'s museums are warm refuges on the coldest days. The National Museum of Korea closes on 1 January and Seollal day; its permanent galleries also close on the first Monday of December.'],
    ],
    book: ['ski', 'esim', 'car'],
    faq: [
      ['Does it snow in Korea?', 'Seoul has cold, dry winters with some snow. Hallasan on Jeju is usually snow-covered in mid-winter, while Busan and the south coast are milder and see little snow.'],
      ['Can I hike Hallasan in winter?', 'Many people do, but you need winter gear such as crampons, and trails can close in bad weather. The two summit trails, Seongpanak and Gwaneumsa, require an advance reservation at visithalla.jeju.go.kr, and winter entry cut-offs are earlier; check the official Hallasan National Park site before you go.'],
    ],
    banner: {
      en: ['Winter in Korea', 'Snow on Hallasan and the first sunrise.'],
      ja: ['韓国の冬', '漢拏山の雪と初日の出。'],
      zh: ['韩国的冬天', '汉拿山的雪与新年日出。'],
      'zh-hant': ['韓國的冬天', '漢拏山的雪與新年日出。'],
      th: ['ฤดูหนาวในเกาหลี', 'หิมะบนฮัลลาซานและพระอาทิตย์ขึ้นวันปีใหม่'],
      ko: ['한국의 겨울', '한라산의 눈과 새해 첫 일출.'],
    },
  },
];
// One line per month for the mini calendar on every season page (typical, varies by year).
window.MONTHS = [
  ['Jan', 'Coldest month. Snow on Hallasan; New Year sunrise trips.'],
  ['Feb', 'Still cold. Lunar New Year falls in late Jan or Feb; some shops close.'],
  ['Mar', 'Canola flowers on Jeju; first cherry blossoms in the far south.'],
  ['Apr', 'Cherry blossoms move north: Gyeongju and Busan, then Seoul.'],
  ['May', 'Fresh green and azaleas; Buddha\'s Birthday lanterns (lunar date).'],
  ['Jun', 'Warm and humid; the rainy season usually starts late in the month.'],
  ['Jul', 'Rainy season, then heat. Beach season begins.'],
  ['Aug', 'Hottest weeks; beach season peaks; typhoons possible.'],
  ['Sep', 'Still warm; Chuseok holiday falls in Sep or Oct and travel is busy.'],
  ['Oct', 'Clear skies; autumn colours start on the high mountains.'],
  ['Nov', 'Foliage peaks in Seoul and Gyeongju; Jeju tangerine season begins.'],
  ['Dec', 'Cold sets in; first snow; winter lights in the cities.'],
];
// Trip finder (korea.html, korea.js) and "Start here" (region pages, scripts/build-pages.js): up to n places in a
// region, ranked: this month's season picks first (pick order), then places picked in more seasons, then UNESCO
// sites, then data order. month null: no season ("Start here"). why: 'season' | 'unesco' | ''.
window.tripPicks = (items, seasons, region, month, n = 4) => {
  const s = month && seasons.find((x) => x.months.includes(month));
  const picked = s ? s.picks.map((p) => p[0]) : [];
  const score = (it) => (picked.includes(it.key) ? picked.indexOf(it.key) : 100 - 10 * seasons.filter((x) => x.picks.some((p) => p[0] === it.key)).length + (it.unesco ? 0 : 5));
  return items.map((it, i) => [it, score(it) * 1000 + i]).filter(([it]) => it.region === region).sort((a, b) => a[1] - b[1]).slice(0, n)
    .map(([it]) => ({ it, why: picked.includes(it.key) ? 'season' : it.unesco ? 'unesco' : '' }));
};
// does any season pick a place in this region? If not, the finder's month changes nothing: korea.js hides it
window.hasSeasonPicks = (items, seasons, region) => seasons.some((s) => s.picks.some((p) => items.some((it) => it.key === p[0] && it.region === region)));
