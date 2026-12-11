# Analytics events / 분석 이벤트 목록

Every event the site sends, in one place. All events go to `window.dataLayer` only; no analytics
tool is connected yet (`ANALYTICS_TODO` in the page heads). `node scripts/build-pages.js` fails if
the code sends an event that is not in the table below, if the table lists one that no code sends,
or if a name breaks the naming rule.

사이트가 보내는 모든 이벤트를 한곳에 모았습니다. 이벤트는 `window.dataLayer`에만 쌓이며, 아직 연결된
분석 도구는 없습니다(페이지 head의 `ANALYTICS_TODO`). 코드에 있는데 아래 표에 없는 이벤트, 표에 있는데
코드가 보내지 않는 이벤트, 이름 규칙을 어긴 이벤트가 있으면 `node scripts/build-pages.js`가 실패합니다.

## Naming rule / 이름 규칙

- `snake_case`, `object_action`: the thing first, then what happened.
  `snake_case`, `대상_동작` 순서: 무엇을 → 어떻게.
- Allowed actions / 허용 동작: `click`, `copy`, `share`, `submit`, `download`, `open`, `view`, `switch`.
- Never put personal data in an event (the newsletter event carries only the outcome, never the address).
  이벤트에 개인정보를 넣지 않습니다(뉴스레터 이벤트는 결과만 보내고 이메일 주소는 보내지 않음).

## How events are sent / 전송 방식

- `data-track="<event>"` on a link or button: `site.js` (guide pages) and `korea.js` (home) push
  `{ event, page }` (+ `key` when the element has `data-key`) / `{ event, key, lang }` (+ `rank` with `data-rank`) on click.
  링크·버튼의 `data-track`: 클릭 시 `site.js`(가이드 페이지), `korea.js`(홈)가 푸시합니다.
- Direct pushes / 직접 푸시: `track('<event>', {...})` in `korea.js`, `postcard.js`, `hangul.js`, `share.js`,
  and `{ event: '<event>' }` in `site.js`, `newsletter.js`.

## Events / 이벤트

| Event | Where / 위치 | When / 언제 | Payload / 값 |
| --- | --- | --- | --- |
| `hero_start_click` | korea.html | "Explore 7 regions" button (jumps to the region cards) / "7개 지역 둘러보기" 버튼 | key, lang |
| `hero_atlas_click` | korea.html | "Open the 3D map" button / 3D 지도 열기 버튼 | key, lang |
| `season_banner_click` | korea.html | Current-season banner / 현재 계절 배너 | key, lang |
| `season_card_click` | korea.html | "Plan by season" card / 계절 카드 | key (season), lang |
| `region_guide_click` | korea.html | Region card → region guide / 지역 카드 → 지역 가이드 | key (region), lang |
| `region_atlas_click` | korea.html | "Every region on the 3D map" card / 3D 지도 카드 | key, lang |
| `place_guide_click` | korea.html | Must-see card or the hero model name → place guide / 꼭 가볼 곳 카드·히어로 모델 이름 → 장소 가이드 | key (place), lang |
| `trip_finder_switch` | korea.html (korea.js) | Trip finder region or month changed (results re-ranked) / 여행 찾기 지역·월 변경 | region, month, lang |
| `trip_pick_click` | korea.html | Trip finder result → place guide / 여행 찾기 추천 카드 → 장소 가이드 | key (place), rank (1–4), lang |
| `trip_guide_click` | korea.html | "See the full … guide" under the finder / 여행 찾기 아래 지역 가이드 전체 보기 | key (region), lang |
| `recent_place_click` | korea.html, regions/* | "Recently viewed" row (this device's localStorage) / 최근 본 곳 | key (place), lang or page |
| `start_here_click` | regions/* | "Start here" top-3 strip on a region guide / 지역 가이드 상단 "여기서 시작" 3곳 | key (place), page |
| `postcard_cta_click` | korea.html, places/* | "Make your postcard" links / 엽서 만들기 링크 | page or key, lang |
| `lang_switch` | korea.html (korea.js) | Language switch / 언어 전환 | lang |
| `hangul_lesson_click` | korea.html, places/* | "Learn to read …" Hangul lesson link / 한글 레슨 링크 | page |
| `food_guide_click` | korea.html, places/*, regions/* | "What to eat in …" link / 먹거리 가이드 링크 | page |
| `text_copy` | places/*, food/*, press.html | Copy Korean name, order phrase or press paragraph / 한국어 이름·주문 문구·보도 문단 복사 | text, page |
| `affiliate_click` | guide pages, postcard.html | Partner placeholder (goes nowhere yet) / 제휴 자리표시자 클릭 | partner, slot or key |
| `page_share` | korea.html, places/*, food/*, seasons/*, press.html (share.js) | Share button finished: native sheet or link copied / 공유 완료(네이티브 또는 링크 복사) | channel (`native`/`copy`), page |
| `newsletter_submit` | seasons/*, food/index.html (korea.html once NEWSLETTER_ENDPOINT is set) | Email form submitted / 이메일 폼 제출 | status (`coming_soon`/`sent`/`error`), page |
| `postcard_quickstart_submit` | postcard.html | Name typed in the top quick form / 상단 빠른 입력 | (none) |
| `postcard_download` | postcard.html | PNG downloaded / PNG 저장 | key, theme, fmt, source |
| `postcard_share` | postcard.html | Card shared with Web Share / 웹 공유로 카드 공유 | key, theme, fmt |
| `postcard_link_copy` | postcard.html | Postcard link copied / 엽서 링크 복사 | key |
| `postcard_shared_open` | postcard.html | Someone opened a shared postcard link / 공유된 엽서 링크로 진입 | key |
| `print_click` | postcard.html | Print upsell placeholder / 인쇄 상품 자리표시자 | product, key |
| `hangul_card_share` | hangul.html | "I can read …" card shared / 한글 카드 공유 | key |
| `hangul_link_copy` | hangul.html | Challenge link copied / 도전 링크 복사 | key |

## Conversion and the home → place funnel / 전환과 홈 → 장소 퍼널

A session converts if it sends at least one of: `affiliate_click`, `page_share`, `postcard_share`,
`hangul_card_share`, `postcard_link_copy`, `hangul_link_copy`, `postcard_download`, `text_copy`.
Target: 20% of sessions (no traffic yet, nothing measured).
세션 전환 = 위 이벤트 중 하나 이상. 목표 20%(아직 트래픽 없음, 측정 전).

Funnel to compare (direction/conv-funnel) / 비교할 퍼널:
1. home sessions (`page` = /korea.html) → 2. `trip_finder_switch` or `trip_pick_click` or `recent_place_click`
→ 3. a place page view → 4. a conversion event in the same session.
Compare step-4 rate for sessions with vs without step 2. Rank of the clicked pick: `trip_pick_click.rank`.
Region pages: `start_here_click` vs clicks into the full list (page views of places/* with the region page as referrer).

## Share links and UTM / 공유 링크와 UTM

`shareLink(url, channel)` in `share.js` is the only place that builds share URLs. It keeps the page's
own query (`?n=`, `?read=`, `?lang=`) and `#hash`, removes any incoming `utm_*`, and adds
`utm_source=share&utm_medium=<channel>`.

공유 URL은 `share.js`의 `shareLink(url, channel)` 한 곳에서만 만듭니다. 페이지 고유 파라미터와 `#해시`는 유지하고,
들어올 때 붙어 있던 `utm_*`는 지운 뒤 `utm_source=share&utm_medium=<channel>`을 붙입니다.

| Channel / 채널 | Used by / 사용처 |
| --- | --- |
| native | Web Share sheet (mobile) on guide pages, korea.html, postcard.html, hangul.html |
| copy | Copy-link fallbacks and copy buttons on the same pages |

The kiosk QR codes use `utm_source=kiosk&utm_medium=qr` (kiosk.js), unchanged.
키오스크 QR은 기존대로 `utm_source=kiosk&utm_medium=qr`(kiosk.js)입니다.

## Renamed in direction/growth-kit / 이번에 바뀐 이름

Nothing was connected to the old names yet, so no reports break.
옛 이름에 연결된 분석 도구가 없어 깨지는 리포트는 없습니다.

- cta_start → hero_start_click; cta_atlas → hero_atlas_click; season_banner → season_banner_click
- region_guide → region_guide_click; atlas_region → region_atlas_click; place_guide → place_guide_click
- visitkorea → visitkorea_link_click; tile → place_tile_click; share → share_button_click; copy → link_copy_click
- share_postcard, place_postcard → postcard_cta_click; sponsor_contact → sponsor_contact_click
- place_hangul → hangul_lesson_click; place_food, region_food → food_guide_click; copy_korean → text_copy
- postcard_link → postcard_link_copy; print_intent → print_click; affiliate_intent → affiliate_click
- quick_start → postcard_quickstart_submit; shared_open → postcard_shared_open
