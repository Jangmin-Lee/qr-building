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


## 3라운드: 콘텐츠 보강 (direction/launch-content)

출시 1순위 리스크였던 **"얇고 검증 안 된 장소 페이지 40개"**를 해결했습니다.

### 무엇이 바뀌었나
- **`data/place-content.json` 신설**: 40곳 모두 운영시간·휴무·요금·교통·소요시간·추천 시간대·팁, 영문 원문 가이드(장소당 261–349단어, 합계 약 12,300단어), 출처 URL, `unverified`(아직 확인 못 한 항목) 목록, `"checked": "2026-12-05"`.
- **장소 페이지(`scripts/build-pages.js`)**
  - "Plan your visit" 표에 실제 값이 들어갑니다. 출처가 있고 의심 목록에 없는 항목은 `Checked 2026-12-05 · sources 1 2 3` 링크가 붙고, `unverified`에 걸린 항목만 노란 **to verify** 태그가 남습니다. `unverified`는 자유 문장이라 문장 앞부분을 읽어 어느 칸에 해당하는지 정하는 규칙(`DOUBT`)을 두었고, 의심이 가면 보수적으로 to verify를 붙입니다.
  - 소요시간·추천 시간대·팁 블록과, 원문 가이드 본문("The guide" H2 + 문단)을 추가했습니다. 본문 아래에 출처 목록과 "Still being checked (n)" 접이식 목록이 있어 본문 속 미확인 내용(예: 동래 온천·파전 언급, 1446년 축성 연도)을 독자에게 그대로 밝힙니다. 히어로에 "visitor facts checked 2026-12-05" 링크가 생겼습니다.
  - FAQ 답이 실제 값(교통, 운영시간+휴무, 요금, 소요시간)을 씁니다. 미확인 값 뒤에는 "(Still being checked.)"가 붙습니다. 모든 페이지에 VisitKorea·1330 확인 문장을 유지했습니다(빌드 assert).
  - 메타 설명 앞머리에 확인된 사실만 짧게 넣습니다. 예: "Adults 3,000 won, closed Tuesdays." / "Free entry, open all year." 날씨로 닫힐 수 있는 곳(한라산·석굴암)은 "open all year"를 쓰지 않습니다. 확인된 무료 명소에는 JSON-LD `isAccessibleForFree`.
- **지역 페이지**: 4개 지역마다 "How the … sights fit together" 원문 소개 2문단(휴무일 조합, 동선 묶음, 무료 박물관 등)을 넣었습니다. `unverified`에 없는 사실만 썼습니다.
- **데이터 수정**: 영도대교 소개가 "하루 한 번 들어 올린다"였는데 현재는 **토요일 14:00 한 번**이라 `data/heritage.js`의 EN/KO 문장을 고쳤습니다.
- **빌드 assert 추가**: 40곳 모두 콘텐츠 존재, copy_en 200단어 이상, 값이 있는 모든 사실 칸에 출처 URL 1개 이상, `checked` 날짜 형식, 모든 페이지에 1330/VisitKorea 문장, 본문 렌더링 확인, 내부 메모("Note for site data") 노출 금지, DOUBT 규칙·메타 요약 단위 검사.

### 확인 현황 (빌드 로그 기준, 40곳 × 7칸 = 280칸)

| 항목 | 확인됨 (Checked) | to verify | 데이터 없음 |
|---|---|---|---|
| 운영시간 | 27 | 13 | 0 |
| 휴무 | 33 | 4 | 3 (다리·바위 등 해당 없음) |
| 요금 | 34 | 6 | 0 |
| 교통 | 27 | 8 | 5 (기존 초안 + to verify로 대체) |
| 소요시간 | 15 | 17 | 8 |
| 추천 시간대 | 18 | 19 | 3 |
| 팁 | 34 | 6 | 0 |
| **합계** | **188** | **73** | **19** |

이와 별도로 본문·기간 관련 자유 메모 64건이 페이지의 "Still being checked" 목록에 공개되어 있습니다.

### 스크린샷
- `screens/r3-01-palace-facts-desktop.png`: 경복궁, 확인된 사실 표 + 출처 링크
- `screens/r3-02-palace-guide-mobile.png`: 경복궁 원문 가이드 (모바일)
- `screens/r3-03-museum-object-desktop.png`: 청자 향로, 소요시간·팁 + 가이드
- `screens/r3-04-museum-object-mobile.png`: 청자 향로 사실 표 (모바일)
- `screens/r3-05-jeju-nature-desktop.png`: 한라산, 확인/미확인 혼재 표
- `screens/r3-06-jeju-nature-mobile.png`: 한라산 소요시간·추천 시간대·팁 (모바일)

헤드리스 Chromium 1440×900, 390×844에서 콘솔 에러 없음.

### 아직 사람이 해야 할 일
- **to verify 73칸 + 메모 64건 확인**: 특히 제주 교통(버스 번호), 부산타워 요금·시간(공식 사이트 미접속), 경주박물관 시간(사이트 내 표기 충돌), 간송미술관 전시 일정, 만장굴 재개장 후 요금·휴무일.
- **전시 중 여부가 바뀌는 4점**: 인왕제색도(2027-01-31까지 런던), 씨름(순환 전시), 훈민정음 해례본(간송 전시 기간만), 금관(대여·교체). 2027년 초 재확인 필요.
- **원문 카피 편집 검수**: 연구 단계 원고라 사람이 한 번 읽고 어조·사실을 승인해야 합니다. 한국어·일본어·중국어 장소 본문은 아직 없습니다(영어만).
- **정기 재확인 주기**: `checked` 날짜가 6개월 넘으면 다시 확인하도록 운영 규칙을 정할 것.
- `places/*.html`의 "Period" 칸은 자연 명소에서도 같은 이름이라(예: 한라산 "Volcano, 1,947 m") 라벨 정리가 필요합니다.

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

## 릴리스 후보 (direction/launch-rc)

`direction/launch-plus` 위에 `direction/launch-content`, `direction/seasonal-guides`를 병합한 출시 후보입니다. `direction/i18n-seo`는 넣지 않았습니다.

### 들어간 것
- **launch-plus**: 모바일 "Menu" 패널, 한글 배우기(hangul.html)와 사이트 곳곳의 링크, favicon, 스튜디오(noindex), `SITE_URL` 한 곳 관리.
- **launch-content**: 40개 장소의 운영시간·휴무·요금·교통·소요시간·추천 시간대·팁, 영문 원문 가이드, 지역 소개.
- **seasonal-guides**: `seasons/` 5페이지(봄·여름·가을·겨울·허브), 정문의 현재 계절 배너, 장소·지역 페이지의 "Best season to visit" 섹션, 계절 OG 카드 5장.
- 페이지 수: 장소 40 + 지역 4 + 장소 허브 + 계절 5 = 50페이지 생성, 사이트맵 54개 URL.

### 병합 메모
- launch-content: 충돌은 `pitch/PITCH.md`, `site.css` 두 곳뿐이었고 둘 다 양쪽을 모두 살렸습니다(메뉴 CSS + 사실 표 CSS).
- seasonal-guides: 충돌 46개 파일.
  - `places/*.html` 40개는 생성물이라 우리 쪽을 받고 `node scripts/build-pages.js`로 다시 생성했습니다.
  - `data/i18n.js`: 4개 언어 모두 `nav_hangul`, `nav_menu`(launch-plus)와 `nav_seasons`, `season_cta`(seasonal)를 함께 둡니다.
  - `korea.html`: launch-plus의 Menu 패널 구조를 유지하고 그 안에 Seasons 링크를 넣었습니다(모바일 메뉴에도 보임). 계절 배너와 `data/seasons.js`는 seasonal 쪽 그대로. 푸터에 Seasons와 Learn Hangul 둘 다.
  - `og.html`: favicon(launch-plus) + 계절 OG 주석(seasonal).
  - `scripts/build-pages.js`: `data/hangul.js`와 `data/seasons.js`를 둘 다 읽고, 사이트맵에 hangul.html과 계절 페이지를 함께 넣고, 두 쪽 자체 검사를 모두 유지했습니다. 장소 템플릿에 사실 표·소요시간·팁·원문 가이드(launch-content), "Best season to visit"(seasonal), 한글 레슨 링크(launch-plus)가 함께 들어가는지 assert를 추가했습니다. 계절 페이지도 다른 SEO 페이지와 같은 `head()`/`topbar()`를 써서 favicon과 Menu 버튼이 있고, 이것도 assert로 확인합니다.
  - `site.css`, `pitch/PITCH.md`: 양쪽 모두 유지.

### 출처를 칸별로 (data/place-content.json)
- 전에는 출처가 장소 단위라 모든 "Checked" 표시가 그 장소의 출처 전부(최대 8개)를 링크했습니다. 예: 불국사 요금 옆에 KTX 역명 변경 기사가 붙어 있었습니다.
- 이제 장소마다 `field_sources`가 있어 각 사실 칸이 자기를 실제로 뒷받침하는 URL만 가집니다. 기존 URL만 재사용했고, 141개 출처 페이지를 모두 다시 열어(curl 텍스트 + 이미지 공지 2장은 직접 확인) 칸마다 내용이 맞는 것만 배정했습니다. "Checked" 링크 수는 607개 → 272개로 줄었고 번호는 가이드 아래 출처 목록 번호와 같습니다.
- 알려진 문제 수정:
  - 불국사: 세계일보 기사(20230125515907)는 KTX 신경주역→경주역 개명 기사라 운영시간·요금에서 빼고, "formerly Singyeongju"를 뒷받침하는 교통 칸에만 남겼습니다. 운영시간은 불국사 공식 + Korea Experience(VisitKorea의 09:00–18:00은 공식과 달라 제외).
  - 영도대교: 영문 VisitBusan 다리 페이지는 "하루 한 번 14:00", visitbusan.net/v/8vjB는 "매주 토요일 14:00부터 15분". 토요일 쪽을 그 출처와 함께 남기고 "Schedules have changed before; check before you go."를 넣었습니다. 영문 다리 페이지는 전망 포인트 팁에만 남깁니다.
- 자기 출처가 0개인 칸은 자동으로 **to verify**가 됩니다(`doubted()`에 반영되어 메타 설명 요약·FAQ·집계가 모두 따라감).
- 빌드 assert: 모든 칸에 `field_sources` 항목(없으면 `[]`), 그 URL은 반드시 그 장소 `sources` 안에 있을 것, Checked 칸은 자기 출처 1개 이상, 렌더된 Checked 표시가 정확히 그 칸의 출처만 링크하는지, 불국사 세계일보·영도 "하루 한 번" 재발 방지.

| | Checked | to verify | 데이터 없음 |
|---|---|---|---|
| 변경 전 (장소 단위 출처) | 188 | 73 | 19 |
| 변경 후 (칸별 출처) | **174** | **87** | 19 |

늘어난 to verify 14칸은 대부분 소요시간(11칸)입니다. "1–1.5시간" 같은 값이 출처 페이지에 없고 편집 추정이었습니다. 나머지: 훈민정음 팁, 용두암 추천 시간대, 광안대교 요금("Free to view"를 적은 출처 없음). 칸별 현황: 운영시간 27/13, 휴무 33/4, 요금 33/7, 교통 27/8, 소요시간 4/28, 추천 시간대 17/20, 팁 33/7 (Checked/to verify).

### 일관성
- 한라산 예약: 데이터·장소 페이지·겨울 계절 페이지·기본 교통 문구가 모두 "성판악·관음사 두 정상 탐방로는 사전 예약 필수(visithalla.jeju.go.kr)"로 같습니다. 계절 데이터의 "may need a reservation"을 고쳤고, 다른 문구가 다시 들어오면 빌드가 실패합니다(한라산 공식 탐방로 페이지: "탐방예약 필수").
- 계절 데이터를 장소 데이터와 대조해 고친 것: 경주박물관 금관(전시 여부 미확정 → "어떤 금관이 나와 있는지 확인", 설날 휴관), 국립중앙박물관(설날 휴관), 창덕궁 후원(시간제 입장, 예약 필요).

### 검증
- `node scripts/build-pages.js`, `node scripts/check-hangul.js`, `node scripts/romanize.test.js` 통과.
- 헤드리스 Chromium: korea.html(데스크톱, 모바일 Menu 열림), places/gyeongbokgung·bulguksa·yeongdo·hallasan, regions/jeju, seasons/winter(데스크톱, 모바일 Menu 열림), hangul.html, postcard.html?m=bulguksa 모두 콘솔 에러 0건, 서버 404 0건.

| 정문 데스크톱 | 정문 모바일 Menu |
|---|---|
| ![](screens/rc-01-korea-desktop-season-banner.png) | ![](screens/rc-02-korea-mobile-menu-seasons.png) |

![](screens/rc-03-bulguksa-per-field-sources.png)
![](screens/rc-04-yeongdo-saturday-lift.png)
![](screens/rc-05-hallasan-reservation.png)
![](screens/rc-06-season-winter-mobile-menu.png)

### 출시 전 사람이 해야 할 일 (RC 기준)
- [ ] **도메인**: 도메인 구매 → `SITE_URL=https://… node scripts/build-pages.js` → 커밋 → Search Console/Bing에 sitemap.xml 제출.
- [ ] **호스팅 리다이렉트**: `/` → `korea.html` (지금 루트 index.html은 크리스마스트리).
- [ ] **studio.html 차단**: noindex일 뿐 공개 URL입니다. 호스팅에서 접근 제한(비밀번호/IP)을 거세요.
- [ ] **원어민 검수**: JA/ZH/KO UI 문구(메뉴, 한글 배우기, 계절 배너), 한글 레슨 내용, 영문 장소 가이드 40편.
- [ ] **to verify 87칸** + "Still being checked" 메모 확인. 우선순위: 부산타워 운영시간·요금, 태종대 다누비 요금, 만장굴 재개장 후 요금·휴무일, 소요시간 28칸(현장 기준으로 정하거나 칸을 빼기). 팁 칸은 목록 전체에 출처 하나 묶음이라, 출처가 받치는 팁과 편집 팁이 섞여 있습니다(예: 해녀박물관 20주년 전시 종료일).
- [ ] **파트너 ID**: `PARTNER_ID_TODO` 247곳(생성 페이지 + 엽서·한글), `PRINT_PARTNER_TODO`, `SPONSOR_TODO`, `AD_SLOT_TODO`.
- [ ] **분석**: `ANALYTICS_TODO`에 동의 정책에 맞는 도구 연결(이벤트는 이미 `dataLayer`로 나감).
- [ ] 계절 시기("typical, varies by year")와 2027년 전시 일정(인왕제색도 반환, 간송 전시) 재확인.

## RC2 polish (direction/launch-rc2)

`direction/launch-rc` QA 지적 10건을 재현한 뒤 고쳤습니다. 10건 모두 재현됐습니다(10번은 지역 페이지가 아니라 정문 모바일 스토리의 지도에서 재현).

1. **TODO 토큰 노출 제거**: 장소·지역·계절 페이지의 "Partner links (placeholder, PARTNER_ID_TODO)"를 "Partner offers coming soon."으로, 한글 페이지 제휴 카드의 `PARTNER_ID_TODO`/`TOUR_PARTNER_ID_TODO`도 같은 문구로 바꿨습니다. `data-partner-id`/`data-partner` 속성은 그대로 둡니다. 토큰 문구는 `data-sponsor-only hidden` 요소에 남아 `?sponsor=1`일 때만 보입니다(site.js, hangul.js 같은 규칙. hangul.html은 site.js가 히어로 캔버스를 이중으로 그려서 hangul.js에 같은 한 줄을 둠). 엽서 결제 미리보기의 `PRINT_PARTNER_TODO` 문구도 뺐습니다. 빌드 검사: 생성 페이지와 공개 정적 페이지의 보이는 텍스트에 `*_TODO`가 있으면 실패.
2. **정문 히어로 겹침(900–1440px)**: 3D 모델 상자가 텍스트 열 오른쪽 끝(+16px)에서 시작하도록 korea.js에서 실제 위치를 재서 맞춥니다. 계절 배지·리드 문단이 모델 위에 올라가지 않습니다.
3. **챕터 레일 겹침(1024px)**: 스토리 아이템 상자가 레일 왼쪽 끝 16px 앞에서 끝납니다.
4. **부산 지도 라벨**: 지역 데이터의 기존 `label: 'below'`(heritage.html 지도와 같은 값)를 `data-label-pos`로 넘겨, 부산 라벨을 마커 아래에 그립니다. 4개 지역 페이지 모두 확인.
5. **계절 페이지**: H1 아래 여백 16px. WHEN 표는 700px 미만에서 항목명 한 줄 + 날짜 한 줄, 이상에서는 두 열(항목명은 자기 칸에서 줄바꿈, 날짜는 한 줄 오른쪽 정렬).
6. **한글 페이지**: "Next steps" 문단과 점선 박스 사이 24px. 600px 미만 상단 바에 "← Home" 링크.
7. **엽서 390px**: 배경 선택 칸이 좁으면 "Surprise me"가 아래 줄로 내려가고, 600px 이하에서는 선택지 이름을 영문만 표시해 전체 이름이 보입니다.
8. **og.html 쿼리 없음**: 오류 대신 허브 카드("40 places to see in Korea", 전체 지도).
9. **사실 수정**: 창덕궁 팁 1번에서 출처(royal.khs.go.kr 관람시간 페이지)에 없는 예매 시작 시각("10:00 six days ahead", 현장 09:00)을 빼고 출처에 있는 내용(회당 100명 = 인터넷 50 + 현장 50)만 남김. 겨울 계절 추천의 금관(경주박물관)·달항아리(국립중앙박물관)에 1월 1일 휴관 추가, 국립중앙박물관은 공식 페이지와 대조해 12월 첫 월요일 상설전시실 휴관도 추가. 석굴암: VisitKorea 94436은 주차요금(경차 1,000원)이 공식 사이트(소·중형 2,000원)와 달라 요금 칸에서 빼고, 공식과 같은 "연중무휴" 휴무 칸에만 남김(공식 출처도 휴무 칸에 추가). 이 셋 모두 빌드 assert로 재발 방지. 창덕궁 best_time의 같은 예매 문구는 원래 "to verify" 칸이라 그대로 둠.
10. **모바일 지도 상자**: 정문 모바일 스토리에서 지도 상자가 y=0에서 시작해 "01 SEOUL" 라벨이 챕터 레일 줄과 겹쳤습니다. 지도 상자를 레일 아래에서 시작하게 했습니다. 지역 페이지(390px)는 지도가 헤더·빵부스러기 아래(y=106)에서 시작해 문제없음을 측정으로 확인.

검증: `node scripts/build-pages.js`(새 assert 포함), `check-hangul.js`, `romanize.test.js` 통과. 헤드리스 Chromium으로 korea.html(900/1024/1150/1280/1440, 모바일 390/375), 지역 4곳(1440, 390), 계절(390/1024), hangul(1440/390/320, `?sponsor=1`), postcard(390/1440), og.html(쿼리 없음, region, key, season) 콘솔 에러 0건, 서버 404 0건.

| | 전 | 후 |
|---|---|---|
| 1 TODO 토큰 | ![](screens/rc2-1-partner-before.png) | ![](screens/rc2-1-partner-after.png) |
| 1 한글 제휴 카드 | ![](screens/rc2-1-hangul-before.png) | ![](screens/rc2-1-hangul-after.png) |
| 2 히어로 1150px | ![](screens/rc2-2-hero-1150-before.png) | ![](screens/rc2-2-hero-1150-after.png) |
| 3 레일 1024px | ![](screens/rc2-3-rail-1024-before.png) | ![](screens/rc2-3-rail-1024-after.png) |
| 4 부산 라벨 | ![](screens/rc2-4-busan-label-before.png) | ![](screens/rc2-4-busan-label-after.png) |
| 5 계절 1024px | ![](screens/rc2-5-season-1024-before.png) | ![](screens/rc2-5-season-1024-after.png) |
| 5 계절 390px | ![](screens/rc2-5-season-390-before.png) | ![](screens/rc2-5-season-390-after.png) |
| 7 엽서 390px | ![](screens/rc2-7-postcard-390-before.png) | ![](screens/rc2-7-postcard-390-after.png) |
| 10 모바일 지도 | ![](screens/rc2-10-mobile-map-before.png) | ![](screens/rc2-10-mobile-map-after.png) |

남은 것: 엽서 선택 칸의 가장 긴 이름("Celadon Incense Burner with Openwork Design")은 테스트 환경의 넓은 DejaVu 글꼴에서는 끝 몇 글자가 잘리고, Arial 계열 폭(실기기 SF/Roboto에 가까움)으로 재면 295px < 308px로 들어갑니다. 실기기 확인 필요.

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
- [ ] **독자 원문 카피**: 3라운드에서 장소당 영문 가이드 261–349단어와 출처를 넣었습니다(launch-content 브랜치). 사람의 편집 검수가 남았습니다. 정문의 JA/ZH 번역과 이번에 추가한 UI 문구(가이드·엽서 버튼) 원어민 검수.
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

## 6라운드: 음식 가이드 (direction/food-guides)

`direction/launch-rc2` 위에 지역별 "무엇을 먹을까" 가이드를 얹었습니다. 새 페이지 5개(`food/seoul|gyeongju|busan|jeju.html`, `food/index.html`), 새 3D ASCII 음식 모델 20개, 기존 장소·지역 페이지에서 들어오는 내부 링크입니다.

### 컨셉·타깃
- **"이 유적 옆에서 이걸 먹어라"**: 장소 가이드(유적)와 음식을 묶습니다. 자갈치시장 페이지에서 회로, 대릉원 페이지에서 쌈밥·황남빵으로, 경복궁 페이지에서 삼계탕으로 넘어갑니다.
- 1차 타깃: 한국 여행을 계획 중인 영어권 20–35세. 여행 일정의 상당 부분을 "어디서 뭘 먹지"로 짜는 사람.
- 2차 타깃: K-드라마·먹방으로 음식 이름은 아는데 주문할 자신이 없는 사람. "Show this to order" 카드(한글 크게 + 복사 버튼)가 해결하는 문제입니다.

### 트래픽 메커니즘 (구체적 검색어/채널)
- **검색(구글)**: 지역+음식 롱테일. 페이지 제목이 그대로 노리는 형태입니다(가정, 검색량 미측정).
  - "what to eat in busan", "busan food guide", "dwaeji gukbap busan", "milmyeon", "jagalchi market raw fish how to order"
  - "what to eat in jeju", "jeju black pork street", "gogi guksu jeju", "abalone porridge jeju"
  - "gyeongju bread", "hwangnam bread", "gyeongju ssambap street", "gyodong beopju"
  - "gwangjang market bindaetteok", "mayak gimbap", "tosokchon samgyetang", "sindang dong tteokbokki"
  - "how to order food in korean", "korean food names in hangul"
- **내부 링크**: 상단 내비 "Food", 푸터 "What to eat in Korea", 지역 페이지 4곳에 "What to eat in X" 카드 줄, 장소 페이지 14곳에 "Eat nearby". 이미 유입이 있는 장소 페이지의 체류와 페이지뷰를 늘리는 구조입니다.
- **공유**: 주문 카드는 식당에서 휴대폰 화면을 보여 주는 용도라 북마크·스크린샷이 생기기 쉽다고 봅니다(가정). 지역별 OG 카드(`og/food-*.jpg`)는 김이 오르는 ASCII 그릇이라 SNS 미리보기에서 눈에 띕니다.
- **구조화 데이터**: 음식 페이지마다 `Article` + `ItemList`(요리별 `#앵커` URL) + `BreadcrumbList`, 허브는 `CollectionPage` + `ItemList`. 사이트맵에 5개 URL 추가(54 → 60).

### 수익 모델 (모두 자리표시자, 계약 전)
| 슬롯 | 위치 | 상태 |
|---|---|---|
| 푸드 투어 | 음식 페이지 히어로 버튼 + "Plan the trip" 카드 | `data-affiliate="klook"`, `PARTNER_ID_TODO`, 클릭은 `dataLayer`에만 기록 |
| 쿠킹 클래스 | 음식 페이지·허브 "Plan the trip" 카드 | `data-affiliate="kkday"`, `PARTNER_ID_TODO` |
| 디스플레이 광고 | 음식 페이지·허브 중간 | `AD_SLOT_TODO`, 기본 숨김, `?sponsor=1`에서만 표시 |

파트너 이름은 슬롯 라벨일 뿐이고 가격·후기·인원수는 하나도 넣지 않았습니다. 식당 제휴(예약·쿠폰)는 이번 범위 밖입니다.

### 비주얼
- 기존 렌더러(`heritage3d.js`) 그대로, 음식만 **위에서 더 내려다보는 각도**(`pitch` 0.8, 약 46°, 상차림 사진 각도)와 **완화된 윤곽선 기준**(`edge` 0.08)을 모델별로 넘깁니다. 낮은 각도에서는 평평한 접시가 줄마다 `_` 윤곽선으로 뒤덮였기 때문입니다. 렌더러에 `edge` 옵션 하나만 추가했고 기존 모델 값은 그대로(0.035)입니다.
- 새 헬퍼: `bowl`(뚝배기·놋그릇·스테인리스, 국물 높이), `plate`, `disc`(전·빵), `noodles`, `slice`(비계 붙은 고기), `egg`, `roll`(김밥 단면), `belly`(흑돼지 오겹 줄무늬), `sprinkle`(파·깨).
- **김(steam)**: 계절 효과(`fx`)에 `steam` 종류를 추가했습니다. `~ ( ) '` 글자가 그릇 위에서 올라가며 옅어집니다. 뜨거운 음식 10개에만 붙고, `prefers-reduced-motion`이면 멈춥니다.
- 20개 모델 모두 한 프레임 2–7ms(300×300, 헤드리스 Chromium).

### 구현한 것
- `data/food.js`: 20개 요리(서울 5, 경주 5, 부산 5, 제주 5). 요리마다 한글명, 로마자, 영문 한 줄 설명, 독자 원문 설명 한 문단, 식단 표시(돼지고기·해산물·달걀·밀·견과·주류 등, 채식 가능 여부 yes/ask/no, 모두 일반론), "Where to try it", 가까운 유적(기존 장소 키), 출처 URL.
- `scripts/build-pages.js`: `food/<region>.html` 4개 + `food/index.html`, 장소 페이지 "Eat nearby", 지역 페이지 "What to eat in X", 내비·푸터 링크, 사이트맵, 제휴 카드(`foodtour`, `cooking`).
- 주문 카드는 택시 카드(`.taxi`)를 재사용합니다: "삼계탕 주세요" + 영어 뜻 + "Copy Korean" 버튼. 메뉴 이름과 실제 주문명이 다른 경우만 따로 둡니다(회 → 모둠회, 흑돼지 → 흑돼지 오겹살, 갈치 → 갈치구이).
- `og.html?food=<region|index>` + `scripts/build-og.mjs`에 음식 카드 5장 추가, `og/food-*.jpg` 커밋.
- **빌드 자체 검사(추가)**: 지역마다 5–8개, 키 중복 없음(유적 키와도), 요리마다 `heritage3d.js` 모델 존재, 한글명·주문명이 한글인지, 식단 표시가 정해진 값인지, 출처 URL 형식, **출처 없는 "where" 확인 표시 금지**, `nearOk`는 확인된 where가 있을 때만, 가까운 유적이 같은 지역에 실재하고 그 장소 페이지에 "Eat nearby" 링크가 실제로 생기는지, "to verify" 표시가 데이터와 일치하는지, 주문 카드 문구·복사 값, 김 효과, JSON-LD 종류(BreadcrumbList/Article/ItemList), OG 이미지 파일 존재, 내비 링크. 기존 "보이는 텍스트에 `*_TODO` 금지" 검사는 음식 페이지 5개도 자동으로 포함합니다.

| 부산 음식 (데스크톱) | 요리 블록 + 주문 카드 |
|---|---|
| ![](screens/r6-1-food-busan-desktop.png) | ![](screens/r6-2-food-dish-order-desktop.png) |

| 서울 (모바일) | 주문 카드 (모바일) | 자갈치 "Eat nearby" (모바일) |
|---|---|---|
| ![](screens/r6-3-food-seoul-mobile.png) | ![](screens/r6-4-food-order-mobile.png) | ![](screens/r6-6-place-eat-nearby-mobile.png) |

![](screens/r6-5-food-hub-desktop.png)

### 출처 현황 (2026-12-05에 직접 연 페이지만)
- 고유 출처 19개: VisitKorea(빈대떡 노점, 토속촌, 신당동 떡볶이골목, 황남빵, 경주 쌈밥거리, 교촌마을, 제주 고기국수 식당 2곳), korea.net(광장시장), VisitJeju(흑돼지거리, 제주 음식), 문화체육관광부 영문 웹진(돼지국밥, 어묵, 부평깡통시장), Google Arts & Culture(밀면), Wikipedia(황남빵·찰보리빵·법주·한라봉), Korea Times(경주 먹거리), VisitBusan(자갈치, 기존 장소 데이터 재사용).
- "Where to try it" **확인 12 / to verify 8**: 호떡(남대문), 찰보리빵(판매처), 곤달비비빔밥(별채반 위치), 돼지국밥·밀면(특정 거리 없음), 씨앗호떡(BIFF광장), 전복죽(동부 해안), 한라봉(판매처).
- "Near: 유적" 줄은 출처가 그 근접성까지 말해 줄 때만 확인 표시(4개: 삼계탕–경복궁, 황남빵·쌈밥–대릉원 일대, 회–자갈치). 나머지 11개 요리의 근접 링크는 **to verify**로 보입니다(예: 흑돼지거리–관덕정, 부평깡통시장–부산타워).
- 호떡·씨앗호떡은 연 출처가 없어 "No source checked yet."으로 나갑니다. 요리 설명 문단은 요리 일반론 + 출처에 있는 사실만 썼고, 가격·영업시간·줄 길이·순위는 출처에 있는 영업시간 2건(빈대떡 노점, 토속촌) 외에는 넣지 않았습니다.

### 다음 단계
- to verify 8칸 + 근접 링크 11개 확인(현장 또는 VisitKorea/VisitBusan 식당 목록). 특히 남대문 야채호떡, BIFF광장 씨앗호떡, 동부 해안 전복죽.
- 요리별 단독 페이지(`food/<region>/<dish>.html`)는 만들지 않았습니다. 검색 유입이 요리명 단독 검색어("dwaeji gukbap")에서 나오면 그때 분리.
- 원어민 검수: 주문 문구("모둠회 주세요", "흑돼지 오겹살 주세요" 등)와 로마자 표기, 영어 설명 20편.
- 알레르기 문구 카드("돼지고기 빼 주세요" 등)는 원어민·영양 전문가 검수 없이 넣지 않았습니다.
- 정문 `korea.html`(4개 언어)에는 아직 음식 링크가 없습니다(i18n 문구 필요).
- 작은 카드 썸네일(모바일 2열)에서는 일부 모델(마약김밥, 갈치)이 덜 읽힙니다. 모델 단순화 또는 썸네일 전용 각도 검토.

### KPI (모든 수치는 가정)
| 지표 | 목표 (가정) | 측정 |
|---|---|---|
| 음식 페이지 자연 검색 유입 | 출시 3개월 후 월 3천 세션 (가정) | Search Console, `food/` 경로 |
| 장소 페이지 → 음식 페이지 클릭률 | "Eat nearby"가 있는 14개 장소에서 4% (가정) | `place_food` / 페이지뷰 |
| 지역 페이지 → 음식 페이지 | 5% (가정) | `region_food` |
| 주문 카드 "Copy Korean" 사용 | 음식 페이지뷰의 3% (가정) | `copy_korean` 이벤트(택시 카드 복사도 같은 이벤트, `page`로 구분) |
| 푸드 투어·쿠킹 클래스 제휴 클릭률 | 2% (가정) | `affiliate_click`, slot `food:*` |

### 리스크
- **식당·거리 정보 변화**: 영업시간과 노점 위치는 장소보다 자주 바뀝니다. 영업시간은 출처에 있는 2건만 썼지만 "checked" 날짜 관리가 필요합니다.
- **식단 표시 오해**: 일반론이라고 명시했지만 알레르기·종교 식단 사용자가 그대로 믿을 수 있습니다. "Vegetarian? Ask"를 기본값처럼 넓게 썼습니다.
- **얇은 콘텐츠**: 요리 문단이 짧고(30–60단어) 지역당 5개뿐입니다. 경쟁 페이지(블로그·관광공사)는 사진이 많습니다. ASCII 모델과 주문 카드가 차별점이라는 가설은 검증 전입니다.
- **성능**: 음식 페이지는 회전하는 캔버스가 6개(히어로 + 요리 5)이고 그중 다수가 김 효과를 그립니다. 화면에 보이는 것만 그리지만 저가 안드로이드 측정은 하지 않았습니다.
- **번역 없음**: 영어 전용입니다. 일본어·중국어권 음식 검색량이 크다면 i18n 브랜치와 합쳐야 합니다.
