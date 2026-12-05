# Korea in ASCII: 런칭 후보 (direction/launch-combined)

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

## 라운드 3: 계절 가이드 (direction/seasonal-guides)

한국 여행 검색에서 해마다 가장 크게 튀는 건 계절 검색입니다("korea cherry blossom forecast", "gyeongju cherry blossom", "korea autumn foliage", "jeju canola", "seoul winter"). 이 검색을 받을 계절 랜딩 5페이지를 만들었습니다.

### 바뀐 것
- **새 페이지**: `seasons/spring-blossom.html`, `seasons/summer.html`, `seasons/autumn-foliage.html`, `seasons/winter.html`, `seasons/index.html`("Best Time to Visit Korea"). `scripts/build-pages.js`가 새 데이터 파일 `data/seasons.js`에서 생성합니다(빌드 한 번에 기존 45페이지와 함께).
- **히어로 = 계절 파티클**: 회전하는 3D ASCII 모델 앞뒤로 계절 글리프가 떨어집니다. 봄 `* + '` 분홍 꽃잎(불국사 다보탑), 여름 `/` 비 + 깜박이는 반딧불(광안대교), 가을 `& % @` 회전하는 단풍(창덕궁), 겨울 `* . +` 눈(한라산). 뒤쪽 층은 작고 흐리게, 앞쪽 층은 크고 밝게 그려 깊이가 생깁니다. `Heritage3D.fx(kind)`(heritage3d.js)로 한 곳에 두고 site.js·korea.js·og.html이 같이 씁니다. `prefers-reduced-motion`이면 정지 화면.
- **정문 korea.html**: 히어로 위에 날짜로 고른 **현재 계절 배너**("Winter in Korea · Snow on Hallasan and the first sunrise · Season guide →", 4개 언어)가 뜨고, 히어로 모델에도 그 계절의 파티클이 내립니다(오늘은 눈). 상단 내비·푸터에 Seasons 추가.
- **계절별 추천 목록**: 40점 중 그 계절에 빛나는 8–9곳씩, 한 줄 이유와 대략적 시기. 모든 시기에 **"typical, varies by year"** 표시. 일반적으로 널리 알려진 사실만 썼습니다(벚꽃 남→북, 장마 6월 말–7월 말, 단풍 10월 말–11월 중순, 성산 일출 축제, 한라산 겨울 산행 등).
- **월별 미니 캘린더**: 12개월 한 줄씩, 해당 계절 강조, 오늘 달에 "now" 표시(런타임).
- **제휴 자리표시자**: Cherry blossom day tours / Autumn foliage day tours / Night tours & harbour cruises / Ski & snow day trips + 한복·eSIM·제주 렌터카. 모두 `PARTNER_ID_TODO`, 클릭은 `dataLayer`에만.
- **SEO**: Article + ItemList JSON-LD(허브는 CollectionPage), BreadcrumbList, 계절별 OG 카드 5장(`og/season-*.jpg`, `og.html?season=<key>`로 생성), 사이트맵 53개 URL, FAQ 2개씩.
- **내부 링크**: 장소 페이지 40개와 지역 페이지 4개에 **"Best season to visit …"** 섹션(4계절 카드, 추천된 계절은 색이 켜지고 시기·이유 표시). 모든 SEO 페이지 상단 내비와 푸터에 Seasons.
- 빌드 자체 검사 추가: 12개월이 정확히 한 계절에 속하는지, 추천 키·모델·파티클 종류·예약 슬롯이 실제로 있는지, 제목 70자·설명 160자, OG 카드 존재, 시기 라벨 존재, 장소·지역 페이지의 계절 링크.

![](screens/r3-01-korea-season-banner-desktop.png)
![](screens/r3-02-korea-season-banner-mobile.png)
![](screens/r3-03-season-spring-desktop.png)
![](screens/r3-04-seasons-hub-desktop.png)
![](screens/r3-05-season-winter-mobile.png)
![](screens/r3-06-place-best-season-desktop.png)

### 검증
- korea.html(EN·KO), seasons 5페이지, places/bulguksa.html, regions/jeju.html을 1440×900, 390×844로 열어 확인. 새 콘솔 에러 없음(korea.html의 기존 favicon 404만 남음).

### 사람이 해야 할 일
- [ ] **계절 사실 확인**: `data/seasons.js`의 시기·이유 전부. 특히 첨성대 주변 유채·핑크뮬리, 범어사 등나무 군락 시기, 동궁과 월지 연꽃, 성산 일출 축제 개최 여부, 부산 불꽃축제 시기, 한라산 탐방 예약 문구. 매년 벚꽃·단풍 예보 시즌 전에 범위를 다시 볼 것.
- [ ] **원문 카피**: 계절 페이지는 리드 + 한 줄 이유 + FAQ 2개로 얇습니다. 계절당 600–1,000단어(일정 예시, 옷차림, 혼잡 팁)를 사람이 써야 검색 상위가 가능합니다.
- [ ] **배너 번역 검수**: JA/ZH/KO 계절 배너 문구와 "Seasons/Season guide" 원어민 검수. 계절 페이지 자체는 영어만.
- [ ] **제휴**: 벚꽃·단풍 투어, 스키 데이트립 상품을 실제 파트너 상품에 연결(`PARTNER_ID_TODO`).
- [ ] 계절 배너는 방문자 기기 날짜 기준(북반구 계절 3·6·9·12월 경계)입니다. 3월 초·11월 말처럼 경계 시기의 문구가 맞는지 판단이 필요합니다.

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

### 사람이 해야 할 일 (출시 전 필수)
- [ ] **사실 확인**: 장소 페이지의 "to verify" 표시 항목(교통편 초안 40개, 운영시간·요금·휴무일 문구), 각 항목의 시대·소장처, UNESCO 표기, "Taxi" 한글 목적지(박물관 소장품은 소장처로 안내함), VisitKorea 링크 40개가 살아 있는지. 특히 간송미술관 소장 위치와 한라산 탐방 예약 문구.
- [ ] **독자 원문 카피**: 장소 설명(EN/KO)은 1–2문장 초안입니다. 검색 순위를 위해 페이지당 고유한 방문 팁 300–600단어를 사람이 쓰거나 검수해야 합니다(얇은 콘텐츠 위험). 정문의 JA/ZH 번역과 이번에 추가한 UI 문구(가이드·엽서 버튼) 원어민 검수.
- [ ] **도메인**: 도메인 구매 → `SITE_URL=https://… node scripts/build-pages.js` → 커밋·배포 → Search Console/Bing Webmaster에 sitemap.xml 제출. 루트 `/`는 아직 크리스마스트리이므로, 도메인 루트를 korea.html로 보낼지(호스팅 리다이렉트 또는 index 교체) 결정이 필요합니다.
- [ ] **OG 이미지**: korea.html·postcard.html은 기존 랜드마크 OG 카드를 빌려 쓰고 있습니다. 엽서 전용 1200×630 이미지를 만들 것. favicon도 없습니다.
- [ ] **파트너 가입**: Klook/KKday/Agoda/Airalo 등 제휴 프로그램 가입 후 `PARTNER_ID_TODO`(225곳, 빌드 템플릿 한 곳에서 생성) 교체, 링크 형식 확인. 인쇄 POD 파트너(`PRINT_PARTNER_TODO`) 선정과 실제 가격. 스폰서 계약 시 `SPONSOR_TODO`, `PARTNER_CONTACT_TODO` 교체 후 `hidden` 제거. 광고 네트워크 승인 후 `AD_SLOT_TODO`.
- [ ] **분석**: `ANALYTICS_TODO` 자리에 동의 정책에 맞는 분석 도구(GA4 또는 Plausible 등) 연결. 이미 `window.dataLayer`로 나가는 이벤트: `cta_start`, `cta_atlas`, `tile`, `region_guide`, `place_guide`, `visitkorea`, `share`, `copy`, `share_postcard`, `lang_switch`, `place_postcard`, `affiliate_click`, `quick_start`, `postcard_download`, `postcard_share`, `postcard_link`, `shared_open`, `print_intent`, `affiliate_intent`.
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
