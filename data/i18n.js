// Copy for the landing page (korea.html) in EN / JA / ZH-Hans / KO.
// Item names, eras and lines for EN and KO come from data/heritage.js; JA and ZH are only given
// here for the featured items the story walks through (others fall back to English).
// shortcut: JA/ZH were written without native review; have a native editor check before launch.
window.I18N = {
  langs: [['en', 'EN'], ['ja', '日本語'], ['zh', '简体中文'], ['ko', '한국어']],

  ui: {
    en: {
      title: 'Korea in ASCII — 52 Korean treasures as living 3D text art',
      skip: 'Skip to the story',
      nav_story: 'Journey', nav_collection: 'Collection', nav_atlas: 'Atlas', nav_guide: 'Guide', nav_postcard: 'Postcard', nav_seasons: 'Seasons', season_cta: 'Season guide', nav_hangul: 'Learn Hangul', nav_menu: 'Menu', guide: 'Visitor guide', region_guide: 'Travel guide: all {n} places', share_card: 'Make your name postcard',
      presented: 'Presented by',
      hero_eyebrow: 'An interactive atlas · 7 regions · 52 treasures',
      hero_title: 'Korea,<br><em>drawn in text.</em>',
      hero_lead: 'Palaces, pagodas and a volcanic island, rebuilt as rotating 3D sculptures made only of characters. Scroll to travel from Seoul to Jeju.',
      hero_cta: 'Start the journey', hero_cta2: 'Open the atlas',
      live: 'Live render', glyphs: 'glyphs',
      intro_kicker: 'The route', intro_title: 'One peninsula.<br>Seven chapters.',
      intro_body: 'From the royal capital in the north-west to the volcano in the southern sea, every model you see is drawn live in your browser, one character at a time.',
      chapter: 'Chapter {n}', visit: 'Plan a visit on VisitKorea', atlas_region: 'All 10 places in the atlas', unesco: 'UNESCO',
      coll_kicker: 'The collection', coll_title: 'Fifty-two treasures.<br>Every one turns.',
      coll_body: 'Hover or tap a piece to spin it. Each opens its visitor guide: how to get there, the Korean name for taxis, and the official visitor page.',
      share_title: 'Send Korea to a friend.', share_body: 'No app, no sign-up. It runs in any browser, phone included.',
      share_btn: 'Share', copy_btn: 'Copy link', copied: 'Link copied',
      sponsor_kicker: 'Presented by', sponsor_body: 'This edition is made possible by our presenting partner. Tourism boards, airlines and cultural brands can present a chapter or the whole journey.',
      sponsor_cta: 'Become a presenting partner',
      foot_data: 'Visitor information links go to VisitKorea (Korea Tourism Organization). Models are artistic interpretations, not surveys.',
    },
    ja: {
      title: 'Korea in ASCII — 文字で描く韓国の文化遺産52選',
      skip: 'ストーリーへ移動',
      nav_story: '旅', nav_collection: 'コレクション', nav_atlas: 'アトラス', nav_guide: 'ガイド', nav_postcard: 'ポストカード', nav_seasons: '季節', season_cta: '季節ガイド', nav_hangul: 'ハングルを学ぶ', nav_menu: 'メニュー', guide: '観光ガイド', region_guide: '旅行ガイド：{n}か所すべて', share_card: '名前のポストカードを作る',
      presented: '協賛',
      hero_eyebrow: 'インタラクティブ・アトラス · 7地域 · 52の文化遺産',
      hero_title: '韓国を、<br><em>文字で描く。</em>',
      hero_lead: '宮殿、石塔、そして火山の島。文字だけでできた回転する3D彫刻として再構築しました。スクロールして、ソウルから済州島まで旅しましょう。',
      hero_cta: '旅をはじめる', hero_cta2: 'アトラスを開く',
      live: 'ライブ描画', glyphs: '文字',
      intro_kicker: 'ルート', intro_title: 'ひとつの半島、<br>七つの章。',
      intro_body: '北西の王都から南の海の火山まで。ここに映るモデルはすべて、あなたのブラウザの中で一文字ずつリアルタイムに描かれています。',
      chapter: '第{n}章', visit: 'VisitKoreaで旅を計画', atlas_region: 'アトラスで10か所すべて見る', unesco: 'ユネスコ',
      coll_kicker: 'コレクション', coll_title: '52の宝物。<br>すべてが回る。',
      coll_body: 'カーソルを合わせるかタップすると回転します。各作品から観光ガイドへ：アクセス、タクシー用の韓国語名、公式観光ページ。',
      share_title: '友だちに韓国を送ろう。', share_body: 'アプリも登録も不要。スマートフォンを含むどのブラウザでも動きます。',
      share_btn: '共有', copy_btn: 'リンクをコピー', copied: 'コピーしました',
      sponsor_kicker: '協賛', sponsor_body: 'このエディションはパートナーのご協力により公開されています。観光局、航空会社、文化ブランドは章ごと、または旅全体の協賛が可能です。',
      sponsor_cta: '協賛パートナーになる',
      foot_data: '観光情報のリンク先はVisitKorea（韓国観光公社）です。モデルは芸術的な解釈であり、実測ではありません。',
    },
    zh: {
      title: 'Korea in ASCII — 用字符描绘的52处韩国文化遗产',
      skip: '跳到故事',
      nav_story: '旅程', nav_collection: '收藏', nav_atlas: '地图', nav_guide: '指南', nav_postcard: '明信片', nav_seasons: '季节', season_cta: '季节指南', nav_hangul: '学韩文', nav_menu: '菜单', guide: '游览指南', region_guide: '旅行指南：全部{n}处', share_card: '制作你的名字明信片',
      presented: '呈献',
      hero_eyebrow: '互动地图 · 7个地区 · 52处文化遗产',
      hero_title: '韩国，<br><em>用字符描绘。</em>',
      hero_lead: '宫殿、石塔与火山岛，全部以字符重建为旋转的3D雕塑。向下滚动，从首尔一路走到济州。',
      hero_cta: '开始旅程', hero_cta2: '打开地图',
      live: '实时渲染', glyphs: '个字符',
      intro_kicker: '路线', intro_title: '一座半岛，<br>七个篇章。',
      intro_body: '从西北的王都到南海的火山。你看到的每一个模型，都在浏览器中逐字实时绘制。',
      chapter: '第{n}章', visit: '在VisitKorea规划行程', atlas_region: '在地图中查看全部10处', unesco: '世界遗产',
      coll_kicker: '收藏', coll_title: '五十二件珍宝，<br>件件可旋转。',
      coll_body: '悬停或轻触即可旋转。每件作品都可打开游览指南：交通方式、给出租车看的韩文名称和官方旅游页面。',
      share_title: '把韩国分享给朋友。', share_body: '无需下载，无需注册。手机浏览器也能直接打开。',
      share_btn: '分享', copy_btn: '复制链接', copied: '已复制',
      sponsor_kicker: '呈献', sponsor_body: '本期内容由合作伙伴呈献。旅游局、航空公司与文化品牌可冠名单个篇章或整段旅程。',
      sponsor_cta: '成为呈献合作伙伴',
      foot_data: '旅游信息链接指向VisitKorea（韩国观光公社）。模型为艺术诠释，并非实测。',
    },
    ko: {
      title: 'Korea in ASCII — 문자로 그린 한국 문화유산 52선',
      skip: '스토리로 건너뛰기',
      nav_story: '여정', nav_collection: '컬렉션', nav_atlas: '지도', nav_guide: '가이드', nav_postcard: '엽서', nav_seasons: '계절', season_cta: '계절 가이드', nav_hangul: '한글 배우기', nav_menu: '메뉴', guide: '방문 가이드', region_guide: '여행 가이드: {n}곳 모두', share_card: '내 이름 엽서 만들기',
      presented: '후원',
      hero_eyebrow: '인터랙티브 아틀라스 · 7개 지역 · 문화유산 52선',
      hero_title: '한국을,<br><em>문자로 그리다.</em>',
      hero_lead: '궁궐과 석탑, 그리고 화산섬. 오직 문자로만 이루어진 회전하는 3D 조각으로 다시 지었습니다. 스크롤을 내려 서울에서 제주까지 여행하세요.',
      hero_cta: '여정 시작하기', hero_cta2: '지도 열기',
      live: '실시간 렌더', glyphs: '글자',
      intro_kicker: '경로', intro_title: '하나의 반도,<br>일곱 개의 장.',
      intro_body: '북서쪽의 왕도에서 남쪽 바다의 화산까지. 보이는 모든 모델은 지금 브라우저 안에서 한 글자씩 실시간으로 그려집니다.',
      chapter: '제{n}장', visit: 'VisitKorea에서 여행 계획하기', atlas_region: '지도에서 10곳 모두 보기', unesco: '유네스코',
      coll_kicker: '컬렉션', coll_title: '쉰두 점의 보물.<br>모두 돌아갑니다.',
      coll_body: '마우스를 올리거나 탭하면 회전합니다. 각 작품에서 방문 가이드(가는 길, 택시용 한글 이름, 공식 관광 페이지)로 이동합니다.',
      share_title: '친구에게 한국을 보내세요.', share_body: '앱 설치도, 가입도 필요 없습니다. 휴대폰 브라우저에서도 바로 열립니다.',
      share_btn: '공유하기', copy_btn: '링크 복사', copied: '복사했습니다',
      sponsor_kicker: '후원', sponsor_body: '이번 에디션은 후원 파트너와 함께 만들었습니다. 관광청, 항공사, 문화 브랜드가 한 장(章) 또는 여정 전체를 후원할 수 있습니다.',
      sponsor_cta: '후원 파트너 문의',
      foot_data: '관광 정보 링크는 VisitKorea(한국관광공사)로 연결됩니다. 모델은 예술적 해석이며 실측이 아닙니다.',
    },
  },

  // story chapters, in route order; name/line for EN and KO fall back to window.REGIONS
  regions: {
    seoul: {
      en: { tag: 'The 600-year capital' },
      ja: { name: 'ソウル', tag: '600年の都', line: '600年以上続く韓国の首都。高層ビルの間に王宮や宗廟が佇み、国立中央博物館には国の宝が集まります。' },
      zh: { name: '首尔', tag: '六百年古都', line: '六百多年来的韩国首都。王宫与宗庙矗立于高楼之间，国立中央博物馆珍藏着国家瑰宝。' },
      ko: { tag: '600년의 수도' },
    },
    suwon: {
      en: { tag: 'A king\'s walled city' },
      ja: { name: '水原', tag: '王が築いた城郭都市', line: '1790年代に正祖が築いた城郭都市。ユネスコ世界遺産の水原華城、約5.7kmの城壁が旧市街を囲み、その中に行宮があります。' },
      zh: { name: '水原', tag: '君王筑起的城郭之城', line: '18世纪90年代正祖修建的城郭都市。约5.7公里的水原华城（联合国教科文组织世界遗产）环绕旧城，城内有行宫。' },
      ko: { tag: '왕이 세운 성곽 도시' },
    },
    andong: {
      en: { tag: 'Scholars by the river' },
      ja: { name: '安東', tag: '川辺の学者の里', line: '慶尚北道の山あいの川の町。氏族の村、書院、韓国最古の木造建築が三つのユネスコ世界遺産に登録されています。' },
      zh: { name: '安东', tag: '河畔的书香之地', line: '庆尚北道群山间的河畔小城。氏族村落、书院与韩国最古老的木结构建筑分属三项联合国教科文组织世界遗产。' },
      ko: { tag: '강가의 선비 고을' },
    },
    gyeongju: {
      en: { tag: 'A museum without walls' },
      ja: { name: '慶州', tag: '屋根のない博物館', line: '千年近く新羅の都だった街。王陵、寺院、古代の天文台が並び、街全体が屋外博物館です。' },
      zh: { name: '庆州', tag: '没有围墙的博物馆', line: '近千年间的新罗都城。王陵、寺庙与古代天文台遍布全城，宛如一座露天博物馆。' },
      ko: { tag: '지붕 없는 박물관' },
    },
    busan: {
      en: { tag: 'Where the city meets the sea' },
      ja: { name: '釜山', tag: '海と出会う街', line: '韓国を代表する港町。海辺の岩の上に建つ寺、避難民が築いた山腹の村、湾を渡る橋。' },
      zh: { name: '釜山', tag: '城市与大海相遇之处', line: '韩国最具代表性的港口城市。海边岩石上的寺庙、战争难民建起的山坡村落，以及横跨海湾的大桥。' },
      ko: { tag: '바다와 만나는 도시' },
    },
    jeonju: {
      en: { tag: 'A city of tiled roofs' },
      ja: { name: '全州', tag: '瓦屋根の街', line: '約700軒の瓦屋根の家が集まる韓国最大の都市型韓屋村。朝鮮王朝の始祖を祀る祠堂、1914年完成の聖堂、旧城壁の最後の門がすぐそばにあります。' },
      zh: { name: '全州', tag: '瓦顶之城', line: '约700栋瓦顶韩屋组成韩国最大的城市韩屋村。旁边有供奉朝鲜开国君主御真的祠堂、1914年落成的教堂，以及旧城墙仅存的城门。' },
      ko: { tag: '기와지붕의 도시' },
    },
    jeju: {
      en: { tag: 'An island born of fire' },
      ja: { name: '済州島', tag: '火から生まれた島', line: '南の海に浮かぶ火山島。漢拏山と溶岩洞窟、海岸の断崖はユネスコ世界遺産。トルハルバン、黒い石垣、海女の文化が息づきます。' },
      zh: { name: '济州岛', tag: '火山孕育的岛屿', line: '南海上的火山岛。汉拿山、熔岩洞与海岸悬崖是联合国教科文组织世界遗产；石头爷爷、黑色石墙与海女文化独具特色。' },
      ko: { tag: '불에서 태어난 섬' },
    },
  },

  // featured items: the story shows these three per region, in this order
  featured: {
    seoul: ['gyeongbokgung', 'changdeokgung', 'moonjar'],
    suwon: ['hwaseong', 'haenggung', 'banghwa'],
    andong: ['hahoe', 'byeongsan', 'bongjeongsa'],
    gyeongju: ['bulguksa', 'seokguram', 'cheomseongdae'],
    busan: ['gamcheon', 'yonggungsa', 'gwangan'],
    jeonju: ['jeonjuhanok', 'gyeonggijeon', 'jeondong'],
    jeju: ['seongsan', 'dolhareubang', 'haenyeo'],
  },

  items: {
    hwaseong: {
      ja: { name: '水原華城', era: '朝鮮王朝・1794〜1796年', line: '1790年代に正祖が新しい都市を囲んで築いた、全長約5.7kmの城壁と門、望楼。ユネスコ世界遺産。' },
      zh: { name: '水原华城', era: '朝鲜王朝·1794–1796年', line: '18世纪90年代正祖环绕新城修筑的约5.7公里城墙、城门与望楼。联合国教科文组织世界遗产。' },
    },
    haenggung: {
      ja: { name: '華城行宮', era: '朝鮮王朝・1789〜1796年', line: '王の行宮の中で最大の宮。正祖が父の墓参のたびに滞在し、母の還暦の宴を開きました。' },
      zh: { name: '华城行宫', era: '朝鲜王朝·1789–1796年', line: '朝鲜君王行宫中规模最大的一座。正祖每次为父亲扫墓时在此驻跸，并为母亲举办六十寿宴。' },
    },
    banghwa: {
      ja: { name: '訪花随柳亭', era: '朝鮮王朝・1794年', line: '見る方向ごとに屋根の形が変わる華城の東北角楼。正祖が休んだ場所と伝わります。' },
      zh: { name: '访花随柳亭', era: '朝鲜王朝·1794年', line: '华城的东北角楼，从不同方向看屋顶形态各异。相传正祖曾在此歇息。' },
    },
    hahoe: {
      ja: { name: '安東河回村', era: '朝鮮王朝・15世紀〜', line: '洛東江が大きく曲がる地にある豊山柳氏の同族村。瓦屋根と藁葺きの家に今も人が暮らします。ユネスコ世界遺産。' },
      zh: { name: '安东河回村', era: '朝鲜王朝·15世纪起', line: '洛东江环绕的丰山柳氏同族村落，瓦房与草屋至今仍有人居住。联合国教科文组织世界遗产。' },
    },
    byeongsan: {
      ja: { name: '屏山書院', era: '朝鮮王朝・1572年', line: '山を背に川に向かう書院。長く開けた楼閣「晩対楼」で知られます。ユネスコ世界遺産。' },
      zh: { name: '屏山书院', era: '朝鲜王朝·1572年', line: '背山面水的书院，以长而开敞的楼阁晚对楼闻名。联合国教科文组织世界遗产。' },
    },
    bongjeongsa: {
      ja: { name: '鳳停寺', era: '672年創建', line: '1363年にすでに修理の記録がある極楽殿が、韓国最古の木造建築とされる山寺。ユネスコ世界遺産。' },
      zh: { name: '凤停寺', era: '672年创建', line: '极乐殿早在1363年就有修缮记录，被视为韩国现存最古老的木结构建筑。联合国教科文组织世界遗产。' },
    },
    jeonjuhanok: {
      ja: { name: '全州韓屋村', era: '1900年代初め〜', line: '街の真ん中に700軒を超える瓦屋根の韓屋が集まる、韓国最大の都市型韓屋村。' },
      zh: { name: '全州韩屋村', era: '20世纪初起', line: '城市中心700多栋瓦顶韩屋，是韩国最大的城市韩屋村。' },
    },
    gyeonggijeon: {
      ja: { name: '慶基殿', era: '朝鮮王朝・1410年', line: '朝鮮王朝を開いた太祖の御真（肖像画）を祀るため1410年に建てられた祠堂。古木と竹林に囲まれています。' },
      zh: { name: '庆基殿', era: '朝鲜王朝·1410年', line: '1410年为供奉朝鲜开国君主太祖御真而建的祠堂，四周古木参天、竹林环绕。' },
    },
    jeondong: {
      ja: { name: '殿洞聖堂', era: '1914年完成', line: '灰色と赤のれんがで建てたロマネスク様式の聖堂。ビザンチン風の鐘楼を三つ戴き、殉教者を記念して建てられました。' },
      zh: { name: '殿洞圣堂', era: '1914年落成', line: '以灰色与红色砖砌成的罗马式教堂，顶有三座拜占庭风格钟楼，为纪念天主教殉教者而建。' },
    },
    gyeongbokgung: {
      ja: { name: '景福宮', era: '朝鮮王朝・1395年', line: '朝鮮王朝の正宮。玉座のある勤政殿で、王は国家の儀式を執り行いました。' },
      zh: { name: '景福宫', era: '朝鲜王朝·1395年', line: '朝鲜王朝的正宫。国王在设有御座的勤政殿举行国家大典。' },
    },
    changdeokgung: {
      ja: { name: '昌徳宮', era: '朝鮮王朝・1405年', line: '地形に沿って建てられた宮殿で、奥には秘密の庭園「後苑」が広がります。ユネスコ世界遺産。' },
      zh: { name: '昌德宫', era: '朝鲜王朝·1405年', line: '顺应地形而建的宫殿，深处藏着幽静的后苑。联合国教科文组织世界遗产。' },
    },
    moonjar: {
      ja: { name: '白磁の月壺', era: '朝鮮王朝・17〜18世紀', line: '満月に似た、ふくよかでわずかに歪んだ白磁の大壺。朝鮮の素朴な美の象徴です。' },
      zh: { name: '白瓷月亮罐', era: '朝鲜王朝·17–18世纪', line: '形似满月、微微不规则的白瓷大罐，象征朝鲜王朝的朴素之美。' },
    },
    bulguksa: {
      ja: { name: '仏国寺 多宝塔', era: '統一新羅・8世紀', line: '仏の国をこの地に表そうとした新羅の寺、仏国寺の精巧な石塔。ユネスコ世界遺産。' },
      zh: { name: '佛国寺 多宝塔', era: '统一新罗·8世纪', line: '佛国寺中精巧的石塔，新罗人以此寺在人间再现佛国。联合国教科文组织世界遗产。' },
    },
    seokguram: {
      ja: { name: '石窟庵', era: '統一新羅・8世紀', line: '花崗岩を積んで造った人工の石窟寺院。本尊の如来坐像が東海を見つめています。ユネスコ世界遺産。' },
      zh: { name: '石窟庵', era: '统一新罗·8世纪', line: '以花岗岩砌成的人造石窟寺，本尊坐佛面朝东海。联合国教科文组织世界遗产。' },
    },
    cheomseongdae: {
      ja: { name: '瞻星台', era: '新羅・7世紀', line: '善徳女王の時代に築かれた、東アジアに現存する最古の天文台です。' },
      zh: { name: '瞻星台', era: '新罗·7世纪', line: '建于善德女王时期，是东亚现存最古老的天文台。' },
    },
    gamcheon: {
      ja: { name: '甘川文化村', era: '1950年代', line: '朝鮮戦争の避難民が山腹に築いたパステルカラーの家並み。今は路地とアートの村です。' },
      zh: { name: '甘川文化村', era: '1950年代', line: '朝鲜战争难民在山坡上建起的彩色房屋，如今是遍布小巷与艺术的村落。' },
    },
    yonggungsa: {
      ja: { name: '海東龍宮寺', era: '寺伝では1376年創建', line: '海辺の岩の上に建つ寺。寺の多くが山中にある韓国では珍しい存在です。' },
      zh: { name: '海东龙宫寺', era: '据寺院传说创建于1376年', line: '建在海边岩石上的寺庙——在寺庙多藏于山中的韩国十分罕见。' },
    },
    gwangan: {
      ja: { name: '広安大橋', era: '2003年', line: '広安里の湾を渡る全長7.4kmの2層吊り橋。夜は色とりどりにライトアップされます。' },
      zh: { name: '广安大桥', era: '2003年', line: '横跨广安里海湾、全长7.4公里的双层悬索桥，夜晚灯光变幻。' },
    },
    seongsan: {
      ja: { name: '城山日出峰', era: '凝灰丘', line: '海からそそり立つ噴火口。火口の縁から見る日の出で知られます。ユネスコ世界遺産。' },
      zh: { name: '城山日出峰', era: '凝灰岩锥', line: '自海中拔地而起的火山口，以在火口边缘观赏日出闻名。联合国教科文组织世界遗产。' },
    },
    dolhareubang: {
      ja: { name: 'トルハルバン', era: '朝鮮王朝・18世紀', line: '多孔質の玄武岩でできた「石のおじいさん」。かつては町の門を守り、今は島のシンボルです。' },
      zh: { name: '石头爷爷', era: '朝鲜王朝·18世纪', line: '以多孔玄武岩雕成的"石头爷爷"，曾守护济州城门，如今是全岛的象征。' },
    },
    haenyeo: {
      ja: { name: '済州の海女', era: '生きた伝統', line: '呼吸装置なしで潜り、貝や海藻を採る女性たち。ユネスコ無形文化遺産。' },
      zh: { name: '济州海女', era: '活态传统', line: '不借助呼吸装置潜入海中采集贝类和海藻的女性。联合国教科文组织非物质文化遗产。' },
    },
  },

  // KO uses names and lines from data/heritage.js; only the era (English there) is translated here
  koEra: {
    gyeongbokgung: '조선, 1395년', changdeokgung: '조선, 1405년', moonjar: '조선, 17–18세기',
    bulguksa: '통일신라, 8세기', seokguram: '통일신라, 8세기', cheomseongdae: '신라, 7세기',
    gamcheon: '1950년대', yonggungsa: '사찰 전승상 1376년 창건', gwangan: '2003년',
    seongsan: '응회구', dolhareubang: '조선, 18세기', haenyeo: '살아 있는 전통',
    hwaseong: '조선, 1794–1796년', haenggung: '조선, 1789–1796년', banghwa: '조선, 1794년',
    hahoe: '조선, 15세기부터', byeongsan: '조선, 1572년', bongjeongsa: '672년 창건',
    jeonjuhanok: '1900년대 초부터', gyeonggijeon: '조선, 1410년', jeondong: '1914년 완공',
  },
};
