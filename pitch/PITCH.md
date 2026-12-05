# Korea in ASCII: 런칭 후보 (direction/launch-combined → direction/launch-plus)

> 3라운드(`direction/launch-plus`): 런칭 후보에 한글 배우기(`hangul.html`)와 숏폼 스튜디오(`studio.html`, 내부 도구)를 합쳤습니다. 아래 "3라운드" 절 참고.

심사위원이 추천한 세 갈래를 하나의 사이트로 합친 통합 브랜치입니다. 새 아이디어가 아니라 **출시 직전 버전**입니다.

- SEO 장소·지역 페이지 = 검색 유입 (원안: [pitch/seo.md](seo.md))
- 시네마틱 랜딩 `korea.html` = 정문 (원안: [pitch/cinematic.md](cinematic.md))
- 이름 엽서 `postcard.html` = 공유 엔진 (원안: [pitch/postcard.md](postcard.md))

## 한 줄 컨셉과 타깃

**"한국을 글자로 그렸다"**: 실시간으로 회전하는 3D ASCII 문화유산 40점으로 검색해서 들어오고, 정문에서 감탄하고, 내 한글 이름 엽서로 퍼뜨리는 사이트입니다.

- 1차 타깃: 한국 여행을 계획 중인 영어권 20–35세 (검색: "gyeongbokgung how to get there", "things to do in jeju")
- 2차 타깃: 한국 문화(K-pop·드라마) 팬 중 여행 계획은 아직 없는 사람 (검색·공유: "my name in korean")

## 왜 트래픽이 몰리는가: 세 엔진을 하나의 루프로

```
검색(구글) ──▶ places/<key>.html ──▶ "Make your name postcard with this landmark"
                    ▲                              │
                    │                              ▼
       korea.html(정문) ◀── 엽서 QR/워터마크 ◀── postcard.html?m=<key> ──▶ 인스타 스토리·DM
```

1. **롱테일 SEO 45페이지**: 장소 40 + 지역 4 + 허브 1. 각 페이지에 고유 title/description, canonical, JSON-LD(TouristAttraction / VisualArtwork / BreadcrumbList), FAQ, 택시 기사에게 보여줄 한글 이름, Naver/Kakao 지도 링크가 있습니다. 외국인이 실제로 막히는 지점(택시·지도 앱)을 풀어 주므로 체류 시간과 북마크가 늘어날 것으로 봅니다(가정).
2. **검색 → 공유 전환**: 이번에 모든 장소 페이지에 "이 랜드마크로 내 이름 엽서 만들기" CTA를 넣었습니다. `postcard.html?m=<key>#make`로 바로 그 모델이 선택된 상태의 제작기로 갑니다. 검색으로 들어온 정보형 방문자가 공유 가능한 결과물을 만들고 나갑니다.
3. **엽서가 광고판**: 내보낸 PNG(1080×1920 / 1080×1080)마다 QR과 `도메인/postcard` 워터마크가 찍힙니다. 스토리 한 장이 곧 유입 링크입니다. 워터마크와 QR 도메인은 이제 `site-config.js`의 `SITE_URL` 하나로 정해집니다.
4. **정문이 '와우'를 담당**: `korea.html`은 4개 언어(EN/JA/ZH/KO) 스크롤 여정입니다. 컬렉션 타일 40개는 이제 각 장소 가이드로, 챕터 카드는 지역 가이드로 연결되어 내부 링크(SEO)가 생기고 체류가 늘어날 것으로 봅니다(가정).

## 수익 모델 (모두 자리표시자, 계약 전)

| 슬롯 | 위치 | 상태 |
|---|---|---|
| 제휴 예약 카드(투어·호텔·한복·KTX·렌터카·eSIM) | 장소·지역 페이지 "Plan the trip" | `PARTNER_ID_TODO`, 클릭은 `dataLayer`에만 기록. 링크 이동 없음 |
| 인쇄 상품(엽서 세트·포스터·토트/티) | postcard.html "Print your postcard" | `PRINT_PARTNER_TODO`, 가격 "TBD", 결제 미리보기 대화상자만 |
| 프리젠팅 스폰서 | korea.html 히어로 태그 + 하단 박스 | `SPONSOR_TODO`. **기본 숨김**, `?sponsor=1`일 때만 표시(영업 데모용) |
| 디스플레이 광고 | 장소·지역·허브 페이지 중간 | `AD_SLOT_TODO`. **기본 숨김**, `?sponsor=1`일 때만 표시 |

파트너 이름(Klook, Agoda, KKday, Airalo)은 슬롯 라벨일 뿐 가입·계약된 곳이 없습니다. 파트너 ID, 가격, 후기, 사용자 수는 하나도 만들어 넣지 않았습니다.

## 비주얼 컨셉

- 배경 #05060a, 단청 5색(#d9473a #3fa36a #3b7cc4 #e8b23a #f2efe6), 모노스페이스 글자로만 그린 3D 모델(`heritage3d.js`를 모든 페이지가 공유)
- 정문은 영화 오프닝처럼: 큰 모델이 스캔라인으로 교체되고 스크롤하면 지도가 지역으로 줌
- 엽서 기본 스타일을 가장 잘 읽히는 **Ink & Hanji**(한지색 바탕, 먹색 모델, 주홍 이름)로 바꿨습니다
- 어두운 스타일(Dancheong/Celadon/Neon)의 한글 이름 가독성 개선: 글자 셀 15% 확대, 긴 이름의 셀 축소 하한(0.72배), 이름 뒤 할로를 불투명하게 처리, 각 글리프 아래에 같은 색 반투명 블록을 깔아 **멀리서는 굵은 한글 덩어리, 가까이서는 ASCII**로 보이게 했습니다

## 구현한 것

### 1. 병합
- `master` → `direction/seo-heritage-pages` → `direction/cinematic-landing` → `direction/viral-ascii-postcard` 순서로 병합했습니다.
- 각 브랜치의 PITCH.md는 `pitch/seo.md`, `pitch/cinematic.md`, `pitch/postcard.md`로 보존했습니다.
- heritage.html 장소 패널 버튼은 3개로 정리했습니다: VisitKorea ↗ / Visitor guide → / Make a postcard ✉ (엽서는 `?m=<key>#make`로 연결).
- 서로 겹치던 우측 상단 링크 두 개(가이드 링크, 엽서 알약 버튼)는 하나의 사이트 내비 `Home · Guide · Postcard`로 합쳤습니다. 모바일에서는 브레드크럼을 내비 아래로 내렸습니다.

![](screens/launch-11-heritage-panel-desktop.png)
![](screens/launch-12-heritage-panel-mobile.png)

### 2. 정문 korea.html → SEO 페이지 연결
- 컬렉션 타일 40개 → `places/<key>.html`
- 챕터(지역) 카드 → `regions/<key>.html` ("Travel guide: all 10 places") + 기존 Atlas 링크 유지
- 장소 카드 → `places/<key>.html` + VisitKorea
- 상단 내비에 Guide, Postcard 추가, 공유 섹션에 "Make your name postcard" 버튼, 푸터 링크 추가 (4개 언어 문구 추가)

![](screens/launch-01-korea-desktop.png)
![](screens/launch-02-korea-chapter-links-desktop.png)
![](screens/launch-03-korea-mobile.png)

### 3. 스폰서·광고 박스 기본 숨김
- `SPONSOR_TODO`(korea.html), `AD_SLOT_TODO`(SEO 페이지)는 `hidden` 상태로 나가고, `?sponsor=1`일 때만 보입니다.

![](screens/launch-15-korea-share-no-sponsor.png)

### 4. 모든 장소 페이지에 엽서 CTA
- `scripts/build-pages.js`에 "Make your name postcard with this landmark" 섹션을 추가하고 재생성했습니다(빌드 자체 검사에 CTA 존재 assert 포함).

![](screens/launch-04-place-desktop.png)
![](screens/launch-05-place-postcard-cta-desktop.png)
![](screens/launch-06-place-postcard-cta-mobile.png)
![](screens/launch-07-region-jeju-desktop.png)
![](screens/launch-08-region-jeju-mobile.png)

### 5. 엽서: 기본 Hanji + 어두운 스타일 가독성
- `?m=<key>`는 이미 지원되어 있었고 그대로 씁니다(장소 페이지 CTA가 이 값을 넘김).

![](screens/launch-09-postcard-bulguksa-desktop.png)
![](screens/launch-10-postcard-bulguksa-mobile.png)

전/후 비교 (Neon, "Alexander → 알렉산더"):

| 전 | 후 |
|---|---|
| ![](screens/launch-13b-card-neon-before.png) | ![](screens/launch-13-card-neon-legible.png) |

기본 스타일 Ink & Hanji:

![](screens/launch-14-card-hanji-default.png)

### 6. 도메인은 한 곳에서: `SITE_URL`
- `site-config.js`의 `window.SITE_URL = 'https://korea-in-ascii.example'` 한 줄이 기준입니다.
- `node scripts/build-pages.js`가 이 값을 읽어 SEO 페이지의 canonical/OG/hreflang/sitemap/robots를 만들고, 손으로 쓴 `korea.html`, `heritage.html`, `postcard.html`의 canonical·hreflang·og:url·og:image에도 같은 도메인을 찍습니다.
- `SITE_URL=https://실제도메인 node scripts/build-pages.js`로 실행하면 `site-config.js`도 함께 바뀝니다(검증: 임시 도메인으로 바꿨다가 되돌려 모든 파일이 따라 바뀌는 것 확인).
- 엽서 워터마크·QR·공유 링크는 런타임에 `SITE_URL`을 쓰고, 없으면 `location.origin`으로 대체합니다.
- 사이트맵에 korea.html, postcard.html을 추가했습니다(48개 URL).

### 7. 정문 도달성
- 모든 주요 페이지 상단 내비에서 정문으로: heritage.html(Home), SEO 페이지(로고 → korea.html, 3D map, Postcard 알약 버튼), postcard.html(로고 → korea.html, Guide, 3D map).
- `index.html`(크리스마스트리 페이지)은 지우지 않고 크레딧 줄에 "Korea in ASCII →" 링크만 추가했습니다(이 줄은 원래 모바일에서 숨겨져 있어 데스크톱에서만 보입니다).

### 검증
- 진입 페이지 5개(korea.html, places/gyeongbokgung.html, regions/jeju.html, postcard.html?m=bulguksa, heritage.html)를 1440×900, 390×844로 헤드리스 Chromium에서 열었고, 새로 생긴 콘솔 에러는 없습니다(남은 것은 기존 favicon 404뿐).
- `node scripts/romanize.test.js` 통과, `node scripts/build-pages.js` 자체 검사 통과.

## 3라운드: direction/launch-plus

심사에서 승인된 2라운드 추가 기능 두 개를 런칭 후보 위에 병합하고, 사이트 전체에 연결했습니다.

### 1. 병합
- `git merge direction/shortform-studio`, `git merge direction/learn-hangul`. 두 브랜치의 PITCH.md는 [pitch/studio.md](studio.md), [pitch/hangul.md](hangul.md)로 보존했습니다.
- 스크린샷 이름이 `desktop-1-hero.png`처럼 일반적이라 앞으로 겹치지 않게 `studio-*`, `hangul-*` 접두어를 붙이고 각 md의 링크도 고쳤습니다(실제 충돌 파일은 없었음).

### 2. 도메인은 계속 `SITE_URL` 하나로
- `hangul.js`의 공유 카드 하단 주소와 챌린지 링크(`?read=<key>`), `studio.js`의 엔드카드 주소가 이제 `site-config.js`의 `window.SITE_URL`을 씁니다(없으면 `location.origin`). `location.host`와 `DOMAIN_TODO`는 없어졌습니다.
- `hangul.html`: canonical, og:url, og:image를 `SITE_URL`로. og:image는 `pitch/screens/` 안의 이미지를 가리키고 있었는데(robots.txt에서 막힌 경로) 경복궁 OG 카드로 바꿨습니다. 사이트맵에 추가(49개 URL).
- `studio.html`: 내부 도구로 정리. `noindex`, canonical 없음, 사이트맵 제외, 공개 내비에 링크 없음. og:url/og:image만 찍습니다.
- `scripts/build-pages.js`가 두 페이지에도 도메인을 찍고, 자체 검사가 확인합니다: studio는 noindex + og:url + 사이트맵 제외, 나머지 손으로 쓴 페이지는 canonical, 모든 손으로 쓴 페이지에 favicon.
- 한글 페이지의 광고 자리(`AD_SLOT_TODO`)가 항상 보이고 있어서 다른 페이지와 같은 규칙(기본 숨김, `?sponsor=1`일 때만 표시)으로 맞췄습니다.

![](screens/r3-05-hangul-card-site-url.png)
![](screens/r3-06-studio-endcard-site-url.png)

### 3. 한글 배우기를 사이트 곳곳에서 연결
- 정문 `korea.html`: 상단 내비와 푸터에 "Learn Hangul"(4개 언어 문구: Learn Hangul / ハングルを学ぶ / 学韩文 / 한글 배우기).
- SEO 페이지 상단 내비에 "Learn Hangul", 푸터에 "Learn to read Hangul in 4 lessons", 허브(`places/`) 상단에 한 줄 링크.
- 레슨이 이름을 읽게 하는 장소 4곳(석굴암·돌하르방·경복궁·창덕궁)의 장소 페이지에 "Learn to read 경복궁: free Hangul lesson 3 of 4 →"를 택시용 한글 이름 바로 아래에 넣었고 `hangul.html#lesson-<n>`으로 바로 갑니다. 레슨 목록은 `data/hangul.js`에서 읽으므로 레슨이 바뀌면 빌드가 따라갑니다(자체 검사 assert 포함).
- heritage.html, postcard.html 상단 내비에도 "Hangul" 추가. hangul.html 로고는 정문으로, 푸터에 가이드·엽서·3D 지도 링크를 넣었습니다.

![](screens/r3-03-place-learn-hangul-link.png)
![](screens/r3-04-hub-desktop-hangul.png)

### 4. 모바일 상단 메뉴
- 전에는 390px에서 정문 내비가 아예 숨겨져 있었고, SEO 페이지는 링크 8개가 3줄로 쌓였습니다.
- 이제 두 곳 모두 "Menu ≡" 버튼 한 번으로 Guide / Postcard / Learn Hangul이 맨 위에 보이는 패널이 열립니다. `aria-expanded`, `aria-controls`, Esc로 닫고 버튼으로 포커스 복귀, 링크를 누르면 닫힘(`menu.js`, 두 곳 공유). 버튼은 `hidden`으로 나가고 JS가 켜므로 JS가 없으면 링크가 그냥 다 보입니다.
- 정문은 1000px 근처에서 링크 6개 + 언어 선택이 줄바꿈되어서, 1199px 이하에서는 메뉴 패널로 넣었습니다(언어 선택도 패널 안. 언어는 원래 브라우저 언어로 자동 선택됨).

| 정문 (모바일, 메뉴 열림) | 장소 페이지 (모바일, 메뉴 열림) |
|---|---|
| ![](screens/r3-01-korea-mobile-menu.png) | ![](screens/r3-02-place-mobile-menu.png) |

### 5. favicon
- `favicon.svg`: 단청 띠 아래 픽셀로 그린 문(빨강 처마, 청색 들보, 흰 기둥, 황색 기단). 모든 페이지(정문, heritage, postcard, hangul, studio, SEO 45개, index, gallery, og)에서 링크하므로 favicon 404가 없어졌습니다.

### 검증
- 1440×900, 390×844 헤드리스 Chromium: korea.html, places/gyeongbokgung.html, places/, regions/jeju.html, hangul.html, studio.html, postcard.html?m=bulguksa, heritage.html, index.html, gallery.html 모두 콘솔 에러 0건, 서버 로그 404 0건.
- 동작 확인: 모바일 메뉴 키보드 조작(Enter로 열림 → Tab으로 첫 링크 → Esc로 닫히고 버튼 포커스), 메뉴에서 hangul.html·postcard.html 이동, 장소 페이지 → `hangul.html#lesson-3`, 한글 카드 "Copy link" = `https://korea-in-ascii.example/hangul.html?read=gyeongbokgung`, 스튜디오 엔드카드 = `korea-in-ascii.example`.
- `node scripts/build-pages.js`, `node scripts/check-hangul.js`, `node scripts/romanize.test.js` 통과.

### 사람이 해야 할 일 (3라운드 추가분)
- [ ] 새 UI 문구(ハングルを学ぶ, 学韩文, メニュー, 菜单) 원어민 검수.
- [ ] 한글 레슨 내용(발음 설명, 정인지 서문 인용은 "paraphrased" 표기) 한국어 교육 전문가 검수.
- [ ] hangul.html 전용 1200×630 OG 이미지("I can read 경복궁" 카드). 지금은 경복궁 OG 카드를 빌려 씀.
- [ ] 한글 페이지 제휴 자리(`PARTNER_ID_TODO` 한국어 강좌·앱, `TOUR_PARTNER_ID_TODO`)와 스튜디오 스폰서(`SPONSOR_TODO`, `RATE_TODO`, `CONTACT_TODO`) 계약.
- [ ] 스튜디오는 공개 URL로 배포되지만 noindex일 뿐 비밀번호는 없습니다. 외부에 숨겨야 하면 호스팅에서 접근 제한이 필요합니다.
- [ ] 정문 모바일에서 언어 선택이 메뉴 안으로 들어갔습니다. JA/ZH 유입이 많으면 상단에 다시 꺼낼지 지표(`lang_switch`)로 판단.

## 출시 체크리스트

### 완료 (이 브랜치)
- [x] 세 브랜치 병합, 충돌 해결, 기존 피치 보존
- [x] 장소 패널 버튼 3개로 정리
- [x] 정문 타일·챕터 → SEO 페이지 연결
- [x] 스폰서·광고 자리표시자 기본 숨김 (`?sponsor=1` 데모)
- [x] 장소 페이지 40개에 엽서 CTA, 모델 미리 선택
- [x] 엽서 기본 Hanji, 어두운 스타일 한글 가독성 개선
- [x] `SITE_URL` 단일 설정 (canonical / sitemap / OG / 엽서 워터마크·QR)
- [x] 정문으로 가는 상단 내비, index.html 링크
- [x] (3라운드) 한글 배우기·숏폼 스튜디오 병합, `SITE_URL` 적용, 사이트맵·내비 연결, 모바일 메뉴, favicon

### 사람이 해야 할 일 (출시 전 필수)
- [ ] **사실 확인**: 장소 페이지의 "to verify" 표시 항목(교통편 초안 40개, 운영시간·요금·휴무일 문구), 각 항목의 시대·소장처, UNESCO 표기, "Taxi" 한글 목적지(박물관 소장품은 소장처로 안내함), VisitKorea 링크 40개가 살아 있는지. 특히 간송미술관 소장 위치와 한라산 탐방 예약 문구.
- [ ] **독자 원문 카피**: 장소 설명(EN/KO)은 1–2문장 초안입니다. 검색 순위를 위해 페이지당 고유한 방문 팁 300–600단어를 사람이 쓰거나 검수해야 합니다(얇은 콘텐츠 위험). 정문의 JA/ZH 번역과 이번에 추가한 UI 문구(가이드·엽서 버튼) 원어민 검수.
- [ ] **도메인**: 도메인 구매 → `SITE_URL=https://… node scripts/build-pages.js` → 커밋·배포 → Search Console/Bing Webmaster에 sitemap.xml 제출. 루트 `/`는 아직 크리스마스트리이므로, 도메인 루트를 korea.html로 보낼지(호스팅 리다이렉트 또는 index 교체) 결정이 필요합니다.
- [ ] **OG 이미지**: korea.html·postcard.html은 기존 랜드마크 OG 카드를 빌려 쓰고 있습니다. 엽서 전용 1200×630 이미지를 만들 것. (favicon은 3라운드에서 추가)
- [ ] **파트너 가입**: Klook/KKday/Agoda/Airalo 등 제휴 프로그램 가입 후 `PARTNER_ID_TODO`(225곳, 빌드 템플릿 한 곳에서 생성) 교체, 링크 형식 확인. 인쇄 POD 파트너(`PRINT_PARTNER_TODO`) 선정과 실제 가격. 스폰서 계약 시 `SPONSOR_TODO`, `PARTNER_CONTACT_TODO` 교체 후 `hidden` 제거. 광고 네트워크 승인 후 `AD_SLOT_TODO`.
- [ ] **분석**: `ANALYTICS_TODO` 자리에 동의 정책에 맞는 분석 도구(GA4 또는 Plausible 등) 연결. 이미 `window.dataLayer`로 나가는 이벤트: `cta_start`, `cta_atlas`, `tile`, `region_guide`, `place_guide`, `visitkorea`, `share`, `copy`, `share_postcard`, `lang_switch`, `place_postcard`, `affiliate_click`, `quick_start`, `postcard_download`, `postcard_share`, `postcard_link`, `shared_open`, `print_intent`, `affiliate_intent`, `place_hangul`(3라운드).
- [ ] **법적 고지**: 개인정보처리방침, 쿠키 동의(EU 방문자), 제휴 수익 고지(장소 페이지에는 이미 한 줄 있음), VisitKorea 링크·명칭 사용 확인.

## KPI (모든 수치는 가정)

| 지표 | 목표 (가정) | 측정 |
|---|---|---|
| 장소 페이지 자연 검색 유입 | 출시 3개월 후 월 1만 세션 (가정) | Search Console |
| 장소 페이지 → 엽서 CTA 클릭률 | 3% (가정) | `place_postcard` / 페이지뷰 |
| 엽서 제작기 → 다운로드·공유 | 25% (가정) | `postcard_download` + `postcard_share` / 제작기 방문 |
| 엽서 QR·공유 링크로 들어온 신규 방문 | 다운로드 1건당 0.3명 (가정) | `shared_open`, 리퍼러 |
| 제휴 카드 클릭률 | 2% (가정) | `affiliate_click` |

## 리스크

- **사실 오류**: 교통·운영 정보가 틀리면 신뢰와 순위가 함께 떨어집니다. "to verify" 표시를 지우기 전에 반드시 확인.
- **얇은 콘텐츠**: 템플릿으로 찍은 45페이지는 구글이 낮게 평가할 수 있습니다. 원문 카피가 가장 큰 변수입니다.
- **한글 음역 정확도**: 규칙 기반이라 틀릴 수 있습니다. 화면에 "approximate"와 직접 수정 칸이 있지만, 흔한 이름 목록을 늘려야 합니다.
- **성능**: 페이지마다 3D ASCII를 실시간 렌더링합니다. 저가 안드로이드에서 Core Web Vitals(INP) 측정이 필요합니다(이번에 측정하지 않음).
- **엽서 워터마크 도메인**: 지금은 자리표시자 `korea-in-ascii.example`이라 개발 중 내보낸 엽서의 QR은 열리지 않습니다. 도메인 확정 후 빌드 한 번이면 해결됩니다.
- **정문 모바일 내비**: 모바일 korea.html 상단 바에는 언어 선택만 있고 Guide/Postcard는 컬렉션 타일, 공유 섹션, 푸터로만 갑니다.

## 외부 작업 요약

도메인·호스팅 결정, 사실 확인 담당자, 원문 카피 작성자(EN) + JA/ZH 검수자, 제휴·POD·스폰서 계약, 분석 도구와 동의 배너, Search Console 등록.
