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
- Allowed actions / 허용 동작: `click`, `copy`, `share`, `submit`, `download`, `open`, `view`, `switch`, `convert`,
  `save`, `unsave`, `import` (My list / 내 리스트).
- Never put personal data in an event (the newsletter event carries only the outcome, never the address).
  이벤트에 개인정보를 넣지 않습니다(뉴스레터 이벤트는 결과만 보내고 이메일 주소는 보내지 않음).

## How events are sent / 전송 방식

- `data-track="<event>"` on a link or button: `site.js` (guide pages) and `korea.js` (home) push
  `{ event, page }` (+ `key` when the element has `data-key`) / `{ event, key, lang }` (+ `rank` with `data-rank`) on click.
  링크·버튼의 `data-track`: 클릭 시 `site.js`(가이드 페이지), `korea.js`(홈)가 푸시합니다.
- Direct pushes / 직접 푸시: `track('<event>', {...})` in `korea.js`, `postcard.js`, `hangul.js`, `share.js`, `mylist.js`,
  and `{ event: '<event>' }` in `site.js`, `newsletter.js`.

- `analytics.js` (first script in every page head) wraps `dataLayer.push`: every event gets `sid` (random id for
  this tab, sessionStorage) and `ab` (A/B variants, if any), and it sends `page_view`, `cta_view`, `session_convert`,
  `experiment_view` itself. Conversion definition and funnel: [conversion.md](conversion.md).
  `analytics.js`(모든 페이지 head의 첫 스크립트)가 `dataLayer.push`를 감싸 모든 이벤트에 `sid`(탭 단위 임의 ID)와
  `ab`(실험 변형)를 붙이고, `page_view`·`cta_view`·`session_convert`·`experiment_view`를 직접 보냅니다.
- Every conversion CTA names its event in `data-track` (build-checked). On `data-share` buttons it is a label only:
  share.js sends `page_share` once the share has happened.
  모든 전환 CTA는 `data-track`에 이벤트 이름을 적습니다(빌드 검사). `data-share` 버튼에서는 표시용이고 실제 전송은 공유 완료 후 share.js가 합니다.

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
| `text_copy` | places/*, food/* | Copy the Korean taxi card or order phrase (conversion) / 택시 카드·주문 문구 복사(전환) | text, page, slot (`taxi:<place>` card, `strip:taxi` first-screen strip, `order:<dish>`) |
| `press_text_copy` | press.html | Copy the press paragraph (not a conversion) / 보도 문단 복사(전환 아님) | text, page |
| `affiliate_click` | guide pages, postcard.html | Partner placeholder (goes nowhere yet) / 제휴 자리표시자 클릭. Place-page slots: `hero:tours`, `place:<key>:<kind>` (cards after the facts), `dock:tours` (phone action bar) | partner, slot or key |
| `page_share` | korea.html, places/*, food/*, seasons/*, press.html (share.js) | Share button finished: native sheet or link copied / 공유 완료(네이티브 또는 링크 복사) | channel (`native`/`copy`), page |
| `visit_status_view` | places/* (visit.js) | Page loaded; the "Plan your visit" strip worked out today's status, or could not / 장소 페이지 로드 시 오늘 운영 상태 계산 결과 | status (`today_open`, `today_later`, `today_done`, `today_24h`, `today_closed`, `today_closed_nth`, `check_hours`), page |
| `visit_summary_click` | places/* | A "Plan your visit" strip item (today / entry / nearest station) → full facts / 요약 띠 항목 클릭 → 방문 정보 | page |
| `action_bar_view` | places/* (visit.js) | Phone action bar shown for the first time on this page view / 모바일 하단 액션 바 첫 노출 | page |
| `taxi_card_open` | places/* | "Show taxi card" in the "Plan your visit" strip (the phone bar now carries ♡ Save) / 요약 띠의 "택시 카드 보기" | page |
| `card_download` | places/*, food/* | "Save card for offline": taxi or order card saved as a PNG drawn on the device (conversion) / 택시·주문 카드 PNG 저장(전환) | page, slot: `card:taxi-<place>` / `card:order-<dish>` / `strip:taxi` (first-screen strip) |
| `mylist_link_click` | places/* | "Open My list" in the desktop "Save & send to phone" box / 데스크톱 "저장 후 폰으로 보내기" 상자의 내 리스트 링크 | page |
| `toast_send_click` | guide pages, korea.html (mylist.js) | "Send list to your phone" in the toast after the first save of the session (opens mylist.html#send) / 세션 첫 저장 후 토스트의 "Send list to your phone" | page |
| `share_landing_view` | mylist.html, postcard.html, hangul.html (share.js) | Welcome line shown on arrival from a shared link (`utm_source=share`), once per tab / 공유 링크로 들어왔을 때 환영 한 줄 표시 | page, medium |
| `share_landing_click` | mylist.html, postcard.html, hangul.html (share.js) | Its one action: add the shared list, make your own postcard, start lesson 1 / 환영 줄의 버튼 | page |
| `share_landing_dismiss` | mylist.html, postcard.html, hangul.html (share.js) | Welcome line closed with ✕ / 환영 줄 닫기 | page |
| `newsletter_submit` | seasons/*, food/index.html (korea.html once NEWSLETTER_ENDPOINT is set) | Email form submitted / 이메일 폼 제출 | status (`coming_soon`/`sent`/`error`), page |
| `postcard_quickstart_submit` | postcard.html | Name typed in the top quick form / 상단 빠른 입력 | (none) |
| `postcard_download` | postcard.html | PNG downloaded / PNG 저장 | key, theme, fmt, source |
| `postcard_share` | postcard.html | Card shared with Web Share / 웹 공유로 카드 공유 | key, theme, fmt |
| `postcard_link_copy` | postcard.html | Postcard link copied / 엽서 링크 복사 | key |
| `postcard_shared_open` | postcard.html | Someone opened a shared postcard link / 공유된 엽서 링크로 진입 | key |
| `print_click` | postcard.html | Print upsell placeholder / 인쇄 상품 자리표시자 | product, key |
| `hangul_card_share` | hangul.html | "I can read …" card shared / 한글 카드 공유 | key |
| `hangul_link_copy` | hangul.html | Challenge link copied / 도전 링크 복사 | key |
| `hangul_card_download` | hangul.html | "I can read …" card PNG saved / 한글 카드 PNG 저장 | key |
| `page_view` | every page (analytics.js) | Page loaded / 페이지 로드 | page, ref (referrer host only) |
| `cta_view` | every page with a conversion CTA (analytics.js) | A lower conversion CTA (taxi copy, Plan-the-trip cards, order cards; not hero CTAs or the top share button) at least half on screen, once per slot per page / 아래쪽 전환 CTA가 화면에 절반 이상 보임(슬롯별 페이지당 1회, 히어로·위쪽 공유 버튼 제외) | cta (its data-track), slot, page |
| `session_convert` | every page (analytics.js) | First conversion of the session, once per session / 세션의 첫 전환(세션당 1회) | type (`affiliate`/`save`/`share`/`download`/`copy`), source (event), page |
| `session_unconvert` | every page (analytics.js) | The session's only conversion was a save and every place saved in it was unsaved again (no `list_import`): not a conversion any more. A later conversion sends `session_convert` again / 같은 세션에서 저장을 모두 취소해 전환이 아니게 됨 | type (`save`), source (`place_unsave`), page |
| `experiment_view` | every page, only while an A/B test runs (analytics.js) | Visitor's variant for each running test / 진행 중인 실험의 변형 | exp, variant, page |
| `place_save` | guide pages, korea.html (mylist.js) | ♡ Save on a place hero or place card / 장소 저장 | key, n (list size after), page |
| `place_unsave` | guide pages, korea.html, mylist.html (mylist.js) | ♡ toggled off, or Remove on My list / 저장 취소·리스트에서 삭제 | key, n, page |
| `list_view` | mylist.html | My list opened / 내 리스트 열람 | n (saved places), shared (places in a `#list=` link, 0 if none), page |
| `list_share` | mylist.html | QR dialog opened, link copied, or Web Share finished / QR 열기·링크 복사·웹 공유 완료 | channel (`qr`/`copy`/`native`), n, page |
| `list_import` | mylist.html | "Add these N places" accepted from a shared link / 공유 링크의 장소 추가 | n (places added), page |

## Conversion / 전환

A session converts if it sends at least one of the events in `CONV` in `analytics.js` (full table by type:
[conversion.md](conversion.md)): `affiliate_click`; `place_save`, `list_import`; `page_share`, `postcard_share`,
`hangul_card_share`, `postcard_link_copy`, `hangul_link_copy`, `list_share`; `postcard_download`,
`hangul_card_download`, `card_download`; `text_copy`. Report the rate per type, not only the total (conversion.md §6). Target: 20% of sessions (no traffic yet, nothing measured).
My list lives in `localStorage` key `mylist` only; no event carries the list itself.
세션 전환 = 위 이벤트 중 하나 이상. 목표 20%(아직 트래픽 없음, 측정 전). 내 리스트는 브라우저 `localStorage`의
`mylist` 키에만 저장되며, 리스트 내용 자체를 보내는 이벤트는 없습니다.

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
| copy | Copy-link fallbacks and copy buttons on the same pages, mylist.html "Copy link" |
| qr | mylist.html "Send to my phone" QR code (the link carries `#list=key,key`) |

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
