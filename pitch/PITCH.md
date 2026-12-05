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

---

## 3라운드: 다국어 SEO 페이지 (branch `direction/i18n-seo`)

일본, 대만·홍콩, 태국은 방한 외래객 상위 시장이고 검색은 자기 언어로 합니다("景福宮 行き方", "景福宮 交通", "พระราชวังคย็องบกกุง"). 같은 빌드 스크립트로 장소 40 + 지역 4 + 허브 1을 **일본어(`/ja/`), 번체 중국어(`/zh-hant/`), 태국어(`/th/`)** 로도 찍어 냅니다. 검색 진입 페이지가 45개에서 **180개**가 됩니다.

> **번역 상태: machine-assisted, needs native review.** 세 언어 모두 기계 보조 번역 초안이며 원어민 검수 전입니다. 각 `data/locales/<lang>.json`의 `_comment`에도 같은 표시가 있고, 빌드 자체 검사가 이 표시가 빠지면 실패합니다.

### 바뀐 것
- **`scripts/build-pages.js`에 `LOCALES` 설정**: `['en', 'ja', 'zh-hant', 'th']`. 영어는 루트, 나머지는 `/<code>/places/…`, `/<code>/regions/…`. 페이지 템플릿 하나를 언어별로 돌립니다. 영어 페이지 출력은 사실상 그대로입니다(언어 전환기·hreflang 추가, 허브 제목이 71자라 "Travel"을 빼서 70자 이하로).
- **번역 파일 `data/locales/<lang>.json`**: `en.json`이 UI 문구 키의 원본(114개)이고, ja / zh-hant / th 파일은 같은 키 + 지역 4곳 + 장소 40곳(이름, 짧은 검색용 이름, 소개, 시대, 위치, 교통 초안, 비고) + 택시 목적지 이름을 가집니다. 번역 대상: title, meta description, h1, 소개, 방문 정보 라벨(운영시간·요금·휴무·교통·위치·시대), "기사님께 보여 주세요" 카드, FAQ 4개, 엽서 CTA, 제휴 카드, 푸터.
- **현지 관용 표기**: 일본어는 한자/가타카나(景福宮, 仏国寺 多宝塔, チャガルチ市場, 済州島), 번체는 한자 표기(景福宮, 佛國寺 多寶塔, 札嘎其市場, 濟州), 태국어는 태국 문자 음역(พระราชวังคย็องบกกุง, วัดพุลกุกซา, ปูซาน, เชจู). 한글 이름(택시·지도용)은 모든 언어에서 그대로 크게 보여 줍니다.
- **SEO 마크업**: `<html lang>`(ja, zh-Hant, th), 모든 페이지에 en·ja·zh-Hant·th + x-default(영어) hreflang 상호 링크, `og:locale` + `og:locale:alternate`, JSON-LD의 name/description/inLanguage를 해당 언어로(영문·한글 이름은 alternateName), 빵부스러기 JSON-LD도 번역. `sitemap.xml`은 183개 URL, 생성 페이지마다 `xhtml:link` 대체 링크 5개.
- **언어 전환기**: 생성된 모든 페이지 상단에 EN / 日本語 / 繁體中文 / ไทย (같은 페이지의 다른 언어로 이동, `hreflang`·`lang`·`aria-current`). 정문 `korea.html`은 繁體·ไทย 버튼을 추가해 6개 언어(EN/日本語/简体/繁體/ไทย/한국어)가 되고, 브라우저 언어 zh-TW/zh-HK는 번체로 자동 선택됩니다. 정문에서 ja/zh-hant/th를 고르면 "Guide" 내비, 컬렉션 타일 40개, 챕터·장소 링크가 그 언어의 가이드 페이지로 갑니다(简体·한국어는 아직 영어 가이드로).
- **글꼴**: 웹폰트 없이 시스템 글꼴만. `:lang()`별로 글꼴 순서를 바꿔 일본어는 일본식 자형(Hiragino / Yu Gothic / Noto Sans CJK JP), 번체는 PingFang TC / Microsoft JhengHei, 태국어는 Thonburi / Leelawadee UI / Noto Sans Thai를 먼저 씁니다. 일본어 제목·본문은 `word-break: auto-phrase`(지원 브라우저에서 구절 단위 줄바꿈), 태국어는 제목 줄 간격을 늘리고 자간을 0으로(성조 부호가 잘리거나 벌어지지 않게).
- **자체 검사(assert) 추가**: 모든 언어가 `en.json`의 모든 키와 `{자리표시자}`를 가졌는지, 지역·장소·택시 이름이 빠짐없이 있는지, 180개 페이지 모두 hreflang이 서로 되돌아오는지(reciprocal)·자기 자신·x-default를 가리키는지, canonical·lang이 맞는지, 언어 전환기에 4개 언어가 다 있는지, 채워지지 않은 `{…}`가 없는지, 제목 폭 70 이하·설명 폭 160 이하(한자·가나·한글은 2칸, 태국어 결합 부호는 0칸으로 계산).
- 작은 수정: "Copy Korean name" 버튼의 "복사됨" 문구도 언어별로(site.js), korea.html favicon 404 제거, 모바일 정문 상단 바에 6개 언어 버튼이 들어가도록 좁은 화면에서는 로고를 [韓]만 표시.

### 스크린샷
| | |
|---|---|
| 일본어 장소 페이지, 데스크톱 ![](screens/r3-i18n-ja-place-desktop.png) | 태국어 장소 페이지, 모바일 ![](screens/r3-i18n-th-place-mobile.png) |
| 번체 지역 페이지(부산), 데스크톱 ![](screens/r3-i18n-zh-hant-region-desktop.png) | 일본어 방문 정보·택시 카드, 모바일 ![](screens/r3-i18n-ja-visit-mobile.png) |
| 태국어 허브, 데스크톱 ![](screens/r3-i18n-th-hub-desktop.png) | 정문 태국어, 모바일(6개 언어 버튼) ![](screens/r3-i18n-korea-th-mobile.png) |

헤드리스 Chromium(1440×900, 390×844)에서 확인: 콘솔 에러 없음. 태국어 줄바꿈은 단어 사이에서 끊기고(사전 기반), 일본어는 구절 단위로 끊깁니다. 브라우저 언어를 zh-TW / th-TH / ja-JP로 두고 korea.html을 열면 해당 언어와 해당 언어 가이드 링크로 바뀌는 것도 확인했습니다.

### 아직 사람이 해야 할 일
- [ ] **원어민 검수(필수)**: `data/locales/ja.json`, `zh-hant.json`, `th.json`과 `data/i18n.js`의 zh-hant·th 블록. 특히 태국어 음역(ศาลเจ้าจงเมียว, วัดพ็อมอซา, ซ็อกวีโพ 등은 태국 관광청·한국관광공사 태국어 표기와 맞출 것), 번체의 대만식/홍콩식 용어 선택(計程車 vs 的士, 公車 vs 巴士: 지금은 대만식), 일본어 역사 용어(朝鮮王朝, 1592年の侵攻 등) 표현.
- [ ] **교통 초안 번역 확인**: 영어 초안과 마찬가지로 "要確認 / 待確認 / รอตรวจสอบ" 표시를 단 채로 번역했습니다. 역 이름의 현지 표기(예: 二村駅, 札嘎其站)가 실제 안내 표기와 같은지.
- [ ] **언어별 VisitKorea 링크**: 공식 정보 버튼은 아직 영어 VisitKorea로 갑니다(버튼에 "(英語)" 등 표시). 일본어·번체·태국어 VisitKorea 페이지 주소를 찾아 넣으면 더 좋습니다. 추측으로 넣지 않았습니다.
- [ ] **엽서 제작기는 영어 UI**입니다. CTA 문구에 "(제작 도구는 영어)"라고 밝혀 두었습니다.
- [ ] **간체·한국어 가이드 페이지**: `data/locales/zh-hans.json`, `ko.json`을 만들고 `LOCALES`와 `data/i18n.js`의 `guideLangs`에 코드를 추가하면 같은 방식으로 생깁니다.
- [ ] **Search Console**: 도메인 확정 후 sitemap 제출, 국제 타기팅(hreflang) 보고서에서 오류 확인. Baidu는 대상 아님(번체 시장은 Google 중심이라는 가정).
- [ ] **korea.html의 hreflang**: `?lang=` 주소들이 canonical(korea.html)과 달라 구글이 대체 언어 페이지로 인정하지 않을 수 있습니다(기존 구조). SEO 유입은 생성된 가이드 페이지가 담당하므로 이번에는 x-default만 추가했습니다.

### 리스크
- **기계 번역 품질**: 어색한 번역은 신뢰를 떨어뜨리고 검색 품질 평가에서도 불리할 수 있습니다. 원어민 검수 전에는 `/ja/`, `/zh-hant/`, `/th/`를 sitemap에서 빼거나 noindex로 두는 선택지도 있습니다(지금은 포함).
- **얇은 콘텐츠 × 4**: 같은 템플릿을 언어별로 복제했기 때문에 영어의 얇은 콘텐츠 리스크가 언어 수만큼 커집니다. 언어별 고유 팁(예: 일본인 여행자가 자주 묻는 것)이 순위를 좌우할 것입니다(가정).
- **제목 길이**: CJK 2칸 규칙은 근사치입니다. 실제 검색 결과에서 잘리는지 Search Console에서 확인해야 합니다.
